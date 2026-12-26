import React, { useCallback, useEffect, useRef, useState } from 'react';
import { HunterState, Rarity } from '../types/game';
import {
  ARENA_ROUND_MS,
  ArenaApiResponse,
  ArenaBetEntry,
  ArenaFighterDef,
  ArenaPoolState,
  ArenaTournamentPlan,
  buildSharedArenaTournament,
  computeLiveArenaOdds,
  generateSharedArenaFighters,
  getCurrentArenaRoundId,
} from '../data/arenaData';
import { VisualBadge } from './VisualBadge';
import { GoldCoinIcon, DragonGemIcon } from './CurrencyHud';
import { CasinoCurrency } from './CasinoSlotGame';
import { sound } from '../utils/audio';

interface CasinoArenaGameProps {
  hunter: HunterState;
  arenaLiveData?: ArenaApiResponse | null;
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

const ARENA_BETS: Record<CasinoCurrency, number[]> = {
  GOLD: [500, 1000, 5000, 10000, 25000, 50000],
  GEMS: [20, 50, 100, 300, 500, 1000],
};

function formatCountdown(ms: number): string {
  const sec = Math.max(0, Math.ceil(ms / 1000));
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

const EMPTY_POOL: ArenaPoolState = {
  goldBySlot: [0, 0, 0, 0],
  gemsBySlot: [0, 0, 0, 0],
  totalBettors: 0,
};

export const CasinoArenaGame: React.FC<CasinoArenaGameProps> = ({
  hunter,
  arenaLiveData,
  onUpdateHunter,
  onRecordResult,
  onRecordWin,
  onCasinoBlessing,
}) => {
  const initialRoundId = getCurrentArenaRoundId();
  const [roundId, setRoundId] = useState<number>(initialRoundId);
  const [fighters, setFighters] = useState<ArenaFighterDef[]>(() =>
    generateSharedArenaFighters(initialRoundId)
  );
  const [pools, setPools] = useState<ArenaPoolState>(EMPTY_POOL);
  const [liveOdds, setLiveOdds] = useState<[number, number, number, number]>(() => {
    const f = generateSharedArenaFighters(initialRoundId);
    return [f[0].odds, f[1].odds, f[2].odds, f[3].odds];
  });
  const [oddsFlash, setOddsFlash] = useState<Record<number, 'up' | 'down' | null>>({});
  const [myBets, setMyBets] = useState<ArenaBetEntry[]>([]);
  const [lastRoundName, setLastRoundName] = useState<string | null>(null);
  const [bettingEndsAt, setBettingEndsAt] = useState<number>((initialRoundId + 1) * ARENA_ROUND_MS);
  const [remainingMs, setRemainingMs] = useState<number>(
    Math.max(0, (initialRoundId + 1) * ARENA_ROUND_MS - Date.now())
  );
  const [serverOffsetMs, setServerOffsetMs] = useState<number>(0);

  const [selectedSlot, setSelectedSlot] = useState<number>(0);
  const [currency, setCurrency] = useState<CasinoCurrency>('GOLD');
  const [bet, setBet] = useState<number>(1000);
  const [isBettingBusy, setIsBettingBusy] = useState<boolean>(false);
  const [phase, setPhase] = useState<'BETTING' | 'FIGHTING' | 'RESULT'>('BETTING');
  const [speed, setSpeed] = useState<1 | 2>(1);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [noticeMsg, setNoticeMsg] = useState<string | null>(null);

  const [plan, setPlan] = useState<ArenaTournamentPlan | null>(null);
  const [currentMatchIdx, setCurrentMatchIdx] = useState<0 | 1 | 2>(0);
  const [arenaHp, setArenaHp] = useState<{ left: number; right: number }>({ left: 0, right: 0 });
  const [animState, setAnimState] = useState<{
    attackerSide: 'left' | 'right' | null;
    dmg: number;
    isCrit: boolean;
    isAdvantage: boolean;
  } | null>(null);
  const [logs, setLogs] = useState<string[]>([]);
  const [completedWinners, setCompletedWinners] = useState<{
    semiA?: number;
    semiB?: number;
    final?: number;
  }>({});
  const [payoutInfo, setPayoutInfo] = useState<{
    wonGold: number;
    wonGems: number;
    lostGold: number;
    lostGems: number;
    hadBet: boolean;
    champName: string;
    finalOdds: number;
  } | null>(null);

  const prevOddsRef = useRef<[number, number, number, number]>(liveOdds);
  const stepTimerRef = useRef<number | null>(null);
  const autoSwapTimerRef = useRef<number | null>(null);
  const hunterRef = useRef<HunterState>(hunter);
  hunterRef.current = hunter;
  const speedRef = useRef<1 | 2>(speed);
  speedRef.current = speed;
  const phaseRef = useRef(phase);
  phaseRef.current = phase;
  const roundIdRef = useRef(roundId);
  roundIdRef.current = roundId;
  const myBetsRef = useRef<ArenaBetEntry[]>(myBets);
  myBetsRef.current = myBets;
  const fightersRef = useRef<ArenaFighterDef[]>(fighters);
  fightersRef.current = fighters;
  const liveOddsRef = useRef<[number, number, number, number]>(liveOdds);
  liveOddsRef.current = liveOdds;
  const serverOffsetRef = useRef(serverOffsetMs);
  serverOffsetRef.current = serverOffsetMs;
  const settledRoundRef = useRef<number | null>(null);

  const balance = currency === 'GOLD' ? hunter.gold : hunter.gems;

  const stopTimers = () => {
    if (stepTimerRef.current) {
      clearTimeout(stepTimerRef.current);
      stepTimerRef.current = null;
    }
    if (autoSwapTimerRef.current) {
      clearTimeout(autoSwapTimerRef.current);
      autoSwapTimerRef.current = null;
    }
  };

  useEffect(() => () => stopTimers(), []);

  const applyServerSnapshot = useCallback((data: ArenaApiResponse, preserveMyBetsIfMissing = false) => {
    if (!data || typeof data.roundId !== 'number') return;
    if (typeof data.serverNow === 'number') {
      setServerOffsetMs(data.serverNow - Date.now());
    }
    setBettingEndsAt(data.bettingEndsAt || (data.roundId + 1) * ARENA_ROUND_MS);
    if (data.lastRound?.championName) {
      setLastRoundName(data.lastRound.championName);
    }

    // Only swap fighters live when in BETTING phase for the current round
    if (phaseRef.current === 'BETTING' || data.roundId === roundIdRef.current) {
      if (data.roundId !== roundIdRef.current && phaseRef.current === 'BETTING') {
        setRoundId(data.roundId);
        setMyBets([]);
        setSelectedSlot(0);
      }
      if (Array.isArray(data.fighters) && data.fighters.length === 4) {
        setFighters(data.fighters);
      }
      if (data.pools) {
        setPools(data.pools);
      }
      if (Array.isArray(data.liveOdds) && data.liveOdds.length === 4) {
        const nextOdds = data.liveOdds as [number, number, number, number];
        const prev = prevOddsRef.current;
        const flashes: Record<number, 'up' | 'down' | null> = {};
        let changed = false;
        for (let i = 0; i < 4; i++) {
          if (Math.abs(nextOdds[i] - prev[i]) >= 0.01) {
            flashes[i] = nextOdds[i] > prev[i] ? 'up' : 'down';
            changed = true;
          }
        }
        prevOddsRef.current = nextOdds;
        setLiveOdds(nextOdds);
        if (changed) {
          setOddsFlash(flashes);
          window.setTimeout(() => setOddsFlash({}), 1200);
        }
      }
      if (Array.isArray(data.myBets) && (!preserveMyBetsIfMissing || data.myBets.length > 0)) {
        // Keep local bets matching current round
        setMyBets(prev => {
          const byId = new Map<string, ArenaBetEntry>();
          prev.filter(b => b.roundId === data.roundId).forEach(b => byId.set(b.id, b));
          data.myBets.forEach(b => byId.set(b.id, b));
          return Array.from(byId.values());
        });
      }
    }
  }, []);

  const fetchArenaState = useCallback(async () => {
    try {
      const qs = encodeURIComponent(hunterRef.current.name || '');
      const res = await fetch(`/api/casino/arena?name=${qs}`);
      if (!res.ok) return;
      const data: ArenaApiResponse = await res.json();
      applyServerSnapshot(data, false);
    } catch {
      // Offline fallback keeps deterministic 10m card active
    }
  }, [applyServerSnapshot]);

  // Initial fetch + fast background poll (fallback when WS unavailable or GAS)
  useEffect(() => {
    fetchArenaState();
    const id = window.setInterval(fetchArenaState, 3500);
    return () => clearInterval(id);
  }, [fetchArenaState]);

  // Real-time WebSocket live odds updates
  useEffect(() => {
    if (!arenaLiveData) return;
    applyServerSnapshot(arenaLiveData, true);
  }, [arenaLiveData, applyServerSnapshot]);

  const swapToNextRound = useCallback(() => {
    stopTimers();
    const nextRoundId = getCurrentArenaRoundId(Date.now() + serverOffsetRef.current);
    const freshFighters = generateSharedArenaFighters(nextRoundId);
    setRoundId(nextRoundId);
    setFighters(freshFighters);
    setPools(EMPTY_POOL);
    const freshOdds: [number, number, number, number] = [
      freshFighters[0].odds,
      freshFighters[1].odds,
      freshFighters[2].odds,
      freshFighters[3].odds,
    ];
    prevOddsRef.current = freshOdds;
    setLiveOdds(freshOdds);
    setBettingEndsAt((nextRoundId + 1) * ARENA_ROUND_MS);
    setMyBets([]);
    setSelectedSlot(0);
    setPlan(null);
    setCompletedWinners({});
    setPayoutInfo(null);
    setLogs([]);
    setErrorMsg(null);
    setPhase('BETTING');
    fetchArenaState();
  }, [fetchArenaState]);

  const finishTournament = useCallback(
    (tournament: ArenaTournamentPlan, betsAtStart: ArenaBetEntry[], finalOdds: [number, number, number, number]) => {
      if (settledRoundRef.current === tournament.roundId) return;
      settledRoundRef.current = tournament.roundId;
      if (stepTimerRef.current) {
        clearTimeout(stepTimerRef.current);
        stepTimerRef.current = null;
      }

      const champSlot = tournament.championSlot;
      const champName = tournament.fighters[champSlot].name;
      const champOdds = finalOdds[champSlot];

      let wonGold = 0;
      let wonGems = 0;
      let lostGold = 0;
      let lostGems = 0;
      let wonAny = false;

      betsAtStart.forEach(b => {
        if (b.slot === champSlot) {
          wonAny = true;
          const pay = Math.floor(b.amount * champOdds);
          if (b.currency === 'GOLD') wonGold += pay;
          else wonGems += pay;
        } else {
          if (b.currency === 'GOLD') lostGold += b.amount;
          else lostGems += b.amount;
        }
      });

      setCompletedWinners({
        semiA: tournament.semiA.winnerSlot,
        semiB: tournament.semiB.winnerSlot,
        final: champSlot,
      });
      setAnimState(null);
      setPhase('RESULT');
      setLastRoundName(champName);
      setPayoutInfo({
        wonGold,
        wonGems,
        lostGold,
        lostGems,
        hadBet: betsAtStart.length > 0,
        champName,
        finalOdds: champOdds,
      });

      if (wonGold > 0 || wonGems > 0) {
        sound.playFanfare();
        onUpdateHunter({
          ...(wonGold > 0 ? { gold: hunterRef.current.gold + wonGold } : {}),
          ...(wonGems > 0 ? { gems: hunterRef.current.gems + wonGems } : {}),
        });
        if (wonGold > 0) onRecordResult('GOLD', wonGold - lostGold);
        if (wonGems > 0) onRecordResult('GEMS', wonGems - lostGems);
        if (wonAny) onRecordWin?.();

        if (wonGold >= 10000 || (wonGold > 0 && champOdds >= 3.5)) {
          onCasinoBlessing({
            itemType: 'CASINO_GOLD',
            amount: wonGold,
            gameName: 'モンスター闘技場',
            multiplier: champOdds,
          });
        } else if (wonGems >= 300 || (wonGems > 0 && champOdds >= 3.5)) {
          onCasinoBlessing({
            itemType: 'CASINO_GEMS',
            amount: wonGems,
            gameName: 'モンスター闘技場',
            multiplier: champOdds,
          });
        }
      } else if (betsAtStart.length > 0) {
        if (lostGold > 0) onRecordResult('GOLD', -lostGold);
        if (lostGems > 0) onRecordResult('GEMS', -lostGems);
      }

      // Auto-swap immediately after a brief result flash so the next 10m betting window opens cleanly
      autoSwapTimerRef.current = window.setTimeout(() => {
        swapToNextRound();
      }, 6500);
    },
    [onCasinoBlessing, onRecordResult, onRecordWin, onUpdateHunter, swapToNextRound]
  );

  const startSharedTournament = useCallback(
    (targetRoundId: number) => {
      if (phaseRef.current !== 'BETTING') return;
      const f = fightersRef.current;
      const finalOdds = liveOddsRef.current;
      const betsSnap = [...myBetsRef.current];
      const tournament = buildSharedArenaTournament(targetRoundId, f);

      setPlan(tournament);
      setCompletedWinners({});
      setPayoutInfo(null);
      setLogs([`第${targetRoundId % 10000}回 竜都グランプリ 開幕！`]);
      setPhase('FIGHTING');
      sound.playFanfare();

      const matches = [tournament.semiA, tournament.semiB, tournament.final];

      const playMatch = (mIdx: 0 | 1 | 2) => {
        const match = matches[mIdx];
        const leftF = f[match.leftSlot];
        const rightF = f[match.rightSlot];
        setCurrentMatchIdx(mIdx);
        setArenaHp({ left: leftF.maxHp, right: rightF.maxHp });
        setAnimState(null);
        setLogs(prev => [`— ${match.roundLabel}: ${leftF.name} vs ${rightF.name} —`, ...prev.slice(0, 24)]);

        let sIdx = 0;
        const playStep = () => {
          if (sIdx >= match.steps.length) {
            const winnerName = f[match.winnerSlot].name;
            setLogs(prev => [`勝者: ${winnerName}！`, ...prev.slice(0, 24)]);
            setCompletedWinners(prev => ({
              ...prev,
              ...(mIdx === 0 ? { semiA: match.winnerSlot } : mIdx === 1 ? { semiB: match.winnerSlot } : { final: match.winnerSlot }),
            }));
            if (mIdx < 2) {
              stepTimerRef.current = window.setTimeout(
                () => playMatch((mIdx + 1) as 0 | 1 | 2),
                speedRef.current === 2 ? 400 : 820
              );
            } else {
              stepTimerRef.current = window.setTimeout(
                () => finishTournament(tournament, betsSnap, finalOdds),
                speedRef.current === 2 ? 320 : 700
              );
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
            stepTimerRef.current = window.setTimeout(playStep, speedRef.current === 2 ? 90 : 200);
          }, speedRef.current === 2 ? 140 : 310);
        };

        stepTimerRef.current = window.setTimeout(playStep, speedRef.current === 2 ? 220 : 420);
      };

      playMatch(0);
    },
    [finishTournament]
  );

  // Live 10-minute shared countdown tick — auto-starts match at 00:00!
  useEffect(() => {
    const id = window.setInterval(() => {
      const now = Date.now() + serverOffsetRef.current;
      const rem = bettingEndsAt - now;
      setRemainingMs(Math.max(0, rem));
      if (phaseRef.current === 'BETTING' && rem <= 0) {
        startSharedTournament(roundIdRef.current);
      }
    }, 250);
    return () => clearInterval(id);
  }, [bettingEndsAt, startSharedTournament]);

  const handlePlaceBet = async () => {
    if (phase !== 'BETTING' || isBettingBusy) return;
    if (bet <= 0 || balance < bet) {
      setErrorMsg(currency === 'GOLD' ? 'ゴールドが不足しています。' : '竜晶石が不足しています。');
      return;
    }
    setErrorMsg(null);
    setIsBettingBusy(true);

    // Deduct immediately for snappy feedback
    if (currency === 'GOLD') {
      onUpdateHunter({ gold: balance - bet });
    } else {
      onUpdateHunter({ gems: balance - bet });
    }

    try {
      const res = await fetch('/api/casino/arena/bet', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          slot: selectedSlot,
          currency,
          amount: bet,
          bettorName: hunter.name || 'ゲスト狩人',
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        // Refund on server rejection
        if (currency === 'GOLD') onUpdateHunter({ gold: hunterRef.current.gold + bet });
        else onUpdateHunter({ gems: hunterRef.current.gems + bet });
        setErrorMsg(data.error || 'ベットに失敗しました。');
        return;
      }
      if (data.arena) {
        applyServerSnapshot(data.arena, true);
      }
      if (data.bet) {
        setMyBets(prev => [...prev, data.bet as ArenaBetEntry]);
      }
      sound.playMagic('heal');
      const fName = fighters[selectedSlot]?.name || 'モンスター';
      setNoticeMsg(`${fName} に ${bet.toLocaleString()}${currency === 'GOLD' ? 'G' : '竜晶石'} をベットしました！`);
      window.setTimeout(() => setNoticeMsg(null), 3500);
    } catch {
      // Offline fallback: record bet locally & recalculate live odds
      const localBet: ArenaBetEntry = {
        id: `local_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        roundId,
        bettorName: hunter.name || 'ゲスト狩人',
        slot: selectedSlot,
        currency,
        amount: bet,
        oddsAtBet: liveOdds[selectedSlot],
        createdAt: Date.now(),
      };
      const nextPool: ArenaPoolState = {
        goldBySlot: [...pools.goldBySlot] as [number, number, number, number],
        gemsBySlot: [...pools.gemsBySlot] as [number, number, number, number],
        totalBettors: Math.max(1, pools.totalBettors),
      };
      if (currency === 'GOLD') nextPool.goldBySlot[selectedSlot] += bet;
      else nextPool.gemsBySlot[selectedSlot] += bet;
      setPools(nextPool);
      setLiveOdds(computeLiveArenaOdds(fighters, nextPool));
      setMyBets(prev => [...prev, localBet]);
      sound.playMagic('heal');
    } finally {
      setIsBettingBusy(false);
    }
  };

  const totalGoldPool = pools.goldBySlot.reduce((a, b) => a + b, 0);
  const totalGemsPool = pools.gemsBySlot.reduce((a, b) => a + b, 0);
  const activeMatch = plan ? [plan.semiA, plan.semiB, plan.final][currentMatchIdx] : null;
  const leftFighter = activeMatch ? fighters[activeMatch.leftSlot] : null;
  const rightFighter = activeMatch ? fighters[activeMatch.rightSlot] : null;

  return (
    <div className="space-y-5">
      <div className="rounded-2xl p-4 sm:p-6 bg-gradient-to-b from-[#1e1214] via-[#120c0e] to-[#0a0808] border-2 border-[#c9a44c]/55 shadow-2xl space-y-5">
        {/* Header + Shared 10-min Countdown */}
        <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-[#c9a44c]/25">
          <div>
            <div className="text-[11px] font-bold tracking-[0.2em] text-rose-300 flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-rose-400 animate-pulse" />
              <span>SHARED 10-MIN LIVE ODDS ARENA</span>
            </div>
            <h2 className="text-xl sm:text-2xl font-black font-serif royal-text-gold">
              モンスター闘技場（第{roundId % 10000}回）
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {phase === 'BETTING' && (
              <div className="rounded-xl bg-black/75 border border-amber-400/60 px-4 py-2 text-center">
                <div className="text-[10px] font-bold text-amber-300">試合開始・入替まで</div>
                <div
                  className={`font-mono font-black text-xl tabular-nums leading-tight ${
                    remainingMs <= 30000 ? 'text-rose-400 animate-pulse' : 'text-white'
                  }`}
                >
                  {formatCountdown(remainingMs)}
                </div>
              </div>
            )}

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
                  onClick={() => plan && finishTournament(plan, myBetsRef.current, liveOddsRef.current)}
                  className="px-3 py-1.5 rounded-lg bg-rose-950/80 border border-rose-500/60 text-xs font-bold text-rose-100 hover:bg-rose-900"
                >
                  スキップ
                </button>
              </>
            )}
          </div>
        </div>

        {/* Live Pool Info Bar */}
        <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] bg-black/45 border border-stone-800 rounded-xl px-3.5 py-2">
          <div className="flex flex-wrap items-center gap-3 font-mono text-stone-300">
            <span className="flex items-center gap-1 text-emerald-300 font-bold">
              <span className="material-symbols-outlined text-[15px]">groups</span>
              投票者 {pools.totalBettors}人
            </span>
            <span className="flex items-center gap-1">
              <GoldCoinIcon className="w-3.5 h-3.5" />
              総賭け {totalGoldPool.toLocaleString()} G
            </span>
            <span className="flex items-center gap-1 text-cyan-200">
              <DragonGemIcon className="w-3.5 h-3.5" />
              {totalGemsPool.toLocaleString()} 晶
            </span>
          </div>
          {lastRoundName && (
            <div className="text-amber-200 font-bold">
              前回優勝: {lastRoundName}
            </div>
          )}
        </div>

        {noticeMsg && (
          <div className="p-2.5 rounded-xl bg-emerald-950/70 border border-emerald-500/60 text-emerald-200 text-xs font-bold text-center">
            {noticeMsg}
          </div>
        )}

        {/* BETTING PHASE */}
        {phase === 'BETTING' && (
          <>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {fighters.map(f => {
                const selected = f.slot === selectedSlot;
                const pairLabel = f.slot < 2 ? '準決勝 第1試合' : '準決勝 第2試合';
                const oddVal = liveOdds[f.slot] ?? f.odds;
                const flash = oddsFlash[f.slot];
                const slotPoolGold = pools.goldBySlot[f.slot] + pools.gemsBySlot[f.slot] * 40;
                const totalEqPool = totalGoldPool + totalGemsPool * 40;
                const sharePct = totalEqPool > 0 ? Math.round((slotPoolGold / totalEqPool) * 100) : 0;
                const mySlotGold = myBets
                  .filter(b => b.slot === f.slot && b.currency === 'GOLD')
                  .reduce((s, b) => s + b.amount, 0);
                const mySlotGems = myBets
                  .filter(b => b.slot === f.slot && b.currency === 'GEMS')
                  .reduce((s, b) => s + b.amount, 0);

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
                      name={f.name}
                      element={f.element}
                      rarity={f.rarity as Rarity}
                      iconSymbol={f.iconSymbol}
                      size="md"
                    />
                    <div className="flex-1 min-w-0 space-y-1">
                      <div className="flex items-center justify-between gap-2 text-[11px] text-stone-400">
                        <span>{pairLabel} · {f.recordText}</span>
                        <span
                          className={`font-mono font-black text-base tabular-nums transition-colors px-1.5 rounded ${
                            flash === 'up'
                              ? 'bg-emerald-500/25 text-emerald-300'
                              : flash === 'down'
                              ? 'bg-rose-500/25 text-rose-300'
                              : 'text-amber-300'
                          }`}
                        >
                          ×{oddVal.toFixed(2)}
                        </span>
                      </div>
                      <div className="text-sm font-black text-slate-100 truncate">{f.name}</div>
                      <div className="grid grid-cols-4 gap-1.5 text-[10px] font-mono tabular-nums pt-0.5 text-stone-300">
                        <span>HP {f.maxHp}</span>
                        <span>ATK {f.atk}</span>
                        <span>DEF {f.def}</span>
                        <span>SPD {f.spd}</span>
                      </div>
                      {/* Live Bet Share Bar */}
                      <div className="pt-1 space-y-0.5">
                        <div className="flex justify-between text-[10px] text-stone-400 font-mono">
                          <span>投票シェア {sharePct}%</span>
                          <span>{f.element}</span>
                        </div>
                        <div className="h-1.5 rounded-full bg-stone-900 overflow-hidden">
                          <div
                            className="h-full bg-gradient-to-r from-amber-500 to-rose-400 transition-all duration-300"
                            style={{ width: `${Math.min(100, sharePct)}%` }}
                          />
                        </div>
                      </div>
                      {(mySlotGold > 0 || mySlotGems > 0) && (
                        <div className="text-[10px] font-bold text-emerald-300">
                          あなたのベット: {mySlotGold > 0 ? `${mySlotGold.toLocaleString()}G` : ''}{' '}
                          {mySlotGems > 0 ? `${mySlotGems.toLocaleString()}晶` : ''}
                        </div>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>

            {errorMsg && <div className="text-xs font-bold text-rose-400 text-center">{errorMsg}</div>}

            {/* Bet Controls */}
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
                <div className="flex items-center justify-between text-[11px] flex-wrap gap-1">
                  <span className="font-bold text-stone-400">
                    応援中: <strong className="text-amber-300">{fighters[selectedSlot]?.name}</strong>{' '}
                    (現在予想払戻: {Math.floor(bet * (liveOdds[selectedSlot] || 1)).toLocaleString()} {currency === 'GOLD' ? 'G' : '晶'})
                  </span>
                  <span className="font-mono text-stone-300 tabular-nums">
                    所持: {balance.toLocaleString()} {currency === 'GOLD' ? 'G' : '晶'}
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
                  <button
                    type="button"
                    disabled={balance <= 0}
                    onClick={() => {
                      sound.playSlash(true);
                      setBet(Math.max(1, balance));
                      setErrorMsg(null);
                    }}
                    className={`px-3.5 py-2 rounded-lg text-xs font-black border tracking-wider transition-all ${
                      balance <= 0
                        ? 'bg-stone-900 border-stone-800 text-stone-600 cursor-not-allowed'
                        : bet === balance && balance > 0
                        ? 'bg-gradient-to-r from-rose-500 to-amber-500 border-yellow-200 text-white shadow-[0_0_16px_rgba(244,63,94,0.5)]'
                        : 'bg-rose-950/70 border-rose-500/70 text-rose-200 hover:bg-rose-900'
                    }`}
                  >
                    オールベット (全額)
                  </button>
                </div>
                <div className="text-[10px] text-amber-200/80">
                  ※ 低HPの魔物も回避・大物狩り・逆境覚醒で大番狂わせを起こす波乱ルール！
                </div>
              </div>

              <div className="lg:col-span-3">
                <button
                  type="button"
                  disabled={bet <= 0 || balance < bet || isBettingBusy}
                  onClick={handlePlaceBet}
                  className={`w-full py-3.5 rounded-xl font-black text-sm border flex items-center justify-center gap-2 shadow-lg transition-all ${
                    bet <= 0 || balance < bet || isBettingBusy
                      ? 'bg-stone-800 text-stone-500 border-stone-700 cursor-not-allowed'
                      : 'bg-gradient-to-b from-rose-500 to-rose-700 hover:from-rose-400 hover:to-rose-600 text-white border-rose-300'
                  }`}
                >
                  <span className="material-symbols-outlined text-[20px]">stadium</span>
                  <span>
                    {isBettingBusy
                      ? '投票中…'
                      : bet === balance && balance > 0
                      ? '全額オールベット！'
                      : 'このモンスターに賭ける'}
                  </span>
                </button>
              </div>
            </div>

            {/* Active Round Bets Summary */}
            {myBets.length > 0 && (
              <div className="rounded-xl bg-black/50 border border-emerald-500/30 p-3 space-y-1.5">
                <div className="text-[11px] font-bold text-emerald-300">このラウンドのあなたのベット履歴 ({myBets.length}件)</div>
                <div className="flex flex-wrap gap-1.5">
                  {myBets.map(b => (
                    <span
                      key={b.id}
                      className="px-2.5 py-1 rounded-lg bg-emerald-950/50 border border-emerald-500/40 text-[11px] font-mono text-emerald-200 tabular-nums"
                    >
                      {fighters[b.slot]?.name} · {b.amount.toLocaleString()}{b.currency === 'GOLD' ? 'G' : '晶'} (現在 ×{(liveOdds[b.slot] || 1).toFixed(2)})
                    </span>
                  ))}
                </div>
                <div className="text-[10px] text-stone-400">
                  ※ 全員共通の10分タイマーが 00:00 になると自動で試合が始まり、決着後に即次のラウンドへ切り替わります。
                </div>
              </div>
            )}
          </>
        )}

        {/* FIGHTING PHASE */}
        {phase === 'FIGHTING' && activeMatch && leftFighter && rightFighter && (
          <div className="space-y-4">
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
                    <div className="text-[10px] truncate mt-0.5">{fighters[b.winner]?.name}</div>
                  )}
                </div>
              ))}
            </div>

            <div className="relative rounded-2xl p-4 sm:p-6 bg-gradient-to-br from-[#0e0a0c] via-[#1c1012] to-[#0a0b12] border border-[#c9a44c]/40 grid grid-cols-1 sm:grid-cols-11 gap-4 items-center overflow-hidden">
              {/* Left */}
              <div
                className={`sm:col-span-5 rounded-xl p-4 bg-slate-950/80 border transition-all text-center space-y-2 relative ${
                  myBets.some(b => b.slot === leftFighter.slot) ? 'border-amber-400/80' : 'border-slate-800'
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
                    name={leftFighter.name}
                    element={leftFighter.element}
                    rarity={leftFighter.rarity as Rarity}
                    iconSymbol={leftFighter.iconSymbol}
                    size="md"
                  />
                </div>
                <div className="text-sm font-black text-white truncate">{leftFighter.name}</div>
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

              <div className="sm:col-span-1 text-center font-serif font-black text-xl text-amber-300">VS</div>

              {/* Right */}
              <div
                className={`sm:col-span-5 rounded-xl p-4 bg-slate-950/80 border transition-all text-center space-y-2 relative ${
                  myBets.some(b => b.slot === rightFighter.slot) ? 'border-amber-400/80' : 'border-slate-800'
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
                    name={rightFighter.name}
                    element={rightFighter.element}
                    rarity={rightFighter.rarity as Rarity}
                    iconSymbol={rightFighter.iconSymbol}
                    size="md"
                  />
                </div>
                <div className="text-sm font-black text-white truncate">{rightFighter.name}</div>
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
                payoutInfo.wonGold > 0 || payoutInfo.wonGems > 0
                  ? 'bg-gradient-to-br from-amber-950/70 via-stone-950 to-emerald-950/50 border-amber-300 shadow-[0_0_32px_rgba(251,191,36,0.28)]'
                  : 'bg-slate-950/90 border-slate-700'
              }`}
            >
              <div className="flex justify-center">
                <VisualBadge
                  type="monster"
                  name={fighters[plan.championSlot].name}
                  element={fighters[plan.championSlot].element}
                  rarity={fighters[plan.championSlot].rarity as Rarity}
                  iconSymbol={fighters[plan.championSlot].iconSymbol}
                  size="lg"
                />
              </div>
              <div className="text-xs font-bold tracking-widest text-amber-300">
                優勝: {payoutInfo.champName} (最終オッズ ×{payoutInfo.finalOdds.toFixed(2)})
              </div>
              <div className="text-2xl font-black font-serif royal-text-gold">
                {!payoutInfo.hadBet
                  ? '試合終了！次ラウンドに切り替わります'
                  : payoutInfo.wonGold > 0 || payoutInfo.wonGems > 0
                  ? '予想的中！払戻獲得！'
                  : '予想外れ……'}
              </div>
              {payoutInfo.wonGold > 0 && (
                <div className="text-xl font-mono font-black text-emerald-300 flex items-center justify-center gap-2 tabular-nums">
                  <GoldCoinIcon className="w-5 h-5" /> +{payoutInfo.wonGold.toLocaleString()} G
                </div>
              )}
              {payoutInfo.wonGems > 0 && (
                <div className="text-xl font-mono font-black text-cyan-300 flex items-center justify-center gap-2 tabular-nums">
                  <DragonGemIcon className="w-5 h-5" /> +{payoutInfo.wonGems.toLocaleString()} 竜晶石
                </div>
              )}
              <div className="text-[11px] text-stone-400">まもなく次の10分ラウンドへ自動入替されます…</div>
              <button
                type="button"
                onClick={swapToNextRound}
                className="px-6 py-2.5 rounded-xl bg-gradient-to-b from-[#eed489] to-[#b58d34] hover:from-[#f8e3a4] text-stone-950 font-black text-sm border border-[#fae7b0]"
              >
                すぐ次のラウンドへ
              </button>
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
