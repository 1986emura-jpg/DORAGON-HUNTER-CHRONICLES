import React, { useState, useEffect, useCallback, useRef } from 'react';
import {
  Shield,
  Users,
  MessageSquare,
  Swords,
  Send,
  Plus,
  LogOut,
  Trophy,
  Crown,
  RefreshCw,
  AlertCircle,
  CheckCircle2,
  X,
} from 'lucide-react';
import { AccountInfo, GuildBattleLog, GuildOverview, GuildSummary } from '../types/game';
import { AvatarImage } from './AvatarImage';
import { sound } from '../utils/audio';

interface GuildViewProps {
  account: AccountInfo | null;
  sessionToken: string | null;
  guildUpdateTick: number;
  onOpenAccount: () => void;
}

const EMBLEM_COLORS: Record<string, { label: string; badge: string; ring: string }> = {
  amber: { label: '黄金', badge: 'bg-amber-500/25 border-amber-400 text-amber-200', ring: 'border-amber-400/60' },
  cyan: { label: '蒼穹', badge: 'bg-cyan-500/25 border-cyan-400 text-cyan-200', ring: 'border-cyan-400/60' },
  rose: { label: '紅蓮', badge: 'bg-rose-500/25 border-rose-400 text-rose-200', ring: 'border-rose-400/60' },
  emerald: { label: '翠玉', badge: 'bg-emerald-500/25 border-emerald-400 text-emerald-200', ring: 'border-emerald-400/60' },
  violet: { label: '紫電', badge: 'bg-violet-500/25 border-violet-400 text-violet-200', ring: 'border-violet-400/60' },
  indigo: { label: '星夜', badge: 'bg-indigo-500/25 border-indigo-400 text-indigo-200', ring: 'border-indigo-400/60' },
};

