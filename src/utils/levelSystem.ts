import { Rarity, HunterState } from '../types/game';
import { getJobById } from '../data/jobsData';

export interface LevelUpResult {
  previousLevel: number;
  newLevel: number;
  levelsGained: number;
  expRemaining: number;
  newMaxExp: number;
  statGains: {
    atk: number;
    def: number;
    spd: number;
    hp: number;
    mp: number;
  };
  newHr: number;
  newJobHr?: number;
  jobName?: string;
}

export function getMonsterExpReward(rarity: Rarity, level: number = 1): number {
  const baseTable: Record<Rarity, number> = {
    'N': 35,
    'UC': 75,
    'R': 160,
    'SR': 340,
    'SSR': 680,
    'UR': 1350,
    'LR': 2600,
    'SEC': 4200,
    'GOD': 6500,
    'GOD+': 10000,
    'EARTH': 14500,
    'UNIVERSE': 20000,
    'ULTIMATE': 28000,
    'ETR': 34000,
    'GXR': 39000,
    'EX': 44000,
    'INFINITY': 48000,
    'INF+': 68000,
    'SUSHI': 36000,
  };

  const base = baseTable[rarity] || 50;
  return Math.floor(base * (1 + (level - 1) * 0.1));
}

/**
 * Calculate EXP progress for hunter. Handles single or multi-level ups and job HR/growth.
 */
export function processHunterExpGain(
  hunter: HunterState,
  gainedExp: number
): { updatedHunter: Partial<HunterState>; levelUpResult: LevelUpResult | null } {
  const job = getJobById(hunter.currentJobId);
  const currentJobHrs = { ...(hunter.jobHrs || {}) };
  let jobHr = currentJobHrs[job.id] || 1;

  let currentLevel = hunter.level;
  let currentExp = hunter.exp + gainedExp;
  let currentMaxExp = hunter.maxExp;
  let currentHr = hunter.hr;
  let levelsGained = 0;

  let totalAtkBoost = 0;
  let totalDefBoost = 0;
  let totalSpdBoost = 0;
  let totalHpBoost = 0;
  let totalMpBoost = 0;

  // Every battle also gives +1 job HR progression (extra on level up)
  jobHr += 1;

  while (currentExp >= currentMaxExp) {
    currentExp -= currentMaxExp;
    currentLevel += 1;
    levelsGained += 1;
    // Job-specific stat boosts per level
    totalAtkBoost += job.growth.atk;
    totalDefBoost += job.growth.def;
    totalSpdBoost += job.growth.spd;
    totalHpBoost += job.growth.hp;
    totalMpBoost += job.growth.mp;

    // Scale next max EXP
    currentMaxExp = Math.floor(currentMaxExp * 1.35 + 20);

    // HR increases every 2 levels & job HR increases every level
    if (currentLevel % 2 === 0) {
      currentHr += 1;
    }
    jobHr += 1;
  }

  currentJobHrs[job.id] = Math.min(99, jobHr);

  if (levelsGained > 0) {
    const newMaxHp = hunter.maxHp + totalHpBoost;
    const newMaxMp = hunter.maxMp + totalMpBoost;

    const levelUpResult: LevelUpResult = {
      previousLevel: hunter.level,
      newLevel: currentLevel,
      levelsGained,
      expRemaining: currentExp,
      newMaxExp: currentMaxExp,
      statGains: {
        atk: totalAtkBoost,
        def: totalDefBoost,
        spd: totalSpdBoost,
        hp: totalHpBoost,
        mp: totalMpBoost,
      },
      newHr: currentHr,
      newJobHr: currentJobHrs[job.id],
      jobName: job.name,
    };

    return {
      updatedHunter: {
        level: currentLevel,
        hr: currentHr,
        exp: currentExp,
        maxExp: currentMaxExp,
        baseAtk: hunter.baseAtk + totalAtkBoost,
        baseDef: hunter.baseDef + totalDefBoost,
        baseSpd: hunter.baseSpd + totalSpdBoost,
        maxHp: newMaxHp,
        hp: newMaxHp, // Full HP restore on level up!
        maxMp: newMaxMp,
        mp: newMaxMp, // Full MP restore on level up!
        jobHrs: currentJobHrs,
      },
      levelUpResult,
    };
  }

  return {
    updatedHunter: {
      exp: currentExp,
      jobHrs: currentJobHrs,
    },
    levelUpResult: null,
  };
}
