import React, { useState } from 'react';
import { HunterState } from '../types/game';
import { GoldCoinIcon, DragonGemIcon } from './CurrencyHud';
import { CasinoSlotGame, CasinoCurrency } from './CasinoSlotGame';
import { CasinoArenaGame } from './CasinoArenaGame';
import { sound } from '../utils/audio';

import { ArenaApiResponse } from '../data/arenaData';

interface CasinoViewProps {
  hunter: HunterState;
  arenaLiveData?: ArenaApiResponse | null;
  onUpdateHunter: (updated: Partial<HunterState>) => void;
  onRecordWin?: () => void;
  onCasinoBlessing: (payload: {
    itemType: 'CASINO_GOLD' | 'CASINO_GEMS';
    amount: number;
    gameName: string;
    multiplier?: number;
  }) => void;
}

export const CasinoView: React.FC<CasinoViewProps> = ({
  hunter,
  arenaLiveData,
  onUpdateHunter,
  onRecordWin,
  onCasinoBlessing,
}) => {
  const [gameTab, setGameTab] = useState<'SLOT' | 'ARENA'>('SLOT');
  const [sessionProfitGold, setSessionProfitGold] = useState<number>(0);
  const [sessionProfitGems, setSessionProfitGems] = useState<number>(0);

  const handleRecordResult = (currency: CasinoCurrency, netDelta: number) => {
    if (currency === 'GOLD') {
      setSessionProfitGold(p => p + netDelta);
    } else {
      setSessionProfitGems(p => p + netDelta);
    }
  };

  return (
    <div className="w-full max-w-6xl mx-auto px-4 py-6 space-y-5">
      {/* Header */}
      <div className="royal-surface rounded-2xl p-5 sm:p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2 text-xs font-bold tracking-[0.2em] text-[#dfbc67]">
            <span className="material-symbols-outlined text-[18px]">casino</span>
            <span>ROYAL DRAGON CASINO</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-black font-serif royal-text-gold">竜都カジノ</h1>
          <p className="text-xs text-stone-300">
            ゴールドまたは竜晶石を賭けて、黄金スロットとモンスター闘技場に挑戦しましょう。大勝利は「祝福の報告」へ自動投稿されます。
          </p>
        </div>

        {/* Balance + Session Summary */}
        <div className="flex flex-wrap items-center gap-3 shrink-0">
          <div className="rounded-xl bg-black/70 border border-amber-500/40 px-3.5 py-2">
            <div className="text-[10px] text-stone-400">所持ゴールド</div>
            <div className="text-sm font-mono font-black text-amber-300 flex items-center gap-1 tabular-nums">
              <GoldCoinIcon className="w-4 h-4" />
              {hunter.gold.toLocaleString()} G
            </div>
            <div className={`text-[10px] font-mono tabular-nums ${sessionProfitGold >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
              収支: {sessionProfitGold >= 0 ? '+' : ''}{sessionProfitGold.toLocaleString()} G
            </div>
          </div>

          <div className="rounded-xl bg-black/70 border border-cyan-500/40 px-3.5 py-2">
            <div className="text-[10px] text-stone-400">所持竜晶石</div>
            <div className="text-sm font-mono font-black text-cyan-300 flex items-center gap-1 tabular-nums">
              <DragonGemIcon className="w-4 h-4" />
              {hunter.gems.toLocaleString()}
            </div>
            <div className={`text-[10px] font-mono tabular-nums ${sessionProfitGems >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
              収支: {sessionProfitGems >= 0 ? '+' : ''}{sessionProfitGems.toLocaleString()} 晶
            </div>
          </div>
        </div>
      </div>

      {/* Game Switcher */}
      <div className="grid grid-cols-2 gap-3">
        <button
          type="button"
          onClick={() => {
            sound.playClick();
            setGameTab('SLOT');
          }}
          className={`p-3.5 rounded-xl border text-left transition-all flex items-center gap-3 ${
            gameTab === 'SLOT'
              ? 'bg-gradient-to-r from-[#2c210e] to-[#1a130b] border-[#d4af57] shadow-lg'
              : 'bg-slate-900 border-slate-800 hover:border-slate-700'
          }`}
        >
          <span className={`material-symbols-outlined text-2xl ${gameTab === 'SLOT' ? 'text-amber-300' : 'text-stone-400'}`}>
            casino
          </span>
          <div>
            <div className="text-sm font-black text-[#f5df9e]">スロット</div>
            <div className="text-[11px] text-stone-400">5ライン・最大×50倍ジャックポット</div>
          </div>
        </button>

        <button
          type="button"
          onClick={() => {
            sound.playClick();
            setGameTab('ARENA');
          }}
          className={`p-3.5 rounded-xl border text-left transition-all flex items-center gap-3 ${
            gameTab === 'ARENA'
              ? 'bg-gradient-to-r from-[#2d1216] to-[#170c0f] border-rose-500/80 shadow-lg'
              : 'bg-slate-900 border-slate-800 hover:border-slate-700'
          }`}
        >
          <span className={`material-symbols-outlined text-2xl ${gameTab === 'ARENA' ? 'text-rose-300' : 'text-stone-400'}`}>
            stadium
          </span>
          <div>
            <div className="text-sm font-black text-rose-200">モンスター闘技場</div>
            <div className="text-[11px] text-stone-400">4体トーナメント観戦・変動オッズ</div>
          </div>
        </button>
      </div>

      {/* Active Game */}
      {gameTab === 'SLOT' ? (
        <CasinoSlotGame
          hunter={hunter}
          onUpdateHunter={onUpdateHunter}
          onRecordResult={handleRecordResult}
          onRecordWin={onRecordWin}
          onCasinoBlessing={onCasinoBlessing}
        />
      ) : (
        <CasinoArenaGame
          hunter={hunter}
          arenaLiveData={arenaLiveData}
          onUpdateHunter={onUpdateHunter}
          onRecordResult={handleRecordResult}
          onRecordWin={onRecordWin}
          onCasinoBlessing={onCasinoBlessing}
        />
      )}
    </div>
  );
};
