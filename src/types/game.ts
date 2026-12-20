export type ElementType = 'FIRE' | 'WATER' | 'THUNDER' | 'ICE' | 'DRAGON' | 'HOLY' | 'DARK' | 'NONE';

// 11 tiers of rarity: N < UC < R < SR < SSR < UR < LR < SEC < GOD < GOD+ < INFINITY (INF)
export type Rarity = 'N' | 'UC' | 'R' | 'SR' | 'SSR' | 'UR' | 'LR' | 'SEC' | 'GOD' | 'GOD+' | 'INFINITY';

// Status conditions: 毒 (1/8 HP), 麻痺 (30% immobilized), やけど (1/12 HP & ATK halved), 猛毒 (1/4 HP), 混乱 (50% self-attack, 3 turns)
export type StatusConditionType = 'POISON' | 'PARALYSIS' | 'BURN' | 'TOXIC' | 'CONFUSION';

export interface ActiveStatus {
  type: StatusConditionType;
  turnsRemaining?: number; // 3 for CONFUSION
}

export interface MonsterPart {
  id: string;
  name: string;
  hp: number;
  maxHp: number;
  broken: boolean;
  dropReward: { name: string; count: number };
}

export interface Skill {
  id: string;
  name: string;
  rarity: Rarity;
  mpCost: number;
  element: ElementType;
  description: string;
  power: number;
  type: 'ATTACK' | 'HEAL' | 'BUFF' | 'DEBUFF' | 'STATUS';
  target: 'ENEMY' | 'ALLY' | 'ALL_ALLIES' | 'ALL_ENEMIES';
  limitBreak: number; // 0 to 5 凸
  isGachaExclusive?: boolean;
  isSynthesized?: boolean;
  inflictsStatus?: StatusConditionType;
  statusChance?: number; // 0.0 - 1.0 (default 1.0 if not specified)
}

export type WeaponType =
  | 'GREATSWORD'
  | 'LONGSWORD'
  | 'SWORD_SHIELD'
  | 'DUAL_BLADES'
  | 'HAMMER'
  | 'HUNTING_HORN'
  | 'LANCE'
  | 'BOW'
  | 'STICK'
  | 'KATANA'
  | 'KUNAI'
  | 'AXE'
  | 'MAGIC_SWORD'
  | 'DUAL_MAGIC';

export interface Weapon {
  id: string;
  name: string;
  type: WeaponType;
  typeName: string;
  rarity: Rarity;
  level: number; // 武器レベル
  maxLevel: number;
  limitBreak: number; // 0 to 5 凸
  atk: number;
  spd: number;
  element: ElementType;
  elementPower: number;
  requiredMaterials: Array<{ name: string; count: number }>;
  cost: number;
  description: string;
  iconSymbol: string;
  isCraftable: boolean;
  isGachaExclusive?: boolean;
  isSynthesized?: boolean;
}

export interface Armor {
  id: string;
  name: string;
  rarity: Rarity;
  level: number; // 防具レベル
  maxLevel: number;
  limitBreak: number; // 0 to 5 凸
  def: number;
  spd: number;
  resistances: Partial<Record<ElementType, number>>;
  setSkill: string;
  requiredMaterials: Array<{ name: string; count: number }>;
  cost: number;
  description: string;
  isCraftable: boolean;
  isGachaExclusive?: boolean;
  isSynthesized?: boolean;
}

export interface Monster {
  id: string;
  name: string;
  title: string;
  species: string; // e.g. "スライム系", "飛竜種", "古龍種", "牙獣種"
  element: ElementType;
  rarity: Rarity;
  level: number;
  exp: number;
  maxExp: number;
  hp: number;
  maxHp: number;
  mp: number;
  maxMp: number;
  atk: number; // こうげき力
  def: number; // しゅび力
  spd: number; // すばやさ
  friendship: number; // 0 - 100
  iconSymbol: string;
  skills: Skill[];
  scoutRate: number; // Base rate %
  carveRewards: Array<{ name: string; chance: number; count: number }>;
  parts?: MonsterPart[];
  status?: ActiveStatus | null;
  equippedWeapon?: Weapon | null;
  equippedArmor?: Armor | null;
  isMegaBoss?: boolean;
}

