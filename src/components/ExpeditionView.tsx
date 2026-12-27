import React, { useEffect, useState } from 'react';
import { ActiveExpedition, HunterState } from '../types/game';
import {
  EXPEDITION_BIOMES,
  JEWEL_CRYSTAL_ID,
  JEWEL_CRYSTAL_NAME,
  JEWELS_DATABASE,
  addInventoryItemCount,
  addWeeklyPassProgress,
  getJewelById,
} from '../data/newFeaturesData';
import { GoldCoinIcon, DragonGemIcon } from './CurrencyHud';
import { sound } from '../utils/audio';

interface ExpeditionViewProps {
  hunter: HunterState;
  onUpdateHunter: (updated: Partial<HunterState>) => void;
}

function formatRemaining(ms: number): string {
  const sec = Math.max(0, Math.ceil(ms / 1000));
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export const ExpeditionView: React.FC<ExpeditionViewProps> = ({ hunter, onUpdateHunter }) => {
  const [now, setNow] = useState(Date.now());
  const [selectedMonsterIds, setSelectedMonsterIds] = useState<string[]>([]);
  const [lastRewardText, setLastRewardText] = useState<string | null>(null);

  useEffect(() => {
    const t = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(t);
  }, []);

  const expeditions: ActiveExpedition[] = Array.isArray(hunter.expeditions) ? hunter.expeditions : [];
  const busyMonsterIds = new Set(expeditions.flatMap(e => e.monsterIds));
  const availableMonsters = (hunter.recruitedMonsters || []).filter(m => !busyMonsterIds.has(m.id));
  const maxConcurrent = 3;

  const toggleMonster = (id: string) => {
    setSelectedMonsterIds(prev => {
      if (prev.includes(id)) return prev.filter(x => x !== id);
      if (prev.length >= 3) return prev;
      return [...prev, id];
    });
  };

  const handleDispatch = (biomeId: string) => {
    if (expeditions.length >= maxConcurrent) return;
    const biome = EXPEDITION_BIOMES.find(b => b.id === biomeId);
    if (!biome) return;
    const speedBonus = Math.min(0.45, selectedMonsterIds.length * 0.15);
    const durMs = Math.max(20000, Math.round(biome.durationSec * 1000 * (1 - speedBonus)));
    const nextExp: ActiveExpedition = {
      id: `exp_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      biomeId: biome.id,
      monsterIds: selectedMonsterIds,
      startedAt: Date.now(),
      endsAt: Date.now() + durMs,
    };
    onUpdateHunter({
      expeditions: [...expeditions, nextExp],
    });
    setSelectedMonsterIds([]);
    sound.playClick();
  };

  const handleInstantFinish = (exp: ActiveExpedition) => {
    const cost = 60;
    if (hunter.gems < cost) return;
    onUpdateHunter({
      gems: hunter.gems - cost,
      expeditions: expeditions.map(e => (e.id === exp.id ? { ...e, endsAt: Date.now() - 1000 } : e)),
    });
    sound.playClick();
  };

  const handleClaim = (exp: ActiveExpedition) => {
    const biome = EXPEDITION_BIOMES.find(b => b.id === exp.biomeId);
    if (!biome) return;
    const mult = 1 + exp.monsterIds.length * 0.25;
    const gainGold = Math.round((biome.minGold + Math.random() * (biome.maxGold - biome.minGold)) * mult);
    const gainGems = Math.round((biome.minGems + Math.random() * (biome.maxGems - biome.minGems)) * mult);
    const gainCrystals = Math.max(
      1,
      Math.round((biome.crystalsMin + Math.random() * (biome.crystalsMax - biome.crystalsMin)) * mult)
    );
    const pickedMat = biome.materials[Math.floor(Math.random() * biome.materials.length)];
    const pickedMat2 = biome.materials[Math.floor(Math.random() * biome.materials.length)];
    const matCount = 2 + exp.monsterIds.length;

    let nextInv = addInventoryItemCount(
      hunter.inventory,
      {
        id: JEWEL_CRYSTAL_ID,
        name: JEWEL_CRYSTAL_NAME,
        type: 'MATERIAL',
        description: '装飾珠の精錬に使う輝く結晶。',
        sellPrice: 200,
      },
      gainCrystals
    );
    nextInv = addInventoryItemCount(
      nextInv,
      {
        id: `exp_mat_${pickedMat}`,
        name: pickedMat,
        type: 'MATERIAL',
        description: `${biome.name}で採掘した希少素材。`,
        sellPrice: 180,
      },
      matCount
    );
    if (pickedMat2 !== pickedMat) {
      nextInv = addInventoryItemCount(
        nextInv,
        {
          id: `exp_mat_${pickedMat2}`,
          name: pickedMat2,
          type: 'MATERIAL',
          description: `${biome.name}で採掘した希少素材。`,
          sellPrice: 180,
        },
        1 + Math.floor(Math.random() * 2)
      );
    }

    const nextJewels = { ...(hunter.ownedJewels || {}) };
    let jewelLabel = '';
    if (Math.random() < biome.jewelDropChance + exp.monsterIds.length * 0.08) {
      const dropPool = JEWELS_DATABASE.slice(0, Math.min(JEWELS_DATABASE.length, 4 + EXPEDITION_BIOMES.indexOf(biome) * 3));
      const j = dropPool[Math.floor(Math.random() * dropPool.length)];
      if (j) {
        nextJewels[j.id] = (nextJewels[j.id] || 0) + 1;
        jewelLabel = ` / 装飾珠「${getJewelById(j.id)?.name}」`;
      }
    }

    onUpdateHunter({
      gold: hunter.gold + gainGold,
      gems: hunter.gems + gainGems,
      inventory: nextInv,
      ownedJewels: nextJewels,
      expeditions: expeditions.filter(e => e.id !== exp.id),
      weeklyPass: addWeeklyPassProgress(hunter.weeklyPass, 'expeditionClaims', 1),
    });
    sound.playFanfare();
    setLastRewardText(
      `【${biome.name}】+${gainGold.toLocaleString()}G / +${gainGems.toLocaleString()}竜晶石 / ${JEWEL_CRYSTAL_NAME}×${gainCrystals} / ${pickedMat}×${matCount}${jewelLabel}`
    );
  };

  return (
    <div className="w-full max-w-6xl mx-auto px-3 sm:px-5 py-6 space-y-5">
      <div className="royal-surface rounded-2xl p-5 sm:p-6 space-y-2">
        <div className="text-[11px] font-bold tracking-[0.18em] text-emerald-300">MONSTER EXPEDITIONS</div>
        <h1 className="text-2xl font-black font-serif royal-text-gold">素材採掘・派遣探検隊</h1>
        <p className="text-xs text-stone-300">
          オトモ魔物を最大3体同行させて秘境へ派遣（同時3隊まで）。同行1体ごとに <strong className="text-emerald-300">時間-15%・報酬+25%・装飾珠ドロップ率UP</strong>！
        </p>
      </div>

      {lastRewardText && (
        <div className="px-4 py-3 rounded-xl bg-emerald-950/70 border border-emerald-400/60 text-xs font-bold text-emerald-100">
          帰還報酬を獲得！ {lastRewardText}
        </div>
      )}

      {/* Active Expeditions */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-black text-amber-300 font-serif">
            派遣中の探検隊 ({expeditions.length} / {maxConcurrent})
          </h2>
        </div>
        {expeditions.length === 0 ? (
          <div className="py-6 text-center text-xs text-slate-500">
            現在派遣中の隊はありません。下から秘境を選んで出発させてください。
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            {expeditions.map(exp => {
              const biome = EXPEDITION_BIOMES.find(b => b.id === exp.biomeId);
              const remMs = exp.endsAt - now;
              const done = remMs <= 0;
              const totalMs = Math.max(1000, exp.endsAt - exp.startedAt);
              const pct = done ? 100 : Math.min(99, Math.round(((now - exp.startedAt) / totalMs) * 100));
              return (
                <div key={exp.id} className={`p-3.5 rounded-xl border bg-gradient-to-br space-y-2.5 ${biome?.accentClass || 'border-slate-700'}`}>
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="material-symbols-outlined text-lg text-amber-300">{biome?.iconSymbol || 'explore'}</span>
                      <div className="text-xs font-black text-slate-100 truncate">{biome?.name}</div>
                    </div>
                    <span className="text-[11px] font-mono font-bold text-cyan-200">
                      {done ? '帰還完了' : formatRemaining(remMs)}
                    </span>
                  </div>
                  <div className="h-2 rounded-full bg-black/50 overflow-hidden">
                    <div className="h-full bg-gradient-to-r from-emerald-400 to-amber-300 transition-all" style={{ width: `${pct}%` }} />
                  </div>
                  <div className="text-[10px] text-slate-300">
                    同行オトモ: {exp.monsterIds.length}体（報酬+{exp.monsterIds.length * 25}%）
                  </div>
                  {done ? (
                    <button
                      type="button"
                      onClick={() => handleClaim(exp)}
                      className="w-full py-2 rounded-lg bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-black"
                    >
                      報酬を受け取る
                    </button>
                  ) : (
                    <button
                      type="button"
                      disabled={hunter.gems < 60}
                      onClick={() => handleInstantFinish(exp)}
                      className="w-full py-1.5 rounded-lg bg-slate-900/90 hover:bg-slate-800 disabled:opacity-40 border border-cyan-500/40 text-[10px] font-bold text-cyan-200 flex items-center justify-center gap-1"
                    >
                      <DragonGemIcon className="w-3 h-3" />
                      <span>60竜晶石で即時帰還</span>
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Monster Picker */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 space-y-2.5">
        <div className="text-xs font-black text-slate-200">
          同行させるオトモ魔物を選択（任意・最大3体 / 選択中: {selectedMonsterIds.length}体）
        </div>
        {availableMonsters.length === 0 ? (
          <div className="text-[11px] text-slate-500">待機中のオトモはいません（ソロ探検隊として派遣できます）。</div>
        ) : (
          <div className="flex flex-wrap gap-2 max-h-28 overflow-y-auto">
            {availableMonsters.slice(0, 30).map(m => {
              const sel = selectedMonsterIds.includes(m.id);
              return (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => toggleMonster(m.id)}
                  className={`px-2.5 py-1.5 rounded-lg border text-[11px] font-bold transition-all ${
                    sel
                      ? 'bg-emerald-500 text-slate-950 border-emerald-300'
                      : 'bg-slate-950 text-slate-300 border-slate-700 hover:border-slate-500'
                  }`}
                >
                  {m.name} (Lv.{m.level})
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Biome Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {EXPEDITION_BIOMES.map(biome => {
          const speedBonus = Math.min(0.45, selectedMonsterIds.length * 0.15);
          const estSec = Math.max(20, Math.round(biome.durationSec * (1 - speedBonus)));
          return (
            <div key={biome.id} className={`p-4 rounded-2xl border bg-gradient-to-br space-y-3 ${biome.accentClass}`}>
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <span className="w-10 h-10 rounded-xl bg-black/50 border border-white/10 flex items-center justify-center shrink-0">
                    <span className="material-symbols-outlined text-2xl text-amber-300">{biome.iconSymbol}</span>
                  </span>
                  <div>
                    <h3 className="text-sm font-black text-slate-100">{biome.name}</h3>
                    <p className="text-[11px] text-slate-300">{biome.subtitle}</p>
                  </div>
                </div>
                <span className="px-2 py-1 rounded bg-black/60 border border-white/10 text-[10px] font-mono text-amber-200 shrink-0">
                  {formatRemaining(estSec * 1000)}
                </span>
              </div>

              <div className="grid grid-cols-2 gap-2 text-[11px] font-mono bg-black/35 rounded-xl p-2.5">
                <div className="flex items-center gap-1 text-amber-200">
                  <GoldCoinIcon className="w-3.5 h-3.5" />
                  <span>{biome.minGold.toLocaleString()}〜{biome.maxGold.toLocaleString()} G</span>
                </div>
                <div className="flex items-center gap-1 text-cyan-200">
                  <DragonGemIcon className="w-3.5 h-3.5" />
                  <span>{biome.minGems}〜{biome.maxGems}</span>
                </div>
                <div className="col-span-2 text-slate-300">
                  主な採掘: {biome.materials.join(' / ')} / 珠ドロップ約{Math.round((biome.jewelDropChance + selectedMonsterIds.length * 0.08) * 100)}%
                </div>
              </div>

              <button
                type="button"
                disabled={expeditions.length >= maxConcurrent}
                onClick={() => handleDispatch(biome.id)}
                className="w-full py-2.5 rounded-xl bg-gradient-to-r from-amber-400 to-amber-500 hover:from-amber-300 hover:to-amber-400 disabled:opacity-40 text-slate-950 font-black text-xs"
              >
                {expeditions.length >= maxConcurrent ? '派遣枠が満員です' : `この秘境へ派遣する (${formatRemaining(estSec * 1000)})`}
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );
};
