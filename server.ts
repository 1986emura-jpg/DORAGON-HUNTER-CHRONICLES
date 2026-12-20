import express, { Request, Response, NextFunction } from 'express';
import http from 'http';
import path from 'path';
import fs from 'fs';
import crypto from 'crypto';
import { fileURLToPath } from 'url';
import { WebSocketServer, WebSocket } from 'ws';
import dotenv from 'dotenv';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const DATA_DIR = path.resolve(__dirname, 'data');
const STORE_PATH = path.resolve(DATA_DIR, 'store.json');

interface ChatMessage {
  id: string;
  senderName: string;
  senderHr: number;
  text: string;
  timestamp: number;
  isSystem?: boolean;
  source?: 'CHAT' | 'SHEETS';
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
  itemType: 'WEAPON' | 'ARMOR' | 'SKILL' | 'MONSTER';
  itemData: any;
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

function computeServerPowerScore(state: any): number {
  if (!state || typeof state !== 'object') return 0;
  const subAtk = state.currentJobId === 'MAJIN' && state.subWeapon ? Math.floor((Number(state.subWeapon.atk) || 0) * 0.85) : 0;
  const atk = (Number(state.baseAtk) || 0) + (Number(state.equippedWeapon?.atk) || 0) + subAtk;
  const def = (Number(state.baseDef) || 0) + (Number(state.equippedArmor?.def) || 0);
  const spd = (Number(state.baseSpd) || 0) + (Number(state.equippedWeapon?.spd) || 0) + (Number(state.equippedArmor?.spd) || 0);
  const maxHp = Number(state.maxHp) || 0;
  const maxMp = Number(state.maxMp) || 0;
  const activeIds: string[] = Array.isArray(state.activePartyIds) ? state.activePartyIds : [];
  const party = Array.isArray(state.recruitedMonsters) ? state.recruitedMonsters.filter((m: any) => activeIds.includes(m.id)) : [];
  const partyPower = party.reduce((s: number, m: any) => s + (Number(m.atk) || 0) * 2 + (Number(m.def) || 0) + Math.floor((Number(m.hp) || 0) / 20), 0);
  const questBonus = (Array.isArray(state.clearedQuestIds) ? state.clearedQuestIds.length : 0) * 120;
  const skillBonus = Array.isArray(state.equippedSkills) ? state.equippedSkills.reduce((s: number, sk: any) => s + (Number(sk.power) || 0), 0) : 0;
  const jobHrs = state.jobHrs && typeof state.jobHrs === 'object' ? Object.values(state.jobHrs) : [];
  const jobBonus = jobHrs.reduce((s: number, hr: any) => s + (Number(hr) || 0) * 5, 0);
  return Math.max(0, Math.floor(atk * 4 + def * 3 + spd * 2 + maxHp / 8 + maxMp / 4 + partyPower + questBonus + skillBonus + jobBonus + (Number(state.level) || 1) * 50));
}

function buildTop50Ranking() {
  const entries = Object.values(store.accounts)
    .filter(a => a.hunterState)
    .map(a => {
      const s = a.hunterState;
      return {
        name: a.name,
        avatarUrl: a.avatarUrl || '',
        powerScore: computeServerPowerScore(s),
        level: Math.max(1, Number(s.level) || 1),
        hr: Math.max(1, Number(s.hr) || 1),
        jobName: JOB_LABELS[String(s.currentJobId || 'WARRIOR')] || '戦士',
        clearedQuests: Array.isArray(s.clearedQuestIds) ? s.clearedQuestIds.length : 0,
        updatedAt: a.updatedAt,
      };
    })
    .sort((a, b) => b.powerScore - a.powerScore || b.updatedAt - a.updatedAt)
    .slice(0, 50);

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

interface PersistedStore {
  accounts: Record<string, AccountRecord>;
  messages: ChatMessage[];
  market: MarketListing[];
  friends: Record<string, string[]>;
  friendRequests: FriendRequestRecord[];
}

const DEFAULT_MESSAGES: ChatMessage[] = [
  {
    id: 'msg_welcome_1',
    senderName: 'ギルドマスター',
    senderHr: 99,
    text: '竜都アステリアの集会所チャットへようこそ！自由にメッセージを送信できます。Googleスプレッドシート連携で履歴の同期・保存も可能です。',
    timestamp: Date.now() - 120000,
    isSystem: true,
    source: 'CHAT',
  },
];

function loadStore(): PersistedStore {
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
  };
}

let store: PersistedStore = loadStore();

function saveStore() {
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    const tmpPath = `${STORE_PATH}.tmp`;
    fs.writeFileSync(tmpPath, JSON.stringify(store, null, 2), 'utf-8');
    fs.renameSync(tmpPath, STORE_PATH);
  } catch (err) {
    console.error('Failed to persist store:', err);
  }
}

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

    const stateCopy = initialHunterState ? { ...initialHunterState, name: rawName } : null;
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

    broadcast({
      type: 'LEADERBOARD_UPDATE',
      payload: { ranking: buildTop50Ranking() },
    });

    const token = createSession(nameKey);
    res.status(201).json({
      token,
      account: publicAccount(record),
      hunterState: record.hunterState,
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
  const nextState = {
    ...hunterState,
    name: account.name,
    gold: Math.max(0, Number(hunterState.gold) || 0) + account.pendingGold,
    gems: Math.max(0, Number(hunterState.gems) || 0) + account.pendingGems,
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

// ==================== RANKING (TOP 50) ROUTES ====================

app.get('/api/ranking', (_req: Request, res: Response) => {
  res.json({ ranking: buildTop50Ranking() });
});

app.post('/api/ranking/claim', requireAuth, (req: AuthedRequest, res: Response) => {
  const account = req.account!;
  if (!account.hunterState) {
    return res.status(400).json({ error: '先にセーブデータを同期してください。' });
  }
  const ranking = buildTop50Ranking();
  const mine = ranking.find(r => r.name === account.name);
  if (!mine) {
    return res.status(400).json({ error: '現在ランキング圏外（51位以下）のため受け取れません。' });
  }
  const todayStr = new Date().toISOString().slice(0, 10);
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
    rewardGold: mine.rewardGold,
    rewardGems: mine.rewardGems,
    hunterState: account.hunterState,
  });
});

// ==================== MARKETPLACE ROUTES ====================

app.get('/api/market', (_req: Request, res: Response) => {
  res.json({
    listings: store.market.map(publicListing),
  });
});

app.post('/api/market/list', requireAuth, (req: AuthedRequest, res: Response) => {
  const account = req.account!;
  const { itemType, itemId, currency, price } = req.body || {};

  if (itemType !== 'WEAPON' && itemType !== 'ARMOR' && itemType !== 'SKILL' && itemType !== 'MONSTER') {
    return res.status(400).json({ error: '出品できるのは武器・防具・技・魔物のみです。' });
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

  // Unique ID on transfer to prevent collisions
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
  } else if (listing.itemType === 'MONSTER') {
    state.recruitedMonsters = [...(state.recruitedMonsters || []), uniqueItem];
  }

  // Credit seller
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

  // Announce sale in chat
  const saleMsg: ChatMessage = {
    id: `msg_mkt_${Date.now()}`,
    senderName: 'マーケット報知',
    senderHr: 99,
    text: `「${listing.sellerName}」が出品した「${listing.itemData.name}」が ${listing.price.toLocaleString()} ${listing.currency === 'GOLD' ? 'G' : '竜晶石'} で成立しました！`,
    timestamp: Date.now(),
    isSystem: true,
    source: 'CHAT',
  };
  store.messages.push(saleMsg);
  if (store.messages.length > 200) store.messages.shift();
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

// ==================== CHAT REST FALLBACK ====================

app.get('/api/online-status', (_req, res) => {
  res.json({
    onlineCount: connectedClients.size,
    messages: store.messages,
    listings: store.market.map(publicListing),
    ranking: buildTop50Ranking(),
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
    store.messages.sort((a, b) => a.timestamp - b.timestamp);
    if (store.messages.length > 200) {
      store.messages = store.messages.slice(-200);
    }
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

// ==================== WEBSOCKET ====================

wss.on('connection', (ws: WebSocket) => {
  connectedClients.add(ws);

  ws.send(JSON.stringify({
    type: 'INIT_STATE',
    payload: {
      onlineCount: connectedClients.size,
      messages: store.messages,
      listings: store.market.map(publicListing),
      ranking: buildTop50Ranking(),
    },
  }));

  broadcast({
    type: 'ONLINE_COUNT',
    payload: { onlineCount: connectedClients.size },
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

        const msg: ChatMessage = {
          id: typeof parsed.id === 'string' && parsed.id ? parsed.id : `msg_${Date.now()}_${crypto.randomBytes(3).toString('hex')}`,
          senderName,
          senderHr,
          text,
          timestamp: Date.now(),
          source: 'CHAT',
        };

        if (store.messages.some(m => m.id === msg.id)) return;
        store.messages.push(msg);
        if (store.messages.length > 200) store.messages.shift();
        saveStore();

        broadcast({
          type: 'NEW_CHAT_MESSAGE',
          payload: msg,
        });
      }
    } catch (e) {
      console.error('WebSocket parse error:', e);
    }
  });

  ws.on('close', () => {
    connectedClients.delete(ws);
    broadcast({
      type: 'ONLINE_COUNT',
      payload: { onlineCount: connectedClients.size },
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
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  const PORT = Number(process.env.PORT) || 3000;
  server.listen(PORT, '0.0.0.0', () => {
    console.log(`Dragon Hunter Chronicles server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer();
