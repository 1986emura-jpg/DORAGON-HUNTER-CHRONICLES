import {
  collection,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import { signInWithPopup, signOut, User } from 'firebase/auth';
import {
  auth,
  db,
  googleProvider,
  handleFirestoreError,
  isFirebaseReady,
  OperationType,
} from '../firebase';
import { HunterState } from '../types/game';

export type SavePartId =
  | 'core'
  | 'weapons'
  | 'armors'
  | 'skills'
  | 'monsters'
  | 'inventory'
  | 'cooking';

const PART_IDS: SavePartId[] = [
  'core',
  'weapons',
  'armors',
  'skills',
  'monsters',
  'inventory',
  'cooking',
];

const SCHEMA_VERSION = 1;

interface PartitionData {
  partId: SavePartId;
  hash: string;
  itemCount: number;
  payload: Record<string, unknown>;
}

const lastWrittenHashByUid = new Map<string, Partial<Record<SavePartId, string>>>();
const existingPartsByUid = new Map<string, Set<SavePartId>>();
const profileExistsByUid = new Map<string, boolean>();
let lastProfileSignatureByUid = new Map<string, string>();
let quotaBackoffUntil = 0;

function sanitizeValue(value: unknown): unknown {
  if (value === undefined) return null;
  if (value === null || typeof value === 'number' || typeof value === 'boolean') return value;
  if (typeof value === 'string') {
    // Never store raw base64 blobs inside Firestore documents
    if (value.startsWith('data:')) return '';
    return value;
  }
  if (Array.isArray(value)) {
    return value.map(item => sanitizeValue(item));
  }
  if (typeof value === 'object') {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
      if (v !== undefined) {
        out[k] = sanitizeValue(v);
      }
    }
    return out;
  }
  return null;
}

function fastHash(input: string): string {
  // Deterministic 64-bit-like dual FNV-1a hex digest for cheap diff detection
  let h1 = 0x811c9dc5;
  let h2 = 0x01000193;
  for (let i = 0; i < input.length; i++) {
    const c = input.charCodeAt(i);
    h1 ^= c;
    h1 = Math.imul(h1, 0x01000193);
    h2 ^= c + (i & 0xff);
    h2 = Math.imul(h2, 0x85ebca6b);
  }
  return `${(h1 >>> 0).toString(16)}_${(h2 >>> 0).toString(16)}_${input.length.toString(16)}`;
}

