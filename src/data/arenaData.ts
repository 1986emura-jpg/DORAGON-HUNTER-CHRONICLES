import { ElementType, Monster } from '../types/game';
import { MONSTERS_DATABASE } from './monstersData';

export const ARENA_ROUND_MS = 10 * 60 * 1000; // 10 minutes per betting round

export interface ArenaFighterDef {
  slot: number;
  monsterId: string;
  name: string;
  rarity: string;
  element: ElementType;
  iconSymbol: string;
  maxHp: number;
  atk: number;
  def: number;
  spd: number;
  power: number;
  baseProb: number;
  odds: number;
  recordText: string;
  skills: Array<{ name: string; type: string; power: number }>;
}

export interface ArenaPoolState {
  goldBySlot: [number, number, number, number];
  gemsBySlot: [number, number, number, number];
  totalBettors: number;
}

export interface ArenaBetEntry {
  id: string;
  roundId: number;
  bettorName: string;
  slot: number;
  currency: 'GOLD' | 'GEMS';
  amount: number;
  oddsAtBet: number;
  createdAt: number;
}

export interface ArenaMatchStep {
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

export interface ArenaMatchResult {
  roundLabel: string;
  leftSlot: number;
  rightSlot: number;
  winnerSlot: number;
  steps: ArenaMatchStep[];
}

export interface ArenaTournamentPlan {
  roundId: number;
  fighters: ArenaFighterDef[];
  semiA: ArenaMatchResult;
  semiB: ArenaMatchResult;
  final: ArenaMatchResult;
  championSlot: number;
}

export interface ArenaRoundSummary {
  roundId: number;
  championSlot: number;
  championName: string;
  fighters: ArenaFighterDef[];
  finishedAt: number;
}

export interface ArenaApiResponse {
  roundId: number;
  startsAt: number;
  bettingEndsAt: number;
  serverNow: number;
  fighters: ArenaFighterDef[];
  pools: ArenaPoolState;
  liveOdds: [number, number, number, number];
  myBets: ArenaBetEntry[];
  lastRound?: ArenaRoundSummary | null;
}

const ELEMENT_ADVANTAGE: Partial<Record<ElementType, ElementType>> = {
  FIRE: 'ICE',
  ICE: 'THUNDER',
  THUNDER: 'WATER',
  WATER: 'FIRE',
  HOLY: 'DARK',
  DARK: 'HOLY',
};

/** Fast deterministic PRNG (Mulberry32) so every client/server agrees on the exact 10m card and match outcome */
export function createSeededRng(seed: number): () => number {
  let s = seed | 0;
  return () => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function getCurrentArenaRoundId(now = Date.now()): number {
  return Math.floor(now / ARENA_ROUND_MS);
}

export function generateSharedArenaFighters(roundId: number): ArenaFighterDef[] {
  const rng = createSeededRng(roundId * 7919 + 424242);
  const pool = MONSTERS_DATABASE.filter(m => m.id !== 'boss_omega_chronicle');
  const idxs = pool.map((_, i) => i);
  for (let i = idxs.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [idxs[i], idxs[j]] = [idxs[j], idxs[i]];
  }
  const picked: Monster[] = idxs.slice(0, 4).map(i => pool[i]);

  const basePowers = picked.map(m => m.maxHp * 0.14 + m.atk * 2.2 + m.def * 1.4 + m.spd * 1.1);
  const avg = basePowers.reduce((a, b) => a + b, 0) / basePowers.length;

  const temp = picked.map((m, slot) => {
    const rawRatio = basePowers[slot] / Math.max(1, avg);
    const norm = 0.8 + (Math.min(1.6, Math.max(0.6, rawRatio)) - 0.6) * 0.48 + (rng() - 0.5) * 0.14;
    const maxHp = Math.round(920 * norm + (rng() - 0.5) * 140);
    const atk = Math.round(138 * norm + (rng() - 0.5) * 24);
    const def = Math.round(68 * norm + (rng() - 0.5) * 14);
    const spd = Math.round(85 * norm + (rng() - 0.5) * 24);
    const power = maxHp * 0.15 + atk * 2.3 + def * 1.2 + spd * 0.8;
    const wins = 3 + Math.floor(norm * 6 + rng() * 4);
    const losses = Math.max(1, 12 - wins);
    return {
      slot,
      monsterId: m.id,
      name: m.name,
      rarity: m.rarity,
      element: m.element,
      iconSymbol: m.iconSymbol || 'pets',
      maxHp,
      atk,
      def,
      spd,
      power,
      recordText: `${wins}勝 ${losses}敗`,
      skills: (m.skills || []).slice(0, 4).map(s => ({ name: s.name, type: s.type, power: s.power })),
    };
  });

  const minP = Math.min(...temp.map(f => f.power));
  // Softer exponent so underdogs remain genuinely threatening (no HP-tank guarantee)
  const weights = temp.map(f => Math.pow(1.0032, f.power - minP));
  const sumW = weights.reduce((a, b) => a + b, 0);

  return temp.map((f, i) => {
    const baseProb = weights[i] / sumW;
    const odds = Number(Math.min(7.0, Math.max(1.65, 0.94 / Math.max(0.12, baseProb))).toFixed(2));
    return { ...f, baseProb, odds };
  });
}

/**
 * Blend base fighter probability with real-time bettor pool (1 Crystal = 40 Gold equivalent weight)
 * so odds visibly move in real time as players wager!
 */
export function computeLiveArenaOdds(
  fighters: ArenaFighterDef[],
  pools: ArenaPoolState
): [number, number, number, number] {
  const virtualSeed = 20000;
  const poolWeights = [0, 1, 2, 3].map(slot => {
    const baseVirtual = (fighters[slot]?.baseProb || 0.25) * virtualSeed;
    const realGold = (pools.goldBySlot[slot] || 0) + (pools.gemsBySlot[slot] || 0) * 40;
    return baseVirtual + realGold;
  });
  const total = poolWeights.reduce((a, b) => a + b, 0) || 1;
  return [0, 1, 2, 3].map(slot => {
    const p = poolWeights[slot] / total;
    const raw = 0.94 / Math.max(0.10, p);
    return Number(Math.min(7.5, Math.max(1.25, raw)).toFixed(2));
  }) as [number, number, number, number];
}

function simulateDeterministicMatch(
  roundLabel: string,
  left: ArenaFighterDef,
  right: ArenaFighterDef,
  rng: () => number
): ArenaMatchResult {
  let leftHp = left.maxHp;
  let rightHp = right.maxHp;
  const steps: ArenaMatchStep[] = [];
  let turn = 0;

  while (leftHp > 0 && rightHp > 0 && turn < 22) {
    turn++;
    const leftFirst = left.spd + rng() * 65 >= right.spd + rng() * 65;
    const pair: Array<[ArenaFighterDef, ArenaFighterDef]> = leftFirst
      ? [[left, right], [right, left]]
      : [[right, left], [left, right]];

    for (const [atkF, defF] of pair) {
      if (leftHp <= 0 || rightHp <= 0) break;
      const atkHpNow = atkF.slot === left.slot ? leftHp : rightHp;
      const defHpNow = defF.slot === left.slot ? leftHp : rightHp;
      const isUnderdog = atkF.maxHp < defF.maxHp;
      const hpGapRatio = Math.max(0, (defF.maxHp - atkF.maxHp) / Math.max(1, atkF.maxHp));

      // Lower-HP fighters gain real dodge chance & giant-killer edge
      const defIsLowerHp = defF.maxHp < atkF.maxHp;
      const dodgeChance = defIsLowerHp
        ? Math.min(0.28, 0.08 + Math.max(0, (defF.spd - atkF.spd) * 0.003) + 0.08)
        : 0.05;
      if (rng() < dodgeChance) {
        steps.push({
          roundLabel,
          attackerSlot: atkF.slot,
          defenderSlot: defF.slot,
          damage: 0,
          isCrit: false,
          isAdvantage: false,
          skillName: '回避',
          hpAfter: { left: leftHp, right: rightHp },
          logText: `${defF.name}は素早く身をかわした！`,
        });
        continue;
      }

      const skill = atkF.skills.length > 0 ? atkF.skills[Math.floor(rng() * atkF.skills.length)] : null;
      const skillName = rng() < 0.55 && skill ? skill.name : '通常攻撃';
      const skillMult = skillName === '通常攻撃' ? 1.0 : 1.38;
      const isAdvantage = ELEMENT_ADVANTAGE[atkF.element] === defF.element;
      const advMult = isAdvantage ? 1.38 : 1.0;

      // Higher crit & comeback fury for underdogs / low HP fighters
      const lowHpFury = atkHpNow <= atkF.maxHp * 0.35;
      const critChance = 0.22 + (isUnderdog ? 0.14 : 0) + (lowHpFury ? 0.14 : 0);
      const isCrit = rng() < critChance;
      const critMult = isCrit ? (isUnderdog ? 1.95 : 1.65) : 1.0;

      // Big chaotic variance so upsets happen regularly!
      const variance = 0.62 + rng() * 0.88;
      const furyMult = lowHpFury && rng() < 0.55 ? 1.35 : 1.0;

      const base = Math.max(45, atkF.atk * 1.55 - defF.def * 0.48);
      // Giant-killer strike deals bonus % of target's maxHP when attacking a higher-HP tank
      const giantKillerBonus = isUnderdog && rng() < 0.42
        ? Math.round(defF.maxHp * Math.min(0.22, 0.08 + hpGapRatio * 0.18))
        : 0;
      const rawDamage = Math.round(base * skillMult * advMult * critMult * furyMult * variance) + giantKillerBonus;
      const damage = Math.max(30, rawDamage);

      // Small sudden upset counter / double-hit on underdog
      if (defF.slot === left.slot) leftHp = Math.max(0, leftHp - damage);
      else rightHp = Math.max(0, rightHp - damage);

      const tags: string[] = [];
      if (isCrit) tags.push('会心');
      if (isAdvantage) tags.push('弱点');
      if (giantKillerBonus > 0) tags.push('大物狩り');
      if (furyMult > 1) tags.push('逆境覚醒');
      // Prevent unused var warning while keeping readable state
      void defHpNow;

      steps.push({
        roundLabel,
        attackerSlot: atkF.slot,
        defenderSlot: defF.slot,
        damage,
        isCrit,
        isAdvantage,
        skillName,
        hpAfter: { left: leftHp, right: rightHp },
        logText: `${atkF.name}の「${skillName}」! ${tags.length ? `[${tags.join('・')}] ` : ''}${defF.name}に ${damage} ダメージ`,
      });
    }
  }

  return {
    roundLabel,
    leftSlot: left.slot,
    rightSlot: right.slot,
    winnerSlot: leftHp >= rightHp ? left.slot : right.slot,
    steps,
  };
}

export function buildSharedArenaTournament(roundId: number, fighters?: ArenaFighterDef[]): ArenaTournamentPlan {
  const f = fighters || generateSharedArenaFighters(roundId);
  const rng = createSeededRng(roundId * 13337 + 99991);
  const semiA = simulateDeterministicMatch('準決勝 第1試合', f[0], f[1], rng);
  const semiB = simulateDeterministicMatch('準決勝 第2試合', f[2], f[3], rng);
  const final = simulateDeterministicMatch('決勝戦', f[semiA.winnerSlot], f[semiB.winnerSlot], rng);
  return {
    roundId,
    fighters: f,
    semiA,
    semiB,
    final,
    championSlot: final.winnerSlot,
  };
}
