export type ElementType = 'FIRE' | 'WATER' | 'THUNDER' | 'ICE' | 'DRAGON' | 'HOLY' | 'DARK' | 'NONE';

// 19 tiers of rarity: N < UC < R < SR < SSR < UR < LR < SEC < GOD < GOD+ < EARTH < UNIVERSE < ULTIMATE < ETR < GXR < EX < INFINITY (INF) < INF+ < SUSHI (special)
export type Rarity =
  | 'N'
  | 'UC'
  | 'R'
  | 'SR'
  | 'SSR'
  | 'UR'
  | 'LR'
  | 'SEC'
  | 'GOD'
  | 'GOD+'
  | 'EARTH'
  | 'UNIVERSE'
  | 'ULTIMATE'
  | 'ETR'
  | 'GXR'
  | 'EX'
  | 'INFINITY'
  | 'INF+'
  | 'SUSHI';

// Status conditions: 毒 (1/8 HP), 麻痺 (30% immobilized), やけど (1/12 HP & ATK halved), 猛毒 (1/4 HP), 混乱 (50% self-attack, 3 turns), 大やけど (1/8 HP, ATK -50%, DEF -50%)
export type StatusConditionType = 'POISON' | 'PARALYSIS' | 'BURN' | 'GREAT_BURN' | 'TOXIC' | 'CONFUSION';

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
  debuffAtkPct?: number; // e.g. 0.3 = -30% enemy ATK
  debuffTurns?: number;  // duration of ATK debuff
  buffAtkMult?: number;  // e.g. 2.0 = self ATK x2
  buffAtkTurns?: number; // duration of self ATK buff
  buffEvasionPct?: number; // e.g. 0.35 = +35% evasion chance
  buffEvasionTurns?: number; // duration of evasion buff
  buffDoubleActionPct?: number; // e.g. 0.45 = +45% double-attack chance
  buffDoubleActionTurns?: number; // duration of double-attack buff
  sealEnemySkills?: boolean; // prevents enemy special/status skills
  sealTurns?: number;    // duration of skill seal
  level?: number;        // スキルレベル (1〜100)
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
  isDungeonExclusive?: boolean;
  isNewYearExclusive?: boolean;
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

export interface AccessoryEffect {
  statusImmune?: boolean; // デバフ・状態異常無効化
  atkPct?: number;        // 攻撃力 +%
  defPct?: number;        // 防御力 +%
  spdPct?: number;        // 素早さ +%
  hpPct?: number;         // 最大HP +%
  mpPct?: number;         // 最大MP +%
  critRate?: number;      // 会心率 +%
  critDamage?: number;    // 会心倍率 +%
  damageCut?: number;     // 被ダメ軽減 +%
  evasion?: number;       // 回避率 +%
  regenHpPct?: number;    // 毎ターンHP回復 %
  regenMp?: number;       // 毎ターンMP回復
  dropLuck?: number;      // ドロップ運 +%
  statusInflict?: number; // 異常付与率 +%
  bossDmgPct?: number;    // ボス特攻 +%
}