function buildPartitions(hunter: HunterState): PartitionData[] {
  const corePayload = sanitizeValue({
    name: hunter.name || 'ハンター',
    hr: Math.max(1, Math.min(9999, Math.floor(hunter.hr || 1))),
    level: Math.max(1, Math.min(9999, Math.floor(hunter.level || 1))),
    exp: hunter.exp || 0,
    maxExp: hunter.maxExp || 100,
    hp: hunter.hp || 0,
    maxHp: hunter.maxHp || 100,
    mp: hunter.mp || 0,
    maxMp: hunter.maxMp || 50,
    baseAtk: hunter.baseAtk || 10,
    baseDef: hunter.baseDef || 10,
    baseSpd: hunter.baseSpd || 10,
    tension: hunter.tension || 0,
    gold: hunter.gold || 0,
    gems: hunter.gems || 0,
    equippedWeapon: hunter.equippedWeapon,
    subWeapon: hunter.subWeapon ?? null,
    equippedArmor: hunter.equippedArmor,
    equippedAccessory: hunter.equippedAccessory ?? null,
    equippedSkills: hunter.equippedSkills || [],
    equippedUniqueSkill: hunter.equippedUniqueSkill ?? null,
    tactic: hunter.tactic || 'BALANCED',
    clearedQuestIds: hunter.clearedQuestIds || [],
    status: hunter.status ?? null,
    activeStatuses: hunter.activeStatuses || [],
    lastLoginDate: hunter.lastLoginDate || '',
    loginStreak: hunter.loginStreak || 1,
    currentJobId: hunter.currentJobId || 'WARRIOR',
    jobHrs: hunter.jobHrs || {},
    equippedTitleId: hunter.equippedTitleId ?? null,
    claimedRankKey: hunter.claimedRankKey ?? null,
    claimedRank1WeekKey: hunter.claimedRank1WeekKey ?? null,
    flags: {
      releaseBonusClaimed: Boolean(hunter.releaseBonusClaimed),
      apologyRewardClaimed: Boolean(hunter.apologyRewardClaimed),
      dungeonNormalCleared: Boolean(hunter.dungeonNormalCleared),
      dungeonUraCleared: Boolean(hunter.dungeonUraCleared),
      dungeonDangerCleared: Boolean(hunter.dungeonDangerCleared),
      hasDragonOniAura: Boolean(hunter.hasDragonOniAura),
      dragonOniAuraEnabled: hunter.dragonOniAuraEnabled !== false,
      achievedRank1Power: Boolean(hunter.achievedRank1Power),
      achievedRank1Dungeon: Boolean(hunter.achievedRank1Dungeon),
      achievedRank1Pvp: Boolean(hunter.achievedRank1Pvp),
      achievedAllRank1: Boolean(hunter.achievedAllRank1),
    },
    progress: {
      dungeonFloorReached: hunter.dungeonFloorReached || 0,
      uraDungeonFloorReached: hunter.uraDungeonFloorReached || 0,
      dangerDungeonFloorReached: hunter.dangerDungeonFloorReached || 0,
      infiniteDungeonFloorReached: hunter.infiniteDungeonFloorReached || 1,
      totalKills: hunter.totalKills || 0,
      totalBattles: hunter.totalBattles || 0,
      casinoWins: hunter.casinoWins || 0,
      defeatedMonsterIds: hunter.defeatedMonsterIds || [],
      bossRushBest: hunter.bossRushBest || 0,
      totalLoginDays: hunter.totalLoginDays || 1,
      monsterBreedingCount: hunter.monsterBreedingCount || 0,
      alchemyCount: hunter.alchemyCount || 0,
      dailyMutationClearedDate: hunter.dailyMutationClearedDate || '',
      activeAuraId: hunter.activeAuraId || '',
      unlockedAuraIds: hunter.unlockedAuraIds || [],
      claimedTotalLoginDays: hunter.claimedTotalLoginDays || [],
      claimedAchievementIds: hunter.claimedAchievementIds || [],
      hrExamsCleared: hunter.hrExamsCleared || [],
      loadoutPresets: hunter.loadoutPresets || [],
      rentedFriendName: hunter.rentedFriendName || '',
      rentedFriendPower: hunter.rentedFriendPower || 0,
      rentedFriendElement: hunter.rentedFriendElement || '',
    },
  }) as Record<string, unknown>;

  const weaponsPayload = sanitizeValue({
    items: hunter.ownedWeapons || [],
  }) as Record<string, unknown>;

  const armorsPayload = sanitizeValue({
    items: hunter.ownedArmors || [],
    accessories: hunter.ownedAccessories || [],
  }) as Record<string, unknown>;

  const skillsPayload = sanitizeValue({
    items: hunter.ownedSkills || [],
    unique: hunter.ownedUniqueSkills || [],
  }) as Record<string, unknown>;

  const monstersPayload = sanitizeValue({
    recruited: hunter.recruitedMonsters || [],
    activePartyIds: hunter.activePartyIds || [],
    trainingMonsters: hunter.trainingMonsters || [],
  }) as Record<string, unknown>;

  const inventoryPayload = sanitizeValue({
    items: hunter.inventory || [],
  }) as Record<string, unknown>;

  const cookingPayload = sanitizeValue({
    cookedCountMap: hunter.cookedCountMap || {},
    foodHiddenBonus: hunter.foodHiddenBonus || {},
  }) as Record<string, unknown>;

  const raw: Array<{ partId: SavePartId; itemCount: number; payload: Record<string, unknown> }> = [
    { partId: 'core', itemCount: (hunter.clearedQuestIds || []).length, payload: corePayload },
    { partId: 'weapons', itemCount: (hunter.ownedWeapons || []).length, payload: weaponsPayload },
    { partId: 'armors', itemCount: (hunter.ownedArmors || []).length, payload: armorsPayload },
    {
      partId: 'skills',
      itemCount: (hunter.ownedSkills || []).length + (hunter.ownedUniqueSkills || []).length,
      payload: skillsPayload,
    },
    {
      partId: 'monsters',
      itemCount: (hunter.recruitedMonsters || []).length,
      payload: monstersPayload,
    },
    { partId: 'inventory', itemCount: (hunter.inventory || []).length, payload: inventoryPayload },
    {
      partId: 'cooking',
      itemCount: Object.keys(hunter.cookedCountMap || {}).length,
      payload: cookingPayload,
    },
  ];

  return raw.map(entry => ({
    partId: entry.partId,
    itemCount: Math.max(0, Math.min(20000, Math.floor(entry.itemCount))),
    payload: entry.payload,
    hash: fastHash(JSON.stringify(entry.payload)),
  }));
}

