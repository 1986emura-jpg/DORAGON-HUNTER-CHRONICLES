import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ElementType, HunterState, Monster } from '../types/game';
import { MONSTERS_DATABASE } from '../data/monstersData';
import { VisualBadge } from './VisualBadge';
import { GoldCoinIcon, DragonGemIcon } from './CurrencyHud';
import { CasinoCurrency } from './CasinoSlotGame';
import { sound } from '../utils/audio';

interface CasinoArenaGameProps {
  hunter: HunterState;
  onUpdateHunter: (updated: Partial<HunterState>) => void;
  onRecordResult: (currency: CasinoCurrency, netDelta: number) => void;
  onCasinoBlessing: (payload: {
    itemType: 'CASINO_GOLD' | 'CASINO_GEMS';
    amount: number;
    gameName: string;
    multiplier?: number;
  }) => void;
}

interface ArenaFighter {
  slot: number;
  monster: Monster;
  maxHp: number;
  atk: number;
  def: number;
  spd: number;
  power: number;
  odds: number;
  winRatePct: number;
  recordText: string;
}

interface MatchStep {
  roundLabel: string;
  attackerSlot: number;
  defenderSlot: number;
  damage: number;
  isCrit: boolean;
  isAdvantage: boolean;
  skillName: string;
  hpAfter: { left: number; right: number };
  logText: string;
}

interface MatchResult {
  roundLabel: string;
  leftSlot: number;
  rightSlot: number;
  winnerSlot: number;
  steps: MatchStep[];
}

interface TournamentPlan {
  semiA: MatchResult;
  semiB: MatchResult;
  final: MatchResult;
  championSlot: number;
}

const ELEMENT_ADVANTAGE: Partial<Record<ElementType, ElementType>> = {
  FIRE: 'ICE',
  ICE: 'THUNDER',
  THUNDER: 'WATER',
  WATER: 'FIRE',
  HOLY: 'DARK',
  DARK: 'HOLY',
};

const ARENA_BETS: Record<CasinoCurrency, number[]> = {
  GOLD: [500, 1000, 5000, 10000, 25000, 50000],
  GEMS: [20, 50, 100, 300, 500, 1000],
};

function generateArenaCard(): ArenaFighter[] {
  const pool = MONSTERS_DATABASE.filter(m => m.id !== 'boss_omega_chronicle');
  const shuffled = [...pool].sort(() => Math.random() - 0.5);
  const picked = shuffled.slice(0, 4);

  // Normalize power into a tight competitive arena band so upsets feel thrilling
  const basePowers = picked.map(m => m.maxHp * 0.14 + m.atk * 2.2 + m.def * 1.4 + m.spd * 1.1);
  const avg = basePowers.reduce((a, b) => a + b, 0) / basePowers.length;

  const fighters: ArenaFighter[] = picked.map((m, idx) => {
    const rawRatio = basePowers[idx] / Math.max(1, avg);
    // Compress extreme rarity gaps while preserving authentic stronger/underdog identity
    const norm = 0.8 + (Math.min(1.6, Math.max(0.6, rawRatio)) - 0.6) * 0.48 + (Math.random() - 0.5) * 0.14;
    const maxHp = Math.round(900 * norm + (Math.random() - 0.5) * 140);
    const atk = Math.round(135 * norm + (Math.random() - 0.5) * 22);
    const def = Math.round(68 * norm + (Math.random() - 0.5) * 14);
    const spd = Math.round(85 * norm + (Math.random() - 0.5) * 24);
    const power = maxHp * 0.15 + atk * 2.3 + def * 1.2 + spd * 0.8;
    const wins = 3 + Math.floor(norm * 6 + Math.random() * 4);
    const losses = Math.max(1, 12 - wins);
    return {
      slot: idx,
      monster: m,
      maxHp,
      atk,
      def,
      spd,
      power,
      odds: 2.5,
      winRatePct: 25,
      recordText: `${wins}勝 ${losses}敗`,
    };
  });

  // Compute odds from exponential power weights (house edge ~6%)
  const minP = Math.min(...fighters.map(f => f.power));
  const weights = fighters.map(f => Math.pow(1.0085, f.power - minP));
  const sumW = weights.reduce((a, b) => a + b, 0);

  return fighters.map((f, i) => {
    const prob = weights[i] / sumW;
    const rawOdds = Math.min(6.5, Math.max(1.5, 0.94 / Math.max(0.12, prob)));
    return {
      ...f,
      winRatePct: Math.round(prob * 100),
      odds: Number(rawOdds.toFixed(2)),
    };
  });
}

