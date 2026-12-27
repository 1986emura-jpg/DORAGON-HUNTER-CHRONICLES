import React, { useEffect, useRef, useState } from 'react';
import { HunterState } from '../types/game';
import {
  FISHING_CATCH_TABLE,
  FISHING_SPOTS,
  JEWEL_CRYSTAL_ID,
  JEWEL_CRYSTAL_NAME,
  JEWELS_DATABASE,
  addInventoryItemCount,
  addWeeklyPassProgress,
} from '../data/newFeaturesData';
import { GoldCoinIcon, DragonGemIcon } from './CurrencyHud';
import { sound } from '../utils/audio';

interface FishingViewProps {
  hunter: HunterState;
  onUpdateHunter: (updated: Partial<HunterState>) => void;
}

type FishPhase = 'IDLE' | 'WAITING' | 'REELING' | 'RESULT';

export const FishingView: React.FC<FishingViewProps> = ({ hunter, onUpdateHunter }) => {
  const [spotId, setSpotId] = useState(FISHING_SPOTS[0].id);
  const [phase, setPhase] = useState<FishPhase>('IDLE');
  const [cursor, setCursor] = useState(50);
  const [sweetStart, setSweetStart] = useState(40);
  const [lastResult, setLastResult] = useState<{
    grade: 'PERFECT' | 'GREAT' | 'GOOD' | 'MISS';
    fishName?: string;
    rarity?: string;
    cm?: number;
    gold?: number;
    gems?: number;
    crystals?: number;
    jewelName?: string;
  } | null>(null);

  const dirRef = useRef<number>(1);
  const cursorRef = useRef<number>(50);
  const rafRef = useRef<number | null>(null);
  const biteTimerRef = useRef<number | null>(null);

  const spot = FISHING_SPOTS.find(s => s.id === spotId) || FISHING_SPOTS[0];

  useEffect(() => {
    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
      if (biteTimerRef.current) clearTimeout(biteTimerRef.current);
    };
  }, []);

  useEffect(() => {
    if (phase !== 'REELING') return;
    let lastTs = performance.now();
    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - lastTs) / 1000);
      lastTs = now;
      const speed = 78 * spot.barSpeed;
      let next = cursorRef.current + dirRef.current * speed * dt;
      if (next >= 98) {
        next = 98;
        dirRef.current = -1;
      } else if (next <= 2) {
        next = 2;
        dirRef.current = 1;
      }
      cursorRef.current = next;
      setCursor(next);
      rafRef.current = requestAnimationFrame(tick);
    };
    rafRef.current = requestAnimationFrame(tick);
    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    };
  }, [phase, spot.barSpeed]);

  const handleCast = () => {
    if (hunter.gold < spot.costGold) return;
    sound.playClick();
    onUpdateHunter({ gold: hunter.gold - spot.costGold });
    setLastResult(null);
    setPhase('WAITING');
    const delay = 1100 + Math.random() * 1600;
    biteTimerRef.current = window.setTimeout(() => {
      const start = 14 + Math.random() * (86 - spot.sweetWidth - 14);
      setSweetStart(start);
      cursorRef.current = 5;
      dirRef.current = 1;
      setCursor(5);
      sound.playTension();
      setPhase('REELING');
    }, delay);
  };

  const handleReel = () => {
    if (phase !== 'REELING') return;
    if (rafRef.current) cancelAnimationFrame(rafRef.current);
    const pos = cursorRef.current;
    const center = sweetStart + spot.sweetWidth / 2;
    const half = spot.sweetWidth / 2;
    const dist = Math.abs(pos - center);

    let grade: 'PERFECT' | 'GREAT' | 'GOOD' | 'MISS' = 'MISS';
    if (dist <= half * 0.35) grade = 'PERFECT';
    else if (dist <= half) grade = 'GREAT';
    else if (dist <= half + 10) grade = 'GOOD';

    if (grade === 'MISS') {
      sound.playClick();
      setLastResult({ grade: 'MISS' });
      setPhase('RESULT');
      return;
    }

    const mult = grade === 'PERFECT' ? 1.85 : grade === 'GREAT' ? 1.25 : 0.85;
    const eligible = FISHING_CATCH_TABLE.filter(f => f.minTier <= spot.rarityBoost);
    const weighted = eligible.map(f => ({
      f,
      w: f.weight * (grade === 'PERFECT' ? f.minTier * 1.45 : 1),
    }));
    const totalW = weighted.reduce((s, x) => s + x.w, 0);
    let r = Math.random() * totalW;
    let picked = eligible[0];
    for (const x of weighted) {
      r -= x.w;
      if (r <= 0) {
        picked = x.f;
        break;
      }
    }

    const cm = Math.round((picked.minCm + Math.random() * (picked.maxCm - picked.minCm)) * (grade === 'PERFECT' ? 1.15 : 1));
    const gainGold = Math.round(picked.baseGold * mult);
    const gainGems = Math.round(picked.baseGems * mult);
    const gainCrystals = Math.max(0, Math.round(picked.crystals * (grade === 'PERFECT' ? 1.5 : 1)));

    let nextInv = addInventoryItemCount(
      hunter.inventory,
      {
        id: `fish_${picked.name}`,
        name: picked.name,
        type: 'MATERIAL',
        description: `竜都フィッシングで釣り上げた魚介素材（${cm}cm）。料理・売却に利用可能。`,
        sellPrice: Math.round(picked.baseGold * 0.45),
      },
      1
    );
    if (gainCrystals > 0) {
      nextInv = addInventoryItemCount(
        nextInv,
        {
          id: JEWEL_CRYSTAL_ID,
          name: JEWEL_CRYSTAL_NAME,
          type: 'MATERIAL',
          description: '装飾珠の精錬に使う輝く結晶。',
          sellPrice: 200,
        },
        gainCrystals
      );
    }

    const nextJewels = { ...(hunter.ownedJewels || {}) };
    let jewelName: string | undefined;
    if (grade === 'PERFECT' && Math.random() < 0.22 + spot.rarityBoost * 0.06) {
      const j = JEWELS_DATABASE[Math.floor(Math.random() * Math.min(JEWELS_DATABASE.length, 3 + spot.rarityBoost * 2))];
      if (j) {
        nextJewels[j.id] = (nextJewels[j.id] || 0) + 1;
        jewelName = j.name;
      }
    }

    onUpdateHunter({
      gold: hunter.gold + gainGold,
      gems: hunter.gems + gainGems,
      inventory: nextInv,
      ownedJewels: nextJewels,
      fishingCount: (hunter.fishingCount || 0) + 1,
      fishingBestCm: Math.max(hunter.fishingBestCm || 0, cm),
      weeklyPass: addWeeklyPassProgress(hunter.weeklyPass, 'fishingCount', 1),
    });

    sound.playFanfare();
    setLastResult({
      grade,
      fishName: picked.name,
      rarity: picked.rarity,
      cm,
      gold: gainGold,
      gems: gainGems,
      crystals: gainCrystals,
      jewelName,
    });
    setPhase('RESULT');
  };

  return (
    <div className="w-full max-w-4xl mx-auto px-3 sm:px-5 py-6 space-y-5">
      <div className="royal-surface rounded-2xl p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="text-[11px] font-bold tracking-[0.18em] text-cyan-300">DRAGON CAPITAL FISHING</div>
          <h1 className="text-2xl font-black font-serif royal-text-gold">竜都フィッシング</h1>
          <p className="text-xs text-stone-300 mt-1">
            ウキが動いたら黄金ゾーンでタイミング良く引き上げよう！ 高級寿司食材・珠結晶・装飾珠が釣れる！
          </p>
        </div>
        <div className="bg-black/60 border border-cyan-500/40 rounded-xl px-4 py-2 text-right font-mono shrink-0">
          <div className="text-[10px] text-cyan-300">釣果記録</div>
          <div className="text-sm font-black text-slate-100">{hunter.fishingCount || 0}匹 / 最大 {hunter.fishingBestCm || 0}cm</div>
        </div>
      </div>

      {/* Spot selector */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
        {FISHING_SPOTS.map(s => (
          <button
            key={s.id}
            type="button"
            disabled={phase === 'WAITING' || phase === 'REELING'}
            onClick={() => { sound.playClick(); setSpotId(s.id); }}
            className={`p-3 rounded-xl border text-left transition-all disabled:opacity-50 ${
              spotId === s.id
                ? `bg-slate-900 ${s.accent} ring-1 ring-amber-300/70`
                : 'bg-slate-950 border-slate-800 text-slate-300 hover:border-slate-600'
            }`}
          >
            <div className="text-xs font-black">{s.name}</div>
            <div className="text-[10px] text-slate-400 mt-0.5">{s.desc}</div>
            <div className="text-[11px] font-mono text-amber-300 mt-1.5 flex items-center gap-1">
              <GoldCoinIcon className="w-3 h-3" />
              <span>{s.costGold.toLocaleString()} G / 回</span>
            </div>
          </button>
        ))}
      </div>

      {/* Interactive Fishing Stage */}
      <div className="rounded-2xl border border-cyan-500/40 bg-gradient-to-b from-[#071929] via-[#061320] to-[#040c14] p-6 sm:p-8 text-center space-y-6 shadow-2xl">
        <div className="flex flex-col items-center gap-2">
          <span className={`material-symbols-outlined text-5xl ${
            phase === 'REELING' ? 'text-amber-300 animate-bounce' : phase === 'WAITING' ? 'text-cyan-300 animate-pulse' : 'text-sky-400'
          }`}>
            phishing
          </span>
          <div className="text-sm sm:text-base font-black text-slate-100">
            {phase === 'IDLE' && `「${spot.name}」で糸を垂らす準備完了`}
            {phase === 'WAITING' && 'アタリを待っています……（しばらくお待ちください）'}
            {phase === 'REELING' && 'ヒット！！ 光るゾーンで「引き上げる！」を押せ！'}
            {phase === 'RESULT' && (lastResult?.grade === 'MISS' ? '逃げられてしまった……！' : `${lastResult?.grade} キャッチ！！`)}
          </div>
        </div>

        {/* Timing Meter */}
        <div className="max-w-lg mx-auto space-y-2">
          <div className="relative h-8 rounded-full bg-slate-950 border-2 border-cyan-500/50 overflow-hidden shadow-inner">
            <div
              className="absolute top-0 bottom-0 bg-gradient-to-r from-amber-500/40 via-amber-300/80 to-amber-500/40 border-x-2 border-amber-200"
              style={{ left: `${sweetStart}%`, width: `${spot.sweetWidth}%` }}
            />
            {phase === 'REELING' && (
              <div
                className="absolute top-0 bottom-0 w-2 bg-white shadow-[0_0_16px_rgba(255,255,255,0.95)] rounded-full -translate-x-1/2"
                style={{ left: `${cursor}%` }}
              />
            )}
          </div>
          <div className="text-[10px] font-mono text-cyan-200/80">
            黄金ゾーン中央に近いほど「PERFECT（報酬×1.85 & 装飾珠チャンス）」！
          </div>
        </div>

        {/* Primary Action Button */}
        <div>
          {phase === 'REELING' ? (
            <button
              type="button"
              onClick={handleReel}
              className="px-10 py-4 rounded-2xl bg-gradient-to-r from-amber-300 via-yellow-400 to-amber-500 hover:brightness-110 text-slate-950 font-black text-base shadow-[0_0_28px_rgba(251,191,36,0.55)] active:scale-95 transition-transform"
            >
              引き上げる！
            </button>
          ) : phase === 'WAITING' ? (
            <button
              type="button"
              disabled
              className="px-8 py-3.5 rounded-2xl bg-slate-800 border border-slate-700 text-slate-400 font-bold text-sm"
            >
              待機中……
            </button>
          ) : (
            <button
              type="button"
              disabled={hunter.gold < spot.costGold}
              onClick={handleCast}
              className="px-9 py-3.5 rounded-2xl bg-gradient-to-r from-cyan-400 to-sky-500 hover:from-cyan-300 hover:to-sky-400 disabled:opacity-40 text-slate-950 font-black text-sm shadow-lg"
            >
              糸を垂らす（{spot.costGold.toLocaleString()} G）
            </button>
          )}
        </div>

        {/* Result Box */}
        {phase === 'RESULT' && lastResult && lastResult.grade !== 'MISS' && (
          <div className="max-w-md mx-auto p-4 rounded-xl bg-black/55 border border-amber-400/60 space-y-2 text-left">
            <div className="flex items-center justify-between">
              <span className="text-sm font-black text-amber-200">{lastResult.fishName}</span>
              <span className="text-xs font-mono text-cyan-300">{lastResult.rarity} · {lastResult.cm}cm</span>
            </div>
            <div className="flex flex-wrap items-center gap-3 text-xs font-mono">
              <span className="flex items-center gap-1 text-amber-300">
                <GoldCoinIcon className="w-3.5 h-3.5" />+{lastResult.gold?.toLocaleString()} G
              </span>
              <span className="flex items-center gap-1 text-cyan-200">
                <DragonGemIcon className="w-3.5 h-3.5" />+{lastResult.gems?.toLocaleString()}
              </span>
              {(lastResult.crystals || 0) > 0 && (
                <span className="text-fuchsia-200">{JEWEL_CRYSTAL_NAME}×{lastResult.crystals}</span>
              )}
              {lastResult.jewelName && (
                <span className="text-yellow-200 font-black">装飾珠「{lastResult.jewelName}」獲得！</span>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
