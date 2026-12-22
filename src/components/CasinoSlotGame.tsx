import React, { useCallback, useEffect, useRef, useState } from 'react';
import { HunterState } from '../types/game';
import { GoldCoinIcon, DragonGemIcon } from './CurrencyHud';
import { sound } from '../utils/audio';

export type CasinoCurrency = 'GOLD' | 'GEMS';

interface CasinoSlotGameProps {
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

type SymbolId = 'SEVEN' | 'CRYSTAL' | 'CROWN' | 'DRAGON' | 'SWORD' | 'SHIELD' | 'HERB';

interface SlotSymbol {
  id: SymbolId;
  label: string;
  icon: string;
  weight: number;
  payout3: number;
  colorClass: string;
  bgClass: string;
  borderClass: string;
  glowClass?: string;
}

const SYMBOLS: SlotSymbol[] = [
  {
    id: 'SEVEN',
    label: '竜王7',
    icon: '7',
    weight: 4,
    payout3: 50,
    colorClass: 'text-amber-300',
    bgClass: 'from-amber-950 via-red-950 to-amber-900',
    borderClass: 'border-amber-400/80',
    glowClass: 'shadow-[0_0_24px_rgba(251,191,36,0.55)]',
  },
  {
    id: 'CRYSTAL',
    label: '竜晶石',
    icon: 'diamond',
    weight: 6,
    payout3: 25,
    colorClass: 'text-cyan-300',
    bgClass: 'from-cyan-950 via-slate-900 to-indigo-950',
    borderClass: 'border-cyan-400/75',
    glowClass: 'shadow-[0_0_18px_rgba(34,211,238,0.45)]',
  },
  {
    id: 'CROWN',
    label: '王冠',
    icon: 'crown',
    weight: 8,
    payout3: 15,
    colorClass: 'text-yellow-300',
    bgClass: 'from-yellow-950 via-stone-900 to-amber-950',
    borderClass: 'border-yellow-500/70',
  },
  {
    id: 'DRAGON',
    label: '炎竜',
    icon: 'local_fire_department',
    weight: 11,
    payout3: 10,
    colorClass: 'text-rose-400',
    bgClass: 'from-rose-950 via-stone-950 to-orange-950',
    borderClass: 'border-rose-500/60',
  },
  {
    id: 'SWORD',
    label: '双剣',
    icon: 'swords',
    weight: 14,
    payout3: 6,
    colorClass: 'text-violet-300',
    bgClass: 'from-violet-950 via-slate-900 to-slate-950',
    borderClass: 'border-violet-400/50',
  },
  {
    id: 'SHIELD',
    label: '竜盾',
    icon: 'shield',
    weight: 17,
    payout3: 4,
    colorClass: 'text-slate-200',
    bgClass: 'from-slate-800 via-slate-900 to-slate-950',
    borderClass: 'border-slate-500/50',
  },
  {
    id: 'HERB',
    label: '薬草',
    icon: 'eco',
    weight: 20,
    payout3: 2.5,
    colorClass: 'text-emerald-300',
    bgClass: 'from-emerald-950 via-slate-900 to-teal-950',
    borderClass: 'border-emerald-500/50',
  },
];

const SYMBOL_MAP = Object.fromEntries(SYMBOLS.map(s => [s.id, s])) as Record<SymbolId, SlotSymbol>;
const TOTAL_WEIGHT = SYMBOLS.reduce((acc, s) => acc + s.weight, 0);

// 5 paylines as [rowForCol0, rowForCol1, rowForCol2]
const PAYLINES: Array<{ name: string; coords: [number, number, number]; stroke: string }> = [
  { name: '中段', coords: [1, 1, 1], stroke: '#fbbf24' },
  { name: '上段', coords: [0, 0, 0], stroke: '#38bdf8' },
  { name: '下段', coords: [2, 2, 2], stroke: '#fb7185' },
  { name: '斜め↘', coords: [0, 1, 2], stroke: '#c084fc' },
  { name: '斜め↗', coords: [2, 1, 0], stroke: '#34d399' },
];

const LINE_Y_PCT = [16.66, 50, 83.33];

const BET_PRESETS: Record<CasinoCurrency, number[]> = {
  GOLD: [100, 500, 1000, 5000, 10000, 50000],
  GEMS: [10, 50, 100, 300, 500, 1000],
};

function rollSymbol(): SymbolId {
  let r = Math.random() * TOTAL_WEIGHT;
  for (const s of SYMBOLS) {
    r -= s.weight;
    if (r <= 0) return s.id;
  }
  return 'HERB';
}

function generateGrid(): SymbolId[][] {
  return [
    [rollSymbol(), rollSymbol(), rollSymbol()],
    [rollSymbol(), rollSymbol(), rollSymbol()],
    [rollSymbol(), rollSymbol(), rollSymbol()],
  ];
}

interface WinLineResult {
  lineIndex: number;
  name: string;
  symbol: SymbolId;
  multiplier: number;
  payout: number;
  isPair?: boolean;
}

interface SpinHistoryItem {
  id: number;
  currency: CasinoCurrency;
  bet: number;
  win: number;
  mult: number;
  label: string;
}

export const CasinoSlotGame: React.FC<CasinoSlotGameProps> = ({
  hunter,
  onUpdateHunter,
  onRecordResult,
  onRecordWin,
  onCasinoBlessing,
}) => {
  const [currency, setCurrency] = useState<CasinoCurrency>('GOLD');
  const [bet, setBet] = useState<number>(500);
  const [grid, setGrid] = useState<SymbolId[][]>([
    ['CROWN', 'DRAGON', 'SWORD'],
    ['SEVEN', 'SEVEN', 'SEVEN'],
    ['CRYSTAL', 'SHIELD', 'HERB'],
  ]);
  const [spinningCols, setSpinningCols] = useState<[boolean, boolean, boolean]>([false, false, false]);
  const [isSpinning, setIsSpinning] = useState<boolean>(false);
  const [autoSpin, setAutoSpin] = useState<boolean>(false);
  const [showPaytable, setShowPaytable] = useState<boolean>(false);
  const [winLines, setWinLines] = useState<WinLineResult[]>([]);
  const [lastWin, setLastWin] = useState<{ amount: number; mult: number; isJackpot: boolean; currency: CasinoCurrency } | null>(null);
  const [history, setHistory] = useState<SpinHistoryItem[]>([]);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const pendingGridRef = useRef<SymbolId[][]>(grid);
  const currentBetRef = useRef<{ amount: number; currency: CasinoCurrency }>({ amount: bet, currency });
  const timersRef = useRef<number[]>([]);
  const autoTimerRef = useRef<number | null>(null);
  const hunterRef = useRef<HunterState>(hunter);
  hunterRef.current = hunter;
  const spinCounterRef = useRef<number>(1);
  const settledRef = useRef<boolean>(true);
  const autoSpinRef = useRef<boolean>(autoSpin);
  autoSpinRef.current = autoSpin;

  const balance = currency === 'GOLD' ? hunter.gold : hunter.gems;

  const clearTimers = () => {
    timersRef.current.forEach(id => clearTimeout(id));
    timersRef.current = [];
  };

  useEffect(() => {
    return () => {
      clearTimers();
      if (autoTimerRef.current) clearTimeout(autoTimerRef.current);
    };
  }, []);

  const handleChangeCurrency = (next: CasinoCurrency) => {
    if (isSpinning) return;
    sound.playClick();
    setCurrency(next);
    setBet(BET_PRESETS[next][1]);
    setErrorMsg(null);
    setAutoSpin(false);
  };

  const settleSpin = useCallback((finalGrid: SymbolId[][]) => {
    if (settledRef.current) return;
    settledRef.current = true;
    clearTimers();

    const { amount: wager, currency: cur } = currentBetRef.current;
    const wins: WinLineResult[] = [];

    PAYLINES.forEach((line, idx) => {
      const a = finalGrid[0][line.coords[0]];
      const b = finalGrid[1][line.coords[1]];
      const c = finalGrid[2][line.coords[2]];

      if (a === b && b === c) {
        const mult = SYMBOL_MAP[a].payout3;
        wins.push({
          lineIndex: idx,
          name: line.name,
          symbol: a,
          multiplier: mult,
          payout: Math.floor(wager * mult),
        });
      } else if (idx === 0) {
        // Center line 2-of-a-kind bonus for top 3 symbols
        const counts = new Map<SymbolId, number>();
        [a, b, c].forEach(s => counts.set(s, (counts.get(s) || 0) + 1));
        for (const [sym, cnt] of counts.entries()) {
          if (cnt === 2 && (sym === 'SEVEN' || sym === 'CRYSTAL' || sym === 'CROWN')) {
            const mult = sym === 'SEVEN' ? 2.5 : sym === 'CRYSTAL' ? 1.8 : 1.3;
            wins.push({
              lineIndex: idx,
              name: `${line.name}・2揃い`,
              symbol: sym,
              multiplier: mult,
              payout: Math.floor(wager * mult),
              isPair: true,
            });
            break;
          }
        }
      }
    });

    const totalWin = wins.reduce((sum, w) => sum + w.payout, 0);
    const totalMult = wager > 0 ? Number((totalWin / wager).toFixed(2)) : 0;
    const isJackpot = wins.some(w => !w.isPair && (w.symbol === 'SEVEN' || w.symbol === 'CRYSTAL')) || totalMult >= 25;

    setWinLines(wins);
    setSpinningCols([false, false, false]);
    setIsSpinning(false);

    if (totalWin > 0) {
      if (cur === 'GOLD') {
        onUpdateHunter({ gold: hunterRef.current.gold + totalWin });
      } else {
        onUpdateHunter({ gems: hunterRef.current.gems + totalWin });
      }
      onRecordResult(cur, totalWin - wager);
      onRecordWin?.();
      setLastWin({ amount: totalWin, mult: totalMult, isJackpot, currency: cur });
      if (isJackpot) {
        sound.playFanfare();
      } else {
        sound.playMagic('heal');
      }

      // Blessing report for big casino wins
      const isBigGold = cur === 'GOLD' && (totalWin >= 10000 || totalMult >= 15);
      const isBigGems = cur === 'GEMS' && (totalWin >= 300 || totalMult >= 15);
      if (isBigGold || isBigGems) {
        onCasinoBlessing({
          itemType: cur === 'GOLD' ? 'CASINO_GOLD' : 'CASINO_GEMS',
          amount: totalWin,
          gameName: 'スロット',
          multiplier: totalMult,
        });
      }
    } else {
      onRecordResult(cur, -wager);
      setLastWin(null);
    }

    setHistory(prev => [
      {
        id: spinCounterRef.current++,
        currency: cur,
        bet: wager,
        win: totalWin,
        mult: totalMult,
        label: totalWin > 0 ? (isJackpot ? '大当たり' : `${wins[0].name} ×${totalMult}`) : 'ハズレ',
      },
      ...prev.slice(0, 9),
    ]);
  }, [onCasinoBlessing, onRecordResult, onRecordWin, onUpdateHunter]);

  const stopReel = useCallback((col: 0 | 1 | 2) => {
    setSpinningCols(prev => {
      if (!prev[col]) return prev;
      sound.playSlash(col === 2);
      const next: [boolean, boolean, boolean] = [...prev] as [boolean, boolean, boolean];
      next[col] = false;
      setGrid(g => {
        const ng = g.map(r => [...r]);
        ng[col] = pendingGridRef.current[col];
        return ng;
      });
      if (!next[0] && !next[1] && !next[2]) {
        window.setTimeout(() => settleSpin(pendingGridRef.current), 60);
      }
      return next;
    });
  }, [settleSpin]);

  const startSpin = useCallback(() => {
    if (isSpinning) return;
    const avail = currency === 'GOLD' ? hunterRef.current.gold : hunterRef.current.gems;
    if (bet <= 0 || avail < bet) {
      setErrorMsg(currency === 'GOLD' ? 'ゴールドが不足しています。' : '竜晶石が不足しています。');
      setAutoSpin(false);
      return;
    }
    setErrorMsg(null);
    setWinLines([]);
    setLastWin(null);
    settledRef.current = false;
    currentBetRef.current = { amount: bet, currency };

    // Deduct wager immediately
    if (currency === 'GOLD') {
      onUpdateHunter({ gold: avail - bet });
    } else {
      onUpdateHunter({ gems: avail - bet });
    }

    sound.playClick();
    const targetGrid = generateGrid();
    pendingGridRef.current = targetGrid;
    setIsSpinning(true);
    setSpinningCols([true, true, true]);

    clearTimers();
    const delays = autoSpinRef.current ? [420, 720, 1020] : [700, 1180, 1680];
    delays.forEach((delay, idx) => {
      const id = window.setTimeout(() => {
        stopReel(idx as 0 | 1 | 2);
      }, delay);
      timersRef.current.push(id);
    });
  }, [bet, currency, isSpinning, onUpdateHunter, stopReel]);

  useEffect(() => {
    if (!autoSpin || isSpinning) return;
    const avail = currency === 'GOLD' ? hunter.gold : hunter.gems;
    if (avail < bet) {
      setAutoSpin(false);
      return;
    }
    autoTimerRef.current = window.setTimeout(() => {
      startSpin();
    }, lastWin ? 1100 : 550);
    return () => {
      if (autoTimerRef.current) clearTimeout(autoTimerRef.current);
    };
  }, [autoSpin, isSpinning, currency, hunter.gold, hunter.gems, bet, lastWin, startSpin]);

  return (
    <div className="space-y-5">
      {/* Main Cabinet */}
      <div className="relative rounded-2xl p-4 sm:p-6 bg-gradient-to-b from-[#1e150b] via-[#120d08] to-[#0a0806] border-2 border-[#c9a44c]/65 shadow-[0_24px_70px_rgba(0,0,0,0.75)] overflow-hidden">
        {/* Top Marquee */}
        <div className="flex flex-wrap items-center justify-between gap-3 pb-4 mb-5 border-b border-[#c9a44c]/30">
          <div>
            <div className="text-[11px] font-bold tracking-[0.2em] text-[#dfbc67]">DRAGON ROYAL SLOT</div>
            <h2 className="text-xl sm:text-2xl font-black font-serif royal-text-gold">竜王の黄金スロット</h2>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                sound.playClick();
                setShowPaytable(v => !v);
              }}
              className="px-3 py-1.5 rounded-lg bg-stone-900 hover:bg-stone-800 border border-[#c9a44c]/40 text-xs font-bold text-[#f3e4b8] flex items-center gap-1.5"
            >
              <span className="material-symbols-outlined text-[16px] text-[#dfbc67]">menu_book</span>
              <span>配当表</span>
            </button>
            <button
              type="button"
              onClick={() => {
                sound.playClick();
                setAutoSpin(v => !v);
              }}
              className={`px-3 py-1.5 rounded-lg border text-xs font-bold flex items-center gap-1.5 transition-colors ${
                autoSpin
                  ? 'bg-amber-400 text-stone-950 border-amber-200'
                  : 'bg-stone-900 hover:bg-stone-800 border-stone-700 text-stone-200'
              }`}
            >
              <span className="material-symbols-outlined text-[16px]">autorenew</span>
              <span>{autoSpin ? '自動 ON' : '自動スピン'}</span>
            </button>
          </div>
        </div>

