import { ElementType, HunterState, InventoryItem, Rarity } from '../types/game';

// ==================== #1 ELEMENTAL WEAKNESS CHAIN ====================
export const ELEMENT_WEAKNESS_MAP: Partial<Record<ElementType, ElementType>> = {
  FIRE: 'ICE',
  ICE: 'THUNDER',
  THUNDER: 'WATER',
  WATER: 'FIRE',
  HOLY: 'DARK',
  DARK: 'HOLY',
  DRAGON: 'DRAGON',
};

export function isElementWeakness(attackEl: ElementType, defendEl: ElementType): boolean {
  if (!attackEl || !defendEl || attackEl === 'NONE' || defendEl === 'NONE') return false;
  return ELEMENT_WEAKNESS_MAP[attackEl] === defendEl;
}

export function getChainMultiplier(chainCount: number): number {
  if (chainCount <= 0) return 1.0;
  // +15% per chain step, capped at +150% (2.5x)
  return Number(Math.min(2.5, 1 + chainCount * 0.15).toFixed(2));
}

// ==================== #25 SECRET AURAS ====================
export type SecretAuraId = 'DRAGON_ONI' | 'ICE_GOD' | 'THUNDER_EMPEROR' | 'ASTRAL_GOD';

export interface SecretAuraDef {
  id: SecretAuraId;
  name: string;
  rarity: Rarity;
  colorClass: string;
  badgeColor: string;
  iconSymbol: string;
  shortEffect: string;
  description: string;
  unlockHint: string;
  atkStackPct?: number; // per turn
  defStackPct?: number; // per turn
  statusResistBonus?: number; // %
  spdBonusPct?: number; // %
  critBonus?: number; // %
  regenHpPct?: number; // per turn % of maxHP
  bossDmgBonusPct?: number; // %
}

export const SECRET_AURAS: SecretAuraDef[] = [
  {
    id: 'DRAGON_ONI',
    name: '竜鬼神のオーラ',
    rarity: 'INFINITY',
    colorClass: 'from-rose-950 via-red-900 to-amber-950 border-rose-400',
    badgeColor: 'text-rose-200 bg-rose-500/20 border-rose-400/50',
    iconSymbol: 'local_fire_department',
    shortEffect: '毎ターン ATK +15%',
    description: '危険ダンジョン100F制覇の証。毎ターン開始時に自身の攻撃力が15%ずつ累積上昇し続ける。',
    unlockHint: '危険ダンジョン100Fをクリア',
    atkStackPct: 15,
  },
  {
    id: 'ICE_GOD',
    name: '蒼氷神のオーラ',
    rarity: 'ULTIMATE',
    colorClass: 'from-cyan-950 via-sky-900 to-slate-950 border-cyan-400',
    badgeColor: 'text-cyan-200 bg-cyan-500/20 border-cyan-400/50',
    iconSymbol: 'ac_unit',
    shortEffect: '毎T DEF +15% / 異常耐性 +50%',
    description: '絶対零度の神気。毎ターン防御力が15%ずつ上昇し、状態異常耐性が大幅に高まる。',
    unlockHint: '昇格試験 HR30 または HR50 を突破',
    defStackPct: 15,
    statusResistBonus: 50,
  },
  {
    id: 'THUNDER_EMPEROR',
    name: '雷帝神のオーラ',
    rarity: 'UNIVERSE',
    colorClass: 'from-amber-950 via-yellow-900 to-slate-950 border-yellow-400',
    badgeColor: 'text-yellow-200 bg-yellow-500/20 border-yellow-400/50',
    iconSymbol: 'bolt',
    shortEffect: 'SPD +25% / 会心率 +20%',
    description: '神速の紫電を纏う闘気。戦闘中の素早さが25%上昇し、会心の一撃が20%発生しやすくなる。',
    unlockHint: '昇格試験 HR80 または ボスラッシュ20連勝達成',
    spdBonusPct: 25,
    critBonus: 20,
  },
  {
    id: 'ASTRAL_GOD',
    name: '星界神のオーラ',
    rarity: 'INFINITY',
    colorClass: 'from-indigo-950 via-purple-900 to-slate-950 border-indigo-400',
    badgeColor: 'text-indigo-200 bg-indigo-500/20 border-indigo-400/50',
    iconSymbol: 'auto_awesome',
    shortEffect: '毎T HP10%回復 / ボス特攻 +50%',
    description: '星々の加護を受けた究極の秘宝オーラ。毎ターン最大HPの10%を回復し、ボスへの与ダメージが+50%増加する。',
    unlockHint: '昇格試験 HR150 または 累計ログイン30日達成',
    regenHpPct: 10,
    bossDmgBonusPct: 50,
  },
];

