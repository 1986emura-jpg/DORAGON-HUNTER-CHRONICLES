import React from 'react';
import { ElementType, Rarity, Weapon } from '../types/game';

interface SwordVisualProps {
  weaponType?: Weapon['type'];
  weaponName?: string;
  element?: ElementType;
  rarity?: Rarity;
  size?: 'sm' | 'md' | 'lg' | 'xl';
  className?: string;
}

const ELEMENT_PALETTE: Record<ElementType, { core: string; edge: string; glow: string; gem: string }> = {
  FIRE: { core: '#ffedd5', edge: '#f97316', glow: '#ef4444', gem: '#fef3c7' },
  WATER: { core: '#ecfeff', edge: '#06b6d4', glow: '#0284c7', gem: '#e0f2fe' },
  THUNDER: { core: '#fef9c3', edge: '#facc15', glow: '#eab308', gem: '#ffffff' },
  ICE: { core: '#f0f9ff', edge: '#67e8f9', glow: '#06b6d4', gem: '#ffffff' },
  DRAGON: { core: '#fae8ff', edge: '#d946ef', glow: '#f43f5e', gem: '#fdf4ff' },
  HOLY: { core: '#fefce8', edge: '#fde047', glow: '#f59e0b', gem: '#ffffff' },
  DARK: { core: '#ede9fe', edge: '#8b5cf6', glow: '#4c1d95', gem: '#e9d5ff' },
  NONE: { core: '#f8fafc', edge: '#94a3b8', glow: '#64748b', gem: '#e2e8f0' },
};

const RARITY_GUARD: Record<Rarity, { primary: string; trim: string; hasAura: boolean; highAura: boolean; isInf?: boolean }> = {
  SUSHI: { primary: '#fb7185', trim: '#10b981', hasAura: true, highAura: true },
  'INF+': { primary: '#f5d0fe', trim: '#38bdf8', hasAura: true, highAura: true, isInf: true },
  INFINITY: { primary: '#67e8f9', trim: '#c084fc', hasAura: true, highAura: true, isInf: true },
  EX: { primary: '#fb923c', trim: '#fde047', hasAura: true, highAura: true },
  GXR: { primary: '#c084fc', trim: '#f472b6', hasAura: true, highAura: true },
  ETR: { primary: '#2dd4bf', trim: '#a7f3d0', hasAura: true, highAura: true },
  ULTIMATE: { primary: '#fbbf24', trim: '#ef4444', hasAura: true, highAura: true },
  UNIVERSE: { primary: '#818cf8', trim: '#38bdf8', hasAura: true, highAura: true },
  EARTH: { primary: '#34d399', trim: '#d97706', hasAura: true, highAura: false },
  'GOD+': { primary: '#fde047', trim: '#fb7185', hasAura: true, highAura: true },
  GOD: { primary: '#fbbf24', trim: '#fef08a', hasAura: true, highAura: true },
  SEC: { primary: '#22d3ee', trim: '#818cf8', hasAura: true, highAura: true },
  LR: { primary: '#f87171', trim: '#fb923c', hasAura: true, highAura: false },
  UR: { primary: '#c084fc', trim: '#f59e0b', hasAura: true, highAura: false },
  SSR: { primary: '#f59e0b', trim: '#fde68a', hasAura: true, highAura: false },
  SR: { primary: '#a78bfa', trim: '#cbd5e1', hasAura: false, highAura: false },
  R: { primary: '#60a5fa', trim: '#cbd5e1', hasAura: false, highAura: false },
  UC: { primary: '#6ee7b7', trim: '#94a3b8', hasAura: false, highAura: false },
  N: { primary: '#94a3b8', trim: '#475569', hasAura: false, highAura: false },
};