        {/* Win Celebration Banner */}
        <div className="min-h-[48px] mb-4 flex items-center justify-center">
          {lastWin ? (
            <div
              className={`animate-win-pop px-5 py-2 rounded-xl border flex items-center gap-3 ${
                lastWin.isJackpot
                  ? 'bg-gradient-to-r from-amber-500/25 via-rose-500/25 to-cyan-500/25 border-amber-300 shadow-[0_0_28px_rgba(251,191,36,0.4)]'
                  : 'bg-emerald-950/70 border-emerald-400/60'
              }`}
            >
              <span className="material-symbols-outlined text-2xl text-amber-300">
                {lastWin.isJackpot ? 'workspace_premium' : 'celebration'}
              </span>
              <div className="text-center">
                <div className="text-[11px] font-bold text-amber-200 tracking-wider">
                  {lastWin.isJackpot ? 'JACKPOT 大当たり！' : `WIN · 配当 ×${lastWin.mult}`}
                </div>
                <div className="text-lg sm:text-xl font-black font-mono tabular-nums text-white flex items-center justify-center gap-1.5">
                  {lastWin.currency === 'GOLD' ? (
                    <GoldCoinIcon className="w-5 h-5" />
                  ) : (
                    <DragonGemIcon className="w-5 h-5" />
                  )}
                  +{lastWin.amount.toLocaleString()} {lastWin.currency === 'GOLD' ? 'G' : '竜晶石'}
                </div>
              </div>
            </div>
          ) : isSpinning ? (
            <div className="text-xs font-bold text-[#dfbc67] tracking-widest">リール回転中… ストップボタンで停止可能</div>
          ) : errorMsg ? (
            <div className="text-xs font-bold text-rose-400">{errorMsg}</div>
          ) : (
            <div className="text-xs text-stone-400">有効ライン: 5ライン（上・中・下・斜め2本） · 中段の竜王7・竜晶石・王冠は2揃いでも配当あり</div>
          )}
        </div>

