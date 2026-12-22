import React, { useMemo, useState } from 'react';
import { X, Check, Lock } from 'lucide-react';
import { HunterState } from '../types/game';
import { TITLES_DATABASE, TitleDefinition, TitleRarity } from '../data/titlesData';
import { sound } from '../utils/audio';

interface TitlesModalProps {
  hunter: HunterState;
  onClose: () => void;
  onEquipTitle: (titleId: string | null) => void;
}

const RARITY_STYLES: Record<TitleRarity, { badge: string; border: string; label: string }> = {
  COMMON: { badge: 'bg-slate-700 text-slate-200', border: 'border-slate-700', label: 'NORMAL' },
  RARE: { badge: 'bg-sky-900/90 text-sky-200 border border-sky-400/50', border: 'border-sky-500/50', label: 'RARE' },
  EPIC: { badge: 'bg-purple-900/90 text-purple-200 border border-purple-400/60', border: 'border-purple-500/50', label: 'EPIC' },
  LEGEND: { badge: 'bg-amber-900/90 text-amber-200 border border-amber-400/70', border: 'border-amber-400/60', label: 'LEGEND' },
  MYTHIC: { badge: 'rarity-inf-badge', border: 'border-cyan-400/70', label: 'MYTHIC' },
};

const CAT_LABELS: Record<'ALL' | TitleDefinition['category'], string> = {
  ALL: 'すべて',
  COMBAT: '討伐・戦闘',
  COLLECTION: '蒐集',
  DUNGEON: 'ダンジョン',
  BOSS: '禁忌ボス',
  LEVEL: 'レベル',
  RANKING: 'ランキング',
  COOKING: '料理',
  CASINO: 'カジノ',
};