function simulateMatch(roundLabel: string, left: ArenaFighter, right: ArenaFighter): MatchResult {
  let leftHp = left.maxHp;
  let rightHp = right.maxHp;
  const steps: MatchStep[] = [];
  let turn = 0;

  while (leftHp > 0 && rightHp > 0 && turn < 22) {
    turn++;
    const leftFirst = left.spd + Math.random() * 25 >= right.spd + Math.random() * 25;
    const pair: Array<[ArenaFighter, ArenaFighter]> = leftFirst
      ? [[left, right], [right, left]]
      : [[right, left], [left, right]];

    for (const [atkF, defF] of pair) {
      if (leftHp <= 0 || rightHp <= 0) break;
      const skill = atkF.monster.skills.length > 0
        ? atkF.monster.skills[Math.floor(Math.random() * atkF.monster.skills.length)]
        : null;
      const skillName = Math.random() < 0.45 && skill ? skill.name : '通常攻撃';
      const skillMult = skillName === '通常攻撃' ? 1.0 : 1.28;
      const isAdvantage = ELEMENT_ADVANTAGE[atkF.monster.element] === defF.monster.element;
      const advMult = isAdvantage ? 1.22 : 1.0;
      const isCrit = Math.random() < 0.16;
      const critMult = isCrit ? 1.55 : 1.0;
      const variance = 0.85 + Math.random() * 0.3;
      const base = Math.max(38, atkF.atk * 1.48 - defF.def * 0.58);
      const damage = Math.max(28, Math.round(base * skillMult * advMult * critMult * variance));

      if (defF.slot === left.slot) {
        leftHp = Math.max(0, leftHp - damage);
      } else {
        rightHp = Math.max(0, rightHp - damage);
      }

      const tags: string[] = [];
      if (isCrit) tags.push('会心');
      if (isAdvantage) tags.push('弱点');

      steps.push({
        roundLabel,
        attackerSlot: atkF.slot,
        defenderSlot: defF.slot,
        damage,
        isCrit,
        isAdvantage,
        skillName,
        hpAfter: { left: leftHp, right: rightHp },
        logText: `${atkF.monster.name}の「${skillName}」! ${tags.length ? `[${tags.join('・')}] ` : ''}${defF.monster.name}に ${damage} ダメージ`,
      });
    }
  }

  const winnerSlot = leftHp >= rightHp ? left.slot : right.slot;
  return {
    roundLabel,
    leftSlot: left.slot,
    rightSlot: right.slot,
    winnerSlot,
    steps,
  };
}

function buildTournament(fighters: ArenaFighter[]): TournamentPlan {
  const semiA = simulateMatch('準決勝 第1試合', fighters[0], fighters[1]);
  const semiB = simulateMatch('準決勝 第2試合', fighters[2], fighters[3]);
  const finalLeft = fighters[semiA.winnerSlot];
  const finalRight = fighters[semiB.winnerSlot];
  const final = simulateMatch('決勝戦', finalLeft, finalRight);
  return { semiA, semiB, final, championSlot: final.winnerSlot };
}