        {/* 3x3 Reel Window */}
        <div className="relative max-w-2xl mx-auto p-3 sm:p-4 rounded-2xl bg-[#070605] border-2 border-[#d4af57]/75 shadow-[inset_0_12px_36px_rgba(0,0,0,0.9)]">
          {/* SVG Payline Highlights */}
          {winLines.length > 0 && (
            <svg
              viewBox="0 0 100 100"
              preserveAspectRatio="none"
              className="pointer-events-none absolute inset-3 sm:inset-4 w-[calc(100%-24px)] sm:w-[calc(100%-32px)] h-[calc(100%-24px)] sm:h-[calc(100%-32px)] z-20"
            >
              {winLines.map(wl => {
                const line = PAYLINES[wl.lineIndex];
                const pts = `16.66,${LINE_Y_PCT[line.coords[0]]} 50,${LINE_Y_PCT[line.coords[1]]} 83.33,${LINE_Y_PCT[line.coords[2]]}`;
                return (
                  <polyline
                    key={`${wl.lineIndex}_${wl.isPair ? 'p' : 'f'}`}
                    points={pts}
                    fill="none"
                    stroke={line.stroke}
                    strokeWidth="2.2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    opacity="0.9"
                  />
                );
              })}
            </svg>
          )}

          {/* Grid */}
          <div className="grid grid-cols-3 gap-2.5 sm:gap-4 relative z-10">
            {[0, 1, 2].map(col => {
              const colSpinning = spinningCols[col];
              return (
                <div
                  key={col}
                  role={colSpinning ? 'button' : undefined}
                  tabIndex={colSpinning ? 0 : undefined}
                  onClick={() => colSpinning && stopReel(col as 0 | 1 | 2)}
                  onKeyDown={(e) => {
                    if (colSpinning && (e.key === 'Enter' || e.key === ' ')) {
                      e.preventDefault();
                      stopReel(col as 0 | 1 | 2);
                    }
                  }}
                  title={colSpinning ? 'タップしてこのリールを止める' : undefined}
                  className={`flex flex-col gap-2 sm:gap-3 overflow-hidden rounded-xl bg-gradient-to-b from-stone-950 via-[#15110d] to-stone-950 border p-1.5 sm:p-2.5 transition-all ${
                    colSpinning
                      ? 'border-rose-400/70 cursor-pointer hover:border-amber-300'
                      : 'border-[#c9a44c]/25'
                  }`}
                >
                  {[0, 1, 2].map(row => {
                    const symId = grid[col][row];
                    const sym = SYMBOL_MAP[symId];
                    const isWinningCell = winLines.some(wl => PAYLINES[wl.lineIndex].coords[col] === row);
                    const isCenterRow = row === 1;
                    return (
                      <div
                        key={row}
                        className={`relative h-20 sm:h-24 rounded-xl bg-gradient-to-br border flex flex-col items-center justify-center transition-all duration-150 ${
                          sym.bgClass
                        } ${sym.borderClass} ${
                          isWinningCell
                            ? 'ring-2 ring-amber-300 scale-[1.03] shadow-[0_0_20px_rgba(251,191,36,0.55)]'
                            : isCenterRow && !isSpinning
                            ? 'brightness-110'
                            : 'opacity-90'
                        } ${sym.glowClass || ''} ${colSpinning ? 'animate-casino-spin blur-[1px]' : ''}`}
                      >
                        {sym.id === 'SEVEN' ? (
                          <span className="font-serif font-black text-4xl sm:text-5xl text-amber-300 drop-shadow-[0_2px_10px_rgba(251,191,36,0.85)] leading-none">
                            7
                          </span>
                        ) : (
                          <span className={`material-symbols-outlined text-4xl sm:text-[42px] ${sym.colorClass}`}>
                            {sym.icon}
                          </span>
                        )}
                        <span className="text-[10px] font-bold text-stone-200/90 mt-1 tracking-wide">{sym.label}</span>
                      </div>
                    );
                  })}
                </div>
              );
            })}
          </div>
        </div>

