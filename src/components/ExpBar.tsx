import React from 'react';
import { Award, Sparkles } from 'lucide-react';

interface ExpBarProps {
  level: number;
  exp: number;
  maxExp: number;
  size?: 'sm' | 'md' | 'lg';
  showDetails?: boolean;
}

export const ExpBar: React.FC<ExpBarProps> = ({
  level,
  exp,
  maxExp,
  size = 'md',
  showDetails = true,
}) => {
  const safeMaxExp = Math.max(1, maxExp);
  const expPct = Math.min(100, Math.max(0, (exp / safeMaxExp) * 100));
  const remainingExp = Math.max(0, safeMaxExp - exp);

  if (size === 'sm') {
    return (
      <div className="flex items-center gap-2 text-[11px] font-mono">
        <span className="font-bold text-amber-400 bg-amber-500/10 px-1.5 py-0.5 rounded border border-amber-500/30 shrink-0">
          Lv.{level}
        </span>
        <div className="w-24 sm:w-32 bg-slate-800 h-2 rounded-full overflow-hidden border border-slate-700/80 shrink-0">
          <div
            className="h-full bg-gradient-to-r from-cyan-500 to-emerald-400 transition-all duration-300"
            style={{ width: `${expPct}%` }}
          />
        </div>
        <span className="text-slate-400 text-[10px] hidden sm:inline">
          あと{remainingExp}EXP
        </span>
      </div>
    );
  }

  return (
    <div className="w-full bg-slate-900/90 rounded-xl p-3 border border-slate-800/80 space-y-1.5">
      <div className="flex items-center justify-between text-xs font-mono">
        <div className="flex items-center gap-2">
          <span className="flex items-center gap-1 font-bold text-amber-300 bg-amber-500/15 border border-amber-500/30 px-2 py-0.5 rounded">
            <Award className="w-3.5 h-3.5 text-amber-400" />
            <span>HUNTER Lv.{level}</span>
          </span>
          <span className="text-slate-400 text-[11px]">
            EXP: <span className="text-cyan-300 font-bold tabular-nums">{exp.toLocaleString()}</span> / {safeMaxExp.toLocaleString()}
          </span>
        </div>
        <div className="text-[11px] font-semibold text-emerald-400 flex items-center gap-1">
          <Sparkles className="w-3 h-3 animate-pulse" />
          <span>あと <strong className="text-white font-bold tabular-nums">{remainingExp.toLocaleString()}</strong> EXP でLv UP!</span>
        </div>
      </div>

      {/* Progress Track */}
      <div className="relative w-full bg-slate-950 h-3 rounded-full overflow-hidden border border-slate-700/80 p-0.5">
        <div
          className="h-full rounded-full bg-gradient-to-r from-cyan-500 via-teal-400 to-emerald-400 transition-all duration-500 shadow-sm"
          style={{ width: `${expPct}%` }}
        />
      </div>

      {showDetails && (
        <div className="flex items-center justify-between text-[10px] text-slate-500 pt-0.5 font-mono">
          <span>進捗: {expPct.toFixed(1)}%</span>
          <span>敵討伐やクエスト達成で経験値獲得</span>
        </div>
      )}
    </div>
  );
};
