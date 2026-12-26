import React, { useState } from 'react';
import {
  Users,
  UserPlus,
  UserCheck,
  UserMinus,
  Check,
  X,
  Clock,
  Trophy,
  RefreshCw,
  AlertCircle,
  CheckCircle2,
  LogIn,
} from 'lucide-react';
import { AccountInfo, FriendsState } from '../types/game';
import { AvatarImage } from './AvatarImage';
import { PlayerProfileModal } from './PlayerProfileModal';
import { sound } from '../utils/audio';

interface FriendsViewProps {
  account: AccountInfo | null;
  sessionToken: string | null;
  friendsState: FriendsState;
  onFriendsStateChange: (next: FriendsState) => void;
  onRefreshFriends: () => Promise<void>;
  onSendFriendRequest: (targetName: string) => Promise<{ ok: boolean; message: string }>;
  onOpenAccount: () => void;
  onOpenRanking: () => void;
  rentedFriendName?: string | null;
  onRentFriend?: (friend: { name: string; powerScore: number } | null) => void;
}

export const FriendsView: React.FC<FriendsViewProps> = ({
  account,
  sessionToken,
  friendsState,
  onFriendsStateChange,
  onRefreshFriends,
  onSendFriendRequest,
  onOpenAccount,
  onOpenRanking,
  rentedFriendName,
  onRentFriend,
}) => {
  const [targetName, setTargetName] = useState('');
  const [busyId, setBusyId] = useState<string | null>(null);
  const [sending, setSending] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [inspectName, setInspectName] = useState<string | null>(null);
  const [notice, setNotice] = useState<{ kind: 'ok' | 'err'; text: string } | null>(null);

  const showNotice = (kind: 'ok' | 'err', text: string) => {
    setNotice({ kind, text });
    window.setTimeout(() => setNotice(prev => (prev?.text === text ? null : prev)), 4000);
  };

  const handleSubmitRequest = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = targetName.trim();
    if (!trimmed) {
      showNotice('err', 'プレイヤー名を入力してください。');
      return;
    }
    setSending(true);
    try {
      const res = await onSendFriendRequest(trimmed);
      showNotice(res.ok ? 'ok' : 'err', res.message);
      if (res.ok) {
        sound.playFanfare();
        setTargetName('');
      }
    } finally {
      setSending(false);
    }
  };

  const handleAccept = async (reqId: string, senderName: string) => {
    if (!sessionToken) return;
    setBusyId(reqId);
    try {
      const res = await fetch(`/api/friends/accept/${encodeURIComponent(reqId)}`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${sessionToken}` },
      });
      const data = await res.json();
      if (!res.ok) {
        showNotice('err', data.error || '承認に失敗しました。');
        return;
      }
      sound.playFanfare();
      onFriendsStateChange({
        friends: data.friends || [],
        incoming: data.incoming || [],
        outgoing: data.outgoing || [],
      });
      showNotice('ok', `「${senderName}」とフレンドになりました。`);
    } catch {
      showNotice('err', '通信に失敗しました。');
    } finally {
      setBusyId(null);
    }
  };

  const handleRejectOrCancel = async (reqId: string, label: string) => {
    if (!sessionToken) return;
    setBusyId(reqId);
    try {
      const res = await fetch(`/api/friends/reject/${encodeURIComponent(reqId)}`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${sessionToken}` },
      });
      const data = await res.json();
      if (!res.ok) {
        showNotice('err', data.error || `${label}に失敗しました。`);
        return;
      }
      sound.playClick();
      onFriendsStateChange({
        friends: data.friends || [],
        incoming: data.incoming || [],
        outgoing: data.outgoing || [],
      });
      showNotice('ok', `申請を${label}しました。`);
    } catch {
      showNotice('err', '通信に失敗しました。');
    } finally {
      setBusyId(null);
    }
  };

  const handleRemoveFriend = async (nameKey: string, name: string) => {
    if (!sessionToken) return;
    setBusyId(`rm_${nameKey}`);
    try {
      const res = await fetch(`/api/friends/${encodeURIComponent(nameKey)}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${sessionToken}` },
      });
      const data = await res.json();
      if (!res.ok) {
        showNotice('err', data.error || 'フレンド解除に失敗しました。');
        return;
      }
      sound.playClick();
      onFriendsStateChange({
        friends: data.friends || [],
        incoming: data.incoming || [],
        outgoing: data.outgoing || [],
      });
      showNotice('ok', `「${name}」をフレンドから解除しました。`);
    } catch {
      showNotice('err', '通信に失敗しました。');
    } finally {
      setBusyId(null);
    }
  };

  const handleManualRefresh = async () => {
    sound.playClick();
    setRefreshing(true);
    try {
      await onRefreshFriends();
    } finally {
      setRefreshing(false);
    }
  };

  if (!account || !sessionToken) {
    return (
      <div className="w-full max-w-3xl mx-auto px-4 py-12">
        <div className="royal-surface rounded-2xl p-8 text-center space-y-5">
          <div className="w-14 h-14 mx-auto rounded-2xl bg-[#1d1810] border border-[#c9a44c]/50 flex items-center justify-center">
            <Users className="w-7 h-7 text-[#dfbc67]" />
          </div>
          <div className="space-y-2">
            <h1 className="text-2xl font-black font-serif royal-text-gold">フレンド</h1>
            <p className="text-xs sm:text-sm text-stone-300 leading-relaxed max-w-md mx-auto">
              フレンド機能を使うにはアカウントログインが必要です。名前検索やランキングから他のハンターへ申請を送ることができます。
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              sound.playClick();
              onOpenAccount();
            }}
            className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-gradient-to-b from-[#edd181] via-[#c9a145] to-[#9b7422] text-[#141008] font-black text-xs sm:text-sm border border-[#fbf0cc]/70"
          >
            <LogIn className="w-4 h-4" />
            <span>ログイン / 新規登録</span>
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="w-full max-w-5xl mx-auto px-3 sm:px-5 py-6 space-y-6">
      {/* Header & Name Search Request Form */}
      <div className="royal-surface rounded-2xl p-5 sm:p-6 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2 text-[11px] font-serif tracking-[0.2em] text-[#c9a44c]">
              <Users className="w-3.5 h-3.5" />
              <span>FRIENDS</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-black font-serif royal-text-gold">
              フレンド
            </h1>
            <p className="text-xs text-stone-300">
              プレイヤー名を入力するか、ランキングの各行から直接フレンド申請を送ることができます。
            </p>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => {
                sound.playClick();
                onOpenRanking();
              }}
              className="px-3.5 py-2.5 rounded-xl bg-[#15120d] hover:bg-[#1f1a12] border border-[#c9a44c]/45 text-[#ebd494] text-xs font-bold flex items-center gap-1.5 transition-colors"
            >
              <Trophy className="w-4 h-4 text-[#d4af57]" />
              <span>ランキングから探す</span>
            </button>

            <button
              type="button"
              onClick={handleManualRefresh}
              disabled={refreshing}
              className="p-2.5 rounded-xl bg-[#15120d] hover:bg-[#1f1a12] border border-[#c9a44c]/35 text-[#d4af57] transition-colors disabled:opacity-50"
              title="最新状態に更新"
            >
              <RefreshCw className={`w-4 h-4 ${refreshing ? 'animate-spin' : ''}`} />
            </button>
          </div>
        </div>

        <form onSubmit={handleSubmitRequest} className="flex flex-col sm:flex-row gap-2.5">
          <input
            type="text"
            value={targetName}
            onChange={e => setTargetName(e.target.value)}
            maxLength={20}
            placeholder="フレンド申請したいプレイヤー名を入力..."
            className="flex-1 bg-[#0a0907] border border-[#c9a44c]/35 focus:border-[#d4af57] rounded-xl px-4 py-2.5 text-sm text-stone-100 placeholder:text-stone-500 focus:outline-none"
          />
          <button
            type="submit"
            disabled={sending}
            className="px-5 py-2.5 rounded-xl bg-gradient-to-b from-[#e5c874] via-[#c9a247] to-[#a77e28] hover:from-[#f0d88d] hover:to-[#ba8f31] disabled:opacity-50 text-[#171209] font-black text-xs border border-[#f7e7b8]/70 flex items-center justify-center gap-1.5 whitespace-nowrap"
          >
            <UserPlus className="w-4 h-4" />
            <span>{sending ? '送信中…' : 'フレンド申請'}</span>
          </button>
        </form>

        {notice && (
          <div
            className={`px-3.5 py-2.5 rounded-xl border text-xs font-bold flex items-center gap-2 ${
              notice.kind === 'ok'
                ? 'bg-[#121a14] border-emerald-700/60 text-emerald-200'
                : 'bg-[#1f1214] border-rose-700/60 text-rose-200'
            }`}
          >
            {notice.kind === 'ok' ? <CheckCircle2 className="w-4 h-4 shrink-0" /> : <AlertCircle className="w-4 h-4 shrink-0" />}
            <span>{notice.text}</span>
          </div>
        )}
      </div>

      {/* Incoming & Outgoing Requests */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* Incoming */}
        <section className="royal-surface rounded-2xl p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-black text-[#f0d896] flex items-center gap-2">
              <UserPlus className="w-4 h-4 text-[#d4af57]" />
              <span>届いたフレンド申請</span>
            </h2>
            <span className="text-[11px] font-mono text-stone-400">
              {friendsState.incoming.length}件
            </span>
          </div>

          {friendsState.incoming.length === 0 ? (
            <div className="text-xs text-stone-500 py-6 text-center border border-dashed border-stone-800 rounded-xl">
              現在届いている申請はありません。
            </div>
          ) : (
            <div className="space-y-2">
              {friendsState.incoming.map(req => (
                <div
                  key={req.id}
                  className="royal-rank-row rounded-xl p-3 flex items-center justify-between gap-2"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <AvatarImage
                      src={req.fromAvatarUrl}
                      alt={req.fromName}
                      sizeClass="w-9 h-9"
                      borderClass="border border-[#c9a44c]/45"
                    />
                    <div className="min-w-0">
                      <div className="text-xs font-bold text-stone-100 truncate">{req.fromName}</div>
                      <div className="text-[10px] text-stone-400 font-mono truncate">
                        {req.jobName} · Lv.{req.level} · {req.powerScore.toLocaleString()} PT
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      disabled={busyId === req.id}
                      onClick={() => handleAccept(req.id, req.fromName)}
                      className="p-1.5 rounded-lg bg-emerald-700/80 hover:bg-emerald-600 text-white disabled:opacity-50"
                      title="承認"
                    >
                      <Check className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      disabled={busyId === req.id}
                      onClick={() => handleRejectOrCancel(req.id, '拒否')}
                      className="p-1.5 rounded-lg bg-stone-800 hover:bg-rose-900/80 text-stone-300 hover:text-rose-200 disabled:opacity-50"
                      title="拒否"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Outgoing */}
        <section className="royal-surface rounded-2xl p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-black text-stone-200 flex items-center gap-2">
              <Clock className="w-4 h-4 text-[#c9a44c]" />
              <span>送信した申請</span>
            </h2>
            <span className="text-[11px] font-mono text-stone-400">
              {friendsState.outgoing.length}件
            </span>
          </div>

          {friendsState.outgoing.length === 0 ? (
            <div className="text-xs text-stone-500 py-6 text-center border border-dashed border-stone-800 rounded-xl">
              承認待ちの送信申請はありません。
            </div>
          ) : (
            <div className="space-y-2">
              {friendsState.outgoing.map(req => (
                <div
                  key={req.id}
                  className="royal-rank-row rounded-xl p-3 flex items-center justify-between gap-2"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <AvatarImage
                      src={req.toAvatarUrl}
                      alt={req.toName}
                      sizeClass="w-9 h-9"
                      borderClass="border border-stone-700"
                    />
                    <div className="min-w-0">
                      <div className="text-xs font-bold text-stone-100 truncate">{req.toName}</div>
                      <div className="text-[10px] text-stone-400 font-mono">承認待ち</div>
                    </div>
                  </div>
                  <button
                    type="button"
                    disabled={busyId === req.id}
                    onClick={() => handleRejectOrCancel(req.id, '取り消し')}
                    className="px-2.5 py-1.5 rounded-lg bg-stone-900 hover:bg-rose-950/70 border border-stone-700 hover:border-rose-700/60 text-stone-300 hover:text-rose-200 text-[10px] font-bold disabled:opacity-50"
                  >
                    取消
                  </button>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>

      {/* Friends List */}
      <section className="royal-surface rounded-2xl p-5 space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-black font-serif text-[#ebd494] flex items-center gap-2">
            <UserCheck className="w-4 h-4 text-emerald-400" />
            <span>フレンド一覧</span>
          </h2>
          <span className="text-[11px] font-mono text-stone-400">
            {friendsState.friends.length}人
          </span>
        </div>

        {friendsState.friends.length === 0 ? (
          <div className="text-xs text-stone-400 py-8 text-center border border-dashed border-stone-800 rounded-xl space-y-2">
            <div>まだフレンドが登録されていません。</div>
            <div className="text-[11px] text-stone-500">
              上の検索欄に名前を入力するか、ランキング画面から申請を送ってみましょう。
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {friendsState.friends.map(friend => (
              <div
                key={friend.nameKey}
                className="royal-rank-row-top10 rounded-xl p-3.5 flex items-center justify-between gap-3"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <AvatarImage
                    src={friend.avatarUrl}
                    alt={friend.name}
                    sizeClass="w-11 h-11"
                    borderClass="border border-[#c9a44c]/55"
                  />
                  <div className="min-w-0">
                    <div className="text-sm font-black text-stone-100 truncate">
                      {friend.name}
                    </div>
                    <div className="text-[11px] text-stone-400 font-mono truncate">
                      {friend.jobName} · Lv.{friend.level} · HR{friend.hr}
                    </div>
                    <div className="text-[11px] text-[#dfbc67] font-mono font-bold tabular-nums">
                      戦闘力 {friend.powerScore.toLocaleString()} PT
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  {onRentFriend && (
                    <button
                      type="button"
                      onClick={() => {
                        sound.playFanfare();
                        const isSame = rentedFriendName === friend.name;
                        onRentFriend(isSame ? null : { name: friend.name, powerScore: friend.powerScore });
                      }}
                      className={`px-2.5 py-2 rounded-lg text-[10px] font-black border transition-colors ${
                        rentedFriendName === friend.name
                          ? 'bg-emerald-500 text-stone-950 border-emerald-300'
                          : 'bg-emerald-950/60 hover:bg-emerald-900 border-emerald-500/50 text-emerald-200'
                      }`}
                    >
                      {rentedFriendName === friend.name ? '助っ人中' : '助っ人'}
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      sound.playClick();
                      setInspectName(friend.name);
                    }}
                    className="px-2.5 py-2 rounded-lg bg-stone-950/90 hover:bg-amber-950/50 border border-[#c9a44c]/45 text-[#ebd494] text-[10px] font-bold flex items-center gap-1 transition-colors"
                    title="装備を見る"
                  >
                    <span className="material-symbols-outlined text-sm">visibility</span>
                    <span>装備</span>
                  </button>
                  <button
                    type="button"
                    disabled={busyId === `rm_${friend.nameKey}`}
                    onClick={() => handleRemoveFriend(friend.nameKey, friend.name)}
                    className="p-2 rounded-lg bg-stone-950/80 hover:bg-rose-950/70 border border-stone-800 hover:border-rose-700/60 text-stone-400 hover:text-rose-300 transition-colors shrink-0 disabled:opacity-50"
                    title="フレンド解除"
                  >
                    <UserMinus className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {inspectName && (
        <PlayerProfileModal
          playerName={inspectName}
          onClose={() => setInspectName(null)}
        />
      )}
    </div>
  );
};
