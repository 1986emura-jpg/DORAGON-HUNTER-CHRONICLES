import React, { useState, useCallback, useMemo } from 'react';
import { HunterState } from '../types/game';
import { CasinoCurrency } from './CasinoSlotGame';
import { GoldCoinIcon, DragonGemIcon } from './CurrencyHud';
import { sound } from '../utils/audio';

interface CasinoBlackjackGameProps {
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

type Suit = 'SPADE' | 'HEART' | 'DIAMOND' | 'CLUB';
type Rank = 'A' | '2' | '3' | '4' | '5' | '6' | '7' | '8' | '9' | '10' | 'J' | 'Q' | 'K';

interface PlayingCard {
  id: string;
  suit: Suit;
  rank: Rank;
}

type Phase = 'BET' | 'PLAYER' | 'DEALER' | 'RESULT';
type Outcome = 'BLACKJACK' | 'WIN' | 'PUSH' | 'LOSE' | 'BUST';

const SUITS: Suit[] = ['SPADE', 'HEART', 'DIAMOND', 'CLUB'];
const RANKS: Rank[] = ['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'];

function createShuffledDeck(): PlayingCard[] {
  const deck: PlayingCard[] = [];
  for (let d = 0; d < 2; d++) {
    for (const suit of SUITS) {
      for (const rank of RANKS) {
        deck.push({ id: `${d}_${suit}_${rank}_${Math.random().toString(36).slice(2, 6)}`, suit, rank });
      }
    }
  }
  for (let i = deck.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [deck[i], deck[j]] = [deck[j], deck[i]];
  }
  return deck;
}

function handValue(cards: PlayingCard[]): number {
  let total = 0;
  let aces = 0;
  for (const c of cards) {
    if (c.rank === 'A') {
      aces++;
      total += 11;
    } else if (c.rank === 'J' || c.rank === 'Q' || c.rank === 'K') {
      total += 10;
    } else {
      total += Number(c.rank);
    }
  }
  while (total > 21 && aces > 0) {
    total -= 10;
    aces--;
  }
  return total;
}

function isNaturalBlackjack(cards: PlayingCard[]): boolean {
  return cards.length === 2 && handValue(cards) === 21;
}

const SuitIcon: React.FC<{ suit: Suit; className?: string }> = ({ suit, className = 'w-4 h-4' }) => {
  const isRed = suit === 'HEART' || suit === 'DIAMOND';
  const fill = isRed ? '#e11d48' : '#0f172a';
  if (suit === 'SPADE') {
    return (
      <svg viewBox="0 0 24 24" className={className} fill={fill} aria-hidden="true">
        <path d="M12 2C9.5 6 4 9.5 4 14a4.5 4.5 0 0 0 7 3.74V20H8v2h8v-2h-3v-2.26A4.5 4.5 0 0 0 20 14c0-4.5-5.5-8-8-12z" />
      </svg>
    );
  }
  if (suit === 'HEART') {
    return (
      <svg viewBox="0 0 24 24" className={className} fill={fill} aria-hidden="true">
        <path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5A5.5 5.5 0 0 1 7.5 3c1.74 0 3.41.81 4.5 2.09A5.98 5.98 0 0 1 16.5 3 5.5 5.5 0 0 1 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z" />
      </svg>
    );
  }
  if (suit === 'DIAMOND') {
    return (
      <svg viewBox="0 0 24 24" className={className} fill={fill} aria-hidden="true">
        <path d="M12 2L4 12l8 10 8-10L12 2z" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 24 24" className={className} fill={fill} aria-hidden="true">
      <circle cx="12" cy="7" r="4.2" />
      <circle cx="7.5" cy="13" r="4.2" />
      <circle cx="16.5" cy="13" r="4.2" />
      <path d="M10.5 14h3l1.5 7h-6l1.5-7z" />
    </svg>
  );
};

const CardView: React.FC<{ card: PlayingCard; hidden?: boolean }> = ({ card, hidden }) => {
  if (hidden) {
    return (
      <div className="w-16 h-24 sm:w-20 sm:h-28 rounded-xl border-2 border-[#d4af57]/80 bg-gradient-to-br from-[#2b1021] via-[#130b1c] to-[#0a192f] shadow-xl flex items-center justify-center relative overflow-hidden">
        <div className="absolute inset-1.5 rounded-lg border border-[#d4af57]/40 flex items-center justify-center">
          <span className="material-symbols-outlined text-2xl text-[#d4af57]/75">playing_cards</span>
        </div>
      </div>
    );
  }
  const isRed = card.suit === 'HEART' || card.suit === 'DIAMOND';
  return (
    <div className="w-16 h-24 sm:w-20 sm:h-28 rounded-xl bg-gradient-to-b from-white via-[#fafaf9] to-[#e7e5e4] border-2 border-stone-300 shadow-xl p-1.5 sm:p-2 flex flex-col justify-between select-none transition-transform hover:-translate-y-1">
      <div className={`flex items-center gap-0.5 font-black font-serif text-sm sm:text-base leading-none ${isRed ? 'text-rose-600' : 'text-slate-900'}`}>
        <span>{card.rank}</span>
        <SuitIcon suit={card.suit} className="w-3 h-3 sm:w-3.5 sm:h-3.5" />
      </div>
      <div className="flex items-center justify-center">
        <SuitIcon suit={card.suit} className="w-7 h-7 sm:w-8 sm:h-8 opacity-90" />
      </div>
      <div className={`flex items-center justify-end gap-0.5 font-black font-serif text-sm sm:text-base leading-none rotate-180 ${isRed ? 'text-rose-600' : 'text-slate-900'}`}>
        <span>{card.rank}</span>
        <SuitIcon suit={card.suit} className="w-3 h-3 sm:w-3.5 sm:h-3.5" />
      </div>
    </div>
  );
};

export const CasinoBlackjackGame: React.FC<CasinoBlackjackGameProps> = ({
  hunter,
  onUpdateHunter,
  onRecordResult,
  onRecordWin,
  onCasinoBlessing,
}) => {
  const [currency, setCurrency] = useState<CasinoCurrency>('GOLD');
  const [betInput, setBetInput] = useState<number>(500);
  const [activeBet, setActiveBet] = useState<number>(0);
  const [activeCurrency, setActiveCurrency] = useState<CasinoCurrency>('GOLD');
  const [deck, setDeck] = useState<PlayingCard[]>([]);
  const [playerHand, setPlayerHand] = useState<PlayingCard[]>([]);
  const [dealerHand, setDealerHand] = useState<PlayingCard[]>([]);
  const [phase, setPhase] = useState<Phase>('BET');
  const [outcome, setOutcome] = useState<Outcome | null>(null);
  const [statusMessage, setStatusMessage] = useState<string>('ベット額を決めてディールを開始してください。');
  const [lastPayout, setLastPayout] = useState<number>(0);
  const [history, setHistory] = useState<Array<{ id: string; outcome: Outcome; playerScore: number; dealerScore: number; delta: number; currency: CasinoCurrency }>>([]);

  const balance = currency === 'GOLD' ? hunter.gold : hunter.gems;
  const presets = useMemo(
    () => (currency === 'GOLD' ? [100, 500, 2000, 10000, 50000] : [10, 50, 200, 500, 2000]),
    [currency]
  );

  const playerScore = handValue(playerHand);
  const dealerVisibleScore =
    phase === 'PLAYER' && dealerHand.length > 0 ? handValue([dealerHand[0]]) : handValue(dealerHand);

  const finishRound = useCallback(
    (
      res: Outcome,
      finalPlayer: PlayingCard[],
      finalDealer: PlayingCard[],
      betAmt: number,
      betCur: CasinoCurrency,
      balanceBeforeSettle: number
    ) => {
      const pVal = handValue(finalPlayer);
      const dVal = handValue(finalDealer);
      let payout = 0;
      let mult = 0;
      let msg = '';

      if (res === 'BLACKJACK') {
        payout = Math.floor(betAmt * 2.5);
        mult = 2.5;
        msg = `ブラックジャック達成！ 配当 ×2.5（${payout.toLocaleString()} ${betCur === 'GOLD' ? 'G' : '竜晶石'} 獲得）`;
        sound.playFanfare();
      } else if (res === 'WIN') {
        payout = betAmt * 2;
        mult = 2;
        msg = dVal > 21
          ? `ディーラーがバースト（${dVal}）！あなたの勝利（+${betAmt.toLocaleString()} ${betCur === 'GOLD' ? 'G' : '竜晶石'}）`
          : `勝利！（${pVal} vs ${dVal}） ${payout.toLocaleString()} ${betCur === 'GOLD' ? 'G' : '竜晶石'} 獲得`;
        sound.playFanfare();
      } else if (res === 'PUSH') {
        payout = betAmt;
        mult = 1;
        msg = `引き分け（プッシュ）！ ${pVal} vs ${dVal} — ベット額が返還されました。`;
        sound.playClick();
      } else if (res === 'BUST') {
        payout = 0;
        msg = `バースト（${pVal}）……ベット額を失いました。`;
        sound.playTension();
      } else {
        payout = 0;
        msg = `敗北……（${pVal} vs ${dVal}）`;
        sound.playTension();
      }

      const netDelta = payout - betAmt;
      const nextBalance = Math.max(0, balanceBeforeSettle + payout);
      onUpdateHunter(betCur === 'GOLD' ? { gold: nextBalance } : { gems: nextBalance });
      onRecordResult(betCur, netDelta);
      if (res === 'WIN' || res === 'BLACKJACK') {
        onRecordWin?.();
        const blessThreshold = betCur === 'GOLD' ? 5000 : 100;
        if (payout >= blessThreshold) {
          onCasinoBlessing({
            itemType: betCur === 'GOLD' ? 'CASINO_GOLD' : 'CASINO_GEMS',
            amount: payout,
            gameName: 'ブラックジャック',
            multiplier: mult,
          });
        }
      }

      setOutcome(res);
      setLastPayout(payout);
      setStatusMessage(msg);
      setPhase('RESULT');
      setHistory(prev => [
        { id: `${Date.now()}`, outcome: res, playerScore: pVal, dealerScore: dVal, delta: netDelta, currency: betCur },
        ...prev,
      ].slice(0, 8));
    },
    [onCasinoBlessing, onRecordResult, onRecordWin, onUpdateHunter]
  );

  const runDealerTurn = useCallback(
    (
      curDeck: PlayingCard[],
      pHand: PlayingCard[],
      dHand: PlayingCard[],
      betAmt: number,
      betCur: CasinoCurrency,
      balAfterBet: number
    ) => {
      setPhase('DEALER');
      const nextDeck = [...curDeck];
      const nextDealer = [...dHand];

      const step = () => {
        const dVal = handValue(nextDealer);
        if (dVal < 17 && nextDeck.length > 0) {
          const card = nextDeck.pop()!;
          nextDealer.push(card);
          sound.playClick();
          setDealerHand([...nextDealer]);
          setDeck([...nextDeck]);
          window.setTimeout(step, 420);
          return;
        }
        const pVal = handValue(pHand);
        let res: Outcome = 'LOSE';
        if (dVal > 21 || pVal > dVal) res = 'WIN';
        else if (pVal === dVal) res = 'PUSH';
        finishRound(res, pHand, nextDealer, betAmt, betCur, balAfterBet);
      };

      window.setTimeout(step, 380);
    },
    [finishRound]
  );

  const handleDeal = () => {
    const bet = Math.floor(Number(betInput) || 0);
    if (bet < 1) {
      setStatusMessage('1以上のベット額を指定してください。');
      return;
    }
    if (bet > balance) {
      setStatusMessage(`${currency === 'GOLD' ? 'ゴールド' : '竜晶石'}が不足しています。`);
      return;
    }

    const balAfterBet = balance - bet;
    onUpdateHunter(currency === 'GOLD' ? { gold: balAfterBet } : { gems: balAfterBet });
    sound.playClick();

    const freshDeck = createShuffledDeck();
    const p1 = freshDeck.pop()!;
    const d1 = freshDeck.pop()!;
    const p2 = freshDeck.pop()!;
    const d2 = freshDeck.pop()!;
    const nextPlayer = [p1, p2];
    const nextDealer = [d1, d2];

    setDeck(freshDeck);
    setPlayerHand(nextPlayer);
    setDealerHand(nextDealer);
    setActiveBet(bet);
    setActiveCurrency(currency);
    setOutcome(null);
    setLastPayout(0);

    const pBJ = isNaturalBlackjack(nextPlayer);
    const dBJ = isNaturalBlackjack(nextDealer);
    if (pBJ && dBJ) {
      finishRound('PUSH', nextPlayer, nextDealer, bet, currency, balAfterBet);
    } else if (pBJ) {
      finishRound('BLACKJACK', nextPlayer, nextDealer, bet, currency, balAfterBet);
    } else if (dBJ) {
      finishRound('LOSE', nextPlayer, nextDealer, bet, currency, balAfterBet);
    } else {
      setPhase('PLAYER');
      setStatusMessage('ヒット（引く）・スタンド（勝負）・ダブルダウンを選択してください。');
    }
  };

  const handleHit = () => {
    if (phase !== 'PLAYER' || deck.length === 0) return;
    sound.playClick();
    const nextDeck = [...deck];
    const card = nextDeck.pop()!;
    const nextPlayer = [...playerHand, card];
    setDeck(nextDeck);
    setPlayerHand(nextPlayer);

    const pVal = handValue(nextPlayer);
    const balAfterBet = activeCurrency === 'GOLD' ? hunter.gold : hunter.gems;
    if (pVal > 21) {
      finishRound('BUST', nextPlayer, dealerHand, activeBet, activeCurrency, balAfterBet);
    } else if (pVal === 21) {
      runDealerTurn(nextDeck, nextPlayer, dealerHand, activeBet, activeCurrency, balAfterBet);
    }
  };

  const handleStand = () => {
    if (phase !== 'PLAYER') return;
    sound.playClick();
    const balAfterBet = activeCurrency === 'GOLD' ? hunter.gold : hunter.gems;
    runDealerTurn(deck, playerHand, dealerHand, activeBet, activeCurrency, balAfterBet);
  };

  const handleDoubleDown = () => {
    if (phase !== 'PLAYER' || playerHand.length !== 2 || deck.length === 0) return;
    const currentBal = activeCurrency === 'GOLD' ? hunter.gold : hunter.gems;
    if (currentBal < activeBet) {
      setStatusMessage('ダブルダウン用の追加ベット残高が不足しています。');
      return;
    }
    const balAfterExtra = currentBal - activeBet;
    const doubledBet = activeBet * 2;
    onUpdateHunter(activeCurrency === 'GOLD' ? { gold: balAfterExtra } : { gems: balAfterExtra });
    setActiveBet(doubledBet);
    sound.playClick();

    const nextDeck = [...deck];
    const card = nextDeck.pop()!;
    const nextPlayer = [...playerHand, card];
    setDeck(nextDeck);
    setPlayerHand(nextPlayer);

    if (handValue(nextPlayer) > 21) {
      finishRound('BUST', nextPlayer, dealerHand, doubledBet, activeCurrency, balAfterExtra);
    } else {
      runDealerTurn(nextDeck, nextPlayer, dealerHand, doubledBet, activeCurrency, balAfterExtra);
    }
  };

  const canDouble = phase === 'PLAYER' && playerHand.length === 2 && (activeCurrency === 'GOLD' ? hunter.gold : hunter.gems) >= activeBet;

  return (
    <div className="rounded-2xl border border-emerald-500/45 bg-gradient-to-br from-[#07261d] via-[#061813] to-[#0a0f0e] p-5 sm:p-6 shadow-2xl space-y-5">
      {/* Top Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-emerald-500/25 pb-4">
        <div>
          <div className="flex items-center gap-2 text-xs font-bold tracking-[0.18em] text-emerald-300">
            <span className="material-symbols-outlined text-[18px]">playing_cards</span>
            <span>ROYAL BLACKJACK</span>
          </div>
          <h2 className="text-xl sm:text-2xl font-black font-serif text-[#f5df9e]">
            竜都ブラックジャック
          </h2>
          <p className="text-[11px] text-emerald-100/80">
            21に近づけてディーラーに勝利せよ！ BJ（最初の2枚で21）は配当×2.5倍・通常勝利×2倍・ディーラーは17以上でスタンド。
          </p>
        </div>

        {/* Currency Switch */}
        <div className="flex items-center gap-2 bg-black/60 p-1 rounded-xl border border-emerald-500/30 shrink-0">
          <button
            type="button"
            disabled={phase === 'PLAYER' || phase === 'DEALER'}
            onClick={() => {
              sound.playClick();
              setCurrency('GOLD');
              setBetInput(500);
            }}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 disabled:opacity-50 ${
              currency === 'GOLD' ? 'bg-amber-400 text-slate-950' : 'text-stone-300 hover:text-white'
            }`}
          >
            <GoldCoinIcon className="w-3.5 h-3.5" />
            <span>ゴールド</span>
          </button>
          <button
            type="button"
            disabled={phase === 'PLAYER' || phase === 'DEALER'}
            onClick={() => {
              sound.playClick();
              setCurrency('GEMS');
              setBetInput(50);
            }}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 disabled:opacity-50 ${
              currency === 'GEMS' ? 'bg-cyan-400 text-slate-950' : 'text-stone-300 hover:text-white'
            }`}
          >
            <DragonGemIcon className="w-3.5 h-3.5" />
            <span>竜晶石</span>
          </button>
        </div>
      </div>

      {/* Table Felt */}
      <div className="rounded-2xl border-2 border-[#c9a44c]/55 bg-[radial-gradient(ellipse_at_center,#0f5132_0%,#062c1e_65%,#03160f_100%)] p-5 sm:p-6 space-y-6 shadow-inner">
        {/* Dealer Hand */}
        <div className="space-y-2.5 text-center">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-lg bg-black/55 border border-emerald-400/30 text-xs font-bold text-emerald-100">
            <span className="material-symbols-outlined text-sm text-amber-300">badge</span>
            <span>ディーラー</span>
            <span className="font-mono text-amber-300">
              {dealerHand.length > 0 ? (phase === 'PLAYER' ? `${dealerVisibleScore} + ?` : dealerVisibleScore) : '—'}
            </span>
          </div>
          <div className="flex items-center justify-center gap-2 sm:gap-3 min-h-[104px] sm:min-h-[118px] flex-wrap">
            {dealerHand.length === 0 ? (
              <div className="text-xs text-emerald-200/45 font-mono">カード待機中</div>
            ) : (
              dealerHand.map((card, i) => (
                <CardView key={card.id} card={card} hidden={phase === 'PLAYER' && i === 1} />
              ))
            )}
          </div>
        </div>

        {/* Status Banner */}
        <div className={`rounded-xl px-4 py-2.5 text-center text-xs sm:text-sm font-black border ${
          outcome === 'BLACKJACK'
            ? 'bg-amber-500/25 border-amber-300 text-amber-200 shadow-lg shadow-amber-900/40'
            : outcome === 'WIN'
            ? 'bg-emerald-500/25 border-emerald-300 text-emerald-100'
            : outcome === 'PUSH'
            ? 'bg-sky-500/20 border-sky-300/70 text-sky-100'
            : outcome === 'BUST' || outcome === 'LOSE'
            ? 'bg-rose-950/70 border-rose-400/70 text-rose-200'
            : 'bg-black/45 border-[#c9a44c]/35 text-[#f5df9e]'
        }`}>
          {statusMessage}
          {phase === 'RESULT' && activeBet > 0 && (
            <div className="text-[11px] font-mono mt-0.5 opacity-90">
              賭け金: {activeBet.toLocaleString()} {activeCurrency === 'GOLD' ? 'G' : '竜晶石'} / 払戻: {lastPayout.toLocaleString()} {activeCurrency === 'GOLD' ? 'G' : '竜晶石'}
            </div>
          )}
        </div>

        {/* Player Hand */}
        <div className="space-y-2.5 text-center">
          <div className="flex items-center justify-center gap-2 sm:gap-3 min-h-[104px] sm:min-h-[118px] flex-wrap">
            {playerHand.length === 0 ? (
              <div className="text-xs text-emerald-200/45 font-mono">手札待機中</div>
            ) : (
              playerHand.map(card => <CardView key={card.id} card={card} />)
            )}
          </div>
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-lg bg-black/55 border border-[#d4af57]/45 text-xs font-bold text-[#f5df9e]">
            <span className="material-symbols-outlined text-sm text-emerald-300">person</span>
            <span>あなた</span>
            <span className={`font-mono font-black ${playerScore > 21 ? 'text-rose-400' : playerScore === 21 ? 'text-amber-300' : 'text-white'}`}>
              {playerHand.length > 0 ? playerScore : '—'}
            </span>
            {activeBet > 0 && (phase === 'PLAYER' || phase === 'DEALER') && (
              <span className="text-[10px] text-amber-200 font-mono">
                (BET {activeBet.toLocaleString()})
              </span>
            )}
          </div>
        </div>
      </div>

      {/* Controls */}
      {phase === 'PLAYER' || phase === 'DEALER' ? (
        <div className="grid grid-cols-3 gap-2.5 sm:gap-3">
          <button
            type="button"
            disabled={phase !== 'PLAYER'}
            onClick={handleHit}
            className="py-3.5 rounded-xl bg-gradient-to-b from-emerald-400 to-emerald-600 hover:from-emerald-300 hover:to-emerald-500 disabled:opacity-45 text-slate-950 font-black text-xs sm:text-sm shadow-lg flex items-center justify-center gap-1.5"
          >
            <span className="material-symbols-outlined text-lg">add_card</span>
            <span>ヒット (引く)</span>
          </button>
          <button
            type="button"
            disabled={phase !== 'PLAYER'}
            onClick={handleStand}
            className="py-3.5 rounded-xl bg-gradient-to-b from-amber-300 to-amber-500 hover:from-amber-200 hover:to-amber-400 disabled:opacity-45 text-slate-950 font-black text-xs sm:text-sm shadow-lg flex items-center justify-center gap-1.5"
          >
            <span className="material-symbols-outlined text-lg">front_hand</span>
            <span>スタンド (勝負)</span>
          </button>
          <button
            type="button"
            disabled={!canDouble}
            onClick={handleDoubleDown}
            className="py-3.5 rounded-xl bg-gradient-to-b from-rose-500 to-rose-700 hover:from-rose-400 hover:to-rose-600 disabled:opacity-40 text-white font-black text-xs sm:text-sm shadow-lg flex items-center justify-center gap-1.5"
          >
            <span className="material-symbols-outlined text-lg">double_arrow</span>
            <span>ダブル (×2)</span>
          </button>
        </div>
      ) : (
        <div className="space-y-3">
          <div className="flex flex-wrap items-center gap-2">
            <div className="flex items-center gap-2 bg-black/70 border border-emerald-500/40 rounded-xl px-3 py-2 flex-1 min-w-[180px]">
              <span className="text-[11px] font-bold text-emerald-200 shrink-0">ベット額</span>
              <input
                type="number"
                min={1}
                max={Math.max(1, balance)}
                value={betInput}
                onChange={e => setBetInput(Math.max(0, Math.floor(Number(e.target.value) || 0)))}
                className="w-full bg-transparent text-right font-mono font-black text-amber-300 text-sm focus:outline-none"
              />
            </div>

            {presets.map(p => (
              <button
                key={p}
                type="button"
                onClick={() => {
                  sound.playClick();
                  setBetInput(p);
                }}
                className="px-3 py-2 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-700 text-xs font-mono font-bold text-slate-200"
              >
                {p.toLocaleString()}
              </button>
            ))}

            <button
              type="button"
              disabled={balance <= 0}
              onClick={() => {
                sound.playClick();
                setBetInput(balance);
              }}
              className="px-3.5 py-2 rounded-lg bg-gradient-to-r from-rose-600 to-amber-500 hover:from-rose-500 hover:to-amber-400 disabled:opacity-40 text-white text-xs font-black shadow"
            >
              全額ベット
            </button>
          </div>

          <button
            type="button"
            disabled={balance <= 0 || betInput < 1 || betInput > balance}
            onClick={handleDeal}
            className="w-full py-3.5 rounded-xl bg-gradient-to-r from-[#e5c874] via-[#c9a247] to-[#a77e28] hover:from-[#f0d88d] hover:to-[#ba8f31] disabled:opacity-45 text-[#171209] font-black text-sm shadow-xl flex items-center justify-center gap-2"
          >
            <span className="material-symbols-outlined text-lg">playing_cards</span>
            <span>{phase === 'RESULT' ? 'もう一勝負！（ディール）' : 'ディール開始！'}</span>
          </button>
        </div>
      )}

      {/* Recent Results */}
      {history.length > 0 && (
        <div className="pt-3 border-t border-emerald-500/20 flex items-center gap-2 overflow-x-auto pb-1">
          <span className="text-[10px] font-bold text-emerald-300 shrink-0">直近戦績:</span>
          {history.map(h => (
            <span
              key={h.id}
              className={`px-2 py-0.5 rounded font-mono text-[10px] font-bold shrink-0 border ${
                h.outcome === 'BLACKJACK'
                  ? 'bg-amber-950/70 border-amber-400 text-amber-200'
                  : h.outcome === 'WIN'
                  ? 'bg-emerald-950/70 border-emerald-400/60 text-emerald-200'
                  : h.outcome === 'PUSH'
                  ? 'bg-sky-950/70 border-sky-400/50 text-sky-200'
                  : 'bg-rose-950/70 border-rose-500/50 text-rose-200'
              }`}
            >
              {h.outcome === 'BLACKJACK' ? 'BJ' : h.outcome === 'WIN' ? '勝' : h.outcome === 'PUSH' ? '分' : '敗'} {h.playerScore}-{h.dealerScore} ({h.delta >= 0 ? `+${h.delta.toLocaleString()}` : h.delta.toLocaleString()})
            </span>
          ))}
        </div>
      )}
    </div>
  );
};
