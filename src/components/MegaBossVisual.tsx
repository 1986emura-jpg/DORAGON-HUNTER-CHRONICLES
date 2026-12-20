import React, { useState } from 'react';
import { Flame, Skull, AlertTriangle } from 'lucide-react';
import { Monster } from '../types/game';
import omegaDragonArt from '../assets/images/omega_chronicle_dragon_1797742807095.jpg';

interface MegaBossVisualProps {
  boss: Monster;
}

/**
 * Exclusive high-craft boss artwork & battle header rendered for 終焉覇竜・オメガクロニクル.
 */
export const MegaBossVisual: React.FC<MegaBossVisualProps> = ({ boss }) => {
  const [imgFailed, setImgFailed] = useState(false);
  const hpPct = Math.max(0, Math.min(100, (boss.hp / boss.maxHp) * 100));
  const isPhase2 = hpPct <= 50;

  return (
    <div
      className={`relative overflow-hidden rounded-t-xl border-b-2 ${
        isPhase2 ? 'border-rose-500 bg-[#120406]' : 'border-[#d4af57] bg-[#0a080a]'
      }`}
    >
      {/* Full-bleed high-craft dragon boss illustration */}
      <div className="relative w-full h-[260px] sm:h-[340px] bg-gradient-to-b from-[#170f14] to-[#080608] overflow-hidden">
        {!imgFailed ? (
          <img
            src={omegaDragonArt}
            alt={boss.name}
            referrerPolicy="no-referrer"
            onError={() => setImgFailed(true)}
            className={`w-full h-full object-cover object-center transition-all duration-700 ${
              isPhase2
                ? 'scale-[1.03] saturate-125 contrast-110 brightness-95'
                : 'scale-100 brightness-95'
            }`}
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center bg-gradient-to-b from-stone-900 via-[#1a0b0e] to-black">
            <Skull className="w-20 h-20 text-rose-500/70" />
          </div>
        )}

        {/* Phase 2 Awakening crimson rim heat overlay */}
        {isPhase2 && (
          <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_50%_40%,rgba(225,29,72,0.18),rgba(136,19,55,0.45)_100%)] animate-pulse" />
        )}

        {/* Top and bottom dark contrast scrims for crisp readable UI */}
        <div className="pointer-events-none absolute inset-x-0 top-0 h-20 bg-gradient-to-b from-black/80 via-black/35 to-transparent" />
        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-36 bg-gradient-to-t from-black/95 via-black/65 to-transparent" />

        {/* Top Warning Bar */}
        <div className="absolute top-3 inset-x-3 sm:inset-x-5 z-10 flex flex-wrap items-center justify-between gap-2">
          <div
            className={`inline-flex items-center gap-1.5 px-3 py-1 rounded border text-[11px] font-black tracking-[0.16em] backdrop-blur-sm ${
              isPhase2
                ? 'bg-rose-950/90 border-rose-400 text-rose-100 shadow-lg shadow-rose-900/60'
                : 'bg-black/75 border-[#d4af57]/80 text-[#f5df9e]'
            }`}
          >
            {isPhase2 ? (
              <Flame className="w-3.5 h-3.5 text-rose-400" />
            ) : (
              <AlertTriangle className="w-3.5 h-3.5 text-[#dfbc67]" />
            )}
            <span>{isPhase2 ? 'PHASE II · 終焉覚醒' : 'PHASE I · 蝕日降臨'}</span>
          </div>

          <div className="flex items-center gap-2 font-mono text-[11px] text-rose-200 bg-black/75 backdrop-blur-sm border border-rose-500/45 px-2.5 py-1 rounded">
            <Skull className="w-3.5 h-3.5 text-rose-400" />
            <span className="font-black">Lv.{boss.level} · INF</span>
          </div>
        </div>

        {/* Bottom Boss Title anchored over scrim */}
        <div className="absolute bottom-3 inset-x-4 z-10 text-center space-y-0.5">
          <div className="text-[10px] sm:text-[11px] font-serif tracking-[0.24em] text-[#e5c670] drop-shadow">
            {boss.title}
          </div>
          <h2
            className={`text-2xl sm:text-3xl font-black font-serif tracking-wide drop-shadow-[0_2px_10px_rgba(0,0,0,0.95)] ${
              isPhase2
                ? 'bg-gradient-to-b from-rose-100 via-rose-300 to-amber-300 bg-clip-text text-transparent'
                : 'royal-text-gold'
            }`}
          >
            {boss.name}
          </h2>
        </div>
      </div>

      {/* Boss HP Gauge & Stats Strip */}
      <div className="px-4 sm:px-7 py-4 bg-gradient-to-b from-[#0b0708] to-[#060405] space-y-2">
        <div className="flex items-end justify-between text-xs font-mono">
          <span className={`font-bold tracking-widest ${isPhase2 ? 'text-rose-400' : 'text-[#e5c670]'}`}>
            {isPhase2 ? '終焉HP (覚醒状態)' : '覇竜HP'}
          </span>
          <span className="text-sm sm:text-base font-black text-amber-50 tabular-nums">
            {boss.hp.toLocaleString()} <span className="text-xs text-stone-400">/ {boss.maxHp.toLocaleString()}</span>
          </span>
        </div>

        <div className="relative w-full h-5 rounded-md bg-black border-2 border-[#d4af57]/80 overflow-hidden shadow-[0_0_16px_rgba(0,0,0,0.85)]">
          <div
            className={`h-full transition-all duration-300 ${
              isPhase2
                ? 'bg-gradient-to-r from-rose-900 via-red-600 to-amber-400'
                : 'bg-gradient-to-r from-amber-800 via-rose-700 to-amber-400'
            }`}
            style={{ width: `${hpPct}%` }}
          />
          <div className="absolute top-0 bottom-0 left-1/2 w-0.5 bg-white/75 pointer-events-none" />
          <div className="absolute inset-0 flex items-center justify-center text-[10px] font-mono font-black text-white drop-shadow">
            {hpPct.toFixed(1)}%
          </div>
        </div>

        <div className="flex justify-center gap-6 pt-0.5 text-[11px] font-mono">
          <span className="text-stone-300">ATK <strong className="text-rose-400 text-xs">{boss.atk.toLocaleString()}</strong></span>
          <span className="text-stone-300">DEF <strong className="text-sky-400 text-xs">{boss.def.toLocaleString()}</strong></span>
          <span className="text-stone-300">SPD <strong className="text-amber-300 text-xs">{boss.spd.toLocaleString()}</strong></span>
        </div>
      </div>
    </div>
  );
};
