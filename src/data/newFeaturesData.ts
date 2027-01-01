import { Armor, HunterState, InventoryItem, Rarity, Weapon, WeeklyPassState } from '../types/game';
import { getTodayKeyJst } from './extraSystemsData';

// ==================== #11 DECORATION JEWELS (装飾珠) ====================

export interface JewelDef {
  id: string;
  name: string;
  rarity: Rarity;
  colorClass: string;
  iconSymbol: string;
  description: string;
  craftCostGold: number;
  craftCrystalCost: number; // 珠結晶
  equipRestriction?: 'WEAPON' | 'ARMOR'; // 武器専用 / 防具専用
  bonus: {
    atkPct?: number;
    defPct?: number;
    spdPct?: number;
    hpPct?: number;
    mpPct?: number;
    critRate?: number;
    critDamage?: number;
    dropLuck?: number;
    damageCut?: number;
    lifestealPct?: number;
    bossDmgPct?: number;
    statusInflict?: number;
    poisonOnHit?: boolean; // 武器専用：与ダメ時に毒付与
    poisonOnDamageTaken?: boolean; // 防具専用：被ダメ時に毒付与
  };
}

export const JEWEL_CRYSTAL_ID = 'mat_jewel_crystal';
export const JEWEL_CRYSTAL_NAME = '珠結晶';
export const UPGRADE_STONE_ID = 'mat_upgrade_stone';
export const UPGRADE_STONE_NAME = '強化石';
export const ARMOR_SPHERE_ID = 'mat_armor_sphere';
export const ARMOR_SPHERE_NAME = '鎧玉';
export const GEM_SHARD_ID = 'mat_gem_shard';
export const GEM_SHARD_NAME = '竜晶石の欠片';
export const NEW_YEAR_TICKET_ID = 'ticket_new_year';
export const NEW_YEAR_TICKET_NAME = 'お正月ガチャチケット';

export const JEWELS_DATABASE: JewelDef[] = [
  {
    id: 'jwl_atk_1',
    name: '剛撃珠【壱】',
    rarity: 'R',
    colorClass: 'text-rose-300 border-rose-500/50 bg-rose-950/50',
    iconSymbol: 'local_fire_department',
    description: '攻撃力 +6%',
    craftCostGold: 2000,
    craftCrystalCost: 15,
    bonus: { atkPct: 6 },
  },
  {
    id: 'jwl_atk_2',
    name: '剛撃珠【極】',
    rarity: 'UR',
    colorClass: 'text-rose-200 border-rose-400/70 bg-rose-950/80',
    iconSymbol: 'whatshot',
    description: '攻撃力 +14%',
    craftCostGold: 15000,
    craftCrystalCost: 55,
    bonus: { atkPct: 14 },
  },
  {
    id: 'jwl_crit_1',
    name: '痛撃珠【壱】',
    rarity: 'SR',
    colorClass: 'text-amber-300 border-amber-500/50 bg-amber-950/50',
    iconSymbol: 'bolt',
    description: '会心率 +7% / 会心倍率 +15%',
    craftCostGold: 4500,
    craftCrystalCost: 24,
    bonus: { critRate: 7, critDamage: 15 },
  },
  {
    id: 'jwl_crit_2',
    name: '超会心珠【極】',
    rarity: 'LR',
    colorClass: 'text-amber-200 border-amber-300/80 bg-amber-950/80',
    iconSymbol: 'flash_on',
    description: '会心率 +14% / 会心倍率 +35%',
    craftCostGold: 28000,
    craftCrystalCost: 85,
    bonus: { critRate: 14, critDamage: 35 },
  },
  {
    id: 'jwl_def_1',
    name: '鉄壁珠【壱】',
    rarity: 'R',
    colorClass: 'text-sky-300 border-sky-500/50 bg-sky-950/50',
    iconSymbol: 'shield',
    description: '防御力 +8% / 被ダメ軽減 +4%',
    craftCostGold: 2200,
    craftCrystalCost: 15,
    bonus: { defPct: 8, damageCut: 4 },
  },
  {
    id: 'jwl_spd_1',
    name: '疾風珠【壱】',
    rarity: 'SR',
    colorClass: 'text-emerald-300 border-emerald-500/50 bg-emerald-950/50',
    iconSymbol: 'air',
    description: '素早さ +10%',
    craftCostGold: 4000,
    craftCrystalCost: 20,
    bonus: { spdPct: 10 },
  },
  {
    id: 'jwl_hp_1',
    name: '活力珠【壱】',
    rarity: 'R',
    colorClass: 'text-green-300 border-green-500/50 bg-green-950/50',
    iconSymbol: 'favorite',
    description: '最大HP +10%',
    craftCostGold: 2200,
    craftCrystalCost: 15,
    bonus: { hpPct: 10 },
  },
  {
    id: 'jwl_mp_1',
    name: '魔泉珠【壱】',
    rarity: 'R',
    colorClass: 'text-cyan-300 border-cyan-500/50 bg-cyan-950/50',
    iconSymbol: 'water_drop',
    description: '最大MP +14%',
    craftCostGold: 2200,
    craftCrystalCost: 15,
    bonus: { mpPct: 14 },
  },
  {
    id: 'jwl_luck_1',
    name: '強運珠【極】',
    rarity: 'SSR',
    colorClass: 'text-yellow-200 border-yellow-400/70 bg-yellow-950/60',
    iconSymbol: 'diamond',
    description: 'ドロップ運 +22%',
    craftCostGold: 12000,
    craftCrystalCost: 48,
    bonus: { dropLuck: 22 },
  },
  {
    id: 'jwl_drain_1',
    name: '吸血珠【極】',
    rarity: 'SSR',
    colorClass: 'text-fuchsia-200 border-fuchsia-400/70 bg-fuchsia-950/60',
    iconSymbol: 'bloodtype',
    description: '与ダメージの 6% HP吸収',
    craftCostGold: 16000,
    craftCrystalCost: 58,
    bonus: { lifestealPct: 6 },
  },
  {
    id: 'jwl_boss_1',
    name: '竜殺珠【神】',
    rarity: 'LR',
    colorClass: 'text-orange-200 border-orange-400/80 bg-orange-950/80',
    iconSymbol: 'swords',
    description: 'ボス・古龍特攻 +25% / 攻撃力 +8%',
    craftCostGold: 32000,
    craftCrystalCost: 95,
    bonus: { bossDmgPct: 25, atkPct: 8 },
  },
  {
    id: 'jwl_status_1',
    name: '覇毒珠【極】',
    rarity: 'SSR',
    colorClass: 'text-purple-200 border-purple-400/70 bg-purple-950/60',
    iconSymbol: 'science',
    description: '状態異常付与率 +18%',
    craftCostGold: 10000,
    craftCrystalCost: 42,
    bonus: { statusInflict: 18 },
  },
  {
    id: 'jwl_infplus_poison_weapon',
    name: '毒撃の宝珠【INF+】',
    rarity: 'INF+',
    equipRestriction: 'WEAPON',
    colorClass: 'rarity-infplus-card text-fuchsia-100',
    iconSymbol: 'science',
    description: '【武器専用・INF+】ダメージを与えると相手に毒状態を付与（毒が2回で猛毒に！）',
    craftCostGold: 2500000,
    craftCrystalCost: 900,
    bonus: { poisonOnHit: true },
  },
  {
    id: 'jwl_infplus_poison_armor',
    name: '毒棘の宝珠【INF+】',
    rarity: 'INF+',
    equipRestriction: 'ARMOR',
    colorClass: 'rarity-infplus-card text-emerald-100',
    iconSymbol: 'verified_user',
    description: '【防具専用・INF+】ダメージを受けると相手に毒状態を付与（毒が2回で猛毒に！）',
    craftCostGold: 2500000,
    craftCrystalCost: 900,
    bonus: { poisonOnDamageTaken: true },
  },
];

