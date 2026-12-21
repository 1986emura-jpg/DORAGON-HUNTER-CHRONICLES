import React, { useState } from 'react';
import { Castle, Lock, Skull, Swords, CheckCircle2, Flame, Sparkles } from 'lucide-react';
import { HunterState } from '../types/game';
import { DUNGEON_MAX_FLOOR, DungeonMode, getDungeonFloorInfo } from '../data/dungeonData';
import { GoldCoinIcon, DragonGemIcon } from './CurrencyHud';
import { SwordVisual } from './SwordVisual';
import { sound } from '../utils/audio';

interface DungeonViewProps {
  hunter: HunterState;
  onStartFloor: (floor: number, mode: DungeonMode) => void;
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
  const [mode, setMode] = useState<DungeonMode>('NORMAL');
  const isUra = mode === 'URA';

  const normalReached = Math.max(1, Math.min(DUNGEON_MAX_FLOOR, hunter.dungeonFloorReached || 1));
  const uraReached = Math.max(1, Math.min(DUNGEON_MAX_FLOOR, hunter.uraDungeonFloorReached || 1));
  const reached = isUra ? uraReached : normalReached;

  const [selectedZone, setSelectedZone] = useState<number>(Math.min(9, Math.floor((normalReached - 1) / 10)));

  const handleSwitchMode = (nextMode: DungeonMode) => {
    sound.playClick();
    setMode(nextMode);
    const targetReached = nextMode === 'URA' ? uraReached : normalReached;
    setSelectedZone(Math.min(9, Math.floor((targetReached - 1) / 10)));
  };

  const range = ZONE_RANGES[selectedZone];
  const floors = Array.from({ length: range.end - range.start + 1 }, (_, i) =>
    getDungeonFloorInfo(range.start + i, mode)
  );

