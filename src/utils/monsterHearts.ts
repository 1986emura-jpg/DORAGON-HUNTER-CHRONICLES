import { HunterState, Monster, MonsterHeart, Rarity } from '../types/game';

export const MAX_EQUIPPED_MONSTER_HEARTS = 3;

const RARITY_TIER_SCORE: Record<Rarity, number> = {
  N: 1,
  UC: 2,
  R: 3,
  SR: 4,
  SSR: 5,
  UR: 6,
  LR: 7,
  SEC: 8,
  GOD: 9,
  'GOD+': 10,
  EARTH: 11,
  UNIVERSE: 12,
  ULTIMATE: 13,
  ETR: 14,
  GXR: 15,
  EX: 16,
  INFINITY: 17,
  'INF+': 18,
  SUSHI: 19,
};

export interface MonsterHeartTotals {
  atk: number;
  atkPct: number;
  def: number;
  defPct: number;
  spd: number;
  hp: number;
  hpPct: number;
  mp: number;
  critRate: number;
  evasion: number;
  dropLuck: number;
}

export function getMonsterHeartRarityScore(rarity: Rarity): number {
  return RARITY_TIER_SCORE[rarity] || 1;
}

export function formatMonsterHeartBonuses(heart: MonsterHeart): string {
  const b = heart.bonuses;
  const parts: string[] = [];
  if (b.atk) parts.push(`ATK+${b.atk.toLocaleString()}`);
  if (b.atkPct) parts.push(`ATK+${b.atkPct}%`);
  if (b.def) parts.push(`DEF+${b.def.toLocaleString()}`);
  if (b.defPct) parts.push(`DEF+${b.defPct}%`);
  if (b.spd) parts.push(`SPD+${b.spd.toLocaleString()}`);
  if (b.hp) parts.push(`HP+${b.hp.toLocaleString()}`);
  if (b.hpPct) parts.push(`HP+${b.hpPct}%`);
  if (b.mp) parts.push(`MP+${b.mp.toLocaleString()}`);
  if (b.critRate) parts.push(`会心+${b.critRate}%`);
  if (b.evasion) parts.push(`回避+${b.evasion}%`);
  if (b.dropLuck) parts.push(`運+${b.dropLuck}%`);
  return parts.join(' / ');
}