export interface Accessory {
  id: string;
  name: string;
  rarity: Rarity;
  element: ElementType;
  iconSymbol: string;
  effects: AccessoryEffect;
  requiredMaterials: Array<{ name: string; count: number }>;
  cost: number;
  description: string;
  isCraftable: boolean;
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
  activeStatuses?: ActiveStatus[];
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
  gachaLuck?: number;    // ガチャ運 (%)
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

export type UniqueSkillSpecialEffect =
  | 'REGEN_HP_15'
  | 'STACK_ATK_15'
  | 'STACK_DEF_15'
  | 'INFLICT_POISON_ON_HIT'
  | 'BOSS_DMG_100'
  | 'STATUS_IMMUNE'
  | 'GACHA_RATE_5X'
  | 'CRIT_BOOST';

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
  specialEffect?: UniqueSkillSpecialEffect;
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
  equippedAccessory?: Accessory | null;
  equippedSkills: Skill[]; // up to 4 skills
  ownedWeapons: Weapon[];
  ownedArmors: Armor[];
  ownedAccessories?: Accessory[];
  ownedSkills: Skill[];
  ownedUniqueSkills?: UniqueSkill[];
  equippedUniqueSkill?: UniqueSkill | null;
  hasDragonOniAura?: boolean;
  dragonOniAuraEnabled?: boolean;
  activePartyIds: string[]; // Monster IDs (up to 3)
  recruitedMonsters: Monster[];
  inventory: InventoryItem[];
  tactic: TacticMode;
  clearedQuestIds: string[];
  status?: ActiveStatus | null;
  activeStatuses?: ActiveStatus[];
  lastLoginDate?: string;
  loginStreak?: number;
  currentJobId?: JobId;
  jobHrs?: Record<string, number>;
  claimedRankKey?: string | null;
  claimedRank1WeekKey?: string | null;
  releaseBonusClaimed?: boolean;
  apologyRewardClaimed?: boolean;
  newYearApology50kClaimed?: boolean;
  dungeonFloorReached?: number;
  uraDungeonFloorReached?: number;
  dangerDungeonFloorReached?: number;
  infiniteDungeonFloorReached?: number;
  dungeonNormalCleared?: boolean;
  dungeonUraCleared?: boolean;
  dungeonDangerCleared?: boolean;
  totalKills?: number;
  totalBattles?: number;
  defeatedMonsterIds?: string[];
  equippedTitleId?: string | null;
  achievedRank1Power?: boolean;
  achievedRank1Dungeon?: boolean;
  achievedRank1Pvp?: boolean;
  achievedAllRank1?: boolean;
  foodHiddenBonus?: Partial<Omit<HiddenStats, 'ivGrade' | 'ivTotal'>>;
  cookedCountMap?: Record<string, number>;
  casinoWins?: number;
  trainingMonsters?: Array<{ monsterId: string; depositedAt: number }>;
  // Expanded systems (#3, #4, #12, #25, #28, #30, #38, #43, #44, #50)
  unlockedAuraIds?: string[];
  activeAuraId?: string | null;
  loadoutPresets?: LoadoutPreset[];
  bossRushBest?: number;
  dailyMutationClearedDate?: string | null;
  totalLoginDays?: number;
  claimedTotalLoginDays?: number[];
  claimedAchievementIds?: string[];
  hrExamsCleared?: number[];
  rentedFriendName?: string | null;
  rentedFriendPower?: number;
  rentedFriendElement?: ElementType | null;
  monsterBreedingCount?: number;
  alchemyCount?: number;
  // Expanded features (#11, #18, #20, #22, #25, #48)
  ownedJewels?: Record<string, number>;
  equippedJewelsByItem?: Record<string, string[]>;
  jewelLevels?: Record<string, number>;
  weaponMastery?: Record<string, number>;
  claimedMasteryMilestones?: string[];
  armorMastery?: Record<string, number>;
  claimedArmorMasteryMilestones?: string[];
  ownedMonsterHearts?: MonsterHeart[];
  equippedMonsterHeartIds?: string[];
  companionAutoMode?: 'AUTO_STRONGEST' | 'MANUAL';
  expeditions?: ActiveExpedition[];
  fishingCount?: number;
  fishingBestCm?: number;
  dismantleCount?: number;
  weeklyPass?: WeeklyPassState;
}

export interface MonsterHeart {
  id: string;
  monsterId: string;
  monsterName: string;
  rarity: Rarity;
  element: ElementType;
  iconSymbol: string;
  description: string;
  bonuses: {
    atk?: number;
    atkPct?: number;
    def?: number;
    defPct?: number;
    spd?: number;
    hp?: number;
    hpPct?: number;
    mp?: number;
    critRate?: number;
    evasion?: number;
    dropLuck?: number;
  };
  obtainedAt: number;
}

export interface ActiveExpedition {
  id: string;
  biomeId: string;
  monsterIds: string[];
  startedAt: number;
  endsAt: number;
}

export interface WeeklyPassState {
  weekKey: string;
  exp: number;
  progress: Record<string, number>;
  claimedMissionIds: string[];
  claimedTierNumbers: number[];
}

export interface MailMessage {
  id: string;
  type: 'DM' | 'TRANSFER_GOLD' | 'TRANSFER_GEMS' | 'SYSTEM';
  senderName: string;
  recipientName: string;
  subject: string;
  body: string;
  amount?: number;
  claimed?: boolean;
  read?: boolean;
  createdAt: number;
}

export type ChatRoom = 'ALL' | 'FARM' | 'GUIDE' | 'TALK' | 'BLESSING';

export interface ChatMessage {
  id: string;
  senderName: string;
  senderHr: number;
  text: string;
  timestamp: number;
  isSystem?: boolean;
  isBlessing?: boolean;
  source?: 'CHAT' | 'SHEETS';
  room?: ChatRoom;
}

export interface AccountInfo {
  name: string;
  avatarUrl?: string;
  createdAt: number;
  updatedAt: number;
}

export type MarketItemType = 'WEAPON' | 'ARMOR' | 'SKILL' | 'MONSTER' | 'UNIQUE_SKILL' | 'MATERIAL' | 'FOOD';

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
  equippedTitleId?: string | null;
  equippedTitleName?: string | null;
  powerScore: number;
  dailyPoints?: number;
  level: number;
  hr: number;
  jobName: string;
  clearedQuests: number;
  updatedAt: number;
  rewardGold: number;
  rewardGems: number;
}