// Additional 200 expansion decoration jewels (jwl_ext_001 ~ jwl_ext_200)
const JWL_EXP_ARCHETYPES: Array<{
  prefix: string;
  icon: string;
  color: string;
  build: (t: number) => { bonus: JewelDef['bonus']; desc: string };
}> = [
  { prefix: '剛撃珠', icon: 'local_fire_department', color: 'text-rose-200 border-rose-400/70 bg-rose-950/70', build: t => ({ bonus: { atkPct: Math.round(t * 2.2) }, desc: `攻撃力 +${Math.round(t * 2.2)}%` }) },
  { prefix: '痛撃珠', icon: 'bolt', color: 'text-amber-200 border-amber-400/70 bg-amber-950/70', build: t => ({ bonus: { critRate: Math.round(t * 1.4), critDamage: Math.round(t * 3.8) }, desc: `会心率 +${Math.round(t * 1.4)}% / 会心倍率 +${Math.round(t * 3.8)}%` }) },
  { prefix: '鉄壁珠', icon: 'shield', color: 'text-sky-200 border-sky-400/70 bg-sky-950/70', build: t => ({ bonus: { defPct: Math.round(t * 2.4), damageCut: Math.min(30, Math.round(t * 1.1)) }, desc: `防御力 +${Math.round(t * 2.4)}% / 軽減 +${Math.min(30, Math.round(t * 1.1))}%` }) },
  { prefix: '疾風珠', icon: 'air', color: 'text-emerald-200 border-emerald-400/70 bg-emerald-950/70', build: t => ({ bonus: { spdPct: Math.round(t * 2.5) }, desc: `素早さ +${Math.round(t * 2.5)}%` }) },
  { prefix: '活力珠', icon: 'favorite', color: 'text-green-200 border-green-400/70 bg-green-950/70', build: t => ({ bonus: { hpPct: Math.round(t * 2.8) }, desc: `最大HP +${Math.round(t * 2.8)}%` }) },
  { prefix: '魔泉珠', icon: 'water_drop', color: 'text-cyan-200 border-cyan-400/70 bg-cyan-950/70', build: t => ({ bonus: { mpPct: Math.round(t * 3.2) }, desc: `最大MP +${Math.round(t * 3.2)}%` }) },
  { prefix: '強運珠', icon: 'diamond', color: 'text-yellow-200 border-yellow-400/70 bg-yellow-950/70', build: t => ({ bonus: { dropLuck: Math.round(t * 4.5) }, desc: `ドロップ運 +${Math.round(t * 4.5)}%` }) },
  { prefix: '吸血珠', icon: 'bloodtype', color: 'text-fuchsia-200 border-fuchsia-400/70 bg-fuchsia-950/70', build: t => ({ bonus: { lifestealPct: Math.min(25, Math.max(2, Math.round(t * 0.9))) }, desc: `与ダメージ ${Math.min(25, Math.max(2, Math.round(t * 0.9)))}% HP吸収` }) },
  { prefix: '竜殺珠', icon: 'swords', color: 'text-orange-200 border-orange-400/70 bg-orange-950/70', build: t => ({ bonus: { bossDmgPct: Math.round(t * 3.5), atkPct: Math.round(t * 1.1) }, desc: `ボス特攻 +${Math.round(t * 3.5)}% / 攻撃力 +${Math.round(t * 1.1)}%` }) },
  { prefix: '覇毒珠', icon: 'science', color: 'text-purple-200 border-purple-400/70 bg-purple-950/70', build: t => ({ bonus: { statusInflict: Math.round(t * 3.0) }, desc: `異常付与率 +${Math.round(t * 3.0)}%` }) },
];