export const TitlesModal: React.FC<TitlesModalProps> = ({ hunter, onClose, onEquipTitle }) => {
  const [filterCat, setFilterCat] = useState<'ALL' | TitleDefinition['category']>('ALL');
  const [onlyUnlocked, setOnlyUnlocked] = useState(false);

  const items = useMemo(() => {
    return TITLES_DATABASE.map(def => ({
      def,
      progress: def.checkProgress(hunter),
    }));
  }, [hunter]);

  const unlockedCount = items.filter(i => i.progress.unlocked).length;

  const filtered = items.filter(({ def, progress }) => {
    if (filterCat !== 'ALL' && def.category !== filterCat) return false;
    if (onlyUnlocked && !progress.unlocked) return false;
    return true;
  });

  return (
    <div
      className="fixed inset-0 z-[130] bg-black/75 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-4xl max-h-[88vh] royal-surface rounded-2xl overflow-hidden flex flex-col"
        onClick={e => e.stopPropagation()}
      >
        <div className="px-5 py-4 border-b border-[#c9a44c]/30 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-amber-950/70 border border-amber-400/50 flex items-center justify-center text-amber-300 shrink-0">
              <span className="material-symbols-outlined text-2xl">military_tech</span>
            </div>
            <div className="min-w-0">
              <h2 className="text-lg font-black font-serif royal-text-gold truncate">称号一覧・装備</h2>
              <p className="text-xs text-stone-300 font-mono">
                解放済: <strong className="text-amber-300">{unlockedCount}</strong> / {TITLES_DATABASE.length} 種
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-lg text-stone-400 hover:text-stone-100 hover:bg-stone-800/70"
            aria-label="閉じる"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Filters */}
        <div className="px-5 py-3 border-b border-stone-800 flex flex-wrap items-center justify-between gap-2 bg-[#0c0a07]">
          <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
            {(Object.keys(CAT_LABELS) as Array<'ALL' | TitleDefinition['category']>).map(cat => (
              <button
                key={cat}
                type="button"
                onClick={() => { sound.playClick(); setFilterCat(cat); }}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-bold whitespace-nowrap border transition-colors ${
                  filterCat === cat
                    ? 'bg-amber-400 text-slate-950 border-amber-300'
                    : 'bg-stone-900 border-stone-700 text-stone-300 hover:border-amber-500/40'
                }`}
              >
                {CAT_LABELS[cat]}
              </button>
            ))}
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => { sound.playClick(); setOnlyUnlocked(v => !v); }}
              className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border transition-colors ${
                onlyUnlocked
                  ? 'bg-emerald-900/70 border-emerald-400/60 text-emerald-200'
                  : 'bg-stone-900 border-stone-700 text-stone-400'
              }`}
            >
              解放済のみ
            </button>
            {hunter.equippedTitleId && (
              <button
                type="button"
                onClick={() => { sound.playClick(); onEquipTitle(null); }}
                className="px-2.5 py-1 rounded-lg text-[11px] font-bold border border-rose-500/50 bg-rose-950/50 text-rose-200 hover:bg-rose-900/60"
              >
                外す
              </button>
            )}
          </div>
        </div>

        {/* Title Cards */}
        <div className="flex-1 overflow-y-auto p-5 grid grid-cols-1 sm:grid-cols-2 gap-3">
          {filtered.length === 0 ? (
            <div className="col-span-full py-12 text-center text-xs text-stone-500">
              該当する称号がありません。
            </div>
          ) : (
            filtered.map(({ def, progress }) => {
              const st = RARITY_STYLES[def.rarity];
              const equipped = hunter.equippedTitleId === def.id;
              const pct = Math.min(100, Math.round((Math.min(progress.current, progress.target) / Math.max(1, progress.target)) * 100));
              return (
                <div
                  key={def.id}
                  className={`p-3.5 rounded-xl border transition-all flex flex-col justify-between gap-2.5 ${
                    equipped
                      ? 'bg-amber-950/35 border-amber-400 ring-1 ring-amber-400/70'
                      : progress.unlocked
                      ? `bg-stone-950/90 ${st.border}`
                      : 'bg-stone-950/45 border-stone-800/80 opacity-75'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-start gap-2.5 min-w-0">
                      <div className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 border ${
                        progress.unlocked ? 'bg-amber-950/60 border-amber-400/50 text-amber-300' : 'bg-stone-900 border-stone-800 text-stone-500'
                      }`}>
                        <span className="material-symbols-outlined text-xl">{def.iconSymbol}</span>
                      </div>
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span className={`text-[9px] px-1.5 py-0.5 rounded font-mono font-bold ${st.badge}`}>{st.label}</span>
                          {equipped && (
                            <span className="text-[9px] px-1.5 py-0.5 rounded bg-amber-400 text-slate-950 font-black">装備中</span>
                          )}
                        </div>
                        <div className={`text-sm font-black mt-0.5 truncate ${
                          def.rarity === 'MYTHIC' && progress.unlocked ? 'rarity-inf-text' : progress.unlocked ? 'text-stone-100' : 'text-stone-400'
                        }`}>
                          {def.name}
                        </div>
                        <div className="text-[11px] text-stone-400 leading-snug">{def.conditionLabel}</div>
                      </div>
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between text-[10px] font-mono">
                      <span className={progress.unlocked ? 'text-emerald-400 font-bold' : 'text-stone-500'}>
                        {progress.unlocked ? '達成済' : `${Math.min(progress.current, progress.target).toLocaleString()} / ${progress.target.toLocaleString()}`}
                      </span>
                      <span className="text-stone-500">{pct}%</span>
                    </div>
                    <div className="w-full h-1.5 bg-stone-800 rounded-full overflow-hidden">
                      <div
                        className={`h-full transition-all ${progress.unlocked ? 'bg-amber-400' : 'bg-stone-500'}`}
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                    <button
                      type="button"
                      disabled={!progress.unlocked || equipped}
                      onClick={() => { sound.playFanfare(); onEquipTitle(def.id); }}
                      className={`w-full py-1.5 rounded-lg text-[11px] font-bold flex items-center justify-center gap-1 transition-colors ${
                        equipped
                          ? 'bg-emerald-950/60 border border-emerald-500/40 text-emerald-300 cursor-default'
                          : progress.unlocked
                          ? 'bg-amber-400 hover:bg-amber-300 text-slate-950'
                          : 'bg-stone-900 border border-stone-800 text-stone-500 cursor-not-allowed'
                      }`}
                    >
                      {equipped ? (
                        <>
                          <Check className="w-3.5 h-3.5" />
                          <span>装備中</span>
                        </>
                      ) : progress.unlocked ? (
                        <span>この称号を装備する</span>
                      ) : (
                        <>
                          <Lock className="w-3 h-3" />
                          <span>未解放</span>
                        </>
                      )}
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
};
