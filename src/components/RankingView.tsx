import React, { useState, useEffect, useCallback } from 'react';
import {
  Trophy,
  Crown,
  Gift,
  RefreshCw,
  CheckCircle2,
  AlertCircle,
  UserPlus,
  UserCheck,
  Clock,
  Award,
  Swords,
  Castle,
} from 'lucide-react';
import {
  AccountInfo,
  DungeonRankingEntry,
  FriendsState,
  HunterState,
  LeaderboardEntry,
  PvpOpponent,
  PvpSeasonInfo,
  RankingSeasonInfo,
} from '../types/game';
import { GoldCoinIcon, DragonGemIcon } from './CurrencyHud';
import { AvatarImage } from './AvatarImage';
import { PlayerProfileModal } from './PlayerProfileModal';
import { calculatePowerScore } from '../data/jobsData';
import { getTitleById } from '../data/titlesData';
import { getDailyKey } from '../utils/dateKey';
import { sound } from '../utils/audio';

interface RankingViewProps {
  hunter: HunterState;
  account: AccountInfo | null;
  sessionToken: string | null;
  ranking: LeaderboardEntry[];
  friendsState: FriendsState;
  onRefreshRanking: (entries: LeaderboardEntry[]) => void;
  onSyncServerState: (nextState: HunterState) => void;
  onUpdateHunter?: (updated: Partial<HunterState>) => void;
  onOpenAccount: () => void;
  onSendFriendRequest: (targetName: string) => Promise<{ ok: boolean; message: string }>;
  onOpenFriends?: () => void;
}

export function getRankReward(rank: number): { gold: number; gems: number; tierLabel: string } {
  const BASE_GOLD = 50000;
  const BASE_GEMS = 10000;
  if (rank === 1) return { gold: BASE_GOLD, gems: BASE_GEMS, tierLabel: '第1位 王者' };
  if (rank === 2) return { gold: Math.floor(BASE_GOLD / 2), gems: Math.floor(BASE_GEMS / 2), tierLabel: '第2位 準王者' };
  if (rank === 3) return { gold: Math.floor(BASE_GOLD / 3), gems: Math.floor(BASE_GEMS / 3), tierLabel: '第3位 英雄' };
  if (rank <= 10) return { gold: Math.floor(BASE_GOLD / 10), gems: Math.floor(BASE_GEMS / 10), tierLabel: '4〜10位 上位' };
  if (rank <= 50) return { gold: Math.floor(BASE_GOLD / 20), gems: Math.floor(BASE_GEMS / 20), tierLabel: '11〜50位 入賞' };
  return { gold: 0, gems: 0, tierLabel: '圏外' };
}

export function getPvpRankReward(rank: number): { gems: number; tierLabel: string } {
  const BASE_GEMS = 30000;
  if (rank === 1) return { gems: BASE_GEMS, tierLabel: 'PvP第1位' };
  if (rank === 2) return { gems: Math.floor(BASE_GEMS / 2), tierLabel: 'PvP第2位 (1/2)' };
  if (rank === 3) return { gems: Math.floor(BASE_GEMS / 3), tierLabel: 'PvP第3位 (1/3)' };
  if (rank <= 10) return { gems: Math.floor(BASE_GEMS / 5), tierLabel: '4〜10位 (1/5)' };
  if (rank <= 50) return { gems: Math.floor(BASE_GEMS / 10), tierLabel: '11〜50位 (1/10)' };
  return { gems: 0, tierLabel: '圏外' };
}

function formatCountdown(ms: number): string {
  const safe = Math.max(0, ms);
  const totalSec = Math.floor(safe / 1000);
  const d = Math.floor(totalSec / 86400);
  const h = Math.floor((totalSec % 86400) / 3600);
  const m = Math.floor((totalSec % 3600) / 60);
  if (d > 0) return `あと${d}日 ${h}時間 ${m}分`;
  if (h > 0) return `あと${h}時間 ${m}分`;
  return `あと${Math.max(1, m)}分`;
}

function normalizeNameKey(name: string): string {
  return name.trim().toLowerCase();
}

