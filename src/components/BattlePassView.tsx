import React, { useState } from 'react';
import { HunterState } from '../types/game';
import {
  BATTLE_PASS_TIERS,
  JEWEL_CRYSTAL_ID,
  JEWEL_CRYSTAL_NAME,
  NEW_YEAR_TICKET_ID,
  NEW_YEAR_TICKET_NAME,
  UPGRADE_STONE_ID,
  UPGRADE_STONE_NAME,
  WEEKLY_MISSIONS,
  addInventoryItemCount,
  getJewelById,
  getNormalizedWeeklyPass,
} from '../data/newFeaturesData';
import { DragonGemIcon } from './CurrencyHud';
import { sound } from '../utils/audio';

interface BattlePassViewProps {
  hunter: HunterState;
  onUpdateHunter: (updated: Partial<HunterState>) => void;
}

export const BattlePassView: React.FC<BattlePassViewProps> = ({ hunter, onUpdateHunter }) => {
  const [notice, setNotice] = useState<string | null>(null);
  const wp = getNormalizedWeeklyPass(hunter.weeklyPass);

  const showNotice = (msg: string) => {
    setNotice(msg);
    window.setTimeout(() => setNotice(prev => (prev === msg ? null : prev)), 3500);
  };

  const handleClaimMission = (missionId: string) => {
    const m = WEEKLY_MISSIONS.find(x => x.id === missionId);
    if (!m) return;
    if (wp.claimedMissionIds.includes(m.id)) return;
    if ((wp.progress[m.metric] || 0) < m.target) return;

    onUpdateHunter({
      gems: hunter.gems + m.gems,
      weeklyPass: {
        ...wp,
        exp: wp.exp + m.passExp,
        claimedMissionIds: [...wp.claimedMissionIds, m.id],
      },
    });
    sound.playFanfare();
    showNotice(`「${m.title}」達成！ +${m.gems}竜晶石 / パスEXP +${m.passExp}`);
  };

  const applyTierReward = (
    tierNum: number,
    state: {
      gold: number;
      gems: number;
      inv: HunterState['inventory'];
      jewels: Record<string, number>;
    }
  ) => {
    const t = BATTLE_PASS_TIERS.find(x => x.tier === tierNum);
    if (!t) return state;
    let nextInv = state.inv;
    const nextJewels = { ...state.jewels };
    if (t.crystals) {
      nextInv = addInventoryItemCount(
        nextInv,
        {
          id: JEWEL_CRYSTAL_ID,
          name: JEWEL_CRYSTAL_NAME,
          type: 'MATERIAL',
          description: '装飾珠の精錬に使う輝く結晶。',
          sellPrice: 200,
        },
        t.crystals
      );
    }
    if (t.stones) {
      nextInv = addInventoryItemCount(
        nextInv,
        {
          id: UPGRADE_STONE_ID,
          name: UPGRADE_STONE_NAME,
          type: 'UPGRADE_MAT',
          description: '武器の強化に使う石。',
          sellPrice: 120,
        },
        t.stones
      );
    }
    if (t.tickets) {
      nextInv = addInventoryItemCount(
        nextInv,
        {
          id: NEW_YEAR_TICKET_ID,
          name: NEW_YEAR_TICKET_NAME,
          type: 'TICKET',
          description: 'お正月限定ガチャ（SSR以上確定・寿司ソード0.001%）を引けるチケット。',
          sellPrice: 0,
        },
        t.tickets
      );
    }
    if (t.jewelId) {
      nextJewels[t.jewelId] = (nextJewels[t.jewelId] || 0) + 1;
    }
    return {
      gold: state.gold + (t.gold || 0),
      gems: state.gems + (t.gems || 0),
      inv: nextInv,
      jewels: nextJewels,
    };
  };

  const handleClaimTier = (tierNum: number) => {
    const t = BATTLE_PASS_TIERS.find(x => x.tier === tierNum);
    if (!t) return;
    if (wp.exp < t.requiredExp || wp.claimedTierNumbers.includes(tierNum)) return;
    const next = applyTierReward(tierNum, {
      gold: hunter.gold,
      gems: hunter.gems,
      inv: hunter.inventory,
      jewels: hunter.ownedJewels || {},
    });
    onUpdateHunter({
      gold: next.gold,
      gems: next.gems,
      inventory: next.inv,
      ownedJewels: next.jewels,
      weeklyPass: {
        ...wp,
        claimedTierNumbers: [...wp.claimedTierNumbers, tierNum],
      },
    });
    sound.playFanfare();
    showNotice(`Tier ${tierNum} 無料報酬「${t.label}」を受け取りました！`);
  };

  const claimableTiers = BATTLE_PASS_TIERS.filter(
    t => wp.exp >= t.requiredExp && !wp.claimedTierNumbers.includes(t.tier)
  );

  const handleClaimAllTiers = () => {
    if (claimableTiers.length === 0) return;
    let state = {
      gold: hunter.gold,
      gems: hunter.gems,
      inv: hunter.inventory,
      jewels: hunter.ownedJewels || {},
    };
    const nextClaimed = [...wp.claimedTierNumbers];
    for (const t of claimableTiers) {
      state = applyTierReward(t.tier, state);
      nextClaimed.push(t.tier);
    }
    onUpdateHunter({
      gold: state.gold,
      gems: state.gems,
      inventory: state.inv,
      ownedJewels: state.jewels,
      weeklyPass: {
        ...wp,
        claimedTierNumbers: nextClaimed,
      },
    });
    sound.playFanfare();
    showNotice(`未受取の ${claimableTiers.length} Tier分を一括で受け取りました！`);
  };

  const maxExp = BATTLE_PASS_TIERS[BATTLE_PASS_TIERS.length - 1].requiredExp;
  const currentTier = BATTLE_PASS_TIERS.filter(t => wp.exp >= t.requiredExp).length;

  return (
    <div className="w-full max-w-6xl mx-auto px-3 sm:px-5 py-6 space-y-5">
      <div className="royal-surface rounded-2xl p-5 sm:p-6 space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="text-[11px] font-bold tracking-[0.18em] text-[#e5c874]">
              WEEKLY MISSIONS & FREE SEASON PASS · {wp.weekKey}
            </div>
            <h1 className="text-2xl font-black font-serif royal-text-gold">
              週間ミッション＆無料バトルパス
            </h1>
            <p className="text-xs text-stone-300 mt-1">
              毎週リセットされるミッションを達成してパスEXPを獲得！ <strong className="text-amber-300">お正月ガチャチケット・希少装飾珠・大量竜晶石</strong>が完全無料で手に入る！
            </p>
          </div>
          <div className="bg-black/70 border border-[#d4af57]/50 rounded-xl px-4 py-2.5 text-center shrink-0">
            <div className="text-[10px] text-amber-300 font-bold">現在のパスTier</div>
            <div className="text-2xl font-black font-mono text-white">Tier {currentTier} / 20</div>
            <div className="text-[10px] font-mono text-stone-400">{wp.exp} / {maxExp} EXP</div>
          </div>
        </div>
        <div className="h-3 rounded-full bg-stone-950 border border-[#d4af57]/40 overflow-hidden">
          <div
            className="h-full bg-gradient-to-r from-amber-500 via-yellow-300 to-rose-400 transition-all"
            style={{ width: `${Math.min(100, Math.round((wp.exp / maxExp) * 100))}%` }}
          />
        </div>
      </div>

      {notice && (
        <div className="px-4 py-3 rounded-xl bg-emerald-950/70 border border-emerald-400/60 text-xs font-bold text-emerald-100">
          {notice}
        </div>
      )}

      {/* Weekly Missions */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 sm:p-5 space-y-3">
        <h2 className="text-sm font-black text-amber-300 font-serif">週間ミッション一覧</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
          {WEEKLY_MISSIONS.map(m => {
            const val = wp.progress[m.metric] || 0;
            const pct = Math.min(100, Math.round((val / m.target) * 100));
            const done = val >= m.target;
            const claimed = wp.claimedMissionIds.includes(m.id);
            return (
              <div key={m.id} className="p-3 rounded-xl bg-slate-950 border border-slate-800 flex items-center justify-between gap-3">
                <div className="flex-1 min-w-0 space-y-1.5">
                  <div className="text-xs font-black text-slate-100 truncate">{m.title}</div>
                  <div className="h-1.5 rounded-full bg-slate-800 overflow-hidden">
                    <div className="h-full bg-gradient-to-r from-cyan-400 to-amber-300" style={{ width: `${pct}%` }} />
                  </div>
                  <div className="flex items-center justify-between text-[10px] font-mono text-slate-400">
                    <span>{Math.min(val, m.target)} / {m.target}</span>
                    <span className="text-amber-300">+{m.gems}晶 / +{m.passExp}EXP</span>
                  </div>
                </div>
                <button
                  type="button"
                  disabled={!done || claimed}
                  onClick={() => handleClaimMission(m.id)}
                  className={`px-3 py-2 rounded-lg text-[11px] font-black shrink-0 ${
                    claimed
                      ? 'bg-emerald-950/60 border border-emerald-700/50 text-emerald-300'
                      : done
                      ? 'bg-amber-400 hover:bg-amber-300 text-slate-950'
                      : 'bg-slate-800 text-slate-500'
                  }`}
                >
                  {claimed ? '済' : done ? '受取' : '進行中'}
                </button>
              </div>
            );
          })}
        </div>
      </div>

      {/* Season Pass Reward Track */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 sm:p-5 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-sm font-black text-amber-300 font-serif">無料シーズン報酬トラック (Tier 1〜20)</h2>
          <button
            type="button"
            disabled={claimableTiers.length === 0}
            onClick={handleClaimAllTiers}
            className="px-4 py-1.5 rounded-lg bg-amber-400 hover:bg-amber-300 disabled:opacity-40 text-slate-950 text-xs font-black"
          >
            一括受取 ({claimableTiers.length})
          </button>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-5 gap-2.5">
          {BATTLE_PASS_TIERS.map(t => {
            const unlocked = wp.exp >= t.requiredExp;
            const claimed = wp.claimedTierNumbers.includes(t.tier);
            const milestone = t.tier % 5 === 0;
            const jDef = t.jewelId ? getJewelById(t.jewelId) : null;
            return (
              <div
                key={t.tier}
                className={`p-3 rounded-xl border flex flex-col justify-between gap-2 ${
                  milestone
                    ? 'bg-gradient-to-b from-amber-950/60 to-slate-950 border-amber-400/75'
                    : unlocked
                    ? 'bg-slate-950 border-emerald-500/50'
                    : 'bg-slate-950/70 border-slate-800 opacity-75'
                }`}
              >
                <div className="flex items-center justify-between text-[10px] font-mono">
                  <span className="font-black text-amber-300">Tier {t.tier}</span>
                  <span className="text-slate-400">{t.requiredExp} EXP</span>
                </div>
                <div className="text-[11px] font-bold text-slate-100 leading-snug">
                  {t.label}
                  {jDef && <div className="text-[10px] text-cyan-300 mt-0.5">{jDef.description}</div>}
                </div>
                <button
                  type="button"
                  disabled={!unlocked || claimed}
                  onClick={() => handleClaimTier(t.tier)}
                  className={`w-full py-1.5 rounded-lg text-[10px] font-black flex items-center justify-center gap-1 ${
                    claimed
                      ? 'bg-emerald-950/60 text-emerald-300 border border-emerald-700/50'
                      : unlocked
                      ? 'bg-amber-400 hover:bg-amber-300 text-slate-950'
                      : 'bg-slate-800 text-slate-500'
                  }`}
                >
                  {t.gems && !claimed && unlocked && <DragonGemIcon className="w-3 h-3" />}
                  <span>{claimed ? '受取済' : unlocked ? '受け取る' : '未達成'}</span>
                </button>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
