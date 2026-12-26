import React, { useState, useEffect, useCallback, useRef } from 'react';
import {
  Swords,
  Trophy,
  Shield,
  RefreshCw,
  X,
  AlertCircle,
  History,
  Radio,
  Users,
  KeyRound,
  Send,
  Clock,
  Ban,
  Flame,
  Heart,
  Flag,
  Copy,
  Check,
  Sparkles,
} from 'lucide-react';
import {
  AccountInfo,
  PvpBattleRound,
  PvpLogEntry,
  PvpOpponent,
  PvpOverview,
  RtPvpFighterState,
  RtPvpInvite,
  RtPvpLobbyPlayer,
  RtPvpRoomState,
  TournamentRoom,
} from '../types/game';
import { AvatarImage } from './AvatarImage';
import { AsyncPvpBattle, AsyncPvpFighter } from './AsyncPvpBattle';
import { sound } from '../utils/audio';

interface PvpViewProps {
  account: AccountInfo | null;
  sessionToken: string | null;
  pvpUpdateTick: number;
  connected: boolean;
  onOpenAccount: () => void;
  rtLobby: RtPvpLobbyPlayer[];
  rtQueueCount: number;
  rtRoom: RtPvpRoomState | null;
  rtRoomCode: string | null;
  rtInvite: RtPvpInvite | null;
  rtError: string | null;
  rtNotice: string | null;
  sendRtEvent: (type: string, payload?: Record<string, unknown>) => void;
  clearRtRoom: () => void;
  clearRtRoomCode: () => void;
  clearRtInvite: () => void;
  clearRtError: () => void;
  clearRtNotice: () => void;
}

interface MatchResult {
  ok: boolean;
  won: boolean;
  winnerName: string;
  loserName: string;
  pointsTransferred: number;
  myPointsAfter: number;
  opponentPointsAfter: number;
  rounds: PvpBattleRound[];
  log: PvpLogEntry;
  opponentName: string;
}

interface FloatingPopup {
  id: string;
  side: 'A' | 'B';
  text: string;
  colorClass: string;
}

