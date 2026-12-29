import { StatusConditionType, ActiveStatus } from '../types/game';

export interface StatusMeta {
  type: StatusConditionType;
  name: string;
  badgeLabel: string;
  colorClass: string;
  borderClass: string;
  bgClass: string;
  icon: string;
  description: string;
}

export const STATUS_META_MAP: Record<StatusConditionType, StatusMeta> = {
  POISON: {
    type: 'POISON',
    name: '毒',
    badgeLabel: '毒',
    colorClass: 'text-purple-400',
    borderClass: 'border-purple-500/60',
    bgClass: 'bg-purple-950/80',
    icon: 'science',
    description: '毎ターン最大HPの1/8減少',
  },
  PARALYSIS: {
    type: 'PARALYSIS',
    name: '麻痺',
    badgeLabel: '麻痺',
    colorClass: 'text-yellow-400',
    borderClass: 'border-yellow-500/60',
    bgClass: 'bg-yellow-950/80',
    icon: 'bolt',
    description: '毎ターン30%の確率で行動不能',
  },
  BURN: {
    type: 'BURN',
    name: 'やけど',
    badgeLabel: 'やけど',
    colorClass: 'text-orange-400',
    borderClass: 'border-orange-500/60',
    bgClass: 'bg-orange-950/80',
    icon: 'local_fire_department',
    description: '毎ターンHPの1/12減少 ＆ 攻撃技威力1/2',
  },
  GREAT_BURN: {
    type: 'GREAT_BURN',
    name: '大やけど',
    badgeLabel: '大やけど',
    colorClass: 'text-rose-300',
    borderClass: 'border-rose-400/80',
    bgClass: 'bg-rose-950/90',
    icon: 'whatshot',
    description: '毎ターン最大HPの1/8減少 ＆ ATK半減 ＆ DEF-50%',
  },
  TOXIC: {
    type: 'TOXIC',
    name: '猛毒',
    badgeLabel: '猛毒',
    colorClass: 'text-pink-400',
    borderClass: 'border-pink-500/60',
    bgClass: 'bg-pink-950/80',
    icon: 'skull',
    description: '毎ターン最大HPの1/4激減',
  },
  CONFUSION: {
    type: 'CONFUSION',
    name: '混乱',
    badgeLabel: '混乱',
    colorClass: 'text-indigo-400',
    borderClass: 'border-indigo-500/60',
    bgClass: 'bg-indigo-950/80',
    icon: 'cyclone',
    description: '50%の確率で自分を攻撃 (3ターン継続)',
  },
};

/**
 * Apply a status condition to a target.
 * Rule: Status conditions CANNOT be stacked/combined simultaneously.
 * The new status unconditionally replaces the previous status!
 */
export function applyStatusCondition(newType: StatusConditionType): ActiveStatus {
  return {
    type: newType,
    turnsRemaining: newType === 'CONFUSION' ? 3 : undefined,
  };
}

/**
 * Calculate damage inflicted at start or end of turn by status effect:
 * - 毒: 1/8 of MaxHP
 * - 猛毒: 1/4 of MaxHP
 * - やけど: 1/12 of MaxHP
 */
export function calculateStatusTickDamage(status: ActiveStatus | null | undefined, maxHp: number): number {
  if (!status) return 0;
  if (status.type === 'POISON') {
    return Math.max(1, Math.floor(maxHp / 8));
  }
  if (status.type === 'TOXIC') {
    return Math.max(1, Math.floor(maxHp / 4));
  }
  if (status.type === 'BURN') {
    return Math.max(1, Math.floor(maxHp / 12));
  }
  if (status.type === 'GREAT_BURN') {
    return Math.max(1, Math.floor(maxHp / 8));
  }
  return 0;
}

/**
 * Check if the character is immobilized due to Paralysis (30% chance).
 */
export function checkParalysisImmobilized(status: ActiveStatus | null | undefined): boolean {
  if (!status || status.type !== 'PARALYSIS') return false;
  return Math.random() < 0.3;
}

/**
 * Check if the character attacks themselves due to Confusion (50% chance).
 */
export function checkConfusionSelfAttack(status: ActiveStatus | null | undefined): boolean {
  if (!status || status.type !== 'CONFUSION') return false;
  return Math.random() < 0.5;
}

/**
 * Modify attack damage based on status:
 * - やけど: 相手の攻撃技の威力を 1/2 にする
 */
export function applyStatusDamageModifier(rawDamage: number, status: ActiveStatus | null | undefined): number {
  if (status && (status.type === 'BURN' || status.type === 'GREAT_BURN')) {
    return Math.max(1, Math.floor(rawDamage * 0.5));
  }
  return rawDamage;
}

/**
 * Tick turns for status effects that expire (Confusion lasts 3 turns).
 * Returns the updated status or null if expired.
 */
export function tickStatusTurn(status: ActiveStatus | null | undefined): ActiveStatus | null {
  if (!status) return null;
  if (status.type === 'CONFUSION') {
    const remaining = (status.turnsRemaining ?? 3) - 1;
    if (remaining <= 0) {
      return null; // Confusion cured!
    }
    return { ...status, turnsRemaining: remaining };
  }
  return status;
}