export function createMonsterHeartFromMonster(monster: Monster): MonsterHeart {
  const tier = getMonsterHeartRarityScore(monster.rarity);
  const lvScale = 1 + Math.min(250, Math.max(0, monster.level - 1)) * 0.015;
  const powerBase = Math.max(1, tier * tier * 4 * lvScale);

  const bonuses: MonsterHeart['bonuses'] = {};
  const atk = Math.max(1, monster.atk || 1);
  const def = Math.max(1, monster.def || 1);
  const spd = Math.max(1, monster.spd || 1);

  // Determine stat archetype from monster element & highest stat
  switch (monster.element) {
    case 'FIRE':
      bonuses.atk = Math.max(5, Math.round(powerBase * 1.25));
      bonuses.critRate = Math.min(18, Math.max(1, Math.round(tier * 0.7)));
      if (tier >= 6) bonuses.atkPct = Math.round(tier * 1.1);
      break;
    case 'ICE':
    case 'WATER':
      bonuses.def = Math.max(5, Math.round(powerBase * 1.15));
      bonuses.mp = Math.max(10, Math.round(powerBase * 0.85));
      if (tier >= 6) bonuses.defPct = Math.round(tier * 1.0);
      break;
    case 'THUNDER':
      bonuses.spd = Math.max(4, Math.round(powerBase * 0.8));
      bonuses.evasion = Math.min(14, Math.max(1, Math.round(tier * 0.6)));
      if (tier >= 5) bonuses.critRate = Math.min(15, Math.max(1, Math.round(tier * 0.55)));
      break;
    case 'DRAGON':
      bonuses.atk = Math.max(6, Math.round(powerBase * 1.1));
      bonuses.def = Math.max(6, Math.round(powerBase * 0.95));
      bonuses.hp = Math.max(30, Math.round(powerBase * 4.5));
      if (tier >= 7) {
        bonuses.atkPct = Math.round(tier * 1.0);
        bonuses.hpPct = Math.round(tier * 0.9);
      }
      break;
    case 'HOLY':
      bonuses.hp = Math.max(35, Math.round(powerBase * 5.2));
      bonuses.mp = Math.max(12, Math.round(powerBase * 1.1));
      bonuses.dropLuck = Math.min(35, Math.max(2, Math.round(tier * 1.4)));
      break;
    case 'DARK':
      bonuses.atk = Math.max(6, Math.round(powerBase * 1.35));
      bonuses.atkPct = Math.max(1, Math.round(tier * 1.25));
      bonuses.critRate = Math.min(20, Math.max(2, Math.round(tier * 0.8)));
      break;
    default: {
      // Scale off the monster's strongest natural stat
      const maxStat = Math.max(atk, def, spd);
      if (maxStat === atk) {
        bonuses.atk = Math.max(5, Math.round(powerBase * 1.15));
        bonuses.hp = Math.max(20, Math.round(powerBase * 3.0));
      } else if (maxStat === def) {
        bonuses.def = Math.max(5, Math.round(powerBase * 1.25));
        bonuses.hp = Math.max(25, Math.round(powerBase * 3.5));
      } else {
        bonuses.spd = Math.max(4, Math.round(powerBase * 0.75));
        bonuses.dropLuck = Math.min(25, Math.max(1, Math.round(tier * 1.0)));
      }
      if (tier >= 8) bonuses.defPct = Math.round(tier * 0.8);
      break;
    }
  }

  // Extra scaling punch for high-tier bosses (GOD+ and beyond)
  if (tier >= 10) {
    bonuses.hpPct = (bonuses.hpPct || 0) + Math.round((tier - 8) * 1.6);
  }
  if (tier >= 13) {
    bonuses.atkPct = (bonuses.atkPct || 0) + Math.round((tier - 11) * 1.8);
    bonuses.defPct = (bonuses.defPct || 0) + Math.round((tier - 11) * 1.5);
  }

  const dummy: MonsterHeart = {
    id: `heart_${monster.id}_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    monsterId: monster.id,
    monsterName: monster.name,
    rarity: monster.rarity,
    element: monster.element,
    iconSymbol: monster.iconSymbol || 'favorite',
    description: '',
    bonuses,
    obtainedAt: Date.now(),
  };
  dummy.description = `${monster.name}の力が宿る心。${formatMonsterHeartBonuses(dummy)}`;
  return dummy;
}

export function getEquippedMonsterHearts(hunter: HunterState): MonsterHeart[] {
  const owned = hunter.ownedMonsterHearts || [];
  const ids = (hunter.equippedMonsterHeartIds || []).slice(0, MAX_EQUIPPED_MONSTER_HEARTS);
  const byId = new Map(owned.map(h => [h.id, h]));
  return ids.map(id => byId.get(id)).filter((h): h is MonsterHeart => Boolean(h));
}

export function getEquippedMonsterHeartTotals(hunter: HunterState): MonsterHeartTotals {
  const totals: MonsterHeartTotals = {
    atk: 0,
    atkPct: 0,
    def: 0,
    defPct: 0,
    spd: 0,
    hp: 0,
    hpPct: 0,
    mp: 0,
    critRate: 0,
    evasion: 0,
    dropLuck: 0,
  };
  for (const h of getEquippedMonsterHearts(hunter)) {
    const b = h.bonuses;
    totals.atk += b.atk || 0;
    totals.atkPct += b.atkPct || 0;
    totals.def += b.def || 0;
    totals.defPct += b.defPct || 0;
    totals.spd += b.spd || 0;
    totals.hp += b.hp || 0;
    totals.hpPct += b.hpPct || 0;
    totals.mp += b.mp || 0;
    totals.critRate += b.critRate || 0;
    totals.evasion += b.evasion || 0;
    totals.dropLuck += b.dropLuck || 0;
  }
  return totals;
}
