import React, { useState, useEffect, useCallback, useRef } from 'react';
import {
  Shield,
  Users,
  MessageSquare,
  Send,
  Plus,
  LogOut,
  Trophy,
  Crown,
  RefreshCw,
  AlertCircle,
  CheckCircle2,
  Skull,
} from 'lucide-react';
import { AccountInfo, GuildFacilities, GuildOverview, GuildRaidRankEntry, GuildSummary, HunterState } from '../types/game';
import { AvatarImage } from './AvatarImage';
import { sound } from '../utils/audio';

interface GuildViewProps {
  account: AccountInfo | null;
  sessionToken: string | null;
  guildUpdateTick: number;
  hunter?: HunterState;
  onUpdateHunter?: (updated: Partial<HunterState>) => void;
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
  hunter,
  onUpdateHunter,
  onOpenAccount,
}) => {
  const [overview, setOverview] = useState<GuildOverview>({
    myGuild: null,
    guilds: [],
    battleLogs: [],
  });
  const [tab, setTab] = useState<'HOME' | 'CHAT' | 'KILLS' | 'RAID_RANK' | 'FACILITY' | 'LIST'>('HOME');
  const [guildRaidRank, setGuildRaidRank] = useState<GuildRaidRankEntry[]>([]);
  const [facilities, setFacilities] = useState<GuildFacilities | null>(null);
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

  const fetchGuildExtras = useCallback(async (myGuildId?: string | null) => {
    try {
      const rRes = await fetch('/api/guilds/raid-ranking');
      if (rRes.ok) {
        const rd = await rRes.json();
        if (Array.isArray(rd.ranking)) setGuildRaidRank(rd.ranking);
      }
      if (myGuildId) {
        const fRes = await fetch(`/api/guilds/${encodeURIComponent(myGuildId)}/facilities`);
        if (fRes.ok) {
          const fd = await fRes.json();
          if (fd.facilities) setFacilities(fd.facilities);
        }
      }
    } catch {
      // ignore
    }
  }, []);

  useEffect(() => {
    if (tab === 'RAID_RANK' || tab === 'FACILITY') {
      fetchGuildExtras(overview.myGuild?.id || null);
    }
  }, [tab, overview.myGuild?.id, fetchGuildExtras]);

  const handleDonateFacility = async (facility: 'EXP' | 'DROP' | 'ATK' | 'DEF', amount: number) => {
    if (!sessionToken) { onOpenAccount(); return; }
    if (hunter && hunter.gold < amount) {
      showNotice('err', `ゴールドが不足しています（所持: ${hunter.gold.toLocaleString()} G / 必要: ${amount.toLocaleString()} G）。`);
      return;
    }
    setBusy(true);
    try {
      // Ensure latest client hunter gold is flushed to server before donating
      if (hunter) {
        await fetch('/api/save', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${sessionToken}` },
          body: JSON.stringify({ hunterState: hunter }),
        }).catch(() => null);
      }
      const res = await fetch('/api/guild/donate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${sessionToken}` },
        body: JSON.stringify({ facility, amount }),
      });
      const data = await res.json();
      if (!res.ok) { showNotice('err', data.error || '寄付に失敗しました。'); return; }
      sound.playFanfare();
      if (data.facilities) setFacilities(data.facilities);
      if (data.hunterState && typeof data.hunterState.gold === 'number' && onUpdateHunter) {
        onUpdateHunter({ gold: data.hunterState.gold });
      } else if (hunter && onUpdateHunter) {
        onUpdateHunter({ gold: Math.max(0, hunter.gold - amount) });
      }
      showNotice(
        'ok',
        data.leveledUp
          ? `施設レベルアップ達成！（${facility} → Lv.${data.newLevel || '?'}）`
          : `${amount.toLocaleString()}G をギルド金庫へ寄付しました！`
      );
    } catch {
      showNotice('err', '通信エラーが発生しました。');
    } finally {
      setBusy(false);
    }
  };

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

  const myGuild = overview.myGuild;
  const rankedByKills = [...overview.guilds].sort(
    (a, b) => (b.totalKills || 0) - (a.totalKills || 0) || b.totalPower - a.totalPower
  );
  const myGuildRank = myGuild ? rankedByKills.findIndex(g => g.id === myGuild.id) + 1 : 0;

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
              : 'ギルドを設立または参加して、仲間専用のギルドチャットやギルドメンバーの累計討伐数ランキングで競えます。'}
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {myGuild && (
            <div className="bg-black/75 border border-[#c9a44c]/50 rounded-xl px-4 py-2 text-center">
              <div className="text-[10px] text-[#d4af57]">累計討伐数</div>
              <div className="text-xl font-black font-mono royal-text-gold tabular-nums">
                {(myGuild.totalKills || 0).toLocaleString()}
              </div>
              <div className="text-[10px] font-mono text-stone-400">
                {myGuildRank > 0 ? `現在 ${myGuildRank}位` : '-'}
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
            ギルドの作成・参加・チャット・累計討伐ランキングの確認にはアカウントログインが必要です。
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
                            長: {g.leaderName} · 人数 {g.memberCount}/{g.maxMembers} · 累計討伐 {(g.totalKills || 0).toLocaleString()}体 · 総戦力 {g.totalPower.toLocaleString()}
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
                { id: 'KILLS', label: '累計討伐', icon: <Skull className="w-3.5 h-3.5" /> },
                { id: 'RAID_RANK', label: '対抗レイド', icon: <Crown className="w-3.5 h-3.5" /> },
                { id: 'FACILITY', label: '施設強化', icon: <Shield className="w-3.5 h-3.5" /> },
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
                  <div className="text-[10px] text-slate-400">累計討伐数</div>
                  <div className="text-lg font-black text-emerald-300">{(myGuild.totalKills || 0).toLocaleString()} 体</div>
                </div>
                <div className="p-3 rounded-xl bg-slate-950 border border-slate-800">
                  <div className="text-[10px] text-slate-400">討伐順位</div>
                  <div className="text-lg font-black text-cyan-300">{myGuildRank > 0 ? `${myGuildRank}位` : '-'}</div>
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
                    <div className="text-right shrink-0">
                      <div className="font-mono font-black text-sm text-emerald-300">
                        {(m.totalKills || 0).toLocaleString()} 討伐
                      </div>
                      <div className="font-mono text-[10px] text-amber-300">
                        {m.powerScore.toLocaleString()} PT
                      </div>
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

          {/* KILLS: Guild Total Kills Competition Ranking */}
          {tab === 'KILLS' && (
            <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 space-y-3">
              <div className="flex items-center justify-between flex-wrap gap-2">
                <h2 className="text-sm font-black font-serif text-slate-100 flex items-center gap-2">
                  <Skull className="w-4 h-4 text-emerald-400" />
                  <span>ギルド累計討伐数ランキング</span>
                </h2>
                <span className="text-[11px] font-mono text-slate-400">
                  メンバー全員の討伐合計で競います
                </span>
              </div>
              {rankedByKills.length === 0 ? (
                <div className="py-10 text-center text-xs text-slate-400">
                  まだギルドが登録されていません。
                </div>
              ) : (
                <div className="space-y-2.5">
                  {rankedByKills.map((g, i) => {
                    const col = EMBLEM_COLORS[g.emblemColor] || EMBLEM_COLORS.amber;
                    const topKills = Math.max(1, rankedByKills[0]?.totalKills || 1);
                    const pct = Math.max(2, Math.min(100, Math.round(((g.totalKills || 0) / topKills) * 100)));
                    const isMine = g.id === myGuild?.id;
                    return (
                      <div
                        key={g.id}
                        className={`p-3.5 rounded-xl space-y-2 ${
                          i === 0 ? 'royal-rank-1' : i === 1 ? 'royal-rank-2' : i === 2 ? 'royal-rank-3' : 'royal-rank-row'
                        } ${isMine ? 'ring-1 ring-amber-400' : ''}`}
                      >
                        <div className="flex items-center justify-between gap-3">
                          <div className="flex items-center gap-3 min-w-0">
                            <span className="w-7 text-center font-serif font-black text-base text-[#e5c670]">{i + 1}</span>
                            <span className={`px-2 py-1 rounded border font-mono font-black text-[11px] shrink-0 ${col.badge}`}>
                              {g.tag}
                            </span>
                            <div className="min-w-0">
                              <div className="font-bold text-sm text-slate-100 truncate">
                                {g.name}{isMine && <span className="ml-1.5 text-[10px] text-amber-300">(自ギルド)</span>}
                              </div>
                              <div className="text-[10px] font-mono text-stone-400">
                                {g.memberCount}人 · 総戦力 {g.totalPower.toLocaleString()}
                              </div>
                            </div>
                          </div>
                          <div className="font-mono font-black text-base text-emerald-300 shrink-0 tabular-nums">
                            {(g.totalKills || 0).toLocaleString()} <span className="text-[11px] font-bold">体</span>
                          </div>
                        </div>
                        <div className="w-full h-1.5 rounded-full bg-slate-950/80 overflow-hidden">
                          <div className="h-full bg-gradient-to-r from-emerald-500 to-amber-400 transition-all" style={{ width: `${pct}%` }} />
                        </div>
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
              {rankedByKills.map((g, i) => {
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
                          {g.memberCount}人 · 総戦力 {g.totalPower.toLocaleString()}
                        </div>
                      </div>
                    </div>
                    <div className="font-mono font-black text-sm text-emerald-300 shrink-0 tabular-nums">
                      {(g.totalKills || 0).toLocaleString()} 体
                    </div>
                  </div>
                );
              })}
            </div>
          )}
          {/* #33 Guild vs Environment Raid Damage Ranking */}
          {tab === 'RAID_RANK' && (
            <div className="bg-slate-900 border border-rose-500/40 rounded-2xl p-5 space-y-3">
              <div>
                <h3 className="text-sm font-black text-rose-300">ギルド対抗ワールドレイド総ダメージランキング（GvE）</h3>
                <p className="text-[11px] text-slate-400">所属メンバー全員のワールドボス累計ダメージを自動集計しています。</p>
              </div>
              {guildRaidRank.length === 0 ? (
                <div className="py-8 text-center text-xs text-slate-500">まだギルドのレイド記録がありません。</div>
              ) : (
                <div className="space-y-2">
                  {guildRaidRank.map((g, idx) => (
                    <div key={g.guildId} className={`p-3 rounded-xl flex items-center justify-between gap-3 ${idx === 0 ? 'royal-rank-1' : 'royal-rank-row'}`}>
                      <div className="flex items-center gap-3 min-w-0">
                        <span className="w-6 text-center font-mono font-black text-amber-300">{idx + 1}</span>
                        <span className="px-2 py-0.5 rounded bg-rose-950 border border-rose-500/40 text-rose-200 font-mono text-[10px] font-bold">{g.tag}</span>
                        <span className="font-bold text-sm text-white truncate">{g.guildName}</span>
                      </div>
                      <div className="text-right font-mono shrink-0">
                        <div className="text-sm font-black text-amber-300">{g.totalDamage.toLocaleString()} DMG</div>
                        <div className="text-[10px] text-slate-400">攻撃回数 {g.memberHits}回</div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* #34 Guild Facilities Donation Panel */}
          {tab === 'FACILITY' && (
            <div className="bg-slate-900 border border-amber-500/40 rounded-2xl p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="text-sm font-black text-amber-300">ギルド施設強化（全員バフ）</h3>
                  <p className="text-[11px] text-slate-400">ゴールドを寄付して金庫に貯めると、各施設が自動でレベルアップします。</p>
                </div>
                <div className="px-3 py-1.5 rounded-lg bg-black/60 border border-amber-400/40 font-mono text-xs text-amber-200 font-bold">
                  ギルド金庫: {(facilities?.bankGold || 0).toLocaleString()} G
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                {[
                  { key: 'EXP' as const, label: '訓練場（経験値+）', lv: facilities?.expLevel || 1, desc: '獲得EXP倍率アップ' },
                  { key: 'DROP' as const, label: '倉庫（ドロップ率+）', lv: facilities?.dropLevel || 1, desc: '素材ドロップ運上昇' },
                  { key: 'ATK' as const, label: '鍛冶炉（攻撃力+）', lv: facilities?.atkLevel || 1, desc: '全メンバーの火力支援' },
                  { key: 'DEF' as const, label: '城壁（防御力+）', lv: facilities?.defLevel || 1, desc: '全メンバーの耐久支援' },
                ].map(f => (
                  <div key={f.key} className="rounded-xl bg-slate-950 border border-slate-800 p-3.5 space-y-2.5">
                    <div>
                      <div className="text-xs font-black text-white">{f.label}</div>
                      <div className="text-[10px] text-slate-400">{f.desc}</div>
                      <div className="text-lg font-mono font-black text-amber-300 mt-1">Lv.{f.lv}</div>
                      <div className="text-[10px] font-mono text-slate-500">次Lv必要: {(f.lv * 10000).toLocaleString()}G</div>
                    </div>
                    <div className="grid grid-cols-2 gap-1.5">
                      <button type="button" disabled={busy} onClick={() => handleDonateFacility(f.key, 5000)} className="py-1.5 rounded bg-amber-500/20 hover:bg-amber-500/30 border border-amber-500/40 text-amber-200 text-[10px] font-bold">5,000G寄付</button>
                      <button type="button" disabled={busy} onClick={() => handleDonateFacility(f.key, 20000)} className="py-1.5 rounded bg-amber-500 hover:bg-amber-400 text-stone-950 text-[10px] font-black">2万G寄付</button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