        {/* Manual Stop Buttons */}
        <div className="max-w-2xl mx-auto grid grid-cols-3 gap-2.5 sm:gap-4 mt-3">
          {([0, 1, 2] as const).map(col => (
            <button
              key={col}
              type="button"
              disabled={!spinningCols[col]}
              onClick={() => stopReel(col)}
              className={`py-2 rounded-lg text-xs font-black border transition-all ${
                spinningCols[col]
                  ? 'bg-gradient-to-b from-rose-500 to-rose-700 hover:from-rose-400 hover:to-rose-600 text-white border-rose-300 shadow-lg'
                  : 'bg-stone-900/70 text-stone-500 border-stone-800 cursor-not-allowed'
              }`}
            >
              {spinningCols[col] ? `STOP ${col + 1}` : `REEL ${col + 1}`}
            </button>
          ))}
        </div>

        {/* Bet & Spin Controls */}
        <div className="mt-6 pt-5 border-t border-[#c9a44c]/25 grid grid-cols-1 lg:grid-cols-12 gap-4 items-end">
          {/* Currency */}
          <div className="lg:col-span-3 space-y-1.5">
            <div className="text-[11px] font-bold text-stone-400">賭け通貨</div>
            <div className="grid grid-cols-2 gap-1.5 p-1 bg-stone-950 rounded-xl border border-stone-800">
              <button
                type="button"
                disabled={isSpinning}
                onClick={() => handleChangeCurrency('GOLD')}
                className={`py-2 rounded-lg text-xs font-bold flex items-center justify-center gap-1 transition-colors ${
                  currency === 'GOLD'
                    ? 'bg-amber-400 text-stone-950'
                    : 'text-stone-300 hover:bg-stone-900'
                }`}
              >
                <GoldCoinIcon className="w-3.5 h-3.5" />
                <span>ゴールド</span>
              </button>
              <button
                type="button"
                disabled={isSpinning}
                onClick={() => handleChangeCurrency('GEMS')}
                className={`py-2 rounded-lg text-xs font-bold flex items-center justify-center gap-1 transition-colors ${
                  currency === 'GEMS'
                    ? 'bg-cyan-400 text-stone-950'
                    : 'text-stone-300 hover:bg-stone-900'
                }`}
              >
                <DragonGemIcon className="w-3.5 h-3.5" />
                <span>竜晶石</span>
              </button>
            </div>
          </div>