const JWL_EXP_TIERS: Array<{ label: string; rarity: Rarity; tier: number; gold: number; crystal: number }> = [
  { label: '弐', rarity: 'R', tier: 3, gold: 2500, crystal: 18 },
  { label: '参', rarity: 'SR', tier: 4, gold: 4800, crystal: 28 },
  { label: '肆', rarity: 'SSR', tier: 5, gold: 9000, crystal: 42 },
  { label: '伍', rarity: 'UR', tier: 6, gold: 16000, crystal: 60 },
  { label: '陸', rarity: 'LR', tier: 7, gold: 26000, crystal: 82 },
  { label: '漆', rarity: 'SEC', tier: 8, gold: 42000, crystal: 110 },
  { label: '捌', rarity: 'GOD', tier: 9, gold: 65000, crystal: 145 },
  { label: '玖', rarity: 'GOD+', tier: 10, gold: 95000, crystal: 185 },
  { label: '地', rarity: 'EARTH', tier: 11, gold: 130000, crystal: 230 },
  { label: '宇', rarity: 'UNIVERSE', tier: 12, gold: 175000, crystal: 280 },
  { label: '究', rarity: 'ULTIMATE', tier: 13, gold: 230000, crystal: 340 },
  { label: '永A', rarity: 'ETR', tier: 14, gold: 280000, crystal: 400 },
  { label: '永B', rarity: 'ETR', tier: 14.5, gold: 310000, crystal: 440 },
  { label: '銀A', rarity: 'GXR', tier: 15, gold: 360000, crystal: 500 },
  { label: '銀B', rarity: 'GXR', tier: 15.5, gold: 400000, crystal: 540 },
  { label: 'EX壱', rarity: 'EX', tier: 16, gold: 460000, crystal: 600 },
  { label: 'EX極', rarity: 'EX', tier: 16.5, gold: 520000, crystal: 660 },
  { label: '∞', rarity: 'INFINITY', tier: 17, gold: 620000, crystal: 740 },
  { label: '∞真', rarity: 'INFINITY', tier: 17.5, gold: 720000, crystal: 820 },
  { label: '∞+', rarity: 'INF+', tier: 19, gold: 950000, crystal: 980 },
];

for (let tIdx = 0; tIdx < JWL_EXP_TIERS.length; tIdx++) {
  const tierDef = JWL_EXP_TIERS[tIdx];
  for (let aIdx = 0; aIdx < JWL_EXP_ARCHETYPES.length; aIdx++) {
    const arch = JWL_EXP_ARCHETYPES[aIdx];
    const seq = tIdx * JWL_EXP_ARCHETYPES.length + aIdx + 1;
    const built = arch.build(tierDef.tier);
    JEWELS_DATABASE.push({
      id: `jwl_ext_${String(seq).padStart(3, '0')}`,
      name: `${arch.prefix}【${tierDef.label}】`,
      rarity: tierDef.rarity,
      colorClass: arch.color,
      iconSymbol: arch.icon,
      description: built.desc,
      craftCostGold: tierDef.gold,
      craftCrystalCost: tierDef.crystal,
      bonus: built.bonus,
    });
  }
}

export function getJewelById(id: string): JewelDef | undefined {
  return JEWELS_DATABASE.find(j => j.id === id);
}