function isQuotaError(error: unknown): boolean {
  const msg = error instanceof Error ? error.message.toLowerCase() : String(error).toLowerCase();
  return msg.includes('resource-exhausted') || msg.includes('quota');
}

export function clearFirestoreSaveCache(uid?: string): void {
  if (uid) {
    lastWrittenHashByUid.delete(uid);
    existingPartsByUid.delete(uid);
    profileExistsByUid.delete(uid);
    lastProfileSignatureByUid.delete(uid);
  } else {
    lastWrittenHashByUid.clear();
    existingPartsByUid.clear();
    profileExistsByUid.clear();
    lastProfileSignatureByUid.clear();
  }
}

export async function signInWithGoogleForCloudSave(): Promise<User | null> {
  if (!isFirebaseReady() || !auth || !googleProvider) {
    throw new Error('現在の環境ではGoogleクラウド連携を利用できません。');
  }
  const result = await signInWithPopup(auth, googleProvider);
  if (result.user) {
    clearFirestoreSaveCache(result.user.uid);
  }
  return result.user;
}

export async function signOutGoogleCloudSave(): Promise<void> {
  if (!auth) return;
  const uid = auth.currentUser?.uid;
  await signOut(auth);
  if (uid) clearFirestoreSaveCache(uid);
}

async function ensureKnownState(uid: string): Promise<void> {
  if (!db) return;
  if (!profileExistsByUid.has(uid)) {
    const profileRef = doc(db, 'users', uid);
    try {
      const snap = await getDoc(profileRef);
      profileExistsByUid.set(uid, snap.exists());
    } catch (error) {
      if (isQuotaError(error)) {
        quotaBackoffUntil = Date.now() + 60_000;
        return;
      }
      handleFirestoreError(error, OperationType.GET, `users/${uid}`);
    }
  }

  if (!existingPartsByUid.has(uid)) {
    const partsQuery = query(
      collection(db, 'users', uid, 'saveParts'),
      where('ownerId', '==', uid),
      limit(10)
    );
    try {
      const snap = await getDocs(partsQuery);
      const set = new Set<SavePartId>();
      const hashMap: Partial<Record<SavePartId, string>> = {};
      snap.forEach(d => {
        const id = d.id as SavePartId;
        if (PART_IDS.includes(id)) {
          set.add(id);
          const data = d.data();
          if (typeof data?.hash === 'string') {
            hashMap[id] = data.hash;
          }
        }
      });
      existingPartsByUid.set(uid, set);
      lastWrittenHashByUid.set(uid, hashMap);
    } catch (error) {
      if (isQuotaError(error)) {
        quotaBackoffUntil = Date.now() + 60_000;
        return;
      }
      handleFirestoreError(error, OperationType.LIST, `users/${uid}/saveParts`);
    }
  }
}

export interface SyncResult {
  synced: boolean;
  writtenParts: SavePartId[];
  skippedReason?: string;
}