export interface Quest {
  id: string;
  title: string;
  rank: 'NOVICE' | 'LOW' | 'HIGH' | 'MASTER' | 'ELDER_RAID' | 'GOD_RAID';
  rankLabel: string;
  environment: string;
  targetMonsterId: string;
  targetMonsterName: string;
  targetMonsterRarity: Rarity;
  description: string;
  rewardGold: number;
  rewardExp: number;
  rewardGems: number;
  difficultyStars: number;
  recommendedHr: number;
  cleared?: boolean;
}

export interface InventoryItem {
  id: string;
  name: string;
  count: number;
  type: 'HEAL' | 'BUFF' | 'BALL' | 'MATERIAL' | 'UPGRADE_MAT' | 'LIMIT_MAT' | 'TICKET';
  description: string;
  effectPower?: number;
  sellPrice: number;
}

export interface ShopItem {
  id: string;
  name: string;
  cost: number;
  currency: 'GOLD' | 'GEMS';
  item: InventoryItem;
  description: string;
}

export type TacticMode = 'AGGRESSIVE' | 'DEFENSIVE' | 'BALANCED' | 'MANUAL';

// ==================== JOBS & HIDDEN STATS ====================

export type JobTier = 'BASIC' | 'ADVANCED' | 'SPECIAL';

export type JobId =
  // Basic (6)
  | 'WARRIOR'
  | 'MARTIAL_ARTIST'
  | 'MAGE'
  | 'PRIEST'
  | 'THIEF'
  | 'DANCER'
  // Advanced (7)
  | 'BATTLEMASTER'
  | 'SAGE'
  | 'RANGER'
  | 'ARMAMENTALIST'
  | 'PALADIN'
  | 'SUPERSTAR'
  | 'PIRATE'
  // Special (9)
  | 'GODHAND'
  | 'ARCHMAGE'
  | 'HIGH_PRIEST'
  | 'NINJA'
  | 'SPELLBLADE'
  | 'GUARDIAN'
  | 'DRAGON'
  | 'THUNDER_SAGE'
  | 'MAJIN';

export interface HiddenStats {
  critRate: number;      // 会心率 (%)
  critDamage: number;    // 会心倍率 (%)
  evasion: number;       // 回避率 (%)
  spellPower: number;    // 呪文威力 (%)
  healPower: number;     // 回復魔力 (%)
  statusInflict: number; // 異常付与率 (%)
  statusResist: number;  // 異常耐性 (%)
  damageCut: number;     // 被ダメ軽減 (%)
  counterRate: number;   // 反撃率 (%)
  doubleAction: number;  // 2回行動率 (%)
  mpRegen: number;       // 毎ターンMP回復
  dropLuck: number;      // レアドロップ運 (%)
  ivGrade: 'S+' | 'S' | 'A' | 'B' | 'C'; // 個体値補正ランク
  ivTotal: number;       // 個体値合計
}

export interface JobGrowth {
  atk: number;
  def: number;
  spd: number;
  hp: number;
  mp: number;
}

export interface JobDefinition {
  id: JobId;
  name: string;
  tier: JobTier;
  tierLabel: '基本職' | '上級職' | '特級職';
  iconSymbol: string;
  roleLabel: string;
  description: string;
  traitName: string;
  traitDescription: string;
  colorClass: string;
  // Unlock requirement: array of groups (AND across groups, OR within a group)
  requireMode?: 'ANY' | 'ALL';
  requiredJobs?: Array<{ jobId: JobId; hr: number }>;
  // Growth rates per level up
  growth: JobGrowth;
  // Multipliers on base stats while active
  statMult: { atk: number; def: number; spd: number; hp: number; mp: number };
  // Hidden stat bonuses
  hiddenBonus: Partial<Omit<HiddenStats, 'ivGrade' | 'ivTotal'>>;
  dualWield?: boolean;
}

export type UniqueSkillCategory = 'OFFENSE' | 'DEFENSE' | 'SPEED' | 'MAGIC' | 'SUPPORT' | 'FORTUNE' | 'SLAYER' | 'LEGEND';

export interface UniqueSkill {
  id: string;
  name: string;
  rarity: Rarity;
  element: ElementType;
  category: UniqueSkillCategory;
  atkBonus: number;
  defBonus: number;
  spdBonus: number;
  hpBonus: number;
  critBonus: number; // %
  dropBonus: number; // %
  expBonus: number;  // %
  damageMult: number; // multiplier e.g. 1.05
  description: string;
  isUniqueSkill: true;
}