export function getItemMaxSlots(rarity: Rarity): number {
  if (rarity === 'N' || rarity === 'UC' || rarity === 'R') return 1;
  if (
    rarity === 'SR' ||
    rarity === 'SSR' ||
    rarity === 'UR' ||
    rarity === 'LR' ||
    rarity === 'SEC' ||
    rarity === 'GOD'
  ) {
    return 2;
  }
  // GOD+ and above (GOD+, EARTH, UNIVERSE, ULTIMATE, ETR, GXR, EX, INFINITY, INF+, SUSHI)
  return 3;
}

export const JEWEL_MAX_LEVEL = 10;

export function getJewelLevel(hunter: HunterState, jewelId: string): number {
  const raw = hunter.jewelLevels?.[jewelId] || 1;
  return Math.max(1, Math.min(JEWEL_MAX_LEVEL, Math.floor(raw)));
}

export function getScaledJewelBonus(def: JewelDef, level: number): JewelDef['bonus'] {
  const lv = Math.max(1, Math.min(JEWEL_MAX_LEVEL, Math.floor(level || 1)));
  const mult = 1 + (lv - 1) * 0.25; // Lv1=1.0x, Lv10=3.25x
  const s = (v?: number) => (typeof v === 'number' && v > 0 ? Math.max(v, Math.round(v * mult)) : undefined);
  return {
    atkPct: s(def.bonus.atkPct),
    defPct: s(def.bonus.defPct),
    spdPct: s(def.bonus.spdPct),
    hpPct: s(def.bonus.hpPct),
    mpPct: s(def.bonus.mpPct),
    critRate: s(def.bonus.critRate),
    critDamage: s(def.bonus.critDamage),
    dropLuck: s(def.bonus.dropLuck),
    damageCut: s(def.bonus.damageCut),
    lifestealPct: s(def.bonus.lifestealPct),
    bossDmgPct: s(def.bonus.bossDmgPct),
    statusInflict: s(def.bonus.statusInflict),
    poisonOnHit: def.bonus.poisonOnHit,
    poisonOnDamageTaken: def.bonus.poisonOnDamageTaken,
  };
}

export function formatJewelBonus(bonus: JewelDef['bonus']): string {
  const parts: string[] = [];
  if (bonus.atkPct) parts.push(`ATK+${bonus.atkPct}%`);
  if (bonus.defPct) parts.push(`DEF+${bonus.defPct}%`);
  if (bonus.spdPct) parts.push(`SPD+${bonus.spdPct}%`);
  if (bonus.hpPct) parts.push(`HP+${bonus.hpPct}%`);
  if (bonus.mpPct) parts.push(`MP+${bonus.mpPct}%`);
  if (bonus.critRate) parts.push(`会心率+${bonus.critRate}%`);
  if (bonus.critDamage) parts.push(`会心倍率+${bonus.critDamage}%`);
  if (bonus.dropLuck) parts.push(`運+${bonus.dropLuck}%`);
  if (bonus.damageCut) parts.push(`軽減+${bonus.damageCut}%`);
  if (bonus.lifestealPct) parts.push(`吸血+${bonus.lifestealPct}%`);
  if (bonus.bossDmgPct) parts.push(`ボス+${bonus.bossDmgPct}%`);
  if (bonus.statusInflict) parts.push(`異常+${bonus.statusInflict}%`);
  if (bonus.poisonOnHit) parts.push('武器専用:与ダメ時毒付与');
  if (bonus.poisonOnDamageTaken) parts.push('防具専用:被ダメ時毒付与');
  return parts.join(' / ');
}

export function getJewelUpgradeCost(def: JewelDef, currentLevel: number): { gold: number; crystals: number } {
  const lv = Math.max(1, Math.min(JEWEL_MAX_LEVEL - 1, Math.floor(currentLevel || 1)));
  const gold = Math.max(3000, Math.round(def.craftCostGold * (0.45 + lv * 0.35)));
  const crystals = Math.max(12, Math.round(def.craftCrystalCost * (0.35 + lv * 0.25)));
  return { gold, crystals };
}

export function getEquippedJewelTotals(hunter: HunterState) {
  const map = hunter.equippedJewelsByItem || {};
  const weaponIds = [hunter.equippedWeapon?.id, hunter.subWeapon?.id].filter(Boolean) as string[];
  const armorIds = [hunter.equippedArmor?.id].filter(Boolean) as string[];
  const itemIds = [...weaponIds, ...armorIds];

  const totals = {
    atkPct: 0,
    defPct: 0,
    spdPct: 0,
    hpPct: 0,
    mpPct: 0,
    critRate: 0,
    critDamage: 0,
    dropLuck: 0,
    damageCut: 0,
    lifestealPct: 0,
    bossDmgPct: 0,
    statusInflict: 0,
    poisonOnHit: false,
    poisonOnDamageTaken: false,
  };

  for (const itemId of itemIds) {
    const isWeapon = weaponIds.includes(itemId);
    const isArmor = armorIds.includes(itemId);
    const slots = map[itemId] || [];
    for (const jId of slots) {
      const def = getJewelById(jId);
      if (!def) continue;
      const scaled = getScaledJewelBonus(def, getJewelLevel(hunter, jId));
      totals.atkPct += scaled.atkPct || 0;
      totals.defPct += scaled.defPct || 0;
      totals.spdPct += scaled.spdPct || 0;
      totals.hpPct += scaled.hpPct || 0;
      totals.mpPct += scaled.mpPct || 0;
      totals.critRate += scaled.critRate || 0;
      totals.critDamage += scaled.critDamage || 0;
      totals.dropLuck += scaled.dropLuck || 0;
      totals.damageCut += scaled.damageCut || 0;
      totals.lifestealPct += scaled.lifestealPct || 0;
      totals.bossDmgPct += scaled.bossDmgPct || 0;
      totals.statusInflict += scaled.statusInflict || 0;
      if (isWeapon && scaled.poisonOnHit) totals.poisonOnHit = true;
      if (isArmor && scaled.poisonOnDamageTaken) totals.poisonOnDamageTaken = true;
    }
  }
  return totals;
}