export const CasinoArenaGame: React.FC<CasinoArenaGameProps> = ({
  hunter,
  onUpdateHunter,
  onRecordResult,
  onCasinoBlessing,
}) => {
  const [fighters, setFighters] = useState<ArenaFighter[]>(() => generateArenaCard());
  const [selectedSlot, setSelectedSlot] = useState<number>(0);
  const [currency, setCurrency] = useState<CasinoCurrency>('GOLD');
  const [bet, setBet] = useState<number>(1000);
  const [phase, setPhase] = useState<'BETTING' | 'FIGHTING' | 'RESULT'>('BETTING');
  const [speed, setSpeed] = useState<1 | 2>(1);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [plan, setPlan] = useState<TournamentPlan | null>(null);
  const [currentMatchIdx, setCurrentMatchIdx] = useState<0 | 1 | 2>(0);
  const [arenaHp, setArenaHp] = useState<{ left: number; right: number }>({ left: 0, right: 0 });
  const [animState, setAnimState] = useState<{ attackerSide: 'left' | 'right' | null; dmg: number; isCrit: boolean; isAdvantage: boolean } | null>(null);
  const [logs, setLogs] = useState<string[]>([]);
  const [completedWinners, setCompletedWinners] = useState<{ semiA?: number; semiB?: number; final?: number }>({});
  const [payoutInfo, setPayoutInfo] = useState<{ won: boolean; amount: number; odds: number; currency: CasinoCurrency; bet: number } | null>(null);

  const stepTimerRef = useRef<number | null>(null);
  const hunterRef = useRef<HunterState>(hunter);
  hunterRef.current = hunter;
  const speedRef = useRef<1 | 2>(speed);
  speedRef.current = speed;
  const wagerRef = useRef<{ amount: number; currency: CasinoCurrency; slot: number; odds: number }>({
    amount: 0,
    currency: 'GOLD',
    slot: 0,
    odds: 2,
  });
  const settledRef = useRef<boolean>(false);

  const balance = currency === 'GOLD' ? hunter.gold : hunter.gems;

  const stopTimer = () => {
    if (stepTimerRef.current) {
      clearTimeout(stepTimerRef.current);
      stepTimerRef.current = null;
    }
  };

  useEffect(() => () => stopTimer(), []);

  const finishTournament = useCallback((tournament: TournamentPlan) => {
    if (settledRef.current) return;
    settledRef.current = true;
    stopTimer();
    const { amount: wager, currency: cur, slot: pickSlot, odds } = wagerRef.current;
    const won = tournament.championSlot === pickSlot;
    const payout = won ? Math.floor(wager * odds) : 0;

    setCompletedWinners({
      semiA: tournament.semiA.winnerSlot,
      semiB: tournament.semiB.winnerSlot,
      final: tournament.final.winnerSlot,
    });
    setPhase('RESULT');
    setAnimState(null);
    setPayoutInfo({ won, amount: payout, odds, currency: cur, bet: wager });

    if (won) {
      sound.playFanfare();
      if (cur === 'GOLD') {
        onUpdateHunter({ gold: hunterRef.current.gold + payout });
      } else {
        onUpdateHunter({ gems: hunterRef.current.gems + payout });
      }
      onRecordResult(cur, payout - wager);

      const isBigGold = cur === 'GOLD' && (payout >= 10000 || odds >= 3.5);
      const isBigGems = cur === 'GEMS' && (payout >= 300 || odds >= 3.5);
      if (isBigGold || isBigGems) {
        onCasinoBlessing({
          itemType: cur === 'GOLD' ? 'CASINO_GOLD' : 'CASINO_GEMS',
          amount: payout,
          gameName: 'モンスター闘技場',
          multiplier: odds,
        });
      }
    } else {
      onRecordResult(cur, -wager);
    }
  }, [onCasinoBlessing, onRecordResult, onUpdateHunter]);

  const runPlayback = useCallback((tournament: TournamentPlan) => {
    const matches = [tournament.semiA, tournament.semiB, tournament.final];

    const playMatch = (mIdx: 0 | 1 | 2) => {
      const match = matches[mIdx];
      const leftF = fighters[match.leftSlot];
      const rightF = fighters[match.rightSlot];
      setCurrentMatchIdx(mIdx);
      setArenaHp({ left: leftF.maxHp, right: rightF.maxHp });
      setAnimState(null);
      setLogs(prev => [`— ${match.roundLabel}: ${leftF.monster.name} vs ${rightF.monster.name} —`, ...prev.slice(0, 24)]);

      let sIdx = 0;
      const playStep = () => {
        if (sIdx >= match.steps.length) {
          const winnerName = fighters[match.winnerSlot].monster.name;
          setLogs(prev => [`勝者: ${winnerName}！`, ...prev.slice(0, 24)]);
          setCompletedWinners(prev => ({
            ...prev,
            ...(mIdx === 0 ? { semiA: match.winnerSlot } : mIdx === 1 ? { semiB: match.winnerSlot } : { final: match.winnerSlot }),
          }));
          if (mIdx < 2) {
            stepTimerRef.current = window.setTimeout(() => playMatch((mIdx + 1) as 0 | 1 | 2), speedRef.current === 2 ? 420 : 880);
          } else {
            stepTimerRef.current = window.setTimeout(() => finishTournament(tournament), speedRef.current === 2 ? 320 : 720);
          }
          return;
        }

        const step = match.steps[sIdx++];
        const attackerSide: 'left' | 'right' = step.attackerSlot === match.leftSlot ? 'left' : 'right';
        if (step.isCrit) sound.playSlash(true);
        else sound.playClick();
        setArenaHp(step.hpAfter);
        setAnimState({ attackerSide, dmg: step.damage, isCrit: step.isCrit, isAdvantage: step.isAdvantage });
        setLogs(prev => [step.logText, ...prev.slice(0, 24)]);

        stepTimerRef.current = window.setTimeout(() => {
          setAnimState(null);
          stepTimerRef.current = window.setTimeout(playStep, speedRef.current === 2 ? 95 : 220);
        }, speedRef.current === 2 ? 150 : 340);
      };

      stepTimerRef.current = window.setTimeout(playStep, speedRef.current === 2 ? 240 : 480);
    };

    playMatch(0);
  }, [fighters, finishTournament]);

  const handleStartMatch = () => {
    if (phase === 'FIGHTING') return;
    if (bet <= 0 || balance < bet) {
      setErrorMsg(currency === 'GOLD' ? 'ゴールドが不足しています。' : '竜晶石が不足しています。');
      return;
    }
    setErrorMsg(null);
    settledRef.current = false;
    const chosen = fighters[selectedSlot];
    wagerRef.current = { amount: bet, currency, slot: selectedSlot, odds: chosen.odds };

    if (currency === 'GOLD') {
      onUpdateHunter({ gold: balance - bet });
    } else {
      onUpdateHunter({ gems: balance - bet });
    }

    const tournament = buildTournament(fighters);
    setPlan(tournament);
    setCompletedWinners({});
    setPayoutInfo(null);
    setLogs([`${chosen.monster.name} に ${bet.toLocaleString()}${currency === 'GOLD' ? 'G' : '竜晶石'}（×${chosen.odds}）をベット！`]);
    setPhase('FIGHTING');
    sound.playFanfare();
    runPlayback(tournament);
  };

  const handleNextCard = () => {
    stopTimer();
    sound.playClick();
    setFighters(generateArenaCard());
    setSelectedSlot(0);
    setPlan(null);
    setCompletedWinners({});
    setPayoutInfo(null);
    setLogs([]);
    setPhase('BETTING');
    setErrorMsg(null);
  };

  const activeMatch = plan ? [plan.semiA, plan.semiB, plan.final][currentMatchIdx] : null;
  const leftFighter = activeMatch ? fighters[activeMatch.leftSlot] : null;
  const rightFighter = activeMatch ? fighters[activeMatch.rightSlot] : null;

  return (
    <div className="space-y-5">
      <div className="rounded-2xl p-4 sm:p-6 bg-gradient-to-b from-[#1e1214] via-[#120c0e] to-[#0a0808] border-2 border-[#c9a44c]/55 shadow-2xl space-y-5">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-[#c9a44c]/25">
          <div>
            <div className="text-[11px] font-bold tracking-[0.2em] text-rose-300">MONSTER GRAND PRIX</div>
            <h2 className="text-xl sm:text-2xl font-black font-serif royal-text-gold">モンスター闘技場</h2>
          </div>

          <div className="flex items-center gap-2">
            {phase === 'FIGHTING' && (
              <>
                <button
                  type="button"
                  onClick={() => setSpeed(s => (s === 1 ? 2 : 1))}
                  className="px-3 py-1.5 rounded-lg bg-stone-900 border border-stone-700 text-xs font-bold text-amber-200 hover:border-amber-400/60"
                >
                  速度 {speed}x
                </button>
                <button
                  type="button"
                  onClick={() => plan && finishTournament(plan)}
                  className="px-3 py-1.5 rounded-lg bg-rose-950/80 border border-rose-500/60 text-xs font-bold text-rose-100 hover:bg-rose-900"
                >
                  スキップ
                </button>
              </>
            )}
            {phase !== 'FIGHTING' && (
              <button
                type="button"
                onClick={handleNextCard}
                className="px-3 py-1.5 rounded-lg bg-stone-900 hover:bg-stone-800 border border-[#c9a44c]/40 text-xs font-bold text-[#f3e4b8] flex items-center gap-1.5"
              >
                <span className="material-symbols-outlined text-[16px]">refresh</span>
                <span>対戦カード入替</span>
              </button>
            )}
          </div>
        </div>

        {/* BETTING PHASE: 4 Fighter Selection Cards */}
        {phase === 'BETTING' && (
          <>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {fighters.map(f => {
                const selected = f.slot === selectedSlot;
                const pairLabel = f.slot < 2 ? '準決勝 第1試合' : '準決勝 第2試合';
                return (
                  <button
                    key={f.slot}
                    type="button"
                    onClick={() => {
                      sound.playClick();
                      setSelectedSlot(f.slot);
                    }}
                    className={`p-4 rounded-xl border text-left transition-all flex items-center gap-4 ${
                      selected
                        ? 'bg-gradient-to-r from-[#2c210e] to-[#1a130b] border-[#e6cb82] shadow-[0_0_24px_rgba(201,164,76,0.28)]'
                        : 'bg-slate-950/75 border-slate-800 hover:border-[#c9a44c]/45'
                    }`}
                  >
                    <VisualBadge
                      type="monster"
                      name={f.monster.name}
                      element={f.monster.element}
                      rarity={f.monster.rarity}
                      iconSymbol={f.monster.iconSymbol}
                      size="md"
                    />
                    <div className="flex-1 min-w-0 space-y-1">
                      <div className="flex items-center justify-between gap-2 text-[11px] text-stone-400">
                        <span>{pairLabel} · {f.recordText}</span>
                        <span className="font-mono font-black text-amber-300 text-base tabular-nums">×{f.odds.toFixed(2)}</span>
                      </div>
                      <div className="text-sm font-black text-slate-100 truncate">{f.monster.name}</div>
                      <div className="grid grid-cols-4 gap-1.5 text-[10px] font-mono tabular-nums pt-0.5 text-stone-300">
                        <span>HP {f.maxHp}</span>
                        <span>ATK {f.atk}</span>
                        <span>DEF {f.def}</span>
                        <span>SPD {f.spd}</span>
                      </div>
                      <div className="text-[10px] text-stone-400">
                        予想勝率 {f.winRatePct}% · 属性: {f.monster.element}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>

            {errorMsg && <div className="text-xs font-bold text-rose-400 text-center">{errorMsg}</div>}

            {/* Bet Bar */}
            <div className="pt-4 border-t border-[#c9a44c]/25 grid grid-cols-1 lg:grid-cols-12 gap-4 items-end">
              <div className="lg:col-span-3 space-y-1.5">
                <div className="text-[11px] font-bold text-stone-400">賭け通貨</div>
                <div className="grid grid-cols-2 gap-1.5 p-1 bg-stone-950 rounded-xl border border-stone-800">
                  <button
                    type="button"
                    onClick={() => {
                      sound.playClick();
                      setCurrency('GOLD');
                      setBet(ARENA_BETS.GOLD[1]);
                      setErrorMsg(null);
                    }}
                    className={`py-2 rounded-lg text-xs font-bold flex items-center justify-center gap-1 ${
                      currency === 'GOLD' ? 'bg-amber-400 text-stone-950' : 'text-stone-300 hover:bg-stone-900'
                    }`}
                  >
                    <GoldCoinIcon className="w-3.5 h-3.5" />
                    <span>ゴールド</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      sound.playClick();
                      setCurrency('GEMS');
                      setBet(ARENA_BETS.GEMS[1]);
                      setErrorMsg(null);
                    }}
                    className={`py-2 rounded-lg text-xs font-bold flex items-center justify-center gap-1 ${
                      currency === 'GEMS' ? 'bg-cyan-400 text-stone-950' : 'text-stone-300 hover:bg-stone-900'
                    }`}
                  >
                    <DragonGemIcon className="w-3.5 h-3.5" />
                    <span>竜晶石</span>
                  </button>
                </div>
              </div>

              <div className="lg:col-span-6 space-y-1.5">
                <div className="flex items-center justify-between text-[11px]">
                  <span className="font-bold text-stone-400">
                    応援中: <strong className="text-amber-300">{fighters[selectedSlot].monster.name}</strong> (予想配当: {Math.floor(bet * fighters[selectedSlot].odds).toLocaleString()} {currency === 'GOLD' ? 'G' : '竜晶石'})
                  </span>
                  <span className="font-mono text-stone-300 tabular-nums">
                    所持: {balance.toLocaleString()} {currency === 'GOLD' ? 'G' : '竜晶石'}
                  </span>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {ARENA_BETS[currency].map(val => (
                    <button
                      key={val}
                      type="button"
                      onClick={() => {
                        sound.playClick();
                        setBet(val);
                      }}
                      className={`px-3 py-2 rounded-lg text-xs font-mono font-bold border tabular-nums ${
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
                </div>
              </div>

              <div className="lg:col-span-3">
                <button
                  type="button"
                  disabled={balance < bet}
                  onClick={handleStartMatch}
                  className={`w-full py-3.5 rounded-xl font-black text-sm border flex items-center justify-center gap-2 shadow-lg transition-all ${
                    balance < bet
                      ? 'bg-stone-800 text-stone-500 border-stone-700 cursor-not-allowed'
                      : 'bg-gradient-to-b from-rose-500 to-rose-700 hover:from-rose-400 hover:to-rose-600 text-white border-rose-300'
                  }`}
                >
                  <span className="material-symbols-outlined text-[20px]">stadium</span>
                  <span>賭けて試合開始</span>
                </button>
              </div>
            </div>
          </>
        )}

        {/* FIGHTING PHASE: Live Clash Stage */}
        {phase === 'FIGHTING' && activeMatch && leftFighter && rightFighter && (
          <div className="space-y-4">
            {/* Bracket Status */}
            <div className="grid grid-cols-3 gap-2 text-center text-[11px]">
              {[
                { label: '準決勝 第1試合', active: currentMatchIdx === 0, winner: completedWinners.semiA },
                { label: '準決勝 第2試合', active: currentMatchIdx === 1, winner: completedWinners.semiB },
                { label: '決勝戦', active: currentMatchIdx === 2, winner: completedWinners.final },
              ].map((b, i) => (
                <div
                  key={i}
                  className={`py-2 px-2 rounded-lg border ${
                    b.active
                      ? 'bg-amber-500/20 border-amber-400 text-amber-200 font-black'
                      : b.winner !== undefined
                      ? 'bg-emerald-950/50 border-emerald-500/50 text-emerald-200'
                      : 'bg-slate-950 border-slate-800 text-slate-400'
                  }`}
                >
                  <div>{b.label}</div>
                  {b.winner !== undefined && (
                    <div className="text-[10px] truncate mt-0.5">{fighters[b.winner].monster.name}</div>
                  )}
                </div>
              ))}
            </div>

            {/* Arena Ring */}
            <div className="relative rounded-2xl p-4 sm:p-6 bg-gradient-to-br from-[#0e0a0c] via-[#1c1012] to-[#0a0b12] border border-[#c9a44c]/40 grid grid-cols-1 sm:grid-cols-11 gap-4 items-center overflow-hidden">
              {/* Left Fighter */}
              <div
                className={`sm:col-span-5 rounded-xl p-4 bg-slate-950/80 border transition-all text-center space-y-2 relative ${
                  leftFighter.slot === selectedSlot ? 'border-amber-400/80' : 'border-slate-800'
                } ${
                  animState?.attackerSide === 'left'
                    ? 'animate-lunge-right z-10'
                    : animState?.attackerSide === 'right'
                    ? 'animate-hit-shake border-rose-500/80'
                    : ''
                }`}
              >
                {animState?.attackerSide === 'right' && (
                  <div className="pointer-events-none absolute top-2 right-3 font-mono font-black text-2xl text-rose-400 drop-shadow">
                    -{animState.dmg}{animState.isCrit ? '!' : ''}
                  </div>
                )}
                <div className="flex justify-center">
                  <VisualBadge
                    type="monster"
                    name={leftFighter.monster.name}
                    element={leftFighter.monster.element}
                    rarity={leftFighter.monster.rarity}
                    iconSymbol={leftFighter.monster.iconSymbol}
                    size="md"
                  />
                </div>
                <div className="text-sm font-black text-white truncate">
                  {leftFighter.slot === selectedSlot ? '★ ' : ''}{leftFighter.monster.name}
                </div>
                <div className="space-y-1">
                  <div className="flex justify-between text-[10px] font-mono tabular-nums text-stone-300">
                    <span>HP</span>
                    <span>{arenaHp.left} / {leftFighter.maxHp}</span>
                  </div>
                  <div className="h-2.5 rounded-full bg-stone-900 overflow-hidden border border-stone-700">
                    <div
                      className="h-full bg-gradient-to-r from-emerald-500 to-lime-400 transition-all duration-200"
                      style={{ width: `${Math.max(0, Math.min(100, (arenaHp.left / leftFighter.maxHp) * 100))}%` }}
                    />
                  </div>
                </div>
              </div>

              {/* VS */}
              <div className="sm:col-span-1 text-center font-serif font-black text-xl text-amber-300">VS</div>

              {/* Right Fighter */}
              <div
                className={`sm:col-span-5 rounded-xl p-4 bg-slate-950/80 border transition-all text-center space-y-2 relative ${
                  rightFighter.slot === selectedSlot ? 'border-amber-400/80' : 'border-slate-800'
                } ${
                  animState?.attackerSide === 'right'
                    ? 'animate-lunge-left z-10'
                    : animState?.attackerSide === 'left'
                    ? 'animate-hit-shake border-rose-500/80'
                    : ''
                }`}
              >
                {animState?.attackerSide === 'left' && (
                  <div className="pointer-events-none absolute top-2 left-3 font-mono font-black text-2xl text-amber-300 drop-shadow">
                    -{animState.dmg}{animState.isCrit ? '!' : ''}
                  </div>
                )}
                <div className="flex justify-center">
                  <VisualBadge
                    type="monster"
                    name={rightFighter.monster.name}
                    element={rightFighter.monster.element}
                    rarity={rightFighter.monster.rarity}
                    iconSymbol={rightFighter.monster.iconSymbol}
                    size="md"
                  />
                </div>
                <div className="text-sm font-black text-white truncate">
                  {rightFighter.slot === selectedSlot ? '★ ' : ''}{rightFighter.monster.name}
                </div>
                <div className="space-y-1">
                  <div className="flex justify-between text-[10px] font-mono tabular-nums text-stone-300">
                    <span>HP</span>
                    <span>{arenaHp.right} / {rightFighter.maxHp}</span>
                  </div>
                  <div className="h-2.5 rounded-full bg-stone-900 overflow-hidden border border-stone-700">
                    <div
                      className="h-full bg-gradient-to-r from-rose-500 to-orange-400 transition-all duration-200"
                      style={{ width: `${Math.max(0, Math.min(100, (arenaHp.right / rightFighter.maxHp) * 100))}%` }}
                    />
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* RESULT PHASE */}
        {phase === 'RESULT' && plan && payoutInfo && (
          <div className="space-y-4 animate-win-pop">
            <div
              className={`rounded-2xl p-6 text-center border space-y-3 ${
                payoutInfo.won
                  ? 'bg-gradient-to-br from-amber-950/70 via-stone-950 to-emerald-950/50 border-amber-300 shadow-[0_0_32px_rgba(251,191,36,0.28)]'
                  : 'bg-slate-950/90 border-slate-700'
              }`}
            >
              <div className="flex justify-center">
                <VisualBadge
                  type="monster"
                  name={fighters[plan.championSlot].monster.name}
                  element={fighters[plan.championSlot].monster.element}
                  rarity={fighters[plan.championSlot].monster.rarity}
                  iconSymbol={fighters[plan.championSlot].monster.iconSymbol}
                  size="lg"
                />
              </div>
              <div className="text-xs font-bold tracking-widest text-amber-300">
                優勝: {fighters[plan.championSlot].monster.name}
              </div>
              <div className={`text-2xl font-black font-serif ${payoutInfo.won ? 'royal-text-gold' : 'text-stone-300'}`}>
                {payoutInfo.won ? '予想的中！払戻獲得！' : '予想外れ……'}
              </div>
              {payoutInfo.won ? (
                <div className="text-xl font-mono font-black text-emerald-300 flex items-center justify-center gap-2 tabular-nums">
                  {payoutInfo.currency === 'GOLD' ? <GoldCoinIcon className="w-5 h-5" /> : <DragonGemIcon className="w-5 h-5" />}
                  +{payoutInfo.amount.toLocaleString()} {payoutInfo.currency === 'GOLD' ? 'G' : '竜晶石'} (×{payoutInfo.odds})
                </div>
              ) : (
                <div className="text-sm font-mono text-rose-400 tabular-nums">
                  -{payoutInfo.bet.toLocaleString()} {payoutInfo.currency === 'GOLD' ? 'G' : '竜晶石'}
                </div>
              )}

              <div className="pt-2">
                <button
                  type="button"
                  onClick={handleNextCard}
                  className="px-6 py-2.5 rounded-xl bg-gradient-to-b from-[#eed489] to-[#b58d34] hover:from-[#f8e3a4] text-stone-950 font-black text-sm border border-[#fae7b0]"
                >
                  次のトーナメントへ
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Commentary Log */}
        {logs.length > 0 && (
          <div className="bg-black/60 border border-stone-800 rounded-xl p-3 font-mono text-[11px] h-28 overflow-y-auto space-y-1">
            {logs.map((line, i) => (
              <div key={i} className={i === 0 ? 'text-amber-300 font-bold' : 'text-stone-400'}>
                › {line}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
