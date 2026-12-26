import React, { useState, useRef } from 'react';
import { HunterState } from '../types/game';
import { GoldCoinIcon, DragonGemIcon } from './CurrencyHud';
import { CasinoCurrency } from './CasinoSlotGame';
import { sound } from '../utils/audio';

interface CasinoRouletteGameProps {
  hunter: HunterState;
  onUpdateHunter: (updated: Partial<HunterState>) => void;
  onRecordResult: (currency: CasinoCurrency, netDelta: number) => void;
  onRecordWin?: () => void;
  onCasinoBlessing: (payload: {
    itemType: 'CASINO_GOLD' | 'CASINO_GEMS';
    amount: number;
    gameName: string;
    multiplier?: number;
  }) => void;
}

type RouletteSlot = {
  num: number;
  color: 'GREEN' | 'RED' | 'BLACK';
};

const WHEEL_SLOTS: RouletteSlot[] = [
  { num: 0, color: 'GREEN' },
  { num: 1, color: 'RED' },
  { num: 2, color: 'BLACK' },
  { num: 3, color: 'RED' },
  { num: 4, color: 'BLACK' },
  { num: 5, color: 'RED' },
  { num: 6, color: 'BLACK' },
  { num: 7, color: 'RED' },
  { num: 8, color: 'BLACK' },
  { num: 9, color: 'RED' },
  { num: 10, color: 'BLACK' },
  { num: 11, color: 'RED' },
  { num: 12, color: 'BLACK' },
  { num: 13, color: 'RED' },
  { num: 14, color: 'BLACK' },
];

type BetTarget =
  | { kind: 'COLOR'; value: 'RED' | 'BLACK' | 'GREEN'; label: string; mult: number }
  | { kind: 'PARITY'; value: 'ODD' | 'EVEN'; label: string; mult: number }
  | { kind: 'NUMBER'; value: number; label: string; mult: number };

const PRESET_BETS: Record<CasinoCurrency, number[]> = {
  GOLD: [500, 1000, 5000, 10000, 50000],
  GEMS: [20, 50, 100, 300, 500],
};

