import React, { useCallback, useEffect, useState } from 'react';
import { AccountInfo, FriendsState, HunterState, MailMessage } from '../types/game';
import { GoldCoinIcon, DragonGemIcon } from './CurrencyHud';
import { sound } from '../utils/audio';

interface MailViewProps {
  account: AccountInfo | null;
  sessionToken: string | null;
  hunter: HunterState;
  friends: FriendsState;
  mailUpdateTick: number;
  onOpenAccount: () => void;
  onSyncServerState: (nextState: HunterState) => void;
  onBadgeCountChange: (count: number) => void;
}

type MailTab = 'INBOX' | 'DM' | 'TRANSFER';

export const MailView: React.FC<MailViewProps> = ({
  account,
  sessionToken,
  hunter,
  friends,
  mailUpdateTick,
  onOpenAccount,
  onSyncServerState,
  onBadgeCountChange,
}) => {
  const [tab, setTab] = useState<MailTab>('INBOX');
  const [mails, setMails] = useState<MailMessage[]>([]);
  const [loading, setLoading] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  // DM form
  const [dmTo, setDmTo] = useState('');
  const [dmSubject, setDmSubject] = useState('');
  const [dmBody, setDmBody] = useState('');
  const [sendingDm, setSendingDm] = useState(false);

  // Transfer form
  const [txTo, setTxTo] = useState('');
  const [txCurrency, setTxCurrency] = useState<'GOLD' | 'GEMS'>('GOLD');
  const [txAmount, setTxAmount] = useState('1000');
  const [txNote, setTxNote] = useState('');
  const [sendingTx, setSendingTx] = useState(false);

  const showMsg = (type: 'ok' | 'err', text: string) => {
    setFeedback({ type, text });
    window.setTimeout(() => setFeedback(prev => (prev?.text === text ? null : prev)), 4000);
  };

  const fetchMails = useCallback(async () => {
    if (!sessionToken) return;
    setLoading(true);
    try {
      const res = await fetch('/api/mail', {
        headers: { Authorization: `Bearer ${sessionToken}` },
      });
      if (!res.ok) return;
      const data = await res.json();
      const list = Array.isArray(data.mails) ? data.mails : [];
      setMails(list);
      onBadgeCountChange(Number(data.badgeCount) || 0);
    } catch {
      // ignore transient errors
    } finally {
      setLoading(false);
    }
  }, [sessionToken, onBadgeCountChange]);

  useEffect(() => {
    fetchMails();
  }, [fetchMails, mailUpdateTick]);

  const handleMarkAllRead = async () => {
    if (!sessionToken) return;
    sound.playClick();
    try {
      await fetch('/api/mail/read', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${sessionToken}` },
        body: JSON.stringify({}),
      });
      await fetchMails();
    } catch {
      showMsg('err', '既読更新に失敗しました。');
    }
  };

  const handleClaim = async (mail: MailMessage) => {
    if (!sessionToken || busyId) return;
    setBusyId(mail.id);
    sound.playClick();
    try {
      const res = await fetch(`/api/mail/claim/${mail.id}`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${sessionToken}` },
      });
      const data = await res.json();
      if (!res.ok) {
        showMsg('err', data.error || '受け取りに失敗しました。');
        return;
      }
      if (data.hunterState) {
        onSyncServerState(data.hunterState);
      }
      sound.playFanfare();
      const unit = mail.type === 'TRANSFER_GOLD' ? 'G' : '竜晶石';
      showMsg('ok', `${(mail.amount || 0).toLocaleString()} ${unit} を受け取りました！`);
      await fetchMails();
    } catch {
      showMsg('err', '通信エラーが発生しました。');
    } finally {
      setBusyId(null);
    }
  };

  const handleDelete = async (mailId: string) => {
    if (!sessionToken || busyId) return;
    setBusyId(mailId);
    sound.playClick();
    try {
      const res = await fetch(`/api/mail/${mailId}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${sessionToken}` },
      });
      const data = await res.json();
      if (!res.ok) {
        showMsg('err', data.error || '削除できませんでした。');
        return;
      }
      await fetchMails();
    } catch {
      showMsg('err', '通信エラーが発生しました。');
    } finally {
      setBusyId(null);
    }
  };

  const handleSendDm = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!sessionToken || sendingDm) return;
    if (!dmTo.trim() || !dmBody.trim()) {
      showMsg('err', '宛先アカウント名とメッセージを入力してください。');
      return;
    }
    setSendingDm(true);
    try {
      const res = await fetch('/api/mail/dm', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${sessionToken}` },
        body: JSON.stringify({
          recipientName: dmTo.trim(),
          subject: dmSubject.trim(),
          body: dmBody.trim(),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        showMsg('err', data.error || '送信に失敗しました。');
        return;
      }
      sound.playMagic('heal');
      showMsg('ok', `${dmTo.trim()} さんにDMを送信しました！`);
      setDmSubject('');
      setDmBody('');
    } catch {
      showMsg('err', '通信エラーが発生しました。');
    } finally {
      setSendingDm(false);
    }
  };

  const handleSendTransfer = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!sessionToken || sendingTx) return;
    const amount = Math.floor(Number(txAmount) || 0);
    if (!txTo.trim() || amount <= 0) {
      showMsg('err', '宛先アカウント名と1以上の金額を入力してください。');
      return;
    }
    const avail = txCurrency === 'GOLD' ? hunter.gold : hunter.gems;
    if (amount > avail) {
      showMsg('err', txCurrency === 'GOLD' ? 'ゴールドが不足しています。' : '竜晶石が不足しています。');
      return;
    }
    setSendingTx(true);
    try {
      const res = await fetch('/api/mail/transfer', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${sessionToken}` },
        body: JSON.stringify({
          recipientName: txTo.trim(),
          currency: txCurrency,
          amount,
          body: txNote.trim(),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        showMsg('err', data.error || '送金に失敗しました。');
        return;
      }
      if (data.hunterState) {
        onSyncServerState(data.hunterState);
      }
      sound.playFanfare();
      const unit = txCurrency === 'GOLD' ? 'G' : '竜晶石';
      showMsg('ok', `${txTo.trim()} さんへ ${amount.toLocaleString()} ${unit} を送付しました！`);
      setTxNote('');
    } catch {
      showMsg('err', '通信エラーが発生しました。');
    } finally {
      setSendingTx(false);
    }
  };

  const unreadCount = mails.filter(m => !m.read).length;
  const unclaimedCount = mails.filter(
    m => (m.type === 'TRANSFER_GOLD' || m.type === 'TRANSFER_GEMS') && !m.claimed
  ).length;

  const friendList = friends.friends || [];

  if (!account || !sessionToken) {
    return (
      <div className="w-full max-w-4xl mx-auto px-4 py-12">
        <div className="royal-surface rounded-2xl p-10 text-center space-y-4">
          <span className="material-symbols-outlined text-5xl text-[#dfbc67]">mail</span>
          <h1 className="text-xl font-black font-serif royal-text-gold">メール・DM・資産譲渡</h1>
          <p className="text-xs text-stone-300">
            フレンドからのDMやゴールド・竜晶石の送受金を行うにはアカウントログインが必要です。
          </p>
          <button
            type="button"
            onClick={onOpenAccount}
            className="px-6 py-2.5 rounded-xl bg-[#c9a44c] hover:bg-[#dfbc67] text-stone-950 font-black text-xs"
          >
            ログイン / 新規登録
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="w-full max-w-5xl mx-auto px-4 py-6 space-y-5">
      {/* Header */}
      <div className="royal-surface rounded-2xl p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2 text-xs font-bold tracking-[0.2em] text-[#dfbc67]">
            <span className="material-symbols-outlined text-[18px]">mail</span>
            <span>ROYAL POST &amp; TRANSFER</span>
          </div>
          <h1 className="text-2xl font-black font-serif royal-text-gold">メール・DM・譲渡</h1>
          <p className="text-xs text-stone-300">
            フレンドや他プレイヤーからのDM・ゴールド／竜晶石の譲渡・闘技場の払戻通知を受け取れます。
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <div className="rounded-xl bg-black/70 border border-amber-500/40 px-3 py-2 text-xs font-mono">
            <div className="text-[10px] text-stone-400">所持残高</div>
            <div className="flex items-center gap-2 text-amber-300 font-bold">
              <span className="flex items-center gap-1"><GoldCoinIcon className="w-3.5 h-3.5" />{hunter.gold.toLocaleString()}</span>
              <span className="text-cyan-300 flex items-center gap-1"><DragonGemIcon className="w-3.5 h-3.5" />{hunter.gems.toLocaleString()}</span>
            </div>
          </div>
          <button
            type="button"
            onClick={() => {
              sound.playClick();
              fetchMails();
            }}
            className="p-2.5 rounded-xl bg-stone-950 border border-[#c9a44c]/40 text-[#dfbc67] hover:bg-stone-900"
            title="更新"
          >
            <span className={`material-symbols-outlined text-[20px] ${loading ? 'animate-spin' : ''}`}>refresh</span>
          </button>
        </div>
      </div>

      {/* Feedback Banner */}
      {feedback && (
        <div
          className={`p-3 rounded-xl border text-xs font-bold flex items-center gap-2 ${
            feedback.type === 'ok'
              ? 'bg-emerald-950/70 border-emerald-500/60 text-emerald-200'
              : 'bg-rose-950/70 border-rose-500/60 text-rose-200'
          }`}
        >
          <span className="material-symbols-outlined text-[18px]">
            {feedback.type === 'ok' ? 'check_circle' : 'error'}
          </span>
          <span>{feedback.text}</span>
        </div>
      )}

      {/* Tabs */}
      <div className="grid grid-cols-3 gap-2">
        <button
          type="button"
          onClick={() => {
            sound.playClick();
            setTab('INBOX');
          }}
          className={`relative py-2.5 px-3 rounded-xl border text-xs font-bold flex items-center justify-center gap-1.5 transition-all ${
            tab === 'INBOX'
              ? 'bg-[#c9a44c] text-stone-950 border-[#f5e3b0]'
              : 'bg-slate-900 text-slate-200 border-slate-800 hover:border-[#c9a44c]/40'
          }`}
        >
          <span className="material-symbols-outlined text-[18px]">inbox</span>
          <span>受信箱</span>
          {(unreadCount > 0 || unclaimedCount > 0) && (
            <span className="px-1.5 py-0.5 rounded-full bg-rose-600 text-white text-[10px] font-black leading-none">
              {Math.max(unreadCount, unclaimedCount)}
            </span>
          )}
        </button>

        <button
          type="button"
          onClick={() => {
            sound.playClick();
            setTab('DM');
          }}
          className={`py-2.5 px-3 rounded-xl border text-xs font-bold flex items-center justify-center gap-1.5 transition-all ${
            tab === 'DM'
              ? 'bg-[#c9a44c] text-stone-950 border-[#f5e3b0]'
              : 'bg-slate-900 text-slate-200 border-slate-800 hover:border-[#c9a44c]/40'
          }`}
        >
          <span className="material-symbols-outlined text-[18px]">chat</span>
          <span>DM送信</span>
        </button>

        <button
          type="button"
          onClick={() => {
            sound.playClick();
            setTab('TRANSFER');
          }}
          className={`py-2.5 px-3 rounded-xl border text-xs font-bold flex items-center justify-center gap-1.5 transition-all ${
            tab === 'TRANSFER'
              ? 'bg-[#c9a44c] text-stone-950 border-[#f5e3b0]'
              : 'bg-slate-900 text-slate-200 border-slate-800 hover:border-[#c9a44c]/40'
          }`}
        >
          <span className="material-symbols-outlined text-[18px]">redeem</span>
          <span>ゴールド・竜晶石を渡す</span>
        </button>
      </div>

      {/* INBOX */}
      {tab === 'INBOX' && (
        <div className="space-y-3">
          {mails.length > 0 && unreadCount > 0 && (
            <div className="flex justify-end">
              <button
                type="button"
                onClick={handleMarkAllRead}
                className="text-[11px] font-bold text-[#dfbc67] hover:underline flex items-center gap-1"
              >
                <span className="material-symbols-outlined text-[15px]">done_all</span>
                すべて既読にする
              </button>
            </div>
          )}

          {mails.length === 0 ? (
            <div className="rounded-2xl bg-slate-900 border border-slate-800 p-12 text-center space-y-2">
              <span className="material-symbols-outlined text-4xl text-slate-600">mark_email_read</span>
              <div className="text-xs text-slate-400">受信メールはまだありません。</div>
            </div>
          ) : (
            mails.map(m => {
              const isTransfer = m.type === 'TRANSFER_GOLD' || m.type === 'TRANSFER_GEMS';
              const isUnclaimed = isTransfer && !m.claimed;
              const isUnread = !m.read || isUnclaimed;
              const iconName =
                m.type === 'TRANSFER_GOLD'
                  ? 'paid'
                  : m.type === 'TRANSFER_GEMS'
                  ? 'diamond'
                  : m.type === 'SYSTEM'
                  ? 'campaign'
                  : 'chat';

              return (
                <div
                  key={m.id}
                  className={`rounded-xl border p-4 space-y-2.5 transition-all ${
                    isUnclaimed
                      ? 'bg-amber-950/25 border-amber-400/70'
                      : isUnread
                      ? 'bg-slate-900 border-[#c9a44c]/60'
                      : 'bg-slate-950/80 border-slate-800'
                  }`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-start gap-3 min-w-0">
                      <div className="w-9 h-9 rounded-lg bg-stone-950 border border-[#c9a44c]/30 flex items-center justify-center shrink-0">
                        <span className={`material-symbols-outlined text-[20px] ${
                          m.type === 'TRANSFER_GEMS' ? 'text-cyan-300' :
                          m.type === 'TRANSFER_GOLD' ? 'text-amber-300' :
                          m.type === 'SYSTEM' ? 'text-rose-300' : 'text-emerald-300'
                        }`}>
                          {iconName}
                        </span>
                      </div>
                      <div className="min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          {isUnread && (
                            <span className="w-2 h-2 rounded-full bg-rose-500 shrink-0" />
                          )}
                          <span className="text-sm font-black text-slate-100 truncate">{m.subject}</span>
                          {isUnclaimed && (
                            <span className="px-1.5 py-0.5 rounded bg-amber-400 text-stone-950 text-[10px] font-black">
                              未受取
                            </span>
                          )}
                        </div>
                        <div className="text-[11px] text-stone-400 font-mono mt-0.5">
                          差出人: {m.senderName} · {new Date(m.createdAt).toLocaleString('ja-JP')}
                        </div>
                      </div>
                    </div>

                    {isTransfer && typeof m.amount === 'number' && (
                      <div className="shrink-0 text-right font-mono font-black text-sm tabular-nums flex items-center gap-1">
                        {m.type === 'TRANSFER_GOLD' ? (
                          <><GoldCoinIcon className="w-4 h-4" /><span className="text-amber-300">{m.amount.toLocaleString()} G</span></>
                        ) : (
                          <><DragonGemIcon className="w-4 h-4" /><span className="text-cyan-300">{m.amount.toLocaleString()}</span></>
                        )}
                      </div>
                    )}
                  </div>

                  <p className="text-xs text-slate-200 whitespace-pre-wrap leading-relaxed pl-12">
                    {m.body}
                  </p>

                  <div className="flex items-center justify-end gap-2 pt-1">
                    {m.type === 'DM' && (
                      <button
                        type="button"
                        onClick={() => {
                          sound.playClick();
                          setDmTo(m.senderName);
                          setDmSubject(`Re: ${m.subject}`);
                          setTab('DM');
                        }}
                        className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-[11px] font-bold text-emerald-300 flex items-center gap-1"
                      >
                        <span className="material-symbols-outlined text-[15px]">reply</span>
                        返信
                      </button>
                    )}

                    {isUnclaimed && (
                      <button
                        type="button"
                        disabled={busyId === m.id}
                        onClick={() => handleClaim(m)}
                        className="px-4 py-1.5 rounded-lg bg-gradient-to-b from-amber-300 to-amber-500 hover:from-amber-200 hover:to-amber-400 disabled:opacity-50 text-stone-950 font-black text-xs flex items-center gap-1"
                      >
                        <span className="material-symbols-outlined text-[16px]">redeem</span>
                        <span>{busyId === m.id ? '受取中…' : '受け取る'}</span>
                      </button>
                    )}

                    {!isUnclaimed && (
                      <button
                        type="button"
                        disabled={busyId === m.id}
                        onClick={() => handleDelete(m.id)}
                        className="px-2.5 py-1.5 rounded-lg bg-stone-900 hover:bg-rose-950/60 border border-stone-800 hover:border-rose-500/40 text-[11px] text-stone-400 hover:text-rose-200 flex items-center gap-1"
                      >
                        <span className="material-symbols-outlined text-[15px]">delete</span>
                        削除
                      </button>
                    )}
                  </div>
                </div>
              );
            })
          )}
        </div>
      )}

      {/* DM COMPOSE */}
      {tab === 'DM' && (
        <form
          onSubmit={handleSendDm}
          className="rounded-2xl bg-slate-900 border border-[#c9a44c]/40 p-5 space-y-4"
        >
          <h2 className="text-sm font-black text-[#f5df9e] flex items-center gap-1.5">
            <span className="material-symbols-outlined text-[18px]">send</span>
            <span>ダイレクトメール（DM）を送る</span>
          </h2>

          {friendList.length > 0 && (
            <div className="space-y-1.5">
              <div className="text-[11px] text-stone-400">フレンドから選ぶ</div>
              <div className="flex flex-wrap gap-1.5">
                {friendList.map(f => (
                  <button
                    key={f.name}
                    type="button"
                    onClick={() => {
                      sound.playClick();
                      setDmTo(f.name);
                    }}
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border ${
                      dmTo === f.name
                        ? 'bg-emerald-500/20 border-emerald-400 text-emerald-200'
                        : 'bg-slate-950 border-slate-700 text-slate-300 hover:border-slate-500'
                    }`}
                  >
                    {f.name}
                  </button>
                ))}
              </div>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1">
              <label className="text-[11px] font-bold text-stone-300">宛先アカウント名</label>
              <input
                type="text"
                value={dmTo}
                onChange={e => setDmTo(e.target.value)}
                placeholder="相手のアカウント名を入力"
                className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-xs text-white focus:border-[#c9a44c] outline-none"
              />
            </div>
            <div className="space-y-1">
              <label className="text-[11px] font-bold text-stone-300">件名（任意）</label>
              <input
                type="text"
                value={dmSubject}
                onChange={e => setDmSubject(e.target.value)}
                placeholder="例: 一緒にダンジョン行こう！"
                maxLength={60}
                className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-xs text-white focus:border-[#c9a44c] outline-none"
              />
            </div>
          </div>

          <div className="space-y-1">
            <label className="text-[11px] font-bold text-stone-300">メッセージ</label>
            <textarea
              value={dmBody}
              onChange={e => setDmBody(e.target.value)}
              rows={4}
              maxLength={500}
              placeholder="メッセージを入力してください…"
              className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-xs text-white focus:border-[#c9a44c] outline-none resize-none"
            />
          </div>

          <div className="flex justify-end">
            <button
              type="submit"
              disabled={sendingDm}
              className="px-6 py-2.5 rounded-xl bg-gradient-to-b from-[#eed489] to-[#b58d34] hover:from-[#f8e3a4] disabled:opacity-50 text-stone-950 font-black text-xs flex items-center gap-1.5"
            >
              <span className="material-symbols-outlined text-[16px]">send</span>
              <span>{sendingDm ? '送信中…' : 'DMを送信'}</span>
            </button>
          </div>
        </form>
      )}

      {/* TRANSFER */}
      {tab === 'TRANSFER' && (
        <form
          onSubmit={handleSendTransfer}
          className="rounded-2xl bg-slate-900 border border-[#c9a44c]/40 p-5 space-y-4"
        >
          <div className="space-y-1">
            <h2 className="text-sm font-black text-[#f5df9e] flex items-center gap-1.5">
              <span className="material-symbols-outlined text-[18px]">redeem</span>
              <span>アカウント名を指定してゴールド・竜晶石を渡す</span>
            </h2>
            <p className="text-[11px] text-stone-400">
              送った資産は相手の「メール受信箱」に届き、相手が受け取るボタンを押すと残高に加算されます。
            </p>
          </div>

          {friendList.length > 0 && (
            <div className="space-y-1.5">
              <div className="text-[11px] text-stone-400">フレンドから選ぶ</div>
              <div className="flex flex-wrap gap-1.5">
                {friendList.map(f => (
                  <button
                    key={f.name}
                    type="button"
                    onClick={() => {
                      sound.playClick();
                      setTxTo(f.name);
                    }}
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border ${
                      txTo === f.name
                        ? 'bg-amber-500/20 border-amber-400 text-amber-200'
                        : 'bg-slate-950 border-slate-700 text-slate-300 hover:border-slate-500'
                    }`}
                  >
                    {f.name}
                  </button>
                ))}
              </div>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1">
              <label className="text-[11px] font-bold text-stone-300">渡す相手のアカウント名</label>
              <input
                type="text"
                value={txTo}
                onChange={e => setTxTo(e.target.value)}
                placeholder="相手のアカウント名を入力"
                className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-xs text-white focus:border-[#c9a44c] outline-none"
              />
            </div>

            <div className="space-y-1">
              <label className="text-[11px] font-bold text-stone-300">渡す通貨</label>
              <div className="grid grid-cols-2 gap-1.5 p-1 bg-slate-950 rounded-xl border border-slate-700">
                <button
                  type="button"
                  onClick={() => {
                    sound.playClick();
                    setTxCurrency('GOLD');
                  }}
                  className={`py-1.5 rounded-lg text-xs font-bold flex items-center justify-center gap-1 ${
                    txCurrency === 'GOLD' ? 'bg-amber-400 text-stone-950' : 'text-stone-300 hover:bg-slate-900'
                  }`}
                >
                  <GoldCoinIcon className="w-3.5 h-3.5" />
                  <span>ゴールド</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    sound.playClick();
                    setTxCurrency('GEMS');
                  }}
                  className={`py-1.5 rounded-lg text-xs font-bold flex items-center justify-center gap-1 ${
                    txCurrency === 'GEMS' ? 'bg-cyan-400 text-stone-950' : 'text-stone-300 hover:bg-slate-900'
                  }`}
                >
                  <DragonGemIcon className="w-3.5 h-3.5" />
                  <span>竜晶石</span>
                </button>
              </div>
            </div>
          </div>

          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-[11px]">
              <label className="font-bold text-stone-300">金額</label>
              <span className="font-mono text-stone-400 tabular-nums">
                所持: <strong className={txCurrency === 'GOLD' ? 'text-amber-300' : 'text-cyan-300'}>
                  {(txCurrency === 'GOLD' ? hunter.gold : hunter.gems).toLocaleString()}
                </strong> {txCurrency === 'GOLD' ? 'G' : '竜晶石'}
              </span>
            </div>
            <input
              type="number"
              min={1}
              value={txAmount}
              onChange={e => setTxAmount(e.target.value)}
              className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-sm font-mono text-white focus:border-[#c9a44c] outline-none"
            />
            <div className="flex flex-wrap gap-1.5">
              {(txCurrency === 'GOLD' ? [1000, 5000, 10000, 50000, 100000] : [50, 100, 300, 500, 1000]).map(v => (
                <button
                  key={v}
                  type="button"
                  onClick={() => {
                    sound.playClick();
                    setTxAmount(String(v));
                  }}
                  className="px-2.5 py-1 rounded-lg bg-slate-950 border border-slate-700 hover:border-[#c9a44c]/60 text-[11px] font-mono text-stone-200 tabular-nums"
                >
                  {v.toLocaleString()}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-1">
            <label className="text-[11px] font-bold text-stone-300">メッセージ（任意）</label>
            <input
              type="text"
              value={txNote}
              onChange={e => setTxNote(e.target.value)}
              maxLength={300}
              placeholder="いつもありがとう！"
              className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-xs text-white focus:border-[#c9a44c] outline-none"
            />
          </div>

          <div className="flex justify-end">
            <button
              type="submit"
              disabled={sendingTx}
              className="px-6 py-2.5 rounded-xl bg-gradient-to-b from-amber-300 to-amber-500 hover:from-amber-200 disabled:opacity-50 text-stone-950 font-black text-xs flex items-center gap-1.5"
            >
              <span className="material-symbols-outlined text-[16px]">redeem</span>
              <span>{sendingTx ? '送付中…' : 'メールで譲渡を送る'}</span>
            </button>
          </div>
        </form>
      )}
    </div>
  );
};