// ==================== #18 WEAPON MASTERY (武器熟練度) ====================

export interface WeaponMasteryInfo {
  kills: number;
  level: number;
  atkPctBonus: number;
  critBonus: number;
  currentIntoLevel: number;
  neededForNext: number;
  progressPct: number;
}

export const MASTERY_THRESHOLDS = [
  0, 15, 45, 95, 170, 280, 430, 620, 860, 1150,
  1520, 1980, 2550, 3250, 4100, 5100, 6300, 7700, 9300, 11200,
];

export function getWeaponMasteryKey(w: { name: string } | null | undefined): string {
  return w?.name || '';
}

export function getWeaponMasteryInfo(killsRaw: number): WeaponMasteryInfo {
  const kills = Math.max(0, Math.floor(killsRaw || 0));
  let level = 1;
  for (let i = 1; i < MASTERY_THRESHOLDS.length; i++) {
    if (kills >= MASTERY_THRESHOLDS[i]) level = i + 1;
    else break;
  }
  const curStart = MASTERY_THRESHOLDS[level - 1] || 0;
  const nextStart = MASTERY_THRESHOLDS[level] || curStart + 250;
  const currentIntoLevel = Math.max(0, kills - curStart);
  const neededForNext = Math.max(1, nextStart - curStart);
  const isMax = level >= MASTERY_THRESHOLDS.length;
  return {
    kills,
    level,
    atkPctBonus: (level - 1) * 2, // +2% ATK per mastery level
    critBonus: Math.round((level - 1) * 0.8 * 10) / 10, // +0.8% crit per level
    currentIntoLevel: isMax ? neededForNext : currentIntoLevel,
    neededForNext,
    progressPct: isMax ? 100 : Math.min(100, Math.round((currentIntoLevel / neededForNext) * 100)),
  };
}

export const MASTERY_MILESTONES: Array<{ level: number; gems: number; crystals: number; label: string }> = [
  { level: 3, gems: 300, crystals: 2, label: '熟練Lv.3 報酬' },
  { level: 5, gems: 800, crystals: 5, label: '熟練Lv.5 報酬' },
  { level: 10, gems: 2500, crystals: 12, label: '熟練Lv.10 報酬' },
  { level: 15, gems: 5000, crystals: 25, label: '熟練Lv.15 報酬' },
];

// ==================== ARMOR MASTERY (防具熟練度) ====================

export interface ArmorMasteryInfo {
  battles: number;
  level: number;
  defPctBonus: number;
  hpPctBonus: number;
  damageCutBonus: number;
  currentIntoLevel: number;
  neededForNext: number;
  progressPct: number;
}

export function getArmorMasteryKey(a: { name: string } | null | undefined): string {
  return a?.name || '';
}

export function getArmorMasteryInfo(battlesRaw: number): ArmorMasteryInfo {
  const battles = Math.max(0, Math.floor(battlesRaw || 0));
  let level = 1;
  for (let i = 1; i < MASTERY_THRESHOLDS.length; i++) {
    if (battles >= MASTERY_THRESHOLDS[i]) level = i + 1;
    else break;
  }
  const curStart = MASTERY_THRESHOLDS[level - 1] || 0;
  const nextStart = MASTERY_THRESHOLDS[level] || curStart + 250;
  const currentIntoLevel = Math.max(0, battles - curStart);
  const neededForNext = Math.max(1, nextStart - curStart);
  const isMax = level >= MASTERY_THRESHOLDS.length;
  return {
    battles,
    level,
    defPctBonus: (level - 1) * 2, // +2% DEF per mastery level
    hpPctBonus: (level - 1) * 1, // +1% HP per mastery level
    damageCutBonus: Math.round((level - 1) * 0.7 * 10) / 10, // +0.7% damageCut per level
    currentIntoLevel: isMax ? neededForNext : currentIntoLevel,
    neededForNext,
    progressPct: isMax ? 100 : Math.min(100, Math.round((currentIntoLevel / neededForNext) * 100)),
  };
}

// ==================== #20 DISMANTLE / RECYCLE (分解・リサイクル) ====================