export function getSecretAuraById(id?: string | null): SecretAuraDef | null {
  if (!id) return null;
  return SECRET_AURAS.find(a => a.id === id) || null;
}

export function getUnlockedAurasForHunter(hunter: HunterState): SecretAuraId[] {
  const set = new Set<SecretAuraId>(
    Array.isArray(hunter.unlockedAuraIds) ? (hunter.unlockedAuraIds as SecretAuraId[]) : []
  );
  if (hunter.hasDragonOniAura || hunter.dungeonDangerCleared) set.add('DRAGON_ONI');
  const exams = hunter.hrExamsCleared || [];
  if (exams.includes(30) || exams.includes(50)) set.add('ICE_GOD');
  if (exams.includes(80) || (hunter.bossRushBest || 0) >= 20) set.add('THUNDER_EMPEROR');
  if (exams.includes(150) || (hunter.totalLoginDays || 0) >= 30) set.add('ASTRAL_GOD');
  return Array.from(set);
}

// ==================== #3 DAILY MUTATOR DUNGEON ====================
export type DailyMutationId = 'CRIT_3X' | 'NO_HEAL' | 'INFINITE_MP' | 'HYPER_SPEED' | 'TITAN_RAID';

export interface DailyMutationDef {
  id: DailyMutationId;
  name: string;
  badge: string;
  description: string;
  enemyStatMult: number;
  rewardGoldMult: number;
  rewardGems: number;
  rewardGold: number;
  colorClass: string;
  enemyName: string;
  enemyRarity: Rarity;
  enemyElement: ElementType;
}

export const DAILY_MUTATIONS: DailyMutationDef[] = [
  {
    id: 'CRIT_3X',
    name: '会心三倍の祭壇',
    badge: '会心ダメージ 3.0倍',
    description: '敵味方ともに会心ダメージが3倍に跳ね上がる超火力ルール！',
    enemyStatMult: 1.35,
    rewardGoldMult: 2.0,
    rewardGold: 18000,
    rewardGems: 180,
    colorClass: 'from-amber-950/80 via-orange-950/60 to-black border-amber-400/70',
    enemyName: '閃耀の覇竜・ヴァルガ',
    enemyRarity: 'GOD+',
    enemyElement: 'FIRE',
  },
  {
    id: 'NO_HEAL',
    name: '回復禁止の深淵',
    badge: '回復行動・薬 封印',
    description: '回復スキル・回復アイテムが一切使えない背水の陣。速攻で撃破せよ！',
    enemyStatMult: 1.25,
    rewardGoldMult: 2.2,
    rewardGold: 22000,
    rewardGems: 220,
    colorClass: 'from-rose-950/80 via-red-950/60 to-black border-rose-400/70',
    enemyName: '血呪の死神・エクリプス',
    enemyRarity: 'EARTH',
    enemyElement: 'DARK',
  },
  {
    id: 'INFINITE_MP',
    name: '無限魔力の聖域',
    badge: 'MP消費 0（無限）',
    description: '全てのスキルをMP消費なしで連発できる爽快ルール！敵も手強い。',
    enemyStatMult: 1.55,
    rewardGoldMult: 2.0,
    rewardGold: 20000,
    rewardGems: 200,
    colorClass: 'from-cyan-950/80 via-sky-950/60 to-black border-cyan-400/70',
    enemyName: '星詠の魔導竜・アストリア',
    enemyRarity: 'UNIVERSE',
    enemyElement: 'HOLY',
  },
  {
    id: 'HYPER_SPEED',
    name: '超高速の嵐域',
    badge: '常時SPD2倍 & 2回行動UP',
    description: '全員のスピードが倍増し、連続攻撃が飛び交う目まぐるしい決戦！',
    enemyStatMult: 1.4,
    rewardGoldMult: 2.1,
    rewardGold: 19000,
    rewardGems: 190,
    colorClass: 'from-emerald-950/80 via-teal-950/60 to-black border-emerald-400/70',
    enemyName: '疾風の雷帝・ゼファー',
    enemyRarity: 'GOD+',
    enemyElement: 'THUNDER',
  },
  {
    id: 'TITAN_RAID',
    name: '強敵襲来の煉獄',
    badge: '敵HP・ATK 1.8倍 / 報酬3倍',
    description: '極限まで強化された異界の覇王が出現するハイリスク・ハイリターン変異！',
    enemyStatMult: 1.8,
    rewardGoldMult: 3.0,
    rewardGold: 35000,
    rewardGems: 320,
    colorClass: 'from-purple-950/80 via-fuchsia-950/60 to-black border-purple-400/70',
    enemyName: '虚無の創世龍・ヴォイドロード',
    enemyRarity: 'ULTIMATE',
    enemyElement: 'DRAGON',
  },
];

