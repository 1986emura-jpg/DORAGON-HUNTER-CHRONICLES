import React from 'react';
import { Radio } from 'lucide-react';
import { WorldNewsItem } from '../types/game';

interface WorldNewsTickerProps {
  items: WorldNewsItem[];
}

export const WorldNewsTicker: React.FC<WorldNewsTickerProps> = ({ items }) => {
  if (!items || items.length === 0) return null;
  const combinedText = items.slice(0, 8).map(it => it.text).join('　◆　');

  return (
    <div className="w-full bg-gradient-to-r from-[#141008] via-[#1c150a] to-[#141008] border-b border-[#c9a44c]/30 overflow-hidden">
      <div className="max-w-7xl mx-auto px-3 h-7 flex items-center gap-2.5 text-[11px]">
        <span className="shrink-0 flex items-center gap-1 px-1.5 py-0.5 rounded bg-amber-500/20 border border-amber-400/50 text-amber-300 font-black text-[9px] tracking-widest">
          <Radio className="w-3 h-3 animate-pulse" />
          速報
        </span>
        <div className="flex-1 overflow-hidden whitespace-nowrap">
          <div className="inline-block animate-[marquee_28s_linear_infinite] text-stone-200 font-bold tracking-wide">
            {combinedText}
          </div>
        </div>
      </div>
    </div>
  );
};