const RARITY_SCORE: Record<Rarity, number> = {
  N: 1, UC: 2, R: 3, SR: 4, SSR: 5, UR: 6, LR: 7, SEC: 8, GOD: 9, 'GOD+': 10,
  EARTH: 11, UNIVERSE: 12, ULTIMATE: 13, ETR: 14, GXR: 15, EX: 16, INFINITY: 17, 'INF+': 18, SUSHI: 19,
};

export interface DismantleYield {
  gold: number;
  stones: number;
  crystals: number;
  gemShards: number;
  directGems: number;
}

export function getDismantleYield(item: Weapon | Armor): DismantleYield {
  const r = RARITY_SCORE[item.rarity] || 1;
  const lv = Math.max(1, item.level || 1);
  const lb = Math.max(0, item.limitBreak || 0);
  return {
    gold: Math.floor(r * 150 + lv * 80 + lb * 350),
    stones: Math.max(1, Math.floor(r * 0.8 + lb * 1.5)),
    crystals: Math.max(1, Math.floor(r * 0.65 + (lv >= 10 ? 1 : 0) + lb)),
    gemShards: Math.max(1, r * 2 + lb * 3),
    directGems: r >= 8 ? (r - 6) * 25 : r >= 5 ? (r - 4) * 10 : 0,
  };
}

// ==================== #22 EXPEDITIONS (派遣探検) ====================

export interface ExpeditionBiome {
  id: string;
  name: string;
  subtitle: string;
  durationSec: number;
  durationLabel: string;
  minGold: number;
  maxGold: number;
  minGems: number;
  maxGems: number;
  crystalsMin: number;
  crystalsMax: number;
  jewelDropChance: number;
  materials: string[];
  accentClass: string;
  iconSymbol: string;
}

export const EXPEDITION_BIOMES: ExpeditionBiome[] = [
  {
    id: 'bio_meadow',
    name: '翠風の草原採掘地',
    subtitle: '短時間で基本素材と珠結晶を回収',
    durationSec: 60,
    durationLabel: '1分',
    minGold: 300,
    maxGold: 700,
    minGems: 15,
    maxGems: 35,
    crystalsMin: 1,
    crystalsMax: 2,
    jewelDropChance: 0.08,
    materials: ['鉄鉱石', '魔物の骨', '竜の鱗', '清流の真珠'],
    accentClass: 'border-emerald-500/50 from-emerald-950/50 to-slate-950',
    iconSymbol: 'forest',
  },
  {
    id: 'bio_volcano',
    name: '紅蓮の火山鉱脈',
    subtitle: '強化素材・火系レア素材が豊富',
    durationSec: 300,
    durationLabel: '5分',
    minGold: 1200,
    maxGold: 2600,
    minGems: 50,
    maxGems: 110,
    crystalsMin: 2,
    crystalsMax: 4,
    jewelDropChance: 0.16,
    materials: ['獄炎の竜鱗', '溶岩の核', '紅蓮の結晶', '王冠スライムの結晶'],
    accentClass: 'border-rose-500/50 from-rose-950/50 to-slate-950',
    iconSymbol: 'volcano',
  },
  {
    id: 'bio_abyss',
    name: '深海の蒼晶遺跡',
    subtitle: '高級魚介・寿司食材・珠結晶狙い',
    durationSec: 900,
    durationLabel: '15分',
    minGold: 3200,
    maxGold: 6200,
    minGems: 120,
    maxGems: 260,
    crystalsMin: 3,
    crystalsMax: 7,
    jewelDropChance: 0.25,
    materials: ['深海の蒼核', '清流の真珠', '大トロマグロ', '星海ウニ'],
    accentClass: 'border-cyan-500/50 from-cyan-950/50 to-slate-950',
    iconSymbol: 'scuba_diving',
  },
  {
    id: 'bio_tomb',
    name: '古代竜墓・星の渓谷',
    subtitle: '希少珠・竜晶石・最上位素材が狙える',
    durationSec: 1800,
    durationLabel: '30分',
    minGold: 6800,
    maxGold: 12500,
    minGems: 260,
    maxGems: 520,
    crystalsMin: 5,
    crystalsMax: 11,
    jewelDropChance: 0.38,
    materials: ['無限の嵐晶', '星屑の竜鱗', '古龍の血', '黄金イクラ'],
    accentClass: 'border-amber-400/60 from-amber-950/50 to-slate-950',
    iconSymbol: 'auto_awesome',
  },
];

// ==================== #25 FISHING (竜都フィッシング) ====================

export interface FishingSpot {
  id: string;
  name: string;
  costGold: number;
  barSpeed: number; // higher = faster cursor
  sweetWidth: number; // percentage width
  rarityBoost: number;
  desc: string;
  accent: string;
}