export function getTodayKeyJst(now = Date.now()): string {
  const jst = new Date(now + 9 * 3600 * 1000);
  const y = jst.getUTCFullYear();
  const m = String(jst.getUTCMonth() + 1).padStart(2, '0');
  const d = String(jst.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getTodayDailyMutation(now = Date.now()): DailyMutationDef {
  const dayNum = Math.floor((now + 9 * 3600 * 1000) / (24 * 3600 * 1000));
  return DAILY_MUTATIONS[Math.abs(dayNum) % DAILY_MUTATIONS.length];
}

// ==================== #4 BOSS RUSH LADDER ====================
export interface BossRushStageDef {
  stage: number;
  name: string;
  rarity: Rarity;
  element: ElementType;
  hp: number;
  atk: number;
  def: number;
  spd: number;
  rewardGold: number;
  rewardGems: number;
  iconSymbol: string;
}

export const BOSS_RUSH_STAGES: BossRushStageDef[] = [
  { stage: 1, name: '炎獄の古龍・イグニウス', rarity: 'GOD', element: 'FIRE', hp: 8500, atk: 480, def: 180, spd: 120, rewardGold: 8000, rewardGems: 40, iconSymbol: 'local_fire_department' },
  { stage: 2, name: '氷冠の覇王・グレイシア', rarity: 'GOD', element: 'ICE', hp: 12500, atk: 600, def: 240, spd: 135, rewardGold: 12000, rewardGems: 60, iconSymbol: 'ac_unit' },
  { stage: 3, name: '雷神龍・ライジン', rarity: 'GOD+', element: 'THUNDER', hp: 18500, atk: 760, def: 310, spd: 165, rewardGold: 18000, rewardGems: 85, iconSymbol: 'bolt' },
  { stage: 4, name: '深淵水帝・リヴァイア', rarity: 'GOD+', element: 'WATER', hp: 26000, atk: 920, def: 390, spd: 175, rewardGold: 25000, rewardGems: 110, iconSymbol: 'water_drop' },
  { stage: 5, name: '大地創龍・ガイアクロノス', rarity: 'EARTH', element: 'DRAGON', hp: 38000, atk: 1150, def: 500, spd: 190, rewardGold: 40000, rewardGems: 160, iconSymbol: 'public' },
  { stage: 6, name: '銀河天帝・セレスティア', rarity: 'UNIVERSE', element: 'HOLY', hp: 56000, atk: 1480, def: 640, spd: 215, rewardGold: 60000, rewardGems: 220, iconSymbol: 'auto_awesome' },
  { stage: 7, name: '極限覇皇・アルティマ', rarity: 'ULTIMATE', element: 'DARK', hp: 82000, atk: 1900, def: 820, spd: 240, rewardGold: 90000, rewardGems: 300, iconSymbol: 'whatshot' },
  { stage: 8, name: '無限終焉・オメガインフィニティ', rarity: 'INFINITY', element: 'DRAGON', hp: 130000, atk: 2550, def: 1100, spd: 280, rewardGold: 160000, rewardGems: 500, iconSymbol: 'all_inclusive' },
];

export function getBossRushStage(stage: number): BossRushStageDef {
  if (stage <= BOSS_RUSH_STAGES.length) return BOSS_RUSH_STAGES[Math.max(0, stage - 1)];
  const base = BOSS_RUSH_STAGES[BOSS_RUSH_STAGES.length - 1];
  const extra = stage - BOSS_RUSH_STAGES.length;
  const mult = Math.pow(1.32, extra);
  return {
    ...base,
    stage,
    name: `無限終焉・オメガLv.${stage}`,
    hp: Math.round(base.hp * mult),
    atk: Math.round(base.atk * Math.pow(1.25, extra)),
    def: Math.round(base.def * Math.pow(1.2, extra)),
    spd: Math.round(base.spd + extra * 18),
    rewardGold: Math.round(base.rewardGold * mult),
    rewardGems: Math.round(base.rewardGems + extra * 120),
  };
}

// ==================== #50 HR PROMOTION EXAMS ====================
export interface HrExamDef {
  hrReq: number;
  title: string;
  bossName: string;
  rarity: Rarity;
  element: ElementType;
  hp: number;
  atk: number;
  def: number;
  spd: number;
  rewardGold: number;
  rewardGems: number;
  unlockAuraId?: SecretAuraId;
  rewardNote: string;
  iconSymbol: string;
}

export const HR_EXAMS: HrExamDef[] = [
  { hrReq: 10, title: '初級昇格試験', bossName: '試験官・紅焔の騎士竜', rarity: 'SSR', element: 'FIRE', hp: 2400, atk: 220, def: 75, spd: 85, rewardGold: 5000, rewardGems: 120, rewardNote: '竜晶石 120 + 5,000G', iconSymbol: 'shield' },
  { hrReq: 20, title: '中級昇格試験', bossName: '試験官・蒼氷の戦乙女龍', rarity: 'UR', element: 'ICE', hp: 5200, atk: 340, def: 120, spd: 110, rewardGold: 12000, rewardGems: 200, rewardNote: '竜晶石 200 + 12,000G', iconSymbol: 'ac_unit' },
  { hrReq: 30, title: '上級昇格試験', bossName: '氷神の化身・フロストレクス', rarity: 'LR', element: 'ICE', hp: 11000, atk: 510, def: 190, spd: 130, rewardGold: 25000, rewardGems: 320, unlockAuraId: 'ICE_GOD', rewardNote: '秘宝オーラ「蒼氷神のオーラ」解放！', iconSymbol: 'diamond' },
  { hrReq: 50, title: '精鋭昇格試験', bossName: '聖域の守護者・ホーリーセラフ', rarity: 'SEC', element: 'HOLY', hp: 22000, atk: 740, def: 280, spd: 155, rewardGold: 50000, rewardGems: 480, unlockAuraId: 'ICE_GOD', rewardNote: '竜晶石 480 + 50,000G', iconSymbol: 'military_tech' },
  { hrReq: 80, title: '王位昇格試験', bossName: '紫電の雷帝・ヴァルキリー', rarity: 'GOD+', element: 'THUNDER', hp: 42000, atk: 1100, def: 420, spd: 200, rewardGold: 90000, rewardGems: 700, unlockAuraId: 'THUNDER_EMPEROR', rewardNote: '秘宝オーラ「雷帝神のオーラ」解放！', iconSymbol: 'bolt' },
  { hrReq: 100, title: '百傑昇格試験', bossName: '星辰の龍王・ノヴァ', rarity: 'EARTH', element: 'DRAGON', hp: 75000, atk: 1520, def: 620, spd: 230, rewardGold: 150000, rewardGems: 1000, rewardNote: '竜晶石 1,000 + 150,000G', iconSymbol: 'public' },
  { hrReq: 150, title: '神話昇格試験', bossName: '銀河創造主・アストラルゼウス', rarity: 'UNIVERSE', element: 'HOLY', hp: 130000, atk: 2150, def: 900, spd: 270, rewardGold: 280000, rewardGems: 1600, unlockAuraId: 'ASTRAL_GOD', rewardNote: '秘宝オーラ「星界神のオーラ」解放！', iconSymbol: 'auto_awesome' },
  { hrReq: 200, title: '終極昇格試験', bossName: '創世終焉神・エターナルオメガ', rarity: 'INFINITY', element: 'DARK', hp: 220000, atk: 3150, def: 1350, spd: 320, rewardGold: 500000, rewardGems: 3000, rewardNote: '竜晶石 3,000 + 500,000G', iconSymbol: 'all_inclusive' },
];

// ==================== #43 ACHIEVEMENTS (22) ====================
export interface AchievementDef {
  id: string;
  category: 'BATTLE' | 'COLLECTION' | 'DUNGEON' | 'ECONOMY' | 'SOCIAL';
  title: string;
  description: string;
  target: number;
  rewardGold: number;
  rewardGems: number;
  progressFn: (h: HunterState) => number;
}

export const ACHIEVEMENTS_LIST: AchievementDef[] = [
  { id: 'kill_10', category: 'BATTLE', title: '駆け出し討伐者', description: 'モンスターを累計10体討伐', target: 10, rewardGold: 2000, rewardGems: 50, progressFn: h => h.totalKills || 0 },
  { id: 'kill_100', category: 'BATTLE', title: '百獣の狩人', description: 'モンスターを累計100体討伐', target: 100, rewardGold: 10000, rewardGems: 150, progressFn: h => h.totalKills || 0 },
  { id: 'kill_500', category: 'BATTLE', title: '竜殺しの英雄', description: 'モンスターを累計500体討伐', target: 500, rewardGold: 45000, rewardGems: 400, progressFn: h => h.totalKills || 0 },
  { id: 'kill_2000', category: 'BATTLE', title: '伝説の殲滅王', description: 'モンスターを累計2,000体討伐', target: 2000, rewardGold: 150000, rewardGems: 1000, progressFn: h => h.totalKills || 0 },
  { id: 'dex_15', category: 'COLLECTION', title: '図鑑記録者', description: '15種類以上のモンスターを撃破', target: 15, rewardGold: 5000, rewardGems: 100, progressFn: h => (h.defeatedMonsterIds || []).length },
  { id: 'dex_50', category: 'COLLECTION', title: '生態研究家', description: '50種類以上のモンスターを撃破', target: 50, rewardGold: 25000, rewardGems: 300, progressFn: h => (h.defeatedMonsterIds || []).length },
  { id: 'dex_120', category: 'COLLECTION', title: '森羅万象の賢者', description: '120種類以上のモンスターを撃破', target: 120, rewardGold: 80000, rewardGems: 800, progressFn: h => (h.defeatedMonsterIds || []).length },
  { id: 'wpn_10', category: 'COLLECTION', title: '武具収集家', description: '武器を10本以上所持', target: 10, rewardGold: 5000, rewardGems: 80, progressFn: h => h.ownedWeapons.length },
  { id: 'wpn_30', category: 'COLLECTION', title: '神具の保管庫', description: '武器を30本以上所持', target: 30, rewardGold: 30000, rewardGems: 300, progressFn: h => h.ownedWeapons.length },
  { id: 'acc_5', category: 'COLLECTION', title: '装飾品愛好家', description: 'アクセサリーを5個以上所持', target: 5, rewardGold: 8000, rewardGems: 120, progressFn: h => (h.ownedAccessories || []).length },
  { id: 'mon_5', category: 'COLLECTION', title: '魔物の調教師', description: 'オトモを5体以上仲間にする', target: 5, rewardGold: 6000, rewardGems: 100, progressFn: h => h.recruitedMonsters.length },
  { id: 'breed_1', category: 'COLLECTION', title: '命を紡ぐ者', description: 'モンスター配合を1回行う', target: 1, rewardGold: 10000, rewardGems: 180, progressFn: h => h.monsterBreedingCount || 0 },
  { id: 'alchemy_3', category: 'ECONOMY', title: '練成職人', description: '素材変換・上位合成を3回行う', target: 3, rewardGold: 8000, rewardGems: 120, progressFn: h => h.alchemyCount || 0 },
  { id: 'dungeon_10', category: 'DUNGEON', title: '迷宮の踏破者', description: '表ダンジョン10F到達', target: 10, rewardGold: 8000, rewardGems: 120, progressFn: h => h.dungeonFloorReached || 0 },
  { id: 'dungeon_50', category: 'DUNGEON', title: '深淵の開拓者', description: '表ダンジョン50F到達', target: 50, rewardGold: 35000, rewardGems: 400, progressFn: h => h.dungeonFloorReached || 0 },
  { id: 'dungeon_ura_10', category: 'DUNGEON', title: '裏世界の挑戦者', description: '裏ダンジョン10F到達', target: 10, rewardGold: 25000, rewardGems: 300, progressFn: h => h.uraDungeonFloorReached || 0 },
  { id: 'dungeon_danger_1', category: 'DUNGEON', title: '禁忌への踏み入り', description: '危険ダンジョン1F突破', target: 2, rewardGold: 40000, rewardGems: 450, progressFn: h => h.dangerDungeonFloorReached || 0 },
  { id: 'boss_rush_3', category: 'DUNGEON', title: '連戦の猛者', description: 'ボスラッシュ3連勝', target: 3, rewardGold: 30000, rewardGems: 350, progressFn: h => h.bossRushBest || 0 },
  { id: 'boss_rush_6', category: 'DUNGEON', title: '不屈の連勝王', description: 'ボスラッシュ6連勝', target: 6, rewardGold: 100000, rewardGems: 900, progressFn: h => h.bossRushBest || 0 },
  { id: 'casino_3', category: 'ECONOMY', title: '幸運の賭博師', description: 'カジノで累計3回勝利', target: 3, rewardGold: 10000, rewardGems: 150, progressFn: h => h.casinoWins || 0 },
  { id: 'hr_50', category: 'BATTLE', title: '熟練ハンター', description: 'ハンターランク50に到達', target: 50, rewardGold: 30000, rewardGems: 400, progressFn: h => h.hr || 1 },
  { id: 'exam_2', category: 'SOCIAL', title: '昇格の証', description: 'HR昇格試験を2つ以上クリア', target: 2, rewardGold: 25000, rewardGems: 350, progressFn: h => (h.hrExamsCleared || []).length },
];

// ==================== #44 CUMULATIVE LOGIN MILESTONES ====================
export interface CumulativeLoginMilestone {
  days: number;
  title: string;
  rewardGold: number;
  rewardGems: number;
  bonusAuraId?: SecretAuraId;
  note?: string;
}

export const CUMULATIVE_LOGIN_MILESTONES: CumulativeLoginMilestone[] = [
  { days: 3, title: '旅立ちの報酬', rewardGold: 8000, rewardGems: 200 },
  { days: 7, title: '一週間の絆', rewardGold: 20000, rewardGems: 500 },
  { days: 14, title: 'ベテランの証', rewardGold: 45000, rewardGems: 900 },
  { days: 30, title: '星界の祝福', rewardGold: 100000, rewardGems: 1800, bonusAuraId: 'ASTRAL_GOD', note: '「星界神のオーラ」解放！' },
  { days: 50, title: '不滅の狩人', rewardGold: 220000, rewardGems: 3000 },
  { days: 100, title: '伝説の百日記念', rewardGold: 500000, rewardGems: 6000 },
];

// ==================== #30 MATERIAL ALCHEMY / CONVERSION ====================
export interface AlchemyRecipe {
  id: string;
  name: string;
  description: string;
  requiredMatCount: number; // number of any MATERIAL items consumed
  requiredGold: number;
  rewardKind: 'GOLD' | 'GEMS' | 'ITEM';
  rewardAmount: number;
  rewardItem?: InventoryItem;
  badgeClass: string;
}

export const ALCHEMY_RECIPES: AlchemyRecipe[] = [
  {
    id: 'alc_gold',
    name: '余剰素材 → 黄金換金パック',
    description: '任意の剥ぎ取り素材5個を精錬して 6,000 G に変換。',
    requiredMatCount: 5,
    requiredGold: 0,
    rewardKind: 'GOLD',
    rewardAmount: 6000,
    badgeClass: 'border-amber-500/50 bg-amber-950/25',
  },
  {
    id: 'alc_sharp_sphere',
    name: '尖鎧玉 ×2 練成',
    description: '素材3個 + 200G を圧縮し、尖鎧玉を2個生成。',
    requiredMatCount: 3,
    requiredGold: 200,
    rewardKind: 'ITEM',
    rewardAmount: 2,
    rewardItem: { id: 'mat_sphere_sharp', name: '尖鎧玉', count: 2, type: 'UPGRADE_MAT', effectPower: 400, description: '武具のEXPを+400増加させる。', sellPrice: 100 },
    badgeClass: 'border-cyan-500/50 bg-cyan-950/25',
  },
  {
    id: 'alc_hard_sphere',
    name: '堅鎧玉 ×2 練成',
    description: '素材6個 + 600G を高圧合成し、堅鎧玉を2個生成。',
    requiredMatCount: 6,
    requiredGold: 600,
    rewardKind: 'ITEM',
    rewardAmount: 2,
    rewardItem: { id: 'mat_sphere_hard', name: '堅鎧玉', count: 2, type: 'UPGRADE_MAT', effectPower: 1200, description: '武具のEXPを+1200増加させる。', sellPrice: 250 },
    badgeClass: 'border-sky-500/50 bg-sky-950/25',
  },
  {
    id: 'alc_heavy_sphere',
    name: '重鎧玉 ×1 練成',
    description: '素材10個 + 1,500G から希少な重鎧玉を抽出。',
    requiredMatCount: 10,
    requiredGold: 1500,
    rewardKind: 'ITEM',
    rewardAmount: 1,
    rewardItem: { id: 'mat_sphere_heavy', name: '重鎧玉', count: 1, type: 'UPGRADE_MAT', effectPower: 3500, description: '高密度結晶。武具のEXPを+3500大幅増加。', sellPrice: 750 },
    badgeClass: 'border-indigo-500/50 bg-indigo-950/25',
  },
  {
    id: 'alc_limit_crystal',
    name: '限界突破の輝石 ×1 上位合成',
    description: '素材15個 + 3,000G を結晶化し、凸素材「限界突破の輝石」を練成！',
    requiredMatCount: 15,
    requiredGold: 3000,
    rewardKind: 'ITEM',
    rewardAmount: 1,
    rewardItem: { id: 'mat_limit_crystal', name: '限界突破の輝石', count: 1, type: 'LIMIT_MAT', effectPower: 1, description: '武器・防具・技の凸段階を+1アップする。', sellPrice: 1200 },
    badgeClass: 'border-purple-500/50 bg-purple-950/25',
  },
  {
    id: 'alc_gems',
    name: '素材精製 → 竜晶石 ×100',
    description: '素材20個 + 5,000G を竜脈炉で精製し、竜晶石100個を獲得！',
    requiredMatCount: 20,
    requiredGold: 5000,
    rewardKind: 'GEMS',
    rewardAmount: 100,
    badgeClass: 'border-emerald-500/50 bg-emerald-950/25',
  },
];

// ==================== #49 WANDERING MERCHANT (3H SEEDED) ====================
export interface WanderingOffer {
  id: string;
  name: string;
  description: string;
  currency: 'GOLD' | 'GEMS';
  cost: number;
  originalCost: number;
  item: InventoryItem;
  tag: string;
}

const MERCHANT_POOL: WanderingOffer[] = [
  { id: 'wm_heavy_3', name: '重鎧玉 ×3 お買い得パック', description: '武具EXP+3500の重鎧玉が3個セットで特価！', currency: 'GOLD', cost: 2800, originalCost: 4500, tag: '38% OFF', item: { id: 'mat_sphere_heavy', name: '重鎧玉', count: 3, type: 'UPGRADE_MAT', effectPower: 3500, description: '高密度結晶。武具のEXPを+3500大幅増加。', sellPrice: 750 } },
  { id: 'wm_limit_2', name: '限界突破の輝石 ×2', description: '武具や技の凸を2段階進められる特売品。', currency: 'GOLD', cost: 3400, originalCost: 5000, tag: '32% OFF', item: { id: 'mat_limit_crystal', name: '限界突破の輝石', count: 2, type: 'LIMIT_MAT', effectPower: 1, description: '武器・防具・技の凸段階を+1アップする。', sellPrice: 1200 } },
  { id: 'wm_god_stone', name: '神龍の覚醒石 ×1（限定）', description: 'GOD〜INF武具の凸を強化する至宝が割引登場！', currency: 'GEMS', cost: 260, originalCost: 400, tag: '目玉商品', item: { id: 'mat_god_stone', name: '神龍の覚醒石', count: 1, type: 'LIMIT_MAT', effectPower: 1, description: '神話級の凸を強化する奇跡の宝玉。', sellPrice: 2000 } },
  { id: 'wm_leaf_3', name: 'せかいじゅの葉 ×3', description: 'どんなピンチからも全回復する奇跡の葉。', currency: 'GOLD', cost: 2100, originalCost: 3600, tag: '42% OFF', item: { id: 'item_leaf', name: 'せかいじゅの葉', count: 3, type: 'HEAL', effectPower: 9999, description: '全回復する奇跡の葉。', sellPrice: 600 } },
  { id: 'wm_scout_5', name: 'マスタースカウト球 ×5', description: '高レア魔物の捕獲に役立つ厳選セット。', currency: 'GOLD', cost: 450, originalCost: 600, tag: 'お得', item: { id: 'item_scout_orb', name: 'スカウトオーブ', count: 5, type: 'BALL', effectPower: 30, description: 'モンスター捕獲成功率を大幅加算。', sellPrice: 60 } },
  { id: 'wm_hard_5', name: '堅鎧玉 ×5 詰め合わせ', description: '大量の強化経験値を一括確保！', currency: 'GOLD', cost: 1650, originalCost: 2500, tag: '34% OFF', item: { id: 'mat_sphere_hard', name: '堅鎧玉', count: 5, type: 'UPGRADE_MAT', effectPower: 1200, description: '武具のEXPを+1200増加させる。', sellPrice: 250 } },
  { id: 'wm_elixir_5', name: '特効薬 ×5', description: '長期戦・ボスラッシュ前に備えたい回復薬セット。', currency: 'GOLD', cost: 750, originalCost: 1250, tag: '40% OFF', item: { id: 'item_elixir', name: '特効薬', count: 5, type: 'HEAL', effectPower: 400, description: 'HPを400回復する。', sellPrice: 120 } },
];

export const MERCHANT_WINDOW_MS = 3 * 60 * 60 * 1000;

export function getCurrentWanderingMerchant(now = Date.now()): {
  windowId: number;
  remainingMs: number;
  offers: WanderingOffer[];
} {
  const windowId = Math.floor(now / MERCHANT_WINDOW_MS);
  const nextBoundary = (windowId + 1) * MERCHANT_WINDOW_MS;
  const remainingMs = Math.max(0, nextBoundary - now);
  // Deterministic 4 offers per 3-hour window
  const pool = [...MERCHANT_POOL];
  let seed = windowId * 2654435761;
  const rand = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }
  return {
    windowId,
    remainingMs,
    offers: pool.slice(0, 4).map(o => ({ ...o, id: `${o.id}_w${windowId}` })),
  };
}