  return (
    <div className="w-full max-w-6xl mx-auto px-4 py-6 space-y-6">
      {/* Mode Switcher */}
      <div className="grid grid-cols-2 gap-3">
        <button
          type="button"
          onClick={() => handleSwitchMode('NORMAL')}
          className={`p-3.5 rounded-xl border text-left transition-all ${
            !isUra
              ? 'bg-gradient-to-r from-[#2c220f] to-[#1a1409] border-[#d4af57] shadow-lg'
              : 'bg-slate-900 border-slate-800 hover:border-slate-700'
          }`}
        >
          <div className="flex items-center justify-between gap-2">
            <span className="font-black text-sm text-[#f5df9e] flex items-center gap-1.5">
              <Castle className="w-4 h-4" /> 表ダンジョン（通常）
            </span>
            <span className="text-[11px] font-mono text-amber-300">{normalReached}/100F</span>
          </div>
          <div className="text-[10px] text-stone-300 mt-1">
            100F制覇報酬: <strong className="text-cyan-300">魔の双剣・テンペスト</strong>
          </div>
        </button>

        <button
          type="button"
          onClick={() => handleSwitchMode('URA')}
          className={`p-3.5 rounded-xl border text-left transition-all ${
            isUra
              ? 'bg-gradient-to-r from-[#340712] via-[#1b0624] to-[#0a0410] border-rose-500 shadow-lg shadow-rose-950/60'
              : 'bg-slate-900 border-slate-800 hover:border-rose-500/40'
          }`}
        >
          <div className="flex items-center justify-between gap-2">
            <span className="font-black text-sm text-rose-300 flex items-center gap-1.5">
              <Flame className="w-4 h-4" /> 裏ダンジョン（敵5倍）
            </span>
            <span className="text-[11px] font-mono text-rose-300">裏{uraReached}/100F</span>
          </div>
          <div className="text-[10px] text-rose-200/80 mt-1">
            裏100F制覇報酬: <strong className="text-yellow-300">6ちゃんソード (ATK 5000)</strong>
          </div>
        </button>
      </div>

      {/* Header Banner */}
      <div
        className={`rounded-2xl p-6 sm:p-7 space-y-4 border ${
          isUra
            ? 'bg-gradient-to-br from-[#23050d] via-[#12041c] to-black border-rose-500/70 shadow-2xl shadow-rose-950/40'
            : 'royal-surface'
        }`}
      >
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-2">
            <div className={`flex items-center gap-2 text-xs font-bold tracking-[0.2em] ${isUra ? 'text-rose-400' : 'text-[#dfbc67]'}`}>
              {isUra ? <Flame className="w-4 h-4" /> : <Castle className="w-4 h-4" />}
              <span>{isUra ? 'ABYSS URA DUNGEON · ENEMY ×5' : 'ENDLESS TOWER · 100 FLOORS'}</span>
            </div>
            <h1 className={`text-2xl sm:text-3xl font-black font-serif ${isUra ? 'text-rose-200' : 'royal-text-gold'}`}>
              {isUra ? '裏・深淵百層ダンジョン' : '深淵百層ダンジョン'}
            </h1>
            <p className="text-xs sm:text-sm text-stone-300 leading-relaxed max-w-2xl">
              {isUra
                ? '通常ダンジョンの5倍の強さを誇る禁忌の迷宮。報酬は3倍となり、最深部「裏100F」を制した者にはダンジョン限定武器「6ちゃんソード（ATK 5000 / INF）」が授けられます！'
                : '1階から最深部100階まで敵がどんどん強くなる試練の迷宮。最上層100階を制覇すると限定武器「魔の双剣・テンペスト（INF）」を入手できます！'}
            </p>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            {/* Featured 100F weapon showcase */}
            <div
              className={`rounded-xl px-3.5 py-2.5 border flex items-center gap-2.5 ${
                isUra ? 'bg-black/75 border-rose-500/60' : 'bg-black/70 border-[#c9a44c]/45'
              }`}
            >
              <SwordVisual
                weaponName={isUra ? '6ちゃんソード' : '魔の双剣・テンペスト'}
                weaponType={isUra ? 'LONGSWORD' : 'DUAL_MAGIC'}
                element={isUra ? 'DRAGON' : 'THUNDER'}
                rarity="INFINITY"
                size="md"
              />
              <div className="text-left">
                <div className="text-[10px] font-bold text-amber-300 flex items-center gap-1">
                  <Sparkles className="w-3 h-3" /> {isUra ? '裏100F限定報酬' : '100F制覇報酬'}
                </div>
                <div className="text-xs font-black text-white">
                  {isUra ? '6ちゃんソード' : '魔の双剣・テンペスト'}
                </div>
                <div className="text-[10px] font-mono text-rose-300 font-bold">
                  {isUra ? 'ATK 5,000 / INF' : 'ATK 1,950 / INF'}
                </div>
              </div>
            </div>

            <div className={`rounded-xl px-4 py-3 text-center border ${isUra ? 'bg-black/75 border-rose-500/50' : 'bg-black/70 border-[#c9a44c]/45'}`}>
              <div className={`text-[10px] tracking-widest ${isUra ? 'text-rose-300' : 'text-[#d4af57]'}`}>到達階層</div>
              <div className={`text-2xl font-black font-mono tabular-nums ${isUra ? 'text-rose-200' : 'royal-text-gold'}`}>
                {isUra ? `裏${reached}` : reached}<span className="text-xs text-stone-400 ml-1">/100F</span>
              </div>
            </div>
          </div>
        </div>

        {/* Progress Bar */}
        <div className="space-y-1">
          <div className={`w-full h-2.5 rounded-full bg-stone-950 border overflow-hidden ${isUra ? 'border-rose-500/40' : 'border-[#c9a44c]/30'}`}>
            <div
              className={`h-full transition-all duration-500 ${
                isUra
                  ? 'bg-gradient-to-r from-purple-700 via-rose-500 to-yellow-400'
                  : 'bg-gradient-to-r from-amber-600 via-[#d4af57] to-rose-500'
              }`}
              style={{ width: `${(reached / DUNGEON_MAX_FLOOR) * 100}%` }}
            />
          </div>
          <div className="flex justify-between text-[10px] font-mono text-stone-400">
            <span>{isUra ? '裏1F 漆黒の石廊' : '1F 試練の石廊'}</span>
            <button
              type="button"
              onClick={() => {
                sound.playClick();
                onStartFloor(reached, mode);
              }}
              className={`font-bold hover:underline ${isUra ? 'text-rose-300' : 'text-[#f5df9e]'}`}
            >
              最新階層 {isUra ? `裏${reached}F` : `${reached}F`} へすぐ挑戦 →
            </button>
            <span className="text-rose-400 font-bold">{isUra ? '裏100F 6ちゃんソード' : '100F テンペスト'}</span>
          </div>
        </div>
      </div>

      {/* Zone Tabs */}
      <div className="flex items-center gap-2 overflow-x-auto pb-2 no-scrollbar">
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
              className={`px-3.5 py-2 rounded-lg text-xs font-mono font-bold whitespace-nowrap border transition-all flex items-center gap-1.5 shrink-0 ${
                active
                  ? isUra
                    ? 'bg-rose-600 text-white border-rose-300'
                    : 'bg-[#c9a44c] text-stone-950 border-[#f5e3b0]'
                  : isUnlockedZone
                  ? 'bg-stone-900 text-stone-200 border-stone-800 hover:border-[#c9a44c]/50'
                  : 'bg-stone-950 text-stone-500 border-stone-900'
              }`}
            >
              {!isUnlockedZone && <Lock className="w-3 h-3" />}
              <span>{isUra ? `裏${z.label}` : z.label}</span>
            </button>
          );
        })}
      </div>

      {/* 10-Floor Continuous Battle Launch Bar */}
      <div
        className={`rounded-xl p-4 border flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
          isUra
            ? 'bg-gradient-to-r from-[#2c0814] to-[#130616] border-rose-500/60'
            : 'bg-gradient-to-r from-[#241b0c] to-[#120f0b] border-[#d4af57]/60'
        }`}
      >
        <div className="space-y-0.5">
          <div className={`text-sm font-black ${isUra ? 'text-rose-200' : 'text-[#f5df9e]'}`}>
            {isUra ? `裏${range.label}` : range.label} 連続バトル（全10階層）
          </div>
          <div className="text-[11px] text-stone-300">
            勝利すると自動で次の階層へ進行します。{isUra ? `裏${range.end}F` : `${range.end}F`}突破で「ランダム報酬（黄金・竜晶石・希少素材・確率で武具/スキル）」を獲得！
          </div>
        </div>
        <button
          type="button"
          disabled={reached < range.start}
          onClick={() => {
            sound.playClick();
            onStartFloor(range.start, mode);
          }}
          className={`px-5 py-2.5 rounded-xl text-xs font-black flex items-center justify-center gap-1.5 shrink-0 transition-all ${
            reached < range.start
              ? 'bg-stone-900 text-stone-500 border border-stone-800 cursor-not-allowed'
              : isUra
              ? 'bg-gradient-to-r from-rose-600 to-amber-500 hover:from-rose-500 hover:to-amber-400 text-white shadow-lg'
              : 'bg-gradient-to-b from-[#eed489] to-[#b58d34] hover:from-[#f8e3a4] text-stone-950 shadow-lg'
          }`}
        >
          <Swords className="w-4 h-4" />
          <span>{reached < range.start ? '未解放' : `${isUra ? `裏${range.start}F` : `${range.start}F`}から10連戦開始`}</span>
        </button>
      </div>

      {/* Floor Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        {floors.map(info => {
          const isUnlocked = info.floor <= reached;
          const isCleared = info.floor < reached;
          const isCurrent = info.floor === reached;

          return (
            <div
              key={`${mode}_${info.floor}`}
              className={`rounded-xl p-4 border transition-all flex flex-col justify-between gap-3 ${
                info.isFinalBoss
                  ? 'bg-gradient-to-br from-[#2a0710] via-[#130618] to-black border-rose-500 shadow-lg shadow-rose-950/60'
                  : info.isBossFloor
                  ? isUra
                    ? 'bg-gradient-to-br from-[#240717] via-[#120412] to-black border-rose-400/75'
                    : 'bg-gradient-to-br from-[#1f160d] via-[#110d0a] to-black border-[#d4af57]/80'
                  : isCurrent
                  ? isUra ? 'bg-rose-950/25 border-rose-400/70' : 'bg-slate-900 border-amber-400/70'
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
                          ? isUra ? 'bg-purple-600 text-white' : 'bg-[#c9a44c] text-stone-950'
                          : isUra ? 'bg-rose-950 text-rose-200 border border-rose-700/50' : 'bg-slate-800 text-amber-300'
                      }`}
                    >
                      {isUra ? `裏${info.floor}F` : `${info.floor}F`}
                    </span>
                    <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-black/50 border border-slate-700 text-slate-300">
                      {info.enemyRarity === 'INFINITY' ? 'INF' : info.enemyRarity}
                    </span>
                    {info.isFinalBoss && (
                      <span className="text-[10px] font-black text-yellow-300 flex items-center gap-1">
                        <Sparkles className="w-3 h-3" /> 限定武器: {info.rewardWeaponName}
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
                    onStartFloor(info.floor, mode);
                  }}
                  className={`px-4 py-2 rounded-lg text-xs font-black flex items-center gap-1.5 shrink-0 transition-all ${
                    !isUnlocked
                      ? 'bg-slate-900 text-slate-600 border border-slate-800 cursor-not-allowed'
                      : info.isFinalBoss || isUra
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