export async function syncHunterToFirestore(
  hunter: HunterState,
  options?: { forceAll?: boolean }
): Promise<SyncResult> {
  if (!isFirebaseReady() || !db || !auth?.currentUser) {
    return { synced: false, writtenParts: [], skippedReason: 'unauthenticated' };
  }
  const user = auth.currentUser;
  if (!user.emailVerified) {
    return { synced: false, writtenParts: [], skippedReason: 'email_unverified' };
  }
  if (Date.now() < quotaBackoffUntil) {
    return { synced: false, writtenParts: [], skippedReason: 'quota_backoff' };
  }

  const uid = user.uid;
  try {
    await ensureKnownState(uid);
  } catch {
    return { synced: false, writtenParts: [], skippedReason: 'probe_failed' };
  }

  const safeName = (hunter.name || 'ハンター').trim().slice(0, 40) || 'ハンター';
  const safeLevel = Math.max(1, Math.min(9999, Math.floor(hunter.level || 1)));
  const safeHr = Math.max(1, Math.min(9999, Math.floor(hunter.hr || 1)));
  const profileSig = `${safeName}|${safeLevel}|${safeHr}|${SCHEMA_VERSION}`;

  // 1) Update owner metadata only when changed
  const profileRef = doc(db, 'users', uid);
  const profileExists = profileExistsByUid.get(uid) === true;
  if (options?.forceAll || lastProfileSignatureByUid.get(uid) !== profileSig || !profileExists) {
    try {
      if (profileExists) {
        await updateDoc(profileRef, {
          hunterName: safeName,
          level: safeLevel,
          hr: safeHr,
          version: SCHEMA_VERSION,
          updatedAt: serverTimestamp(),
        });
      } else {
        await setDoc(profileRef, {
          ownerId: uid,
          hunterName: safeName,
          level: safeLevel,
          hr: safeHr,
          version: SCHEMA_VERSION,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        profileExistsByUid.set(uid, true);
      }
      lastProfileSignatureByUid.set(uid, profileSig);
    } catch (error) {
      if (isQuotaError(error)) {
        quotaBackoffUntil = Date.now() + 60_000;
        return { synced: false, writtenParts: [], skippedReason: 'quota_exceeded' };
      }
      handleFirestoreError(
        error,
        profileExists ? OperationType.UPDATE : OperationType.CREATE,
        `users/${uid}`
      );
    }
  }

  // 2) Write ONLY changed split-save partitions
  const partitions = buildPartitions(hunter);
  const prevHashes = lastWrittenHashByUid.get(uid) || {};
  const existingSet = existingPartsByUid.get(uid) || new Set<SavePartId>();
  const writtenParts: SavePartId[] = [];

  for (const part of partitions) {
    if (!options?.forceAll && prevHashes[part.partId] === part.hash && existingSet.has(part.partId)) {
      continue;
    }
    const partRef = doc(db, 'users', uid, 'saveParts', part.partId);
    const exists = existingSet.has(part.partId);
    try {
      if (exists) {
        await updateDoc(partRef, {
          hash: part.hash,
          itemCount: part.itemCount,
          payload: part.payload,
          updatedAt: serverTimestamp(),
        });
      } else {
        await setDoc(partRef, {
          ownerId: uid,
          partId: part.partId,
          hash: part.hash,
          itemCount: part.itemCount,
          payload: part.payload,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        existingSet.add(part.partId);
      }
      prevHashes[part.partId] = part.hash;
      writtenParts.push(part.partId);
    } catch (error) {
      if (isQuotaError(error)) {
        quotaBackoffUntil = Date.now() + 60_000;
        break;
      }
      handleFirestoreError(
        error,
        exists ? OperationType.UPDATE : OperationType.CREATE,
        `users/${uid}/saveParts/${part.partId}`
      );
    }
  }

  lastWrittenHashByUid.set(uid, prevHashes);
  existingPartsByUid.set(uid, existingSet);
  return { synced: true, writtenParts };
}

export async function loadHunterFromFirestore(baseState: HunterState): Promise<HunterState | null> {
  if (!isFirebaseReady() || !db || !auth?.currentUser) return null;
  const uid = auth.currentUser.uid;
  const partsQuery = query(
    collection(db, 'users', uid, 'saveParts'),
    where('ownerId', '==', uid),
    limit(10)
  );

  let snap;
  try {
    snap = await getDocs(partsQuery);
  } catch (error) {
    if (isQuotaError(error)) {
      quotaBackoffUntil = Date.now() + 60_000;
      return null;
    }
    handleFirestoreError(error, OperationType.LIST, `users/${uid}/saveParts`);
  }

  if (snap.empty) return null;

  const existingSet = new Set<SavePartId>();
  const hashMap: Partial<Record<SavePartId, string>> = {};
  const byPart: Partial<Record<SavePartId, Record<string, unknown>>> = {};

  snap.forEach(d => {
    const id = d.id as SavePartId;
    if (!PART_IDS.includes(id)) return;
    const data = d.data();
    if (data && typeof data.payload === 'object' && data.payload !== null) {
      existingSet.add(id);
      if (typeof data.hash === 'string') hashMap[id] = data.hash;
      byPart[id] = data.payload as Record<string, unknown>;
    }
  });

  existingPartsByUid.set(uid, existingSet);
  lastWrittenHashByUid.set(uid, hashMap);
  profileExistsByUid.set(uid, true);

  const core = byPart.core || {};
  const flags = (core.flags as Record<string, unknown> | undefined) || {};
  const progress = (core.progress as Record<string, unknown> | undefined) || {};

  const merged: HunterState = {
    ...baseState,
    name: typeof core.name === 'string' ? core.name : baseState.name,
    hr: typeof core.hr === 'number' ? core.hr : baseState.hr,
    level: typeof core.level === 'number' ? core.level : baseState.level,
    exp: typeof core.exp === 'number' ? core.exp : baseState.exp,
    maxExp: typeof core.maxExp === 'number' ? core.maxExp : baseState.maxExp,
    hp: typeof core.hp === 'number' ? core.hp : baseState.hp,
    maxHp: typeof core.maxHp === 'number' ? core.maxHp : baseState.maxHp,
    mp: typeof core.mp === 'number' ? core.mp : baseState.mp,
    maxMp: typeof core.maxMp === 'number' ? core.maxMp : baseState.maxMp,
    baseAtk: typeof core.baseAtk === 'number' ? core.baseAtk : baseState.baseAtk,
    baseDef: typeof core.baseDef === 'number' ? core.baseDef : baseState.baseDef,
    baseSpd: typeof core.baseSpd === 'number' ? core.baseSpd : baseState.baseSpd,
    tension: typeof core.tension === 'number' ? core.tension : baseState.tension,
    gold: typeof core.gold === 'number' ? core.gold : baseState.gold,
    gems: typeof core.gems === 'number' ? core.gems : baseState.gems,
    equippedWeapon: (core.equippedWeapon as HunterState['equippedWeapon']) || baseState.equippedWeapon,
    subWeapon: (core.subWeapon as HunterState['subWeapon']) ?? baseState.subWeapon,
    equippedArmor: (core.equippedArmor as HunterState['equippedArmor']) || baseState.equippedArmor,
    equippedAccessory:
      (core.equippedAccessory as HunterState['equippedAccessory']) ?? baseState.equippedAccessory ?? null,
    equippedSkills: Array.isArray(core.equippedSkills)
      ? (core.equippedSkills as HunterState['equippedSkills'])
      : baseState.equippedSkills,
    equippedUniqueSkill:
      (core.equippedUniqueSkill as HunterState['equippedUniqueSkill']) ??
      baseState.equippedUniqueSkill,
    tactic: (core.tactic as HunterState['tactic']) || baseState.tactic,
    clearedQuestIds: Array.isArray(core.clearedQuestIds)
      ? (core.clearedQuestIds as string[])
      : baseState.clearedQuestIds,
    status: (core.status as HunterState['status']) ?? baseState.status,
    activeStatuses: Array.isArray(core.activeStatuses)
      ? (core.activeStatuses as HunterState['activeStatuses'])
      : baseState.activeStatuses,
    lastLoginDate:
      typeof core.lastLoginDate === 'string' ? core.lastLoginDate : baseState.lastLoginDate,
    loginStreak: typeof core.loginStreak === 'number' ? core.loginStreak : baseState.loginStreak,
    currentJobId: (core.currentJobId as HunterState['currentJobId']) || baseState.currentJobId,
    jobHrs: (core.jobHrs as HunterState['jobHrs']) || baseState.jobHrs,
    equippedTitleId:
      (core.equippedTitleId as HunterState['equippedTitleId']) ?? baseState.equippedTitleId,
    claimedRankKey:
      (core.claimedRankKey as HunterState['claimedRankKey']) ?? baseState.claimedRankKey,
    claimedRank1WeekKey:
      (core.claimedRank1WeekKey as HunterState['claimedRank1WeekKey']) ??
      baseState.claimedRank1WeekKey,
    releaseBonusClaimed:
      typeof flags.releaseBonusClaimed === 'boolean'
        ? flags.releaseBonusClaimed
        : baseState.releaseBonusClaimed,
    apologyRewardClaimed:
      typeof flags.apologyRewardClaimed === 'boolean'
        ? flags.apologyRewardClaimed
        : baseState.apologyRewardClaimed,
    dungeonNormalCleared:
      typeof flags.dungeonNormalCleared === 'boolean'
        ? flags.dungeonNormalCleared
        : baseState.dungeonNormalCleared,
    dungeonUraCleared:
      typeof flags.dungeonUraCleared === 'boolean'
        ? flags.dungeonUraCleared
        : baseState.dungeonUraCleared,
    dungeonDangerCleared:
      typeof flags.dungeonDangerCleared === 'boolean'
        ? flags.dungeonDangerCleared
        : baseState.dungeonDangerCleared,
    hasDragonOniAura:
      typeof flags.hasDragonOniAura === 'boolean'
        ? flags.hasDragonOniAura
        : baseState.hasDragonOniAura,
    dragonOniAuraEnabled:
      typeof flags.dragonOniAuraEnabled === 'boolean'
        ? flags.dragonOniAuraEnabled
        : baseState.dragonOniAuraEnabled,
    achievedRank1Power:
      typeof flags.achievedRank1Power === 'boolean'
        ? flags.achievedRank1Power
        : baseState.achievedRank1Power,
    achievedRank1Dungeon:
      typeof flags.achievedRank1Dungeon === 'boolean'
        ? flags.achievedRank1Dungeon
        : baseState.achievedRank1Dungeon,
    achievedRank1Pvp:
      typeof flags.achievedRank1Pvp === 'boolean'
        ? flags.achievedRank1Pvp
        : baseState.achievedRank1Pvp,
    achievedAllRank1:
      typeof flags.achievedAllRank1 === 'boolean'
        ? flags.achievedAllRank1
        : baseState.achievedAllRank1,
    dungeonFloorReached:
      typeof progress.dungeonFloorReached === 'number'
        ? progress.dungeonFloorReached
        : baseState.dungeonFloorReached,
    uraDungeonFloorReached:
      typeof progress.uraDungeonFloorReached === 'number'
        ? progress.uraDungeonFloorReached
        : baseState.uraDungeonFloorReached,
    dangerDungeonFloorReached:
      typeof progress.dangerDungeonFloorReached === 'number'
        ? progress.dangerDungeonFloorReached
        : baseState.dangerDungeonFloorReached,
    infiniteDungeonFloorReached:
      typeof progress.infiniteDungeonFloorReached === 'number'
        ? progress.infiniteDungeonFloorReached
        : baseState.infiniteDungeonFloorReached,
    totalKills:
      typeof progress.totalKills === 'number' ? progress.totalKills : baseState.totalKills,
    totalBattles:
      typeof progress.totalBattles === 'number' ? progress.totalBattles : baseState.totalBattles,
    casinoWins:
      typeof progress.casinoWins === 'number' ? progress.casinoWins : baseState.casinoWins,
    defeatedMonsterIds: Array.isArray(progress.defeatedMonsterIds)
      ? (progress.defeatedMonsterIds as string[])
      : baseState.defeatedMonsterIds,
    bossRushBest: typeof progress.bossRushBest === 'number' ? progress.bossRushBest : baseState.bossRushBest,
    totalLoginDays: typeof progress.totalLoginDays === 'number' ? progress.totalLoginDays : baseState.totalLoginDays,
    monsterBreedingCount: typeof progress.monsterBreedingCount === 'number' ? progress.monsterBreedingCount : baseState.monsterBreedingCount,
    alchemyCount: typeof progress.alchemyCount === 'number' ? progress.alchemyCount : baseState.alchemyCount,
    dailyMutationClearedDate: typeof progress.dailyMutationClearedDate === 'string' && progress.dailyMutationClearedDate
      ? progress.dailyMutationClearedDate
      : baseState.dailyMutationClearedDate,
    activeAuraId: typeof progress.activeAuraId === 'string' && progress.activeAuraId
      ? progress.activeAuraId
      : baseState.activeAuraId,
    unlockedAuraIds: Array.isArray(progress.unlockedAuraIds)
      ? (progress.unlockedAuraIds as string[])
      : baseState.unlockedAuraIds,
    claimedTotalLoginDays: Array.isArray(progress.claimedTotalLoginDays)
      ? (progress.claimedTotalLoginDays as number[])
      : baseState.claimedTotalLoginDays,
    claimedAchievementIds: Array.isArray(progress.claimedAchievementIds)
      ? (progress.claimedAchievementIds as string[])
      : baseState.claimedAchievementIds,
    hrExamsCleared: Array.isArray(progress.hrExamsCleared)
      ? (progress.hrExamsCleared as number[])
      : baseState.hrExamsCleared,
    loadoutPresets: Array.isArray(progress.loadoutPresets)
      ? (progress.loadoutPresets as HunterState['loadoutPresets'])
      : baseState.loadoutPresets,
    rentedFriendName: typeof progress.rentedFriendName === 'string' && progress.rentedFriendName
      ? progress.rentedFriendName
      : baseState.rentedFriendName,
    rentedFriendPower: typeof progress.rentedFriendPower === 'number' ? progress.rentedFriendPower : baseState.rentedFriendPower,
    rentedFriendElement: typeof progress.rentedFriendElement === 'string' && progress.rentedFriendElement
      ? (progress.rentedFriendElement as HunterState['rentedFriendElement'])
      : baseState.rentedFriendElement,
    ownedWeapons: Array.isArray(byPart.weapons?.items)
      ? (byPart.weapons!.items as HunterState['ownedWeapons'])
      : baseState.ownedWeapons,
    ownedArmors: Array.isArray(byPart.armors?.items)
      ? (byPart.armors!.items as HunterState['ownedArmors'])
      : baseState.ownedArmors,
    ownedAccessories: Array.isArray(byPart.armors?.accessories)
      ? (byPart.armors!.accessories as HunterState['ownedAccessories'])
      : baseState.ownedAccessories || [],
    ownedSkills: Array.isArray(byPart.skills?.items)
      ? (byPart.skills!.items as HunterState['ownedSkills'])
      : baseState.ownedSkills,
    ownedUniqueSkills: Array.isArray(byPart.skills?.unique)
      ? (byPart.skills!.unique as HunterState['ownedUniqueSkills'])
      : baseState.ownedUniqueSkills,
    recruitedMonsters: Array.isArray(byPart.monsters?.recruited)
      ? (byPart.monsters!.recruited as HunterState['recruitedMonsters'])
      : baseState.recruitedMonsters,
    activePartyIds: Array.isArray(byPart.monsters?.activePartyIds)
      ? (byPart.monsters!.activePartyIds as string[])
      : baseState.activePartyIds,
    trainingMonsters: Array.isArray(byPart.monsters?.trainingMonsters)
      ? (byPart.monsters!.trainingMonsters as HunterState['trainingMonsters'])
      : baseState.trainingMonsters,
    inventory: Array.isArray(byPart.inventory?.items)
      ? (byPart.inventory!.items as HunterState['inventory'])
      : baseState.inventory,
    cookedCountMap:
      byPart.cooking?.cookedCountMap && typeof byPart.cooking.cookedCountMap === 'object'
        ? (byPart.cooking.cookedCountMap as HunterState['cookedCountMap'])
        : baseState.cookedCountMap,
    foodHiddenBonus:
      byPart.cooking?.foodHiddenBonus && typeof byPart.cooking.foodHiddenBonus === 'object'
        ? (byPart.cooking.foodHiddenBonus as HunterState['foodHiddenBonus'])
        : baseState.foodHiddenBonus,
  };

  return merged;
}