const LOBBY_STATE_BADGE: Record<RtPvpLobbyPlayer['state'], { label: string; cls: string }> = {
  IDLE: { label: '待機中', cls: 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40' },
  QUEUE: { label: 'マッチング中', cls: 'bg-amber-500/20 text-amber-300 border-amber-500/40' },
  WAITING_ROOM: { label: 'ルーム待機中', cls: 'bg-sky-500/20 text-sky-300 border-sky-500/40' },
  IN_BATTLE: { label: '対戦中', cls: 'bg-rose-500/20 text-rose-300 border-rose-500/40' },
};

const SKILL_TYPE_BADGE: Record<string, { label: string; cls: string }> = {
  ATTACK: { label: '攻撃', cls: 'text-rose-300' },
  HEAL: { label: '回復', cls: 'text-emerald-300' },
  BUFF: { label: '強化', cls: 'text-sky-300' },
  DEBUFF: { label: '弱体', cls: 'text-amber-300' },
  STATUS: { label: '状態異常', cls: 'text-purple-300' },
};

const STATUS_LABELS: Record<string, string> = {
  POISON: '毒',
  TOXIC: '猛毒',
  BURN: '火傷',
  PARALYSIS: '麻痺',
  SLEEP: '睡眠',
  CONFUSION: '混乱',
  BLIND: '暗闇',
};

export const PvpView: React.FC<PvpViewProps> = ({
  account,
  sessionToken,
  pvpUpdateTick,
  connected,
  onOpenAccount,
  rtLobby,
  rtQueueCount,
  rtRoom,
  rtRoomCode,
  rtInvite,
  rtError,
  rtNotice,
  sendRtEvent,
  clearRtRoom,
  clearRtRoomCode,
  clearRtInvite,
  clearRtError,
  clearRtNotice,
}) => {
  const [overview, setOverview] = useState<PvpOverview>({
    me: null,
    opponents: [],
    ranking: [],
    logs: [],
  });
  const [subTab, setSubTab] = useState<'LIVE' | 'ARENA' | 'TOURNAMENT' | 'RANKING' | 'LOG'>('LIVE');
  const [tournaments, setTournaments] = useState<TournamentRoom[]>([]);
  const [newTrnTitle, setNewTrnTitle] = useState('');
  const [newTrnSize, setNewTrnSize] = useState<4 | 8>(4);
  const [trnMsg, setTrnMsg] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [challengingKey, setChallengingKey] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<MatchResult | null>(null);
  const [asyncMatch, setAsyncMatch] = useState<{
    matchId: string;
    me: AsyncPvpFighter;
    opponent: AsyncPvpFighter;
  } | null>(null);

  // Real-time matchmaking UI state
  const [joinCodeInput, setJoinCodeInput] = useState('');
  const [copiedCode, setCopiedCode] = useState(false);
  const [confirmSurrender, setConfirmSurrender] = useState(false);
  const [nowTs, setNowTs] = useState(() => Date.now());
  const [popups, setPopups] = useState<FloatingPopup[]>([]);

  const lastEventIdRef = useRef<number | null>(null);
  const prevRoomStatusRef = useRef<string | null>(null);
  const logContainerRef = useRef<HTMLDivElement | null>(null);

  const myNameKey = (account?.name || '').trim().toLowerCase();
  const myLobbyEntry = rtLobby.find(p => p.nameKey === myNameKey);
  const inQueue = myLobbyEntry?.state === 'QUEUE';
  const otherOnlinePlayers = rtLobby.filter(p => p.nameKey !== myNameKey);

  const fetchOverview = useCallback(async () => {
    setLoading(true);
    try {
      const headers: Record<string, string> = {};
      if (sessionToken) headers.Authorization = `Bearer ${sessionToken}`;
      const res = await fetch('/api/pvp/overview', { headers });
      if (!res.ok) return;
      const data = await res.json();
      setOverview({
        me: data.me || null,
        opponents: Array.isArray(data.opponents) ? data.opponents : [],
        ranking: Array.isArray(data.ranking) ? data.ranking : [],
        logs: Array.isArray(data.logs) ? data.logs : [],
      });
    } catch {
      // ignore transient error
    } finally {
      setLoading(false);
    }
  }, [sessionToken]);

  useEffect(() => {
    fetchOverview();
  }, [fetchOverview, pvpUpdateTick]);

  // Refresh lobby snapshot when entering LIVE tab
  useEffect(() => {
    if (subTab === 'LIVE' && connected) {
      sendRtEvent('RTPVP_LOBBY_REQUEST');
    }
  }, [subTab, connected, sendRtEvent]);

  const fetchTournaments = useCallback(async () => {
    try {
      const res = await fetch('/api/tournaments');
      if (!res.ok) return;
      const data = await res.json();
      setTournaments(Array.isArray(data.tournaments) ? data.tournaments : []);
    } catch {
      // ignore transient error
    }
  }, []);

  useEffect(() => {
    if (subTab === 'TOURNAMENT') {
      void fetchTournaments();
    }
  }, [subTab, fetchTournaments]);

  const handleCreateTournament = async () => {
    if (!sessionToken) {
      onOpenAccount();
      return;
    }
    setTrnMsg(null);
    try {
      const res = await fetch('/api/tournaments', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${sessionToken}`,
        },
        body: JSON.stringify({
          title: newTrnTitle.trim() || `${account?.name || 'ハンター'}杯`,
          maxPlayers: newTrnSize,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setTrnMsg(data.error || '大会の作成に失敗しました。');
        return;
      }
      sound.playFanfare();
      setNewTrnTitle('');
      setTrnMsg(`大会「${data.tournament?.title || ''}」を作成しました！`);
      await fetchTournaments();
    } catch {
      setTrnMsg('通信エラーが発生しました。');
    }
  };

  const handleJoinTournament = async (tournamentId: string) => {
    if (!sessionToken) {
      onOpenAccount();
      return;
    }
    setTrnMsg(null);
    try {
      const res = await fetch(`/api/tournaments/${tournamentId}/join`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${sessionToken}` },
      });
      const data = await res.json();
      if (!res.ok) {
        setTrnMsg(data.error || 'エントリーに失敗しました。');
        return;
      }
      sound.playClick();
      setTrnMsg('大会にエントリーしました！');
      await fetchTournaments();
    } catch {
      setTrnMsg('通信エラーが発生しました。');
    }
  };

  const handleAdvanceTournament = async (tournamentId: string) => {
    if (!sessionToken) {
      onOpenAccount();
      return;
    }
    setTrnMsg(null);
    try {
      const res = await fetch(`/api/tournaments/${tournamentId}/advance`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${sessionToken}` },
      });
      const data = await res.json();
      if (!res.ok) {
        setTrnMsg(data.error || '試合の進行に失敗しました。');
        return;
      }
      sound.playFanfare();
      if (data.tournament?.championName) {
        setTrnMsg(`【優勝】大会終了！優勝: ${data.tournament.championName}`);
      } else {
        setTrnMsg('次のラウンドが進行しました！');
      }
      await fetchTournaments();
    } catch {
      setTrnMsg('通信エラーが発生しました。');
    }
  };

  // Auto-focus LIVE tab when a real-time match starts
  useEffect(() => {
    if (rtRoom && rtRoom.status === 'ACTIVE') {
      setSubTab('LIVE');
      setConfirmSurrender(false);
    }
  }, [rtRoom?.roomId, rtRoom?.status]);

  // Live countdown ticker while a real-time match is active
  useEffect(() => {
    if (!rtRoom || rtRoom.status !== 'ACTIVE') return;
    setNowTs(Date.now());
    const id = window.setInterval(() => setNowTs(Date.now()), 250);
    return () => clearInterval(id);
  }, [rtRoom?.roomId, rtRoom?.status]);

  // Play sound once on match start / finish
  useEffect(() => {
    const prevStatus = prevRoomStatusRef.current;
    const currStatus = rtRoom?.status || null;
    if (currStatus === 'ACTIVE' && prevStatus !== 'ACTIVE') {
      sound.playTension();
      lastEventIdRef.current = rtRoom?.lastEvent?.id ?? null;
    } else if (currStatus === 'FINISHED' && prevStatus === 'ACTIVE' && rtRoom) {
      const mySide: 'A' | 'B' = rtRoom.fighterA.nameKey === myNameKey ? 'A' : 'B';
      if (rtRoom.winnerSide === mySide) sound.playFanfare();
      else sound.playSlash(true);
      fetchOverview();
    }
    prevRoomStatusRef.current = currStatus;
  }, [rtRoom, myNameKey, fetchOverview]);

  // Trigger floating popup strictly ONCE per server lastEvent.id
  useEffect(() => {
    const ev = rtRoom?.lastEvent;
    if (!ev) return;
    if (lastEventIdRef.current === ev.id) return;
    lastEventIdRef.current = ev.id;

    const newPopups: FloatingPopup[] = [];
    if (typeof ev.amount === 'number' && ev.amount > 0) {
      if (ev.isHeal) {
        newPopups.push({
          id: `${ev.id}_heal`,
          side: ev.targetSide,
          text: `+${ev.amount}`,
          colorClass: 'text-emerald-300',
        });
        sound.playMagic('heal');
      } else {
        newPopups.push({
          id: `${ev.id}_dmg`,
          side: ev.targetSide,
          text: `${ev.isCrit ? '会心! ' : ''}-${ev.amount}`,
          colorClass: ev.isCrit ? 'text-amber-300' : 'text-rose-300',
        });
        sound.playSlash(Boolean(ev.isCrit));
      }
    }
    if (ev.tag) {
      newPopups.push({
        id: `${ev.id}_tag`,
        side: ev.targetSide,
        text: ev.tag,
        colorClass: 'text-sky-200',
      });
    }

    if (newPopups.length > 0) {
      setPopups(prev => [...prev, ...newPopups]);
      const ids = new Set(newPopups.map(p => p.id));
      window.setTimeout(() => {
        setPopups(prev => prev.filter(p => !ids.has(p.id)));
      }, 1100);
    }

    if (logContainerRef.current) {
      logContainerRef.current.scrollTop = logContainerRef.current.scrollHeight;
    }
  }, [rtRoom?.lastEvent]);

  const handleCopyCode = () => {
    if (!rtRoomCode) return;
    try {
      navigator.clipboard?.writeText(rtRoomCode);
      setCopiedCode(true);
      window.setTimeout(() => setCopiedCode(false), 1800);
    } catch {
      // ignore clipboard restriction
    }
  };

  const handleToggleQueue = () => {
    if (!account || !sessionToken) {
      onOpenAccount();
      return;
    }
    clearRtError();
    sound.playClick();
    sendRtEvent(inQueue ? 'RTPVP_QUEUE_LEAVE' : 'RTPVP_QUEUE_JOIN');
  };

  const handleCreateRoom = () => {
    if (!account || !sessionToken) {
      onOpenAccount();
      return;
    }
    clearRtError();
    sound.playClick();
    sendRtEvent('RTPVP_CREATE_ROOM');
  };

  const handleJoinRoom = (e: React.FormEvent) => {
    e.preventDefault();
    if (!account || !sessionToken) {
      onOpenAccount();
      return;
    }
    const code = joinCodeInput.trim().toUpperCase();
    if (!code) return;
    clearRtError();
    sound.playClick();
    sendRtEvent('RTPVP_JOIN_ROOM', { code });
  };

  const handleInvitePlayer = (targetKey: string) => {
    if (!account || !sessionToken) {
      onOpenAccount();
      return;
    }
    clearRtError();
    sound.playClick();
    sendRtEvent('RTPVP_INVITE', { targetKey });
  };

  const handleRtAction = (actionType: 'ATTACK' | 'GUARD' | 'SKILL' | 'SURRENDER', skillId?: string) => {
    if (!rtRoom || rtRoom.status !== 'ACTIVE') return;
    sound.playClick();
    setConfirmSurrender(false);
    sendRtEvent('RTPVP_ACTION', { actionType, skillId });
  };

  const handleChallenge = async (opponent: PvpOpponent) => {
    if (!account || !sessionToken) {
      onOpenAccount();
      return;
    }
    sound.playTension();
    setError(null);
    setChallengingKey(opponent.nameKey);
    try {
      const res = await fetch('/api/pvp/async/start', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${sessionToken}`,
        },
        body: JSON.stringify({ targetName: opponent.name }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || '対戦を開始できませんでした。');
        return;
      }
      setAsyncMatch({
        matchId: data.matchId,
        me: data.me,
        opponent: data.opponent,
      });
    } catch {
      setError('通信エラーが発生しました。');
    } finally {
      setChallengingKey(null);
    }
  };

  const renderFighterPanel = (
    fighter: RtPvpFighterState,
    side: 'A' | 'B',
    isMe: boolean,
    isActiveTurn: boolean
  ) => {
    const hpPct = Math.max(0, Math.min(100, Math.round((fighter.hp / Math.max(1, fighter.maxHp)) * 100)));
    const mpPct = Math.max(0, Math.min(100, Math.round((fighter.mp / Math.max(1, fighter.maxMp)) * 100)));
    const sidePopups = popups.filter(p => p.side === side);

    return (
      <div
        className={`relative rounded-2xl border p-4 transition-all ${
          isActiveTurn && rtRoom?.status === 'ACTIVE'
            ? isMe
              ? 'bg-amber-950/35 border-amber-400 shadow-[0_0_24px_rgba(251,191,36,0.2)]'
              : 'bg-rose-950/35 border-rose-400 shadow-[0_0_24px_rgba(244,63,94,0.2)]'
            : 'bg-slate-900/90 border-slate-700/80'
        }`}
      >
        {/* Floating damage/heal/status popups */}
        {sidePopups.length > 0 && (
          <div className="pointer-events-none absolute inset-x-0 -top-2 flex flex-col items-center gap-0.5 z-20">
            {sidePopups.map(p => (
              <div
                key={p.id}
                className={`animate-damage-float font-black font-mono text-2xl sm:text-3xl drop-shadow-[0_2px_6px_rgba(0,0,0,0.95)] ${p.colorClass}`}
              >
                {p.text}
              </div>
            ))}
          </div>
        )}

        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <AvatarImage
              src={fighter.avatarUrl}
              alt={fighter.name}
              sizeClass="w-12 h-12"
              borderClass={`border-2 ${isMe ? 'border-amber-400/80' : 'border-rose-400/80'}`}
              bgClass="bg-stone-950"
            />
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="text-[10px] font-black px-1.5 py-0.5 rounded bg-black/60 border border-white/15 text-slate-200">
                  {isMe ? 'あなた' : '相手'}
                </span>
                <span className="font-black text-base text-white truncate">{fighter.name}</span>
                {isActiveTurn && rtRoom?.status === 'ACTIVE' && (
                  <span className="text-[10px] font-black px-2 py-0.5 rounded-full bg-amber-400 text-stone-950 animate-pulse">
                    行動中
                  </span>
                )}
              </div>
              <div className="text-[11px] font-mono text-slate-400 truncate mt-0.5">
                {fighter.jobName} · Lv.{fighter.level} · {fighter.weaponName} · {fighter.pvpPoints.toLocaleString()} PT
              </div>
            </div>
          </div>

          <div className="text-right font-mono text-[10px] text-slate-400 shrink-0 hidden sm:block">
            <div>ATK {fighter.atk}</div>
            <div>DEF {fighter.def} / SPD {fighter.spd}</div>
          </div>
        </div>

        {/* HP & MP bars */}
        <div className="mt-3 space-y-2">
          <div>
            <div className="flex justify-between text-[11px] font-mono mb-0.5">
              <span className="text-rose-300 font-bold flex items-center gap-1">
                <Heart className="w-3 h-3" /> HP
              </span>
              <span className="text-white font-bold tabular-nums">
                {fighter.hp.toLocaleString()} / {fighter.maxHp.toLocaleString()}
              </span>
            </div>
            <div className="h-3 rounded-full bg-slate-950 border border-slate-700 overflow-hidden">
              <div
                className={`h-full transition-all duration-300 ${
                  hpPct > 50 ? 'bg-gradient-to-r from-emerald-500 to-lime-400' :
                  hpPct > 25 ? 'bg-gradient-to-r from-amber-500 to-yellow-400' :
                  'bg-gradient-to-r from-rose-600 to-red-400'
                }`}
                style={{ width: `${hpPct}%` }}
              />
            </div>
          </div>

          <div>
            <div className="flex justify-between text-[11px] font-mono mb-0.5">
              <span className="text-sky-300 font-bold">MP</span>
              <span className="text-sky-100 tabular-nums">
                {fighter.mp.toLocaleString()} / {fighter.maxMp.toLocaleString()}
              </span>
            </div>
            <div className="h-2 rounded-full bg-slate-950 border border-slate-700 overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-sky-600 to-cyan-300 transition-all duration-300"
                style={{ width: `${mpPct}%` }}
              />
            </div>
          </div>
        </div>

        {/* Active statuses, guard, debuffs, skill seal */}
        {(fighter.guarding || fighter.atkDebuffTurns > 0 || fighter.sealTurns > 0 || fighter.status) && (
          <div className="mt-2.5 flex flex-wrap gap-1.5">
            {fighter.guarding && (
              <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-sky-500/20 border border-sky-400/40 text-sky-200 flex items-center gap-1">
                <Shield className="w-3 h-3" /> 防御中
              </span>
            )}
            {fighter.atkDebuffTurns > 0 && (
              <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-amber-500/20 border border-amber-400/40 text-amber-200">
                ATK-{fighter.atkDebuffPct}% (残{fighter.atkDebuffTurns}T)
              </span>
            )}
            {fighter.sealTurns > 0 && (
              <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-purple-500/25 border border-purple-400/50 text-purple-200 flex items-center gap-1">
                <Ban className="w-3 h-3" /> スキル封印 (残{fighter.sealTurns}T)
              </span>
            )}
            {fighter.status && (
              <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-rose-500/20 border border-rose-400/40 text-rose-200 flex items-center gap-1">
                <Flame className="w-3 h-3" />
                {STATUS_LABELS[fighter.status.type] || fighter.status.type}
                {fighter.status.turnsRemaining !== undefined ? ` (残${fighter.status.turnsRemaining}T)` : ''}
              </span>
            )}
          </div>
        )}
      </div>
    );
  };

  const renderLiveArena = (room: RtPvpRoomState) => {
    const mySide: 'A' | 'B' = room.fighterA.nameKey === myNameKey ? 'A' : 'B';
    const oppSide: 'A' | 'B' = mySide === 'A' ? 'B' : 'A';
    const me = mySide === 'A' ? room.fighterA : room.fighterB;
    const opp = oppSide === 'A' ? room.fighterA : room.fighterB;
    const isMyTurn = room.status === 'ACTIVE' && room.activeSide === mySide;
    const remainingSec = room.status === 'ACTIVE'
      ? Math.max(0, Math.ceil((room.turnDeadline - nowTs) / 1000))
      : 0;
    const isFinished = room.status === 'FINISHED';
    const iWon = isFinished && room.winnerSide === mySide;

    return (
      <div className="space-y-4">
        {/* Top live match header */}
        <div className="rounded-2xl bg-slate-900 border border-[#c9a44c]/50 p-3.5 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <Radio className="w-4 h-4 text-rose-400 animate-pulse" />
            <span className="font-black text-sm text-[#f0dca2]">
              リアルタイム真剣勝負 · Turn {room.turn}
            </span>
            {room.roomCode && (
              <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-black/50 border border-white/15 text-slate-300">
                ROOM: {room.roomCode}
              </span>
            )}
          </div>

          <div className="flex items-center gap-2">
            {room.status === 'ACTIVE' && (
              <div
                className={`px-3 py-1 rounded-lg font-mono text-xs font-black flex items-center gap-1.5 border ${
                  remainingSec <= 5
                    ? 'bg-rose-950/80 border-rose-500 text-rose-200 animate-pulse'
                    : 'bg-black/60 border-[#c9a44c]/40 text-amber-200'
                }`}
              >
                <Clock className="w-3.5 h-3.5" />
                <span>残り {remainingSec}秒</span>
              </div>
            )}
            {room.status === 'ACTIVE' && (
              confirmSurrender ? (
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => handleRtAction('SURRENDER')}
                    className="px-2.5 py-1 rounded-lg bg-rose-600 hover:bg-rose-500 text-white text-[11px] font-black"
                  >
                    本当に降参
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmSurrender(false)}
                    className="px-2 py-1 rounded-lg bg-slate-800 text-slate-300 text-[11px]"
                  >
                    戻る
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setConfirmSurrender(true)}
                  className="px-2.5 py-1 rounded-lg bg-slate-950 border border-slate-700 hover:border-rose-500/60 text-slate-300 hover:text-rose-200 text-[11px] font-bold flex items-center gap-1"
                >
                  <Flag className="w-3 h-3" /> 降参
                </button>
              )
            )}
          </div>
        </div>

        {/* Fighters */}
        <div className="space-y-3">
          {renderFighterPanel(opp, oppSide, false, room.activeSide === oppSide)}
          <div className="text-center text-xs font-black tracking-[0.35em] text-[#dfbc67]/80">
            VS
          </div>
          {renderFighterPanel(me, mySide, true, room.activeSide === mySide)}
        </div>

        {/* Finished summary banner */}
        {isFinished && (
          <div
            className={`rounded-2xl border p-6 text-center space-y-3 shadow-2xl ${
              iWon
                ? 'bg-gradient-to-b from-[#1e1b0f] to-[#0e0c07] border-amber-400'
                : 'bg-gradient-to-b from-[#231015] to-[#0f080b] border-rose-500'
            }`}
          >
            <div className="flex justify-center">
              {iWon ? (
                <Trophy className="w-10 h-10 text-amber-300" />
              ) : (
                <Shield className="w-10 h-10 text-rose-400" />
              )}
            </div>
            <h2 className={`text-2xl font-black font-serif ${iWon ? 'text-amber-300' : 'text-rose-300'}`}>
              {iWon ? 'VICTORY · 勝利！' : 'DEFEAT · 敗北……'}
            </h2>
            <div className={`text-2xl font-mono font-black ${iWon ? 'text-emerald-400' : 'text-rose-400'}`}>
              {iWon ? `+${room.pointsTransferred ?? 0} PT 獲得！` : `-${room.pointsTransferred ?? 0} PT`}
            </div>
            {room.finishReason && (
              <p className="text-xs text-slate-300">{room.finishReason}</p>
            )}
            <button
              type="button"
              onClick={() => {
                sound.playClick();
                clearRtRoom();
                fetchOverview();
              }}
              className="px-6 py-2.5 rounded-xl bg-[#c9a44c] hover:bg-[#dfbc67] text-stone-950 font-black text-xs"
            >
              ロビーに戻る
            </button>
          </div>
        )}

        {/* Action Command Panel (BattleView-style RPG Commands) */}
        {room.status === 'ACTIVE' && (
          <div className="rounded-2xl bg-slate-900 border border-[#c9a44c]/40 p-4 space-y-3 shadow-xl">
            <div className="flex items-center justify-between text-xs border-b border-slate-800 pb-2">
              <span className={`font-black flex items-center gap-1.5 ${isMyTurn ? 'text-amber-300' : 'text-slate-400'}`}>
                <span className="material-symbols-outlined text-sm">{isMyTurn ? 'swords' : 'hourglass_top'}</span>
                {isMyTurn
                  ? 'あなたのターン！コマンドを選択してください'
                  : `${opp.name} の行動を待っています…`}
              </span>
              <span className="font-mono text-[11px] text-sky-300 font-bold">
                MP {me.mp} / {me.maxMp}
              </span>
            </div>

            {me.sealTurns > 0 && (
              <div className="px-3 py-1.5 rounded-lg bg-purple-950/50 border border-purple-500/40 text-[11px] font-bold text-purple-200 flex items-center gap-1.5">
                <Ban className="w-3.5 h-3.5 shrink-0" />
                <span>スキル封印中のため技・呪文が使えません (残{me.sealTurns}T)</span>
              </div>
            )}

            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                disabled={!isMyTurn}
                onClick={() => handleRtAction('ATTACK')}
                className="py-3 px-4 rounded-xl bg-gradient-to-r from-rose-700 to-orange-600 hover:from-rose-600 hover:to-orange-500 disabled:opacity-35 text-white font-black text-xs flex items-center justify-center gap-2 shadow transition-all"
              >
                <Swords className="w-4 h-4" />
                <span>たたかう（通常攻撃）</span>
              </button>
              <button
                type="button"
                disabled={!isMyTurn}
                onClick={() => handleRtAction('GUARD')}
                className="py-3 px-4 rounded-xl bg-gradient-to-r from-sky-700 to-cyan-600 hover:from-sky-600 hover:to-cyan-500 disabled:opacity-35 text-white font-black text-xs flex items-center justify-center gap-2 shadow transition-all"
              >
                <Shield className="w-4 h-4" />
                <span>ぼうぎょ（MP+12）</span>
              </button>
            </div>

            <div className="space-y-1.5">
              <div className="text-[11px] font-bold text-amber-300 flex items-center gap-1">
                <Sparkles className="w-3.5 h-3.5" />
                <span>とくぎ・じゅもん ({me.skills.length}種)</span>
              </div>
              {me.skills.length > 0 ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {me.skills.map(sk => {
                    const sealed = me.sealTurns > 0;
                    const lowMp = me.mp < sk.mpCost;
                    const disabled = !isMyTurn || sealed || lowMp;
                    const typeMeta = SKILL_TYPE_BADGE[sk.type] || { label: sk.type, cls: 'text-slate-300' };
                    return (
                      <button
                        key={sk.id}
                        type="button"
                        disabled={disabled}
                        onClick={() => handleRtAction('SKILL', sk.id)}
                        className="text-left p-3 rounded-xl bg-slate-950 border border-slate-700 hover:border-[#c9a44c] disabled:opacity-35 transition-all"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-bold text-xs text-slate-100 truncate flex items-center gap-1.5">
                            <span className="px-1 py-0.5 rounded bg-slate-800 text-[9px] font-mono text-amber-300 shrink-0">
                              {sk.rarity === 'INFINITY' ? 'INF' : sk.rarity}
                            </span>
                            <span className="truncate">{sk.name}</span>
                          </span>
                          <span className="font-mono text-[10px] font-bold text-sky-300 shrink-0">
                            MP {sk.mpCost}
                          </span>
                        </div>
                        <div className="flex flex-wrap items-center gap-2 mt-1.5 text-[10px] font-mono text-slate-400">
                          <span className={typeMeta.cls}>{typeMeta.label}</span>
                          {sk.power > 0 && <span className="text-amber-200">威力 {sk.power}</span>}
                          {sk.debuffAtkPct ? (
                            <span className="text-amber-300">ATK-{Math.round(sk.debuffAtkPct > 1 ? sk.debuffAtkPct : sk.debuffAtkPct * 100)}%</span>
                          ) : null}
                          {sk.sealEnemySkills ? (
                            <span className="text-purple-300">スキル封印</span>
                          ) : null}
                          {sk.inflictsStatus ? (
                            <span className="text-rose-300">
                              {STATUS_LABELS[sk.inflictsStatus] || sk.inflictsStatus}
                            </span>
                          ) : null}
                          {sealed && <span className="text-purple-400 ml-auto font-bold">封印中</span>}
                          {!sealed && lowMp && <span className="text-rose-400 ml-auto font-bold">MP不足</span>}
                        </div>
                      </button>
                    );
                  })}
                </div>
              ) : (
                <div className="text-center py-3 px-4 rounded-xl bg-slate-950/60 border border-dashed border-slate-800 text-[11px] text-slate-400">
                  セットされている技がありません。装備編成の「技編成」で技を装備すると対戦で使用できます。
                </div>
              )}
            </div>
          </div>
        )}

        {/* Live battle log */}
        <div className="rounded-2xl bg-black/55 border border-slate-800 p-3.5 space-y-2">
          <div className="text-[11px] font-bold text-slate-400 flex items-center gap-1.5">
            <History className="w-3.5 h-3.5" /> リアルタイム戦況ログ
          </div>
          <div
            ref={logContainerRef}
            className="max-h-44 overflow-y-auto space-y-1 font-mono text-[11px] pr-1"
          >
            {room.logs.map(ev => (
              <div key={ev.id} className="text-slate-300 leading-relaxed">
                <span className="text-amber-400 mr-1.5">[T{ev.turn}]</span>
                <span>{ev.text}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className="w-full max-w-5xl mx-auto px-4 py-6 space-y-5">
      {/* Arena Banner */}
      <div className="royal-surface rounded-2xl p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1.5">
            <div className="flex items-center gap-2 text-xs font-bold tracking-[0.2em] text-[#dfbc67]">
              <Swords className="w-4 h-4" />
              <span>REAL-TIME PVP ARENA</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-black font-serif royal-text-gold">
              オンライン闘技場（PvP）
            </h1>
            <p className="text-xs text-stone-300 leading-relaxed max-w-xl">
              他のオンラインプレイヤーとリアルタイムで直接対決。毎ターン20秒以内にコマンドを選択し、勝利すると相手からPvPポイントを奪えます。
            </p>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {overview.me ? (
              <div className="bg-black/75 border border-[#c9a44c]/50 rounded-xl px-4 py-2.5 text-center">
                <div className="text-[10px] text-[#d4af57] tracking-wider">あなたの PvP PT</div>
                <div className="text-2xl font-black font-mono royal-text-gold tabular-nums">
                  {overview.me.pvpPoints.toLocaleString()}
                </div>
                <div className="text-[10px] font-mono text-stone-400">
                  {overview.me.pvpWins}勝 {overview.me.pvpLosses}敗
                </div>
              </div>
            ) : (
              <button
                type="button"
                onClick={onOpenAccount}
                className="px-4 py-2.5 rounded-xl bg-[#c9a44c] hover:bg-[#dfbc67] text-stone-950 font-black text-xs"
              >
                ログインして参戦
              </button>
            )}
            <button
              type="button"
              onClick={() => {
                sound.playClick();
                fetchOverview();
                if (connected) sendRtEvent('RTPVP_LOBBY_REQUEST');
              }}
              className="p-3 rounded-xl bg-stone-950 border border-[#c9a44c]/40 text-[#dfbc67]"
              title="更新"
            >
              <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
            </button>
          </div>
        </div>
      </div>

      {/* Errors & Notices */}
      {(rtError || error) && (
        <div className="p-3 rounded-xl bg-rose-950/70 border border-rose-500/60 text-rose-200 text-xs flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{rtError || error}</span>
          </div>
          <button
            type="button"
            onClick={() => {
              clearRtError();
              setError(null);
            }}
            className="text-rose-300 hover:text-white"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {rtNotice && (
        <div className="p-3 rounded-xl bg-sky-950/70 border border-sky-500/50 text-sky-200 text-xs flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Send className="w-4 h-4 shrink-0" />
            <span>{rtNotice}</span>
          </div>
          <button type="button" onClick={clearRtNotice} className="text-sky-300 hover:text-white">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Tabs */}
      <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
        {[
          { id: 'LIVE', label: 'リアルタイム対戦', icon: <Radio className="w-3.5 h-3.5" /> },
          { id: 'ARENA', label: '非同期対戦', icon: <Swords className="w-3.5 h-3.5" /> },
          { id: 'TOURNAMENT', label: 'ルーム大会', icon: <Users className="w-3.5 h-3.5" /> },
          { id: 'RANKING', label: 'PvPランキング', icon: <Trophy className="w-3.5 h-3.5" /> },
          { id: 'LOG', label: '直近の戦歴', icon: <History className="w-3.5 h-3.5" /> },
        ].map(t => (
          <button
            key={t.id}
            type="button"
            onClick={() => {
              sound.playClick();
              setSubTab(t.id as 'LIVE' | 'ARENA' | 'TOURNAMENT' | 'RANKING' | 'LOG');
            }}
            className={`px-4 py-2 rounded-xl text-xs font-bold border flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-all ${
              subTab === t.id
                ? 'bg-[#c9a44c] text-stone-950 border-[#f5e3b0]'
                : 'bg-slate-900 text-slate-300 border-slate-800 hover:border-[#c9a44c]/40'
            }`}
          >
            {t.icon}
            <span>{t.label}</span>
          </button>
        ))}
      </div>

      {/* Real-Time PvP Tab */}
      {subTab === 'LIVE' && (
        rtRoom ? (
          renderLiveArena(rtRoom)
        ) : !account || !sessionToken ? (
          <div className="rounded-2xl bg-slate-900 border border-[#c9a44c]/40 p-10 text-center space-y-4">
            <Radio className="w-10 h-10 text-[#dfbc67] mx-auto" />
            <div className="space-y-1">
              <h2 className="text-lg font-black text-white">リアルタイム対戦にはログインが必要です</h2>
              <p className="text-xs text-slate-400">
                アカウントでログインすると、オンライン中のプレイヤーとリアルタイムで直接対決できます。
              </p>
            </div>
            <button
              type="button"
              onClick={onOpenAccount}
              className="px-6 py-2.5 rounded-xl bg-[#c9a44c] hover:bg-[#dfbc67] text-stone-950 font-black text-xs"
            >
              ログイン / 新規登録
            </button>
          </div>
        ) : (
          <div className="space-y-4">
            {/* Matchmaking & Private Room cards */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* Random Matching */}
              <div className="rounded-2xl bg-slate-900 border border-slate-800 p-5 flex flex-col justify-between gap-4">
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <h2 className="font-black text-base text-white flex items-center gap-2">
                      <Swords className="w-4 h-4 text-amber-400" />
                      ランダムマッチ
                    </h2>
                    <span
                      className={`text-[10px] font-mono px-2 py-0.5 rounded border ${
                        connected
                          ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-300'
                          : 'bg-rose-500/15 border-rose-500/40 text-rose-300'
                      }`}
                    >
                      {connected ? '接続中' : '再接続中'}
                    </span>
                  </div>
                  <p className="text-xs text-slate-400">
                    待機中のプレイヤーと即座にマッチングして、ターン制リアルタイムバトルを開始します。
                  </p>
                  <div className="flex items-center gap-3 text-[11px] font-mono text-slate-300 pt-1">
                    <span>オンライン: <strong className="text-emerald-300">{rtLobby.length}人</strong></span>
                    <span>待機列: <strong className="text-amber-300">{rtQueueCount}人</strong></span>
                  </div>
                </div>

                <button
                  type="button"
                  disabled={!connected}
                  onClick={handleToggleQueue}
                  className={`w-full py-3 rounded-xl font-black text-xs transition-all flex items-center justify-center gap-2 ${
                    inQueue
                      ? 'bg-slate-800 hover:bg-slate-700 border border-amber-400/50 text-amber-200'
                      : 'bg-gradient-to-r from-rose-600 to-amber-500 hover:from-rose-500 hover:to-amber-400 text-white shadow'
                  } disabled:opacity-45`}
                >
                  {inQueue ? (
                    <>
                      <RefreshCw className="w-4 h-4 animate-spin" />
                      <span>対戦相手を探しています…（クリックでキャンセル）</span>
                    </>
                  ) : (
                    <>
                      <Radio className="w-4 h-4" />
                      <span>リアルタイム対戦を開始</span>
                    </>
                  )}
                </button>
              </div>

              {/* Private Room */}
              <div className="rounded-2xl bg-slate-900 border border-slate-800 p-5 flex flex-col justify-between gap-4">
                <div className="space-y-1.5">
                  <h2 className="font-black text-base text-white flex items-center gap-2">
                    <KeyRound className="w-4 h-4 text-sky-400" />
                    合言葉ルーム対戦
                  </h2>
                  <p className="text-xs text-slate-400">
                    友達に合言葉を伝えて直接対決できます。
                  </p>
                </div>

                {rtRoomCode ? (
                  <div className="rounded-xl bg-sky-950/50 border border-sky-500/40 p-3 space-y-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <div>
                        <div className="text-[10px] text-sky-300">あなたのルームコード</div>
                        <div className="text-2xl font-mono font-black tracking-[0.25em] text-white">
                          {rtRoomCode}
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={handleCopyCode}
                        className="px-3 py-2 rounded-lg bg-sky-600/30 border border-sky-400/40 text-sky-100 text-[11px] font-bold flex items-center gap-1"
                      >
                        {copiedCode ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                        <span>{copiedCode ? 'コピー済' : 'コピー'}</span>
                      </button>
                    </div>
                    <div className="flex items-center justify-between text-[11px] text-sky-200">
                      <span className="animate-pulse">相手の入室を待っています…</span>
                      <button
                        type="button"
                        onClick={() => {
                          sendRtEvent('RTPVP_CANCEL_ROOM');
                          clearRtRoomCode();
                        }}
                        className="text-rose-300 hover:underline font-bold"
                      >
                        閉じる
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="space-y-2.5">
                    <button
                      type="button"
                      disabled={!connected}
                      onClick={handleCreateRoom}
                      className="w-full py-2.5 rounded-xl bg-sky-700 hover:bg-sky-600 disabled:opacity-45 text-white font-black text-xs"
                    >
                      ルームを作成する
                    </button>
                    <form onSubmit={handleJoinRoom} className="flex gap-2">
                      <input
                        type="text"
                        value={joinCodeInput}
                        onChange={e => setJoinCodeInput(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6))}
                        placeholder="コード入力 (例: 4821)"
                        className="flex-1 min-w-0 px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-xs font-mono text-white placeholder-slate-500 uppercase"
                      />
                      <button
                        type="submit"
                        disabled={!connected || joinCodeInput.trim().length < 2}
                        className="px-4 py-2 rounded-xl bg-[#c9a44c] hover:bg-[#dfbc67] disabled:opacity-40 text-stone-950 font-black text-xs shrink-0"
                      >
                        参加
                      </button>
                    </form>
                  </div>
                )}
              </div>
            </div>

            {/* Online players list for direct challenges */}
            <div className="rounded-2xl bg-slate-900 border border-slate-800 p-5 space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="font-black text-sm text-white flex items-center gap-2">
                  <Users className="w-4 h-4 text-emerald-400" />
                  オンライン中のプレイヤー ({otherOnlinePlayers.length}人)
                </h2>
                <button
                  type="button"
                  onClick={() => sendRtEvent('RTPVP_LOBBY_REQUEST')}
                  className="text-[11px] text-slate-400 hover:text-white flex items-center gap-1"
                >
                  <RefreshCw className="w-3 h-3" /> 更新
                </button>
              </div>

              {otherOnlinePlayers.length === 0 ? (
                <div className="p-8 rounded-xl bg-black/35 border border-slate-800/80 text-center text-xs text-slate-400">
                  現在ログインしてオンライン待機中の他プレイヤーはいません。
                  <br />
                  友達と一緒に開くと、ここから直接リアルタイム挑戦状を送れます！
                </div>
              ) : (
                <div className="space-y-2">
                  {otherOnlinePlayers.map(p => {
                    const badge = LOBBY_STATE_BADGE[p.state] || LOBBY_STATE_BADGE.IDLE;
                    const canInvite = p.state !== 'IN_BATTLE' && connected;
                    return (
                      <div
                        key={p.nameKey}
                        className="rounded-xl bg-slate-950 border border-slate-800 p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <AvatarImage src={p.avatarUrl} alt={p.name} sizeClass="w-10 h-10" />
                          <div className="min-w-0">
                            <div className="flex items-center gap-2 flex-wrap">
                              <span className="font-bold text-sm text-white truncate">{p.name}</span>
                              <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded border ${badge.cls}`}>
                                {badge.label}
                              </span>
                            </div>
                            <div className="text-[11px] font-mono text-slate-400 truncate">
                              {p.jobName} · Lv.{p.level} · 戦力 {p.powerScore.toLocaleString()} · {p.pvpPoints.toLocaleString()} PT
                            </div>
                          </div>
                        </div>

                        <button
                          type="button"
                          disabled={!canInvite}
                          onClick={() => handleInvitePlayer(p.nameKey)}
                          className="px-4 py-2 rounded-lg bg-gradient-to-r from-amber-500 to-rose-500 hover:from-amber-400 hover:to-rose-400 disabled:opacity-35 text-white font-black text-xs flex items-center justify-center gap-1.5 shrink-0"
                        >
                          <Send className="w-3.5 h-3.5" />
                          <span>挑戦状を送る</span>
                        </button>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        )
      )}

      {/* Async Arena Opponents or Active Manual Battle vs Strategic CPU */}
      {subTab === 'ARENA' && (
        asyncMatch && sessionToken ? (
          <AsyncPvpBattle
            matchId={asyncMatch.matchId}
            meInit={asyncMatch.me}
            oppInit={asyncMatch.opponent}
            sessionToken={sessionToken}
            onCancel={() => setAsyncMatch(null)}
            onFinish={(res) => {
              const oppName = asyncMatch.opponent.name;
              setAsyncMatch(null);
              setResult({
                ok: true,
                won: res.won,
                winnerName: res.winnerName,
                loserName: res.loserName,
                pointsTransferred: res.pointsTransferred,
                myPointsAfter: res.myPointsAfter,
                opponentPointsAfter: res.opponentPointsAfter,
                rounds: [],
                log: {
                  id: `apvp_${Date.now()}`,
                  challengerName: account?.name || '',
                  defenderName: oppName,
                  winnerName: res.winnerName,
                  loserName: res.loserName,
                  pointsTransferred: res.pointsTransferred,
                  challengerPointsAfter: res.myPointsAfter,
                  defenderPointsAfter: res.opponentPointsAfter,
                  rounds: res.rounds,
                  timestamp: Date.now(),
                },
                opponentName: oppName,
              });
              fetchOverview();
            }}
          />
        ) : (
        <div className="space-y-2.5">
          {overview.opponents.length === 0 ? (
            <div className="p-10 rounded-2xl bg-slate-900 border border-slate-800 text-center text-xs text-slate-400">
              対戦可能な他のプレイヤーがまだ登録されていません。友達にアカウント作成を呼びかけてみましょう！
            </div>
          ) : (
            overview.opponents.map(op => (
              <div
                key={op.nameKey}
                className="royal-rank-row rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <AvatarImage
                    src={op.avatarUrl}
                    alt={op.name}
                    sizeClass="w-11 h-11"
                    borderClass="border border-[#c9a44c]/45"
                    bgClass="bg-stone-950"
                  />
                  <div className="min-w-0 space-y-0.5">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-black text-slate-100 text-sm truncate">{op.name}</span>
                      <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-slate-800 text-amber-300">
                        {op.jobName} · Lv.{op.level}
                      </span>
                    </div>
                    <div className="text-[11px] text-stone-400 font-mono truncate">
                      武器: {op.weaponName} · 戦力 {op.powerScore.toLocaleString()} · {op.pvpWins}勝{op.pvpLosses}敗
                    </div>
                  </div>
                </div>

                <div className="flex items-center justify-between sm:justify-end gap-4 shrink-0">
                  <div className="text-right">
                    <div className="text-lg font-black font-mono text-[#f0dca2] tabular-nums">
                      {op.pvpPoints.toLocaleString()} <span className="text-[10px] text-stone-400">PT</span>
                    </div>
                    <div className="text-[10px] text-stone-500 font-mono">オトモ {op.partyCount}体</div>
                  </div>
                  <button
                    type="button"
                    disabled={challengingKey !== null}
                    onClick={() => handleChallenge(op)}
                    className="px-4 py-2 rounded-lg bg-gradient-to-r from-rose-600 to-amber-500 hover:from-rose-500 hover:to-amber-400 disabled:opacity-45 text-white font-black text-xs flex items-center gap-1.5 shadow"
                  >
                    <Swords className="w-3.5 h-3.5" />
                    <span>{challengingKey === op.nameKey ? '交戦中…' : '対戦を挑む'}</span>
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
        )
      )}

      {/* PvP Ranking */}
      {subTab === 'RANKING' && (
        <div className="space-y-2">
          {overview.ranking.length === 0 ? (
            <div className="p-10 rounded-2xl bg-slate-900 border border-slate-800 text-center text-xs text-slate-400">
              まだランキング対象プレイヤーがいません。
            </div>
          ) : (
            overview.ranking.map((p, idx) => (
              <div
                key={p.nameKey}
                className={`rounded-xl p-3.5 flex items-center justify-between gap-3 ${
                  idx === 0 ? 'royal-rank-1' : idx === 1 ? 'royal-rank-2' : idx === 2 ? 'royal-rank-3' : 'royal-rank-row'
                }`}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <span className="w-8 text-center font-serif font-black text-lg text-[#e5c670]">{idx + 1}</span>
                  <AvatarImage src={p.avatarUrl} alt={p.name} sizeClass="w-9 h-9" />
                  <div className="min-w-0">
                    <div className="font-bold text-sm text-slate-100 truncate">{p.name}</div>
                    <div className="text-[11px] font-mono text-stone-400">{p.pvpWins}勝 {p.pvpLosses}敗</div>
                  </div>
                </div>
                <div className="font-mono font-black text-base text-[#f5df9e] tabular-nums shrink-0">
                  {p.pvpPoints.toLocaleString()} PT
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {/* Match History */}
      {subTab === 'LOG' && (
        <div className="space-y-2">
          {overview.logs.length === 0 ? (
            <div className="p-10 rounded-2xl bg-slate-900 border border-slate-800 text-center text-xs text-slate-400">
              まだ対戦履歴がありません。
            </div>
          ) : (
            overview.logs.map(log => (
              <div key={log.id} className="bg-slate-900 border border-slate-800 rounded-xl p-3.5 flex flex-wrap items-center justify-between gap-2 text-xs">
                <div className="space-y-0.5">
                  <div className="text-slate-200 font-bold">
                    <span className="text-emerald-400">{log.winnerName}</span>
                    <span className="text-slate-500 mx-1.5">が</span>
                    <span className="text-rose-400">{log.loserName}</span>
                    <span className="text-slate-500 mx-1.5">に勝利 ({log.rounds}ターン)</span>
                  </div>
                  <div className="text-[10px] font-mono text-slate-500">
                    {new Date(log.timestamp).toLocaleString('ja-JP')}
                  </div>
                </div>
                <div className="font-mono font-black text-amber-300">
                  PT移動 ±{log.pointsTransferred}
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {/* Incoming Real-Time PvP Invite Modal */}
      {rtInvite && (
        <div className="fixed inset-0 z-[140] bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-sm rounded-2xl bg-slate-900 border-2 border-amber-400 p-6 space-y-4 shadow-2xl text-center">
            <div className="flex justify-center">
              <AvatarImage
                src={rtInvite.fromAvatarUrl}
                alt={rtInvite.fromName}
                sizeClass="w-16 h-16"
                borderClass="border-2 border-amber-400"
              />
            </div>
            <div className="space-y-1">
              <div className="text-[10px] font-black tracking-[0.25em] text-amber-300">
                REAL-TIME DUEL INVITE
              </div>
              <h3 className="text-lg font-black text-white">
                {rtInvite.fromName} から挑戦状が届きました！
              </h3>
              <p className="text-[11px] font-mono text-slate-400">
                Lv.{rtInvite.fromLevel} · 戦力 {rtInvite.fromPowerScore.toLocaleString()} · {rtInvite.fromPvpPoints.toLocaleString()} PT
              </p>
            </div>
            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => {
                  sound.playClick();
                  sendRtEvent('RTPVP_INVITE_DECLINE', { inviteId: rtInvite.inviteId });
                  clearRtInvite();
                }}
                className="py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold text-xs"
              >
                辞退する
              </button>
              <button
                type="button"
                onClick={() => {
                  sound.playTension();
                  sendRtEvent('RTPVP_INVITE_ACCEPT', { inviteId: rtInvite.inviteId });
                  clearRtInvite();
                }}
                className="py-2.5 rounded-xl bg-gradient-to-r from-rose-600 to-amber-500 hover:from-rose-500 hover:to-amber-400 text-white font-black text-xs"
              >
                受けて立つ！
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Async Match Result Modal */}
      {result && (
        <div
          className="fixed inset-0 z-[130] bg-black/80 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setResult(null)}
        >
          <div
            className={`w-full max-w-lg rounded-2xl border p-6 space-y-4 shadow-2xl max-h-[85vh] flex flex-col ${
              result.won ? 'bg-[#12160f] border-amber-400' : 'bg-[#1a0d11] border-rose-500'
            }`}
            onClick={e => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                {result.won ? <Trophy className="w-5 h-5 text-amber-400" /> : <Shield className="w-5 h-5 text-rose-400" />}
                <h3 className={`text-xl font-black font-serif ${result.won ? 'text-amber-300' : 'text-rose-300'}`}>
                  {result.won ? 'VICTORY · 勝利！' : 'DEFEAT · 敗北……'}
                </h3>
              </div>
              <button onClick={() => setResult(null)} className="text-slate-400 hover:text-white">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-3.5 rounded-xl bg-black/50 border border-white/10 text-center space-y-1">
              <div className="text-xs text-slate-300">
                VS <strong className="text-white">{result.opponentName}</strong>
              </div>
              <div className={`text-2xl font-mono font-black ${result.won ? 'text-emerald-400' : 'text-rose-400'}`}>
                {result.won ? `+${result.pointsTransferred} PT 獲得！` : `-${result.pointsTransferred} PT 奪われた…`}
              </div>
              <div className="text-[11px] font-mono text-slate-400">
                あなたの現在ポイント: {result.myPointsAfter.toLocaleString()} PT
              </div>
            </div>

            <div className="flex-1 overflow-y-auto space-y-1.5 bg-black/40 border border-white/10 rounded-xl p-3 font-mono text-[11px]">
              {result.rounds.map((r, i) => (
                <div key={i} className="text-slate-300">
                  <span className="text-amber-400">T{r.round}</span> {r.attackerName} → {r.defenderName}:{' '}
                  <strong className={r.isCrit ? 'text-rose-400' : 'text-white'}>{r.damage}</strong>
                  {r.isCrit ? ' 会心!' : ''}
                  {r.isDouble ? ' 連撃!' : ''}
                  <span className="text-slate-500 ml-1">(残HP {r.defenderHp})</span>
                </div>
              ))}
            </div>

            <button
              type="button"
              onClick={() => setResult(null)}
              className="w-full py-2.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-black text-xs"
            >
              閉じる
            </button>
          </div>
        </div>
      )}

      {/* #37 User-hosted Tournament Bracket Tab */}
      {subTab === 'TOURNAMENT' && (
        <div className="space-y-4">
          <div className="rounded-2xl bg-slate-900 border border-[#c9a44c]/45 p-5 space-y-3">
            <h2 className="text-base font-black text-[#f5df9e]">ユーザー開催ルーム大会（トーナメント）</h2>
            <p className="text-xs text-slate-400">誰でも4人・8人規模のトーナメントを開催し、勝ち上がり戦を楽しめます。優勝者はワールド速報に流れます！</p>
            <div className="flex flex-wrap gap-2">
              <input
                type="text"
                placeholder="大会タイトル（例: 週末最強決定戦）"
                value={newTrnTitle}
                onChange={e => setNewTrnTitle(e.target.value)}
                className="flex-1 min-w-[200px] bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-xs text-white"
              />
              <select
                value={newTrnSize}
                onChange={e => setNewTrnSize(Number(e.target.value) as 4 | 8)}
                className="bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-xs text-white"
              >
                <option value={4}>4人大会</option>
                <option value={8}>8人大会</option>
              </select>
              <button
                type="button"
                onClick={handleCreateTournament}
                className="px-5 py-2 rounded-lg bg-[#c9a44c] hover:bg-[#e5c670] text-stone-950 font-black text-xs"
              >
                大会を作成
              </button>
            </div>
            {trnMsg && <div className="text-xs font-bold text-emerald-300">{trnMsg}</div>}
          </div>

          <div className="space-y-3">
            {tournaments.length === 0 ? (
              <div className="p-8 rounded-2xl bg-slate-900 border border-slate-800 text-center text-xs text-slate-500">
                開催中のルーム大会はありません。
              </div>
            ) : (
              tournaments.map(t => {
                const joined = t.participants.some(p => p.nameKey === myNameKey);
                return (
                  <div key={t.id} className="rounded-2xl bg-slate-900 border border-slate-700 p-4 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <div className="text-sm font-black text-white">{t.title}</div>
                        <div className="text-[11px] text-slate-400">
                          主催: {t.hostName} · 参加 {t.participants.length}/{t.maxPlayers} · 状態: {t.status === 'OPEN' ? '受付中' : t.status === 'ACTIVE' ? '進行中' : '終了'}
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        {t.status === 'OPEN' && !joined && (
                          <button type="button" onClick={() => handleJoinTournament(t.id)} className="px-3 py-1.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-stone-950 font-black text-xs">
                            エントリー
                          </button>
                        )}
                        {t.status !== 'FINISHED' && t.participants.length >= 2 && (
                          <button type="button" onClick={() => handleAdvanceTournament(t.id)} className="px-3 py-1.5 rounded-lg bg-amber-400 hover:bg-amber-300 text-stone-950 font-black text-xs">
                            次の試合を進行
                          </button>
                        )}
                      </div>
                    </div>
                    <div className="flex flex-wrap gap-1.5 text-[11px]">
                      {t.participants.map(p => (
                        <span
                          key={p.nameKey}
                          className={`px-2 py-1 rounded border font-bold ${
                            p.eliminated ? 'bg-slate-950 border-slate-800 text-slate-500 line-through' : 'bg-slate-800 border-amber-500/40 text-amber-200'
                          }`}
                        >
                          {p.name}
                        </span>
                      ))}
                    </div>
                    {t.matches.length > 0 && (
                      <div className="text-[11px] font-mono text-slate-300 space-y-1 bg-black/40 rounded-lg p-2.5">
                        {t.matches.map((m, idx) => (
                          <div key={idx}>R{m.round}: {m.a} vs {m.b} → <strong className="text-amber-300">{m.winner} 勝</strong></div>
                        ))}
                      </div>
                    )}
                    {t.championName && (
                      <div className="text-xs font-black text-yellow-300">優勝: {t.championName}</div>
                    )}
                  </div>
                );
              })
            )}
          </div>
        </div>
      )}
    </div>
  );
};