export const CasinoRouletteGame: React.FC<CasinoRouletteGameProps> = ({
  hunter,
  onUpdateHunter,
  onRecordResult,
  onRecordWin,
  onCasinoBlessing,
}) => {
  const [currency, setCurrency] = useState<CasinoCurrency>('GOLD');
  const [bet, setBet] = useState<number>(1000);
  const [target, setTarget] = useState<BetTarget>({ kind: 'COLOR', value: 'RED', label: '赤 (×2)', mult: 2 });
  const [spinning, setSpinning] = useState(false);
  const [rotationDeg, setRotationDeg] = useState(0);
  const [lastResult, setLastResult] = useState<{ slot: RouletteSlot; won: boolean; payout: number; betUsed: number; currency: CasinoCurrency } | null>(null);
  const [history, setHistory] = useState<RouletteSlot[]>([]);
  const [error, setError] = useState<string | null>(null);
  const timerRef = useRef<number | null>(null);

  const balance = currency === 'GOLD' ? hunter.gold : hunter.gems;

  const isTargetMatch = (slot: RouletteSlot, t: BetTarget): boolean => {
    if (t.kind === 'COLOR') return slot.color === t.value;
    if (t.kind === 'PARITY') {
      if (slot.num === 0) return false;
      return t.value === 'ODD' ? slot.num % 2 === 1 : slot.num % 2 === 0;
    }
    return slot.num === t.value;
  };

  const handleSpin = () => {
    if (spinning) return;
    if (bet <= 0 || balance < bet) {
      setError(currency === 'GOLD' ? 'ゴールドが不足しています。' : '竜晶石が不足しています。');
      return;
    }
    setError(null);
    setSpinning(true);
    setLastResult(null);
    sound.playSlash(false);

    const wager = bet;
    const wagerCurrency = currency;
    const startGold = hunter.gold;
    const startGems = hunter.gems;

    // Deduct upfront
    onUpdateHunter(
      wagerCurrency === 'GOLD'
        ? { gold: startGold - wager }
        : { gems: startGems - wager }
    );

    const pickedIdx = Math.floor(Math.random() * WHEEL_SLOTS.length);
    const winningSlot = WHEEL_SLOTS[pickedIdx];
    const sliceDeg = 360 / WHEEL_SLOTS.length;
    const targetMod = (360 - pickedIdx * sliceDeg) % 360;
    setRotationDeg(prev => prev + 360 * 5 + ((targetMod - (prev % 360) + 360) % 360));

    if (timerRef.current) window.clearTimeout(timerRef.current);
    timerRef.current = window.setTimeout(() => {
      const won = isTargetMatch(winningSlot, target);
      const payout = won ? Math.floor(wager * target.mult) : 0;

      if (won) {
        sound.playFanfare();
        onUpdateHunter(
          wagerCurrency === 'GOLD'
            ? { gold: startGold - wager + payout }
            : { gems: startGems - wager + payout }
        );
        onRecordResult(wagerCurrency, payout - wager);
        onRecordWin?.();

        if ((wagerCurrency === 'GOLD' && payout >= 10000) || (wagerCurrency === 'GEMS' && payout >= 300) || target.mult >= 14) {
          onCasinoBlessing({
            itemType: wagerCurrency === 'GOLD' ? 'CASINO_GOLD' : 'CASINO_GEMS',
            amount: payout,
            gameName: '大富豪の輪（ルーレット）',
            multiplier: target.mult,
          });
        }
      } else {
        sound.playClick();
        onRecordResult(wagerCurrency, -wager);
      }

      setHistory(prev => [winningSlot, ...prev.slice(0, 9)]);
      setLastResult({ slot: winningSlot, won, payout, betUsed: wager, currency: wagerCurrency });
      setSpinning(false);
    }, 2200);
  };

  return (
    <div className="rounded-2xl p-5 sm:p-6 bg-gradient-to-b from-[#17120c] via-[#100c0b] to-[#080707] border-2 border-[#c9a44c]/55 shadow-2xl space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#c9a44c]/25 pb-4">
        <div>
          <div className="text-[11px] font-bold tracking-[0.2em] text-amber-300">WHEEL OF MAGNATE</div>
          <h2 className="text-xl sm:text-2xl font-black font-serif royal-text-gold">大富豪の輪（ルーレット）</h2>
          <p className="text-xs text-stone-400">赤・黒・奇数・偶数は×2倍、緑の0番または一点予想的中で×14倍！</p>
        </div>

        {/* History pills */}
        {history.length > 0 && (
          <div className="flex items-center gap-1.5 flex-wrap">
            <span className="text-[10px] text-stone-400 mr-1">出目履歴:</span>
            {history.map((s, i) => (
              <span
                key={i}
                className={`w-6 h-6 rounded-full text-[11px] font-mono font-black flex items-center justify-center border ${
                  s.color === 'GREEN'
                    ? 'bg-emerald-600 text-white border-emerald-300'
                    : s.color === 'RED'
                    ? 'bg-rose-600 text-white border-rose-300'
                    : 'bg-stone-900 text-stone-100 border-stone-500'
                }`}
              >
                {s.num}
              </span>
            ))}
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
        {/* Animated Wheel */}
        <div className="lg:col-span-5 flex flex-col items-center justify-center gap-4">
          <div className="relative w-56 h-56 sm:w-64 sm:h-64 flex items-center justify-center">
            {/* Pointer */}
            <div className="absolute -top-2 z-20 w-0 h-0 border-l-[10px] border-r-[10px] border-t-[18px] border-l-transparent border-r-transparent border-t-amber-300 drop-shadow-[0_0_8px_rgba(251,191,36,0.9)]" />
            <div
              className="w-full h-full rounded-full border-4 border-[#d4af57] shadow-[0_0_30px_rgba(212,175,87,0.3)] relative overflow-hidden"
              style={{
                transform: `rotate(${rotationDeg}deg)`,
                transition: spinning ? 'transform 2.1s cubic-bezier(0.15, 0.85, 0.25, 1)' : 'none',
                background:
                  'conic-gradient(#059669 0deg 24deg, #dc2626 24deg 48deg, #18181b 48deg 72deg, #dc2626 72deg 96deg, #18181b 96deg 120deg, #dc2626 120deg 144deg, #18181b 144deg 168deg, #dc2626 168deg 192deg, #18181b 192deg 216deg, #dc2626 216deg 240deg, #18181b 240deg 264deg, #dc2626 264deg 288deg, #18181b 288deg 312deg, #dc2626 312deg 336deg, #18181b 336deg 360deg)',
              }}
            >
              {WHEEL_SLOTS.map((slot, idx) => {
                const angle = idx * (360 / WHEEL_SLOTS.length) + 12;
                return (
                  <div
                    key={slot.num}
                    className="absolute left-1/2 top-1/2 text-[11px] font-mono font-black text-white origin-center"
                    style={{
                      transform: `translate(-50%, -50%) rotate(${angle}deg) translateY(-92px)`,
                    }}
                  >
                    {slot.num}
                  </div>
                );
              })}
              <div className="absolute inset-0 m-auto w-20 h-20 rounded-full bg-gradient-to-br from-[#2a2112] to-black border-2 border-[#d4af57] flex items-center justify-center">
                <span className="font-serif font-black text-xs text-amber-300">ROYAL</span>
              </div>
            </div>
          </div>

          {lastResult && (
            <div
              className={`w-full rounded-xl p-3 text-center border ${
                lastResult.won
                  ? 'bg-emerald-950/60 border-emerald-400/70 text-emerald-200'
                  : 'bg-slate-950 border-slate-800 text-stone-300'
              }`}
            >
              <div className="text-xs font-bold">
                出目: <strong className="font-mono text-base text-white">{lastResult.slot.num}</strong>（
                {lastResult.slot.color === 'GREEN' ? '緑' : lastResult.slot.color === 'RED' ? '赤' : '黒'}）
              </div>
              <div className="text-sm font-black mt-0.5">
                {lastResult.won
                  ? `的中！ +${lastResult.payout.toLocaleString()} ${lastResult.currency === 'GOLD' ? 'G' : '竜晶石'}`
                  : `ハズレ… (-${lastResult.betUsed.toLocaleString()} ${lastResult.currency === 'GOLD' ? 'G' : '竜晶石'})`}
              </div>
            </div>
          )}
        </div>

        {/* Betting Board */}
        <div className="lg:col-span-7 space-y-4">
          {/* Quick Bets */}
          <div className="space-y-1.5">
            <div className="text-[11px] font-bold text-stone-400">ベット対象を選択</div>
            <div className="grid grid-cols-3 sm:grid-cols-5 gap-2">
              {([
                { kind: 'COLOR', value: 'RED', label: '赤 (×2)', mult: 2, cls: 'bg-rose-900/50 border-rose-500/60 text-rose-100' },
                { kind: 'COLOR', value: 'BLACK', label: '黒 (×2)', mult: 2, cls: 'bg-stone-900 border-stone-500/60 text-stone-100' },
                { kind: 'PARITY', value: 'ODD', label: '奇数 (×2)', mult: 2, cls: 'bg-amber-900/40 border-amber-500/60 text-amber-100' },
                { kind: 'PARITY', value: 'EVEN', label: '偶数 (×2)', mult: 2, cls: 'bg-indigo-900/40 border-indigo-500/60 text-indigo-100' },
                { kind: 'COLOR', value: 'GREEN', label: '緑 0 (×14)', mult: 14, cls: 'bg-emerald-900/50 border-emerald-400/70 text-emerald-100' },
              ] as Array<BetTarget & { cls: string }>).map(opt => {
                const { cls, ...betTarget } = opt;
                const active = target.kind === opt.kind && target.value === opt.value;
                return (
                  <button
                    key={`${opt.kind}_${opt.value}`}
                    type="button"
                    onClick={() => { sound.playClick(); setTarget(betTarget); }}
                    className={`py-2.5 rounded-xl border text-xs font-black transition-all ${cls} ${
                      active ? 'ring-2 ring-amber-300 scale-[1.03]' : 'opacity-75 hover:opacity-100'
                    }`}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Exact Numbers 1..14 */}
          <div className="space-y-1.5">
            <div className="text-[11px] font-bold text-stone-400">数字一点予想（×14倍）</div>
            <div className="grid grid-cols-7 gap-1.5">
              {WHEEL_SLOTS.slice(1).map(s => {
                const active = target.kind === 'NUMBER' && target.value === s.num;
                return (
                  <button
                    key={s.num}
                    type="button"
                    onClick={() => { sound.playClick(); setTarget({ kind: 'NUMBER', value: s.num, label: `${s.num}番 (×14)`, mult: 14 }); }}
                    className={`py-2 rounded-lg font-mono font-black text-xs border transition-all ${
                      s.color === 'RED'
                        ? 'bg-rose-950/70 border-rose-500/50 text-rose-200'
                        : 'bg-stone-950 border-stone-700 text-stone-200'
                    } ${active ? 'ring-2 ring-amber-300 bg-amber-500/30 text-white' : 'hover:border-amber-400/60'}`}
                  >
                    {s.num}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Currency & Bet Amount */}
          <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 pt-2 border-t border-stone-800 items-end">
            <div className="sm:col-span-4 space-y-1">
              <div className="text-[10px] text-stone-400 font-bold">通貨</div>
              <div className="grid grid-cols-2 gap-1 p-1 rounded-lg bg-black border border-stone-800">
                <button
                  type="button"
                  onClick={() => { sound.playClick(); setCurrency('GOLD'); setBet(PRESET_BETS.GOLD[1]); }}
                  className={`py-1.5 rounded text-xs font-bold flex items-center justify-center gap-1 ${
                    currency === 'GOLD' ? 'bg-amber-400 text-stone-950' : 'text-stone-400'
                  }`}
                >
                  <GoldCoinIcon className="w-3.5 h-3.5" /> G
                </button>
                <button
                  type="button"
                  onClick={() => { sound.playClick(); setCurrency('GEMS'); setBet(PRESET_BETS.GEMS[1]); }}
                  className={`py-1.5 rounded text-xs font-bold flex items-center justify-center gap-1 ${
                    currency === 'GEMS' ? 'bg-cyan-400 text-stone-950' : 'text-stone-400'
                  }`}
                >
                  <DragonGemIcon className="w-3.5 h-3.5" /> 晶
                </button>
              </div>
            </div>

            <div className="sm:col-span-8 space-y-1">
              <div className="flex justify-between text-[10px] text-stone-400">
                <span>選択中: <strong className="text-amber-300">{target.label}</strong></span>
                <span className="font-mono">所持: {balance.toLocaleString()}</span>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {PRESET_BETS[currency].map(val => (
                  <button
                    key={val}
                    type="button"
                    onClick={() => { sound.playClick(); setBet(val); }}
                    className={`px-2.5 py-1.5 rounded-lg font-mono text-xs font-bold border ${
                      bet === val ? 'bg-amber-400/20 border-amber-300 text-amber-200' : 'bg-stone-950 border-stone-800 text-stone-300'
                    }`}
                  >
                    {val.toLocaleString()}
                  </button>
                ))}
                <button
                  type="button"
                  disabled={balance <= 0}
                  onClick={() => { sound.playSlash(true); setBet(Math.max(1, balance)); }}
                  className={`px-2.5 py-1.5 rounded-lg text-xs font-black border ${
                    balance <= 0
                      ? 'bg-stone-900 border-stone-800 text-stone-600'
                      : bet === balance
                      ? 'bg-rose-600 border-yellow-200 text-white'
                      : 'bg-rose-950/70 border-rose-500/70 text-rose-200'
                  }`}
                >
                  全額
                </button>
              </div>
            </div>
          </div>

          {error && <div className="text-xs font-bold text-rose-400">{error}</div>}

          <button
            type="button"
            disabled={spinning || bet <= 0 || balance < bet}
            onClick={handleSpin}
            className={`w-full py-3.5 rounded-xl font-black text-sm border shadow-lg transition-all ${
              spinning || bet <= 0 || balance < bet
                ? 'bg-stone-800 border-stone-700 text-stone-500 cursor-not-allowed'
                : 'bg-gradient-to-b from-[#eed489] to-[#b58d34] hover:from-[#f8e3a4] text-stone-950 border-[#fae7b0]'
            }`}
          >
            {spinning
              ? 'ルーレット回転中…'
              : `回す！ (${bet.toLocaleString()} ${currency === 'GOLD' ? 'G' : '晶'} → 予想払戻 ${Math.floor(bet * target.mult).toLocaleString()})`}
          </button>
        </div>
      </div>
    </div>
  );
};