          {/* Bet Amount */}
          <div className="lg:col-span-6 space-y-1.5">
            <div className="flex items-center justify-between text-[11px]">
              <span className="font-bold text-stone-400">ベット額</span>
              <span className="font-mono text-stone-300 tabular-nums">
                所持: <strong className={currency === 'GOLD' ? 'text-amber-300' : 'text-cyan-300'}>{balance.toLocaleString()}</strong> {currency === 'GOLD' ? 'G' : '竜晶石'}
              </span>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {BET_PRESETS[currency].map(val => (
                <button
                  key={val}
                  type="button"
                  disabled={isSpinning}
                  onClick={() => {
                    sound.playClick();
                    setBet(val);
                  }}
                  className={`px-3 py-2 rounded-lg text-xs font-mono font-bold border transition-colors tabular-nums ${
                    bet === val
                      ? currency === 'GOLD'
                        ? 'bg-amber-400/20 border-amber-300 text-amber-200'
                        : 'bg-cyan-400/20 border-cyan-300 text-cyan-200'
                      : 'bg-stone-950 border-stone-800 text-stone-300 hover:border-stone-600'
                  }`}
                >
                  {val.toLocaleString()}
                </button>
              ))}
              <button
                type="button"
                disabled={isSpinning || balance <= 0}
                onClick={() => {
                  sound.playClick();
                  setBet(Math.min(balance, currency === 'GOLD' ? 100000 : 5000));
                }}
                className="px-3 py-2 rounded-lg text-xs font-black border border-rose-500/60 bg-rose-950/50 text-rose-200 hover:bg-rose-900/60"
              >
                MAX
              </button>
            </div>
          </div>