export const SwordVisual: React.FC<SwordVisualProps> = ({
  weaponType = 'SWORD_SHIELD',
  weaponName = '',
  element = 'NONE',
  rarity = 'N',
  size = 'md',
  className = '',
}) => {
  const pal = ELEMENT_PALETTE[element];
  const guard = RARITY_GUARD[rarity];
  const uid = React.useId().replace(/:/g, '');

  const dims =
    size === 'sm' ? 'w-8 h-8' :
    size === 'md' ? 'w-12 h-12' :
    size === 'lg' ? 'w-20 h-20' :
    'w-28 h-28';

  const isSixChan = weaponName.includes('6ちゃんソード');
  const isSushiSword = weaponName.includes('寿司ソード') || rarity === 'SUSHI';
  const isDual = weaponType === 'DUAL_BLADES';
  const isDualMagic = weaponType === 'DUAL_MAGIC';
  const isMagicSword = weaponType === 'MAGIC_SWORD';
  const isKatana = weaponType === 'KATANA';
  const isLong = weaponType === 'LONGSWORD';
  const isGreat = weaponType === 'GREATSWORD';
  const isLance = weaponType === 'LANCE';
  const isKunai = weaponType === 'KUNAI';
  const isAxe = weaponType === 'AXE';
  const isHammer = weaponType === 'HAMMER';
  const isBow = weaponType === 'BOW';
  const isHorn = weaponType === 'HUNTING_HORN';
  const isStick = weaponType === 'STICK';

  if (isSushiSword) {
    return (
      <svg
        viewBox="0 0 100 100"
        className={`${dims} overflow-visible drop-shadow-[0_0_14px_rgba(225,29,72,0.55)] ${className}`}
        aria-hidden="true"
      >
        <defs>
          <radialGradient id={`sushi_aura_${uid}`} cx="50%" cy="48%" r="48%">
            <stop offset="0%" stopColor="#e11d48" stopOpacity="0.42" />
            <stop offset="45%" stopColor="#f59e0b" stopOpacity="0.16" />
            <stop offset="100%" stopColor="#09090b" stopOpacity="0" />
          </radialGradient>
          <linearGradient id={`sushi_blade_l_${uid}`} x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#ffffff" />
            <stop offset="18%" stopColor="#ffe4e6" />
            <stop offset="50%" stopColor="#be123c" />
            <stop offset="88%" stopColor="#4c0519" />
            <stop offset="100%" stopColor="#18181b" />
          </linearGradient>
          <linearGradient id={`sushi_blade_r_${uid}`} x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#ffffff" />
            <stop offset="35%" stopColor="#f8fafc" />
            <stop offset="72%" stopColor="#e2e8f0" />
            <stop offset="100%" stopColor="#94a3b8" />
          </linearGradient>
          <linearGradient id={`sushi_gold_${uid}`} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#fef9c3" />
            <stop offset="48%" stopColor="#d4af37" />
            <stop offset="100%" stopColor="#854d0e" />
          </linearGradient>
          <linearGradient id={`sushi_slash_${uid}`} x1="0%" y1="100%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#fb7185" stopOpacity="0" />
            <stop offset="45%" stopColor="#fef08a" stopOpacity="0.85" />
            <stop offset="100%" stopColor="#ffffff" stopOpacity="0" />
          </linearGradient>
        </defs>

        {/* Minimalist refined crimson-gold glow */}
        <circle cx="50" cy="50" r="44" fill={`url(#sushi_aura_${uid})`} />

        {/* Single razor-straight diagonal light streak aligned cleanly with the blade */}
        <line x1="18" y1="82" x2="86" y2="14" stroke={`url(#sushi_slash_${uid})`} strokeWidth="1.2" strokeLinecap="round" opacity="0.6" />

        {/* Dead-straight, ultra-slim Japanese chokuto/katana locked at 45° */}
        <g transform="rotate(45 50 50)">
          {/* Main ultra-slim dead-straight single-edged katana blade (flat mune spine left, razor ha edge right) */}
          <polygon
            points="48.2,1 51.6,10.5 52.3,63 48.0,63"
            fill={`url(#sushi_blade_l_${uid})`}
            stroke="#09090b"
            strokeWidth="0.65"
            strokeLinejoin="miter"
          />

          {/* Gleaming mirror-platinum cutting bevel (ji / ha) on right side */}
          <polygon
            points="48.2,1 51.6,10.5 52.3,63 49.6,63 49.3,10.5"
            fill={`url(#sushi_blade_r_${uid})`}
            opacity="0.96"
          />

          {/* Authentic kissaki (single-edged katana tip) & yokote parting line */}
          <line x1="48.15" y1="10.5" x2="51.6" y2="10.5" stroke="#09090b" strokeWidth="0.45" opacity="0.65" />
          <line x1="48.25" y1="10.2" x2="51.5" y2="10.2" stroke="#ffffff" strokeWidth="0.35" opacity="0.7" />

          {/* Crisp straight shinogi ridge line dividing flat spine side from bevel */}
          <line x1="49.3" y1="10.5" x2="49.6" y2="62.5" stroke="#ffffff" strokeWidth="0.65" opacity="0.92" />

          {/* Razor-straight suguha (straight hamon) bright edge line */}
          <line x1="51.3" y1="10.5" x2="51.95" y2="62.2" stroke="#ffffff" strokeWidth="0.55" opacity="0.95" />
          <line x1="50.7" y1="11" x2="51.35" y2="62" stroke="#fda4af" strokeWidth="0.4" opacity="0.75" />

          {/* Minimal sleek spine accent along mune */}
          <line x1="48.15" y1="11" x2="48.0" y2="62" stroke="#e11d48" strokeWidth="0.45" opacity="0.7" />

          {/* Sleek brushed-gold collar (habaki) */}
          <rect x="47.4" y="61" width="5.4" height="3.8" rx="0.4" fill={`url(#sushi_gold_${uid})`} stroke="#1c1917" strokeWidth="0.55" />
          <line x1="47.6" y1="62.3" x2="52.6" y2="62.3" stroke="#fef9c3" strokeWidth="0.4" opacity="0.8" />

          {/* Sharp hexagonal obsidian & antique-gold tsuba guard */}
          <polygon
            points="35.5,66.2 42,64.2 58,64.2 64.5,66.2 58,68.2 42,68.2"
            fill="#0a0a0c"
            stroke={`url(#sushi_gold_${uid})`}
            strokeWidth="1.05"
            strokeLinejoin="miter"
          />
          <polygon
            points="43.5,66.2 50,64.8 56.5,66.2 50,67.6"
            fill="#be123c"
            stroke="#fef08a"
            strokeWidth="0.45"
          />

          {/* Dead-straight ultra-slim tsuka hilt in matte obsidian */}
          <rect
            x="48.15"
            y="68.3"
            width="3.7"
            height="24.2"
            rx="0.5"
            fill="#09090b"
            stroke={`url(#sushi_gold_${uid})`}
            strokeWidth="0.6"
          />

          {/* Sharp geometric white-gold tsuka-maki diamond wraps */}
          {[71.5, 76.2, 80.9, 85.6].map(y => (
            <g key={y}>
              <polygon
                points={`50,${y - 1.3} 51.35,${y} 50,${y + 1.3} 48.65,${y}`}
                fill="#f8fafc"
                opacity="0.92"
              />
              <line x1="48.2" y1={y - 1.6} x2="51.8" y2={y + 1.6} stroke="#d4af37" strokeWidth="0.5" />
              <line x1="51.8" y1={y - 1.6} x2="48.2" y2={y + 1.6} stroke="#d4af37" strokeWidth="0.5" />
            </g>
          ))}

          {/* Sleek diamond kashira pommel cap */}
          <rect x="47.8" y="92" width="4.4" height="2.4" rx="0.4" fill={`url(#sushi_gold_${uid})`} stroke="#1c1917" strokeWidth="0.5" />
          <polygon points="50,94.4 52,96.8 50,99.2 48,96.8" fill="#be123c" stroke="#fef08a" strokeWidth="0.5" />
        </g>
      </svg>
    );
  }

  if (isSixChan) {
    return (
      <svg
        viewBox="0 0 100 100"
        className={`${dims} overflow-visible drop-shadow-[0_0_12px_rgba(244,63,94,0.65)] ${className}`}
        aria-hidden="true"
      >
        <defs>
          <radialGradient id={`six_aura_${uid}`} cx="50%" cy="48%" r="50%">
            <stop offset="0%" stopColor="#f43f5e" stopOpacity="0.65" />
            <stop offset="50%" stopColor="#7c3aed" stopOpacity="0.28" />
            <stop offset="100%" stopColor="#0f172a" stopOpacity="0" />
          </radialGradient>
          <linearGradient id={`six_blade_${uid}`} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#ffffff" />
            <stop offset="22%" stopColor="#fecdd3" />
            <stop offset="52%" stopColor="#1e1b4b" />
            <stop offset="82%" stopColor="#09090b" />
            <stop offset="100%" stopColor="#e11d48" />
          </linearGradient>
          <linearGradient id={`six_edge_l_${uid}`} x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#fef08a" />
            <stop offset="45%" stopColor="#f43f5e" />
            <stop offset="100%" stopColor="#be123c" />
          </linearGradient>
          <linearGradient id={`six_edge_r_${uid}`} x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#e0f2fe" />
            <stop offset="50%" stopColor="#22d3ee" />
            <stop offset="100%" stopColor="#7e22ce" />
          </linearGradient>
          <linearGradient id={`six_gold_${uid}`} x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#fde047" />
            <stop offset="50%" stopColor="#fb7185" />
            <stop offset="100%" stopColor="#f59e0b" />
          </linearGradient>
        </defs>

        {/* Imperial radiating aura + rune ring */}
        <circle cx="50" cy="50" r="46" fill={`url(#six_aura_${uid})`} />
        <circle cx="50" cy="50" r="37" fill="none" stroke="#f43f5e" strokeWidth="0.7" strokeDasharray="4 4" opacity="0.55" />
        <circle cx="50" cy="50" r="31" fill="none" stroke="#38bdf8" strokeWidth="0.6" strokeDasharray="2 5" opacity="0.5" />

        {/* Twin energy arcs */}
        <path d="M18 32 Q42 8 76 16" fill="none" stroke="#fb7185" strokeWidth="1.2" opacity="0.75" strokeLinecap="round" />
        <path d="M84 68 Q58 90 26 80" fill="none" stroke="#22d3ee" strokeWidth="1.1" opacity="0.7" strokeLinecap="round" />

        <g transform="rotate(42 50 50)">
          {/* Jagged outer plasma wings near blade base */}
          <path d="M40 44 L34 26 L43 34 L45 58 Z" fill="#f43f5e" opacity="0.88" />
          <path d="M60 44 L66 26 L57 34 L55 58 Z" fill="#22d3ee" opacity="0.88" />

          {/* Main colossal razor obsidian blade */}
          <path
            d="M50 0 L59.5 19 L56.8 61 L43.2 61 L40.5 19 Z"
            fill={`url(#six_blade_${uid})`}
            stroke="#020617"
            strokeWidth="1"
          />
          {/* Left crimson blazing edge */}
          <path
            d="M50 0 L40.5 19 L43.2 61 L46.2 61 L44 21 Z"
            fill={`url(#six_edge_l_${uid})`}
          />
          {/* Right cyber-cyan lightning edge */}
          <path
            d="M50 0 L59.5 19 L56.8 61 L53.8 61 L56 21 Z"
            fill={`url(#six_edge_r_${uid})`}
          />
          {/* Center lightning spine */}
          <path d="M50 2 L50 58" stroke="#ffffff" strokeWidth="1.4" opacity="0.95" />
          <path d="M50 12 L52.2 20 L48.5 29 L51.5 39 L49 48" fill="none" stroke="#fef08a" strokeWidth="1.2" opacity="0.9" />

          {/* Glowing imperial winged crown crossguard */}
          <path
            d="M21 54 L34 61 L43 58 L57 58 L66 61 L79 54 L71 68 L58 66 L50 74 L42 66 L29 68 Z"
            fill={`url(#six_gold_${uid})`}
            stroke="#1e0b14"
            strokeWidth="1.1"
          />
          {/* Horned crown spikes on guard */}
          <polygon points="34,58 31,47 40,56" fill="#fde047" stroke="#0f172a" strokeWidth="0.6" />
          <polygon points="66,58 69,47 60,56" fill="#38bdf8" stroke="#0f172a" strokeWidth="0.6" />

          {/* Center blazing emblem jewel with "6" */}
          <polygon points="50,53 59,62 50,72 41,62" fill="#09090b" stroke="#fde047" strokeWidth="1.5" />
          <text
            x="50"
            y="66.2"
            textAnchor="middle"
            fill="#fef08a"
            fontSize="11.5"
            fontWeight="900"
            fontFamily="monospace"
            transform="rotate(-42 50 62.5)"
          >
            6
          </text>

          {/* Wrapped dragon-scale grip */}
          <rect x="47.2" y="72" width="5.6" height="20" rx="1.4" fill="#09090b" stroke="#f43f5e" strokeWidth="0.9" />
          <path d="M47.2 76 L52.8 79 M52.8 76 L47.2 79 M47.2 82 L52.8 85 M52.8 82 L47.2 85" stroke="#fde047" strokeWidth="0.8" />
          {/* Spiked royal pommel */}
          <polygon points="50,90 55.5,95.5 50,101 44.5,95.5" fill={`url(#six_gold_${uid})`} stroke="#0f172a" strokeWidth="0.8" />
          <circle cx="50" cy="95.5" r="2" fill="#22d3ee" />
        </g>

        {/* Sparkling energy motes */}
        <circle cx="24" cy="24" r="1.6" fill="#fef08a" />
        <circle cx="78" cy="22" r="1.5" fill="#67e8f9" />
        <circle cx="19" cy="69" r="1.4" fill="#fb7185" />
        <circle cx="80" cy="76" r="1.6" fill="#fef08a" />
      </svg>
    );
  }

  return (
    <svg
      viewBox="0 0 100 100"
      className={`${dims} overflow-visible drop-shadow-md ${className}`}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={`blade_${uid}`} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#ffffff" />
          <stop offset="38%" stopColor={pal.core} />
          <stop offset="78%" stopColor={pal.edge} />
          <stop offset="100%" stopColor={guard.primary} />
        </linearGradient>
        <linearGradient id={`edgeDark_${uid}`} x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stopColor="#0f172a" stopOpacity="0.92" />
          <stop offset="100%" stopColor={pal.edge} stopOpacity="0.6" />
        </linearGradient>
        <linearGradient id={`guard_${uid}`} x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stopColor={guard.trim} />
          <stop offset="50%" stopColor={guard.primary} />
          <stop offset="100%" stopColor={guard.trim} />
        </linearGradient>
        <radialGradient id={`aura_${uid}`} cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor={pal.glow} stopOpacity={guard.highAura ? 0.45 : 0.25} />
          <stop offset="100%" stopColor={pal.glow} stopOpacity="0" />
        </radialGradient>
      </defs>

      {guard.hasAura && (
        <circle cx="50" cy="50" r={guard.highAura ? 42 : 34} fill={`url(#aura_${uid})`} />
      )}

      {isDualMagic ? (
        /* Crossed Ultra-Slim Twin Magic Blades (双剣の魔剣) */
        <g>
          {/* Left Magic Blade */}
          <g transform="translate(-5, 2) rotate(-36 50 50)">
            <path d="M50 2 L53.6 22 L52.2 66 L47.8 66 L46.4 22 Z" fill={`url(#blade_${uid})`} stroke="#0f172a" strokeWidth="0.8" />
            <line x1="50" y1="4" x2="50" y2="65" stroke="#ffffff" strokeWidth="1" />
            {/* Glowing slender rune core */}
            <path d="M50 18 L51.4 30 L50 44 L48.6 30 Z" fill={guard.isInf ? '#22d3ee' : pal.glow} />
            <path d="M40 66 Q50 61 60 66 L55 70 Q50 68 45 70 Z" fill={`url(#guard_${uid})`} stroke="#0f172a" strokeWidth="0.7" />
            <circle cx="50" cy="66" r="2.2" fill={pal.gem} />
            <rect x="48.2" y="70" width="3.6" height="22" rx="1.2" fill="#0f172a" stroke={guard.primary} strokeWidth="0.8" />
            <polygon points="50,91 52.8,95 50,98 47.2,95" fill={guard.trim} />
          </g>
          {/* Right Magic Blade */}
          <g transform="translate(5, 2) rotate(36 50 50)">
            <path d="M50 2 L53.6 22 L52.2 66 L47.8 66 L46.4 22 Z" fill={`url(#blade_${uid})`} stroke="#0f172a" strokeWidth="0.8" />
            <line x1="50" y1="4" x2="50" y2="65" stroke="#ffffff" strokeWidth="1" />
            <path d="M50 18 L51.4 30 L50 44 L48.6 30 Z" fill={guard.isInf ? '#e879f9' : pal.glow} />
            <path d="M40 66 Q50 61 60 66 L55 70 Q50 68 45 70 Z" fill={`url(#guard_${uid})`} stroke="#0f172a" strokeWidth="0.7" />
            <circle cx="50" cy="66" r="2.2" fill={pal.gem} />
            <rect x="48.2" y="70" width="3.6" height="22" rx="1.2" fill="#0f172a" stroke={guard.primary} strokeWidth="0.8" />
            <polygon points="50,91 52.8,95 50,98 47.2,95" fill={guard.trim} />
          </g>
          {/* Arcane ribbon connecting blades */}
          <path d="M30 34 Q50 48 70 34" fill="none" stroke={guard.isInf ? '#67e8f9' : pal.edge} strokeWidth="0.8" opacity="0.75" />
        </g>
      ) : isDual ? (
        /* Ultra-slim Twin Blades */
        <g>
          <g transform="translate(-7, 2) rotate(-33 50 50)">
            <path d="M50 5 L53.2 26 L51.8 65 L48.2 65 L46.8 26 Z" fill={`url(#blade_${uid})`} stroke="#0f172a" strokeWidth="0.8" />
            <line x1="50" y1="7" x2="50" y2="64" stroke="#ffffff" strokeWidth="1" />
            <path d="M41 65 L59 65 L56 69 L44 69 Z" fill={`url(#guard_${uid})`} />
            <rect x="48.3" y="69" width="3.4" height="20" rx="1.2" fill="#1e293b" stroke={guard.primary} strokeWidth="0.7" />
          </g>
          <g transform="translate(7, 2) rotate(33 50 50)">
            <path d="M50 5 L53.2 26 L51.8 65 L48.2 65 L46.8 26 Z" fill={`url(#blade_${uid})`} stroke="#0f172a" strokeWidth="0.8" />
            <line x1="50" y1="7" x2="50" y2="64" stroke="#ffffff" strokeWidth="1" />
            <path d="M41 65 L59 65 L56 69 L44 69 Z" fill={`url(#guard_${uid})`} />
            <rect x="48.3" y="69" width="3.4" height="20" rx="1.2" fill="#1e293b" stroke={guard.primary} strokeWidth="0.7" />
          </g>
        </g>
      ) : isKunai ? (
        /* Razor-slim Ninja Kunai (クナイ) */
        <g transform="rotate(42 50 50)">
          <path d="M50 10 L57 46 L50 56 L43 46 Z" fill={`url(#blade_${uid})`} stroke="#0f172a" strokeWidth="0.9" />
          <path d="M50 10 L57 46 L50 56 Z" fill={`url(#edgeDark_${uid})`} opacity="0.4" />
          <line x1="50" y1="12" x2="50" y2="54" stroke="#ffffff" strokeWidth="1" />
          <rect x="48.2" y="55" width="3.6" height="22" rx="1" fill="#0f172a" stroke={guard.primary} strokeWidth="0.8" />
          <circle cx="50" cy="83" r="5.5" fill="none" stroke={`url(#guard_${uid})`} strokeWidth="2.4" />
          {/* Flowing silk tassel */}
          <path d="M50 89 Q58 94 64 90" fill="none" stroke={guard.isInf ? '#22d3ee' : '#f43f5e'} strokeWidth="1.6" strokeLinecap="round" />
        </g>
      ) : isAxe ? (
        /* Sleek Crescent Battle Axe (斧) */
        <g transform="rotate(-38 50 50)">
          <rect x="48.2" y="14" width="3.6" height="78" rx="1.5" fill="#1e293b" stroke={guard.primary} strokeWidth="0.8" />
          {/* Crescent slim blade */}
          <path
            d="M50 18 Q72 12 78 32 Q72 52 50 46 L50 38 Q63 40 65 32 Q63 24 50 26 Z"
            fill={`url(#blade_${uid})`}
            stroke="#0f172a"
            strokeWidth="0.9"
          />
          <path
            d="M50 22 Q37 22 33 32 Q37 42 50 42 Z"
            fill={`url(#guard_${uid})`}
            stroke="#0f172a"
            strokeWidth="0.8"
          />
          <polygon points="50,6 53,16 50,18 47,16" fill={`url(#blade_${uid})`} />
        </g>
      ) : isHammer ? (
        <g transform="rotate(-40 50 50)">
          <rect x="47.8" y="34" width="4.4" height="56" rx="1.5" fill="#334155" stroke={guard.primary} strokeWidth="1" />
          <path d="M26 20 L74 20 L78 29 L74 40 L26 40 L22 29 Z" fill={`url(#blade_${uid})`} stroke="#0f172a" strokeWidth="1.1" />
          <rect x="45" y="18" width="10" height="24" rx="1.5" fill={`url(#guard_${uid})`} stroke="#0f172a" strokeWidth="0.8" />
          <circle cx="50" cy="30" r="3" fill={pal.gem} />
        </g>
      ) : isBow ? (
        <g transform="rotate(-15 50 50)">
          <path d="M36 10 Q76 50 36 90" fill="none" stroke={`url(#blade_${uid})`} strokeWidth="4" strokeLinecap="round" />
          <path d="M36 10 Q69 50 36 90" fill="none" stroke={guard.primary} strokeWidth="1.6" strokeLinecap="round" />
          <line x1="36" y1="10" x2="36" y2="90" stroke="#e2e8f0" strokeWidth="1" opacity="0.9" />
          <line x1="16" y1="50" x2="82" y2="50" stroke={pal.core} strokeWidth="1.6" />
          <path d="M88 50 L74 46 L77 50 L74 54 Z" fill={pal.glow} />
        </g>
      ) : isHorn ? (
        <g transform="rotate(-35 50 50)">
          <rect x="47.8" y="42" width="4.4" height="46" rx="1.5" fill="#334155" stroke={guard.primary} strokeWidth="0.8" />
          <path d="M32 16 C22 30 34 46 50 46 C66 46 78 30 68 16 C58 24 42 24 32 16 Z" fill={`url(#blade_${uid})`} stroke="#0f172a" strokeWidth="1.1" />
          <circle cx="50" cy="33" r="4" fill={guard.primary} />
        </g>
      ) : isStick ? (
        <g transform="rotate(-40 50 50)">
          <path d="M47 14 Q50 10 53 16 L52 84 Q50 90 47 84 Z" fill="#8b5a2b" stroke="#451a03" strokeWidth="1.2" />
          <path d="M52 38 L58 33 L55 41 Z" fill="#6b4226" />
        </g>
      ) : (
        /* Ultra-Sleek Hero Diagonal Blades: KATANA, LONGSWORD, MAGIC_SWORD, LANCE, GREATSWORD, SWORD_SHIELD */
        <g transform="rotate(42 50 50)">
          {isKatana || isLong ? (
            /* Razor-thin Graceful Curved Katana / Longsword (細身重視) */
            <>
              <path
                d="M52 3 Q55.8 29 51.8 66 L48.2 66 Q51.4 30 48.8 7 Z"
                fill={`url(#blade_${uid})`}
                stroke="#0f172a"
                strokeWidth="0.7"
              />
              {/* Gleaming sharp ha (cutting edge) */}
              <path
                d="M52 3 Q55.6 29 51.6 66"
                fill="none"
                stroke="#ffffff"
                strokeWidth="1.1"
                opacity="0.95"
              />
              {/* Decorative wave hamon */}
              <path
                d="M50.3 14 Q52 22 50.5 30 Q52.2 38 50.4 46 Q51.8 54 49.9 62"
                fill="none"
                stroke={guard.isInf ? '#22d3ee' : pal.glow}
                strokeWidth="0.7"
                opacity="0.85"
              />
              {/* Ornate thin Tsuba guard */}
              <ellipse cx="50" cy="66.5" rx="7.5" ry="2.2" fill={`url(#guard_${uid})`} stroke="#0f172a" strokeWidth="0.7" />
              {/* Slender braided Tsuka hilt */}
              <rect x="48.2" y="68.5" width="3.6" height="23" rx="1" fill="#0f172a" stroke={guard.primary} strokeWidth="0.7" />
              {[72, 76, 80, 84, 88].map(y => (
                <path key={y} d={`M48.2 ${y} L51.8 ${y + 2} M51.8 ${y} L48.2 ${y + 2}`} stroke={guard.trim} strokeWidth="0.5" opacity="0.85" />
              ))}
              <circle cx="50" cy="93.5" r="2" fill={guard.primary} />
            </>
          ) : isMagicSword ? (
            /* Slender Ornate Spellblade / Magic Sword (魔剣) */
            <>
              <path
                d="M50 3 L54.2 22 L52.5 65 L47.5 65 L45.8 22 Z"
                fill={`url(#blade_${uid})`}
                stroke="#0f172a"
                strokeWidth="0.75"
              />
              <path d="M50 3 L54.2 22 L52.5 65 L50 65 Z" fill={`url(#edgeDark_${uid})`} opacity="0.32" />
              <line x1="50" y1="5" x2="50" y2="63" stroke="#ffffff" strokeWidth="1" />
              {/* Levitating diamond runes along blade */}
              <polygon points="50,18 51.6,24 50,30 48.4,24" fill={guard.isInf ? '#e879f9' : pal.glow} />
              <polygon points="50,36 51.6,42 50,48 48.4,42" fill={guard.isInf ? '#22d3ee' : pal.gem} />
              {/* Floating halo wing guard */}
              <path
                d="M32 61 Q42 64 47 62 L53 62 Q58 64 68 61 L63 68 Q54 66 50 70 Q46 66 37 68 Z"
                fill={`url(#guard_${uid})`}
                stroke="#0f172a"
                strokeWidth="0.8"
              />
              <polygon points="50,60 53,65 50,70 47,65" fill={pal.gem} stroke={pal.glow} strokeWidth="0.8" />
              <rect x="48.2" y="70" width="3.6" height="20" rx="1" fill="#0f172a" stroke={guard.primary} strokeWidth="0.75" />
              <polygon points="50,90 53.2,94.5 50,98.5 46.8,94.5" fill={`url(#guard_${uid})`} />
            </>
          ) : isLance ? (
            /* Ultra-slim Dragon Piercing Spear (槍) */
            <>
              <path
                d="M50 2 L54.8 34 L50 29 L45.2 34 Z"
                fill={`url(#blade_${uid})`}
                stroke="#0f172a"
                strokeWidth="0.75"
              />
              <line x1="50" y1="4" x2="50" y2="31" stroke="#ffffff" strokeWidth="1" />
              {/* Slim ornate spear collar & long shaft */}
              <path d="M41 34 L50 30 L59 34 L50 39 Z" fill={`url(#guard_${uid})`} stroke="#0f172a" strokeWidth="0.6" />
              <rect x="48.6" y="34" width="2.8" height="60" rx="1" fill="#1e293b" stroke={guard.primary} strokeWidth="0.6" />
              <circle cx="50" cy="34" r="2.1" fill={pal.gem} />
              <polygon points="50,91 52.5,95 50,99 47.5,95" fill={`url(#guard_${uid})`} />
            </>
          ) : isGreat ? (
            /* Sleek Tapered Greatsword (細身大剣) */
            <>
              <path
                d="M50 3 L56.8 20 L54.8 64 L45.2 64 L43.2 20 Z"
                fill={`url(#blade_${uid})`}
                stroke="#0f172a"
                strokeWidth="0.9"
              />
              <path d="M50 3 L56.8 20 L54.8 64 L50 64 Z" fill={`url(#edgeDark_${uid})`} opacity="0.34" />
              <line x1="50" y1="6" x2="50" y2="62" stroke="#ffffff" strokeWidth="1.2" opacity="0.92" />
              <path d="M49 16 L51 16 L50.6 58 L49.4 58 Z" fill={pal.gem} opacity="0.85" />
              <path d="M31 61 Q41 64 46 61 L54 61 Q59 64 69 61 L65 68 Q55 67 50 71 Q45 67 35 68 Z" fill={`url(#guard_${uid})`} stroke="#0f172a" strokeWidth="0.85" />
              <polygon points="50,59 53.2,65 50,70 46.8,65" fill={pal.gem} stroke={pal.glow} strokeWidth="0.8" />
              <rect x="48" y="70" width="4" height="20" rx="1.2" fill="#0f172a" stroke={guard.primary} strokeWidth="0.8" />
              <polygon points="50,89 53.5,94 50,98.5 46.5,94" fill={`url(#guard_${uid})`} />
            </>
          ) : (
            /* Ultra-slim Iconic Knight Rapier/Sword */
            <>
              <path
                d="M50 4 L54.2 22 L52.6 64 L47.4 64 L45.8 22 Z"
                fill={`url(#blade_${uid})`}
                stroke="#0f172a"
                strokeWidth="0.8"
              />
              <path d="M50 4 L54.2 22 L52.6 64 L50 64 Z" fill={`url(#edgeDark_${uid})`} opacity="0.32" />
              <line x1="50" y1="6" x2="50" y2="63" stroke="#ffffff" strokeWidth="1.1" opacity="0.95" />
              {element !== 'NONE' && (
                <path d="M50 22 L51.8 32 L50 42 L48.2 32 Z" fill={pal.glow} opacity="0.9" />
              )}
              <path d="M34 61 Q42 64 46 61 L54 61 Q58 64 66 61 L63 68 Q55 66 50 70 Q45 66 37 68 Z" fill={`url(#guard_${uid})`} stroke="#0f172a" strokeWidth="0.8" />
              <polygon points="50,60 52.8,65 50,69.5 47.2,65" fill={pal.gem} stroke={pal.glow} strokeWidth="0.8" />
              <rect x="48.2" y="69.5" width="3.6" height="20" rx="1" fill="#0f172a" stroke={guard.primary} strokeWidth="0.8" />
              <polygon points="50,89 53.2,93.5 50,98 46.8,93.5" fill={`url(#guard_${uid})`} />
            </>
          )}
        </g>
      )}
    </svg>
  );
};
