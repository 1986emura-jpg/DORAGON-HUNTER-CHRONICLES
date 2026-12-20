import React, { useState } from 'react';
import { Flame, Skull, Sparkles, Zap } from 'lucide-react';
import { Monster } from '../types/game';
import omegaPopDragonArt from '../assets/images/omega_pop_dragon_1797753717590.jpg';

interface MegaBossVisualProps {
  boss: Monster;
}

/**
 * Exclusive vibrant pop-RPG boss artwork & battle header rendered for 終焉覇竜・オメガクロニクル.
 */
export const MegaBossVisual: React.FC<MegaBossVisualProps> = ({ boss }) => {
  const [imgFailed, setImgFailed] = useState(false);
  const hpPct = Math.max(0, Math.min(100, (boss.hp / boss.maxHp) * 100));
  const isPhase2 = hpPct <= 50;

  return (
    <div
      className={`relative overflow-hidden rounded-t-xl border-b-2 ${
        isPhase2 ? 'border-fuchsia-400 bg-[#140a24]' : 'border-cyan-300 bg-[#0c1428]'
      }`}
    >
      {/* Full-bleed vibrant pop dragon boss illustration */}
      <div className="relative w-full h-[260px] sm:h-[340px] bg-gradient-to-b from-sky-600/30 to-indigo-950 overflow-hidden">
        {!imgFailed ? (
          <img
            src={omegaPopDragonArt}
            alt={boss.name}
            referrerPolicy="no-referrer"
            onError={() => setImgFailed(true)}
            className={`w-full h-full object-cover object-center transition-all duration-700 ${
              isPhase2
                ? 'scale-[1.04] saturate-135 contrast-110 brightness-105'
                : 'scale-100 saturate-110 brightness-105'
            }`}
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center bg-gradient-to-b from-sky-900 via-indigo-950 to-fuchsia-950">
            <Skull className="w-20 h-20 text-cyan-300" />
          </div>
        )}

        {/* Phase 2 Awakening electric magenta-gold energy overlay */}
        {isPhase2 && (
          <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_50%_40%,rgba(232,121,249,0.12),rgba(244,63,94,0.34)_100%)] animate-pulse" />
        )}

        {/* Soft contrast scrims for crisp readable pop UI */}
        <div className="pointer-events-none absolute inset-x-0 top-0 h-20 bg-gradient-to-b from-slate-950/75 via-slate-950/25 to-transparent" />
        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-32 bg-gradient-to-t from-slate-950/92 via-indigo-950/55 to-transparent" />

        {/* Top Badge Bar */}
        <div className="absolute top-3 inset-x-3 sm:inset-x-5 z-10 flex flex-wrap items-center justify-between gap-2">
          <div
            className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full border text-[11px] font-black tracking-[0.12em] backdrop-blur-sm shadow-lg ${
              isPhase2
                ? 'bg-gradient-to-r from-rose-600/90 to-fuchsia-600/90 border-fuchsia-200 text-white'
                : 'bg-gradient-to-r from-sky-600/85 to-indigo-700/85 border-cyan-200 text-white'
            }`}
          >
            {isPhase2 ? (
              <Flame className="w-3.5 h-3.5 text-amber-200" />
            ) : (
              <Sparkles className="w-3.5 h-3.5 text-amber-200" />
            )}
            <span>{isPhase2 ? 'PHASE II · フルパワー覚醒！' : 'PHASE I · 覇竜降臨'}</span>
          </div>

          <div className="rarity-inf-badge inline-flex items-center gap-1.5 font-mono text-[11px] font-black px-3 py-1 rounded-full">
            <Zap className="w-3.5 h-3.5 text-cyan-200" />
            <span>Lv.{boss.level} · INF</span>
          </div>
        </div>

        {/* Bottom Boss Title anchored over scrim */}
        <div className="absolute bottom-3 inset-x-4 z-10 text-center space-y-0.5">
          <div className="text-[11px] font-bold tracking-[0.2em] text-amber-200 drop-shadow-[0_1px_4px_rgba(0,0,0,0.9)]">
            {boss.title}
          </div>
          <h2 className="text-2xl sm:text-3xl font-black font-serif tracking-wide text-white drop-shadow-[0_3px_10px_rgba(14,165,233,0.75)]">
            {boss.name}
          </h2>
        </div>
      </div>

      {/* Boss HP Gauge & Stats Strip */}
      <div className="px-4 sm:px-7 py-4 rarity-inf-card border-0 rounded-none space-y-2">
        <div className="flex items-end justify-between text-xs font-mono">
          <span className={`font-black tracking-widest ${isPhase2 ? 'text-fuchsia-300' : 'text-cyan-300'}`}>
            {isPhase2 ? '覇竜HP (フルパワー！)' : '覇竜HP'}
          </span>
          <span className="text-sm sm:text-base font-black text-white tabular-nums">
            {boss.hp.toLocaleString()} <span className="text-xs text-cyan-200/70">/ {boss.maxHp.toLocaleString()}</span>
          </span>
        </div>

        <div className="relative w-full h-5 rounded-full bg-slate-950/90 border-2 border-cyan-300/80 overflow-hidden shadow-[0_0_18px_rgba(56,189,248,0.4)]">
          <div
            className={`h-full transition-all duration-300 ${
              isPhase2
                ? 'bg-gradient-to-r from-rose-500 via-fuchsia-400 to-amber-300'
                : 'bg-gradient-to-r from-sky-500 via-cyan-400 to-amber-300'
            }`}
            style={{ width: `${hpPct}%` }}
          />
          <div className="absolute top-0 bottom-0 left-1/2 w-0.5 bg-white/80 pointer-events-none" />
          <div className="absolute inset-0 flex items-center justify-center text-[10px] font-mono font-black text-slate-950 drop-shadow-[0_1px_1px_rgba(255,255,255,0.7)]">
            {hpPct.toFixed(1)}%
          </div>
        </div>

        <div className="flex justify-center gap-6 pt-0.5 text-[11px] font-mono">
          <span className="text-cyan-100/85">ATK <strong className="text-rose-300 text-xs">{boss.atk.toLocaleString()}</strong></span>
          <span className="text-cyan-100/85">DEF <strong className="text-sky-300 text-xs">{boss.def.toLocaleString()}</strong></span>
          <span className="text-cyan-100/85">SPD <strong className="text-amber-300 text-xs">{boss.spd.toLocaleString()}</strong></span>
        </div>
      </div>
    </div>
  );
};