export const GuildView: React.FC<GuildViewProps> = ({
  account,
  sessionToken,
  guildUpdateTick,
  onOpenAccount,
}) => {
  const [overview, setOverview] = useState<GuildOverview>({
    myGuild: null,
    guilds: [],
    battleLogs: [],
  });
  const [tab, setTab] = useState<'HOME' | 'CHAT' | 'BATTLE' | 'LIST'>('HOME');
  const [loading, setLoading] = useState(false);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<{ kind: 'ok' | 'err'; text: string } | null>(null);

  // Create form state
  const [newName, setNewName] = useState('');
  const [newTag, setNewTag] = useState('');
  const [newColor, setNewColor] = useState('amber');
  const [newDesc, setNewDesc] = useState('');

  // Guild chat state
  const [chatInput, setChatInput] = useState('');
  const chatEndRef = useRef<HTMLDivElement>(null);

  // Battle result modal
  const [battleModal, setBattleModal] = useState<{ won: boolean; log: GuildBattleLog } | null>(null);

  const showNotice = (kind: 'ok' | 'err', text: string) => {
    setNotice({ kind, text });
    window.setTimeout(() => setNotice(prev => (prev?.text === text ? null : prev)), 4500);
  };

  const fetchOverview = useCallback(async () => {
    setLoading(true);
    try {
      const headers: Record<string, string> = {};
      if (sessionToken) headers.Authorization = `Bearer ${sessionToken}`;
      const res = await fetch('/api/guilds', { headers });
      if (!res.ok) return;
      const data = await res.json();
      setOverview({
        myGuild: data.myGuild || null,
        guilds: Array.isArray(data.guilds) ? data.guilds : [],
        battleLogs: Array.isArray(data.battleLogs) ? data.battleLogs : [],
      });
    } catch {
      // ignore transient errors
    } finally {
      setLoading(false);
    }
  }, [sessionToken]);

  useEffect(() => {
    fetchOverview();
  }, [fetchOverview, guildUpdateTick]);

  useEffect(() => {
    if (tab === 'CHAT') {
      chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [overview.myGuild?.messages.length, tab]);

  const handleCreateGuild = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!account || !sessionToken) {
      onOpenAccount();
      return;
    }
    if (!newName.trim()) {
      showNotice('err', 'ギルド名を入力してください。');
      return;
    }
    setBusy(true);
    try {
      const res = await fetch('/api/guilds/create', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${sessionToken}`,
        },
        body: JSON.stringify({
          name: newName.trim(),
          tag: newTag.trim(),
          emblemColor: newColor,
          description: newDesc.trim(),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        showNotice('err', data.error || 'ギルド作成に失敗しました。');
        return;
      }
      sound.playFanfare();
      setOverview({ myGuild: data.myGuild, guilds: data.guilds, battleLogs: data.battleLogs });
      setNewName('');
      setNewTag('');
      setNewDesc('');
      setTab('HOME');
      showNotice('ok', `ギルド「${data.myGuild?.name}」を創設しました！`);
    } catch {
      showNotice('err', '通信エラーが発生しました。');
    } finally {
      setBusy(false);
    }
  };

  const handleJoinGuild = async (guild: GuildSummary) => {
    if (!account || !sessionToken) {
      onOpenAccount();
      return;
    }
    setBusy(true);
    try {
      const res = await fetch(`/api/guilds/${guild.id}/join`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${sessionToken}` },
      });
      const data = await res.json();
      if (!res.ok) {
        showNotice('err', data.error || '参加に失敗しました。');
        return;
      }
      sound.playFanfare();
      setOverview({ myGuild: data.myGuild, guilds: data.guilds, battleLogs: data.battleLogs });
      setTab('HOME');
      showNotice('ok', `ギルド「${guild.name}」に参加しました！`);
    } catch {
      showNotice('err', '通信エラーが発生しました。');
    } finally {
      setBusy(false);
    }
  };

  const handleLeaveGuild = async () => {
    if (!account || !sessionToken) return;
    setBusy(true);
    try {
      const res = await fetch('/api/guilds/leave', {
        method: 'POST',
        headers: { Authorization: `Bearer ${sessionToken}` },
      });
      const data = await res.json();
      if (!res.ok) {
        showNotice('err', data.error || '脱退に失敗しました。');
        return;
      }
      sound.playClick();
      setOverview({ myGuild: data.myGuild, guilds: data.guilds, battleLogs: data.battleLogs });
      showNotice('ok', 'ギルドを脱退しました。');
    } catch {
      showNotice('err', '通信エラーが発生しました。');
    } finally {
      setBusy(false);
    }
  };

  const handleSendChat = async (e: React.FormEvent) => {
    e.preventDefault();
    const text = chatInput.trim();
    if (!text || !sessionToken) return;
    setChatInput('');
    try {
      const res = await fetch('/api/guilds/chat', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${sessionToken}`,
        },
        body: JSON.stringify({ text }),
      });
      const data = await res.json();
      if (!res.ok) {
        showNotice('err', data.error || '送信に失敗しました。');
        return;
      }
      sound.playClick();
      setOverview({ myGuild: data.myGuild, guilds: data.guilds, battleLogs: data.battleLogs });
    } catch {
      showNotice('err', '通信エラーが発生しました。');
    }
  };

  const handleBattleGuild = async (target: GuildSummary) => {
    if (!account || !sessionToken) {
      onOpenAccount();
      return;
    }
    setBusy(true);
    sound.playTension();
    try {
      const res = await fetch(`/api/guilds/battle/${target.id}`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${sessionToken}` },
      });
      const data = await res.json();
      if (!res.ok) {
        showNotice('err', data.error || 'ギルド対決を開始できませんでした。');
        return;
      }
      if (data.won) sound.playFanfare();
      else sound.playSlash(true);
      setOverview({ myGuild: data.myGuild, guilds: data.guilds, battleLogs: data.battleLogs });
      setBattleModal({ won: data.won, log: data.battleLog });
    } catch {
      showNotice('err', '通信エラーが発生しました。');
    } finally {
      setBusy(false);
    }
  };

  const myGuild = overview.myGuild;
  const rivalGuilds = overview.guilds.filter(g => g.id !== myGuild?.id);

  return (
    <div className="w-full max-w-5xl mx-auto px-4 py-6 space-y-5">
      {/* Header Banner */}
      <div className="royal-surface rounded-2xl p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1.5">
          <div className="flex items-center gap-2 text-xs font-bold tracking-[0.2em] text-[#dfbc67]">
            <Shield className="w-4 h-4" />
            <span>PLAYER GUILD HALL</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-black font-serif royal-text-gold">
            {myGuild ? `[${myGuild.tag}] ${myGuild.name}` : 'プレイヤーギルド会館'}
          </h1>
          <p className="text-xs text-stone-300 leading-relaxed max-w-xl">
            {myGuild
              ? myGuild.description
              : 'ギルドを設立または参加して、仲間専用のギルドチャットや他ギルドとの総力戦「ギルド対決」に挑戦できます。'}
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {myGuild && (
            <div className="bg-black/75 border border-[#c9a44c]/50 rounded-xl px-4 py-2 text-center">
              <div className="text-[10px] text-[#d4af57]">ギルドPT</div>
              <div className="text-xl font-black font-mono royal-text-gold tabular-nums">
                {myGuild.points.toLocaleString()}
              </div>
              <div className="text-[10px] font-mono text-stone-400">
                {myGuild.wins}勝 {myGuild.losses}敗
              </div>
            </div>
          )}
          <button
            type="button"
            onClick={() => {
              sound.playClick();
              fetchOverview();
            }}
            className="p-3 rounded-xl bg-stone-950 border border-[#c9a44c]/40 text-[#dfbc67]"
            title="更新"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </div>

      {notice && (
        <div
          className={`px-4 py-3 rounded-xl border text-xs font-bold flex items-center gap-2 ${
            notice.kind === 'ok'
              ? 'bg-[#121a14] border-emerald-700/60 text-emerald-200'
              : 'bg-[#1f1214] border-rose-700/60 text-rose-200'
          }`}
        >
          {notice.kind === 'ok' ? <CheckCircle2 className="w-4 h-4 shrink-0" /> : <AlertCircle className="w-4 h-4 shrink-0" />}
          <span>{notice.text}</span>
        </div>
      )}

      {!account && (
        <div className="bg-slate-900 border border-amber-500/40 rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <p className="text-xs text-slate-300">
            ギルドの作成・参加・チャット・ギルド対決を行うにはアカウントログインが必要です。
          </p>
          <button
            type="button"
            onClick={onOpenAccount}
            className="px-4 py-2 rounded-xl bg-[#c9a44c] hover:bg-[#e1be68] text-stone-950 font-black text-xs shrink-0"
          >
            ログイン / 登録
          </button>
        </div>
      )}

      {/* Not in a guild: Create + Browse */}
      {!myGuild ? (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          {/* Create Guild Form */}
          <form
            onSubmit={handleCreateGuild}
            className="lg:col-span-5 bg-slate-900 border border-slate-800 rounded-2xl p-5 space-y-4 shadow-lg"
          >
            <div className="flex items-center gap-2">
              <Plus className="w-4 h-4 text-amber-400" />
              <h2 className="text-sm font-black font-serif text-slate-100">新しいギルドを設立</h2>
            </div>

            <div className="space-y-1">
              <label className="text-[11px] font-bold text-slate-300">ギルド名（2〜18文字）</label>
              <input
                type="text"
                maxLength={18}
                value={newName}
                onChange={e => setNewName(e.target.value)}
                placeholder="例: 竜星騎士団"
                className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-xs text-slate-100 focus:outline-none focus:border-amber-400"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <label className="text-[11px] font-bold text-slate-300">エンブレム文字（最大4字）</label>
                <input
                  type="text"
                  maxLength={4}
                  value={newTag}
                  onChange={e => setNewTag(e.target.value)}
                  placeholder="DSK"
                  className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-xs text-slate-100 uppercase focus:outline-none focus:border-amber-400"
                />
              </div>
              <div className="space-y-1">
                <label className="text-[11px] font-bold text-slate-300">カラー</label>
                <select
                  value={newColor}
                  onChange={e => setNewColor(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-xs text-slate-100 focus:outline-none focus:border-amber-400"
                >
                  {Object.entries(EMBLEM_COLORS).map(([k, v]) => (
                    <option key={k} value={k}>{v.label}</option>
                  ))}
                </select>
              </div>
            </div>

            <div className="space-y-1">
              <label className="text-[11px] font-bold text-slate-300">紹介文</label>
              <textarea
                rows={2}
                maxLength={80}
                value={newDesc}
                onChange={e => setNewDesc(e.target.value)}
                placeholder="ギルドの方針やメンバー募集メッセージ…"
                className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-xs text-slate-100 focus:outline-none focus:border-amber-400"
              />
            </div>

            <button
              type="submit"
              disabled={busy}
              className="w-full py-2.5 rounded-xl bg-gradient-to-b from-[#e5c874] to-[#b58d34] hover:from-[#f0d88d] hover:to-[#c59b3e] disabled:opacity-50 text-[#141008] font-black text-xs"
            >
              ギルドを作成する
            </button>
          </form>

          {/* Existing Guilds List */}
          <div className="lg:col-span-7 bg-slate-900 border border-slate-800 rounded-2xl p-5 space-y-3 shadow-lg">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-black font-serif text-slate-100 flex items-center gap-2">
                <Trophy className="w-4 h-4 text-amber-400" />
                <span>ギルド一覧 ({overview.guilds.length})</span>
              </h2>
            </div>

            {overview.guilds.length === 0 ? (
              <div className="py-12 text-center text-xs text-slate-500">
                まだギルドが設立されていません。左のフォームから最初のギルドを作ってみましょう！
              </div>
            ) : (
              <div className="space-y-2.5">
                {overview.guilds.map(g => {
                  const col = EMBLEM_COLORS[g.emblemColor] || EMBLEM_COLORS.amber;
                  return (
                    <div
                      key={g.id}
                      className={`p-3.5 rounded-xl bg-slate-950 border ${col.ring} flex flex-col sm:flex-row sm:items-center justify-between gap-3`}
                    >
                      <div className="flex items-start gap-3 min-w-0">
                        <span className={`px-2.5 py-1.5 rounded-lg border font-mono font-black text-xs shrink-0 ${col.badge}`}>
                          {g.tag}
                        </span>
                        <div className="min-w-0">
                          <div className="font-black text-sm text-slate-100 truncate">{g.name}</div>
                          <div className="text-[11px] text-slate-400 truncate">{g.description}</div>
                          <div className="text-[10px] font-mono text-slate-500 pt-0.5">
                            長: {g.leaderName} · 人数 {g.memberCount}/{g.maxMembers} · 総戦力 {g.totalPower.toLocaleString()} · {g.points}PT
                          </div>
                        </div>
                      </div>
                      <button
                        type="button"
                        disabled={busy || g.memberCount >= g.maxMembers}
                        onClick={() => handleJoinGuild(g)}
                        className="px-4 py-2 rounded-lg bg-amber-400 hover:bg-amber-300 disabled:opacity-40 text-slate-950 font-black text-xs shrink-0"
                      >
                        {g.memberCount >= g.maxMembers ? '満員' : '参加する'}
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      ) : (
        /* In a Guild: Tabs for Members, Guild Chat, Guild Battle, All Guilds */
        <div className="space-y-4">
          <div className="flex items-center justify-between flex-wrap gap-2">
            <div className="flex items-center gap-2 overflow-x-auto pb-1">
              {[
                { id: 'HOME', label: `メンバー (${myGuild.memberCount})`, icon: <Users className="w-3.5 h-3.5" /> },
                { id: 'CHAT', label: 'ギルドチャット', icon: <MessageSquare className="w-3.5 h-3.5" /> },
                { id: 'BATTLE', label: 'ギルド対決', icon: <Swords className="w-3.5 h-3.5" /> },
                { id: 'LIST', label: `全ギルド (${overview.guilds.length})`, icon: <Trophy className="w-3.5 h-3.5" /> },
              ].map(t => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => { sound.playClick(); setTab(t.id as any); }}
                  className={`px-4 py-2 rounded-xl text-xs font-bold whitespace-nowrap border flex items-center gap-1.5 transition-all ${
                    tab === t.id
                      ? 'bg-[#c9a44c] text-stone-950 border-[#f5e3b0]'
                      : 'bg-slate-900 text-slate-300 border-slate-800 hover:border-[#c9a44c]/40'
                  }`}
                >
                  {t.icon}
                  <span>{t.label}</span>
                </button>
              ))}
            </div>

            <button
              type="button"
              disabled={busy}
              onClick={handleLeaveGuild}
              className="px-3 py-1.5 rounded-lg bg-slate-900 hover:bg-rose-950/60 border border-slate-700 hover:border-rose-500/60 text-slate-400 hover:text-rose-300 text-xs font-bold flex items-center gap-1.5"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>脱退</span>
            </button>
          </div>

          {/* HOME: Members */}
          {tab === 'HOME' && (
            <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 space-y-4">
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-center font-mono">
                <div className="p-3 rounded-xl bg-slate-950 border border-slate-800">
                  <div className="text-[10px] text-slate-400">メンバー数</div>
                  <div className="text-lg font-black text-slate-100">{myGuild.memberCount}/{myGuild.maxMembers}</div>
                </div>
                <div className="p-3 rounded-xl bg-slate-950 border border-slate-800">
                  <div className="text-[10px] text-slate-400">総戦闘力</div>
                  <div className="text-lg font-black text-amber-300">{myGuild.totalPower.toLocaleString()}</div>
                </div>
                <div className="p-3 rounded-xl bg-slate-950 border border-slate-800">
                  <div className="text-[10px] text-slate-400">対決戦績</div>
                  <div className="text-lg font-black text-emerald-300">{myGuild.wins}勝 {myGuild.losses}敗</div>
                </div>
                <div className="p-3 rounded-xl bg-slate-950 border border-slate-800">
                  <div className="text-[10px] text-slate-400">ギルドPT</div>
                  <div className="text-lg font-black text-cyan-300">{myGuild.points.toLocaleString()}</div>
                </div>
              </div>

              <div className="space-y-2">
                {myGuild.members.map(m => (
                  <div
                    key={m.nameKey}
                    className="p-3 rounded-xl bg-slate-950 border border-slate-800 flex items-center justify-between gap-3"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <AvatarImage src={m.avatarUrl} alt={m.name} sizeClass="w-10 h-10" />
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <span className="font-bold text-sm text-slate-100 truncate">{m.name}</span>
                          {m.role === 'LEADER' && (
                            <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-amber-500/20 border border-amber-400/60 text-amber-300 text-[9px] font-black">
                              <Crown className="w-2.5 h-2.5" />
                              <span>長</span>
                            </span>
                          )}
                        </div>
                        <div className="text-[11px] font-mono text-slate-400">
                          {m.jobName} · Lv.{m.level} · HR{m.hr}
                        </div>
                      </div>
                    </div>
                    <div className="font-mono font-black text-sm text-amber-300 shrink-0">
                      {m.powerScore.toLocaleString()} PT
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* CHAT: Guild Chat */}
          {tab === 'CHAT' && (
            <div className="bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden flex flex-col h-[460px]">
              <div className="px-4 py-2.5 bg-slate-950 border-b border-slate-800 text-xs font-bold text-amber-300 flex items-center gap-2">
                <MessageSquare className="w-4 h-4" />
                <span>{myGuild.name} 専用チャット</span>
              </div>
              <div className="flex-1 overflow-y-auto px-4 py-3 space-y-2.5 bg-black/25">
                {myGuild.messages.map(msg => {
                  const isOwn = !msg.isSystem && account && msg.senderName === account.name;
                  return (
                    <div
                      key={msg.id}
                      className={`flex flex-col ${
                        msg.isSystem ? 'items-center' : isOwn ? 'items-end' : 'items-start'
                      }`}
                    >
                      {msg.isSystem ? (
                        <div className="px-3 py-1 rounded-lg bg-amber-950/40 border border-amber-700/40 text-amber-200 text-[11px]">
                          {msg.text}
                        </div>
                      ) : (
                        <div className={`max-w-[85%] flex flex-col gap-0.5 ${isOwn ? 'items-end' : 'items-start'}`}>
                          <div className="flex items-center gap-1.5 text-[10px] px-1">
                            <span className="font-bold text-slate-200">{msg.senderName}</span>
                            <span className="text-amber-400 font-mono">HR{msg.senderHr}</span>
                            <span className="text-slate-500 font-mono">
                              {new Date(msg.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                            </span>
                          </div>
                          <div
                            className={`px-3 py-1.5 rounded-2xl text-xs break-words ${
                              isOwn ? 'bg-amber-400 text-slate-950 font-medium' : 'bg-slate-800 text-slate-100 border border-slate-700'
                            }`}
                          >
                            {msg.text}
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })}
                <div ref={chatEndRef} />
              </div>
              <form onSubmit={handleSendChat} className="p-3 bg-slate-950 border-t border-slate-800 flex items-center gap-2">
                <input
                  type="text"
                  maxLength={400}
                  value={chatInput}
                  onChange={e => setChatInput(e.target.value)}
                  placeholder="ギルドメンバーにメッセージ…"
                  className="flex-1 bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-xs text-slate-100 focus:outline-none focus:border-amber-400"
                />
                <button
                  type="submit"
                  disabled={!chatInput.trim()}
                  className="px-4 py-2 rounded-xl bg-amber-400 hover:bg-amber-300 disabled:opacity-40 text-slate-950 font-bold text-xs flex items-center gap-1"
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>送信</span>
                </button>
              </form>
            </div>
          )}

          {/* BATTLE: Guild vs Guild */}
          {tab === 'BATTLE' && (
            <div className="space-y-4">
              <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 space-y-3">
                <h2 className="text-sm font-black font-serif text-slate-100 flex items-center gap-2">
                  <Swords className="w-4 h-4 text-rose-400" />
                  <span>他のギルドとギルド対決</span>
                </h2>
                {rivalGuilds.length === 0 ? (
                  <div className="py-10 text-center text-xs text-slate-400">
                    まだ対戦相手のギルドが存在しません。他のプレイヤーがギルドを設立するとここで対決できます！
                  </div>
                ) : (
                  <div className="space-y-2.5">
                    {rivalGuilds.map(g => {
                      const col = EMBLEM_COLORS[g.emblemColor] || EMBLEM_COLORS.amber;
                      return (
                        <div
                          key={g.id}
                          className={`p-4 rounded-xl bg-slate-950 border ${col.ring} flex flex-col sm:flex-row sm:items-center justify-between gap-3`}
                        >
                          <div className="flex items-center gap-3 min-w-0">
                            <span className={`px-2.5 py-1.5 rounded-lg border font-mono font-black text-xs shrink-0 ${col.badge}`}>
                              {g.tag}
                            </span>
                            <div className="min-w-0">
                              <div className="font-black text-sm text-slate-100 truncate">{g.name}</div>
                              <div className="text-[11px] font-mono text-slate-400">
                                {g.memberCount}人 · 総戦力 {g.totalPower.toLocaleString()} · {g.wins}勝{g.losses}敗 · {g.points}PT
                              </div>
                            </div>
                          </div>
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => handleBattleGuild(g)}
                            className="px-4 py-2 rounded-lg bg-gradient-to-r from-rose-600 to-amber-500 hover:from-rose-500 hover:to-amber-400 disabled:opacity-40 text-white font-black text-xs flex items-center gap-1.5 shrink-0"
                          >
                            <Swords className="w-3.5 h-3.5" />
                            <span>対決を挑む</span>
                          </button>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              {myGuild.battleLogs.length > 0 && (
                <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 space-y-2.5">
                  <h3 className="text-xs font-bold text-slate-300">最近のギルド対決履歴</h3>
                  {myGuild.battleLogs.map(log => {
                    const isWin = log.winnerGuildId === myGuild.id;
                    return (
                      <div
                        key={log.id}
                        className="p-3 rounded-xl bg-slate-950 border border-slate-800 flex flex-wrap items-center justify-between gap-2 text-xs"
                      >
                        <div>
                          <span className={`font-black mr-2 ${isWin ? 'text-emerald-400' : 'text-rose-400'}`}>
                            {isWin ? 'WIN' : 'LOSE'}
                          </span>
                          <span className="text-slate-200 font-bold">
                            {log.challengerGuildName} VS {log.defenderGuildName}
                          </span>
                          <span className="text-[10px] font-mono text-slate-500 ml-2">
                            {new Date(log.timestamp).toLocaleString('ja-JP')}
                          </span>
                        </div>
                        <span className="font-mono font-bold text-amber-300">
                          PT移動 ±{log.pointsTransferred}
                        </span>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* LIST: All Guilds Ranking */}
          {tab === 'LIST' && (
            <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 space-y-2.5">
              {overview.guilds.map((g, i) => {
                const col = EMBLEM_COLORS[g.emblemColor] || EMBLEM_COLORS.amber;
                return (
                  <div
                    key={g.id}
                    className={`p-3.5 rounded-xl flex items-center justify-between gap-3 ${
                      i === 0 ? 'royal-rank-1' : i === 1 ? 'royal-rank-2' : i === 2 ? 'royal-rank-3' : 'royal-rank-row'
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <span className="w-7 text-center font-serif font-black text-base text-[#e5c670]">{i + 1}</span>
                      <span className={`px-2 py-1 rounded border font-mono font-black text-[11px] shrink-0 ${col.badge}`}>
                        {g.tag}
                      </span>
                      <div className="min-w-0">
                        <div className="font-bold text-sm text-slate-100 truncate">{g.name}</div>
                        <div className="text-[10px] font-mono text-stone-400">
                          {g.memberCount}人 · 総戦力 {g.totalPower.toLocaleString()} · {g.wins}勝{g.losses}敗
                        </div>
                      </div>
                    </div>
                    <div className="font-mono font-black text-sm text-[#f5df9e] shrink-0">
                      {g.points.toLocaleString()} PT
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* Guild Battle Result Modal */}
      {battleModal && (
        <div
          className="fixed inset-0 z-[140] bg-black/80 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setBattleModal(null)}
        >
          <div
            className={`w-full max-w-lg rounded-2xl border p-6 space-y-4 shadow-2xl max-h-[85vh] flex flex-col ${
              battleModal.won ? 'bg-[#12160f] border-amber-400' : 'bg-[#1a0d11] border-rose-500'
            }`}
            onClick={e => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <h3 className={`text-xl font-black font-serif ${battleModal.won ? 'text-amber-300' : 'text-rose-300'}`}>
                {battleModal.won ? 'ギルド対決 勝利！' : 'ギルド対決 敗北……'}
              </h3>
              <button onClick={() => setBattleModal(null)} className="text-slate-400 hover:text-white">
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-3 rounded-xl bg-black/50 border border-white/10 text-center space-y-1">
              <div className="text-xs text-slate-300">
                {battleModal.log.challengerGuildName} VS {battleModal.log.defenderGuildName}
              </div>
              <div className={`text-xl font-mono font-black ${battleModal.won ? 'text-emerald-400' : 'text-rose-400'}`}>
                {battleModal.won
                  ? `+${battleModal.log.pointsTransferred} ギルドPT獲得！`
                  : `-${battleModal.log.pointsTransferred} ギルドPT失陥…`}
              </div>
            </div>
            <div className="flex-1 overflow-y-auto space-y-1.5 bg-black/40 border border-white/10 rounded-xl p-3 font-mono text-[11px]">
              {battleModal.log.rounds.map((r, i) => (
                <div key={i} className="text-slate-200">{r.text}</div>
              ))}
            </div>
            <button
              type="button"
              onClick={() => setBattleModal(null)}
              className="w-full py-2.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-black text-xs"
            >
              閉じる
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