export interface HunterState {
  name: string;
  hr: number; // Hunter Rank
  level: number;
  exp: number;
  maxExp: number;
  hp: number;
  maxHp: number;
  mp: number;
  maxMp: number;
  baseAtk: number;
  baseDef: number;
  baseSpd: number;
  tension: number; // 0, 5, 20, 50, 100
  gold: number;
  gems: number; // 竜晶石 for Gacha / Shop
  equippedWeapon: Weapon;
  subWeapon?: Weapon | null; // 魔人 二刀流サブ武器
  equippedArmor: Armor;
  equippedSkills: Skill[]; // up to 4 skills
  ownedWeapons: Weapon[];
  ownedArmors: Armor[];
  ownedSkills: Skill[];
  ownedUniqueSkills?: UniqueSkill[];
  equippedUniqueSkill?: UniqueSkill | null;
  activePartyIds: string[]; // Monster IDs (up to 3)
  recruitedMonsters: Monster[];
  inventory: InventoryItem[];
  tactic: TacticMode;
  clearedQuestIds: string[];
  status?: ActiveStatus | null;
  lastLoginDate?: string;
  loginStreak?: number;
  currentJobId?: JobId;
  jobHrs?: Record<string, number>;
  claimedRankKey?: string | null;
  claimedRank1WeekKey?: string | null;
  releaseBonusClaimed?: boolean;
  dungeonFloorReached?: number;
}

export type ChatRoom = 'ALL' | 'FARM' | 'GUIDE' | 'TALK';

export interface ChatMessage {
  id: string;
  senderName: string;
  senderHr: number;
  text: string;
  timestamp: number;
  isSystem?: boolean;
  source?: 'CHAT' | 'SHEETS';
  room?: ChatRoom;
}

export interface AccountInfo {
  name: string;
  avatarUrl?: string;
  createdAt: number;
  updatedAt: number;
}

export type MarketItemType = 'WEAPON' | 'ARMOR' | 'SKILL' | 'MONSTER' | 'UNIQUE_SKILL' | 'MATERIAL';

export interface MarketListing {
  id: string;
  sellerName: string;
  itemType: MarketItemType;
  itemData: Weapon | Armor | Skill | Monster | UniqueSkill | InventoryItem;
  quantity?: number;
  currency: 'GOLD' | 'GEMS';
  price: number;
  createdAt: number;
}

export interface LeaderboardEntry {
  rank: number;
  name: string;
  avatarUrl?: string;
  powerScore: number;
  level: number;
  hr: number;
  jobName: string;
  clearedQuests: number;
  updatedAt: number;
  rewardGold: number;
  rewardGems: number;
}

export interface FriendProfile {
  name: string;
  nameKey: string;
  avatarUrl?: string;
  level: number;
  hr: number;
  jobName: string;
  powerScore: number;
  updatedAt: number;
}

export interface FriendRequestInfo {
  id: string;
  fromName: string;
  fromKey: string;
  fromAvatarUrl?: string;
  toName: string;
  toKey: string;
  toAvatarUrl?: string;
  level: number;
  hr: number;
  jobName: string;
  powerScore: number;
  createdAt: number;
}

export interface FriendsState {
  friends: FriendProfile[];
  incoming: FriendRequestInfo[];
  outgoing: FriendRequestInfo[];
}

export interface PvpOpponent {
  name: string;
  nameKey: string;
  avatarUrl?: string;
  level: number;
  hr: number;
  jobName: string;
  powerScore: number;
  pvpPoints: number;
  pvpWins: number;
  pvpLosses: number;
  weaponName: string;
  weaponRarity: Rarity;
  partyCount: number;
}

export interface PvpBattleRound {
  round: number;
  attackerName: string;
  defenderName: string;
  damage: number;
  isCrit: boolean;
  isDouble: boolean;
  attackerHp: number;
  defenderHp: number;
  note?: string;
}

export interface PvpLogEntry {
  id: string;
  challengerName: string;
  defenderName: string;
  winnerName: string;
  loserName: string;
  pointsTransferred: number;
  challengerPointsAfter: number;
  defenderPointsAfter: number;
  rounds: number;
  timestamp: number;
}

export interface PvpOverview {
  me: PvpOpponent | null;
  opponents: PvpOpponent[];
  ranking: PvpOpponent[];
  logs: PvpLogEntry[];
}