export const FISHING_SPOTS: FishingSpot[] = [
  {
    id: 'spot_river',
    name: '清流の岸辺',
    costGold: 100,
    barSpeed: 1.0,
    sweetWidth: 28,
    rarityBoost: 1,
    desc: '初心者向け。基本魚介・珠結晶が釣れる',
    accent: 'border-emerald-500/50 text-emerald-200',
  },
  {
    id: 'spot_port',
    name: '竜都の大港',
    costGold: 450,
    barSpeed: 1.35,
    sweetWidth: 22,
    rarityBoost: 2,
    desc: '高級魚・サーモン・マグロが豊富',
    accent: 'border-sky-500/50 text-sky-200',
  },
  {
    id: 'spot_abyss',
    name: '深淵の渦潮',
    costGold: 1200,
    barSpeed: 1.75,
    sweetWidth: 16,
    rarityBoost: 3,
    desc: '大トロ・星海ウニ・装飾珠が狙える',
    accent: 'border-indigo-400/60 text-indigo-200',
  },
  {
    id: 'spot_astral',
    name: '星海の秘釣堀',
    costGold: 3000,
    barSpeed: 2.15,
    sweetWidth: 13,
    rarityBoost: 4,
    desc: '黄金マグロ・大量竜晶石・最上位珠',
    accent: 'border-amber-400/70 text-amber-200',
  },
];

export interface FishingCatch {
  name: string;
  rarity: Rarity;
  cm: number;
  gold: number;
  gems: number;
  crystals: number;
  isMaterial: boolean;
  jewelId?: string;
}

export const FISHING_CATCH_TABLE: Array<{
  name: string;
  rarity: Rarity;
  minCm: number;
  maxCm: number;
  baseGold: number;
  baseGems: number;
  crystals: number;
  minTier: number;
  weight: number;
}> = [
  { name: '清流イワナ', rarity: 'N', minCm: 18, maxCm: 42, baseGold: 220, baseGems: 5, crystals: 0, minTier: 1, weight: 32 },
  { name: '銀鱗サーモン', rarity: 'UC', minCm: 35, maxCm: 78, baseGold: 420, baseGems: 12, crystals: 1, minTier: 1, weight: 28 },
  { name: '清流の真珠貝', rarity: 'R', minCm: 12, maxCm: 28, baseGold: 650, baseGems: 25, crystals: 1, minTier: 1, weight: 20 },
  { name: '蒼海マグロ', rarity: 'SR', minCm: 90, maxCm: 180, baseGold: 1100, baseGems: 45, crystals: 2, minTier: 2, weight: 16 },
  { name: '伊勢エビの王様', rarity: 'SSR', minCm: 40, maxCm: 85, baseGold: 2200, baseGems: 90, crystals: 3, minTier: 2, weight: 11 },
  { name: '大トロマグロ', rarity: 'UR', minCm: 140, maxCm: 260, baseGold: 3800, baseGems: 160, crystals: 4, minTier: 3, weight: 8 },
  { name: '星海ウニ', rarity: 'LR', minCm: 15, maxCm: 35, baseGold: 5500, baseGems: 240, crystals: 6, minTier: 3, weight: 6 },
  { name: '黄金イクラの宝箱', rarity: 'SEC', minCm: 30, maxCm: 65, baseGold: 9500, baseGems: 450, crystals: 8, minTier: 4, weight: 4 },
  { name: '星海竜マグロ', rarity: 'GOD', minCm: 220, maxCm: 480, baseGold: 18000, baseGems: 900, crystals: 12, minTier: 4, weight: 2 },
];

// ==================== #48 WEEKLY MISSIONS & BATTLE PASS ====================

export function getCurrentWeekKeyJst(now = Date.now()): string {
  const jst = new Date(now + 9 * 3600 * 1000);
  const year = jst.getUTCFullYear();
  const jan1 = new Date(Date.UTC(year, 0, 1));
  const dayOfYear = Math.floor((jst.getTime() - jan1.getTime()) / 86400000) + 1;
  const weekNum = Math.ceil((dayOfYear + jan1.getUTCDay()) / 7);
  return `${year}-W${String(weekNum).padStart(2, '0')}`;
}

export function getNormalizedWeeklyPass(state?: WeeklyPassState | null): WeeklyPassState {
  const currentWeek = getCurrentWeekKeyJst();
  if (!state || state.weekKey !== currentWeek) {
    return {
      weekKey: currentWeek,
      exp: 0,
      progress: {},
      claimedMissionIds: [],
      claimedTierNumbers: [],
    };
  }
  return {
    weekKey: currentWeek,
    exp: Math.max(0, Number(state.exp) || 0),
    progress: { ...(state.progress || {}) },
    claimedMissionIds: Array.isArray(state.claimedMissionIds) ? state.claimedMissionIds : [],
    claimedTierNumbers: Array.isArray(state.claimedTierNumbers) ? state.claimedTierNumbers : [],
  };
}

export function addWeeklyPassProgress(
  prev: WeeklyPassState | undefined,
  metric: keyof typeof WEEKLY_METRIC_LABELS,
  amount = 1
): WeeklyPassState {
  const base = getNormalizedWeeklyPass(prev);
  return {
    ...base,
    progress: {
      ...base.progress,
      [metric]: (base.progress[metric] || 0) + amount,
    },
  };
}

