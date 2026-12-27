import React from 'react';
import { ElementType, Rarity, Weapon } from '../types/game';
import { SwordVisual } from './SwordVisual';

interface VisualBadgeProps {
  type: 'monster' | 'weapon' | 'armor' | 'skill';
  name: string;
  element?: ElementType;
  rarity?: Rarity;
  weaponType?: Weapon['type'];
  iconSymbol?: string;
  size?: 'sm' | 'md' | 'lg' | 'xl';
  limitBreak?: number; // 凸 status
  level?: number;
  className?: string;
}

export const VisualBadge: React.FC<VisualBadgeProps> = ({
  type,
  name,
  element = 'NONE',
  rarity = 'N',
  weaponType,
  iconSymbol,
  size = 'md',
  limitBreak = 0,
  level,
  className = '',
}) => {
  const getElementStyle = (elem: ElementType) => {
    switch (elem) {
      case 'FIRE':
        return { bg: 'from-red-950 via-orange-950 to-red-900', border: 'border-red-600/70', text: 'text-orange-400', label: '火' };
      case 'WATER':
        return { bg: 'from-blue-950 via-cyan-950 to-blue-900', border: 'border-cyan-600/70', text: 'text-cyan-400', label: '水' };
      case 'THUNDER':
        return { bg: 'from-amber-950 via-yellow-950 to-amber-900', border: 'border-yellow-500/70', text: 'text-yellow-300', label: '雷' };
      case 'ICE':
        return { bg: 'from-cyan-950 via-blue-950 to-indigo-900', border: 'border-cyan-400/70', text: 'text-cyan-200', label: '氷' };
      case 'DRAGON':
        return { bg: 'from-purple-950 via-rose-950 to-slate-900', border: 'border-purple-500/70', text: 'text-purple-300', label: '龍' };
      case 'HOLY':
        return { bg: 'from-amber-950 via-slate-900 to-yellow-950', border: 'border-amber-300/80', text: 'text-amber-300', label: '聖' };
      case 'DARK':
        return { bg: 'from-slate-950 via-purple-950 to-black', border: 'border-purple-900/80', text: 'text-violet-400', label: '闇' };
      default:
        return { bg: 'from-slate-900 via-slate-950 to-slate-900', border: 'border-slate-700', text: 'text-slate-300', label: '無' };
    }
  };

  const elemStyle = getElementStyle(element);

  const getRarityBadge = (r: Rarity) => {
    switch (r) {
      case 'SUSHI':
        return {
          borderRing: 'ring-1 ring-[#d4af37]/90 shadow-[0_0_18px_rgba(225,29,72,0.42)] bg-[#09090b]',
          tag: 'rarity-sushi-badge font-black',
          label: 'SUSHI',
        };
      case 'INF+':
        return {
          borderRing: 'ring-2 ring-cyan-200 shadow-2xl shadow-fuchsia-400/55',
          tag: 'rarity-infplus-badge font-black tracking-wider',
          label: 'INF+',
        };
      case 'INFINITY':
        return {
          borderRing: 'ring-2 ring-cyan-300 shadow-xl shadow-fuchsia-500/40',
          tag: 'bg-gradient-to-r from-cyan-300 via-fuchsia-400 to-amber-300 text-slate-950 font-black tracking-wider',
          label: 'INF',
        };
      case 'EX':
        return {
          borderRing: 'ring-2 ring-orange-300 shadow-xl shadow-amber-500/50',
          tag: 'rarity-ex-badge font-black tracking-wider',
          label: 'EX',
        };
      case 'GXR':
        return {
          borderRing: 'ring-2 ring-fuchsia-300 shadow-xl shadow-purple-500/50',
          tag: 'rarity-gxr-badge font-black tracking-wider',
          label: 'GXR',
        };
      case 'ETR':
        return {
          borderRing: 'ring-2 ring-teal-300 shadow-xl shadow-emerald-500/45',
          tag: 'rarity-etr-badge font-black tracking-wider',
          label: 'ETR',
        };
      case 'ULTIMATE':
        return {
          borderRing: 'ring-2 ring-amber-300 shadow-xl shadow-rose-500/45',
          tag: 'rarity-ultimate-badge font-black tracking-wider',
          label: 'ULT',
        };
      case 'UNIVERSE':
        return {
          borderRing: 'ring-2 ring-indigo-300 shadow-xl shadow-sky-500/40',
          tag: 'rarity-universe-badge font-black tracking-wider',
          label: 'UNI',
        };
      case 'EARTH':
        return {
          borderRing: 'ring-2 ring-emerald-300 shadow-lg shadow-emerald-500/40',
          tag: 'rarity-earth-badge font-black tracking-wider',
          label: 'EARTH',
        };
      case 'GOD+':
        return {
          borderRing: 'ring-2 ring-rose-400 shadow-xl shadow-rose-500/40',
          tag: 'bg-gradient-to-r from-rose-500 via-amber-300 to-cyan-400 text-slate-950 font-black',
          label: 'GOD+',
        };
      case 'GOD':
        return {
          borderRing: 'ring-2 ring-yellow-300 shadow-lg shadow-yellow-400/40',
          tag: 'bg-gradient-to-r from-amber-300 via-yellow-400 to-amber-500 text-slate-950 font-black',
          label: 'GOD',
        };
      case 'SEC':
        return {
          borderRing: 'ring-2 ring-cyan-400 shadow-md shadow-cyan-500/30',
          tag: 'bg-gradient-to-r from-cyan-400 to-indigo-600 text-slate-950 font-black',
          label: 'SEC',
        };
      case 'LR':
        return {
          borderRing: 'ring-2 ring-red-500 shadow-md shadow-red-500/30',
          tag: 'bg-gradient-to-r from-red-600 to-orange-500 text-white font-black',
          label: 'LR',
        };
      case 'UR':
        return {
          borderRing: 'ring-1 ring-purple-400 shadow-md shadow-purple-500/20',
          tag: 'bg-gradient-to-r from-amber-400 via-rose-400 to-purple-400 text-slate-950 font-black',
          label: 'UR',
        };
      case 'SSR':
        return {
          borderRing: 'ring-1 ring-amber-400 shadow-sm shadow-amber-900/30',
          tag: 'bg-amber-400 text-slate-950 font-bold',
          label: 'SSR',
        };
      case 'SR':
        return { borderRing: 'ring-1 ring-purple-500/60', tag: 'bg-purple-600 text-white font-bold', label: 'SR' };
      case 'R':
        return { borderRing: 'ring-1 ring-blue-500/50', tag: 'bg-blue-600 text-white font-semibold', label: 'R' };
      case 'UC':
        return { borderRing: 'ring-1 ring-emerald-600/40', tag: 'bg-emerald-700 text-emerald-100 font-medium', label: 'UC' };
      default:
        return { borderRing: 'ring-1 ring-slate-800', tag: 'bg-slate-700 text-slate-300 font-medium', label: 'N' };
    }
  };

  const rarityInfo = getRarityBadge(rarity);

  const sizeClasses = {
    sm: 'w-10 h-10 text-xs shrink-0',
    md: 'w-16 h-16 text-sm shrink-0',
    lg: 'w-24 h-24 text-base shrink-0',
    xl: 'w-full aspect-square text-lg',
  };

  const resolvedIcon = iconSymbol || (
    type === 'monster' ? 'pets' :
    type === 'armor' ? 'shield' : 'auto_awesome'
  );

  return (
    <div
      className={`relative rounded-xl overflow-hidden bg-gradient-to-br ${elemStyle.bg} border ${elemStyle.border} ${rarityInfo.borderRing} flex flex-col items-center justify-center select-none shadow-md ${sizeClasses[size]} ${className}`}
    >
      <div className="absolute inset-0 pointer-events-none bg-[radial-gradient(ellipse_at_center,_var(--tw-gradient-stops))] from-white/10 to-transparent" />

      {size !== 'sm' && (
        <div className="absolute top-1 left-1 z-10">
          <span className={`text-[9px] font-mono px-1 py-0.5 rounded leading-none ${rarityInfo.tag}`}>
            {rarityInfo.label}
          </span>
        </div>
      )}

      {size !== 'sm' && element !== 'NONE' && (
        <div className="absolute top-1 right-1 z-10">
          <span className={`text-[9px] font-bold px-1 py-0.5 rounded leading-none bg-slate-950/80 border border-slate-700/60 ${elemStyle.text}`}>
            {elemStyle.label}
          </span>
        </div>
      )}

      {type === 'weapon' ? (
        <div className="relative z-[1] flex items-center justify-center">
          <SwordVisual
            weaponType={weaponType || 'SWORD_SHIELD'}
            weaponName={name}
            element={element}
            rarity={rarity}
            size={size}
          />
        </div>
      ) : (
        <div className={`flex flex-col items-center justify-center ${elemStyle.text} transition-transform`}>
          <span
            className="material-symbols-outlined leading-none"
            style={{ fontSize: size === 'sm' ? 20 : size === 'md' ? 28 : size === 'lg' ? 42 : 56 }}
          >
            {resolvedIcon}
          </span>
        </div>
      )}

      {size !== 'sm' && (limitBreak > 0 || level !== undefined) && (
        <div className="absolute bottom-1 right-1 z-10 flex items-center gap-1">
          {limitBreak > 0 && (
            <span className="text-[9px] font-mono px-1 py-0.5 rounded leading-none bg-amber-950/80 border border-amber-500/60 text-amber-300 font-bold">
              {limitBreak}凸
            </span>
          )}
          {level !== undefined && (
            <span className="text-[9px] font-mono px-1 py-0.5 rounded leading-none bg-slate-950/80 border border-slate-700 text-slate-300">
              Lv.{level}
            </span>
          )}
        </div>
      )}

      {(size === 'lg' || size === 'xl') && (
        <div className="absolute bottom-1.5 inset-x-1.5 text-center pointer-events-none z-10">
          <div className="text-[10px] font-bold text-slate-100 truncate px-1 bg-slate-950/60 rounded">
            {name}
          </div>
        </div>
      )}
    </div>
  );
};
