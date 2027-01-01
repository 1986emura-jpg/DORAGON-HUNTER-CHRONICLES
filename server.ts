import express, { Request, Response, NextFunction } from 'express';
import http from 'http';
import path from 'path';
import fs from 'fs';
import crypto from 'crypto';
import { fileURLToPath } from 'url';
import { WebSocketServer, WebSocket } from 'ws';
import dotenv from 'dotenv';
import { rollRandomUniqueSkill } from './src/data/uniqueSkillsData.ts';
import { getApologyRewardForName } from './src/data/apologyRewards.ts';
import { getTitleById } from './src/data/titlesData.ts';
import {
  ARENA_ROUND_MS,
  ArenaBetEntry,
  ArenaPoolState,
  ArenaRoundSummary,
  buildSharedArenaTournament,
  computeLiveArenaOdds,
  generateSharedArenaFighters,
  getCurrentArenaRoundId,
} from './src/data/arenaData.ts';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const DATA_DIR = path.resolve(__dirname, 'data');
const STORE_PATH = path.resolve(DATA_DIR, 'store.json');

type ChatRoom = 'ALL' | 'FARM' | 'GUIDE' | 'TALK' | 'BLESSING';

interface ChatMessage {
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

interface RankingSeasonRecord {
  seasonId: string;
  startedAt: number;
  endsAt: number;
  baselines?: Record<string, number>;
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

interface WorldRaidRecord {
  cycleId: number;
  bossName: string;
  bossTitle: string;
  bossElement: 'DRAGON' | 'DARK' | 'FIRE' | 'THUNDER' | 'HOLY';
  hp: number;
  maxHp: number;
  defeated: boolean;
  defeatedAt: number | null;
  contributors: Record<string, {
    name: string;
    nameKey: string;
    avatarUrl: string;
    damage: number;
    hits: number;
    updatedAt: number;
  }>;
  claimedKeys: string[];
  lastRoundWinner: {
    cycleId: number;
    bossName: string;
    defeated: boolean;
    topContributor: string | null;
    topDamage: number;
    totalDamage: number;
  } | null;
}

interface PvpSeasonWinnerRecord {
  rank: number;
  name: string;
  nameKey: string;
  pvpPoints: number;
  rewardGems: number;
  claimed: boolean;
}

interface PvpSeasonRecord {
  seasonId: string;
  startedAt: number;
  endsAt: number;
  settledWinners: PvpSeasonWinnerRecord[];
  settledAt: number | null;
}

interface GuildMemberRecord {
  nameKey: string;
  role: 'LEADER' | 'MEMBER';
  joinedAt: number;
}

interface GuildChatMessageRecord {
  id: string;
  guildId: string;
  senderName: string;
  senderHr: number;
  text: string;
  timestamp: number;
  isSystem?: boolean;
}

interface GuildBattleLogRecord {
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

interface GuildRecord {
  id: string;
  name: string;
  nameKey: string;
  tag: string;
  emblemColor: string;
  description: string;
  leaderKey: string;
  members: GuildMemberRecord[];
  messages: GuildChatMessageRecord[];
  wins: number;
  losses: number;
  points: number;
  createdAt: number;
}

interface PvpLogEntry {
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

interface AccountRecord {
  name: string;
  nameKey: string;
  passwordHash: string;
  salt: string;
  avatarUrl?: string;
  hunterState: any | null;
  pendingGold: number;
  pendingGems: number;
  pvpPoints?: number;
  pvpWins?: number;
  pvpLosses?: number;
  createdAt: number;
  updatedAt: number;
}

interface FriendRequestRecord {
  id: string;
  fromKey: string;
  toKey: string;
  createdAt: number;
}

function sanitizeAvatarUrl(raw: unknown): { ok: true; url: string } | { ok: false; error: string } {
  if (raw === undefined || raw === null) return { ok: true, url: '' };
  if (typeof raw !== 'string') return { ok: false, error: '画像URLは文字列で入力してください。' };
  const trimmed = raw.trim();
  if (!trimmed) return { ok: true, url: '' };
  if (trimmed.length > 500) return { ok: false, error: '画像URLは500文字以内で入力してください。' };
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
      return { ok: false, error: '画像URLは http:// または https:// で始まるURLを指定してください。' };
    }
    return { ok: true, url: parsed.toString() };
  } catch {
    return { ok: false, error: '正しい形式の画像URLを入力してください。' };
  }
}

interface MarketListing {
  id: string;
  sellerName: string;
  sellerKey: string;
  itemType: 'WEAPON' | 'ARMOR' | 'SKILL' | 'MONSTER' | 'UNIQUE_SKILL' | 'MATERIAL' | 'FOOD';
  itemData: any;
  quantity?: number;
  currency: 'GOLD' | 'GEMS';
  price: number;
  createdAt: number;
}

const JOB_LABELS: Record<string, string> = {
  WARRIOR: '戦士',
  MARTIAL_ARTIST: '武闘家',
  MAGE: '魔法使い',
  PRIEST: '僧侶',
  THIEF: '盗賊',
  DANCER: '踊り子',
  BATTLEMASTER: 'バトルマスター',
  SAGE: '賢者',
  RANGER: 'レンジャー',
  ARMAMENTALIST: '魔法戦士',
  PALADIN: 'パラディン',
  SUPERSTAR: 'スーパースター',
  PIRATE: '海賊',
  GODHAND: 'ゴッドハンド',
  ARCHMAGE: '大魔道士',
  HIGH_PRIEST: '大神官',
  NINJA: 'ニンジャ',
  SPELLBLADE: '魔剣士',
  GUARDIAN: '守り人',
  DRAGON: 'ドラゴン',
  THUNDER_SAGE: '天地雷鳴士',
  MAJIN: '魔人',
};

function getIsoWeekKey(date: Date = new Date()): string {
  const utc = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()));
  const dayNum = utc.getUTCDay() || 7;
  utc.setUTCDate(utc.getUTCDate() + 4 - dayNum);
  const yearStart = new Date(Date.UTC(utc.getUTCFullYear(), 0, 1));
  const weekNo = Math.ceil((((utc.getTime() - yearStart.getTime()) / 86400000) + 1) / 7);
  return `${utc.getUTCFullYear()}-W${String(weekNo).padStart(2, '0')}`;
}

const DAY_MS = 24 * 60 * 60 * 1000;
const WEEK_MS = 7 * 24 * 60 * 60 * 1000;

function getNextJstMidnightMs(now = Date.now()): number {
  const jstOffsetMs = 9 * 60 * 60 * 1000;
  const jst = new Date(now + jstOffsetMs);
  const nextJstMidnightUtc = Date.UTC(
    jst.getUTCFullYear(),
    jst.getUTCMonth(),
    jst.getUTCDate() + 1,
    0, 0, 0, 0
  ) - jstOffsetMs;
  return nextJstMidnightUtc;
}

function getJstDateKey(now = Date.now()): string {
  const jstOffsetMs = 9 * 60 * 60 * 1000;
  return new Date(now + jstOffsetMs).toISOString().slice(0, 10);
}

function getRankRewardServer(rank: number): { gold: number; gems: number } {
  const BASE_GOLD = 50000;
  const BASE_GEMS = 10000;
  if (rank === 1) return { gold: BASE_GOLD, gems: BASE_GEMS };
  if (rank === 2) return { gold: Math.floor(BASE_GOLD / 2), gems: Math.floor(BASE_GEMS / 2) };
  if (rank === 3) return { gold: Math.floor(BASE_GOLD / 3), gems: Math.floor(BASE_GEMS / 3) };
  if (rank <= 10) return { gold: Math.floor(BASE_GOLD / 10), gems: Math.floor(BASE_GEMS / 10) };
  if (rank <= 50) return { gold: Math.floor(BASE_GOLD / 20), gems: Math.floor(BASE_GEMS / 20) };
  return { gold: 0, gems: 0 };
}

function getPvpRankRewardServer(rank: number): number {
  const BASE_GEMS = 30000;
  if (rank === 1) return BASE_GEMS;
  if (rank === 2) return Math.floor(BASE_GEMS / 2); // 15,000
  if (rank === 3) return Math.floor(BASE_GEMS / 3); // 10,000
  if (rank <= 10) return Math.floor(BASE_GEMS / 5); // 6,000
  if (rank <= 50) return Math.floor(BASE_GEMS / 10); // 3,000
  return 0;
}

function computeServerPowerScore(state: any): number {
  if (!state || typeof state !== 'object') return 0;
  const clearedCount = Array.isArray(state.clearedQuestIds) ? state.clearedQuestIds.length : 0;
  const totalKills = Math.max(Number(state.totalKills) || 0, clearedCount);
  const hr = Math.max(1, Number(state.hr) || 1);
  return Math.max(0, Math.floor(totalKills * 10 + hr * 100));
}

function buildFullPowerRanking() {
  const entries = Object.values(store.accounts)
    .filter(a => a.hunterState)
    .map(a => {
      const s = a.hunterState;
      const titleId = s.equippedTitleId || null;
      const powerScore = computeServerPowerScore(s);
      return {
        name: a.name,
        nameKey: a.nameKey,
        avatarUrl: a.avatarUrl || '',
        equippedTitleId: titleId,
        equippedTitleName: getTitleById(titleId)?.name || null,
        powerScore,
        dailyPoints: powerScore,
        level: Math.max(1, Number(s.level) || 1),
        hr: Math.max(1, Number(s.hr) || 1),
        jobName: JOB_LABELS[String(s.currentJobId || 'WARRIOR')] || '戦士',
        clearedQuests: Array.isArray(s.clearedQuestIds) ? s.clearedQuestIds.length : 0,
        updatedAt: a.updatedAt,
      };
    })
    .sort((a, b) => b.powerScore - a.powerScore || b.updatedAt - a.updatedAt);

  return entries.map((e, i) => {
    const rank = i + 1;
    const rw = getRankRewardServer(rank);
    return {
      rank,
      ...e,
      rewardGold: rw.gold,
      rewardGems: rw.gems,
    };
  });
}

function buildTop50Ranking() {
  return buildFullPowerRanking().slice(0, 50);
}

function buildFullDungeonRanking() {
  const entries = Object.values(store.accounts)
    .filter(a => a.hunterState)
    .map(a => {
      const s = a.hunterState;
      const normalFloor = Math.max(1, Number(s.dungeonFloorReached) || 1);
      const uraFloor = Math.max(1, Number(s.uraDungeonFloorReached) || 1);
      const dangerFloor = Math.max(1, Number(s.dangerDungeonFloorReached) || 1);
      const infiniteFloor = Math.max(1, Number(s.infiniteDungeonFloorReached) || 1);
      const totalFloor = normalFloor + uraFloor + Math.max(0, dangerFloor - 1);
      const titleId = s.equippedTitleId || null;
      return {
        name: a.name,
        nameKey: a.nameKey,
        avatarUrl: a.avatarUrl || '',
        equippedTitleId: titleId,
        equippedTitleName: getTitleById(titleId)?.name || null,
        normalFloor,
        uraFloor,
        dangerFloor,
        infiniteFloor,
        totalFloor,
        level: Math.max(1, Number(s.level) || 1),
        hr: Math.max(1, Number(s.hr) || 1),
        jobName: JOB_LABELS[String(s.currentJobId || 'WARRIOR')] || '戦士',
        powerScore: computeServerPowerScore(s),
        updatedAt: a.updatedAt,
      };
    })
    .sort((a, b) =>
      b.infiniteFloor - a.infiniteFloor ||
      b.totalFloor - a.totalFloor ||
      b.dangerFloor - a.dangerFloor ||
      b.uraFloor - a.uraFloor ||
      b.normalFloor - a.normalFloor ||
      b.powerScore - a.powerScore ||
      b.updatedAt - a.updatedAt
    );

  return entries.map((e, i) => ({
    rank: i + 1,
    ...e,
  }));
}

function buildDungeonRanking() {
  return buildFullDungeonRanking().slice(0, 50);
}

interface PersistedStore {
  accounts: Record<string, AccountRecord>;
  messages: ChatMessage[];
  market: MarketListing[];
  friends: Record<string, string[]>;
  friendRequests: FriendRequestRecord[];
  pvpLogs: PvpLogEntry[];
  rankingSeason: RankingSeasonRecord;
  pvpSeason: PvpSeasonRecord;
  guilds: GuildRecord[];
  guildBattleLogs: GuildBattleLogRecord[];
  mail: Record<string, Array<{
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
  }>>;
  arenaBets: Record<string, ArenaBetEntry[]>;
  lastArenaRound: ArenaRoundSummary | null;
  worldRaid?: WorldRaidRecord;
}

const RAID_ACTIVE_MS = 30 * 60 * 1000;
const RAID_COOLDOWN_MS = 10 * 60 * 1000;
const RAID_CYCLE_MS = RAID_ACTIVE_MS + RAID_COOLDOWN_MS;
const RAID_BOSS_MAX_HP = 10_000_000;
const RAID_BOSS_ATK_PIERCE = 500;
const RAID_BOSS_DEF = 5_000;

const RAID_BOSS_POOL: Array<{
  name: string;
  title: string;
  element: 'DRAGON' | 'DARK' | 'FIRE' | 'THUNDER' | 'HOLY';
}> = [
  {
    name: '終焉覇竜・オメガクロニクル【襲来】',
    title: '全ハンター協力レイド · 30分限定降臨（ATK 500 / DEF 5,000）',
    element: 'DRAGON',
  },
  {
    name: '星滅古龍・エクリプスゼロ',
    title: '全ハンター協力レイド · 漆黒の天災（ATK 500 / DEF 5,000）',
    element: 'DARK',
  },
  {
    name: '劫火神竜・インフェルノレギオン',
    title: '全ハンター協力レイド · 灼熱覇王（ATK 500 / DEF 5,000）',
    element: 'FIRE',
  },
  {
    name: '蒼雷天帝・テンペストゼノ',
    title: '全ハンター協力レイド · 雷鳴災厄（ATK 500 / DEF 5,000）',
    element: 'THUNDER',
  },
];

function createWorldRaidForCycle(cycleId: number, lastWinner: WorldRaidRecord['lastRoundWinner'] = null): WorldRaidRecord {
  const picked = RAID_BOSS_POOL[Math.abs(cycleId) % RAID_BOSS_POOL.length];
  return {
    cycleId,
    bossName: picked.name,
    bossTitle: picked.title,
    bossElement: picked.element,
    hp: RAID_BOSS_MAX_HP,
    maxHp: RAID_BOSS_MAX_HP,
    defeated: false,
    defeatedAt: null,
    contributors: {},
    claimedKeys: [],
    lastRoundWinner: lastWinner,
  };
}

function createFreshRankingSeason(now = Date.now(), index = 1): RankingSeasonRecord {
  return {
    seasonId: `S${index}_${getJstDateKey(now)}`,
    startedAt: now,
    endsAt: now + WEEK_MS,
    baselines: {},
    settledWinner: null,
  };
}

function createFreshPvpSeason(now = Date.now(), index = 1): PvpSeasonRecord {
  return {
    seasonId: `PVP${index}_${new Date(now).toISOString().slice(0, 10)}`,
    startedAt: now,
    endsAt: now + WEEK_MS,
    settledWinners: [],
    settledAt: null,
  };
}

const DEFAULT_MESSAGES: ChatMessage[] = [
  {
    id: 'msg_welcome_1',
    senderName: 'ギルドマスター',
    senderHr: 99,
    text: '竜都アステリアの周回チャットへようこそ！アカウント登録後に「リリース特典」から10,000Gと1,500竜晶石を受け取れ、さらに200種の固有スキルから1つが完全ランダムで授与されます！',
    timestamp: Date.now() - 120000,
    isSystem: true,
    source: 'CHAT',
    room: 'ALL',
  },
];

function loadStore(): PersistedStore {
  const now = Date.now();
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    if (fs.existsSync(STORE_PATH)) {
      const raw = fs.readFileSync(STORE_PATH, 'utf-8');
      const parsed = JSON.parse(raw);
      return {
        accounts: parsed.accounts || {},
        messages: Array.isArray(parsed.messages) ? parsed.messages : DEFAULT_MESSAGES,
        market: Array.isArray(parsed.market) ? parsed.market : [],
        friends: parsed.friends && typeof parsed.friends === 'object' ? parsed.friends : {},
        friendRequests: Array.isArray(parsed.friendRequests) ? parsed.friendRequests : [],
        pvpLogs: Array.isArray(parsed.pvpLogs) ? parsed.pvpLogs : [],
        rankingSeason: parsed.rankingSeason && typeof parsed.rankingSeason.endsAt === 'number'
          ? parsed.rankingSeason
          : createFreshRankingSeason(now, 1),
        pvpSeason: parsed.pvpSeason && typeof parsed.pvpSeason.endsAt === 'number'
          ? parsed.pvpSeason
          : createFreshPvpSeason(now, 1),
        guilds: Array.isArray(parsed.guilds) ? parsed.guilds : [],
        guildBattleLogs: Array.isArray(parsed.guildBattleLogs) ? parsed.guildBattleLogs : [],
        mail: parsed.mail && typeof parsed.mail === 'object' ? parsed.mail : {},
        arenaBets: parsed.arenaBets && typeof parsed.arenaBets === 'object' ? parsed.arenaBets : {},
        lastArenaRound: parsed.lastArenaRound || null,
        worldRaid: parsed.worldRaid && typeof parsed.worldRaid.cycleId === 'number'
          ? parsed.worldRaid
          : createWorldRaidForCycle(Math.floor(now / RAID_CYCLE_MS)),
      };
    }
  } catch (err) {
    console.error('Failed to load store:', err);
  }
  return {
    accounts: {},
    messages: DEFAULT_MESSAGES,
    market: [],
    friends: {},
    friendRequests: [],
    pvpLogs: [],
    rankingSeason: createFreshRankingSeason(now, 1),
    pvpSeason: createFreshPvpSeason(now, 1),
    guilds: [],
    guildBattleLogs: [],
    mail: {},
    arenaBets: {},
    lastArenaRound: null,
    worldRaid: createWorldRaidForCycle(Math.floor(now / RAID_CYCLE_MS)),
  };
}

let store: PersistedStore = loadStore();

let saveTimer: NodeJS.Timeout | null = null;
let saveWriting = false;
let savePending = false;
let lbBroadcastTimer: NodeJS.Timeout | null = null;

function flushStoreSync() {
  if (saveTimer) {
    clearTimeout(saveTimer);
    saveTimer = null;
  }
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    const tmpPath = `${STORE_PATH}.tmp`;
    fs.writeFileSync(tmpPath, JSON.stringify(store), 'utf-8');
    fs.renameSync(tmpPath, STORE_PATH);
  } catch (err) {
    console.error('Failed to sync persist store:', err);
  }
}

async function runAsyncSave() {
  if (saveWriting) {
    savePending = true;
    return;
  }
  saveWriting = true;
  try {
    if (!fs.existsSync(DATA_DIR)) {
      await fs.promises.mkdir(DATA_DIR, { recursive: true });
    }
    const tmpPath = `${STORE_PATH}.tmp`;
    const serialized = JSON.stringify(store);
    await fs.promises.writeFile(tmpPath, serialized, 'utf-8');
    await fs.promises.rename(tmpPath, STORE_PATH);
  } catch (err) {
    console.error('Failed to persist store:', err);
  } finally {
    saveWriting = false;
    if (savePending) {
      savePending = false;
      void runAsyncSave();
    }
  }
}

function saveStore() {
  if (saveTimer) return;
  saveTimer = setTimeout(() => {
    saveTimer = null;
    void runAsyncSave();
  }, 40);
}

function scheduleLeaderboardBroadcast() {
  if (lbBroadcastTimer) return;
  lbBroadcastTimer = setTimeout(() => {
    lbBroadcastTimer = null;
    broadcast({
      type: 'LEADERBOARD_UPDATE',
      payload: { ranking: buildTop50Ranking() },
    });
  }, 150);
}

process.once('SIGTERM', () => { flushStoreSync(); process.exit(0); });
process.once('SIGINT', () => { flushStoreSync(); process.exit(0); });

// Password hashing with scrypt
function hashPassword(password: string, salt: string): Promise<string> {
  return new Promise((resolve, reject) => {
    crypto.scrypt(password, salt, 64, (err, derivedKey) => {
      if (err) reject(err);
      else resolve(derivedKey.toString('hex'));
    });
  });
}