export const WEEKLY_METRIC_LABELS = {
  kills: 'モンスター討伐',
  bossKills: '強敵・ボス討伐',
  dungeonFloors: 'ダンジョン階層突破',
  gachaPulls: 'ガチャ召喚',
  fishingCount: '釣り成功',
  expeditionClaims: '派遣探検の受取',
  dismantleCount: '武具の分解',
  forgeCount: '工房での作成',
  cookCount: '料理の調理',
  casinoWins: 'カジノ勝利',
} as const;

export type WeeklyMetricKey = keyof typeof WEEKLY_METRIC_LABELS;

export interface WeeklyMissionDef {
  id: string;
  metric: WeeklyMetricKey;
  title: string;
  target: number;
  passExp: number;
  gems: number;
}

export const WEEKLY_MISSIONS: WeeklyMissionDef[] = [
  { id: 'wm_kills_15', metric: 'kills', title: 'モンスターを15体討伐', target: 15, passExp: 180, gems: 150 },
  { id: 'wm_kills_50', metric: 'kills', title: 'モンスターを50体討伐', target: 50, passExp: 320, gems: 400 },
  { id: 'wm_boss_5', metric: 'bossKills', title: 'ボス・古龍を5体討伐', target: 5, passExp: 260, gems: 350 },
  { id: 'wm_dungeon_10', metric: 'dungeonFloors', title: 'ダンジョンを10階層突破', target: 10, passExp: 300, gems: 450 },
  { id: 'wm_fish_5', metric: 'fishingCount', title: '竜都フィッシングで5回釣る', target: 5, passExp: 180, gems: 200 },
  { id: 'wm_exp_3', metric: 'expeditionClaims', title: '派遣探検の報酬を3回受取', target: 3, passExp: 200, gems: 250 },
  { id: 'wm_dis_5', metric: 'dismantleCount', title: '不要な武具を5個分解', target: 5, passExp: 150, gems: 180 },
  { id: 'wm_forge_3', metric: 'forgeCount', title: '武具工房で3回作成', target: 3, passExp: 180, gems: 200 },
  { id: 'wm_cook_3', metric: 'cookCount', title: '料理を3回調理', target: 3, passExp: 150, gems: 180 },
  { id: 'wm_casino_3', metric: 'casinoWins', title: 'カジノで3回勝利', target: 3, passExp: 160, gems: 200 },
];

export interface BattlePassTierDef {
  tier: number;
  requiredExp: number;
  label: string;
  gold?: number;
  gems?: number;
  crystals?: number;
  stones?: number;
  tickets?: number;
  jewelId?: string;
}

export const BATTLE_PASS_TIERS: BattlePassTierDef[] = Array.from({ length: 20 }, (_, idx) => {
  const tier = idx + 1;
  const requiredExp = tier * 120;
  if (tier === 5) return { tier, requiredExp, label: 'お正月ガチャチケ×1 + 500晶', gems: 500, tickets: 1, crystals: 3 };
  if (tier === 10) return { tier, requiredExp, label: '強運珠【極】 + 1,000晶', gems: 1000, jewelId: 'jwl_luck_1', crystals: 5 };
  if (tier === 15) return { tier, requiredExp, label: 'お正月ガチャチケ×2 + 1,500晶', gems: 1500, tickets: 2, crystals: 8 };
  if (tier === 20) return { tier, requiredExp, label: '竜殺珠【神】 + お正月チケ×3 + 3,000晶', gems: 3000, tickets: 3, jewelId: 'jwl_boss_1', crystals: 15 };
  if (tier % 2 === 0) return { tier, requiredExp, label: `${250 * Math.ceil(tier / 2)}晶 + 珠結晶×${1 + Math.floor(tier / 4)}`, gems: 250 * Math.ceil(tier / 2), crystals: 1 + Math.floor(tier / 4) };
  return { tier, requiredExp, label: `${(tier * 1200).toLocaleString()} G + 強化石×${tier + 1}`, gold: tier * 1200, stones: tier + 1 };
});

export function addInventoryItemCount(
  inv: InventoryItem[],
  item: { id: string; name: string; type: InventoryItem['type']; description: string; sellPrice: number },
  qty: number
): InventoryItem[] {
  if (qty <= 0) return inv;
  const idx = inv.findIndex(i => i.id === item.id || i.name === item.name);
  if (idx >= 0) {
    return inv.map((it, i) => (i === idx ? { ...it, count: (Number(it.count) || 0) + qty } : it));
  }
  return [...inv, { ...item, count: qty }];
}

export function getInventoryCount(inv: InventoryItem[], idOrName: string): number {
  return inv
    .filter(i => i.id === idOrName || i.name === idOrName)
    .reduce((sum, i) => sum + (Number(i.count) || 0), 0);
}

export function getDailyResetNote(): string {
  return `今週のキー: ${getTodayKeyJst()} / ${getCurrentWeekKeyJst()}（毎週月曜リセット・完全無料）`;
}