          {/* Spin Button */}
          <div className="lg:col-span-3">
            <button
              type="button"
              disabled={isSpinning || balance < bet}
              onClick={startSpin}
              className={`w-full py-3.5 rounded-xl font-black text-sm tracking-wider border transition-all flex items-center justify-center gap-2 shadow-lg ${
                isSpinning || balance < bet
                  ? 'bg-stone-800 text-stone-500 border-stone-700 cursor-not-allowed'
                  : 'bg-gradient-to-b from-[#f0d37d] via-[#d4af57] to-[#a67c22] hover:from-[#f8e29d] hover:to-[#b88b2a] text-stone-950 border-[#fae7b0]'
              }`}
            >
              <span className="material-symbols-outlined text-[20px]">casino</span>
              <span>{isSpinning ? '回転中…' : 'スピン'}</span>
            </button>
          </div>
        </div>
      </div>

      {/* Paytable Drawer */}
      {showPaytable && (
        <div className="rounded-xl bg-slate-900 border border-[#c9a44c]/40 p-4 space-y-3 animate-fadeIn">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-black text-[#f5df9e]">スロット配当表（1ラインあたり）</h3>
            <span className="text-[11px] text-stone-400">複数ライン同時当選は全額合算</span>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2">
            {SYMBOLS.map(s => (
              <div
                key={s.id}
                className={`rounded-xl p-2.5 border bg-gradient-to-br text-center ${s.bgClass} ${s.borderClass}`}
              >
                {s.id === 'SEVEN' ? (
                  <div className="font-serif font-black text-2xl text-amber-300 leading-none">7</div>
                ) : (
                  <span className={`material-symbols-outlined text-2xl ${s.colorClass}`}>{s.icon}</span>
                )}
                <div className="text-[11px] font-bold text-stone-200 mt-1">{s.label}</div>
                <div className="text-xs font-mono font-black text-amber-300 mt-0.5 tabular-nums">×{s.payout3}</div>
              </div>
            ))}
          </div>
          <div className="text-[11px] text-stone-400">
            中段ラインのみ2揃い配当あり: 竜王7 ×2.5 / 竜晶石 ×1.8 / 王冠 ×1.3。10,000G以上・300竜晶石以上・または×15以上の大勝利は「祝福の報告」へ自動投稿されます。
          </div>
        </div>
      )}

      {/* Recent Spin History */}
      {history.length > 0 && (
        <div className="rounded-xl bg-slate-900/80 border border-slate-800 p-4 space-y-2">
          <div className="text-xs font-bold text-stone-300">直近のスピン履歴</div>
          <div className="flex items-center gap-2 overflow-x-auto pb-1">
            {history.map(item => (
              <div
                key={item.id}
                className={`px-3 py-1.5 rounded-lg border text-[11px] font-mono whitespace-nowrap shrink-0 tabular-nums ${
                  item.win > 0
                    ? 'bg-emerald-950/60 border-emerald-500/50 text-emerald-200'
                    : 'bg-slate-950 border-slate-800 text-slate-400'
                }`}
              >
                {item.win > 0 ? `+${item.win.toLocaleString()}` : `-${item.bet.toLocaleString()}`}
                {item.currency === 'GOLD' ? 'G' : '晶'} · {item.label}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
