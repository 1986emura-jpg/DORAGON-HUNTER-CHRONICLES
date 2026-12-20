import React from 'react';

interface CurrencyHudProps {
  gold: number;
  gems: number;
  onClickGems?: () => void;
  onClickGold?: () => void;
  compact?: boolean;
}

/** Familiar glossy game-style SVG Coin & Dragon Crystal Gem icons */
export const GoldCoinIcon: React.FC<{ className?: string }> = ({ className = 'w-5 h-5' }) => (
  <svg viewBox="0 0 32 32" className={className} aria-hidden="true">
    <defs>
      <radialGradient id="goldFace" cx="35%" cy="30%" r="70%">
        <stop offset="0%" stopColor="#fef9c3" />
        <stop offset="45%" stopColor="#fbbf24" />
        <stop offset="100%" stopColor="#b45309" />
      </radialGradient>
    </defs>
    <circle cx="16" cy="16" r="14" fill="url(#goldFace)" stroke="#78350f" strokeWidth="2" />
    <circle cx="16" cy="16" r="10.2" fill="none" stroke="#fef08a" strokeWidth="1.2" opacity="0.85" />
    <text x="16" y="21" textAnchor="middle" fontSize="13" fontWeight="900" fill="#78350f" fontFamily="Cinzel, serif">G</text>
  </svg>
);

export const DragonGemIcon: React.FC<{ className?: string }> = ({ className = 'w-5 h-5' }) => (
  <svg viewBox="0 0 32 32" className={className} aria-hidden="true">
    <defs>
      <linearGradient id="gemFacet" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stopColor="#cffafe" />
        <stop offset="40%" stopColor="#22d3ee" />
        <stop offset="75%" stopColor="#3b82f6" />
        <stop offset="100%" stopColor="#6366f1" />
      </linearGradient>
    </defs>
    <polygon points="16,2 28,11 23,30 9,30 4,11" fill="url(#gemFacet)" stroke="#1e3a8a" strokeWidth="1.8" />
    <polygon points="16,2 22,12 16,28 10,12" fill="#e0f2fe" opacity="0.48" />
    <polygon points="16,2 28,11 22,12" fill="#ffffff" opacity="0.65" />
  </svg>
);

export const CurrencyHud: React.FC<CurrencyHudProps> = ({
  gold,
  gems,
  onClickGems,
  onClickGold,
  compact = false,
}) => {
  return (
    <div className="flex items-center gap-2 shrink-0">
      {/* Gems (竜晶石) Counter */}
      <button
        type="button"
        onClick={onClickGems}
        className={`relative flex items-center bg-gradient-to-b from-slate-800 to-slate-950 border border-cyan-500/50 rounded-full shadow-inner shadow-cyan-900/40 hover:border-cyan-300 transition-colors ${
          compact ? 'pl-1 pr-2 py-0.5 gap-1' : 'pl-1 pr-2.5 py-0.5 gap-1.5'
        }`}
        title="竜晶石（秘宝召喚）"
      >
        <DragonGemIcon className={compact ? 'w-4 h-4 -ml-0.5 drop-shadow' : 'w-5 h-5 -ml-1 drop-shadow-[0_0_6px_rgba(34,211,238,0.65)]'} />
        <span className={`font-mono font-black text-cyan-200 tabular-nums tracking-tight ${compact ? 'text-[10px]' : 'text-xs'}`}>
          {gems.toLocaleString()}
        </span>
        <span className="w-4 h-4 rounded-full bg-cyan-500/25 border border-cyan-400/60 text-cyan-200 flex items-center justify-center text-[10px] font-black leading-none">
          +
        </span>
      </button>

      {/* Gold Counter */}
      <button
        type="button"
        onClick={onClickGold}
        className={`relative flex items-center bg-gradient-to-b from-slate-800 to-slate-950 border border-amber-500/50 rounded-full shadow-inner shadow-amber-900/40 hover:border-amber-300 transition-colors ${
          compact ? 'pl-1 pr-2 py-0.5 gap-1' : 'pl-1 pr-2.5 py-0.5 gap-1.5'
        }`}
        title="ゴールド（道具屋・武具工房）"
      >
        <GoldCoinIcon className={compact ? 'w-4 h-4 -ml-0.5 drop-shadow' : 'w-5 h-5 -ml-1 drop-shadow-[0_0_6px_rgba(251,191,36,0.55)]'} />
        <span className={`font-mono font-black text-amber-200 tabular-nums tracking-tight ${compact ? 'text-[10px]' : 'text-xs'}`}>
          {gold.toLocaleString()}
        </span>
        <span className="text-[9px] font-bold text-amber-400/90">G</span>
      </button>
    </div>
  );
};
