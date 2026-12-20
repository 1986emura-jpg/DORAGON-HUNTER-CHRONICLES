import React, { useState } from 'react';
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
} from 'lucide-react';
import { AccountInfo, FriendsState, HunterState, LeaderboardEntry } from '../types/game';
import { GoldCoinIcon, DragonGemIcon } from './CurrencyHud';
import { AvatarImage } from './AvatarImage';
import { calculatePowerScore } from '../data/jobsData';
import { getDailyKey, getIsoWeekKey } from '../utils/dateKey';
import { sound } from '../utils/audio';

interface RankingViewProps {
  hunter: HunterState;
  account: AccountInfo | null;
  sessionToken: string | null;
  ranking: LeaderboardEntry[];
  friendsState: FriendsState;
  onRefreshRanking: (entries: LeaderboardEntry[]) => void;
  onSyncServerState: (nextState: HunterState) => void;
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
  onOpenAccount,
  onSendFriendRequest,
  onOpenFriends,
}) => {
  const [busy, setBusy] = useState(false);
  const [requestingName, setRequestingName] = useState<string | null>(null);
  const [notice, setNotice] = useState<{ kind: 'ok' | 'err'; text: string } | null>(null);

  const myScore = calculatePowerScore(hunter);
  const myKey = account ? normalizeNameKey(account.name) : '';
  const myEntry = account ? ranking.find(r => normalizeNameKey(r.name) === myKey) : undefined;
  const todayStr = getDailyKey();
  const weekKey = getIsoWeekKey();
  const isRank1 = myEntry?.rank === 1;
  const alreadyClaimedCurrentPeriod = isRank1
    ? hunter.claimedRank1WeekKey === weekKey
    : hunter.claimedRankKey === todayStr;

  const friendKeys = new Set(friendsState.friends.map(f => f.nameKey));
  const outgoingKeys = new Set(friendsState.outgoing.map(r => r.toKey));
  const incomingKeys = new Set(friendsState.incoming.map(r => r.fromKey));

  const showNotice = (kind: 'ok' | 'err', text: string) => {
    setNotice({ kind, text });
    window.setTimeout(() => setNotice(prev => (prev?.text === text ? null : prev)), 4000);
  };

  const handleManualRefresh = async () => {
    sound.playClick();
    try {
      const res = await fetch('/api/ranking');
      const data = await res.json();
      if (Array.isArray(data.ranking)) {
        onRefreshRanking(data.ranking);
        showNotice('ok', '最新順位へ更新しました。');
      }
    } catch {
      showNotice('err', 'ランキング取得に失敗しました。');
    }
  };

  const handleClaimReward = async () => {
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
      showNotice(
        'ok',
        `${data.rank}位${data.claimType === 'WEEKLY' ? '週間' : 'デイリー'}報酬を獲得しました。 +${data.rewardGold.toLocaleString()} G / +${data.rewardGems.toLocaleString()} 竜晶石`
      );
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

  // Strictly ordered from Rank 1 at the very top down to Rank 50
  const slots50 = Array.from({ length: 50 }, (_, idx) => {
    const rank = idx + 1;
    const entry = ranking.find(e => e.rank === rank) || null;
    const reward = getRankReward(rank);
    return { rank, entry, reward };
  });

  const renderFriendButton = (entry: LeaderboardEntry, compact = false) => {
    const targetKey = normalizeNameKey(entry.name);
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
          onClick={() => handleFriendAction(entry.name)}
          disabled={requestingName === entry.name}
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
        onClick={() => handleFriendAction(entry.name)}
        disabled={requestingName === entry.name}
        className={`inline-flex items-center gap-1 rounded-md border border-[#c9a44c]/55 bg-stone-950/80 hover:bg-[#c9a44c]/20 text-[#ebd494] hover:text-[#fff3cc] font-bold transition-colors whitespace-nowrap disabled:opacity-50 ${
          compact ? 'px-2 py-1 text-[10px]' : 'px-3 py-1.5 text-[11px]'
        }`}
      >
        <UserPlus className={compact ? 'w-3 h-3' : 'w-3.5 h-3.5'} />
        <span>{requestingName === entry.name ? '送信中' : 'フレンド申請'}</span>
      </button>
    );
  };

  return (
    <div className="w-full max-w-5xl mx-auto px-3 sm:px-5 py-6 space-y-6">
      {/* Dignified Obsidian & Antique Gold Header Banner */}
      <div className="royal-surface rounded-2xl p-6 sm:p-8 relative overflow-hidden">
        {/* Corner Filigree Accents */}
        <div className="pointer-events-none absolute top-3 left-3 w-7 h-7 border-t border-l border-[#d4af57]/55" />
        <div className="pointer-events-none absolute top-3 right-3 w-7 h-7 border-t border-r border-[#d4af57]/55" />
        <div className="pointer-events-none absolute bottom-3 left-3 w-7 h-7 border-b border-l border-[#d4af57]/55" />
        <div className="pointer-events-none absolute bottom-3 right-3 w-7 h-7 border-b border-r border-[#d4af57]/55" />

        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="space-y-2.5">
            <div className="flex items-center gap-2 text-[11px] font-bold tracking-[0.22em] text-[#c9a44c] uppercase">
              <Crown className="w-3.5 h-3.5" />
              <span>ROYAL RANKING · TOP 50</span>
            </div>
            <h1 className="text-2xl sm:text-4xl font-black font-serif tracking-wide royal-text-gold">
              竜都覇者ランキング
            </h1>
            <p className="text-xs sm:text-sm text-stone-300 leading-relaxed max-w-xl">
              総合戦闘力スコアをリアルタイムに集計し、第1位から第50位までを序列表示。第1位報酬は毎週1回（月曜リセット）、2〜50位報酬は毎日授与されます。
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <div className="bg-[#0a0907]/90 border border-[#c9a44c]/40 rounded-xl px-4 py-2.5 min-w-[168px]">
              <div className="text-[10px] tracking-[0.14em] text-[#c9a44c] uppercase">YOUR SCORE</div>
              <div className="text-xl font-black font-mono text-[#f7ebd0] tabular-nums flex items-baseline gap-2">
                <span>{myScore.toLocaleString()}</span>
                {myEntry && (
                  <span className="text-xs font-serif font-bold text-[#d4af57]">第{myEntry.rank}位</span>
                )}
              </div>
            </div>

            <button
              type="button"
              disabled={busy || (account ? !myEntry || alreadyClaimedCurrentPeriod : false)}
              onClick={handleClaimReward}
              className="px-4 py-3 bg-gradient-to-b from-[#e5c874] via-[#c9a247] to-[#a77e28] hover:from-[#f0d88d] hover:to-[#ba8f31] disabled:opacity-45 text-[#171209] font-black text-xs rounded-xl border border-[#f7e7b8]/80 shadow-lg flex items-center gap-1.5 transition-all whitespace-nowrap"
            >
              <Gift className="w-4 h-4" />
              <span>
                {!account
                  ? 'ログインして報酬受取'
                  : alreadyClaimedCurrentPeriod
                  ? isRank1
                    ? '今週の1位報酬受取済'
                    : '本日の報酬受取済'
                  : myEntry
                  ? isRank1
                    ? '1位週間報酬を受け取る'
                    : `${myEntry.rank}位報酬を受け取る`
                  : 'ランキング圏外'}
              </span>
            </button>

            <button
              type="button"
              onClick={handleManualRefresh}
              className="p-3 bg-[#110f0c] hover:bg-[#1c1812] border border-[#c9a44c]/40 rounded-xl text-[#dfbc67] transition-colors"
              title="最新順位に更新"
            >
              <RefreshCw className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="royal-divider my-5" />

        {/* Dignified Reward Tiers Strip */}
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
          {[
            { rank: 1, label: '第1位 (週1回)', border: 'border-[#d4af57]/80 bg-[#1a150c]', titleColor: 'text-[#f6e3aa]' },
            { rank: 2, label: '第2位 (1/2)', border: 'border-slate-400/50 bg-[#14161a]', titleColor: 'text-slate-200' },
            { rank: 3, label: '第3位 (1/3)', border: 'border-[#b57a49]/60 bg-[#18120e]', titleColor: 'text-[#e3b58e]' },
            { rank: 4, label: '4〜10位 (1/10)', border: 'border-[#c9a44c]/30 bg-[#12100d]', titleColor: 'text-[#dfbc67]' },
            { rank: 11, label: '11〜50位 (1/20)', border: 'border-stone-700/80 bg-[#100e0c]', titleColor: 'text-stone-300' },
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
            <button
              type="button"
              onClick={onOpenFriends}
              className="text-[11px] underline text-[#f3dca0] shrink-0"
            >
              フレンド一覧へ
            </button>
          )}
        </div>
      )}

      {/* Strictly Ordered Leaderboard: 1st Place at Very Top -> 50th Place */}
      <div className="space-y-2.5">
        <div className="flex items-center justify-between px-1">
          <div className="flex items-center gap-2">
            <Trophy className="w-4 h-4 text-[#d4af57]" />
            <h2 className="text-sm font-black font-serif tracking-wider text-[#ebd494]">
              序列一覧（1位〜50位）
            </h2>
          </div>
          <span className="text-[11px] text-stone-400">
            プレイヤーから直接フレンド申請できます
          </span>
        </div>

        <div className="space-y-2">
          {slots50.map(({ rank, entry, reward }) => {
            const isMine = !!(entry && account && normalizeNameKey(entry.name) === myKey);
            const isTop1 = rank === 1;
            const isTop2 = rank === 2;
            const isTop3 = rank === 3;
            const isTop10 = rank <= 10;

            const cardClass = isTop1
              ? 'royal-rank-1 rounded-2xl p-4 sm:p-5'
              : isTop2
              ? 'royal-rank-2 rounded-2xl p-3.5 sm:p-4'
              : isTop3
              ? 'royal-rank-3 rounded-2xl p-3.5 sm:p-4'
              : isTop10
              ? 'royal-rank-row-top10 rounded-xl px-3.5 py-3'
              : 'royal-rank-row rounded-xl px-3.5 py-2.5';

            const medalBadgeClass = isTop1
              ? 'bg-gradient-to-b from-[#f5dfa0] via-[#d4af57] to-[#9b7626] text-[#171208] border border-[#fff2c6]/80 shadow-md'
              : isTop2
              ? 'bg-gradient-to-b from-slate-100 via-slate-300 to-slate-500 text-slate-950 border border-white/70'
              : isTop3
              ? 'bg-gradient-to-b from-[#e8b88c] via-[#b87643] to-[#7c4c26] text-[#1a0f07] border border-[#f5d2b0]/60'
              : isTop10
              ? 'bg-[#221c12] text-[#e8cf8c] border border-[#c9a44c]/45'
              : 'bg-stone-950 text-stone-400 border border-stone-800';

            const scoreColor = isTop1
              ? 'royal-text-gold text-2xl sm:text-3xl'
              : isTop2
              ? 'text-slate-100 text-xl sm:text-2xl'
              : isTop3
              ? 'text-[#eab88a] text-xl sm:text-2xl'
              : isTop10
              ? 'text-[#e5ca7e] text-base sm:text-lg'
              : 'text-stone-200 text-sm sm:text-base';

            return (
              <div
                key={rank}
                className={`${cardClass} transition-all ${
                  isMine ? 'ring-1 ring-[#f2d88d] ring-offset-1 ring-offset-[#0a0907]' : ''
                }`}
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  {/* Left: Rank Emblem + Avatar + Player Info */}
                  <div className="flex items-center gap-3 sm:gap-4 min-w-0">
                    <div
                      className={`rounded-xl font-serif font-black flex flex-col items-center justify-center shrink-0 leading-none ${
                        isTop1
                          ? 'w-14 h-14 text-2xl'
                          : isTop2 || isTop3
                          ? 'w-12 h-12 text-xl'
                          : 'w-9 h-9 text-sm'
                      } ${medalBadgeClass}`}
                    >
                      {isTop1 && <Crown className="w-3.5 h-3.5 mb-0.5 text-[#2d2107]" />}
                      <span>{rank}</span>
                    </div>

                    {entry ? (
                      <>
                        <AvatarImage
                          src={entry.avatarUrl}
                          alt={entry.name}
                          sizeClass={isTop1 ? 'w-13 h-13' : isTop2 || isTop3 ? 'w-11 h-11' : 'w-9 h-9'}
                          iconClass={isTop1 ? 'w-6 h-6 text-[#e8cf8c]' : 'w-4 h-4 text-[#c9a44c]'}
                          borderClass={
                            isTop1
                              ? 'border-2 border-[#e5c670]'
                              : isTop2
                              ? 'border-2 border-slate-300/80'
                              : isTop3
                              ? 'border-2 border-[#c88652]/80'
                              : 'border border-[#c9a44c]/35'
                          }
                          bgClass="bg-stone-950"
                        />

                        <div className="min-w-0 space-y-0.5">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span
                              className={`font-black truncate ${
                                isTop1
                                  ? 'text-lg sm:text-xl text-[#fff3d1]'
                                  : isTop2 || isTop3
                                  ? 'text-base sm:text-lg text-slate-100'
                                  : 'text-sm text-stone-100'
                              }`}
                            >
                              {entry.name}
                            </span>
                            {isTop1 && (
                              <span className="px-2 py-0.5 rounded-sm bg-[#c9a44c]/20 border border-[#d4af57]/70 text-[#f5df9e] text-[9px] font-serif font-bold tracking-[0.18em]">
                                SOVEREIGN
                              </span>
                            )}
                            {isTop2 && (
                              <span className="px-2 py-0.5 rounded-sm bg-slate-300/15 border border-slate-300/50 text-slate-200 text-[9px] font-serif font-bold tracking-[0.16em]">
                                CHANCELLOR
                              </span>
                            )}
                            {isTop3 && (
                              <span className="px-2 py-0.5 rounded-sm bg-[#b87643]/20 border border-[#c88652]/50 text-[#e8c09c] text-[9px] font-serif font-bold tracking-[0.16em]">
                                VANGUARD
                              </span>
                            )}
                          </div>
                          <div className="text-[11px] text-stone-400 font-mono truncate">
                            {entry.jobName} · Lv.{entry.level} · HR{entry.hr}
                          </div>
                        </div>
                      </>
                    ) : (
                      <div className="min-w-0">
                        <div className="text-xs font-bold text-stone-500">
                          空席 — 挑戦者募集中
                        </div>
                        <div className="text-[10px] text-stone-600">{reward.tierLabel}</div>
                      </div>
                    )}
                  </div>

                  {/* Right: Power Score + Daily Reward + Friend Request Button */}
                  <div className="flex items-center justify-between sm:justify-end gap-3 sm:gap-5 pl-[52px] sm:pl-0 shrink-0">
                    <div className="text-left sm:text-right">
                      <div className={`font-serif font-black tabular-nums leading-none ${scoreColor}`}>
                        {entry ? entry.powerScore.toLocaleString() : '—'}
                        {entry && <span className="text-[10px] font-mono font-normal text-stone-400 ml-1">PT</span>}
                      </div>
                      <div className="flex items-center sm:justify-end gap-2.5 text-[10px] font-mono mt-1 tabular-nums">
                        <span className="flex items-center gap-0.5 text-[#ebd188]">
                          <GoldCoinIcon className="w-3 h-3" />
                          {reward.gold.toLocaleString()}
                        </span>
                        <span className="flex items-center gap-0.5 text-slate-300">
                          <DragonGemIcon className="w-3 h-3" />
                          {reward.gems.toLocaleString()}
                        </span>
                      </div>
                    </div>

                    {entry && (
                      <div className="shrink-0">
                        {renderFriendButton(entry, !isTop1 && !isTop2 && !isTop3)}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
