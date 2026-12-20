import React, { useState } from 'react';
import { Castle, Lock, Skull, Swords, CheckCircle2, Flame } from 'lucide-react';
import { HunterState } from '../types/game';
import { DUNGEON_MAX_FLOOR, getDungeonFloorInfo } from '../data/dungeonData';
import { GoldCoinIcon, DragonGemIcon } from './CurrencyHud';
import { sound } from '../utils/audio';

interface DungeonViewProps {
  hunter: HunterState;
  onStartFloor: (floor: number) => void;
}

const ZONE_RANGES = [
  { id: 0, label: '1〜10F', start: 1, end: 10 },
  { id: 1, label: '11〜20F', start: 11, end: 20 },
  { id: 2, label: '21〜30F', start: 21, end: 30 },
  { id: 3, label: '31〜40F', start: 31, end: 40 },
  { id: 4, label: '41〜50F', start: 41, end: 50 },
  { id: 5, label: '51〜60F', start: 51, end: 60 },
  { id: 6, label: '61〜70F', start: 61, end: 70 },
  { id: 7, label: '71〜80F', start: 71, end: 80 },
  { id: 8, label: '81〜90F', start: 81, end: 90 },
  { id: 9, label: '91〜100F', start: 91, end: 100 },
];

export const DungeonView: React.FC<DungeonViewProps> = ({ hunter, onStartFloor }) => {
  const reached = Math.max(1, Math.min(DUNGEON_MAX_FLOOR, hunter.dungeonFloorReached || 1));
  const initialZone = Math.min(9, Math.floor((reached - 1) / 10));
  const [selectedZone, setSelectedZone] = useState<number>(initialZone);

  const range = ZONE_RANGES[selectedZone];
  const floors = Array.from({ length: range.end - range.start + 1 }, (_, i) =>
    getDungeonFloorInfo(range.start + i)
  );

  return (
    <div className="w-full max-w-6xl mx-auto px-4 py-6 space-y-6">
      {/* Header Banner */}
      <div className="royal-surface rounded-2xl p-6 sm:p-7 space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-2">
            <div className="flex items-center gap-2 text-xs font-bold tracking-[0.2em] text-[#dfbc67]">
              <Castle className="w-4 h-4" />
              <span>ENDLESS TOWER · 100 FLOORS</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-black font-serif royal-text-gold">
              深淵百層ダンジョン
            </h1>
            <p className="text-xs sm:text-sm text-stone-300 leading-relaxed max-w-2xl">
              1階から最深部100階まで敵がどんどん強くなる試練の迷宮。10階層ごとに強力な階層ボスが出現し、最上層100階では「終焉覇竜・オメガクロニクル」が待ち受けます。
            </p>
          </div>

          <div className="bg-black/70 border border-[#c9a44c]/45 rounded-xl px-5 py-3 text-center shrink-0">
            <div className="text-[10px] tracking-widest text-[#d4af57]">現在の到達階層</div>
            <div className="text-3xl font-black font-mono royal-text-gold tabular-nums">
              {reached}<span className="text-sm text-stone-400 ml-1">/ 100F</span>
            </div>
          </div>
        </div>

        {/* Progress Bar */}
        <div className="space-y-1">
          <div className="w-full h-2.5 rounded-full bg-stone-950 border border-[#c9a44c]/30 overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-amber-600 via-[#d4af57] to-rose-500 transition-all duration-500"
              style={{ width: `${(reached / DUNGEON_MAX_FLOOR) * 100}%` }}
            />
          </div>
          <div className="flex justify-between text-[10px] font-mono text-stone-400">
            <span>1F 試練の石廊</span>
            <button
              type="button"
              onClick={() => {
                sound.playClick();
                onStartFloor(reached);
              }}
              className="text-[#f5df9e] font-bold hover:underline"
            >
              最新階層 {reached}F へすぐ挑戦 →
            </button>
            <span className="text-rose-400 font-bold">100F 終焉覇竜</span>
          </div>
        </div>
      </div>

      {/* Zone Tabs */}
      <div className="flex items-center gap-2 overflow-x-auto pb-2">
        {ZONE_RANGES.map(z => {
          const isUnlockedZone = reached >= z.start;
          const active = selectedZone === z.id;
          return (
            <button
              key={z.id}
              type="button"
              onClick={() => {
                sound.playClick();
                setSelectedZone(z.id);
              }}
              className={`px-3.5 py-2 rounded-lg text-xs font-mono font-bold whitespace-nowrap border transition-all flex items-center gap-1.5 ${
                active
                  ? 'bg-[#c9a44c] text-stone-950 border-[#f5e3b0]'
                  : isUnlockedZone
                  ? 'bg-stone-900 text-stone-200 border-stone-800 hover:border-[#c9a44c]/50'
                  : 'bg-stone-950 text-stone-500 border-stone-900'
              }`}
            >
              {!isUnlockedZone && <Lock className="w-3 h-3" />}
              <span>{z.label}</span>
            </button>
          );
        })}
      </div>

      {/* Floor Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        {floors.map(info => {
          const isUnlocked = info.floor <= reached;
          const isCleared = info.floor < reached;
          const isCurrent = info.floor === reached;

          return (
            <div
              key={info.floor}
              className={`rounded-xl p-4 border transition-all flex flex-col justify-between gap-3 ${
                info.isFinalBoss
                  ? 'bg-gradient-to-br from-[#2a0710] via-[#130618] to-black border-rose-500 shadow-lg shadow-rose-950/60'
                  : info.isBossFloor
                  ? 'bg-gradient-to-br from-[#1f160d] via-[#110d0a] to-black border-[#d4af57]/80'
                  : isCurrent
                  ? 'bg-slate-900 border-amber-400/70'
                  : isUnlocked
                  ? 'bg-slate-900/80 border-slate-800'
                  : 'bg-slate-950/70 border-slate-900 opacity-65'
              }`}
            >
              <div className="flex items-start justify-between gap-3">
                <div className="space-y-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span
                      className={`text-sm font-mono font-black px-2 py-0.5 rounded ${
                        info.isFinalBoss
                          ? 'bg-rose-600 text-white'
                          : info.isBossFloor
                          ? 'bg-[#c9a44c] text-stone-950'
                          : 'bg-slate-800 text-amber-300'
                      }`}
                    >
                      {info.floor}F
                    </span>
                    <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-black/50 border border-slate-700 text-slate-300">
                      {info.enemyRarity === 'INFINITY' ? 'INF' : info.enemyRarity}
                    </span>
                    {info.isFinalBoss && (
                      <span className="text-[10px] font-black text-rose-300 flex items-center gap-1">
                        <Flame className="w-3 h-3" /> 専用UI・最凶覇竜
                      </span>
                    )}
                    {info.isBossFloor && !info.isFinalBoss && (
                      <span className="text-[10px] font-bold text-[#f0d896] flex items-center gap-1">
                        <Skull className="w-3 h-3" /> 階層ボス
                      </span>
                    )}
                    {isCleared && (
                      <span className="text-[10px] font-bold text-emerald-400 flex items-center gap-1">
                        <CheckCircle2 className="w-3 h-3" /> 踏破済
                      </span>
                    )}
                  </div>

                  <div className="text-sm font-black text-slate-100 truncate">{info.enemyName}</div>
                  <div className="text-[11px] text-slate-400">{info.zoneName}</div>
                </div>

                <button
                  type="button"
                  disabled={!isUnlocked}
                  onClick={() => {
                    sound.playClick();
                    onStartFloor(info.floor);
                  }}
                  className={`px-4 py-2 rounded-lg text-xs font-black flex items-center gap-1.5 shrink-0 transition-all ${
                    !isUnlocked
                      ? 'bg-slate-900 text-slate-600 border border-slate-800 cursor-not-allowed'
                      : info.isFinalBoss
                      ? 'bg-gradient-to-r from-rose-600 to-amber-500 hover:from-rose-500 hover:to-amber-400 text-white shadow-lg'
                      : 'bg-amber-400 hover:bg-amber-300 text-slate-950 shadow'
                  }`}
                >
                  {isUnlocked ? <Swords className="w-3.5 h-3.5" /> : <Lock className="w-3.5 h-3.5" />}
                  <span>{isUnlocked ? '挑戦' : '未解放'}</span>
                </button>
              </div>

              <div className="flex items-center gap-4 text-[11px] font-mono pt-2 border-t border-white/5">
                <span className="flex items-center gap-1 text-amber-300">
                  <GoldCoinIcon className="w-3.5 h-3.5" />
                  {info.rewardGold.toLocaleString()} G
                </span>
                <span className="flex items-center gap-1 text-cyan-300">
                  <DragonGemIcon className="w-3.5 h-3.5" />
                  {info.rewardGems.toLocaleString()} 竜晶石
                </span>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
