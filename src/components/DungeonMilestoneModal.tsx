import React from 'react';
import { DungeonMilestoneReward, DUNGEON_MAX_FLOOR } from '../data/dungeonData';
import { GoldCoinIcon, DragonGemIcon } from './CurrencyHud';
import { sound } from '../utils/audio';

interface DungeonMilestoneModalProps {
  reward: DungeonMilestoneReward;
  totalGold: number;
  totalGems: number;
  exclusiveWeaponName?: string | null;
  onContinueNext?: () => void;
  onClose: () => void;
}

export const DungeonMilestoneModal: React.FC<DungeonMilestoneModalProps> = ({
  reward,
  totalGold,
  totalGems,
  exclusiveWeaponName,
  onContinueNext,
  onClose,
}) => {
  const isUra = reward.mode === 'URA';
  const prefix = isUra ? '裏' : '';
  const canNext = reward.endFloor < DUNGEON_MAX_FLOOR && Boolean(onContinueNext);

  return (
    <div className="fixed inset-0 z-[140] bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="w-full max-w-lg rounded-2xl p-6 bg-gradient-to-b from-[#23190d] via-[#120e0a] to-[#0a0806] border-2 border-[#d4af57] shadow-[0_24px_80px_rgba(0,0,0,0.85)] space-y-5 animate-win-pop">
        <div className="text-center space-y-1.5">
          <div className="inline-flex items-center justify-center w-14 h-14 rounded-2xl bg-amber-500/15 border border-amber-400/60 mx-auto">
            <span className="material-symbols-outlined text-3xl text-amber-300">workspace_premium</span>
          </div>
          <div className="text-[11px] font-bold tracking-[0.2em] text-amber-300">
            {prefix}{reward.startFloor}F〜{prefix}{reward.endFloor}F 連続踏破
          </div>
          <h2 className="text-2xl font-black font-serif royal-text-gold">
            10階層突破ランダム報酬！
          </h2>
        </div>

        {/* Cumulative + Bonus Currency */}
        <div className="grid grid-cols-2 gap-3">
          <div className="rounded-xl p-3 bg-black/60 border border-amber-500/35 text-center space-y-1">
            <div className="text-[10px] text-stone-400">突破ボーナス + 道中合計</div>
            <div className="text-base font-mono font-black text-amber-300 flex items-center justify-center gap-1 tabular-nums">
              <GoldCoinIcon className="w-4 h-4" />
              +{(totalGold + reward.bonusGold).toLocaleString()} G
            </div>
            <div className="text-[10px] font-mono text-amber-200/80 tabular-nums">
              (うち突破報酬 +{reward.bonusGold.toLocaleString()}G)
            </div>
          </div>
          <div className="rounded-xl p-3 bg-black/60 border border-cyan-500/35 text-center space-y-1">
            <div className="text-[10px] text-stone-400">突破ボーナス + 道中合計</div>
            <div className="text-base font-mono font-black text-cyan-300 flex items-center justify-center gap-1 tabular-nums">
              <DragonGemIcon className="w-4 h-4" />
              +{(totalGems + reward.bonusGems).toLocaleString()}
            </div>
            <div className="text-[10px] font-mono text-cyan-200/80 tabular-nums">
              (うち突破報酬 +{reward.bonusGems.toLocaleString()})
            </div>
          </div>
        </div>

        {/* Exclusive 100F Weapon */}
        {exclusiveWeaponName && (
          <div className="rounded-xl p-3.5 bg-gradient-to-r from-rose-950/80 via-purple-950/70 to-amber-950/80 border border-yellow-400/80 flex items-center gap-3">
            <span className="material-symbols-outlined text-2xl text-yellow-300">auto_awesome</span>
            <div>
              <div className="text-[10px] font-bold text-yellow-200">100F完全制覇・限定武器獲得！</div>
              <div className="text-sm font-black text-white">{exclusiveWeaponName}</div>
            </div>
          </div>
        )}

        {/* Random Bonus Items & Gear */}
        <div className="rounded-xl p-4 bg-stone-950/80 border border-stone-800 space-y-2">
          <div className="text-xs font-bold text-[#f3e4b8]">ランダム獲得報酬</div>
          <div className="space-y-1.5 text-xs">
            {reward.bonusWeapon && (
              <div className="flex items-center justify-between px-3 py-2 rounded-lg bg-amber-950/40 border border-amber-500/40">
                <span className="font-bold text-amber-200">
                  武器: {reward.bonusWeapon.name}
                </span>
                <span className="font-mono text-[11px] text-amber-300">
                  [{reward.bonusWeapon.rarity === 'INFINITY' ? 'INF' : reward.bonusWeapon.rarity}] ATK {reward.bonusWeapon.atk}
                </span>
              </div>
            )}
            {reward.bonusArmor && (
              <div className="flex items-center justify-between px-3 py-2 rounded-lg bg-cyan-950/40 border border-cyan-500/40">
                <span className="font-bold text-cyan-200">
                  防具: {reward.bonusArmor.name}
                </span>
                <span className="font-mono text-[11px] text-cyan-300">
                  [{reward.bonusArmor.rarity === 'INFINITY' ? 'INF' : reward.bonusArmor.rarity}] DEF {reward.bonusArmor.def}
                </span>
              </div>
            )}
            {reward.bonusSkill && (
              <div className="flex items-center justify-between px-3 py-2 rounded-lg bg-violet-950/40 border border-violet-500/40">
                <span className="font-bold text-violet-200">
                  スキル: {reward.bonusSkill.name}
                </span>
                <span className="font-mono text-[11px] text-violet-300">
                  [{reward.bonusSkill.rarity === 'INFINITY' ? 'INF' : reward.bonusSkill.rarity}]
                </span>
              </div>
            )}
            {reward.bonusItems.map((it, idx) => (
              <div key={idx} className="flex items-center justify-between px-3 py-2 rounded-lg bg-slate-900 border border-slate-800">
                <span className="text-slate-200">{it.name}</span>
                <span className="font-mono font-bold text-emerald-300 tabular-nums">×{it.count}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="flex flex-col sm:flex-row gap-2.5">
          {canNext && (
            <button
              type="button"
              onClick={() => {
                sound.playFanfare();
                onContinueNext?.();
              }}
              className="flex-1 py-3 rounded-xl bg-gradient-to-b from-[#eed489] to-[#b58d34] hover:from-[#f8e3a4] text-stone-950 font-black text-xs border border-[#fae7b0]"
            >
              次の10階層へ ({prefix}{reward.endFloor + 1}F〜{prefix}{Math.min(DUNGEON_MAX_FLOOR, reward.endFloor + 10)}F)
            </button>
          )}
          <button
            type="button"
            onClick={() => {
              sound.playClick();
              onClose();
            }}
            className="flex-1 py-3 rounded-xl bg-stone-900 hover:bg-stone-800 text-stone-200 font-bold text-xs border border-stone-700"
          >
            ダンジョン選択へ戻る
          </button>
        </div>
      </div>
    </div>
  );
};