export const RankingView: React.FC<RankingViewProps> = ({
  hunter,
  account,
  sessionToken,
  ranking,
  friendsState,
  onRefreshRanking,
  onSyncServerState,
  onUpdateHunter,
  onOpenAccount,
  onSendFriendRequest,
  onOpenFriends,
}) => {
  const [mode, setMode] = useState<'POWER' | 'PVP' | 'DUNGEON'>('POWER');
  const [season, setSeason] = useState<RankingSeasonInfo | null>(null);
  const [pvpRanking, setPvpRanking] = useState<PvpOpponent[]>([]);
  const [pvpSeason, setPvpSeason] = useState<PvpSeasonInfo | null>(null);
  const [dungeonRanking, setDungeonRanking] = useState<DungeonRankingEntry[]>([]);
  const [totalPlayers, setTotalPlayers] = useState<number>(0);
  const [myRanks, setMyRanks] = useState<{ power: number | null; pvp: number | null; dungeon: number | null }>({
    power: null,
    pvp: null,
    dungeon: null,
  });
  const [busy, setBusy] = useState(false);
  const [requestingName, setRequestingName] = useState<string | null>(null);
  const [inspectName, setInspectName] = useState<string | null>(null);
  const [notice, setNotice] = useState<{ kind: 'ok' | 'err'; text: string } | null>(null);

  const myScore = calculatePowerScore(hunter);
  const myNormalFloor = Math.max(1, Number(hunter.dungeonFloorReached) || 1);
  const myUraFloor = Math.max(1, Number(hunter.uraDungeonFloorReached) || 1);
  const myInfiniteFloor = Math.max(1, Number(hunter.infiniteDungeonFloorReached) || 1);
  const myKey = account ? normalizeNameKey(account.name) : '';
  const myEntry = account ? ranking.find(r => normalizeNameKey(r.name) === myKey) : undefined;
  const myPvpIndex = account ? pvpRanking.findIndex(r => r.nameKey === myKey) : -1;
  const myPvpEntry = myPvpIndex >= 0 ? pvpRanking[myPvpIndex] : undefined;
  const myDungeonEntry = account ? dungeonRanking.find(r => normalizeNameKey(r.name) === myKey) : undefined;

  const todayStr = getDailyKey();
  const isSettledPowerWinner = !!(
    account &&
    season?.settledWinner &&
    !season.settledWinner.claimed &&
    season.settledWinner.nameKey === myKey
  );
  const isRank1 = myEntry?.rank === 1;
  const alreadyClaimedDaily = hunter.claimedRankKey === todayStr;

  const mySettledPvpReward = account && pvpSeason
    ? pvpSeason.settledWinners.find(w => w.nameKey === myKey) || null
    : null;
  const canClaimPvpSettled = !!(mySettledPvpReward && !mySettledPvpReward.claimed);

  const friendKeys = new Set(friendsState.friends.map(f => f.nameKey));
  const outgoingKeys = new Set(friendsState.outgoing.map(r => r.toKey));
  const incomingKeys = new Set(friendsState.incoming.map(r => r.fromKey));

  const showNotice = (kind: 'ok' | 'err', text: string) => {
    setNotice({ kind, text });
    window.setTimeout(() => setNotice(prev => (prev?.text === text ? null : prev)), 4500);
  };

  const fetchAllRanking = useCallback(async (notifyOk = false) => {
    try {
      const res = await fetch('/api/ranking', {
        headers: sessionToken ? { Authorization: `Bearer ${sessionToken}` } : undefined,
      });
      const data = await res.json();
      if (Array.isArray(data.ranking)) onRefreshRanking(data.ranking);
      if (data.season) setSeason(data.season);
      if (Array.isArray(data.pvpRanking)) setPvpRanking(data.pvpRanking);
      if (data.pvpSeason) setPvpSeason(data.pvpSeason);
      if (Array.isArray(data.dungeonRanking)) setDungeonRanking(data.dungeonRanking);
      if (typeof data.totalPlayers === 'number') setTotalPlayers(data.totalPlayers);
      if (data.myRanks && typeof data.myRanks === 'object') {
        setMyRanks({
          power: typeof data.myRanks.power === 'number' ? data.myRanks.power : null,
          pvp: typeof data.myRanks.pvp === 'number' ? data.myRanks.pvp : null,
          dungeon: typeof data.myRanks.dungeon === 'number' ? data.myRanks.dungeon : null,
        });
      }
      if (notifyOk) showNotice('ok', '最新順位へ更新しました。');
    } catch {
      if (notifyOk) showNotice('err', 'ランキング取得に失敗しました。');
    }
  }, [onRefreshRanking, sessionToken]);

  useEffect(() => {
    fetchAllRanking(false);
  }, [fetchAllRanking]);

  useEffect(() => {
    if (!account || !onUpdateHunter) return;
    const isPower1 = ranking[0] && normalizeNameKey(ranking[0].name) === myKey;
    const isPvp1 = pvpRanking[0] && pvpRanking[0].nameKey === myKey;
    const isDungeon1 = dungeonRanking[0] && normalizeNameKey(dungeonRanking[0].name) === myKey;
    const nextPower = Boolean(hunter.achievedRank1Power) || Boolean(isPower1);
    const nextPvp = Boolean(hunter.achievedRank1Pvp) || Boolean(isPvp1);
    const nextDungeon = Boolean(hunter.achievedRank1Dungeon) || Boolean(isDungeon1);
    const nextAll = Boolean(hunter.achievedAllRank1) || (nextPower && nextPvp && nextDungeon);
    if (
      nextPower !== Boolean(hunter.achievedRank1Power) ||
      nextPvp !== Boolean(hunter.achievedRank1Pvp) ||
      nextDungeon !== Boolean(hunter.achievedRank1Dungeon) ||
      nextAll !== Boolean(hunter.achievedAllRank1)
    ) {
      onUpdateHunter({
        achievedRank1Power: nextPower,
        achievedRank1Pvp: nextPvp,
        achievedRank1Dungeon: nextDungeon,
        achievedAllRank1: nextAll,
      });
    }
  }, [account, myKey, ranking, pvpRanking, dungeonRanking, hunter.achievedRank1Power, hunter.achievedRank1Pvp, hunter.achievedRank1Dungeon, hunter.achievedAllRank1, onUpdateHunter]);

  const handleClaimPowerReward = async () => {
    if (!account || !sessionToken) {
      onOpenAccount();
      return;
    }
    setBusy(true);
    try {
      const res = await fetch('/api/ranking/claim', {
        method: 'POST',
        headers: { Authorization: `Bearer ${sessionToken}` },
      });
      const data = await res.json();
      if (!res.ok) {
        showNotice('err', data.error || '報酬の受け取りに失敗しました。');
        return;
      }
      sound.playFanfare();
      if (data.hunterState) onSyncServerState(data.hunterState);
      if (data.season) setSeason(data.season);
      showNotice(
        'ok',
        `${data.rank}位${data.claimType === 'WEEKLY' ? '週間王者' : 'デイリー'}報酬を獲得しました！ +${data.rewardGold.toLocaleString()} G / +${data.rewardGems.toLocaleString()} 竜晶石`
      );
    } catch {
      showNotice('err', 'サーバー通信に失敗しました。');
    } finally {
      setBusy(false);
    }
  };

  const handleClaimPvpReward = async () => {
    if (!account || !sessionToken) {
      onOpenAccount();
      return;
    }
    setBusy(true);
    try {
      const res = await fetch('/api/ranking/pvp/claim', {
        method: 'POST',
        headers: { Authorization: `Bearer ${sessionToken}` },
      });
      const data = await res.json();
      if (!res.ok) {
        showNotice('err', data.error || 'PvP報酬の受け取りに失敗しました。');
        return;
      }
      sound.playFanfare();
      if (data.hunterState) onSyncServerState(data.hunterState);
      if (data.pvpSeason) setPvpSeason(data.pvpSeason);
      showNotice('ok', `PvP第${data.rank}位 週間報酬を獲得しました！ +${data.rewardGems.toLocaleString()} 竜晶石`);
    } catch {
      showNotice('err', 'サーバー通信に失敗しました。');
    } finally {
      setBusy(false);
    }
  };

  const handleFriendAction = async (targetName: string) => {
    if (!account || !sessionToken) {
      onOpenAccount();
      return;
    }
    sound.playClick();
    setRequestingName(targetName);
    try {
      const result = await onSendFriendRequest(targetName);
      showNotice(result.ok ? 'ok' : 'err', result.message);
    } finally {
      setRequestingName(null);
    }
  };

  const powerSlots50 = Array.from({ length: 50 }, (_, idx) => {
    const rank = idx + 1;
    const entry = ranking.find(e => e.rank === rank) || null;
    const reward = getRankReward(rank);
    return { rank, entry, reward };
  });

  const pvpSlots50 = Array.from({ length: 50 }, (_, idx) => {
    const rank = idx + 1;
    const entry = pvpRanking[idx] || null;
    const reward = getPvpRankReward(rank);
    return { rank, entry, reward };
  });

  const dungeonSlots50 = Array.from({ length: 50 }, (_, idx) => {
    const rank = idx + 1;
    const entry = dungeonRanking.find(e => e.rank === rank) || dungeonRanking[idx] || null;
    return { rank, entry };
  });

  const renderFriendButton = (targetName: string, compact = false) => {
    const targetKey = normalizeNameKey(targetName);
    if (account && targetKey === myKey) {
      return (
        <span className="px-2.5 py-1 rounded-md border border-[#c9a44c]/40 bg-[#c9a44c]/10 text-[#ebd494] text-[10px] font-bold tracking-wider whitespace-nowrap">
          あなた
        </span>
      );
    }
    if (friendKeys.has(targetKey)) {
      return (
        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md border border-emerald-700/60 bg-emerald-950/60 text-emerald-300 text-[10px] font-bold whitespace-nowrap">
          <UserCheck className="w-3 h-3" />
          フレンド
        </span>
      );
    }
    if (outgoingKeys.has(targetKey)) {
      return (
        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md border border-stone-600/70 bg-stone-900/90 text-stone-300 text-[10px] font-bold whitespace-nowrap">
          <Clock className="w-3 h-3 text-[#d6b66c]" />
          申請中
        </span>
      );
    }
    if (incomingKeys.has(targetKey)) {
      return (
        <button
          type="button"
          onClick={() => handleFriendAction(targetName)}
          disabled={requestingName === targetName}
          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md border border-[#d4af57] bg-[#c9a44c]/25 hover:bg-[#c9a44c]/40 text-[#f8ecc4] text-[10px] font-bold transition-colors whitespace-nowrap"
        >
          <UserCheck className="w-3 h-3" />
          承認する
        </button>
      );
    }
    return (
      <button
        type="button"
        onClick={() => handleFriendAction(targetName)}
        disabled={requestingName === targetName}
        className={`inline-flex items-center gap-1 rounded-md border border-[#c9a44c]/55 bg-stone-950/80 hover:bg-[#c9a44c]/20 text-[#ebd494] hover:text-[#fff3cc] font-bold transition-colors whitespace-nowrap disabled:opacity-50 ${
          compact ? 'px-2 py-1 text-[10px]' : 'px-3 py-1.5 text-[11px]'
        }`}
      >
        <UserPlus className={compact ? 'w-3 h-3' : 'w-3.5 h-3.5'} />
        <span>{requestingName === targetName ? '送信中' : 'フレンド申請'}</span>
      </button>
    );
  };

  return (
    <div className="w-full max-w-5xl mx-auto px-3 sm:px-5 py-6 space-y-5">
      {/* Mode Switcher Tabs: 総合ランキング / PVPランキング / ダンジョン */}
      <div className="grid grid-cols-3 gap-1.5 sm:gap-2 p-1.5 rounded-2xl bg-[#0e0c09] border border-[#c9a44c]/40">
        <button
          type="button"
          onClick={() => {
            sound.playClick();
            setMode('POWER');
          }}
          className={`py-2.5 px-2 sm:px-4 rounded-xl text-[11px] sm:text-sm font-black flex items-center justify-center gap-1.5 transition-all ${
            mode === 'POWER'
              ? 'bg-gradient-to-b from-[#e5c874] to-[#b58d34] text-[#141008] shadow-lg'
              : 'text-stone-300 hover:bg-stone-900'
          }`}
        >
          <Trophy className="w-4 h-4 shrink-0" />
          <span className="truncate">総合</span>
        </button>
        <button
          type="button"
          onClick={() => {
            sound.playClick();
            setMode('PVP');
          }}
          className={`py-2.5 px-2 sm:px-4 rounded-xl text-[11px] sm:text-sm font-black flex items-center justify-center gap-1.5 transition-all ${
            mode === 'PVP'
              ? 'bg-gradient-to-r from-rose-600 to-amber-500 text-white shadow-lg'
              : 'text-stone-300 hover:bg-stone-900'
          }`}
        >
          <Swords className="w-4 h-4 shrink-0" />
          <span className="truncate">PVP</span>
        </button>
        <button
          type="button"
          onClick={() => {
            sound.playClick();
            setMode('DUNGEON');
          }}
          className={`py-2.5 px-2 sm:px-4 rounded-xl text-[11px] sm:text-sm font-black flex items-center justify-center gap-1.5 transition-all ${
            mode === 'DUNGEON'
              ? 'bg-gradient-to-r from-fuchsia-600 to-indigo-500 text-white shadow-lg'
              : 'text-stone-300 hover:bg-stone-900'
          }`}
        >
          <Castle className="w-4 h-4 shrink-0" />
          <span className="truncate">ダンジョン</span>
        </button>
      </div>

      {/* Header Banner */}
      <div className="royal-surface rounded-2xl p-6 sm:p-7 relative overflow-hidden">
        <div className="pointer-events-none absolute top-3 left-3 w-6 h-6 border-t border-l border-[#d4af57]/55" />
        <div className="pointer-events-none absolute top-3 right-3 w-6 h-6 border-t border-r border-[#d4af57]/55" />
        <div className="pointer-events-none absolute bottom-3 left-3 w-6 h-6 border-b border-l border-[#d4af57]/55" />
        <div className="pointer-events-none absolute bottom-3 right-3 w-6 h-6 border-b border-r border-[#d4af57]/55" />

        {mode === 'POWER' ? (
          <div className="space-y-5">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-5">
              <div className="space-y-2">
                <div className="flex items-center gap-2 text-[11px] font-bold tracking-[0.2em] text-[#c9a44c]">
                  <Crown className="w-3.5 h-3.5" />
                  <span>CUMULATIVE RANKING · 討伐数×10 ＋ HR×100</span>
                </div>
                <h1 className="text-2xl sm:text-3xl font-black font-serif tracking-wide royal-text-gold">
                  竜都総合ランキング（累計PT）
                </h1>
                <p className="text-xs sm:text-sm text-stone-300 leading-relaxed max-w-xl">
                  ポイントは <strong className="text-[#f5df9e]">討伐数 × 10 ＋ HR × 100</strong> の合計！リセットなしで純粋なやり込みを競います。
                  {season && (
                    <span className="ml-2 inline-flex items-center gap-1 px-2 py-0.5 rounded bg-black/70 border border-[#c9a44c]/40 font-mono text-[11px] text-[#f5df9e]">
                      <Clock className="w-3 h-3" />
                      1位決算まで {formatCountdown(season.remainingMs)}
                    </span>
                  )}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                <div className="bg-[#0a0907]/90 border border-[#c9a44c]/40 rounded-xl px-4 py-2 min-w-[155px]">
                  <div className="text-[10px] tracking-[0.12em] text-[#c9a44c]">YOUR PT</div>
                  <div className="text-xl font-black font-mono text-[#f7ebd0] tabular-nums flex items-baseline gap-2">
                    <span>{myScore.toLocaleString()}</span>
                    {myEntry && <span className="text-xs font-bold text-[#d4af57]">第{myEntry.rank}位</span>}
                  </div>
                </div>

                <button
                  type="button"
                  disabled={
                    busy ||
                    (account
                      ? isSettledPowerWinner
                        ? false
                        : !myEntry || isRank1 || alreadyClaimedDaily
                      : false)
                  }
                  onClick={handleClaimPowerReward}
                  className="px-4 py-3 bg-gradient-to-b from-[#e5c874] via-[#c9a247] to-[#a77e28] hover:from-[#f0d88d] hover:to-[#ba8f31] disabled:opacity-45 text-[#171209] font-black text-xs rounded-xl border border-[#f7e7b8]/80 shadow-lg flex items-center gap-1.5 whitespace-nowrap"
                >
                  <Gift className="w-4 h-4" />
                  <span>
                    {!account
                      ? 'ログインして受取'
                      : isSettledPowerWinner
                      ? '週間1位報酬を受け取る！'
                      : isRank1
                      ? `1位決算待ち`
                      : alreadyClaimedDaily
                      ? '本日受取済'
                      : myEntry
                      ? `${myEntry.rank}位報酬を受取`
                      : '圏外'}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => { sound.playClick(); fetchAllRanking(true); }}
                  className="p-3 bg-[#110f0c] hover:bg-[#1c1812] border border-[#c9a44c]/40 rounded-xl text-[#dfbc67]"
                  title="更新"
                >
                  <RefreshCw className="w-4 h-4" />
                </button>
              </div>
            </div>

            {season?.settledWinner && (
              <div className="p-3 rounded-xl bg-amber-950/30 border border-[#d4af57]/40 text-xs text-amber-100 flex flex-wrap items-center justify-between gap-2">
                <span>
                  前回決算（{season.settledWinner.seasonId}）第1位王者: <strong className="text-[#f5df9e]">{season.settledWinner.name}</strong> 様
                </span>
                <span className="font-mono text-[11px] text-amber-300">
                  {season.settledWinner.claimed ? '報酬受取済' : '報酬受取待ち'}
                </span>
              </div>
            )}

            <div className="royal-divider" />

            <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
              {[
                { rank: 1, label: '第1位 (週間決算)', border: 'border-[#d4af57]/80 bg-[#1a150c]', titleColor: 'text-[#f6e3aa]' },
                { rank: 2, label: '第2位 (毎日)', border: 'border-slate-400/50 bg-[#14161a]', titleColor: 'text-slate-200' },
                { rank: 3, label: '第3位 (毎日)', border: 'border-[#b57a49]/60 bg-[#18120e]', titleColor: 'text-[#e3b58e]' },
                { rank: 4, label: '4〜10位 (毎日)', border: 'border-[#c9a44c]/30 bg-[#12100d]', titleColor: 'text-[#dfbc67]' },
                { rank: 11, label: '11〜50位 (毎日)', border: 'border-stone-700/80 bg-[#100e0c]', titleColor: 'text-stone-300' },
              ].map(t => {
                const rw = getRankReward(t.rank);
                return (
                  <div key={t.label} className={`rounded-xl border px-3 py-2.5 ${t.border}`}>
                    <div className={`text-[11px] font-bold flex items-center gap-1 mb-1.5 ${t.titleColor}`}>
                      <Award className="w-3 h-3 shrink-0" />
                      <span className="truncate">{t.label}</span>
                    </div>
                    <div className="space-y-0.5 text-[11px] font-mono tabular-nums">
                      <div className="flex items-center gap-1 text-[#f0dca2]">
                        <GoldCoinIcon className="w-3.5 h-3.5 shrink-0" />
                        <span>{rw.gold.toLocaleString()} G</span>
                      </div>
                      <div className="flex items-center gap-1 text-slate-200">
                        <DragonGemIcon className="w-3.5 h-3.5 shrink-0" />
                        <span>{rw.gems.toLocaleString()}</span>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        ) : mode === 'PVP' ? (
          <div className="space-y-5">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-5">
              <div className="space-y-2">
                <div className="flex items-center gap-2 text-[11px] font-bold tracking-[0.2em] text-rose-300">
                  <Swords className="w-3.5 h-3.5" />
                  <span>PVP WEEKLY RANKING · 1週間決算</span>
                </div>
                <h1 className="text-2xl sm:text-3xl font-black font-serif tracking-wide royal-text-gold">
                  PVPランキング（週間竜晶石争奪）
                </h1>
                <p className="text-xs sm:text-sm text-stone-300 leading-relaxed max-w-xl">
                  1位<strong className="text-cyan-300">30,000竜晶石</strong>を基準に、1週間経過後の決算順位で報酬が受取可能です。
                  {pvpSeason && (
                    <span className="ml-2 inline-flex items-center gap-1 px-2 py-0.5 rounded bg-black/70 border border-rose-500/45 font-mono text-[11px] text-rose-200">
                      <Clock className="w-3 h-3" />
                      決算まで {formatCountdown(pvpSeason.remainingMs)}
                    </span>
                  )}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                <div className="bg-[#0a0907]/90 border border-rose-500/40 rounded-xl px-4 py-2 min-w-[155px]">
                  <div className="text-[10px] tracking-[0.12em] text-rose-300">YOUR PVP PT</div>
                  <div className="text-xl font-black font-mono text-[#f7ebd0] tabular-nums flex items-baseline gap-2">
                    <span>{myPvpEntry ? myPvpEntry.pvpPoints.toLocaleString() : '—'}</span>
                    {myPvpIndex >= 0 && <span className="text-xs font-bold text-rose-300">第{myPvpIndex + 1}位</span>}
                  </div>
                </div>

                <button
                  type="button"
                  disabled={busy || (account ? !canClaimPvpSettled : false)}
                  onClick={handleClaimPvpReward}
                  className="px-4 py-3 bg-gradient-to-r from-rose-600 to-amber-500 hover:from-rose-500 hover:to-amber-400 disabled:opacity-45 text-white font-black text-xs rounded-xl shadow-lg flex items-center gap-1.5 whitespace-nowrap"
                >
                  <Gift className="w-4 h-4" />
                  <span>
                    {!account
                      ? 'ログインして受取'
                      : canClaimPvpSettled && mySettledPvpReward
                      ? `前回${mySettledPvpReward.rank}位報酬を受け取る！`
                      : '1週間決算後に受取可能'}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => { sound.playClick(); fetchAllRanking(true); }}
                  className="p-3 bg-[#110f0c] hover:bg-[#1c1812] border border-[#c9a44c]/40 rounded-xl text-[#dfbc67]"
                  title="更新"
                >
                  <RefreshCw className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="royal-divider" />

            <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
              {[
                { rank: 1, label: '第1位 (満額)', border: 'border-[#d4af57]/80 bg-[#1a150c]', titleColor: 'text-[#f6e3aa]' },
                { rank: 2, label: '第2位 (1/2)', border: 'border-slate-400/50 bg-[#14161a]', titleColor: 'text-slate-200' },
                { rank: 3, label: '第3位 (1/3)', border: 'border-[#b57a49]/60 bg-[#18120e]', titleColor: 'text-[#e3b58e]' },
                { rank: 4, label: '4〜10位 (1/5)', border: 'border-rose-500/40 bg-[#160f12]', titleColor: 'text-rose-200' },
                { rank: 11, label: '11〜50位 (1/10)', border: 'border-stone-700/80 bg-[#100e0c]', titleColor: 'text-stone-300' },
              ].map(t => {
                const rw = getPvpRankReward(t.rank);
                return (
                  <div key={t.label} className={`rounded-xl border px-3 py-2.5 ${t.border}`}>
                    <div className={`text-[11px] font-bold flex items-center gap-1 mb-1.5 ${t.titleColor}`}>
                      <Award className="w-3 h-3 shrink-0" />
                      <span className="truncate">{t.label}</span>
                    </div>
                    <div className="flex items-center gap-1.5 text-sm font-mono font-black text-cyan-200 tabular-nums">
                      <DragonGemIcon className="w-4 h-4 shrink-0" />
                      <span>{rw.gems.toLocaleString()}</span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        ) : (
          <div className="space-y-4">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-5">
              <div className="space-y-2">
                <div className="flex items-center gap-2 text-[11px] font-bold tracking-[0.2em] text-fuchsia-300">
                  <Castle className="w-3.5 h-3.5" />
                  <span>INFINITE DUNGEON RANKING · 無限ダンジョン到達層</span>
                </div>
                <h1 className="text-2xl sm:text-3xl font-black font-serif tracking-wide royal-text-gold">
                  無限ダンジョン到達ランキング
                </h1>
                <p className="text-xs sm:text-sm text-stone-300 leading-relaxed max-w-xl">
                  <strong className="text-fuchsia-200">無限ダンジョンの到達階層（回数）</strong>で全冒険者と競い合います（同層の場合は表＋裏＋危の合計層で判定）。
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                <div className="bg-[#0a0907]/90 border border-fuchsia-500/45 rounded-xl px-4 py-2 min-w-[190px]">
                  <div className="text-[10px] tracking-[0.12em] text-fuchsia-300">YOUR INFINITE REACH</div>
                  <div className="text-xl font-black font-mono text-[#f7ebd0] tabular-nums flex items-baseline gap-2">
                    <span>無限 {myInfiniteFloor}F</span>
                    {(myRanks.dungeon || myDungeonEntry?.rank) && (
                      <span className="text-xs font-bold text-fuchsia-300">第{myRanks.dungeon || myDungeonEntry?.rank}位</span>
                    )}
                  </div>
                  <div className="text-[11px] font-mono text-stone-400">
                    表 {myNormalFloor}F ＋ 裏 {myUraFloor}F
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => { sound.playClick(); fetchAllRanking(true); }}
                  className="p-3 bg-[#110f0c] hover:bg-[#1c1812] border border-[#c9a44c]/40 rounded-xl text-[#dfbc67]"
                  title="更新"
                >
                  <RefreshCw className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Prominent My Rank Summary Banner */}
      {(() => {
        const fallbackTotal =
          mode === 'POWER'
            ? ranking.length
            : mode === 'PVP'
            ? pvpRanking.length
            : dungeonRanking.length;
        const totalCount = Math.max(totalPlayers, fallbackTotal);
        const myRankNum =
          mode === 'POWER'
            ? myRanks.power ?? myEntry?.rank ?? null
            : mode === 'PVP'
            ? myRanks.pvp ?? (myPvpIndex >= 0 ? myPvpIndex + 1 : null)
            : myRanks.dungeon ?? myDungeonEntry?.rank ?? null;
        const isInTop50 =
          mode === 'POWER'
            ? Boolean(myEntry)
            : mode === 'PVP'
            ? myPvpIndex >= 0
            : Boolean(myDungeonEntry);
        const modeLabel =
          mode === 'POWER' ? '総合ランキング' : mode === 'PVP' ? 'PVPランキング' : '無限ダンジョンランキング';
        const scrollToMyRow = () => {
          sound.playClick();
          const el = document.getElementById('my-rank-row');
          if (el) {
            el.scrollIntoView({ behavior: 'smooth', block: 'center' });
          }
        };
        return (
          <div className="rounded-2xl border-2 border-white/90 bg-gradient-to-r from-stone-950 via-stone-900 to-stone-950 px-5 py-3.5 shadow-[0_0_24px_rgba(255,255,255,0.22)] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <span className="w-9 h-9 rounded-xl bg-white text-stone-950 flex items-center justify-center shrink-0 shadow">
                <span className="material-symbols-outlined text-xl">person_pin_circle</span>
              </span>
              <div className="min-w-0">
                <div className="text-[10px] font-black tracking-[0.16em] text-stone-300">
                  {modeLabel}・全冒険者中のあなたの現在位置
                </div>
                {!account ? (
                  <div className="text-sm sm:text-base font-black text-white">
                    ログインすると自分の順位（全{totalCount.toLocaleString()}人の冒険者中）が表示されます
                  </div>
                ) : myRankNum ? (
                  <div className="text-lg sm:text-xl font-black font-mono text-white tabular-nums flex items-baseline gap-2 flex-wrap">
                    <span className="text-stone-300 text-sm font-sans font-bold">
                      全{totalCount.toLocaleString()}人の冒険者中
                    </span>
                    <span className="text-2xl sm:text-3xl text-white underline decoration-2 underline-offset-4">
                      {myRankNum.toLocaleString()}位
                    </span>
                    <span className="px-2 py-0.5 rounded bg-white text-stone-950 text-[10px] font-sans font-black">
                      あなた
                    </span>
                    {!isInTop50 && (
                      <span className="text-[11px] font-sans font-bold text-amber-300">
                        （TOP50圏外）
                      </span>
                    )}
                  </div>
                ) : (
                  <div className="text-sm sm:text-base font-black text-stone-200">
                    全{totalCount.toLocaleString()}人の冒険者中（集計中・セーブ後に反映）
                  </div>
                )}
              </div>
            </div>
            {account && isInTop50 && (
              <button
                type="button"
                onClick={scrollToMyRow}
                className="px-4 py-2 rounded-xl bg-white hover:bg-stone-200 text-stone-950 text-xs font-black flex items-center justify-center gap-1.5 shadow-lg shrink-0 transition-colors"
              >
                <span className="material-symbols-outlined text-base">arrow_downward</span>
                <span>自分の順位へ移動</span>
              </button>
            )}
          </div>
        );
      })()}

      {notice && (
        <div
          className={`px-4 py-3 rounded-xl border text-xs font-bold flex items-center justify-between gap-2 ${
            notice.kind === 'ok'
              ? 'bg-[#121a14] border-emerald-700/60 text-emerald-200'
              : 'bg-[#1f1214] border-rose-700/60 text-rose-200'
          }`}
        >
          <div className="flex items-center gap-2">
            {notice.kind === 'ok' ? <CheckCircle2 className="w-4 h-4 shrink-0" /> : <AlertCircle className="w-4 h-4 shrink-0" />}
            <span>{notice.text}</span>
          </div>
          {onOpenFriends && notice.kind === 'ok' && notice.text.includes('フレンド') && (
            <button type="button" onClick={onOpenFriends} className="text-[11px] underline text-[#f3dca0] shrink-0">
              フレンド一覧へ
            </button>
          )}
        </div>
      )}

      {/* List */}
      <div className="space-y-2.5">
        <div className="flex items-center justify-between px-1">
          <div className="flex items-center gap-2">
            {mode === 'POWER' ? (
              <Trophy className="w-4 h-4 text-[#d4af57]" />
            ) : mode === 'PVP' ? (
              <Swords className="w-4 h-4 text-rose-400" />
            ) : (
              <Castle className="w-4 h-4 text-fuchsia-400" />
            )}
            <h2 className="text-sm font-black font-serif tracking-wider text-[#ebd494]">
              {mode === 'POWER'
                ? '総合序列一覧（1位〜50位）'
                : mode === 'PVP'
                ? 'PVP序列一覧（1位〜50位）'
                : '無限ダンジョン到達一覧（1位〜50位）'}
            </h2>
          </div>
        </div>

        <div className="space-y-2">
          {mode === 'POWER'
            ? powerSlots50.map(({ rank, entry, reward }) => {
                const isMine = !!(entry && account && normalizeNameKey(entry.name) === myKey);
                const isTop1 = rank === 1;
                const isTop2 = rank === 2;
                const isTop3 = rank === 3;
                const cardClass = isTop1
                  ? 'royal-rank-1 rounded-2xl p-4'
                  : isTop2
                  ? 'royal-rank-2 rounded-2xl p-3.5'
                  : isTop3
                  ? 'royal-rank-3 rounded-2xl p-3.5'
                  : rank <= 10
                  ? 'royal-rank-row-top10 rounded-xl px-3.5 py-3'
                  : 'royal-rank-row rounded-xl px-3.5 py-2.5';
                return (
                  <div
                    key={rank}
                    id={isMine ? 'my-rank-row' : undefined}
                    className={`${cardClass} ${
                      isMine
                        ? 'border-2 border-white ring-2 ring-white/85 bg-white/10 shadow-[0_0_24px_rgba(255,255,255,0.4)] relative z-10'
                        : ''
                    }`}
                  >
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="w-10 h-10 rounded-xl font-serif font-black flex items-center justify-center shrink-0 bg-stone-950 border border-[#c9a44c]/40 text-[#f5df9e]">
                          {isTop1 ? <Crown className="w-4 h-4 text-[#f5df9e]" /> : rank}
                        </div>
                        {entry ? (
                          <>
                            <AvatarImage src={entry.avatarUrl} alt={entry.name} sizeClass="w-10 h-10" />
                            <div className="min-w-0">
                              {(entry.equippedTitleName || entry.equippedTitleId) && (() => {
                                const tDef = getTitleById(entry.equippedTitleId);
                                const tName = entry.equippedTitleName || tDef?.name || '';
                                const r = tDef?.rarity || 'COMMON';
                                const cls =
                                  r === 'MYTHIC'
                                    ? 'bg-gradient-to-r from-[#3a0a28] via-[#260d18] to-[#3f2a06] border-[#ffd86b] text-[#fff3bd] shadow-[0_0_12px_rgba(255,216,107,0.45)]'
                                    : r === 'LEGEND'
                                    ? 'bg-gradient-to-r from-[#361306] via-[#221208] to-[#3d2807] border-[#f0be59] text-[#ffe8a3] shadow-[0_0_10px_rgba(240,190,89,0.32)]'
                                    : r === 'EPIC'
                                    ? 'bg-gradient-to-r from-[#24103e] via-[#170e2b] to-[#35114a] border-[#c084fc] text-[#f3e8ff] shadow-[0_0_9px_rgba(192,132,252,0.28)]'
                                    : r === 'RARE'
                                    ? 'bg-gradient-to-r from-[#0b233a] via-[#091726] to-[#0a2f42] border-[#67e8f9] text-[#cffafe] shadow-[0_0_7px_rgba(103,232,249,0.22)]'
                                    : 'bg-gradient-to-r from-[#1f1b14] via-[#14120e] to-[#262015] border-[#c9a44c]/70 text-[#f3e1ae]';
                                return (
                                  <div className={`inline-flex items-center gap-1 text-[10px] font-black tracking-wide px-2 py-0.5 mb-1 rounded-md border truncate max-w-[240px] ${cls}`}>
                                    <span className="text-[8px] opacity-80 shrink-0">◆</span>
                                    <span className="material-symbols-outlined text-[12px] leading-none shrink-0">{tDef?.iconSymbol || 'military_tech'}</span>
                                    <span className="truncate font-serif">{tName}</span>
                                    <span className="text-[8px] opacity-80 shrink-0">◆</span>
                                  </div>
                                );
                              })()}
                              <div className="font-black text-sm text-stone-100 truncate flex items-center gap-1.5">
                                <span className="truncate">{entry.name}</span>
                                {isMine && (
                                  <span className="px-1.5 py-0.5 rounded bg-white text-stone-950 text-[10px] font-black shrink-0">
                                    あなた
                                  </span>
                                )}
                              </div>
                              <div className="text-[11px] text-stone-400 font-mono">
                                {entry.jobName} · Lv.{entry.level} · HR{entry.hr}
                              </div>
                            </div>
                          </>
                        ) : (
                          <div className="text-xs font-bold text-stone-500">空席 — {reward.tierLabel}</div>
                        )}
                      </div>
                      <div className="flex items-center justify-between sm:justify-end gap-4 shrink-0">
                        <div className="text-right font-mono tabular-nums">
                          <div className="font-black text-base text-[#f5df9e]">
                            {entry ? `${entry.powerScore.toLocaleString()} PT` : '—'}
                          </div>
                          <div className="flex items-center justify-end gap-2 text-[10px] mt-0.5">
                            <span className="flex items-center gap-0.5 text-[#ebd188]">
                              <GoldCoinIcon className="w-3 h-3" />
                              {reward.gold.toLocaleString()}
                            </span>
                            <span className="flex items-center gap-0.5 text-cyan-200">
                              <DragonGemIcon className="w-3 h-3" />
                              {reward.gems.toLocaleString()}
                            </span>
                          </div>
                        </div>
                        {entry && (
                          <div className="flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => { sound.playClick(); setInspectName(entry.name); }}
                              className="px-2.5 py-1 rounded-md border border-stone-600/80 bg-stone-900/90 hover:border-amber-400/70 text-stone-200 hover:text-amber-200 text-[10px] font-bold flex items-center gap-1 whitespace-nowrap"
                            >
                              <span className="material-symbols-outlined text-xs">visibility</span>
                              <span>装備</span>
                            </button>
                            {renderFriendButton(entry.name, !isTop1 && !isTop2 && !isTop3)}
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })
            : mode === 'PVP'
            ? pvpSlots50.map(({ rank, entry, reward }) => {
                const isMine = !!(entry && account && entry.nameKey === myKey);
                const isTop1 = rank === 1;
                const isTop2 = rank === 2;
                const isTop3 = rank === 3;
                const cardClass = isTop1
                  ? 'royal-rank-1 rounded-2xl p-4'
                  : isTop2
                  ? 'royal-rank-2 rounded-2xl p-3.5'
                  : isTop3
                  ? 'royal-rank-3 rounded-2xl p-3.5'
                  : rank <= 10
                  ? 'royal-rank-row-top10 rounded-xl px-3.5 py-3'
                  : 'royal-rank-row rounded-xl px-3.5 py-2.5';
                return (
                  <div
                    key={rank}
                    id={isMine ? 'my-rank-row' : undefined}
                    className={`${cardClass} ${
                      isMine
                        ? 'border-2 border-white ring-2 ring-white/85 bg-white/10 shadow-[0_0_24px_rgba(255,255,255,0.4)] relative z-10'
                        : ''
                    }`}
                  >
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="w-10 h-10 rounded-xl font-serif font-black flex items-center justify-center shrink-0 bg-stone-950 border border-rose-500/40 text-rose-200">
                          {isTop1 ? <Crown className="w-4 h-4 text-[#f5df9e]" /> : rank}
                        </div>
                        {entry ? (
                          <>
                            <AvatarImage src={entry.avatarUrl} alt={entry.name} sizeClass="w-10 h-10" />
                            <div className="min-w-0">
                              {(entry.equippedTitleName || entry.equippedTitleId) && (() => {
                                const tDef = getTitleById(entry.equippedTitleId);
                                const tName = entry.equippedTitleName || tDef?.name || '';
                                const r = tDef?.rarity || 'COMMON';
                                const cls =
                                  r === 'MYTHIC'
                                    ? 'bg-gradient-to-r from-[#3a0a28] via-[#260d18] to-[#3f2a06] border-[#ffd86b] text-[#fff3bd] shadow-[0_0_12px_rgba(255,216,107,0.45)]'
                                    : r === 'LEGEND'
                                    ? 'bg-gradient-to-r from-[#361306] via-[#221208] to-[#3d2807] border-[#f0be59] text-[#ffe8a3] shadow-[0_0_10px_rgba(240,190,89,0.32)]'
                                    : r === 'EPIC'
                                    ? 'bg-gradient-to-r from-[#24103e] via-[#170e2b] to-[#35114a] border-[#c084fc] text-[#f3e8ff] shadow-[0_0_9px_rgba(192,132,252,0.28)]'
                                    : r === 'RARE'
                                    ? 'bg-gradient-to-r from-[#0b233a] via-[#091726] to-[#0a2f42] border-[#67e8f9] text-[#cffafe] shadow-[0_0_7px_rgba(103,232,249,0.22)]'
                                    : 'bg-gradient-to-r from-[#2b0e18] via-[#190a10] to-[#33131f] border-rose-400/70 text-rose-100';
                                return (
                                  <div className={`inline-flex items-center gap-1 text-[10px] font-black tracking-wide px-2 py-0.5 mb-1 rounded-md border truncate max-w-[240px] ${cls}`}>
                                    <span className="text-[8px] opacity-80 shrink-0">◆</span>
                                    <span className="material-symbols-outlined text-[12px] leading-none shrink-0">{tDef?.iconSymbol || 'military_tech'}</span>
                                    <span className="truncate font-serif">{tName}</span>
                                    <span className="text-[8px] opacity-80 shrink-0">◆</span>
                                  </div>
                                );
                              })()}
                              <div className="font-black text-sm text-stone-100 truncate flex items-center gap-1.5">
                                <span className="truncate">{entry.name}</span>
                                {isMine && (
                                  <span className="px-1.5 py-0.5 rounded bg-white text-stone-950 text-[10px] font-black shrink-0">
                                    あなた
                                  </span>
                                )}
                              </div>
                              <div className="text-[11px] text-stone-400 font-mono">
                                {entry.jobName} · {entry.pvpWins}勝 {entry.pvpLosses}敗
                              </div>
                            </div>
                          </>
                        ) : (
                          <div className="text-xs font-bold text-stone-500">空席 — {reward.tierLabel}</div>
                        )}
                      </div>
                      <div className="flex items-center justify-between sm:justify-end gap-4 shrink-0">
                        <div className="text-right font-mono tabular-nums">
                          <div className="font-black text-base text-rose-200">
                            {entry ? `${entry.pvpPoints.toLocaleString()} PT` : '—'}
                          </div>
                          <div className="flex items-center justify-end gap-1 text-[11px] text-cyan-200 font-bold mt-0.5">
                            <DragonGemIcon className="w-3.5 h-3.5" />
                            <span>{reward.gems.toLocaleString()}</span>
                          </div>
                        </div>
                        {entry && (
                          <div className="flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => { sound.playClick(); setInspectName(entry.name); }}
                              className="px-2.5 py-1 rounded-md border border-stone-600/80 bg-stone-900/90 hover:border-rose-400/70 text-stone-200 hover:text-rose-200 text-[10px] font-bold flex items-center gap-1 whitespace-nowrap"
                            >
                              <span className="material-symbols-outlined text-xs">visibility</span>
                              <span>装備</span>
                            </button>
                            {renderFriendButton(entry.name, !isTop1 && !isTop2 && !isTop3)}
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })
            : dungeonSlots50.map(({ rank, entry }) => {
                const isMine = !!(entry && account && normalizeNameKey(entry.name) === myKey);
                const isTop1 = rank === 1;
                const isTop2 = rank === 2;
                const isTop3 = rank === 3;
                const cardClass = isTop1
                  ? 'royal-rank-1 rounded-2xl p-4'
                  : isTop2
                  ? 'royal-rank-2 rounded-2xl p-3.5'
                  : isTop3
                  ? 'royal-rank-3 rounded-2xl p-3.5'
                  : rank <= 10
                  ? 'royal-rank-row-top10 rounded-xl px-3.5 py-3'
                  : 'royal-rank-row rounded-xl px-3.5 py-2.5';
                return (
                  <div
                    key={rank}
                    id={isMine ? 'my-rank-row' : undefined}
                    className={`${cardClass} ${
                      isMine
                        ? 'border-2 border-white ring-2 ring-white/85 bg-white/10 shadow-[0_0_24px_rgba(255,255,255,0.4)] relative z-10'
                        : ''
                    }`}
                  >
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="w-10 h-10 rounded-xl font-serif font-black flex items-center justify-center shrink-0 bg-stone-950 border border-fuchsia-500/40 text-fuchsia-200">
                          {isTop1 ? <Crown className="w-4 h-4 text-[#f5df9e]" /> : rank}
                        </div>
                        {entry ? (
                          <>
                            <AvatarImage src={entry.avatarUrl} alt={entry.name} sizeClass="w-10 h-10" />
                            <div className="min-w-0">
                              {(entry.equippedTitleName || entry.equippedTitleId) && (() => {
                                const tDef = getTitleById(entry.equippedTitleId);
                                const tName = entry.equippedTitleName || tDef?.name || '';
                                const r = tDef?.rarity || 'COMMON';
                                const cls =
                                  r === 'MYTHIC'
                                    ? 'bg-gradient-to-r from-[#3a0a28] via-[#260d18] to-[#3f2a06] border-[#ffd86b] text-[#fff3bd] shadow-[0_0_12px_rgba(255,216,107,0.45)]'
                                    : r === 'LEGEND'
                                    ? 'bg-gradient-to-r from-[#361306] via-[#221208] to-[#3d2807] border-[#f0be59] text-[#ffe8a3] shadow-[0_0_10px_rgba(240,190,89,0.32)]'
                                    : r === 'EPIC'
                                    ? 'bg-gradient-to-r from-[#24103e] via-[#170e2b] to-[#35114a] border-[#c084fc] text-[#f3e8ff] shadow-[0_0_9px_rgba(192,132,252,0.28)]'
                                    : r === 'RARE'
                                    ? 'bg-gradient-to-r from-[#0b233a] via-[#091726] to-[#0a2f42] border-[#67e8f9] text-[#cffafe] shadow-[0_0_7px_rgba(103,232,249,0.22)]'
                                    : 'bg-gradient-to-r from-[#250f36] via-[#160b21] to-[#2f123e] border-fuchsia-400/70 text-fuchsia-100';
                                return (
                                  <div className={`inline-flex items-center gap-1 text-[10px] font-black tracking-wide px-2 py-0.5 mb-1 rounded-md border truncate max-w-[240px] ${cls}`}>
                                    <span className="text-[8px] opacity-80 shrink-0">◆</span>
                                    <span className="material-symbols-outlined text-[12px] leading-none shrink-0">{tDef?.iconSymbol || 'military_tech'}</span>
                                    <span className="truncate font-serif">{tName}</span>
                                    <span className="text-[8px] opacity-80 shrink-0">◆</span>
                                  </div>
                                );
                              })()}
                              <div className="font-black text-sm text-stone-100 truncate flex items-center gap-1.5">
                                <span className="truncate">{entry.name}</span>
                                {isMine && (
                                  <span className="px-1.5 py-0.5 rounded bg-white text-stone-950 text-[10px] font-black shrink-0">
                                    あなた
                                  </span>
                                )}
                              </div>
                              <div className="text-[11px] text-stone-400 font-mono">
                                {entry.jobName} · Lv.{entry.level} · HR{entry.hr}
                              </div>
                            </div>
                          </>
                        ) : (
                          <div className="text-xs font-bold text-stone-500">空席</div>
                        )}
                      </div>
                      <div className="flex items-center justify-between sm:justify-end gap-4 shrink-0">
                        <div className="text-right font-mono tabular-nums">
                          <div className="font-black text-base text-fuchsia-200">
                            {entry ? `無限 ${entry.infiniteFloor || 1}F` : '—'}
                          </div>
                          {entry && (
                            <div className="text-[11px] text-stone-300 mt-0.5">
                              表 <span className="text-amber-300 font-bold">{entry.normalFloor}F</span>
                              <span className="mx-1 text-stone-500">＋</span>
                              裏 <span className="text-rose-300 font-bold">{entry.uraFloor}F</span>
                              {(entry.dangerFloor || 1) > 1 && (
                                <>
                                  <span className="mx-1 text-stone-500">＋</span>
                                  危 <span className="text-red-300 font-bold">{entry.dangerFloor}F</span>
                                </>
                              )}
                            </div>
                          )}
                        </div>
                        {entry && (
                          <div className="flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => { sound.playClick(); setInspectName(entry.name); }}
                              className="px-2.5 py-1 rounded-md border border-stone-600/80 bg-stone-900/90 hover:border-fuchsia-400/70 text-stone-200 hover:text-fuchsia-200 text-[10px] font-bold flex items-center gap-1 whitespace-nowrap"
                            >
                              <span className="material-symbols-outlined text-xs">visibility</span>
                              <span>装備</span>
                            </button>
                            {renderFriendButton(entry.name, !isTop1 && !isTop2 && !isTop3)}
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
        </div>
      </div>

      {inspectName && (
        <PlayerProfileModal
          playerName={inspectName}
          onClose={() => setInspectName(null)}
        />
      )}
    </div>
  );
};