async function verifyPassword(password: string, salt: string, expectedHash: string): Promise<boolean> {
  const derived = await hashPassword(password, salt);
  const a = Buffer.from(derived, 'hex');
  const b = Buffer.from(expectedHash, 'hex');
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

// In-memory Bearer session tokens
interface SessionInfo {
  nameKey: string;
  createdAt: number;
  expiresAt: number;
}
const SESSION_TTL_MS = 1000 * 60 * 60 * 24 * 7; // 7 days
const sessions = new Map<string, SessionInfo>();

function createSession(nameKey: string): string {
  const token = crypto.randomBytes(32).toString('hex');
  const now = Date.now();
  sessions.set(token, { nameKey, createdAt: now, expiresAt: now + SESSION_TTL_MS });
  return token;
}

function normalizeName(name: string): string {
  return name.trim().toLowerCase();
}

function publicAccount(acc: AccountRecord) {
  return {
    name: acc.name,
    avatarUrl: acc.avatarUrl || '',
    createdAt: acc.createdAt,
    updatedAt: acc.updatedAt,
  };
}

function buildFriendProfile(acc: AccountRecord) {
  const s = acc.hunterState || {};
  return {
    name: acc.name,
    nameKey: acc.nameKey,
    avatarUrl: acc.avatarUrl || '',
    level: Math.max(1, Number(s.level) || 1),
    hr: Math.max(1, Number(s.hr) || 1),
    jobName: JOB_LABELS[String(s.currentJobId || 'WARRIOR')] || '戦士',
    powerScore: computeServerPowerScore(s),
    updatedAt: acc.updatedAt,
  };
}

function buildFriendsState(nameKey: string) {
  const myFriendKeys = Array.isArray(store.friends[nameKey]) ? store.friends[nameKey] : [];
  const friends = myFriendKeys
    .map(k => store.accounts[k])
    .filter((a): a is AccountRecord => Boolean(a))
    .map(buildFriendProfile)
    .sort((a, b) => b.powerScore - a.powerScore);

  const incoming = store.friendRequests
    .filter(r => r.toKey === nameKey)
    .map(r => {
      const fromAcc = store.accounts[r.fromKey];
      const toAcc = store.accounts[r.toKey];
      if (!fromAcc || !toAcc) return null;
      const p = buildFriendProfile(fromAcc);
      return {
        id: r.id,
        fromName: fromAcc.name,
        fromKey: fromAcc.nameKey,
        fromAvatarUrl: fromAcc.avatarUrl || '',
        toName: toAcc.name,
        toKey: toAcc.nameKey,
        toAvatarUrl: toAcc.avatarUrl || '',
        level: p.level,
        hr: p.hr,
        jobName: p.jobName,
        powerScore: p.powerScore,
        createdAt: r.createdAt,
      };
    })
    .filter(Boolean);

  const outgoing = store.friendRequests
    .filter(r => r.fromKey === nameKey)
    .map(r => {
      const fromAcc = store.accounts[r.fromKey];
      const toAcc = store.accounts[r.toKey];
      if (!fromAcc || !toAcc) return null;
      const p = buildFriendProfile(toAcc);
      return {
        id: r.id,
        fromName: fromAcc.name,
        fromKey: fromAcc.nameKey,
        fromAvatarUrl: fromAcc.avatarUrl || '',
        toName: toAcc.name,
        toKey: toAcc.nameKey,
        toAvatarUrl: toAcc.avatarUrl || '',
        level: p.level,
        hr: p.hr,
        jobName: p.jobName,
        powerScore: p.powerScore,
        createdAt: r.createdAt,
      };
    })
    .filter(Boolean);

  return { friends, incoming, outgoing };
}

function addFriendshipBothWays(keyA: string, keyB: string) {
  const listA = Array.isArray(store.friends[keyA]) ? store.friends[keyA] : [];
  if (!listA.includes(keyB)) store.friends[keyA] = [...listA, keyB];
  const listB = Array.isArray(store.friends[keyB]) ? store.friends[keyB] : [];
  if (!listB.includes(keyA)) store.friends[keyB] = [...listB, keyA];
}

function publicListing(l: MarketListing) {
  return {
    id: l.id,
    sellerName: l.sellerName,
    itemType: l.itemType,
    itemData: l.itemData,
    quantity: l.quantity,
    currency: l.currency,
    price: l.price,
    createdAt: l.createdAt,
  };
}

// Express Setup
const app = express();
app.use(express.json({ limit: '5mb' }));

const server = http.createServer(app);
const wss = new WebSocketServer({ server });

const connectedClients = new Set<WebSocket>();

function broadcast(data: any) {
  const payload = JSON.stringify(data);
  for (const client of connectedClients) {
    if (client.readyState === WebSocket.OPEN) {
      client.send(payload);
    }
  }
}

const MAX_NORMAL_CHAT = 400;
const MAX_BLESSING_CHAT = 120;

function trimServerMessages(list: ChatMessage[]): ChatMessage[] {
  const seen = new Set<string>();
  const normal: ChatMessage[] = [];
  const blessing: ChatMessage[] = [];
  const sorted = [...list].sort((a, b) => (a.timestamp || 0) - (b.timestamp || 0));
  for (const m of sorted) {
    if (!m || !m.id || seen.has(m.id)) continue;
    seen.add(m.id);
    if (m.room === 'BLESSING' || m.isBlessing) {
      blessing.push(m);
    } else {
      normal.push(m);
    }
  }
  const keptNormal = normal.length > MAX_NORMAL_CHAT ? normal.slice(-MAX_NORMAL_CHAT) : normal;
  const keptBlessing = blessing.length > MAX_BLESSING_CHAT ? blessing.slice(-MAX_BLESSING_CHAT) : blessing;
  return [...keptNormal, ...keptBlessing].sort((a, b) => (a.timestamp || 0) - (b.timestamp || 0));
}

function postBlessingMessage(text: string) {
  const msg: ChatMessage = {
    id: `bless_${Date.now()}_${crypto.randomBytes(3).toString('hex')}`,
    senderName: '祝福の報告',
    senderHr: 999,
    text,
    timestamp: Date.now(),
    isSystem: true,
    isBlessing: true,
    source: 'CHAT',
    room: 'BLESSING',
  };
  store.messages.push(msg);
  store.messages = trimServerMessages(store.messages);
  saveStore();
  broadcast({ type: 'NEW_CHAT_MESSAGE', payload: msg });
  return msg;
}

function formatRemainingJa(ms: number): string {
  const safe = Math.max(0, ms);
  const totalSec = Math.floor(safe / 1000);
  const days = Math.floor(totalSec / 86400);
  const hours = Math.floor((totalSec % 86400) / 3600);
  const mins = Math.floor((totalSec % 3600) / 60);
  if (days > 0) return `あと${days}日${hours}時間`;
  if (hours > 0) return `あと${hours}時間${mins}分`;
  return `あと${Math.max(1, mins)}分`;
}

function ensureSeasonsSettled(): boolean {
  const now = Date.now();
  let changed = false;

  if (
    !store.rankingSeason ||
    typeof store.rankingSeason.endsAt !== 'number' ||
    typeof store.rankingSeason.seasonId !== 'string' ||
    !store.rankingSeason.seasonId.startsWith('S')
  ) {
    store.rankingSeason = {
      ...createFreshRankingSeason(now, 1),
      settledWinner: store.rankingSeason?.settledWinner ?? null,
    };
    changed = true;
  } else if (now >= store.rankingSeason.endsAt) {
    const ranking = buildTop50Ranking();
    const top1 = ranking[0];
    const prevIdxMatch = store.rankingSeason.seasonId.match(/^[DS](\d+)_/);
    const nextIdx = (prevIdxMatch ? parseInt(prevIdxMatch[1], 10) : 1) + 1;
    const settledWinner = top1
      ? {
          seasonId: store.rankingSeason.seasonId,
          name: top1.name,
          nameKey: normalizeName(top1.name),
          powerScore: top1.powerScore,
          rewardGold: top1.rewardGold,
          rewardGems: top1.rewardGems,
          claimed: false,
          settledAt: now,
        }
      : store.rankingSeason.settledWinner;
    store.rankingSeason = {
      ...createFreshRankingSeason(now, nextIdx),
      settledWinner,
    };
    if (top1) {
      postBlessingMessage(
        `【総合ランキング週間決算】第1位は「${top1.name}」様（${top1.powerScore.toLocaleString()}pt）！報酬 ${top1.rewardGold.toLocaleString()}G ＆ 竜晶石${top1.rewardGems.toLocaleString()}個 が受取可能です！（ポイントは維持されます）`
      );
    }
    changed = true;
  }

  if (!store.pvpSeason || typeof store.pvpSeason.endsAt !== 'number') {
    store.pvpSeason = createFreshPvpSeason(now, 1);
    changed = true;
  } else if (now >= store.pvpSeason.endsAt) {
    const allPvp = Object.values(store.accounts)
      .filter(a => a.hunterState)
      .map(publicPvpProfile)
      .sort((a, b) => b.pvpPoints - a.pvpPoints || b.pvpWins - a.pvpWins || b.powerScore - a.powerScore)
      .slice(0, 50);

    const prevIdxMatch = store.pvpSeason.seasonId.match(/^PVP(\d+)_/);
    const nextIdx = (prevIdxMatch ? parseInt(prevIdxMatch[1], 10) : 1) + 1;
    const winners: PvpSeasonWinnerRecord[] = allPvp.map((p, i) => ({
      rank: i + 1,
      name: p.name,
      nameKey: p.nameKey,
      pvpPoints: p.pvpPoints,
      rewardGems: getPvpRankRewardServer(i + 1),
      claimed: false,
    }));
    store.pvpSeason = {
      ...createFreshPvpSeason(now, nextIdx),
      settledWinners: winners,
      settledAt: now,
    };
    if (allPvp[0]) {
      postBlessingMessage(
        `【PvP週間決算】「${allPvp[0].name}」様がPvP第1位に輝きました！竜晶石30,000個をはじめ、上位50名の報酬が受取可能です！`
      );
    }
    changed = true;
  }

  if (changed) saveStore();
  return changed;
}

function getRankingSeasonPayload() {
  ensureSeasonsSettled();
  const s = store.rankingSeason;
  return {
    seasonId: s.seasonId,
    startedAt: s.startedAt,
    endsAt: s.endsAt,
    remainingMs: Math.max(0, s.endsAt - Date.now()),
    settledWinner: s.settledWinner,
  };
}

function getPvpSeasonPayload() {
  ensureSeasonsSettled();
  const s = store.pvpSeason;
  return {
    seasonId: s.seasonId,
    startedAt: s.startedAt,
    endsAt: s.endsAt,
    remainingMs: Math.max(0, s.endsAt - Date.now()),
    settledWinners: s.settledWinners,
    settledAt: s.settledAt,
  };
}

interface AuthedRequest extends Request {
  account?: AccountRecord;
  sessionToken?: string;
}

function requireAuth(req: AuthedRequest, res: Response, next: NextFunction) {
  const authHeader = req.headers.authorization || '';
  const match = authHeader.match(/^Bearer\s+(.+)$/i);
  if (!match) {
    return res.status(401).json({ error: 'ログインが必要です。' });
  }
  const token = match[1].trim();
  const sess = sessions.get(token);
  if (!sess || sess.expiresAt < Date.now()) {
    sessions.delete(token);
    return res.status(401).json({ error: 'セッションが期限切れです。再ログインしてください。' });
  }
  const account = store.accounts[sess.nameKey];
  if (!account) {
    sessions.delete(token);
    return res.status(401).json({ error: 'アカウントが見つかりません。' });
  }
  req.account = account;
  req.sessionToken = token;
  next();
}

// Helper to apply any pending market sale payouts into hunterState
function flushPendingPayouts(account: AccountRecord) {
  if (account.hunterState && (account.pendingGold > 0 || account.pendingGems > 0)) {
    account.hunterState.gold = (Number(account.hunterState.gold) || 0) + account.pendingGold;
    account.hunterState.gems = (Number(account.hunterState.gems) || 0) + account.pendingGems;
    const paid = { gold: account.pendingGold, gems: account.pendingGems };
    account.pendingGold = 0;
    account.pendingGems = 0;
    account.updatedAt = Date.now();
    saveStore();
    return paid;
  }
  return { gold: 0, gems: 0 };
}

// ==================== AUTH ROUTES ====================

app.post('/api/auth/register', async (req: Request, res: Response) => {
  try {
    const rawName = typeof req.body?.name === 'string' ? req.body.name.trim() : '';
    const rawPassword = typeof req.body?.password === 'string' ? req.body.password : '';
    const initialHunterState = req.body?.hunterState && typeof req.body.hunterState === 'object' ? req.body.hunterState : null;

    if (rawName.length < 2 || rawName.length > 20) {
      return res.status(400).json({ error: '名前は2〜20文字で入力してください。' });
    }
    if (rawPassword.length < 4 || rawPassword.length > 64) {
      return res.status(400).json({ error: 'パスワードは4〜64文字で入力してください。' });
    }

    const nameKey = normalizeName(rawName);
    if (store.accounts[nameKey]) {
      return res.status(409).json({ error: 'その名前はすでに登録されています。' });
    }

    const salt = crypto.randomBytes(16).toString('hex');
    const passwordHash = await hashPassword(rawPassword, salt);
    const now = Date.now();

    const rolledUniqueSkill = {
      ...rollRandomUniqueSkill(),
      id: `usk_own_${Date.now()}_${crypto.randomBytes(3).toString('hex')}`,
    };
    const existingUnique = Array.isArray(initialHunterState?.ownedUniqueSkills)
      ? initialHunterState.ownedUniqueSkills
      : [];

    const stateCopy = initialHunterState
      ? {
          ...initialHunterState,
          name: rawName,
          releaseBonusClaimed: false,
          ownedUniqueSkills: [...existingUnique, rolledUniqueSkill],
          equippedUniqueSkill: rolledUniqueSkill,
        }
      : {
          name: rawName,
          releaseBonusClaimed: false,
          ownedUniqueSkills: [rolledUniqueSkill],
          equippedUniqueSkill: rolledUniqueSkill,
        };

    const record: AccountRecord = {
      name: rawName,
      nameKey,
      passwordHash,
      salt,
      hunterState: stateCopy,
      pendingGold: 0,
      pendingGems: 0,
      createdAt: now,
      updatedAt: now,
    };

    store.accounts[nameKey] = record;
    saveStore();

    const highSkillRarities = new Set(['SSR', 'UR', 'LR', 'SEC', 'GOD', 'GOD+', 'EARTH', 'UNIVERSE', 'ULTIMATE', 'INFINITY']);
    if (highSkillRarities.has(rolledUniqueSkill.rarity)) {
      const rLabel = rolledUniqueSkill.rarity === 'INFINITY' ? 'INF' : rolledUniqueSkill.rarity;
      postBlessingMessage(
        `「${rawName}」様がアカウント登録で【${rLabel}】固有スキル「${rolledUniqueSkill.name}」を授かりました！おめでとうございます！`
      );
    }

    broadcast({
      type: 'LEADERBOARD_UPDATE',
      payload: { ranking: buildTop50Ranking() },
    });

    const token = createSession(nameKey);
    res.status(201).json({
      token,
      account: publicAccount(record),
      hunterState: record.hunterState,
      rolledUniqueSkill,
      payout: { gold: 0, gems: 0 },
    });
  } catch (err) {
    console.error('Register error:', err);
    res.status(500).json({ error: 'アカウント登録に失敗しました。' });
  }
});

app.post('/api/auth/login', async (req: Request, res: Response) => {
  try {
    const rawName = typeof req.body?.name === 'string' ? req.body.name.trim() : '';
    const rawPassword = typeof req.body?.password === 'string' ? req.body.password : '';

    if (!rawName || !rawPassword) {
      return res.status(400).json({ error: '名前とパスワードを入力してください。' });
    }

    const nameKey = normalizeName(rawName);
    const record = store.accounts[nameKey];
    if (!record) {
      return res.status(401).json({ error: '名前またはパスワードが正しくありません。' });
    }

    const valid = await verifyPassword(rawPassword, record.salt, record.passwordHash);
    if (!valid) {
      return res.status(401).json({ error: '名前またはパスワードが正しくありません。' });
    }

    const payout = flushPendingPayouts(record);
    const token = createSession(nameKey);

    res.json({
      token,
      account: publicAccount(record),
      hunterState: record.hunterState,
      payout,
    });
  } catch (err) {
    console.error('Login error:', err);
    res.status(500).json({ error: 'ログインに失敗しました。' });
  }
});

app.post('/api/auth/logout', requireAuth, (req: AuthedRequest, res: Response) => {
  if (req.sessionToken) {
    sessions.delete(req.sessionToken);
  }
  res.json({ ok: true });
});

app.get('/api/auth/me', requireAuth, (req: AuthedRequest, res: Response) => {
  const account = req.account!;
  const payout = flushPendingPayouts(account);
  res.json({
    account: publicAccount(account),
    hunterState: account.hunterState,
    payout,
  });
});

app.put('/api/account/avatar', requireAuth, (req: AuthedRequest, res: Response) => {
  const account = req.account!;
  const checked = sanitizeAvatarUrl(req.body?.avatarUrl);
  if (checked.ok === false) {
    return res.status(400).json({ error: checked.error });
  }
  account.avatarUrl = checked.url;
  account.updatedAt = Date.now();
  saveStore();

  broadcast({
    type: 'LEADERBOARD_UPDATE',
    payload: { ranking: buildTop50Ranking() },
  });
  broadcast({
    type: 'FRIEND_UPDATE',
    payload: { targetKeys: [account.nameKey, ...(store.friends[account.nameKey] || [])] },
  });

  res.json({
    ok: true,
    account: publicAccount(account),
  });
});

app.post('/api/account/claim-release-bonus', requireAuth, (req: AuthedRequest, res: Response) => {
  const account = req.account!;
  if (!account.hunterState) {
    const incoming = req.body?.hunterState && typeof req.body.hunterState === 'object' ? req.body.hunterState : null;
    account.hunterState = incoming
      ? { ...incoming, name: account.name }
      : ({ name: account.name, gold: 0, gems: 0, releaseBonusClaimed: false } as any);
  }
  if (account.hunterState!.releaseBonusClaimed) {
    return res.status(400).json({ error: 'リリース特典はすでに受け取り済みです。' });
  }

  account.hunterState!.gold = (Number(account.hunterState!.gold) || 0) + 10000;
  account.hunterState!.gems = (Number(account.hunterState!.gems) || 0) + 1500;
  account.hunterState!.releaseBonusClaimed = true;
  account.updatedAt = Date.now();
  saveStore();

  broadcast({
    type: 'LEADERBOARD_UPDATE',
    payload: { ranking: buildTop50Ranking() },
  });

  res.json({
    ok: true,
    bonusGold: 10000,
    bonusGems: 1500,
    hunterState: account.hunterState,
  });
});

app.post('/api/account/claim-apology-bonus', requireAuth, (req: AuthedRequest, res: Response) => {
  const account = req.account!;
  if (!account.hunterState) {
    return res.status(400).json({ error: '先にセーブデータを読み込んでください。' });
  }
  const reward = getApologyRewardForName(account.name);
  if (!reward) {
    return res.status(403).json({ error: 'お詫び補償の対象アカウントではありません。' });
  }
  if (account.hunterState.apologyRewardClaimed) {
    return res.status(400).json({ error: 'お詫び補償はすでに受け取り済みです。' });
  }

  account.hunterState.gold = (Number(account.hunterState.gold) || 0) + reward.gold;
  account.hunterState.gems = (Number(account.hunterState.gems) || 0) + reward.gems;
  account.hunterState.apologyRewardClaimed = true;
  account.updatedAt = Date.now();
  saveStore();

  broadcast({
    type: 'LEADERBOARD_UPDATE',
    payload: { ranking: buildTop50Ranking() },
  });

  res.json({
    ok: true,
    rank: reward.rank,
    bonusGold: reward.gold,
    bonusGems: reward.gems,
    hunterState: account.hunterState,
  });
});

// 全員お詫び配布（不具合により年末ガチャが引けなかった補償：竜晶石50,000個・全アカウント1回限り）
app.post('/api/account/claim-newyear-apology', requireAuth, (req: AuthedRequest, res: Response) => {
  const account = req.account!;
  if (!account.hunterState) {
    const incoming = req.body?.hunterState && typeof req.body.hunterState === 'object' ? req.body.hunterState : null;
    account.hunterState = incoming
      ? { ...incoming, name: account.name }
      : ({ name: account.name, gold: 0, gems: 0, newYearApology50kClaimed: false } as any);
  }
  if (account.hunterState!.newYearApology50kClaimed) {
    return res.status(400).json({ error: 'お詫びの竜晶石50,000個はすでに受け取り済みです。' });
  }

  account.hunterState!.gems = (Number(account.hunterState!.gems) || 0) + 50000;
  account.hunterState!.newYearApology50kClaimed = true;
  account.updatedAt = Date.now();
  saveStore();

  broadcast({
    type: 'LEADERBOARD_UPDATE',
    payload: { ranking: buildTop50Ranking() },
  });

  res.json({
    ok: true,
    bonusGems: 50000,
    hunterState: account.hunterState,
  });
});

app.post('/api/account/reroll-unique-skill', requireAuth, (req: AuthedRequest, res: Response) => {
  const account = req.account!;
  if (!account.hunterState) {
    return res.status(400).json({ error: '先にセーブデータを読み込んでください。' });
  }
  const REROLL_COST = 50000;
  const currentGold = Number(account.hunterState.gold) || 0;
  if (currentGold < REROLL_COST) {
    return res.status(400).json({ error: `ゴールドが不足しています（必要: ${REROLL_COST.toLocaleString()} G）。` });
  }

  const prevName = account.hunterState.equippedUniqueSkill?.name || '';
  let rolled = rollRandomUniqueSkill();
  for (let i = 0; i < 10 && prevName && rolled.name === prevName; i++) {
    rolled = rollRandomUniqueSkill();
  }

  account.hunterState.gold = currentGold - REROLL_COST;
  const owned = Array.isArray(account.hunterState.ownedUniqueSkills) ? account.hunterState.ownedUniqueSkills : [];
  account.hunterState.ownedUniqueSkills = [...owned, rolled];
  account.hunterState.equippedUniqueSkill = rolled;
  account.updatedAt = Date.now();

  if (['SSR', 'UR', 'LR', 'SEC', 'GOD', 'GOD+', 'EARTH', 'UNIVERSE', 'ULTIMATE', 'INFINITY'].includes(rolled.rarity)) {
    const rLabel = rolled.rarity === 'INFINITY' ? 'INF' : rolled.rarity === 'UNIVERSE' ? 'UNI' : rolled.rarity === 'ULTIMATE' ? 'ULT' : rolled.rarity;
    const blsMsg: ChatMessage = {
      id: `bls_usk_${Date.now()}_${crypto.randomBytes(3).toString('hex')}`,
      senderName: '祝福の鐘',
      senderHr: 99,
      text: `【祝福】${account.name} が [${rLabel}] 固有スキル「${rolled.name}」を覚醒しました！`,
      timestamp: Date.now(),
      source: 'CHAT',
      isSystem: true,
      isBlessing: true,
      room: 'BLESSING',
    };
    store.messages.push(blsMsg);
    store.messages = trimServerMessages(store.messages);
    broadcast({ type: 'NEW_CHAT_MESSAGE', payload: blsMsg });
  }

  // Single debounced async persist + deferred ranking broadcast for instant unique-skill rolls
  saveStore();
  scheduleLeaderboardBroadcast();

  res.json({
    ok: true,
    cost: REROLL_COST,
    rolledUniqueSkill: rolled,
    hunterState: account.hunterState,
  });
});

// ==================== FRIEND ROUTES ====================

app.get('/api/friends', requireAuth, (req: AuthedRequest, res: Response) => {
  const account = req.account!;
  res.json(buildFriendsState(account.nameKey));
});

app.post('/api/friends/request', requireAuth, (req: AuthedRequest, res: Response) => {
  const account = req.account!;
  const rawTarget = typeof req.body?.targetName === 'string' ? req.body.targetName.trim() : '';
  if (!rawTarget) {
    return res.status(400).json({ error: 'フレンド申請するプレイヤー名を入力してください。' });
  }
  const targetKey = normalizeName(rawTarget);
  if (targetKey === account.nameKey) {
    return res.status(400).json({ error: '自分自身にはフレンド申請できません。' });
  }
  const targetAcc = store.accounts[targetKey];
  if (!targetAcc) {
    return res.status(404).json({ error: `「${rawTarget}」というプレイヤーは見つかりませんでした。` });
  }
  const myFriends = Array.isArray(store.friends[account.nameKey]) ? store.friends[account.nameKey] : [];
  if (myFriends.includes(targetKey)) {
    return res.status(400).json({ error: `「${targetAcc.name}」とはすでにフレンドです。` });
  }

  // If the target already sent us a request, accept it immediately!
  const reverseIdx = store.friendRequests.findIndex(r => r.fromKey === targetKey && r.toKey === account.nameKey);
  if (reverseIdx !== -1) {
    store.friendRequests.splice(reverseIdx, 1);
    addFriendshipBothWays(account.nameKey, targetKey);
    saveStore();
    broadcast({ type: 'FRIEND_UPDATE', payload: { targetKeys: [account.nameKey, targetKey] } });
    return res.json({
      ok: true,
      autoAccepted: true,
      message: `「${targetAcc.name}」からの申請を承認し、フレンドになりました！`,
      ...buildFriendsState(account.nameKey),
    });
  }

  const existing = store.friendRequests.find(r => r.fromKey === account.nameKey && r.toKey === targetKey);
  if (existing) {
    return res.status(400).json({ error: `「${targetAcc.name}」にはすでにフレンド申請済みです。` });
  }

  store.friendRequests.push({
    id: `fr_${Date.now()}_${crypto.randomBytes(4).toString('hex')}`,
    fromKey: account.nameKey,
    toKey: targetKey,
    createdAt: Date.now(),
  });
  saveStore();

  broadcast({ type: 'FRIEND_UPDATE', payload: { targetKeys: [account.nameKey, targetKey] } });
  res.status(201).json({
    ok: true,
    autoAccepted: false,
    message: `「${targetAcc.name}」にフレンド申請を送りました！`,
    ...buildFriendsState(account.nameKey),
  });
});

app.post('/api/friends/accept/:id', requireAuth, (req: AuthedRequest, res: Response) => {
  const account = req.account!;
  const reqId = req.params.id;
  const idx = store.friendRequests.findIndex(r => r.id === reqId);
  if (idx === -1) {
    return res.status(404).json({ error: 'フレンド申請が見つかりません。' });
  }
  const fReq = store.friendRequests[idx];
  if (fReq.toKey !== account.nameKey) {
    return res.status(403).json({ error: 'この申請を承認する権限がありません。' });
  }
  store.friendRequests.splice(idx, 1);
  addFriendshipBothWays(fReq.fromKey, fReq.toKey);
  saveStore();

  broadcast({ type: 'FRIEND_UPDATE', payload: { targetKeys: [fReq.fromKey, fReq.toKey] } });
  res.json({
    ok: true,
    ...buildFriendsState(account.nameKey),
  });
});

app.post('/api/friends/reject/:id', requireAuth, (req: AuthedRequest, res: Response) => {
  const account = req.account!;
  const reqId = req.params.id;
  const idx = store.friendRequests.findIndex(r => r.id === reqId);
  if (idx === -1) {
    return res.status(404).json({ error: 'フレンド申請が見つかりません。' });
  }
  const fReq = store.friendRequests[idx];
  if (fReq.toKey !== account.nameKey && fReq.fromKey !== account.nameKey) {
    return res.status(403).json({ error: 'この申請を操作する権限がありません。' });
  }
  store.friendRequests.splice(idx, 1);
  saveStore();

  broadcast({ type: 'FRIEND_UPDATE', payload: { targetKeys: [fReq.fromKey, fReq.toKey] } });
  res.json({
    ok: true,
    ...buildFriendsState(account.nameKey),
  });
});

app.delete('/api/friends/:nameKey', requireAuth, (req: AuthedRequest, res: Response) => {
  const account = req.account!;
  let rawParam = '';
  try {
    rawParam = decodeURIComponent(String(req.params.nameKey || ''));
  } catch {
    return res.status(400).json({ error: '無効な指定です。' });
  }
  const targetKey = normalizeName(rawParam);
  if (!targetKey || targetKey === account.nameKey) {
    return res.status(400).json({ error: '無効な指定です。' });
  }
  store.friends[account.nameKey] = (store.friends[account.nameKey] || []).filter(k => k !== targetKey);
  store.friends[targetKey] = (store.friends[targetKey] || []).filter(k => k !== account.nameKey);
  saveStore();

  broadcast({ type: 'FRIEND_UPDATE', payload: { targetKeys: [account.nameKey, targetKey] } });
  res.json({
    ok: true,
    ...buildFriendsState(account.nameKey),
  });
});

// ==================== AUTOSAVE ROUTE ====================

app.put('/api/save', requireAuth, (req: AuthedRequest, res: Response) => {
  const account = req.account!;
  const hunterState = req.body?.hunterState;
  if (!hunterState || typeof hunterState !== 'object') {
    return res.status(400).json({ error: '無効なセーブデータです。' });
  }

  // Apply any pending market sale payouts so autosave never overwrites earned sales
  const payout = { gold: account.pendingGold, gems: account.pendingGems };
  const prevState = account.hunterState || {};
  const nextState = {
    ...hunterState,
    name: account.name,
    gold: Math.max(0, Number(hunterState.gold) || 0) + account.pendingGold,
    gems: Math.max(0, Number(hunterState.gems) || 0) + account.pendingGems,
    releaseBonusClaimed: Boolean(prevState.releaseBonusClaimed || hunterState.releaseBonusClaimed),
    apologyRewardClaimed: Boolean(prevState.apologyRewardClaimed || hunterState.apologyRewardClaimed),
    newYearApology50kClaimed: Boolean(prevState.newYearApology50kClaimed || hunterState.newYearApology50kClaimed),
  };
  account.pendingGold = 0;
  account.pendingGems = 0;
  account.hunterState = nextState;
  account.updatedAt = Date.now();
  saveStore();

  broadcast({
    type: 'LEADERBOARD_UPDATE',
    payload: { ranking: buildTop50Ranking() },
  });

  res.json({
    ok: true,
    updatedAt: account.updatedAt,
    payout,
  });
});

// ==================== RANKING (TOP 50) & PVP SEASON ROUTES ====================

app.get('/api/ranking', (req: Request, res: Response) => {
  ensureSeasonsSettled();
  const fullPower = buildFullPowerRanking();
  const fullPvp = Object.values(store.accounts)
    .filter(a => a.hunterState)
    .map(publicPvpProfile)
    .sort((a, b) => b.pvpPoints - a.pvpPoints || b.pvpWins - a.pvpWins || b.powerScore - a.powerScore);
  const fullDungeon = buildFullDungeonRanking();

  const authHeader = req.headers.authorization || '';
  const match = authHeader.match(/^Bearer\s+(.+)$/i);
  let viewerKey: string | null = null;
  if (match) {
    const sess = sessions.get(match[1].trim());
    if (sess && sess.expiresAt >= Date.now() && store.accounts[sess.nameKey]) {
      viewerKey = sess.nameKey;
    }
  }

  const powerIdx = viewerKey ? fullPower.findIndex(e => e.nameKey === viewerKey) : -1;
  const pvpIdx = viewerKey ? fullPvp.findIndex(e => e.nameKey === viewerKey) : -1;
  const dungeonIdx = viewerKey ? fullDungeon.findIndex(e => e.nameKey === viewerKey) : -1;

  res.json({
    ranking: fullPower.slice(0, 50),
    season: getRankingSeasonPayload(),
    pvpRanking: fullPvp.slice(0, 50),
    pvpSeason: getPvpSeasonPayload(),
    dungeonRanking: fullDungeon.slice(0, 50),
    totalPlayers: fullPower.length,
    myRanks: {
      power: powerIdx >= 0 ? powerIdx + 1 : null,
      pvp: pvpIdx >= 0 ? pvpIdx + 1 : null,
      dungeon: dungeonIdx >= 0 ? dungeonIdx + 1 : null,
    },
  });
});

app.get('/api/players/:name/profile', (req: Request, res: Response) => {
  const rawName = String(req.params.name || '').trim();
  const key = normalizeName(rawName);
  if (!key) {
    return res.status(400).json({ error: 'プレイヤー名が指定されていません。' });
  }
  const account = store.accounts[key];
  if (!account || !account.hunterState) {
    return res.status(404).json({ error: 'プレイヤーの装備データが見つかりませんでした。' });
  }
  const s = account.hunterState;
  const activeIds: string[] = Array.isArray(s.activePartyIds) ? s.activePartyIds : [];
  const recruited: any[] = Array.isArray(s.recruitedMonsters) ? s.recruitedMonsters : [];
  const partyMonsters = activeIds
    .map(id => recruited.find(m => m && m.id === id))
    .filter(Boolean)
    .slice(0, 3)
    .map(m => ({
      id: String(m.id || ''),
      name: String(m.name || ''),
      species: String(m.species || ''),
      element: m.element || 'NONE',
      rarity: m.rarity || 'N',
      level: Math.max(1, Number(m.level) || 1),
      atk: Number(m.atk) || 0,
      def: Number(m.def) || 0,
      spd: Number(m.spd) || 0,
      iconSymbol: String(m.iconSymbol || 'pets'),
      equippedWeapon: m.equippedWeapon
        ? { name: String(m.equippedWeapon.name || ''), rarity: m.equippedWeapon.rarity || 'N', atk: Number(m.equippedWeapon.atk) || 0 }
        : null,
      equippedArmor: m.equippedArmor
        ? { name: String(m.equippedArmor.name || ''), rarity: m.equippedArmor.rarity || 'N', def: Number(m.equippedArmor.def) || 0 }
        : null,
    }));

  const clearedCount = Array.isArray(s.clearedQuestIds) ? s.clearedQuestIds.length : 0;
  const totalKills = Math.max(Number(s.totalKills) || 0, clearedCount);

  return res.json({
    profile: {
      name: account.name,
      nameKey: account.nameKey,
      avatarUrl: account.avatarUrl || '',
      level: Math.max(1, Number(s.level) || 1),
      hr: Math.max(1, Number(s.hr) || 1),
      jobName: JOB_LABELS[String(s.currentJobId || 'WARRIOR')] || '戦士',
      powerScore: computeServerPowerScore(s),
      totalKills,
      equippedTitleId: s.equippedTitleId || null,
      equippedTitleName: getTitleById(s.equippedTitleId)?.name || null,
      equippedWeapon: s.equippedWeapon || null,
      subWeapon: s.subWeapon || null,
      equippedArmor: s.equippedArmor || null,
      equippedSkills: Array.isArray(s.equippedSkills) ? s.equippedSkills.slice(0, 4) : [],
      equippedUniqueSkill: s.equippedUniqueSkill || null,
      partyMonsters,
      updatedAt: account.updatedAt,
    },
  });
});

app.post('/api/ranking/claim', requireAuth, (req: AuthedRequest, res: Response) => {
  const account = req.account!;
  if (!account.hunterState) {
    return res.status(400).json({ error: '先にセーブデータを同期してください。' });
  }
  ensureSeasonsSettled();

  const ranking = buildTop50Ranking();
  const mine = ranking.find(r => r.name === account.name);
  const settledWinner = store.rankingSeason.settledWinner;

  // Priority 1: if this player is the unclaimed settled #1 winner from the completed 1-week season, let them claim!
  if (settledWinner && !settledWinner.claimed && settledWinner.nameKey === account.nameKey) {
    account.hunterState.gold = (Number(account.hunterState.gold) || 0) + settledWinner.rewardGold;
    account.hunterState.gems = (Number(account.hunterState.gems) || 0) + settledWinner.rewardGems;
    account.hunterState.claimedRank1WeekKey = settledWinner.seasonId;
    settledWinner.claimed = true;
    account.updatedAt = Date.now();
    saveStore();
    return res.json({
      ok: true,
      rank: 1,
      claimType: 'WEEKLY',
      rewardGold: settledWinner.rewardGold,
      rewardGems: settledWinner.rewardGems,
      hunterState: account.hunterState,
      season: getRankingSeasonPayload(),
    });
  }

  if (!mine) {
    return res.status(400).json({ error: '現在ランキング圏外（51位以下）のため受け取れません。' });
  }

  // Rank 1 reward is settled at the end of each week.
  if (mine.rank === 1) {
    const rem = Math.max(0, store.rankingSeason.endsAt - Date.now());
    return res.status(400).json({
      error: `第1位報酬は週間決算時（${formatRemainingJa(rem)}後）にその時点の1位のみ受け取れます。`,
    });
  }

  const todayStr = getJstDateKey();
  if (account.hunterState.claimedRankKey === todayStr) {
    return res.status(400).json({ error: '本日のランキング報酬はすでに受け取り済みです。' });
  }
  account.hunterState.gold = (Number(account.hunterState.gold) || 0) + mine.rewardGold;
  account.hunterState.gems = (Number(account.hunterState.gems) || 0) + mine.rewardGems;
  account.hunterState.claimedRankKey = todayStr;
  account.updatedAt = Date.now();
  saveStore();

  res.json({
    ok: true,
    rank: mine.rank,
    claimType: 'DAILY',
    rewardGold: mine.rewardGold,
    rewardGems: mine.rewardGems,
    hunterState: account.hunterState,
    season: getRankingSeasonPayload(),
  });
});

app.post('/api/ranking/pvp/claim', requireAuth, (req: AuthedRequest, res: Response) => {
  const account = req.account!;
  if (!account.hunterState) {
    return res.status(400).json({ error: '先にセーブデータを同期してください。' });
  }
  ensureSeasonsSettled();

  const entry = store.pvpSeason.settledWinners.find(w => w.nameKey === account.nameKey);
  if (!entry) {
    const rem = Math.max(0, store.pvpSeason.endsAt - Date.now());
    return res.status(400).json({
      error: `PvP週間報酬は1週間経過後の決算時（1〜50位）のみ受け取れます（${formatRemainingJa(rem)}後に決算）。`,
    });
  }
  if (entry.claimed) {
    return res.status(400).json({ error: '前回のPvP週間報酬はすでに受け取り済みです。' });
  }

  account.hunterState.gems = (Number(account.hunterState.gems) || 0) + entry.rewardGems;
  entry.claimed = true;
  account.updatedAt = Date.now();
  saveStore();

  res.json({
    ok: true,
    rank: entry.rank,
    rewardGems: entry.rewardGems,
    hunterState: account.hunterState,
    pvpSeason: getPvpSeasonPayload(),
  });
});

// ==================== ONLINE PVP ARENA ROUTES ====================

function buildPvpFighter(acc: AccountRecord) {
  const s = acc.hunterState || {};
  const activeIds: string[] = Array.isArray(s.activePartyIds) ? s.activePartyIds : [];
  const party = Array.isArray(s.recruitedMonsters)
    ? s.recruitedMonsters.filter((m: any) => activeIds.includes(m.id))
    : [];
  const subAtk = s.currentJobId === 'MAJIN' && s.subWeapon ? Math.floor((Number(s.subWeapon.atk) || 0) * 0.85) : 0;
  const partyAtk = party.reduce((sum: number, m: any) => sum + Math.floor((Number(m.atk) || 0) * 0.55), 0);
  const partyDef = party.reduce((sum: number, m: any) => sum + Math.floor((Number(m.def) || 0) * 0.35), 0);
  const partyHp = party.reduce((sum: number, m: any) => sum + Math.floor((Number(m.maxHp || m.hp) || 0) * 0.3), 0);
  const skillPower = Array.isArray(s.equippedSkills)
    ? s.equippedSkills.reduce((sum: number, sk: any) => sum + Math.floor((Number(sk.power) || 0) * 0.12), 0)
    : 0;

  return {
    name: acc.name,
    maxHp: Math.max(120, Math.floor((Number(s.maxHp) || 45) * 4 + partyHp + 100)),
    atk: Math.max(10, Math.floor((Number(s.baseAtk) || 5) + (Number(s.equippedWeapon?.atk) || 0) + subAtk + partyAtk + skillPower)),
    def: Math.max(5, Math.floor((Number(s.baseDef) || 3) + (Number(s.equippedArmor?.def) || 0) + partyDef)),
    spd: Math.max(1, Math.floor((Number(s.baseSpd) || 4) + (Number(s.equippedWeapon?.spd) || 0) + (Number(s.equippedArmor?.spd) || 0))),
  };
}

function publicPvpProfile(acc: AccountRecord) {
  const s = acc.hunterState || {};
  const activeIds: string[] = Array.isArray(s.activePartyIds) ? s.activePartyIds : [];
  const titleId = s.equippedTitleId || null;
  return {
    name: acc.name,
    nameKey: acc.nameKey,
    avatarUrl: acc.avatarUrl || '',
    equippedTitleId: titleId,
    equippedTitleName: getTitleById(titleId)?.name || null,
    level: Math.max(1, Number(s.level) || 1),
    hr: Math.max(1, Number(s.hr) || 1),
    jobName: JOB_LABELS[String(s.currentJobId || 'WARRIOR')] || '戦士',
    powerScore: computeServerPowerScore(s),
    pvpPoints: typeof acc.pvpPoints === 'number' ? acc.pvpPoints : 1000,
    pvpWins: typeof acc.pvpWins === 'number' ? acc.pvpWins : 0,
    pvpLosses: typeof acc.pvpLosses === 'number' ? acc.pvpLosses : 0,
    weaponName: String(s.equippedWeapon?.name || '木の棒'),
    weaponRarity: s.equippedWeapon?.rarity || 'N',
    partyCount: activeIds.length,
  };
}

app.get('/api/pvp/overview', (req: Request, res: Response) => {
  const authHeader = req.headers.authorization || '';
  const match = authHeader.match(/^Bearer\s+(.+)$/i);
  let meKey: string | null = null;
  if (match) {
    const sess = sessions.get(match[1].trim());
    if (sess && sess.expiresAt >= Date.now()) {
      meKey = sess.nameKey;
    }
  }

  const allProfiles = Object.values(store.accounts)
    .filter(a => a.hunterState)
    .map(publicPvpProfile);

  const ranking = [...allProfiles]
    .sort((a, b) => b.pvpPoints - a.pvpPoints || b.pvpWins - a.pvpWins || b.powerScore - a.powerScore)
    .slice(0, 50);

  const me = meKey ? allProfiles.find(p => p.nameKey === meKey) || null : null;
  const opponents = allProfiles
    .filter(p => p.nameKey !== meKey)
    .sort((a, b) => b.pvpPoints - a.pvpPoints);

  res.json({
    me,
    opponents,
    ranking,
    logs: store.pvpLogs.slice(0, 30),
  });
});

app.post('/api/pvp/challenge', requireAuth, (req: AuthedRequest, res: Response) => {
  const challenger = req.account!;
  if (!challenger.hunterState) {
    return res.status(400).json({ error: '先にセーブデータを同期してください。' });
  }
  const rawTarget = typeof req.body?.targetName === 'string' ? req.body.targetName.trim() : '';
  const targetKey = normalizeName(rawTarget);
  if (!targetKey || targetKey === challenger.nameKey) {
    return res.status(400).json({ error: '自分自身には挑戦できません。' });
  }
  const defender = store.accounts[targetKey];
  if (!defender || !defender.hunterState) {
    return res.status(404).json({ error: '対戦相手のプレイヤーが見つかりませんでした。' });
  }

  const fA = buildPvpFighter(challenger);
  const fB = buildPvpFighter(defender);
  let hpA = fA.maxHp;
  let hpB = fB.maxHp;
  const rounds: Array<{
    round: number;
    attackerName: string;
    defenderName: string;
    damage: number;
    isCrit: boolean;
    isDouble: boolean;
    attackerHp: number;
    defenderHp: number;
  }> = [];

  for (let r = 1; r <= 20 && hpA > 0 && hpB > 0; r++) {
    const order: Array<'A' | 'B'> = fA.spd >= fB.spd ? ['A', 'B'] : ['B', 'A'];
    for (const side of order) {
      if (hpA <= 0 || hpB <= 0) break;
      const atk = side === 'A' ? fA : fB;
      const def = side === 'A' ? fB : fA;
      const isCrit = Math.random() < 0.2;
      const isDouble = Math.random() < 0.14;
      let dmg = Math.max(8, Math.floor((atk.atk * (0.9 + Math.random() * 0.25)) - def.def * 0.35));
      if (isCrit) dmg = Math.floor(dmg * 1.55);
      if (isDouble) dmg = Math.floor(dmg * 1.4);

      if (side === 'A') {
        hpB = Math.max(0, hpB - dmg);
        rounds.push({ round: r, attackerName: atk.name, defenderName: def.name, damage: dmg, isCrit, isDouble, attackerHp: hpA, defenderHp: hpB });
      } else {
        hpA = Math.max(0, hpA - dmg);
        rounds.push({ round: r, attackerName: atk.name, defenderName: def.name, damage: dmg, isCrit, isDouble, attackerHp: hpB, defenderHp: hpA });
      }
    }
  }

  const challengerWon = hpA > hpB || (hpA === hpB && computeServerPowerScore(challenger.hunterState) >= computeServerPowerScore(defender.hunterState));
  const winner = challengerWon ? challenger : defender;
  const loser = challengerWon ? defender : challenger;

  const winnerPtsBefore = typeof winner.pvpPoints === 'number' ? winner.pvpPoints : 1000;
  const loserPtsBefore = typeof loser.pvpPoints === 'number' ? loser.pvpPoints : 1000;
  const rawTransfer = Math.max(15, Math.min(50, 25 + Math.floor((loserPtsBefore - winnerPtsBefore) / 25)));
  const pointsTransferred = Math.min(rawTransfer, loserPtsBefore);

  winner.pvpPoints = winnerPtsBefore + pointsTransferred;
  loser.pvpPoints = Math.max(0, loserPtsBefore - pointsTransferred);
  winner.pvpWins = (winner.pvpWins || 0) + 1;
  loser.pvpLosses = (loser.pvpLosses || 0) + 1;

  const logEntry: PvpLogEntry = {
    id: `pvp_${Date.now()}_${crypto.randomBytes(3).toString('hex')}`,
    challengerName: challenger.name,
    defenderName: defender.name,
    winnerName: winner.name,
    loserName: loser.name,
    pointsTransferred,
    challengerPointsAfter: challenger.pvpPoints || 0,
    defenderPointsAfter: defender.pvpPoints || 0,
    rounds: rounds.length > 0 ? rounds[rounds.length - 1].round : 1,
    timestamp: Date.now(),
  };

  store.pvpLogs.unshift(logEntry);
  if (store.pvpLogs.length > 50) store.pvpLogs = store.pvpLogs.slice(0, 50);
  saveStore();

  broadcast({ type: 'PVP_UPDATE', payload: { timestamp: Date.now() } });
  broadcast({ type: 'LEADERBOARD_UPDATE', payload: { ranking: buildTop50Ranking() } });

  res.json({
    ok: true,
    won: challengerWon,
    winnerName: winner.name,
    loserName: loser.name,
    pointsTransferred,
    myPointsAfter: challenger.pvpPoints || 0,
    opponentPointsAfter: defender.pvpPoints || 0,
    rounds,
    log: logEntry,
  });
});

// ==================== ASYNC PVP MANUAL BATTLE ROUTES ====================

const asyncPvpMatches = new Map<string, {
  matchId: string;
  challengerKey: string;
  defenderKey: string;
  createdAt: number;
}>();

app.post('/api/pvp/async/start', requireAuth, (req: AuthedRequest, res: Response) => {
  const challenger = req.account!;
  if (!challenger.hunterState) {
    return res.status(400).json({ error: '先にセーブデータを同期してください。' });
  }
  const rawTarget = typeof req.body?.targetName === 'string' ? req.body.targetName.trim() : '';
  const targetKey = normalizeName(rawTarget);
  if (!targetKey || targetKey === challenger.nameKey) {
    return res.status(400).json({ error: '自分自身には挑戦できません。' });
  }
  const defender = store.accounts[targetKey];
  if (!defender || !defender.hunterState) {
    return res.status(404).json({ error: '対戦相手のプレイヤーが見つかりませんでした。' });
  }

  const now = Date.now();
  for (const [id, m] of asyncPvpMatches.entries()) {
    if (now - m.createdAt > 15 * 60 * 1000) asyncPvpMatches.delete(id);
  }
  const matchId = `apvp_${now}_${crypto.randomBytes(4).toString('hex')}`;
  asyncPvpMatches.set(matchId, {
    matchId,
    challengerKey: challenger.nameKey,
    defenderKey: defender.nameKey,
    createdAt: now,
  });

  const fA = buildPvpFighter(challenger);
  const fB = buildPvpFighter(defender);
  const hsA = challenger.hunterState as any;
  const hsB = defender.hunterState as any;
  res.json({
    ok: true,
    matchId,
    me: {
      ...fA,
      avatarUrl: challenger.avatarUrl,
      partyCount: Array.isArray(hsA.activePartyIds) ? hsA.activePartyIds.length : 0,
      partyAtkBonus: Math.min(250, (Array.isArray(hsA.activePartyIds) ? hsA.activePartyIds.length : 0) * 45),
      uniqueSkillName: hsA.equippedUniqueSkill?.name || null,
    },
    opponent: {
      ...fB,
      avatarUrl: defender.avatarUrl,
      partyCount: Array.isArray(hsB.activePartyIds) ? hsB.activePartyIds.length : 0,
      uniqueSkillName: hsB.equippedUniqueSkill?.name || null,
    },
  });
});

app.post('/api/pvp/async/finish', requireAuth, (req: AuthedRequest, res: Response) => {
  const challenger = req.account!;
  const matchId = String(req.body?.matchId || '');
  const pending = asyncPvpMatches.get(matchId);
  if (!pending || pending.challengerKey !== challenger.nameKey) {
    return res.status(404).json({ error: '対戦セッションが見つかりません。' });
  }
  asyncPvpMatches.delete(matchId);

  const defender = store.accounts[pending.defenderKey];
  if (!defender) {
    return res.status(404).json({ error: '対戦相手データが見つかりません。' });
  }
  const challengerWon = Boolean(req.body?.won);
  const rounds = Math.max(1, Math.min(99, Number(req.body?.rounds) || 1));

  const winner = challengerWon ? challenger : defender;
  const loser = challengerWon ? defender : challenger;
  const winnerPtsBefore = typeof winner.pvpPoints === 'number' ? winner.pvpPoints : 1000;
  const loserPtsBefore = typeof loser.pvpPoints === 'number' ? loser.pvpPoints : 1000;
  const rawTransfer = Math.max(15, Math.min(50, 25 + Math.floor((loserPtsBefore - winnerPtsBefore) / 25)));
  const pointsTransferred = Math.min(rawTransfer, loserPtsBefore);

  winner.pvpPoints = winnerPtsBefore + pointsTransferred;
  loser.pvpPoints = Math.max(0, loserPtsBefore - pointsTransferred);
  winner.pvpWins = (winner.pvpWins || 0) + 1;
  loser.pvpLosses = (loser.pvpLosses || 0) + 1;

  const logEntry: PvpLogEntry = {
    id: `pvp_${Date.now()}_${crypto.randomBytes(3).toString('hex')}`,
    challengerName: challenger.name,
    defenderName: defender.name,
    winnerName: winner.name,
    loserName: loser.name,
    pointsTransferred,
    challengerPointsAfter: challenger.pvpPoints || 0,
    defenderPointsAfter: defender.pvpPoints || 0,
    rounds,
    timestamp: Date.now(),
  };

  store.pvpLogs.unshift(logEntry);
  if (store.pvpLogs.length > 50) store.pvpLogs = store.pvpLogs.slice(0, 50);
  saveStore();

  broadcast({ type: 'PVP_UPDATE', payload: { timestamp: Date.now() } });
  broadcast({ type: 'LEADERBOARD_UPDATE', payload: { ranking: buildTop50Ranking() } });

  res.json({
    ok: true,
    won: challengerWon,
    winnerName: winner.name,
    loserName: loser.name,
    pointsTransferred,
    myPointsAfter: challenger.pvpPoints || 0,
    opponentPointsAfter: defender.pvpPoints || 0,
    log: logEntry,
  });
});

// ==================== MAIL / DM / GOLD & GEMS TRANSFER ====================

function pushMail(recipientKey: string, mail: {
  type: 'DM' | 'TRANSFER_GOLD' | 'TRANSFER_GEMS' | 'SYSTEM';
  senderName: string;
  recipientName: string;
  subject: string;
  body: string;
  amount?: number;
  claimed?: boolean;
}) {
  if (!store.mail[recipientKey]) store.mail[recipientKey] = [];
  const entry = {
    id: `mail_${Date.now()}_${crypto.randomBytes(4).toString('hex')}`,
    ...mail,
    claimed: Boolean(mail.claimed),
    read: false,
    createdAt: Date.now(),
  };
  store.mail[recipientKey].unshift(entry);
  if (store.mail[recipientKey].length > 100) {
    store.mail[recipientKey] = store.mail[recipientKey].slice(0, 100);
  }
  saveStore();
  broadcast({
    type: 'MAIL_UPDATE',
    payload: { recipientName: mail.recipientName, senderName: mail.senderName, mailType: mail.type, timestamp: Date.now() },
  });
  return entry;
}

app.get('/api/mail', requireAuth, (req: AuthedRequest, res: Response) => {
  const me = req.account!;
  const items = store.mail[me.nameKey] || [];
  const unreadCount = items.filter(m => !m.read).length;
  const unclaimedCount = items.filter(m => (m.type === 'TRANSFER_GOLD' || m.type === 'TRANSFER_GEMS') && !m.claimed).length;
  res.json({
    mails: items,
    unreadCount,
    unclaimedCount,
    badgeCount: items.filter(m => !m.read || ((m.type === 'TRANSFER_GOLD' || m.type === 'TRANSFER_GEMS') && !m.claimed)).length,
  });
});

app.post('/api/mail/dm', requireAuth, (req: AuthedRequest, res: Response) => {
  const sender = req.account!;
  const rawRecipient = typeof req.body?.recipientName === 'string' ? req.body.recipientName.trim() : '';
  const body = typeof req.body?.body === 'string' ? req.body.body.trim().slice(0, 500) : '';
  const subject = typeof req.body?.subject === 'string' && req.body.subject.trim()
    ? req.body.subject.trim().slice(0, 60)
    : `${sender.name} からのDM`;
  if (!rawRecipient || !body) {
    return res.status(400).json({ error: '宛先とメッセージを入力してください。' });
  }
  const targetKey = normalizeName(rawRecipient);
  if (targetKey === sender.nameKey) {
    return res.status(400).json({ error: '自分自身には送信できません。' });
  }
  const recipient = store.accounts[targetKey];
  if (!recipient) {
    return res.status(404).json({ error: `アカウント「${rawRecipient}」が見つかりません。` });
  }
  const mail = pushMail(targetKey, {
    type: 'DM',
    senderName: sender.name,
    recipientName: recipient.name,
    subject,
    body,
    claimed: true,
  });
  res.json({ ok: true, mail });
});

app.post('/api/mail/transfer', requireAuth, (req: AuthedRequest, res: Response) => {
  const sender = req.account!;
  if (!sender.hunterState) {
    return res.status(400).json({ error: '先にセーブデータを同期してください。' });
  }
  const rawRecipient = typeof req.body?.recipientName === 'string' ? req.body.recipientName.trim() : '';
  const currency = req.body?.currency === 'GEMS' ? 'GEMS' : 'GOLD';
  const amount = Math.floor(Number(req.body?.amount) || 0);
  const note = typeof req.body?.body === 'string' ? req.body.body.trim().slice(0, 300) : '';

  if (!rawRecipient || amount <= 0) {
    return res.status(400).json({ error: '宛先アカウント名と1以上の金額を入力してください。' });
  }
  const targetKey = normalizeName(rawRecipient);
  if (targetKey === sender.nameKey) {
    return res.status(400).json({ error: '自分自身には譲渡できません。' });
  }
  const recipient = store.accounts[targetKey];
  if (!recipient) {
    return res.status(404).json({ error: `アカウント「${rawRecipient}」が見つかりません。` });
  }

  const state = sender.hunterState as Record<string, any>;
  if (currency === 'GOLD') {
    const curGold = Number(state.gold) || 0;
    if (curGold < amount) return res.status(400).json({ error: 'ゴールドが不足しています。' });
    state.gold = curGold - amount;
  } else {
    const curGems = Number(state.gems) || 0;
    if (curGems < amount) return res.status(400).json({ error: '竜晶石が不足しています。' });
    state.gems = curGems - amount;
  }
  sender.updatedAt = Date.now();
  const unit = currency === 'GOLD' ? 'G' : '竜晶石';
  const mail = pushMail(targetKey, {
    type: currency === 'GOLD' ? 'TRANSFER_GOLD' : 'TRANSFER_GEMS',
    senderName: sender.name,
    recipientName: recipient.name,
    subject: `${sender.name} から ${amount.toLocaleString()} ${unit} の譲渡`,
    body: note || `${sender.name} さんから ${amount.toLocaleString()} ${unit} が届きました！`,
    amount,
    claimed: false,
  });
  res.json({ ok: true, mail, hunterState: sender.hunterState });
});

app.post('/api/mail/claim/:id', requireAuth, (req: AuthedRequest, res: Response) => {
  const me = req.account!;
  if (!me.hunterState) return res.status(400).json({ error: 'セーブデータがありません。' });
  const list = store.mail[me.nameKey] || [];
  const mail = list.find(m => m.id === req.params.id);
  if (!mail) return res.status(404).json({ error: 'メールが見つかりません。' });
  if (mail.claimed || (mail.type !== 'TRANSFER_GOLD' && mail.type !== 'TRANSFER_GEMS')) {
    return res.status(400).json({ error: 'このメールはすでに受取済か、譲渡メールではありません。' });
  }
  const amount = Math.max(0, Math.floor(Number(mail.amount) || 0));
  const state = me.hunterState as Record<string, any>;
  if (mail.type === 'TRANSFER_GOLD') {
    state.gold = (Number(state.gold) || 0) + amount;
  } else {
    state.gems = (Number(state.gems) || 0) + amount;
  }
  mail.claimed = true;
  mail.read = true;
  me.updatedAt = Date.now();
  saveStore();
  broadcast({ type: 'MAIL_UPDATE', payload: { recipientName: me.name, timestamp: Date.now() } });
  res.json({ ok: true, mail, hunterState: me.hunterState });
});

app.post('/api/mail/read', requireAuth, (req: AuthedRequest, res: Response) => {
  const me = req.account!;
  const list = store.mail[me.nameKey] || [];
  const targetId = typeof req.body?.id === 'string' ? req.body.id : '';
  list.forEach(m => {
    if (!targetId || m.id === targetId) m.read = true;
  });
  saveStore();
  res.json({ ok: true });
});

app.delete('/api/mail/:id', requireAuth, (req: AuthedRequest, res: Response) => {
  const me = req.account!;
  const list = store.mail[me.nameKey] || [];
  const target = list.find(m => m.id === req.params.id);
  if (!target) return res.status(404).json({ error: 'メールが見つかりません。' });
  if ((target.type === 'TRANSFER_GOLD' || target.type === 'TRANSFER_GEMS') && !target.claimed) {
    return res.status(400).json({ error: '未受取の譲渡メールは削除できません。先に受け取ってください。' });
  }
  store.mail[me.nameKey] = list.filter(m => m.id !== req.params.id);
  saveStore();
  res.json({ ok: true });
});

// ==================== SHARED 10-MIN MONSTER ARENA (LIVE ODDS) ====================

function computeArenaPool(roundId: number): ArenaPoolState {
  const bets = store.arenaBets[String(roundId)] || [];
  const goldBySlot: [number, number, number, number] = [0, 0, 0, 0];
  const gemsBySlot: [number, number, number, number] = [0, 0, 0, 0];
  const names = new Set<string>();
  for (const b of bets) {
    if (b.slot >= 0 && b.slot < 4) {
      if (b.currency === 'GOLD') goldBySlot[b.slot] += b.amount;
      else gemsBySlot[b.slot] += b.amount;
      names.add(b.bettorName);
    }
  }
  return { goldBySlot, gemsBySlot, totalBettors: names.size };
}

function settlePreviousArenaRounds(currentRoundId: number) {
  let settledAny = false;
  for (const key of Object.keys(store.arenaBets)) {
    const rId = Number(key);
    if (!Number.isFinite(rId) || rId >= currentRoundId) continue;
    const bets = store.arenaBets[key] || [];
    if (bets.length > 0) {
      const fighters = generateSharedArenaFighters(rId);
      const pool = computeArenaPool(rId);
      const finalOdds = computeLiveArenaOdds(fighters, pool);
      const plan = buildSharedArenaTournament(rId, fighters);
      const champSlot = plan.championSlot;
      const champName = fighters[champSlot].name;

      for (const bet of bets) {
        if (bet.slot !== champSlot) continue;
        const payout = Math.floor(bet.amount * finalOdds[champSlot]);
        const accKey = normalizeName(bet.bettorName);
        if (store.accounts[accKey]) {
          pushMail(accKey, {
            type: bet.currency === 'GOLD' ? 'TRANSFER_GOLD' : 'TRANSFER_GEMS',
            senderName: '竜都カジノ闘技場',
            recipientName: store.accounts[accKey].name,
            subject: `闘技場的中！優勝「${champName}」払戻`,
            body: `モンスター闘技場で ${champName} が優勝しました！最終オッズ ×${finalOdds[champSlot]} の払戻を受け取ってください。`,
            amount: payout,
            claimed: false,
          });
        }
      }
      store.lastArenaRound = {
        roundId: rId,
        championSlot: champSlot,
        championName: champName,
        fighters,
        finishedAt: Date.now(),
      };
      settledAny = true;
    }
    delete store.arenaBets[key];
  }
  if (settledAny) {
    saveStore();
    broadcast({ type: 'ARENA_UPDATE', payload: buildArenaPayload() });
  }
}

function buildArenaPayload(bettorName?: string) {
  const now = Date.now();
  const roundId = getCurrentArenaRoundId(now);
  const fighters = generateSharedArenaFighters(roundId);
  const pools = computeArenaPool(roundId);
  const liveOdds = computeLiveArenaOdds(fighters, pools);
  const allBets = store.arenaBets[String(roundId)] || [];
  const myBets = bettorName ? allBets.filter(b => b.bettorName === bettorName) : [];
  return {
    roundId,
    startsAt: roundId * ARENA_ROUND_MS,
    bettingEndsAt: (roundId + 1) * ARENA_ROUND_MS,
    serverNow: now,
    fighters,
    pools,
    liveOdds,
    myBets,
    lastRound: store.lastArenaRound || null,
  };
}

app.get('/api/casino/arena', (req: Request, res: Response) => {
  const now = Date.now();
  const roundId = getCurrentArenaRoundId(now);
  settlePreviousArenaRounds(roundId);
  const bettorName = typeof req.query.name === 'string' ? req.query.name.trim() : undefined;
  res.json(buildArenaPayload(bettorName));
});

app.post('/api/casino/arena/bet', (req: Request, res: Response) => {
  const now = Date.now();
  const roundId = getCurrentArenaRoundId(now);
  settlePreviousArenaRounds(roundId);

  const slot = Math.floor(Number(req.body?.slot));
  const currency = req.body?.currency === 'GEMS' ? 'GEMS' : 'GOLD';
  const amount = Math.floor(Number(req.body?.amount) || 0);
  const bettorName = typeof req.body?.bettorName === 'string' && req.body.bettorName.trim()
    ? req.body.bettorName.trim().slice(0, 24)
    : 'ゲスト狩人';

  if (slot < 0 || slot > 3 || amount <= 0) {
    return res.status(400).json({ error: '有効な出走モンスターとベット額を指定してください。' });
  }

  const key = String(roundId);
  if (!store.arenaBets[key]) store.arenaBets[key] = [];

  const fighters = generateSharedArenaFighters(roundId);
  const prevPool = computeArenaPool(roundId);
  const prevOdds = computeLiveArenaOdds(fighters, prevPool);

  const entry: ArenaBetEntry = {
    id: `abet_${now}_${crypto.randomBytes(3).toString('hex')}`,
    roundId,
    bettorName,
    slot,
    currency,
    amount,
    oddsAtBet: prevOdds[slot],
    createdAt: now,
  };
  store.arenaBets[key].push(entry);
  saveStore();

  const payload = buildArenaPayload(bettorName);
  // Real-time live odds push to all players!
  broadcast({ type: 'ARENA_UPDATE', payload: buildArenaPayload() });
  res.json({ ok: true, bet: entry, arena: payload });
});

// ==================== SHARED WORLD BOSS RAID (30m ACTIVE / 10m COOLDOWN) ====================

function ensureWorldRaidCycle(now = Date.now()): { record: WorldRaidRecord; phase: 'ACTIVE' | 'COOLDOWN'; phaseStartedAt: number; phaseEndsAt: number; changed: boolean } {
  const cycleId = Math.floor(now / RAID_CYCLE_MS);
  const cycleStart = cycleId * RAID_CYCLE_MS;
  const elapsed = now - cycleStart;
  const phase: 'ACTIVE' | 'COOLDOWN' = elapsed < RAID_ACTIVE_MS ? 'ACTIVE' : 'COOLDOWN';
  const phaseStartedAt = phase === 'ACTIVE' ? cycleStart : cycleStart + RAID_ACTIVE_MS;
  const phaseEndsAt = phase === 'ACTIVE' ? cycleStart + RAID_ACTIVE_MS : cycleStart + RAID_CYCLE_MS;
  let changed = false;

  if (!store.worldRaid || store.worldRaid.cycleId !== cycleId) {
    let lastWinner: WorldRaidRecord['lastRoundWinner'] = store.worldRaid?.lastRoundWinner || null;
    if (store.worldRaid) {
      const sorted = Object.values(store.worldRaid.contributors || {}).sort((a, b) => b.damage - a.damage);
      const totalDmg = sorted.reduce((s, c) => s + (Number(c.damage) || 0), 0);
      lastWinner = {
        cycleId: store.worldRaid.cycleId,
        bossName: store.worldRaid.bossName,
        defeated: Boolean(store.worldRaid.defeated),
        topContributor: sorted[0]?.name || null,
        topDamage: sorted[0]?.damage || 0,
        totalDamage: totalDmg,
      };
    }
    store.worldRaid = createWorldRaidForCycle(cycleId, lastWinner);
    changed = true;
    saveStore();
  }

  return { record: store.worldRaid, phase, phaseStartedAt, phaseEndsAt, changed };
}

function buildWorldRaidPayload(viewerKey?: string) {
  const now = Date.now();
  const { record, phase, phaseStartedAt, phaseEndsAt } = ensureWorldRaidCycle(now);
  const contributors = Object.values(record.contributors || {})
    .sort((a, b) => b.damage - a.damage || b.hits - a.hits)
    .slice(0, 50);
  const totalDamage = Object.values(record.contributors || {}).reduce((s, c) => s + (Number(c.damage) || 0), 0);
  const mine = viewerKey ? record.contributors[viewerKey] : undefined;

  return {
    cycleId: record.cycleId,
    phase,
    phaseStartedAt,
    phaseEndsAt,
    remainingMs: Math.max(0, phaseEndsAt - now),
    serverNow: now,
    boss: {
      name: record.bossName,
      title: String(record.bossTitle || '').replace(/防御貫通/g, 'ATK '),
      maxHp: record.maxHp,
      hp: Math.max(0, record.hp),
      atk: RAID_BOSS_ATK_PIERCE,
      def: RAID_BOSS_DEF,
      element: record.bossElement,
      rarity: 'INFINITY' as const,
    },
    defeated: Boolean(record.defeated),
    defeatedAt: record.defeatedAt || null,
    totalDamage,
    contributors,
    myDamage: mine?.damage || 0,
    myHits: mine?.hits || 0,
    myClaimed: Boolean(viewerKey && record.claimedKeys.includes(viewerKey)),
    lastRoundWinner: record.lastRoundWinner || null,
  };
}

function getOptionalAuthAccount(req: Request): AccountRecord | undefined {
  const authHeader = req.headers.authorization || '';
  const match = authHeader.match(/^Bearer\s+(.+)$/i);
  if (!match) return undefined;
  const sess = sessions.get(match[1].trim());
  if (!sess || sess.expiresAt < Date.now()) return undefined;
  return store.accounts[sess.nameKey];
}

app.get('/api/raid', (req: Request, res: Response) => {
  const viewer = getOptionalAuthAccount(req);
  res.json({ raid: buildWorldRaidPayload(viewer?.nameKey) });
});

app.post('/api/raid/attack', requireAuth, (req: AuthedRequest, res: Response) => {
  const account = req.account!;
  const now = Date.now();
  const { record, phase } = ensureWorldRaidCycle(now);

  if (phase !== 'ACTIVE') {
    return res.status(400).json({ error: '現在はインターバル休止中です。次回のボス出現をお待ちください。' });
  }
  if (record.defeated || record.hp <= 0) {
    return res.status(400).json({ error: 'この回のワールドボスは既に討伐されました！報酬を受け取ってください。' });
  }

  const rawRequested = Math.floor(Number(req.body?.damage) || 0);
  const power = account.hunterState ? computeServerPowerScore(account.hunterState) : 500;
  // Server-bounded validation to prevent spoofed one-shot packets while preserving player strength scaling
  const maxAllowedHit = Math.max(5000, Math.min(250_000, Math.floor(power * 1.35 + 15000)));
  const appliedDamage = Math.max(1, Math.min(maxAllowedHit, rawRequested, record.hp));

  record.hp = Math.max(0, record.hp - appliedDamage);
  const existing = record.contributors[account.nameKey];
  if (existing) {
    existing.name = account.name;
    existing.avatarUrl = account.avatarUrl || '';
    existing.damage += appliedDamage;
    existing.hits += 1;
    existing.updatedAt = now;
  } else {
    record.contributors[account.nameKey] = {
      name: account.name,
      nameKey: account.nameKey,
      avatarUrl: account.avatarUrl || '',
      damage: appliedDamage,
      hits: 1,
      updatedAt: now,
    };
  }

  let justDefeated = false;
  if (record.hp <= 0 && !record.defeated) {
    record.defeated = true;
    record.defeatedAt = now;
    justDefeated = true;
    const top = Object.values(record.contributors).sort((a, b) => b.damage - a.damage)[0];
    postBlessingMessage(
      `【ワールドレイド討伐達成！】「${record.bossName}」を全ハンターで撃破しました！最大貢献者: 「${top?.name || account.name}」様（累計 ${top?.damage.toLocaleString() || appliedDamage.toLocaleString()} ダメージ）！全員報酬を受取可能です！`
    );
  }

  saveStore();
  broadcast({ type: 'RAID_UPDATE', payload: buildWorldRaidPayload() });
  res.json({
    ok: true,
    appliedDamage,
    bossPiercingDmg: RAID_BOSS_ATK_PIERCE,
    justDefeated,
    raid: buildWorldRaidPayload(account.nameKey),
  });
});

app.post('/api/raid/claim', requireAuth, (req: AuthedRequest, res: Response) => {
  const account = req.account!;
  if (!account.hunterState) {
    return res.status(400).json({ error: '先にセーブデータを同期してください。' });
  }
  const { record, phase } = ensureWorldRaidCycle(Date.now());
  const mine = record.contributors[account.nameKey];
  if (!mine || mine.damage <= 0) {
    return res.status(400).json({ error: 'まだこのレイドに参加（攻撃）していません。' });
  }
  if (!record.defeated && phase === 'ACTIVE') {
    return res.status(400).json({ error: '討伐達成後、または30分の出現時間終了後に報酬を受け取れます。' });
  }
  if (record.claimedKeys.includes(account.nameKey)) {
    return res.status(400).json({ error: 'この回のレイド報酬は既に受け取り済みです。' });
  }

  const sorted = Object.values(record.contributors).sort((a, b) => b.damage - a.damage);
  const rank = sorted.findIndex(c => c.nameKey === account.nameKey) + 1;

  let rewardGold = 15000;
  let rewardGems = 500;
  if (record.defeated) {
    rewardGold += 50000;
    rewardGems += 2000;
  }
  if (rank === 1) {
    rewardGold += 100000;
    rewardGems += 5000;
  } else if (rank === 2) {
    rewardGold += 60000;
    rewardGems += 3000;
  } else if (rank === 3) {
    rewardGold += 40000;
    rewardGems += 2000;
  } else if (rank <= 10) {
    rewardGold += 20000;
    rewardGems += 1000;
  }

  record.claimedKeys.push(account.nameKey);
  account.hunterState.gold = (Number(account.hunterState.gold) || 0) + rewardGold;
  account.hunterState.gems = (Number(account.hunterState.gems) || 0) + rewardGems;
  account.updatedAt = Date.now();
  saveStore();

  res.json({
    ok: true,
    rank,
    defeated: record.defeated,
    rewardGold,
    rewardGems,
    hunterState: account.hunterState,
    raid: buildWorldRaidPayload(account.nameKey),
  });
});

setInterval(() => {
  const { changed } = ensureWorldRaidCycle(Date.now());
  if (changed) {
    broadcast({ type: 'RAID_UPDATE', payload: buildWorldRaidPayload() });
  }
}, 15_000);

// ==================== MARKETPLACE ROUTES ====================

app.get('/api/market', (_req: Request, res: Response) => {
  res.json({
    listings: store.market.map(publicListing),
  });
});

app.post('/api/market/list', requireAuth, (req: AuthedRequest, res: Response) => {
  const account = req.account!;
  const { itemType, itemId, currency, price, quantity } = req.body || {};

  if (
    itemType !== 'WEAPON' &&
    itemType !== 'ARMOR' &&
    itemType !== 'SKILL' &&
    itemType !== 'MONSTER' &&
    itemType !== 'UNIQUE_SKILL' &&
    itemType !== 'MATERIAL' &&
    itemType !== 'FOOD'
  ) {
    return res.status(400).json({ error: '出品できるのは武器・防具・技・魔物・固有スキル・素材・料理のみです。' });
  }
  if (typeof itemId !== 'string' || !itemId) {
    return res.status(400).json({ error: 'アイテムが選択されていません。' });
  }
  if (currency !== 'GOLD' && currency !== 'GEMS') {
    return res.status(400).json({ error: '通貨はゴールドまたは竜晶石を選択してください。' });
  }
  const numPrice = Math.floor(Number(price));
  if (!Number.isFinite(numPrice) || numPrice < 1 || numPrice > 9999999) {
    return res.status(400).json({ error: '価格は1〜9,999,999の整数で指定してください。' });
  }

  const state = account.hunterState;
  if (!state) {
    return res.status(400).json({ error: '先にセーブデータを同期してください。' });
  }

  let itemData: any = null;
  let listingQty: number | undefined = undefined;

  if (itemType === 'WEAPON') {
    const owned: any[] = Array.isArray(state.ownedWeapons) ? state.ownedWeapons : [];
    const idx = owned.findIndex(w => w.id === itemId);
    if (idx === -1) return res.status(404).json({ error: '指定された武器を所持していません。' });
    if (state.equippedWeapon?.id === itemId || state.subWeapon?.id === itemId) {
      return res.status(400).json({ error: '現在装備中の武器は出品できません。先に装備を外してください。' });
    }
    const isEquippedByPet = (state.recruitedMonsters || []).some((m: any) => m.equippedWeapon?.id === itemId);
    if (isEquippedByPet) {
      return res.status(400).json({ error: 'オトモ魔物が装備中の武器は出品できません。' });
    }
    itemData = owned[idx];
    state.ownedWeapons = owned.filter((_, i) => i !== idx);
  } else if (itemType === 'ARMOR') {
    const owned: any[] = Array.isArray(state.ownedArmors) ? state.ownedArmors : [];
    const idx = owned.findIndex(a => a.id === itemId);
    if (idx === -1) return res.status(404).json({ error: '指定された防具を所持していません。' });
    if (state.equippedArmor?.id === itemId) {
      return res.status(400).json({ error: '現在装備中の防具は出品できません。先に装備を外してください。' });
    }
    const isEquippedByPet = (state.recruitedMonsters || []).some((m: any) => m.equippedArmor?.id === itemId);
    if (isEquippedByPet) {
      return res.status(400).json({ error: 'オトモ魔物が装備中の防具は出品できません。' });
    }
    itemData = owned[idx];
    state.ownedArmors = owned.filter((_, i) => i !== idx);
  } else if (itemType === 'SKILL') {
    const owned: any[] = Array.isArray(state.ownedSkills) ? state.ownedSkills : [];
    const idx = owned.findIndex(s => s.id === itemId);
    if (idx === -1) return res.status(404).json({ error: '指定された技を所持していません。' });
    itemData = owned[idx];
    state.ownedSkills = owned.filter((_, i) => i !== idx);
    state.equippedSkills = (state.equippedSkills || []).filter((s: any) => s.id !== itemId);
  } else if (itemType === 'UNIQUE_SKILL') {
    const owned: any[] = Array.isArray(state.ownedUniqueSkills) ? state.ownedUniqueSkills : [];
    const idx = owned.findIndex(s => s.id === itemId);
    if (idx === -1) return res.status(404).json({ error: '指定された固有スキルを所持していません。' });
    itemData = owned[idx];
    state.ownedUniqueSkills = owned.filter((_, i) => i !== idx);
    if (state.equippedUniqueSkill?.id === itemId) {
      state.equippedUniqueSkill = state.ownedUniqueSkills[0] || null;
    }
  } else if (itemType === 'MATERIAL' || itemType === 'FOOD') {
    const inv: any[] = Array.isArray(state.inventory) ? state.inventory : [];
    const idx = inv.findIndex(it => it.id === itemId);
    if (idx === -1) return res.status(404).json({ error: itemType === 'FOOD' ? '指定された料理を所持していません。' : '指定された素材を所持していません。' });
    const targetItem = inv[idx];
    const reqQty = Math.floor(Number(quantity) || 1);
    if (!Number.isFinite(reqQty) || reqQty < 1 || reqQty > (Number(targetItem.count) || 0)) {
      return res.status(400).json({ error: '出品個数は所持数以内の1以上で指定してください。' });
    }
    itemData = { ...targetItem, count: reqQty };
    listingQty = reqQty;
    const remaining = (Number(targetItem.count) || 0) - reqQty;
    if (remaining <= 0) {
      state.inventory = inv.filter((_, i) => i !== idx);
    } else {
      state.inventory = inv.map((it, i) => (i === idx ? { ...it, count: remaining } : it));
    }
  } else if (itemType === 'MONSTER') {
    const owned: any[] = Array.isArray(state.recruitedMonsters) ? state.recruitedMonsters : [];
    const idx = owned.findIndex(m => m.id === itemId);
    if (idx === -1) return res.status(404).json({ error: '指定された魔物を所持していません。' });
    const targetMon = owned[idx];
    if (targetMon.equippedWeapon || targetMon.equippedArmor) {
      return res.status(400).json({ error: '魔物が装備中の武器・防具を外してから出品してください。' });
    }
    itemData = targetMon;
    state.recruitedMonsters = owned.filter((_, i) => i !== idx);
    state.activePartyIds = (state.activePartyIds || []).filter((id: string) => id !== itemId);
  }

  const listing: MarketListing = {
    id: `mkt_${Date.now()}_${crypto.randomBytes(4).toString('hex')}`,
    sellerName: account.name,
    sellerKey: account.nameKey,
    itemType,
    itemData,
    quantity: listingQty,
    currency,
    price: numPrice,
    createdAt: Date.now(),
  };

  store.market.unshift(listing);
  account.updatedAt = Date.now();
  saveStore();

  broadcast({
    type: 'MARKET_UPDATE',
    payload: { listings: store.market.map(publicListing) },
  });

  res.status(201).json({
    listing: publicListing(listing),
    hunterState: account.hunterState,
  });
});

app.post('/api/market/buy/:id', requireAuth, (req: AuthedRequest, res: Response) => {
  const buyer = req.account!;
  const listingId = req.params.id;
  const idx = store.market.findIndex(l => l.id === listingId);
  if (idx === -1) {
    return res.status(404).json({ error: 'この出品はすでに売却または取り下げられています。' });
  }

  const listing = store.market[idx];
  if (listing.sellerKey === buyer.nameKey) {
    return res.status(400).json({ error: '自分の出品は購入できません。' });
  }

  const state = buyer.hunterState;
  if (!state) {
    return res.status(400).json({ error: 'セーブデータが読み込まれていません。' });
  }

  flushPendingPayouts(buyer);

  if (listing.currency === 'GOLD') {
    if ((Number(state.gold) || 0) < listing.price) {
      return res.status(400).json({ error: 'ゴールドが不足しています。' });
    }
    state.gold = Number(state.gold) - listing.price;
  } else {
    if ((Number(state.gems) || 0) < listing.price) {
      return res.status(400).json({ error: '竜晶石が不足しています。' });
    }
    state.gems = Number(state.gems) - listing.price;
  }

  const uniqueItem = {
    ...listing.itemData,
    id: `${listing.itemData.id}_t_${Date.now()}_${crypto.randomBytes(2).toString('hex')}`,
  };

  if (listing.itemType === 'WEAPON') {
    state.ownedWeapons = [...(state.ownedWeapons || []), uniqueItem];
  } else if (listing.itemType === 'ARMOR') {
    state.ownedArmors = [...(state.ownedArmors || []), uniqueItem];
  } else if (listing.itemType === 'SKILL') {
    state.ownedSkills = [...(state.ownedSkills || []), uniqueItem];
  } else if (listing.itemType === 'UNIQUE_SKILL') {
    state.ownedUniqueSkills = [...(state.ownedUniqueSkills || []), uniqueItem];
    if (!state.equippedUniqueSkill) {
      state.equippedUniqueSkill = uniqueItem;
    }
  } else if (listing.itemType === 'MATERIAL' || listing.itemType === 'FOOD') {
    const qty = Math.max(1, Number(listing.quantity || listing.itemData.count || 1));
    const inv: any[] = Array.isArray(state.inventory) ? [...state.inventory] : [];
    const existingIdx = inv.findIndex(it => it.name === listing.itemData.name);
    if (existingIdx >= 0) {
      inv[existingIdx] = {
        ...inv[existingIdx],
        count: (Number(inv[existingIdx].count) || 0) + qty,
      };
    } else {
      inv.push({ ...uniqueItem, count: qty });
    }
    state.inventory = inv;
  } else if (listing.itemType === 'MONSTER') {
    state.recruitedMonsters = [...(state.recruitedMonsters || []), uniqueItem];
  }

  const seller = store.accounts[listing.sellerKey];
  if (seller) {
    if (listing.currency === 'GOLD') {
      seller.pendingGold = (seller.pendingGold || 0) + listing.price;
    } else {
      seller.pendingGems = (seller.pendingGems || 0) + listing.price;
    }
    seller.updatedAt = Date.now();
  }

  store.market.splice(idx, 1);
  buyer.updatedAt = Date.now();
  saveStore();

  const qtyText = (listing.itemType === 'MATERIAL' || listing.itemType === 'FOOD') && (listing.quantity || 1) > 1 ? `×${listing.quantity}` : '';
  const saleMsg: ChatMessage = {
    id: `msg_mkt_${Date.now()}`,
    senderName: 'マーケット報知',
    senderHr: 99,
    text: `「${listing.sellerName}」が出品した「${listing.itemData.name}${qtyText}」が ${listing.price.toLocaleString()} ${listing.currency === 'GOLD' ? 'G' : '竜晶石'} で成立しました！`,
    timestamp: Date.now(),
    isSystem: true,
    source: 'CHAT',
    room: 'ALL',
  };
  store.messages.push(saleMsg);
  store.messages = trimServerMessages(store.messages);
  saveStore();

  broadcast({
    type: 'MARKET_UPDATE',
    payload: { listings: store.market.map(publicListing) },
  });
  broadcast({
    type: 'NEW_CHAT_MESSAGE',
    payload: saleMsg,
  });

  res.json({
    ok: true,
    boughtItem: uniqueItem,
    hunterState: buyer.hunterState,
  });
});

app.delete('/api/market/:id', requireAuth, (req: AuthedRequest, res: Response) => {
  const account = req.account!;
  const listingId = req.params.id;
  const idx = store.market.findIndex(l => l.id === listingId);
  if (idx === -1) {
    return res.status(404).json({ error: '出品が見つかりません。' });
  }
  const listing = store.market[idx];
  if (listing.sellerKey !== account.nameKey) {
    return res.status(403).json({ error: '他のプレイヤーの出品は取り下げできません。' });
  }

  const state = account.hunterState;
  if (state) {
    if (listing.itemType === 'WEAPON') {
      state.ownedWeapons = [...(state.ownedWeapons || []), listing.itemData];
    } else if (listing.itemType === 'ARMOR') {
      state.ownedArmors = [...(state.ownedArmors || []), listing.itemData];
    } else if (listing.itemType === 'SKILL') {
      state.ownedSkills = [...(state.ownedSkills || []), listing.itemData];
    } else if (listing.itemType === 'UNIQUE_SKILL') {
      state.ownedUniqueSkills = [...(state.ownedUniqueSkills || []), listing.itemData];
    } else if (listing.itemType === 'MATERIAL' || listing.itemType === 'FOOD') {
      const qty = Math.max(1, Number(listing.quantity || listing.itemData.count || 1));
      const inv: any[] = Array.isArray(state.inventory) ? [...state.inventory] : [];
      const existingIdx = inv.findIndex(it => it.name === listing.itemData.name);
      if (existingIdx >= 0) {
        inv[existingIdx] = { ...inv[existingIdx], count: (Number(inv[existingIdx].count) || 0) + qty };
      } else {
        inv.push({ ...listing.itemData, count: qty });
      }
      state.inventory = inv;
    } else if (listing.itemType === 'MONSTER') {
      state.recruitedMonsters = [...(state.recruitedMonsters || []), listing.itemData];
    }
  }

  store.market.splice(idx, 1);
  account.updatedAt = Date.now();
  saveStore();

  broadcast({
    type: 'MARKET_UPDATE',
    payload: { listings: store.market.map(publicListing) },
  });

  res.json({
    ok: true,
    hunterState: account.hunterState,
  });
});

// ==================== GUILD SYSTEM ROUTES ====================

const GUILD_MAX_MEMBERS = 20;
const ALLOWED_EMBLEM_COLORS = new Set(['amber', 'cyan', 'rose', 'emerald', 'violet', 'indigo']);

function computeGuildTotalPower(g: GuildRecord): number {
  return g.members.reduce((sum, m) => {
    const acc = store.accounts[m.nameKey];
    if (!acc || !acc.hunterState) return sum;
    return sum + computeServerPowerScore(acc.hunterState);
  }, 0);
}

function computeMemberKills(hunterState: any): number {
  if (!hunterState || typeof hunterState !== 'object') return 0;
  const rawKills = Number(hunterState.totalKills) || 0;
  const clearedLen = Array.isArray(hunterState.clearedQuestIds) ? hunterState.clearedQuestIds.length : 0;
  return Math.max(0, Math.floor(Math.max(rawKills, clearedLen)));
}

function computeGuildTotalKills(g: GuildRecord): number {
  return g.members.reduce((sum, m) => {
    const acc = store.accounts[m.nameKey];
    if (!acc || !acc.hunterState) return sum;
    return sum + computeMemberKills(acc.hunterState);
  }, 0);
}

function summarizeGuild(g: GuildRecord) {
  const leader = store.accounts[g.leaderKey];
  return {
    id: g.id,
    name: g.name,
    tag: g.tag,
    emblemColor: g.emblemColor,
    description: g.description,
    leaderName: leader?.name || '不明',
    leaderKey: g.leaderKey,
    memberCount: g.members.length,
    maxMembers: GUILD_MAX_MEMBERS,
    totalPower: computeGuildTotalPower(g),
    totalKills: computeGuildTotalKills(g),
    wins: g.wins,
    losses: g.losses,
    points: g.points,
    createdAt: g.createdAt,
  };
}

function detailGuild(g: GuildRecord) {
  const members = g.members
    .map(m => {
      const acc = store.accounts[m.nameKey];
      if (!acc) return null;
      const s = acc.hunterState || {};
      return {
        name: acc.name,
        nameKey: acc.nameKey,
        avatarUrl: acc.avatarUrl || '',
        level: Math.max(1, Number(s.level) || 1),
        hr: Math.max(1, Number(s.hr) || 1),
        jobName: JOB_LABELS[String(s.currentJobId || 'WARRIOR')] || '戦士',
        powerScore: computeServerPowerScore(s),
        totalKills: computeMemberKills(s),
        role: m.role,
        joinedAt: m.joinedAt,
      };
    })
    .filter(Boolean)
    .sort((a: any, b: any) => (a.role === 'LEADER' ? -1 : b.role === 'LEADER' ? 1 : b.totalKills - a.totalKills || b.powerScore - a.powerScore));

  return {
    ...summarizeGuild(g),
    members,
    messages: g.messages.slice(-100),
    battleLogs: [],
  };
}

function findGuildByMember(nameKey: string): GuildRecord | undefined {
  return store.guilds.find(g => g.members.some(m => m.nameKey === nameKey));
}

function buildGuildOverview(meKey: string | null) {
  const myGuildRec = meKey ? findGuildByMember(meKey) : undefined;
  const guilds = [...store.guilds]
    .map(summarizeGuild)
    .sort((a, b) => b.totalKills - a.totalKills || b.totalPower - a.totalPower);
  return {
    myGuild: myGuildRec ? detailGuild(myGuildRec) : null,
    guilds,
    battleLogs: [],
  };
}

app.get('/api/guilds', (req: Request, res: Response) => {
  const authHeader = req.headers.authorization || '';
  const match = authHeader.match(/^Bearer\s+(.+)$/i);
  let meKey: string | null = null;
  if (match) {
    const sess = sessions.get(match[1].trim());
    if (sess && sess.expiresAt >= Date.now()) {
      meKey = sess.nameKey;
    }
  }
  res.json(buildGuildOverview(meKey));
});

app.post('/api/guilds/create', requireAuth, (req: AuthedRequest, res: Response) => {
  const account = req.account!;
  if (findGuildByMember(account.nameKey)) {
    return res.status(400).json({ error: 'すでにギルドに所属しています。先に脱退してください。' });
  }
  const name = typeof req.body?.name === 'string' ? req.body.name.trim().slice(0, 18) : '';
  const tag = typeof req.body?.tag === 'string' ? req.body.tag.trim().slice(0, 4).toUpperCase() : '';
  const description = typeof req.body?.description === 'string' ? req.body.description.trim().slice(0, 80) : '';
  const rawColor = String(req.body?.emblemColor || 'amber');
  const emblemColor = ALLOWED_EMBLEM_COLORS.has(rawColor) ? rawColor : 'amber';

  if (name.length < 2) {
    return res.status(400).json({ error: 'ギルド名は2〜18文字で入力してください。' });
  }
  const nameKey = normalizeName(name);
  if (store.guilds.some(g => g.nameKey === nameKey)) {
    return res.status(409).json({ error: '同じ名前のギルドがすでに存在します。' });
  }

  const now = Date.now();
  const newGuild: GuildRecord = {
    id: `gld_${now}_${crypto.randomBytes(3).toString('hex')}`,
    name,
    nameKey,
    tag: tag || name.slice(0, 2),
    emblemColor,
    description: description || '共に強敵を討つ冒険者ギルドです。',
    leaderKey: account.nameKey,
    members: [{ nameKey: account.nameKey, role: 'LEADER', joinedAt: now }],
    messages: [
      {
        id: `gm_${now}_init`,
        guildId: '',
        senderName: 'システム',
        senderHr: 99,
        text: `ギルド「${name}」が創設されました！`,
        timestamp: now,
        isSystem: true,
      },
    ],
    wins: 0,
    losses: 0,
    points: 1000,
    createdAt: now,
  };
  newGuild.messages[0].guildId = newGuild.id;

  store.guilds.push(newGuild);
  saveStore();
  broadcast({ type: 'GUILD_UPDATE', payload: { guildId: newGuild.id, timestamp: now } });

  res.status(201).json({
    ok: true,
    ...buildGuildOverview(account.nameKey),
  });
});

app.post('/api/guilds/:id/join', requireAuth, (req: AuthedRequest, res: Response) => {
  const account = req.account!;
  if (findGuildByMember(account.nameKey)) {
    return res.status(400).json({ error: 'すでに別のギルドに所属しています。' });
  }
  const guild = store.guilds.find(g => g.id === req.params.id);
  if (!guild) {
    return res.status(404).json({ error: 'ギルドが見つかりません。' });
  }
  if (guild.members.length >= GUILD_MAX_MEMBERS) {
    return res.status(400).json({ error: 'このギルドは満員です。' });
  }

  const now = Date.now();
  guild.members.push({ nameKey: account.nameKey, role: 'MEMBER', joinedAt: now });
  guild.messages.push({
    id: `gm_${now}_${crypto.randomBytes(2).toString('hex')}`,
    guildId: guild.id,
    senderName: 'システム',
    senderHr: 99,
    text: `「${account.name}」さんがギルドに参加しました！`,
    timestamp: now,
    isSystem: true,
  });
  if (guild.messages.length > 120) guild.messages = guild.messages.slice(-120);
  saveStore();
  broadcast({ type: 'GUILD_UPDATE', payload: { guildId: guild.id, timestamp: now } });

  res.json({
    ok: true,
    ...buildGuildOverview(account.nameKey),
  });
});

app.post('/api/guilds/leave', requireAuth, (req: AuthedRequest, res: Response) => {
  const account = req.account!;
  const gIdx = store.guilds.findIndex(g => g.members.some(m => m.nameKey === account.nameKey));
  if (gIdx === -1) {
    return res.status(400).json({ error: 'ギルドに所属していません。' });
  }
  const guild = store.guilds[gIdx];
  const wasLeader = guild.leaderKey === account.nameKey;
  guild.members = guild.members.filter(m => m.nameKey !== account.nameKey);

  const now = Date.now();
  if (guild.members.length === 0) {
    store.guilds.splice(gIdx, 1);
  } else {
    if (wasLeader) {
      guild.members[0].role = 'LEADER';
      guild.leaderKey = guild.members[0].nameKey;
    }
    guild.messages.push({
      id: `gm_${now}_${crypto.randomBytes(2).toString('hex')}`,
      guildId: guild.id,
      senderName: 'システム',
      senderHr: 99,
      text: `「${account.name}」さんが脱退しました。`,
      timestamp: now,
      isSystem: true,
    });
  }
  saveStore();
  broadcast({ type: 'GUILD_UPDATE', payload: { guildId: guild.id, timestamp: now } });

  res.json({
    ok: true,
    ...buildGuildOverview(account.nameKey),
  });
});

app.post('/api/guilds/chat', requireAuth, (req: AuthedRequest, res: Response) => {
  const account = req.account!;
  const guild = findGuildByMember(account.nameKey);
  if (!guild) {
    return res.status(400).json({ error: 'ギルドに所属していません。' });
  }
  const text = typeof req.body?.text === 'string' ? req.body.text.trim().slice(0, 400) : '';
  if (!text) {
    return res.status(400).json({ error: 'メッセージを入力してください。' });
  }
  const now = Date.now();
  const msg: GuildChatMessageRecord = {
    id: `gm_${now}_${crypto.randomBytes(3).toString('hex')}`,
    guildId: guild.id,
    senderName: account.name,
    senderHr: Math.max(1, Number(account.hunterState?.hr) || 1),
    text,
    timestamp: now,
  };
  guild.messages.push(msg);
  if (guild.messages.length > 120) guild.messages = guild.messages.slice(-120);
  saveStore();
  broadcast({ type: 'GUILD_UPDATE', payload: { guildId: guild.id, timestamp: now } });

  res.json({
    ok: true,
    message: msg,
    ...buildGuildOverview(account.nameKey),
  });
});

// ==================== #33/#34 GUILD RAID RANKING & FACILITIES, #36 AUCTIONS, #37 TOURNAMENTS, #47 WORLD NEWS ====================

function ensureExtraStore() {
  const s = store as any;
  if (!s.guildFacilities || typeof s.guildFacilities !== 'object') s.guildFacilities = {};
  if (!Array.isArray(s.auctions)) s.auctions = [];
  if (!Array.isArray(s.tournaments)) s.tournaments = [];
  if (!Array.isArray(s.worldNews)) {
    s.worldNews = [
      { id: 'news_init_1', category: 'SYSTEM', text: '竜都アップデート完了！変異ダンジョン・ボスラッシュ・ルーレット・オークション・大会トーナメントが解禁されました！', timestamp: Date.now() },
    ];
  }
  return s as {
    guildFacilities: Record<string, { expLevel: number; dropLevel: number; atkLevel: number; defLevel: number; bankGold: number }>;
    auctions: Array<any>;
    tournaments: Array<any>;
    worldNews: Array<{ id: string; category: string; text: string; timestamp: number }>;
  };
}

function pushWorldNews(category: string, text: string) {
  const extra = ensureExtraStore();
  const item = {
    id: `news_${Date.now()}_${crypto.randomBytes(3).toString('hex')}`,
    category,
    text: String(text || '').slice(0, 180),
    timestamp: Date.now(),
  };
  extra.worldNews.unshift(item);
  if (extra.worldNews.length > 30) extra.worldNews = extra.worldNews.slice(0, 30);
  saveStore();
  broadcast({ type: 'WORLD_NEWS', payload: item });
  return item;
}

function getOrCreateGuildFacilities(guildId: string) {
  const extra = ensureExtraStore();
  if (!extra.guildFacilities[guildId]) {
    extra.guildFacilities[guildId] = { expLevel: 1, dropLevel: 1, atkLevel: 1, defLevel: 1, bankGold: 0 };
  }
  return extra.guildFacilities[guildId];
}

// #33 Guild vs Environment World Raid Ranking
app.get('/api/guilds/raid-ranking', (_req: Request, res: Response) => {
  const raidRecord = (store as any).worldRaid;
  const contribMap: Record<string, { damage: number; hits: number }> = raidRecord?.contributors || {};
  const ranking = store.guilds.map(g => {
    let totalDamage = 0;
    let memberHits = 0;
    for (const m of g.members) {
      const c = contribMap[m.nameKey];
      if (c) {
        totalDamage += Math.max(0, Number(c.damage) || 0);
        memberHits += Math.max(0, Number(c.hits) || 0);
      }
    }
    return {
      guildId: g.id,
      guildName: g.name,
      tag: g.tag,
      emblemColor: g.emblemColor,
      totalDamage,
      memberHits,
    };
  }).sort((a, b) => b.totalDamage - a.totalDamage || b.memberHits - a.memberHits);
  res.json({ ranking });
});

// #34 Guild Facility Info & Donation
app.get('/api/guilds/:id/facilities', (req: Request, res: Response) => {
  const guildId = String(req.params.id || '');
  if (!store.guilds.some(g => g.id === guildId)) {
    return res.status(404).json({ error: 'ギルドが見つかりません。' });
  }
  res.json({ facilities: getOrCreateGuildFacilities(guildId) });
});

app.post('/api/guild/donate', requireAuth, (req: AuthedRequest, res: Response) => {
  const account = req.account!;
  const guild = findGuildByMember(account.nameKey);
  if (!guild) {
    return res.status(400).json({ error: 'ギルドに所属していません。' });
  }
  const facType = String(req.body?.facility || 'EXP').toUpperCase();
  const amount = Math.floor(Number(req.body?.amount) || 0);
  if (!['EXP', 'DROP', 'ATK', 'DEF'].includes(facType)) {
    return res.status(400).json({ error: '施設タイプが不正です。' });
  }
  if (amount < 500 || amount > 500000) {
    return res.status(400).json({ error: '寄付額は500G〜500,000Gで指定してください。' });
  }
  const currentGold = Number(account.hunterState?.gold) || 0;
  if (currentGold < amount) {
    return res.status(400).json({ error: 'ゴールドが不足しています。' });
  }
  account.hunterState = { ...(account.hunterState || {}), gold: currentGold - amount };
  const fac = getOrCreateGuildFacilities(guild.id);
  fac.bankGold += amount;
  const levelKey = facType === 'EXP' ? 'expLevel' : facType === 'DROP' ? 'dropLevel' : facType === 'ATK' ? 'atkLevel' : 'defLevel';
  let leveledUp = false;
  while (fac[levelKey] < 20 && fac.bankGold >= fac[levelKey] * 10000) {
    fac.bankGold -= fac[levelKey] * 10000;
    fac[levelKey] += 1;
    leveledUp = true;
  }
  if (leveledUp) {
    pushWorldNews('SYSTEM', `ギルド「${guild.name}」の施設（${facType}）が Lv.${fac[levelKey]} に強化されました！`);
  }
  saveStore();
  broadcast({ type: 'GUILD_UPDATE', payload: { guildId: guild.id, timestamp: Date.now() } });
  res.json({ ok: true, facilities: fac, leveledUp, newLevel: fac[levelKey], hunterState: account.hunterState });
});

// #36 Market Auctions
function settleExpiredAuctions() {
  const extra = ensureExtraStore();
  const now = Date.now();
  let changed = false;
  for (const auc of extra.auctions) {
    if (auc.settled || auc.endsAt > now) continue;
    auc.settled = true;
    changed = true;
    if (auc.highestBidder) {
      const winnerKey = String(auc.highestBidder).trim().toLowerCase();
      const sellerKey = String(auc.sellerName).trim().toLowerCase();
      const winnerAcc = store.accounts[winnerKey];
      const sellerAcc = store.accounts[sellerKey];
      if (winnerAcc?.hunterState) {
        const ws = winnerAcc.hunterState;
        if (auc.itemType === 'WEAPON') ws.ownedWeapons = [...(ws.ownedWeapons || []), auc.itemData];
        else if (auc.itemType === 'ARMOR') ws.ownedArmors = [...(ws.ownedArmors || []), auc.itemData];
        else if (auc.itemType === 'SKILL') ws.ownedSkills = [...(ws.ownedSkills || []), auc.itemData];
        else if (auc.itemType === 'MONSTER') ws.recruitedMonsters = [...(ws.recruitedMonsters || []), auc.itemData];
      }
      if (sellerAcc?.hunterState) {
        const ss = sellerAcc.hunterState;
        if (auc.currency === 'GOLD') ss.gold = (Number(ss.gold) || 0) + auc.currentBid;
        else ss.gems = (Number(ss.gems) || 0) + auc.currentBid;
      }
      pushWorldNews('AUCTION', `オークション落札！「${auc.itemName}」を ${auc.highestBidder} 様が ${auc.currentBid.toLocaleString()}${auc.currency === 'GOLD' ? 'G' : '晶'} で落札！`);
    }
  }
  if (extra.auctions.length > 60) {
    extra.auctions = extra.auctions.filter(a => !a.settled || now - a.endsAt < 3600 * 1000).slice(0, 60);
    changed = true;
  }
  if (changed) saveStore();
}

app.get('/api/auctions', (_req: Request, res: Response) => {
  settleExpiredAuctions();
  const extra = ensureExtraStore();
  res.json({ auctions: extra.auctions.filter(a => !a.settled).sort((a, b) => a.endsAt - b.endsAt) });
});

app.post('/api/auctions', requireAuth, (req: AuthedRequest, res: Response) => {
  const account = req.account!;
  const itemName = typeof req.body?.itemName === 'string' ? req.body.itemName.trim().slice(0, 48) : '';
  const itemType = String(req.body?.itemType || 'WEAPON');
  const itemRarity = String(req.body?.itemRarity || 'SR');
  const itemData = req.body?.itemData;
  const currency = req.body?.currency === 'GEMS' ? 'GEMS' : 'GOLD';
  const startingPrice = Math.max(100, Math.floor(Number(req.body?.startingPrice) || 0));
  const durationHours = Math.max(1, Math.min(48, Math.floor(Number(req.body?.durationHours) || 6)));
  if (!itemName || !itemData || typeof itemData !== 'object') {
    return res.status(400).json({ error: '出品情報が不足しています。' });
  }
  const extra = ensureExtraStore();
  const now = Date.now();
  const auction = {
    id: `auc_${now}_${crypto.randomBytes(3).toString('hex')}`,
    sellerName: account.name,
    itemType,
    itemName,
    itemRarity,
    itemData,
    currency,
    startingPrice,
    currentBid: startingPrice,
    highestBidder: null,
    bidCount: 0,
    endsAt: now + durationHours * 3600 * 1000,
    settled: false,
    createdAt: now,
  };
  extra.auctions.unshift(auction);
  saveStore();
  broadcast({ type: 'AUCTION_UPDATE', payload: auction });
  res.json({ ok: true, auction });
});

app.post('/api/auctions/:id/bid', requireAuth, (req: AuthedRequest, res: Response) => {
  settleExpiredAuctions();
  const account = req.account!;
  const extra = ensureExtraStore();
  const auc = extra.auctions.find(a => a.id === req.params.id && !a.settled);
  if (!auc) return res.status(404).json({ error: 'オークションが見つからないか終了しています。' });
  if (auc.sellerName.toLowerCase() === account.nameKey) {
    return res.status(400).json({ error: '自分の出品には入札できません。' });
  }
  const bidAmount = Math.floor(Number(req.body?.amount) || 0);
  const minNext = auc.bidCount === 0 ? auc.startingPrice : Math.floor(auc.currentBid * 1.05) + 1;
  if (bidAmount < minNext) {
    return res.status(400).json({ error: `最低入札額は ${minNext.toLocaleString()} です。` });
  }
  const curBal = auc.currency === 'GOLD'
    ? Number(account.hunterState?.gold) || 0
    : Number(account.hunterState?.gems) || 0;
  if (curBal < bidAmount) {
    return res.status(400).json({ error: auc.currency === 'GOLD' ? 'ゴールドが不足しています。' : '竜晶石が不足しています。' });
  }
  // Refund previous highest bidder
  if (auc.highestBidder) {
    const prevKey = String(auc.highestBidder).trim().toLowerCase();
    const prevAcc = store.accounts[prevKey];
    if (prevAcc?.hunterState) {
      if (auc.currency === 'GOLD') prevAcc.hunterState.gold = (Number(prevAcc.hunterState.gold) || 0) + auc.currentBid;
      else prevAcc.hunterState.gems = (Number(prevAcc.hunterState.gems) || 0) + auc.currentBid;
    }
  }
  account.hunterState = {
    ...(account.hunterState || {}),
    ...(auc.currency === 'GOLD' ? { gold: curBal - bidAmount } : { gems: curBal - bidAmount }),
  };
  auc.currentBid = bidAmount;
  auc.highestBidder = account.name;
  auc.bidCount += 1;
  // Extend by 60s if sniped within final minute
  if (auc.endsAt - Date.now() < 60_000) auc.endsAt += 60_000;
  saveStore();
  broadcast({ type: 'AUCTION_UPDATE', payload: auc });
  res.json({ ok: true, auction: auc, hunterState: account.hunterState });
});

// #37 User-hosted PvP Room Tournaments
app.get('/api/tournaments', (_req: Request, res: Response) => {
  const extra = ensureExtraStore();
  res.json({ tournaments: extra.tournaments.slice(0, 20) });
});

app.post('/api/tournaments', requireAuth, (req: AuthedRequest, res: Response) => {
  const account = req.account!;
  const title = typeof req.body?.title === 'string' ? req.body.title.trim().slice(0, 32) : `${account.name}杯`;
  const maxPlayers = [4, 8].includes(Number(req.body?.maxPlayers)) ? Number(req.body.maxPlayers) : 4;
  const extra = ensureExtraStore();
  const now = Date.now();
  const t = {
    id: `trn_${now}_${crypto.randomBytes(3).toString('hex')}`,
    title: title || `${account.name}杯`,
    hostName: account.name,
    maxPlayers,
    status: 'OPEN',
    participants: [
      {
        name: account.name,
        nameKey: account.nameKey,
        powerScore: computeServerPowerScore(account.hunterState || {}),
        eliminated: false,
      },
    ],
    matches: [],
    championName: null,
    createdAt: now,
  };
  extra.tournaments.unshift(t);
  if (extra.tournaments.length > 20) extra.tournaments = extra.tournaments.slice(0, 20);
  saveStore();
  pushWorldNews('TOURNAMENT', `ユーザー大会「${t.title}」（定員${maxPlayers}名）のエントリー受付が開始！主催: ${account.name}`);
  res.json({ ok: true, tournament: t });
});

app.post('/api/tournaments/:id/join', requireAuth, (req: AuthedRequest, res: Response) => {
  const account = req.account!;
  const extra = ensureExtraStore();
  const t = extra.tournaments.find(x => x.id === req.params.id);
  if (!t) return res.status(404).json({ error: '大会が見つかりません。' });
  if (t.status !== 'OPEN') return res.status(400).json({ error: '受付は終了しています。' });
  if (t.participants.some((p: any) => p.nameKey === account.nameKey)) {
    return res.status(400).json({ error: '既に参加登録しています。' });
  }
  if (t.participants.length >= t.maxPlayers) {
    return res.status(400).json({ error: '定員に達しています。' });
  }
  t.participants.push({
    name: account.name,
    nameKey: account.nameKey,
    powerScore: computeServerPowerScore(account.hunterState || {}),
    eliminated: false,
  });
  saveStore();
  res.json({ ok: true, tournament: t });
});

app.post('/api/tournaments/:id/advance', requireAuth, (req: AuthedRequest, res: Response) => {
  const extra = ensureExtraStore();
  const t = extra.tournaments.find(x => x.id === req.params.id);
  if (!t) return res.status(404).json({ error: '大会が見つかりません。' });
  if (t.status === 'FINISHED') return res.json({ ok: true, tournament: t });
  const alive = t.participants.filter((p: any) => !p.eliminated);
  if (alive.length < 2) return res.status(400).json({ error: '参加者が2名以上必要です。' });
  t.status = 'ACTIVE';
  const roundNum = t.matches.length > 0 ? Math.max(...t.matches.map((m: any) => m.round)) + 1 : 1;
  for (let i = 0; i + 1 < alive.length; i += 2) {
    const a = alive[i];
    const b = alive[i + 1];
    // Slightly randomized combat power so upsets can happen!
    const scoreA = a.powerScore * (0.75 + Math.random() * 0.65);
    const scoreB = b.powerScore * (0.75 + Math.random() * 0.65);
    const winner = scoreA >= scoreB ? a : b;
    const loser = winner === a ? b : a;
    loser.eliminated = true;
    t.matches.push({ round: roundNum, a: a.name, b: b.name, winner: winner.name });
  }
  const remain = t.participants.filter((p: any) => !p.eliminated);
  if (remain.length === 1) {
    t.status = 'FINISHED';
    t.championName = remain[0].name;
    pushWorldNews('TOURNAMENT', `大会「${t.title}」優勝は ${t.championName} 様！おめでとうございます！`);
  }
  saveStore();
  res.json({ ok: true, tournament: t });
});

// #47 World News Ticker
app.get('/api/news', (_req: Request, res: Response) => {
  const extra = ensureExtraStore();
  res.json({ items: extra.worldNews.slice(0, 15) });
});

app.post('/api/news/report', (req: Request, res: Response) => {
  const category = String(req.body?.category || 'SYSTEM').slice(0, 20);
  const text = typeof req.body?.text === 'string' ? req.body.text.trim().slice(0, 160) : '';
  if (!text) return res.status(400).json({ error: '本文が空です。' });
  const item = pushWorldNews(category, text);
  res.json({ ok: true, item });
});

// ==================== CHAT REST FALLBACK & BLESSING ====================

app.post('/api/chat/blessing', (req: Request, res: Response) => {
  const rawName = typeof req.body?.senderName === 'string' ? req.body.senderName.trim().slice(0, 24) : '名無しの狩人';
  const itemType = String(req.body?.itemType || 'WEAPON');

  if (itemType === 'CASINO_GOLD' || itemType === 'CASINO_GEMS') {
    const amount = Math.floor(Number(req.body?.amount) || 0);
    const gameName = typeof req.body?.gameName === 'string' ? req.body.gameName.trim().slice(0, 24) : 'カジノ';
    const mult = Number(req.body?.multiplier) || 0;
    const minAmount = itemType === 'CASINO_GOLD' ? 5000 : 100;
    if (amount < minAmount) {
      return res.status(400).json({ error: '祝福報告の対象額未満です。' });
    }
    const unit = itemType === 'CASINO_GOLD' ? 'G' : '竜晶石';
    const multText = mult > 0 ? `（配当×${mult}）` : '';
    const msg = postBlessingMessage(
      `「${rawName}」様が竜都カジノ・${gameName}で ${amount.toLocaleString()} ${unit}${multText} を大勝利しました！おめでとうございます！`
    );
    return res.json({ ok: true, message: msg });
  }

  const itemName = typeof req.body?.itemName === 'string' ? req.body.itemName.trim().slice(0, 40) : '';
  const rarity = String(req.body?.rarity || '');
  const sourceLabel = typeof req.body?.sourceLabel === 'string' && req.body.sourceLabel.trim()
    ? req.body.sourceLabel.trim().slice(0, 24)
    : '召喚';
  const allowedRarities = new Set(['SR', 'SSR', 'UR', 'LR', 'SEC', 'GOD', 'GOD+', 'EARTH', 'UNIVERSE', 'ULTIMATE', 'INFINITY']);
  if (!itemName || !allowedRarities.has(rarity)) {
    return res.status(400).json({ error: '祝福報告の対象外です。' });
  }
  const typeLabel =
    itemType === 'WEAPON' ? '武器' :
    itemType === 'ARMOR' ? '防具' :
    itemType === 'SKILL' ? 'スキル' :
    itemType === 'UNIQUE_SKILL' ? '固有スキル' : 'アイテム';
  const rLabel = rarity === 'INFINITY' ? 'INF' : rarity === 'UNIVERSE' ? 'UNI' : rarity === 'ULTIMATE' ? 'ULT' : rarity;
  const msg = postBlessingMessage(
    `「${rawName}」様が${sourceLabel}で【${rLabel}】${typeLabel}「${itemName}」を獲得しました！おめでとうございます！`
  );
  res.json({ ok: true, message: msg });
});

app.get('/api/online-status', (_req, res) => {
  ensureSeasonsSettled();
  res.json({
    onlineCount: connectedClients.size,
    messages: store.messages,
    listings: store.market.map(publicListing),
    ranking: buildTop50Ranking(),
    season: getRankingSeasonPayload(),
    pvpSeason: getPvpSeasonPayload(),
  });
});

app.post('/api/chat/sync-sheets', (req: Request, res: Response) => {
  const rows = Array.isArray(req.body?.messages) ? req.body.messages : [];
  let added = 0;
  for (const r of rows) {
    if (!r || typeof r.text !== 'string' || !r.text.trim()) continue;
    const id = typeof r.id === 'string' && r.id ? r.id : `sheet_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
    if (store.messages.some(m => m.id === id)) continue;
    const msg: ChatMessage = {
      id,
      senderName: (typeof r.senderName === 'string' ? r.senderName.trim() : '名無しの狩人').slice(0, 30),
      senderHr: Math.max(1, Math.min(999, Number(r.senderHr) || 1)),
      text: r.text.trim().slice(0, 500),
      timestamp: Number(r.timestamp) || Date.now(),
      source: 'SHEETS',
    };
    store.messages.push(msg);
    added++;
  }
  if (added > 0) {
    store.messages = trimServerMessages(store.messages);
    saveStore();
    broadcast({
      type: 'INIT_MESSAGES',
      payload: { messages: store.messages },
    });
  }
  res.json({ ok: true, added, total: store.messages.length });
});

// ==================== GAS EXPORT (ADMIN ONLY) ====================

const ALLOWED_GAS_FILES: Record<string, string> = {
  'コード.gs': 'text/plain; charset=utf-8',
  'index.html': 'text/html; charset=utf-8',
  'README.md': 'text/markdown; charset=utf-8',
};

const GAS_ADMIN_SESSION_TTL_MS = 15 * 60 * 1000; // 15 minutes
const GAS_AUTH_MAX_ATTEMPTS = 5;
const GAS_AUTH_WINDOW_MS = 15 * 60 * 1000;

const gasAdminSessions = new Map<string, number>(); // token -> expiresAt
const gasAuthAttempts = new Map<string, { count: number; resetAt: number }>();

function verifyGasAdminPassword(candidate: string): boolean {
  const configured = process.env.GAS_ADMIN_PASSWORD || '';
  if (!configured || !candidate) return false;
  const a = crypto.createHash('sha256').update(candidate, 'utf8').digest();
  const b = crypto.createHash('sha256').update(configured, 'utf8').digest();
  return crypto.timingSafeEqual(a, b);
}

function getClientIp(req: Request): string {
  const fwd = req.headers['x-forwarded-for'];
  if (typeof fwd === 'string' && fwd.trim()) {
    return fwd.split(',')[0].trim();
  }
  return req.socket?.remoteAddress || 'unknown';
}

function requireGasAdmin(req: Request, res: Response, next: NextFunction) {
  const authHeader = req.headers.authorization || '';
  const match = authHeader.match(/^Bearer\s+(.+)$/i);
  if (!match) {
    return res.status(401).json({ error: '管理者認証が必要です。' });
  }
  const token = match[1].trim();
  const expiresAt = gasAdminSessions.get(token);
  if (!expiresAt || expiresAt < Date.now()) {
    gasAdminSessions.delete(token);
    return res.status(401).json({ error: '管理者セッションが期限切れです。再認証してください。' });
  }
  next();
}

app.post('/api/gas/auth', (req: Request, res: Response) => {
  if (!process.env.GAS_ADMIN_PASSWORD) {
    return res.status(503).json({
      error: '環境変数 GAS_ADMIN_PASSWORD が未設定です。AI Studio の Secrets に管理者パスワードを設定してください。',
    });
  }

  const ip = getClientIp(req);
  const now = Date.now();
  const rec = gasAuthAttempts.get(ip);
  if (rec && rec.resetAt > now && rec.count >= GAS_AUTH_MAX_ATTEMPTS) {
    return res.status(429).json({
      error: '試行回数が上限に達しました。しばらく時間をおいてから再度お試しください。',
    });
  }

  const password = typeof req.body?.password === 'string' ? req.body.password : '';
  if (!verifyGasAdminPassword(password)) {
    const nextCount = (!rec || rec.resetAt <= now) ? 1 : rec.count + 1;
    gasAuthAttempts.set(ip, { count: nextCount, resetAt: now + GAS_AUTH_WINDOW_MS });
    return res.status(401).json({ error: '管理者パスワードが正しくありません。' });
  }

  gasAuthAttempts.delete(ip);
  const token = crypto.randomBytes(32).toString('hex');
  const expiresAt = now + GAS_ADMIN_SESSION_TTL_MS;
  gasAdminSessions.set(token, expiresAt);

  return res.json({ ok: true, token, expiresAt });
});

app.post('/api/gas/logout', (req: Request, res: Response) => {
  const authHeader = req.headers.authorization || '';
  const match = authHeader.match(/^Bearer\s+(.+)$/i);
  if (match) {
    gasAdminSessions.delete(match[1].trim());
  }
  return res.json({ ok: true });
});

app.get('/api/gas/download/:filename', requireGasAdmin, (req: Request, res: Response) => {
  let requested = '';
  try {
    requested = decodeURIComponent(String(req.params.filename || ''));
  } catch {
    return res.status(400).json({ error: 'Invalid filename' });
  }
  const contentType = ALLOWED_GAS_FILES[requested];
  if (!contentType) {
    return res.status(404).json({ error: 'File not found' });
  }
  const gasDir = path.resolve(__dirname, 'gas');
  const filePath = path.resolve(gasDir, requested);
  if (!filePath.startsWith(gasDir + path.sep) || !fs.existsSync(filePath)) {
    return res.status(404).json({ error: 'File not found' });
  }
  res.setHeader('Content-Type', contentType);
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Content-Disposition', `attachment; filename*=UTF-8''${encodeURIComponent(requested)}`);
  return res.sendFile(filePath);
});

// ==================== GAS WEB APP SYNC BRIDGE ====================

function getGasBridgeConfig(): { url: string; token: string; urlValid: boolean } {
  const rawUrl = (process.env.GAS_WEBAPP_URL || '').trim();
  const token = (process.env.GAS_API_TOKEN || '').trim();
  const urlValid = /^https:\/\/script\.google\.com\/macros\/s\/[A-Za-z0-9_-]+\/exec$/i.test(rawUrl);
  return { url: urlValid ? rawUrl : '', token, urlValid };
}

function pushChatToGas(msg: ChatMessage): void {
  const { url, token } = getGasBridgeConfig();
  if (!url || !token) return;
  fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    redirect: 'follow',
    body: JSON.stringify({
      token,
      action: 'addChat',
      message: msg,
    }),
  }).catch(() => {
    // Non-blocking background sync
  });
}

app.get('/api/gas/status', requireGasAdmin, (_req: Request, res: Response) => {
  const { url, token, urlValid } = getGasBridgeConfig();
  return res.json({
    configured: urlValid,
    url: urlValid ? url : '',
    tokenConfigured: Boolean(token),
  });
});

app.post('/api/gas/pull', requireGasAdmin, async (_req: Request, res: Response) => {
  const { url, token, urlValid } = getGasBridgeConfig();
  if (!urlValid || !token) {
    return res.status(503).json({
      error: 'Secrets に GAS_WEBAPP_URL と GAS_API_TOKEN の両方を設定してください。',
    });
  }
  try {
    const target = `${url}?action=chat&token=${encodeURIComponent(token)}`;
    const gasRes = await fetch(target, { redirect: 'follow' });
    if (!gasRes.ok) {
      return res.status(502).json({ error: `GASから取得できませんでした (HTTP ${gasRes.status})。` });
    }
    const data: any = await gasRes.json();
    if (!data?.ok || !Array.isArray(data.messages)) {
      return res.status(401).json({
        error: 'GAS側で認証が拒否されました。GAS_API_TOKEN が一致しているか確認してください。',
      });
    }
    let added = 0;
    for (const r of data.messages) {
      if (!r || typeof r.text !== 'string' || !r.text.trim()) continue;
      const id = typeof r.id === 'string' && r.id ? r.id : `gas_${Date.now()}_${crypto.randomBytes(3).toString('hex')}`;
      if (store.messages.some(m => m.id === id)) continue;
      store.messages.push({
        id,
        senderName: (typeof r.senderName === 'string' ? r.senderName.trim() : '名無しの狩人').slice(0, 30),
        senderHr: Math.max(1, Math.min(999, Number(r.senderHr) || 1)),
        text: r.text.trim().slice(0, 500),
        timestamp: Number(r.timestamp) || Date.now(),
        source: 'SHEETS',
      });
      added++;
    }
    if (added > 0) {
      store.messages = trimServerMessages(store.messages);
      saveStore();
      broadcast({ type: 'INIT_MESSAGES', payload: { messages: store.messages } });
    }
    return res.json({ ok: true, added, total: store.messages.length });
  } catch {
    return res.status(502).json({ error: 'GASとの通信に失敗しました。' });
  }
});

// ==================== REAL-TIME WEBSOCKET PVP ENGINE ====================

interface RtSkillSnap {
  id: string;
  name: string;
  rarity: string;
  mpCost: number;
  power: number;
  type: 'ATTACK' | 'HEAL' | 'BUFF' | 'DEBUFF' | 'STATUS';
  element: string;
  inflictsStatus?: 'POISON' | 'PARALYSIS' | 'BURN' | 'TOXIC' | 'CONFUSION';
  statusChance?: number;
  debuffAtkPct?: number;
  debuffTurns?: number;
  sealEnemySkills?: boolean;
  sealTurns?: number;
}

interface RtFighter {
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
  status: { type: 'POISON' | 'PARALYSIS' | 'BURN' | 'TOXIC' | 'CONFUSION'; turnsRemaining?: number } | null;
  skills: RtSkillSnap[];
}

interface RtEventLog {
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

interface RtMatch {
  roomId: string;
  roomCode?: string;
  status: 'ACTIVE' | 'FINISHED';
  turn: number;
  activeSide: 'A' | 'B';
  turnDeadline: number;
  fighterA: RtFighter;
  fighterB: RtFighter;
  logs: RtEventLog[];
  lastEvent: RtEventLog | null;
  nextEventId: number;
  winnerSide?: 'A' | 'B';
  pointsTransferred?: number;
  finishReason?: string;
  turnTimer?: ReturnType<typeof setTimeout> | null;
}

const RTPVP_TURN_MS = 20000;
const wsUserMap = new Map<WebSocket, string>();
const userWsMap = new Map<string, WebSocket>();
const rtQueue: string[] = [];
const rtPrivateRooms = new Map<string, { code: string; hostKey: string; createdAt: number }>();
const rtInvites = new Map<string, { inviteId: string; fromKey: string; toKey: string; expiresAt: number }>();
const rtMatches = new Map<string, RtMatch>();
const userActiveMatch = new Map<string, string>();
const userDisconnectTimers = new Map<string, ReturnType<typeof setTimeout>>();

function sendToUser(nameKey: string, payload: any) {
  const sock = userWsMap.get(nameKey);
  if (sock && sock.readyState === WebSocket.OPEN) {
    sock.send(JSON.stringify(payload));
  }
}

function sendJson(ws: WebSocket, payload: any) {
  if (ws.readyState === WebSocket.OPEN) {
    ws.send(JSON.stringify(payload));
  }
}

function buildRtFighter(acc: AccountRecord): RtFighter {
  const s = acc.hunterState || {};
  const base = buildPvpFighter(acc);
  const eqSkills: any[] = Array.isArray(s.equippedSkills) ? s.equippedSkills : [];
  const ownedSkills: any[] = Array.isArray(s.ownedSkills) ? s.ownedSkills : [];
  const rawSkills: any[] = (eqSkills.length > 0 ? eqSkills : ownedSkills).slice(0, 4);
  const skills: RtSkillSnap[] = rawSkills.map(sk => ({
    id: String(sk.id || `sk_${Math.random().toString(36).slice(2, 6)}`),
    name: String(sk.name || 'スキル'),
    rarity: String(sk.rarity || 'N'),
    mpCost: Math.max(0, Number(sk.mpCost) || 0),
    power: Math.max(0, Number(sk.power) || 0),
    type: (sk.type === 'HEAL' || sk.type === 'BUFF' || sk.type === 'DEBUFF' || sk.type === 'STATUS') ? sk.type : 'ATTACK',
    element: String(sk.element || 'NONE'),
    ...(sk.inflictsStatus ? { inflictsStatus: sk.inflictsStatus } : {}),
    ...(sk.statusChance !== undefined ? { statusChance: Number(sk.statusChance) } : {}),
    ...(sk.debuffAtkPct ? { debuffAtkPct: Number(sk.debuffAtkPct) } : {}),
    ...(sk.debuffTurns ? { debuffTurns: Number(sk.debuffTurns) } : {}),
    ...(sk.sealEnemySkills ? { sealEnemySkills: Boolean(sk.sealEnemySkills) } : {}),
    ...(sk.sealTurns ? { sealTurns: Number(sk.sealTurns) } : {}),
  }));
  const maxMp = Math.max(40, Math.floor((Number(s.maxMp) || 20) * 1.5 + 30));
  return {
    name: acc.name,
    nameKey: acc.nameKey,
    avatarUrl: acc.avatarUrl || '',
    level: Math.max(1, Number(s.level) || 1),
    hr: Math.max(1, Number(s.hr) || 1),
    jobName: JOB_LABELS[String(s.currentJobId || 'WARRIOR')] || '戦士',
    weaponName: String(s.equippedWeapon?.name || '木の棒'),
    pvpPoints: typeof acc.pvpPoints === 'number' ? acc.pvpPoints : 1000,
    hp: base.maxHp,
    maxHp: base.maxHp,
    mp: maxMp,
    maxMp,
    atk: base.atk,
    def: base.def,
    spd: base.spd,
    guarding: false,
    atkDebuffPct: 0,
    atkDebuffTurns: 0,
    sealTurns: 0,
    status: null,
    skills,
  };
}

function serializeRtMatch(m: RtMatch) {
  return {
    roomId: m.roomId,
    roomCode: m.roomCode,
    status: m.status,
    turn: m.turn,
    activeSide: m.activeSide,
    turnDeadline: m.turnDeadline,
    fighterA: m.fighterA,
    fighterB: m.fighterB,
    logs: m.logs.slice(-30),
    lastEvent: m.lastEvent,
    winnerSide: m.winnerSide,
    pointsTransferred: m.pointsTransferred,
    finishReason: m.finishReason,
  };
}

function broadcastRtLobby() {
  const players: any[] = [];
  for (const [key, sock] of userWsMap.entries()) {
    if (sock.readyState !== WebSocket.OPEN) continue;
    const acc = store.accounts[key];
    if (!acc || !acc.hunterState) continue;
    const s = acc.hunterState;
    let state: 'IDLE' | 'QUEUE' | 'WAITING_ROOM' | 'IN_BATTLE' = 'IDLE';
    if (userActiveMatch.has(key)) state = 'IN_BATTLE';
    else if (rtQueue.includes(key)) state = 'QUEUE';
    else if ([...rtPrivateRooms.values()].some(r => r.hostKey === key)) state = 'WAITING_ROOM';
    players.push({
      name: acc.name,
      nameKey: key,
      avatarUrl: acc.avatarUrl || '',
      level: Math.max(1, Number(s.level) || 1),
      jobName: JOB_LABELS[String(s.currentJobId || 'WARRIOR')] || '戦士',
      pvpPoints: typeof acc.pvpPoints === 'number' ? acc.pvpPoints : 1000,
      powerScore: computeServerPowerScore(s),
      state,
    });
  }
  const msg = {
    type: 'RTPVP_LOBBY_STATE',
    payload: {
      onlinePlayers: players,
      queueCount: rtQueue.length,
    },
  };
  for (const sock of userWsMap.values()) {
    sendJson(sock, msg);
  }
}

function emitMatchUpdate(match: RtMatch) {
  const payload = { type: 'RTPVP_ROOM_UPDATE', payload: serializeRtMatch(match) };
  sendToUser(match.fighterA.nameKey, payload);
  sendToUser(match.fighterB.nameKey, payload);
}

function removeFromQueueAndRooms(nameKey: string) {
  const qIdx = rtQueue.indexOf(nameKey);
  if (qIdx >= 0) rtQueue.splice(qIdx, 1);
  for (const [code, room] of rtPrivateRooms.entries()) {
    if (room.hostKey === nameKey) rtPrivateRooms.delete(code);
  }
}

function pushRtEvent(match: RtMatch, ev: Omit<RtEventLog, 'id' | 'timestamp'>) {
  const full: RtEventLog = {
    ...ev,
    id: match.nextEventId++,
    timestamp: Date.now(),
  };
  match.logs.push(full);
  if (match.logs.length > 60) match.logs.shift();
  match.lastEvent = full;
}

function finalizeRtMatch(match: RtMatch, winnerSide: 'A' | 'B', reason: string) {
  if (match.status === 'FINISHED') return;
  match.status = 'FINISHED';
  match.winnerSide = winnerSide;
  match.finishReason = reason;
  if (match.turnTimer) {
    clearTimeout(match.turnTimer);
    match.turnTimer = null;
  }

  const winFighter = winnerSide === 'A' ? match.fighterA : match.fighterB;
  const loseFighter = winnerSide === 'A' ? match.fighterB : match.fighterA;
  const winnerAcc = store.accounts[winFighter.nameKey];
  const loserAcc = store.accounts[loseFighter.nameKey];

  let transferred = 0;
  if (winnerAcc && loserAcc) {
    const wPts = typeof winnerAcc.pvpPoints === 'number' ? winnerAcc.pvpPoints : 1000;
    const lPts = typeof loserAcc.pvpPoints === 'number' ? loserAcc.pvpPoints : 1000;
    const rawTransfer = Math.max(20, Math.min(60, 30 + Math.floor((lPts - wPts) / 22)));
    transferred = Math.min(rawTransfer, lPts);
    winnerAcc.pvpPoints = wPts + transferred;
    loserAcc.pvpPoints = Math.max(0, lPts - transferred);
    winnerAcc.pvpWins = (winnerAcc.pvpWins || 0) + 1;
    loserAcc.pvpLosses = (loserAcc.pvpLosses || 0) + 1;

    winFighter.pvpPoints = winnerAcc.pvpPoints;
    loseFighter.pvpPoints = loserAcc.pvpPoints;

    const logEntry: PvpLogEntry = {
      id: `rtpvp_${Date.now()}_${crypto.randomBytes(3).toString('hex')}`,
      challengerName: match.fighterA.name,
      defenderName: match.fighterB.name,
      winnerName: winnerAcc.name,
      loserName: loserAcc.name,
      pointsTransferred: transferred,
      challengerPointsAfter: match.fighterA.pvpPoints,
      defenderPointsAfter: match.fighterB.pvpPoints,
      rounds: match.turn,
      timestamp: Date.now(),
    };
    store.pvpLogs.unshift(logEntry);
    if (store.pvpLogs.length > 60) store.pvpLogs.length = 60;
    saveStore();
  }

  match.pointsTransferred = transferred;
  userActiveMatch.delete(match.fighterA.nameKey);
  userActiveMatch.delete(match.fighterB.nameKey);

  emitMatchUpdate(match);
  broadcast({ type: 'PVP_UPDATE', payload: { timestamp: Date.now() } });
  broadcastRtLobby();

  // Keep finished record briefly, then free memory
  setTimeout(() => {
    rtMatches.delete(match.roomId);
  }, 60000);
}

function scheduleTurnTimer(match: RtMatch) {
  if (match.turnTimer) clearTimeout(match.turnTimer);
  if (match.status !== 'ACTIVE') return;
  match.turnDeadline = Date.now() + RTPVP_TURN_MS;
  match.turnTimer = setTimeout(() => {
    if (match.status !== 'ACTIVE') return;
    handleRtAction(match, match.activeSide, { actionType: 'TIMEOUT' });
  }, RTPVP_TURN_MS);
}

function startRtMatch(keyA: string, keyB: string, roomCode?: string): RtMatch | null {
  const accA = store.accounts[keyA];
  const accB = store.accounts[keyB];
  if (!accA || !accB || !accA.hunterState || !accB.hunterState) return null;

  removeFromQueueAndRooms(keyA);
  removeFromQueueAndRooms(keyB);

  const fighterA = buildRtFighter(accA);
  const fighterB = buildRtFighter(accB);
  const firstSide: 'A' | 'B' = fighterA.spd >= fighterB.spd ? 'A' : 'B';
  const roomId = `rt_${Date.now()}_${crypto.randomBytes(3).toString('hex')}`;

  const match: RtMatch = {
    roomId,
    roomCode,
    status: 'ACTIVE',
    turn: 1,
    activeSide: firstSide,
    turnDeadline: Date.now() + RTPVP_TURN_MS,
    fighterA,
    fighterB,
    logs: [],
    lastEvent: null,
    nextEventId: 1,
  };

  rtMatches.set(roomId, match);
  userActiveMatch.set(keyA, roomId);
  userActiveMatch.set(keyB, roomId);

  const first = firstSide === 'A' ? fighterA : fighterB;
  pushRtEvent(match, {
    turn: 1,
    actorSide: firstSide,
    actorName: first.name,
    targetSide: firstSide === 'A' ? 'B' : 'A',
    targetName: firstSide === 'A' ? fighterB.name : fighterA.name,
    actionType: 'SKIP',
    actionName: '開戦',
    text: `⚔️ リアルタイム対戦開始！ 素早さの高い ${first.name} が先攻！`,
  });

  scheduleTurnTimer(match);
  emitMatchUpdate(match);
  broadcastRtLobby();
  return match;
}

function advanceTurn(match: RtMatch) {
  if (match.status !== 'ACTIVE') return;
  const currentSide = match.activeSide;
  const actor = currentSide === 'A' ? match.fighterA : match.fighterB;

  // Countdown debuff / seal turns on the fighter who just acted
  if (actor.atkDebuffTurns > 0) {
    actor.atkDebuffTurns -= 1;
    if (actor.atkDebuffTurns <= 0) actor.atkDebuffPct = 0;
  }
  if (actor.sealTurns > 0) actor.sealTurns -= 1;

  // Status tick damage at end of actor's turn
  if (actor.status) {
    const ratio =
      actor.status.type === 'TOXIC' ? 0.2 :
      actor.status.type === 'POISON' ? 0.1 :
      actor.status.type === 'BURN' ? 0.08 : 0;
    if (ratio > 0) {
      const tickDmg = Math.max(1, Math.floor(actor.maxHp * ratio));
      actor.hp = Math.max(0, actor.hp - tickDmg);
      pushRtEvent(match, {
        turn: match.turn,
        actorSide: currentSide,
        actorName: actor.name,
        targetSide: currentSide,
        targetName: actor.name,
        actionType: 'STATUS_TICK',
        actionName: actor.status.type,
        amount: tickDmg,
        tag: actor.status.type === 'TOXIC' ? '猛毒' : actor.status.type === 'POISON' ? '毒' : 'やけど',
        text: `${actor.name} は状態異常で ${tickDmg.toLocaleString()} のダメージを受けた！`,
      });
      if (actor.hp <= 0) {
        finalizeRtMatch(match, currentSide === 'A' ? 'B' : 'A', '状態異常による決着');
        return;
      }
    }
    if (actor.status.type === 'CONFUSION') {
      const rem = (actor.status.turnsRemaining ?? 3) - 1;
      actor.status = rem <= 0 ? null : { type: 'CONFUSION', turnsRemaining: rem };
    }
  }

  // Passive MP regen per turn
  actor.mp = Math.min(actor.maxMp, actor.mp + 6);

  // Switch side & increment turn counter when wrapping back to turn pair
  const nextSide: 'A' | 'B' = currentSide === 'A' ? 'B' : 'A';
  const nextFighter = nextSide === 'A' ? match.fighterA : match.fighterB;
  nextFighter.guarding = false;
  match.activeSide = nextSide;
  match.turn += 1;

  scheduleTurnTimer(match);
  emitMatchUpdate(match);
}

function handleRtAction(
  match: RtMatch,
  side: 'A' | 'B',
  action: { actionType: 'ATTACK' | 'GUARD' | 'SKILL' | 'SURRENDER' | 'TIMEOUT'; skillId?: string }
) {
  if (match.status !== 'ACTIVE') return;
  const actor = side === 'A' ? match.fighterA : match.fighterB;
  const oppSide: 'A' | 'B' = side === 'A' ? 'B' : 'A';
  const target = oppSide === 'A' ? match.fighterA : match.fighterB;

  if (action.actionType === 'SURRENDER') {
    pushRtEvent(match, {
      turn: match.turn,
      actorSide: side,
      actorName: actor.name,
      targetSide: oppSide,
      targetName: target.name,
      actionType: 'SURRENDER',
      actionName: '降参',
      text: `🏳️ ${actor.name} は降参した……`,
    });
    finalizeRtMatch(match, oppSide, `${actor.name} の降参`);
    return;
  }

  if (match.activeSide !== side) return;

  if (action.actionType === 'TIMEOUT') {
    actor.guarding = true;
    actor.mp = Math.min(actor.maxMp, actor.mp + 10);
    pushRtEvent(match, {
      turn: match.turn,
      actorSide: side,
      actorName: actor.name,
      targetSide: side,
      targetName: actor.name,
      actionType: 'TIMEOUT',
      actionName: '時間切れ(防御)',
      tag: '時間切れ',
      text: `⏱ ${actor.name} は時間切れのため防御態勢をとった (MP+10)`,
    });
    advanceTurn(match);
    return;
  }

  // Paralysis check
  if (actor.status?.type === 'PARALYSIS' && Math.random() < 0.3) {
    pushRtEvent(match, {
      turn: match.turn,
      actorSide: side,
      actorName: actor.name,
      targetSide: side,
      targetName: actor.name,
      actionType: 'SKIP',
      actionName: '麻痺',
      tag: '麻痺',
      text: `⚡ ${actor.name} は体が痺れて動けない！`,
    });
    advanceTurn(match);
    return;
  }

  // Confusion check
  if (actor.status?.type === 'CONFUSION' && Math.random() < 0.45) {
    const selfDmg = Math.max(10, Math.floor(actor.atk * 0.35));
    actor.hp = Math.max(0, actor.hp - selfDmg);
    pushRtEvent(match, {
      turn: match.turn,
      actorSide: side,
      actorName: actor.name,
      targetSide: side,
      targetName: actor.name,
      actionType: 'ATTACK',
      actionName: '混乱自傷',
      amount: selfDmg,
      tag: '混乱自傷',
      text: `🌀 ${actor.name} は混乱して自分を攻撃した！ (-${selfDmg.toLocaleString()})`,
    });
    if (actor.hp <= 0) {
      finalizeRtMatch(match, oppSide, '混乱による自滅');
      return;
    }
    advanceTurn(match);
    return;
  }

  if (action.actionType === 'GUARD') {
    actor.guarding = true;
    actor.mp = Math.min(actor.maxMp, actor.mp + 12);
    pushRtEvent(match, {
      turn: match.turn,
      actorSide: side,
      actorName: actor.name,
      targetSide: side,
      targetName: actor.name,
      actionType: 'GUARD',
      actionName: '防御',
      tag: 'ガード',
      text: `🛡️ ${actor.name} は身構えて防御した！ (被ダメ半減・MP+12)`,
    });
    advanceTurn(match);
    return;
  }

  const effectiveAtk = Math.max(10, Math.floor(actor.atk * (1 - actor.atkDebuffPct)));
  const burnMult = actor.status?.type === 'BURN' ? 0.5 : 1.0;

  if (action.actionType === 'SKILL') {
    if (actor.sealTurns > 0) {
      sendToUser(actor.nameKey, { type: 'RTPVP_ERROR', payload: { message: 'スキル封印中のため技を使えません！' } });
      return;
    }
    const sk = actor.skills.find(s => s.id === action.skillId);
    if (!sk) {
      sendToUser(actor.nameKey, { type: 'RTPVP_ERROR', payload: { message: '指定されたスキルが見つかりません。' } });
      return;
    }
    if (actor.mp < sk.mpCost) {
      sendToUser(actor.nameKey, { type: 'RTPVP_ERROR', payload: { message: 'MPが足りません！' } });
      return;
    }
    actor.mp -= sk.mpCost;

    if (sk.type === 'HEAL') {
      const heal = Math.min(actor.maxHp - actor.hp, Math.max(40, Math.floor(sk.power * 1.15)));
      actor.hp = Math.min(actor.maxHp, actor.hp + heal);
      pushRtEvent(match, {
        turn: match.turn,
        actorSide: side,
        actorName: actor.name,
        targetSide: side,
        targetName: actor.name,
        actionType: 'SKILL',
        actionName: sk.name,
        amount: heal,
        isHeal: true,
        tag: '回復',
        text: `✨ ${actor.name} の【${sk.name}】！ HPが ${heal.toLocaleString()} 回復！`,
      });
      advanceTurn(match);
      return;
    }

    if (sk.type === 'BUFF') {
      actor.status = null;
      actor.atkDebuffPct = 0;
      actor.atkDebuffTurns = 0;
      actor.guarding = true;
      const regenHp = Math.min(actor.maxHp - actor.hp, Math.max(25, Math.floor(actor.maxHp * 0.12)));
      actor.hp = Math.min(actor.maxHp, actor.hp + regenHp);
      const healPart = regenHp > 0 ? ` HP+${regenHp.toLocaleString()}` : '';
      pushRtEvent(match, {
        turn: match.turn,
        actorSide: side,
        actorName: actor.name,
        targetSide: side,
        targetName: actor.name,
        actionType: 'SKILL',
        actionName: sk.name,
        amount: regenHp,
        isHeal: regenHp > 0,
        tag: '強化・浄化',
        text: `✨ ${actor.name} の【${sk.name}】！ 弱体/異常を解除し防御態勢！${healPart}`,
      });
      advanceTurn(match);
      return;
    }

    const extraNotes: string[] = [];
    if (sk.debuffAtkPct) {
      target.atkDebuffPct = Math.max(target.atkDebuffPct, sk.debuffAtkPct);
      target.atkDebuffTurns = sk.debuffTurns ?? 3;
      extraNotes.push(`ATK-${Math.round(sk.debuffAtkPct * 100)}%`);
    }
    if (sk.sealEnemySkills) {
      target.sealTurns = sk.sealTurns ?? 3;
      extraNotes.push('スキル封印');
    }
    if (sk.inflictsStatus) {
      const chance = Math.min(1, sk.statusChance ?? 0.75);
      if (Math.random() <= chance) {
        target.status = { type: sk.inflictsStatus, ...(sk.inflictsStatus === 'CONFUSION' ? { turnsRemaining: 3 } : {}) };
        extraNotes.push(
          sk.inflictsStatus === 'POISON' ? '毒' :
          sk.inflictsStatus === 'TOXIC' ? '猛毒' :
          sk.inflictsStatus === 'PARALYSIS' ? '麻痺' :
          sk.inflictsStatus === 'BURN' ? 'やけど' : '混乱'
        );
      }
    }

    if (sk.power <= 0) {
      pushRtEvent(match, {
        turn: match.turn,
        actorSide: side,
        actorName: actor.name,
        targetSide: oppSide,
        targetName: target.name,
        actionType: 'SKILL',
        actionName: sk.name,
        tag: extraNotes.join('・') || '補助',
        text: `🔮 ${actor.name} の【${sk.name}】！ ${target.name} に ${extraNotes.join('・') || '効果付与'}！`,
      });
      advanceTurn(match);
      return;
    }

    const isCrit = Math.random() < 0.22;
    let dmg = Math.max(12, Math.floor(((effectiveAtk + sk.power * 0.9) * (0.92 + Math.random() * 0.22) - target.def * 0.32) * burnMult));
    if (isCrit) dmg = Math.floor(dmg * 1.5);
    if (target.guarding) dmg = Math.max(1, Math.floor(dmg * 0.5));
    target.hp = Math.max(0, target.hp - dmg);

    pushRtEvent(match, {
      turn: match.turn,
      actorSide: side,
      actorName: actor.name,
      targetSide: oppSide,
      targetName: target.name,
      actionType: 'SKILL',
      actionName: sk.name,
      amount: dmg,
      isCrit,
      tag: extraNotes.length > 0 ? extraNotes.join('・') : isCrit ? '会心！' : target.guarding ? 'ガード' : undefined,
      text: `💥 ${actor.name} の【${sk.name}】！${isCrit ? ' 会心！' : ''} ${target.name} に ${dmg.toLocaleString()} ダメージ！${extraNotes.length > 0 ? ` [${extraNotes.join('・')}]` : ''}`,
    });

    if (target.hp <= 0) {
      finalizeRtMatch(match, side, `${actor.name} の【${sk.name}】で撃破`);
      return;
    }
    advanceTurn(match);
    return;
  }

  // Standard ATTACK
  const isCrit = Math.random() < 0.2;
  const isDouble = Math.random() < 0.14;
  let dmg = Math.max(10, Math.floor((effectiveAtk * (0.9 + Math.random() * 0.24) - target.def * 0.34) * burnMult));
  if (isCrit) dmg = Math.floor(dmg * 1.5);
  if (isDouble) dmg = Math.floor(dmg * 1.4);
  if (target.guarding) dmg = Math.max(1, Math.floor(dmg * 0.5));
  target.hp = Math.max(0, target.hp - dmg);

  pushRtEvent(match, {
    turn: match.turn,
    actorSide: side,
    actorName: actor.name,
    targetSide: oppSide,
    targetName: target.name,
    actionType: 'ATTACK',
    actionName: '通常攻撃',
    amount: dmg,
    isCrit,
    isDouble,
    tag: isCrit ? '会心！' : isDouble ? '連撃！' : target.guarding ? 'ガード' : undefined,
    text: `⚔️ ${actor.name} の攻撃！${isCrit ? ' 会心！' : ''}${isDouble ? ' 連撃！' : ''} ${target.name} に ${dmg.toLocaleString()} ダメージ！`,
  });

  if (target.hp <= 0) {
    finalizeRtMatch(match, side, `${actor.name} の猛攻で撃破`);
    return;
  }
  advanceTurn(match);
}

// ==================== WEBSOCKET ====================

function getLiveOnlineCount(): number {
  let count = 0;
  for (const ws of connectedClients) {
    if (ws.readyState === WebSocket.OPEN) count++;
    else connectedClients.delete(ws);
  }
  return count;
}

setInterval(() => {
  const before = connectedClients.size;
  for (const ws of connectedClients) {
    const alive = (ws as WebSocket & { isAlive?: boolean }).isAlive;
    if (alive === false || ws.readyState !== WebSocket.OPEN) {
      connectedClients.delete(ws);
      try { ws.terminate(); } catch { /* ignore */ }
      continue;
    }
    (ws as WebSocket & { isAlive?: boolean }).isAlive = false;
    try { ws.ping(); } catch { connectedClients.delete(ws); }
  }
  if (connectedClients.size !== before) {
    broadcast({ type: 'ONLINE_COUNT', payload: { onlineCount: getLiveOnlineCount() } });
  }
}, 10_000);

wss.on('connection', (ws: WebSocket) => {
  (ws as WebSocket & { isAlive?: boolean }).isAlive = true;
  ws.on('pong', () => {
    (ws as WebSocket & { isAlive?: boolean }).isAlive = true;
  });
  connectedClients.add(ws);

  ws.send(JSON.stringify({
    type: 'INIT_STATE',
    payload: {
      onlineCount: getLiveOnlineCount(),
      messages: store.messages,
      listings: store.market.map(publicListing),
      ranking: buildTop50Ranking(),
      raid: buildWorldRaidPayload(),
    },
  }));

  broadcast({
    type: 'ONLINE_COUNT',
    payload: { onlineCount: getLiveOnlineCount() },
  });

  ws.on('message', (raw: Buffer | string) => {
    try {
      const parsed = JSON.parse(raw.toString());

      if (parsed.type === 'CHAT_MESSAGE') {
        const text = typeof parsed.text === 'string' ? parsed.text.trim().slice(0, 500) : '';
        if (!text) return;

        const senderName = typeof parsed.senderName === 'string' && parsed.senderName.trim()
          ? parsed.senderName.trim().slice(0, 30)
          : '名無しの狩人';
        const senderHr = Math.max(1, Math.min(999, Number(parsed.senderHr) || 1));

        const rawRoom = String(parsed.room || 'ALL');
        const room: ChatRoom =
          rawRoom === 'FARM' || rawRoom === 'GUIDE' || rawRoom === 'TALK' || rawRoom === 'BLESSING'
            ? rawRoom
            : 'ALL';

        const msg: ChatMessage = {
          id: typeof parsed.id === 'string' && parsed.id ? parsed.id : `msg_${Date.now()}_${crypto.randomBytes(3).toString('hex')}`,
          senderName,
          senderHr,
          text,
          timestamp: Date.now(),
          source: 'CHAT',
          room,
        };

        if (store.messages.some(m => m.id === msg.id)) return;
        store.messages.push(msg);
        store.messages = trimServerMessages(store.messages);
        saveStore();

        broadcast({
          type: 'NEW_CHAT_MESSAGE',
          payload: msg,
        });
        pushChatToGas(msg);
        return;
      }

      // --- REAL-TIME PVP AUTH ---
      if (parsed.type === 'RTPVP_AUTH') {
        const token = typeof parsed.token === 'string' ? parsed.token.trim() : '';
        if (!token) {
          const prevKey = wsUserMap.get(ws);
          if (prevKey) {
            removeFromQueueAndRooms(prevKey);
            wsUserMap.delete(ws);
            if (userWsMap.get(prevKey) === ws) userWsMap.delete(prevKey);
            broadcastRtLobby();
          }
          return;
        }
        const sess = sessions.get(token);
        if (!sess || sess.expiresAt < Date.now() || !store.accounts[sess.nameKey]) {
          sendJson(ws, { type: 'RTPVP_ERROR', payload: { message: '認証セッションが無効です。再ログインしてください。' } });
          return;
        }
        const nameKey = sess.nameKey;
        const dcTimer = userDisconnectTimers.get(nameKey);
        if (dcTimer) {
          clearTimeout(dcTimer);
          userDisconnectTimers.delete(nameKey);
        }
        wsUserMap.set(ws, nameKey);
        userWsMap.set(nameKey, ws);
        broadcastRtLobby();

        // Resume active match immediately if player is in one
        const activeRoomId = userActiveMatch.get(nameKey);
        if (activeRoomId) {
          const activeMatch = rtMatches.get(activeRoomId);
          if (activeMatch && activeMatch.status === 'ACTIVE') {
            sendJson(ws, { type: 'RTPVP_ROOM_UPDATE', payload: serializeRtMatch(activeMatch) });
          }
        }
        return;
      }

      const authedKey = wsUserMap.get(ws);
      if (parsed.type === 'RTPVP_LOBBY_REQUEST') {
        broadcastRtLobby();
        return;
      }
      if (!authedKey || !store.accounts[authedKey]) {
        if (String(parsed.type || '').startsWith('RTPVP_')) {
          sendJson(ws, { type: 'RTPVP_ERROR', payload: { message: 'リアルタイム対戦にはアカウントログインが必要です。' } });
        }
        return;
      }

      if (parsed.type === 'RTPVP_QUEUE_JOIN') {
        if (userActiveMatch.has(authedKey)) {
          sendJson(ws, { type: 'RTPVP_ERROR', payload: { message: 'すでに対戦中です。' } });
          return;
        }
        if (!store.accounts[authedKey].hunterState) {
          sendJson(ws, { type: 'RTPVP_ERROR', payload: { message: '先にセーブデータを同期してください。' } });
          return;
        }
        if (!rtQueue.includes(authedKey)) rtQueue.push(authedKey);
        // Pair immediately when 2 real players are queued
        while (rtQueue.length >= 2) {
          const keyA = rtQueue.shift()!;
          const keyB = rtQueue.shift()!;
          if (keyA === keyB || !userWsMap.has(keyA) || !userWsMap.has(keyB)) {
            if (userWsMap.has(keyA) && !rtQueue.includes(keyA)) rtQueue.unshift(keyA);
            if (userWsMap.has(keyB) && keyA !== keyB && !rtQueue.includes(keyB)) rtQueue.unshift(keyB);
            break;
          }
          startRtMatch(keyA, keyB);
        }
        broadcastRtLobby();
        return;
      }

      if (parsed.type === 'RTPVP_QUEUE_LEAVE') {
        const idx = rtQueue.indexOf(authedKey);
        if (idx >= 0) rtQueue.splice(idx, 1);
        broadcastRtLobby();
        return;
      }

      if (parsed.type === 'RTPVP_CREATE_ROOM') {
        if (userActiveMatch.has(authedKey)) return;
        removeFromQueueAndRooms(authedKey);
        const rawCode = typeof parsed.code === 'string' ? parsed.code.trim().toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6) : '';
        const code = rawCode || String(Math.floor(1000 + Math.random() * 9000));
        if (rtPrivateRooms.has(code)) {
          sendJson(ws, { type: 'RTPVP_ERROR', payload: { message: `ルームコード「${code}」は既に使われています。` } });
          return;
        }
        rtPrivateRooms.set(code, { code, hostKey: authedKey, createdAt: Date.now() });
        sendJson(ws, { type: 'RTPVP_ROOM_CREATED', payload: { code } });
        broadcastRtLobby();
        return;
      }

      if (parsed.type === 'RTPVP_CANCEL_ROOM') {
        for (const [code, r] of rtPrivateRooms.entries()) {
          if (r.hostKey === authedKey) rtPrivateRooms.delete(code);
        }
        broadcastRtLobby();
        return;
      }

      if (parsed.type === 'RTPVP_JOIN_ROOM') {
        if (userActiveMatch.has(authedKey)) return;
        const code = typeof parsed.code === 'string' ? parsed.code.trim().toUpperCase().slice(0, 6) : '';
        const room = rtPrivateRooms.get(code);
        if (!room) {
          sendJson(ws, { type: 'RTPVP_ERROR', payload: { message: `ルームコード「${code}」が見つかりません。` } });
          return;
        }
        if (room.hostKey === authedKey) {
          sendJson(ws, { type: 'RTPVP_ERROR', payload: { message: '自分のルームには参加できません。' } });
          return;
        }
        if (!userWsMap.has(room.hostKey)) {
          rtPrivateRooms.delete(code);
          sendJson(ws, { type: 'RTPVP_ERROR', payload: { message: 'ホストがオフラインになりました。' } });
          broadcastRtLobby();
          return;
        }
        rtPrivateRooms.delete(code);
        startRtMatch(room.hostKey, authedKey, code);
        return;
      }

      if (parsed.type === 'RTPVP_INVITE') {
        const toKey = typeof parsed.targetKey === 'string' ? parsed.targetKey.trim() : '';
        if (!toKey || toKey === authedKey || !userWsMap.has(toKey) || userActiveMatch.has(toKey) || userActiveMatch.has(authedKey)) {
          sendJson(ws, { type: 'RTPVP_ERROR', payload: { message: '相手は現在対戦を受けられない状態です。' } });
          return;
        }
        const fromAcc = store.accounts[authedKey];
        const inviteId = `inv_${Date.now()}_${crypto.randomBytes(2).toString('hex')}`;
        const expiresAt = Date.now() + 25000;
        rtInvites.set(inviteId, { inviteId, fromKey: authedKey, toKey, expiresAt });
        sendToUser(toKey, {
          type: 'RTPVP_INVITE_RECEIVED',
          payload: {
            inviteId,
            fromName: fromAcc.name,
            fromKey: authedKey,
            fromAvatarUrl: fromAcc.avatarUrl || '',
            fromLevel: Math.max(1, Number(fromAcc.hunterState?.level) || 1),
            fromPvpPoints: typeof fromAcc.pvpPoints === 'number' ? fromAcc.pvpPoints : 1000,
            fromPowerScore: computeServerPowerScore(fromAcc.hunterState),
            expiresAt,
          },
        });
        sendJson(ws, { type: 'RTPVP_INVITE_SENT', payload: { targetName: store.accounts[toKey]?.name || '' } });
        return;
      }

      if (parsed.type === 'RTPVP_INVITE_ACCEPT') {
        const inviteId = typeof parsed.inviteId === 'string' ? parsed.inviteId : '';
        const inv = rtInvites.get(inviteId);
        rtInvites.delete(inviteId);
        if (!inv || inv.toKey !== authedKey || inv.expiresAt < Date.now() || !userWsMap.has(inv.fromKey)) {
          sendJson(ws, { type: 'RTPVP_ERROR', payload: { message: '挑戦状の有効期限が切れました。' } });
          return;
        }
        if (userActiveMatch.has(inv.fromKey) || userActiveMatch.has(inv.toKey)) {
          sendJson(ws, { type: 'RTPVP_ERROR', payload: { message: '既に対戦が開始されています。' } });
          return;
        }
        startRtMatch(inv.fromKey, inv.toKey);
        return;
      }

      if (parsed.type === 'RTPVP_INVITE_DECLINE') {
        const inviteId = typeof parsed.inviteId === 'string' ? parsed.inviteId : '';
        const inv = rtInvites.get(inviteId);
        rtInvites.delete(inviteId);
        if (inv) {
          sendToUser(inv.fromKey, {
            type: 'RTPVP_ERROR',
            payload: { message: `${store.accounts[authedKey]?.name || '相手'} は挑戦を辞退しました。` },
          });
        }
        return;
      }

      if (parsed.type === 'RTPVP_ACTION') {
        const roomId = userActiveMatch.get(authedKey);
        if (!roomId) return;
        const match = rtMatches.get(roomId);
        if (!match || match.status !== 'ACTIVE') return;
        const side: 'A' | 'B' | null =
          match.fighterA.nameKey === authedKey ? 'A' :
          match.fighterB.nameKey === authedKey ? 'B' : null;
        if (!side) return;
        const actionType = String(parsed.actionType || 'ATTACK');
        if (actionType !== 'ATTACK' && actionType !== 'GUARD' && actionType !== 'SKILL' && actionType !== 'SURRENDER') return;
        handleRtAction(match, side, {
          actionType,
          skillId: typeof parsed.skillId === 'string' ? parsed.skillId : undefined,
        });
        return;
      }
    } catch (e) {
      console.error('WebSocket parse error:', e);
    }
  });

  ws.on('close', () => {
    connectedClients.delete(ws);
    const key = wsUserMap.get(ws);
    wsUserMap.delete(ws);
    if (key && userWsMap.get(key) === ws) {
      userWsMap.delete(key);
      removeFromQueueAndRooms(key);

      const roomId = userActiveMatch.get(key);
      if (roomId) {
        const timer = setTimeout(() => {
          userDisconnectTimers.delete(key);
          if (userWsMap.has(key)) return;
          const m = rtMatches.get(roomId);
          if (m && m.status === 'ACTIVE') {
            const winSide: 'A' | 'B' = m.fighterA.nameKey === key ? 'B' : 'A';
            pushRtEvent(m, {
              turn: m.turn,
              actorSide: winSide === 'A' ? 'B' : 'A',
              actorName: store.accounts[key]?.name || '相手',
              targetSide: winSide,
              targetName: winSide === 'A' ? m.fighterA.name : m.fighterB.name,
              actionType: 'SURRENDER',
              actionName: '切断敗北',
              text: `📡 ${store.accounts[key]?.name || '相手'} の接続が切れたため不戦勝！`,
            });
            finalizeRtMatch(m, winSide, '相手の接続切断');
          }
        }, 12000);
        userDisconnectTimers.set(key, timer);
      }
      broadcastRtLobby();
    }
    broadcast({
      type: 'ONLINE_COUNT',
      payload: { onlineCount: getLiveOnlineCount() },
    });
  });
});

async function startServer() {
  const isProd = process.env.NODE_ENV === 'production';
  if (isProd) {
    app.use(express.static(path.resolve(__dirname, 'dist')));
    app.get('*', (_req, res) => {
      res.sendFile(path.resolve(__dirname, 'dist', 'index.html'));
    });
  } else {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: false,
        ws: false,
        watch: process.env.DISABLE_HMR === 'true' ? null : {},
      },
      appType: 'spa',
    });
    app.get('/@vite/client', async (_req, res, next) => {
      try {
        const result = await vite.transformRequest('/@vite/client');
        if (!result?.code) return next();
        const patched = result.code.replace(
          'transport.connect(createHMRHandler(handleMessage));',
          '/* HMR WebSocket disabled */'
        );
        res.setHeader('Content-Type', 'application/javascript; charset=utf-8');
        res.setHeader('Cache-Control', 'no-cache');
        res.end(patched);
      } catch (err) {
        next(err);
      }
    });
    app.use(vite.middlewares);
  }

  const PORT = Number(process.env.PORT) || 3000;
  server.listen(PORT, '0.0.0.0', () => {
    console.log(`Dragon Hunter Chronicles server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer();