export interface DungeonRankingEntry {
  rank: number;
  name: string;
  avatarUrl?: string;
  equippedTitleId?: string | null;
  equippedTitleName?: string | null;
  normalFloor: number;
  uraFloor: number;
  dangerFloor?: number;
  infiniteFloor?: number;
  totalFloor: number;
  level: number;
  hr: number;
  jobName: string;
  powerScore: number;
  updatedAt: number;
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

export interface PlayerPublicProfile {
  name: string;
  nameKey: string;
  avatarUrl?: string;
  level: number;
  hr: number;
  jobName: string;
  powerScore: number;
  totalKills: number;
  equippedTitleId?: string | null;
  equippedTitleName?: string | null;
  equippedWeapon: Weapon | null;
  subWeapon?: Weapon | null;
  equippedArmor: Armor | null;
  equippedAccessory?: Accessory | null;
  equippedSkills: Skill[];
  equippedUniqueSkill?: UniqueSkill | null;
  partyMonsters: Array<{
    id: string;
    name: string;
    species: string;
    element: ElementType;
    rarity: Rarity;
    level: number;
    atk: number;
    def: number;
    spd: number;
    iconSymbol: string;
    equippedWeapon?: { name: string; rarity: Rarity; atk: number } | null;
    equippedArmor?: { name: string; rarity: Rarity; def: number } | null;
  }>;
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
  equippedTitleId?: string | null;
  equippedTitleName?: string | null;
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

export interface RankingSeasonInfo {
  seasonId: string;
  startedAt: number;
  endsAt: number;
  remainingMs: number;
  settledWinner: {
    seasonId: string;
    name: string;
    nameKey: string;
    powerScore: number;
    rewardGold: number;
    rewardGems: number;
    claimed: boolean;
    settledAt: number;
  } | null;
}

export interface PvpSeasonWinnerEntry {
  rank: number;
  name: string;
  nameKey: string;
  pvpPoints: number;
  rewardGems: number;
  claimed: boolean;
}

export interface PvpSeasonInfo {
  seasonId: string;
  startedAt: number;
  endsAt: number;
  remainingMs: number;
  settledWinners: PvpSeasonWinnerEntry[];
  settledAt: number | null;
}

export interface GuildMember {
  name: string;
  nameKey: string;
  avatarUrl?: string;
  level: number;
  hr: number;
  jobName: string;
  powerScore: number;
  totalKills?: number;
  role: 'LEADER' | 'MEMBER';
  joinedAt: number;
}

export interface GuildChatMessage {
  id: string;
  guildId: string;
  senderName: string;
  senderHr: number;
  text: string;
  timestamp: number;
  isSystem?: boolean;
}

export interface GuildBattleLog {
  id: string;
  challengerGuildId: string;
  challengerGuildName: string;
  defenderGuildId: string;
  defenderGuildName: string;
  winnerGuildId: string;
  winnerGuildName: string;
  challengerPower: number;
  defenderPower: number;
  pointsTransferred: number;
  rounds: Array<{ round: number; text: string }>;
  timestamp: number;
}

export interface GuildSummary {
  id: string;
  name: string;
  tag: string;
  emblemColor: string;
  description: string;
  leaderName: string;
  leaderKey: string;
  memberCount: number;
  maxMembers: number;
  totalPower: number;
  totalKills?: number;
  wins: number;
  losses: number;
  points: number;
  createdAt: number;
}

export interface GuildDetail extends GuildSummary {
  members: GuildMember[];
  messages: GuildChatMessage[];
  battleLogs: GuildBattleLog[];
}

export interface GuildOverview {
  myGuild: GuildDetail | null;
  guilds: GuildSummary[];
  battleLogs: GuildBattleLog[];
}

// ==================== REAL-TIME WEBSOCKET PVP ====================

export interface RtPvpSkillSnapshot {
  id: string;
  name: string;
  rarity: Rarity;
  mpCost: number;
  power: number;
  type: 'ATTACK' | 'HEAL' | 'BUFF' | 'DEBUFF' | 'STATUS';
  element: ElementType;
  inflictsStatus?: StatusConditionType;
  statusChance?: number;
  debuffAtkPct?: number;
  debuffTurns?: number;
  sealEnemySkills?: boolean;
  sealTurns?: number;
}

export interface RtPvpFighterState {
  name: string;
  nameKey: string;
  avatarUrl: string;
  level: number;
  hr: number;
  jobName: string;
  weaponName: string;
  pvpPoints: number;
  hp: number;
  maxHp: number;
  mp: number;
  maxMp: number;
  atk: number;
  def: number;
  spd: number;
  guarding: boolean;
  atkDebuffPct: number;
  atkDebuffTurns: number;
  sealTurns: number;
  status: ActiveStatus | null;
  skills: RtPvpSkillSnapshot[];
}

export interface RtPvpEventLog {
  id: number;
  turn: number;
  actorSide: 'A' | 'B';
  actorName: string;
  targetSide: 'A' | 'B';
  targetName: string;
  actionType: 'ATTACK' | 'SKILL' | 'GUARD' | 'TIMEOUT' | 'SURRENDER' | 'STATUS_TICK' | 'SKIP';
  actionName: string;
  amount?: number;
  isHeal?: boolean;
  isCrit?: boolean;
  isDouble?: boolean;
  tag?: string;
  text: string;
  timestamp: number;
}

export interface RtPvpRoomState {
  roomId: string;
  roomCode?: string;
  status: 'WAITING' | 'ACTIVE' | 'FINISHED';
  turn: number;
  activeSide: 'A' | 'B';
  turnDeadline: number;
  fighterA: RtPvpFighterState;
  fighterB: RtPvpFighterState;
  logs: RtPvpEventLog[];
  lastEvent: RtPvpEventLog | null;
  winnerSide?: 'A' | 'B';
  pointsTransferred?: number;
  finishReason?: string;
}

export interface RtPvpLobbyPlayer {
  name: string;
  nameKey: string;
  avatarUrl: string;
  level: number;
  jobName: string;
  pvpPoints: number;
  powerScore: number;
  state: 'IDLE' | 'QUEUE' | 'WAITING_ROOM' | 'IN_BATTLE';
}

export interface RtPvpInvite {
  inviteId: string;
  fromName: string;
  fromKey: string;
  fromAvatarUrl: string;
  fromLevel: number;
  fromPvpPoints: number;
  fromPowerScore: number;
  expiresAt: number;
}

// ==================== WORLD BOSS RAID ====================

export interface WorldRaidContributor {
  name: string;
  nameKey: string;
  avatarUrl?: string;
  damage: number;
  hits: number;
  updatedAt: number;
}

export interface WorldRaidStatePayload {
  cycleId: number;
  phase: 'ACTIVE' | 'COOLDOWN';
  phaseStartedAt: number;
  phaseEndsAt: number;
  remainingMs: number;
  serverNow: number;
  boss: {
    name: string;
    title: string;
    maxHp: number;
    hp: number;
    atk: number;
    def: number;
    element: ElementType;
    rarity: Rarity;
  };
  defeated: boolean;
  defeatedAt: number | null;
  totalDamage: number;
  contributors: WorldRaidContributor[];
  myDamage: number;
  myHits: number;
  myClaimed: boolean;
  lastRoundWinner: {
    cycleId: number;
    bossName: string;
    defeated: boolean;
    topContributor: string | null;
    topDamage: number;
    totalDamage: number;
  } | null;
}

// ==================== EXPANDED SYSTEMS ====================

export interface LoadoutPreset {
  slot: number;
  name: string;
  weaponId: string;
  subWeaponId?: string | null;
  armorId: string;
  accessoryId?: string | null;
  skillIds: string[];
  uniqueSkillId?: string | null;
  activeAuraId?: string | null;
  activePartyIds: string[];
  savedAt: number;
}

export interface GuildFacilities {
  expLevel: number;
  dropLevel: number;
  atkLevel: number;
  defLevel: number;
  bankGold: number;
}

export interface GuildRaidRankEntry {
  guildId: string;
  guildName: string;
  tag: string;
  emblemColor: string;
  totalDamage: number;
  memberHits: number;
}

export interface AuctionListing {
  id: string;
  sellerName: string;
  itemType: MarketItemType;
  itemName: string;
  itemRarity: Rarity;
  itemData: Weapon | Armor | Skill | Monster | UniqueSkill | InventoryItem;
  currency: 'GOLD' | 'GEMS';
  startingPrice: number;
  currentBid: number;
  highestBidder: string | null;
  bidCount: number;
  endsAt: number;
  settled?: boolean;
  createdAt: number;
}

export interface TournamentParticipant {
  name: string;
  nameKey: string;
  powerScore: number;
  eliminated: boolean;
}

export interface TournamentRoom {
  id: string;
  title: string;
  hostName: string;
  maxPlayers: number;
  status: 'OPEN' | 'ACTIVE' | 'FINISHED';
  participants: TournamentParticipant[];
  matches: Array<{ round: number; a: string; b: string; winner: string }>;
  championName: string | null;
  createdAt: number;
}

export interface WorldNewsItem {
  id: string;
  category: 'RAID' | 'GACHA' | 'DUNGEON' | 'ARENA' | 'AUCTION' | 'TOURNAMENT' | 'BOSS_RUSH' | 'SYSTEM';
  text: string;
  timestamp: number;
}

