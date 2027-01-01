import React, { useState, useEffect, useRef } from 'react';
import { Gift } from 'lucide-react';
import { Header, NavTab } from './components/Header';
import { HubView } from './components/HubView';
import { BattleView } from './components/BattleView';
import { LoadoutView, LoadoutTab } from './components/LoadoutView';
import { PartyView } from './components/PartyView';
import { MaterialsView } from './components/MaterialsView';
import { ShopView } from './components/ShopView';
import { ForgeView, ForgeBattleOrigin, ForgeDetailItem } from './components/ForgeView';
import { GachaView } from './components/GachaView';
import { MarketView } from './components/MarketView';
import { JobsView } from './components/JobsView';
import { RankingView } from './components/RankingView';
import { FriendsView } from './components/FriendsView';
import { DungeonView } from './components/DungeonView';
import { ChatView } from './components/ChatView';
import { PvpView } from './components/PvpView';
import { GuildView } from './components/GuildView';
import { FloatingMiniChat } from './components/FloatingMiniChat';
import { CookingView, CookingBattleOrigin } from './components/CookingView';
import { CasinoView } from './components/CasinoView';
import { MailView } from './components/MailView';
import { RaidView } from './components/RaidView';
import { JewelMasteryDismantleView } from './components/JewelMasteryDismantlePanel';
import { ExpeditionView } from './components/ExpeditionView';
import { FishingView } from './components/FishingView';
import { BattlePassView } from './components/BattlePassView';
import { addWeeklyPassProgress, getArmorMasteryKey, getWeaponMasteryKey } from './data/newFeaturesData';
import { DungeonMilestoneModal } from './components/DungeonMilestoneModal';
import { TitleScreen } from './components/TitleScreen';
import { AccountModal } from './components/AccountModal';
import { LoginBonusModal, LoginReward } from './components/LoginBonusModal';
import { ReleaseBonusModal } from './components/ReleaseBonusModal';
import { UniqueSkillRevealModal } from './components/UniqueSkillRevealModal';
import { TitlesModal } from './components/TitlesModal';
import { ChronicleModal } from './components/ChronicleModal';
import { WorldNewsTicker } from './components/WorldNewsTicker';
import { AccountInfo, FriendsState, HunterState, Monster, Quest, Weapon, Armor, Skill, UniqueSkill, Rarity, WorldNewsItem } from './types/game';
import {
  ACHIEVEMENTS_LIST,
  CUMULATIVE_LOGIN_MILESTONES,
  DailyMutationDef,
  HrExamDef,
  getBossRushStage,
  getTodayDailyMutation,
  getTodayKeyJst,
} from './data/extraSystemsData';
import {
  MONSTERS_DATABASE,
  QUESTS_DATABASE,
  WEAPONS_DATABASE,
  INF_PLUS_DUNGEON_500_WEAPON_ID,
  INITIAL_STARTER_WEAPON,
  INITIAL_STARTER_ARMOR,
  INITIAL_INVENTORY,
} from './data/gameData';
import {
  generateDungeonFloorMonster,
  getDungeonFloorInfo,
  DUNGEON_MAX_FLOOR,
  DungeonMode,
  DungeonMilestoneReward,
  rollDungeonMilestoneReward,
} from './data/dungeonData';
import { getApologyRewardForName } from './data/apologyRewards';
import { useOnlineSync } from './utils/useOnlineSync';
import { sound } from './utils/audio';
import { onAuthStateChanged } from 'firebase/auth';
import { auth, isFirebaseReady, testConnection } from './firebase';
import { syncHunterToFirestore } from './utils/firestoreSaveSync';
import { DRAGON_ONI_AURA } from './data/uniqueSkillsData';

const GUEST_SAVE_KEY = 'dhc_guest_save_v4';
const unsavedBackupKey = (name: string) => `dhc_unsaved_${name.trim().toLowerCase()}`;

// One-time client reset migration
try {
  if (!localStorage.getItem('dhc_reset_v4_done')) {
    localStorage.removeItem('dhc_guest_save_v3');
    localStorage.removeItem('dhc_guest_save_v2');
    localStorage.removeItem('dhc_guest_save_v1');
    localStorage.removeItem('dhc_last_login_date');
    localStorage.removeItem('dhc_login_streak');
    localStorage.setItem('dhc_reset_v4_done', '1');
  }
} catch {
  // ignore storage errors
}

function createInitialHunter(): HunterState {
  return {
    name: '駆け出し狩人',
    hr: 1,
    level: 1,
    exp: 0,
    maxExp: 40,
    hp: 45,
    maxHp: 45,
    mp: 15,
    maxMp: 15,
    baseAtk: 5,
    baseDef: 3,
    baseSpd: 4,
    tension: 0,
    gold: 30,
    gems: 100,
    equippedWeapon: INITIAL_STARTER_WEAPON,
    equippedArmor: INITIAL_STARTER_ARMOR,
    equippedAccessory: null,
    equippedSkills: [],
    ownedWeapons: [INITIAL_STARTER_WEAPON],
    ownedArmors: [INITIAL_STARTER_ARMOR],
    ownedAccessories: [],
    ownedSkills: [],
    ownedUniqueSkills: [],
    equippedUniqueSkill: null,
    hasDragonOniAura: false,
    dragonOniAuraEnabled: true,
    activePartyIds: [],
    recruitedMonsters: [],
    inventory: [...INITIAL_INVENTORY],
    tactic: 'AGGRESSIVE',
    clearedQuestIds: [],
    currentJobId: 'WARRIOR',
    jobHrs: { WARRIOR: 1 },
    subWeapon: null,
    claimedRankKey: null,
    claimedRank1WeekKey: null,
    releaseBonusClaimed: false,
    apologyRewardClaimed: false,
    newYearApology50kClaimed: false,
    dungeonFloorReached: 1,
    uraDungeonFloorReached: 1,
    totalKills: 0,
    foodHiddenBonus: {},
    cookedCountMap: {},
  };
}

function migrateDragonOniAura(state: HunterState): HunterState {
  const prevOwned = Array.isArray(state.ownedUniqueSkills) ? state.ownedUniqueSkills : [];
  const hadLegacyOwned = prevOwned.some(u => u && u.id === DRAGON_ONI_AURA.id);
  const hadLegacyEquipped = state.equippedUniqueSkill?.id === DRAGON_ONI_AURA.id;
  const hasAura = Boolean(state.hasDragonOniAura || state.dungeonDangerCleared || hadLegacyOwned || hadLegacyEquipped);
  if (!hadLegacyOwned && !hadLegacyEquipped && state.hasDragonOniAura === hasAura && Array.isArray(state.ownedAccessories)) {
    return state;
  }
  return {
    ...state,
    ownedUniqueSkills: hadLegacyOwned ? prevOwned.filter(u => u && u.id !== DRAGON_ONI_AURA.id) : prevOwned,
    equippedUniqueSkill: hadLegacyEquipped ? null : state.equippedUniqueSkill,
    hasDragonOniAura: hasAura,
    dragonOniAuraEnabled: state.dragonOniAuraEnabled !== false,
    ownedAccessories: Array.isArray(state.ownedAccessories) ? state.ownedAccessories : [],
    equippedAccessory: state.equippedAccessory ?? null,
  };
}

function loadGuestSave(): HunterState {
  try {
    const raw = localStorage.getItem(GUEST_SAVE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === 'object' && parsed.equippedWeapon && parsed.equippedArmor) {
        return migrateDragonOniAura({ ...createInitialHunter(), ...parsed });
      }
    }
  } catch {
    // fallback to initial state
  }
  return createInitialHunter();
}

export default function App() {
  const {
    onlineCount,
    messages: onlineMessages,
    mergeExternalMessages,
    listings: marketListings,
    setListings: setMarketListings,
    ranking,
    setRanking,
    friendUpdateTick,
    pvpUpdateTick,
    guildUpdateTick,
    mailUpdateTick,
    lastMailEvent,
    arenaLiveData,
    raidLiveData,
    wsWorldNews,
    connected: wsConnected,
    sendChatMessage,
    rtLobby,
    rtQueueCount,
    rtRoom,
    rtRoomCode,
    rtInvite,
    rtError,
    rtNotice,
    sendRtEvent,
    setRtAuthToken,
    clearRtRoom,
    clearRtRoomCode,
    clearRtInvite,
    clearRtError,
    clearRtNotice,
  } = useOnlineSync();

  const [hunter, setHunter] = useState<HunterState>(() => loadGuestSave());

  // Account auth state (sessionToken stays strictly in React memory — never in localStorage)
  const [account, setAccount] = useState<AccountInfo | null>(null);
  const [sessionToken, setSessionToken] = useState<string | null>(null);
  const [saveStatus, setSaveStatus] = useState<'IDLE' | 'SAVING' | 'SAVED' | 'ERROR'>('IDLE');
  const [lastSavedAt, setLastSavedAt] = useState<number | null>(null);
  const [showAccountModal, setShowAccountModal] = useState<boolean>(false);
  const [showTitlesModal, setShowTitlesModal] = useState<boolean>(false);
  const [friendsState, setFriendsState] = useState<FriendsState>({
    friends: [],
    incoming: [],
    outgoing: [],
  });
  const [unreadMailCount, setUnreadMailCount] = useState<number>(0);
  const [mailToast, setMailToast] = useState<{ text: string; id: number } | null>(null);

  const [showTitle, setShowTitle] = useState<boolean>(true);
  const [currentTab, setCurrentTab] = useState<NavTab>('hub');
  const [loadoutInitialTab, setLoadoutInitialTab] = useState<LoadoutTab>('EQUIP');
  const [battleMonster, setBattleMonster] = useState<Monster | null>(null);
  const [activeQuest, setActiveQuest] = useState<Quest | null>(null);
  const [activeDungeonFloor, setActiveDungeonFloor] = useState<number | null>(null);
  const [activeDungeonMode, setActiveDungeonMode] = useState<DungeonMode>('NORMAL');
  const [battleKey, setBattleKey] = useState<number>(0);
  const [battleReturnOrigin, setBattleReturnOrigin] = useState<ForgeBattleOrigin | CookingBattleOrigin | null>(null);
  const [forgeRestoreState, setForgeRestoreState] = useState<{
    tab: 'WEAPONS' | 'ARMOR' | 'ACCESSORIES';
    detail: ForgeDetailItem | null;
  } | null>(null);
  const [cookingRestoreRecipeId, setCookingRestoreRecipeId] = useState<string | null>(null);
  const [dungeonRunState, setDungeonRunState] = useState<{
    mode: DungeonMode;
    startFloor: number;
    endFloor: number;
    totalGold: number;
    totalGems: number;
  } | null>(null);
  const [milestoneModalData, setMilestoneModalData] = useState<{
    reward: DungeonMilestoneReward;
    totalGold: number;
    totalGems: number;
    exclusiveWeaponName?: string | null;
  } | null>(null);
  const [isMuted, setIsMuted] = useState<boolean>(false);
  const [showLoginBonusModal, setShowLoginBonusModal] = useState<boolean>(false);
  const [showReleaseBonusModal, setShowReleaseBonusModal] = useState<boolean>(false);
  const [claimingReleaseBonus, setClaimingReleaseBonus] = useState<boolean>(false);
  const [claimingApologyBonus, setClaimingApologyBonus] = useState<boolean>(false);
  const [claimingNewYearApology, setClaimingNewYearApology] = useState<boolean>(false);
  const [revealedUniqueSkill, setRevealedUniqueSkill] = useState<UniqueSkill | null>(null);
  const [showChronicleModal, setShowChronicleModal] = useState<boolean>(false);
  const [worldNews, setWorldNews] = useState<WorldNewsItem[]>([]);
  const [activeDailyMutation, setActiveDailyMutation] = useState<DailyMutationDef | null>(null);
  const [activeBossRushStage, setActiveBossRushStage] = useState<number | null>(null);
  const [activeHrExam, setActiveHrExam] = useState<HrExamDef | null>(null);
  const [activeHiddenEncounter, setActiveHiddenEncounter] = useState<'GOLD_SLIME' | 'MERCHANT' | null>(null);

  const skipNextSaveRef = useRef<boolean>(false);
  const isDirtyRef = useRef<boolean>(false);
  const isSavingRef = useRef<boolean>(false);
  const queuedSaveStateRef = useRef<HunterState | null>(null);
  const retryCountRef = useRef<number>(0);
  const debounceTimerRef = useRef<number | null>(null);
  const retryTimerRef = useRef<number | null>(null);
  const latestHunterRef = useRef<HunterState>(hunter);
  const latestAccountRef = useRef<AccountInfo | null>(account);
  const latestTokenRef = useRef<string | null>(sessionToken);
  latestHunterRef.current = hunter;
  latestAccountRef.current = account;
  latestTokenRef.current = sessionToken;

  const fbUidRef = useRef<string | null>(null);
  const fbSyncTimerRef = useRef<number | null>(null);
  const [fbSignedInUid, setFbSignedInUid] = useState<string | null>(null);

  // Track optional Google Sign-In state for lightweight split-save offloading
  useEffect(() => {
    if (!isFirebaseReady() || !auth) return;
    return onAuthStateChanged(auth, user => {
      const uid = user ? user.uid : null;
      fbUidRef.current = uid;
      setFbSignedInUid(uid);
      if (user) {
        void testConnection();
      }
    });
  }, []);

  // Debounced diff-only Firestore split-save (writes only changed partitions)
  useEffect(() => {
    if (!fbSignedInUid || !isFirebaseReady()) return;
    if (fbSyncTimerRef.current) clearTimeout(fbSyncTimerRef.current);
    fbSyncTimerRef.current = window.setTimeout(() => {
      fbSyncTimerRef.current = null;
      if (fbUidRef.current) {
        void syncHunterToFirestore(latestHunterRef.current).catch(() => {
          // Non-fatal: localStorage / server autosave remains authoritative fallback
        });
      }
    }, 2500);
    return () => {
      if (fbSyncTimerRef.current) clearTimeout(fbSyncTimerRef.current);
    };
  }, [hunter, fbSignedInUid]);

  const handleRestoreFirestoreState = (restored: HunterState) => {
    skipNextSaveRef.current = false;
    setHunter(restored);
    showToast('【同期】Firebase分割セーブからデータを復元しました。');
  };

  // Daily Login Bonus
  const todayStr = new Date().toISOString().slice(0, 10);
  const [lastLoginDate, setLastLoginDate] = useState<string>(() => localStorage.getItem('dhc_last_login_date') || '');
  const [loginStreak, setLoginStreak] = useState<number>(() => {
    const saved = localStorage.getItem('dhc_login_streak');
    return saved ? parseInt(saved, 10) : 1;
  });
  const hasClaimedToday = lastLoginDate === todayStr;

  const chronicleBadgeCount =
    ACHIEVEMENTS_LIST.filter(
      a => !(hunter.claimedAchievementIds || []).includes(a.id) && a.progressFn(hunter) >= a.target
    ).length +
    CUMULATIVE_LOGIN_MILESTONES.filter(
      m => !(hunter.claimedTotalLoginDays || []).includes(m.days) && Math.max(1, hunter.totalLoginDays || hunter.loginStreak || 1) >= m.days
    ).length;

  // Fetch world news ticker items on mount & merge live WebSocket pushes
  useEffect(() => {
    let active = true;
    const loadNews = async () => {
      try {
        const res = await fetch('/api/news');
        if (!res.ok) return;
        const data = await res.json();
        if (active && Array.isArray(data.items)) {
          setWorldNews(data.items);
        }
      } catch {
        // ignore transient error
      }
    };
    void loadNews();
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!wsWorldNews || wsWorldNews.length === 0) return;
    setWorldNews(prev => {
      const map = new Map<string, WorldNewsItem>();
      for (const it of wsWorldNews) if (it?.id) map.set(it.id, it);
      for (const it of prev) if (it?.id && !map.has(it.id)) map.set(it.id, it);
      return Array.from(map.values())
        .sort((a, b) => (b.timestamp || 0) - (a.timestamp || 0))
        .slice(0, 15);
    });
  }, [wsWorldNews]);

  // Increment cumulative login days once per JST date
  useEffect(() => {
    const key = 'dhc_total_login_day_jst';
    const todayJst = getTodayKeyJst();
    try {
      if (localStorage.getItem(key) !== todayJst) {
        localStorage.setItem(key, todayJst);
        setHunter(prev => ({
          ...prev,
          totalLoginDays: Math.max(1, (prev.totalLoginDays || 0) + 1),
        }));
      }
    } catch {
      // ignore storage errors
    }
  }, []);

  const reportWorldNews = async (category: string, text: string) => {
    try {
      await fetch('/api/news/report', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ category, text }),
      });
    } catch {
      // ignore transient errors
    }
  };

  const [notification, setNotification] = useState<string | null>(
    'アカウント登録すると「リリース特典 (10,000G + 1,500竜晶石)」と「ランダム固有スキル(全200種)」を獲得できます！'
  );

  const showToast = (msg: string) => {
    setNotification(msg);
    setTimeout(() => setNotification(prev => (prev === msg ? null : prev)), 5000);
  };

  const fetchFriends = async (tokenOverride?: string | null) => {
    const token = tokenOverride !== undefined ? tokenOverride : sessionToken;
    if (!token) {
      setFriendsState({ friends: [], incoming: [], outgoing: [] });
      return;
    }
    try {
      const res = await fetch('/api/friends', {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) return;
      const data = await res.json();
      setFriendsState({
        friends: Array.isArray(data.friends) ? data.friends : [],
        incoming: Array.isArray(data.incoming) ? data.incoming : [],
        outgoing: Array.isArray(data.outgoing) ? data.outgoing : [],
      });
    } catch {
      // ignore transient network errors
    }
  };

  useEffect(() => {
    if (sessionToken) {
      fetchFriends(sessionToken);
    } else {
      setFriendsState({ friends: [], incoming: [], outgoing: [] });
    }
  }, [sessionToken, friendUpdateTick]);

  const fetchMailBadge = async (tokenOverride?: string | null) => {
    const token = tokenOverride !== undefined ? tokenOverride : sessionToken;
    if (!token) {
      setUnreadMailCount(0);
      return;
    }
    try {
      const res = await fetch('/api/mail', {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) return;
      const data = await res.json();
      setUnreadMailCount(Number(data.badgeCount) || 0);
    } catch {
      // ignore transient network error
    }
  };

  useEffect(() => {
    if (sessionToken) {
      fetchMailBadge(sessionToken);
    } else {
      setUnreadMailCount(0);
    }
  }, [sessionToken, mailUpdateTick]);

  useEffect(() => {
    if (!lastMailEvent || !account) return;
    if (lastMailEvent.recipientName && lastMailEvent.recipientName.trim().toLowerCase() === account.name.trim().toLowerCase()) {
      const label =
        lastMailEvent.mailType === 'TRANSFER_GOLD'
          ? `${lastMailEvent.senderName || '差出人'} からゴールドが届きました！`
          : lastMailEvent.mailType === 'TRANSFER_GEMS'
          ? `${lastMailEvent.senderName || '差出人'} から竜晶石が届きました！`
          : `${lastMailEvent.senderName || '誰か'} から新着メールが届きました！`;
      const toastId = Date.now();
      setMailToast({ text: label, id: toastId });
      sound.playMagic('heal');
      window.setTimeout(() => {
        setMailToast(prev => (prev?.id === toastId ? null : prev));
      }, 5500);
    }
  }, [lastMailEvent, account]);

  // Keep WebSocket authenticated for real-time PvP presence and match resume
  useEffect(() => {
    setRtAuthToken(sessionToken);
  }, [sessionToken, setRtAuthToken]);

  // Jump straight to the live arena when a real-time PvP match starts
  useEffect(() => {
    if (rtRoom && rtRoom.status === 'ACTIVE' && currentTab !== 'pvp') {
      setCurrentTab('pvp');
    }
  }, [rtRoom?.roomId, rtRoom?.status]);

  const handleSendFriendRequest = async (
    targetName: string
  ): Promise<{ ok: boolean; message: string }> => {
    if (!sessionToken) {
      setShowAccountModal(true);
      return { ok: false, message: 'フレンド申請にはログインが必要です。' };
    }
    try {
      const res = await fetch('/api/friends/request', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${sessionToken}`,
        },
        body: JSON.stringify({ targetName }),
      });
      const data = await res.json();
      if (!res.ok) {
        return { ok: false, message: data.error || 'フレンド申請に失敗しました。' };
      }
      setFriendsState({
        friends: Array.isArray(data.friends) ? data.friends : [],
        incoming: Array.isArray(data.incoming) ? data.incoming : [],
        outgoing: Array.isArray(data.outgoing) ? data.outgoing : [],
      });
      return {
        ok: true,
        message: data.message || `「${targetName}」へフレンド申請を送りました。`,
      };
    } catch {
      return { ok: false, message: 'サーバーへの接続に失敗しました。' };
    }
  };

  // Hardened Autosave Engine (Guest -> localStorage; Logged-in -> serialized queue + retry + emergency backup + tab-hide flush)
  const performCloudSave = async (stateToSave?: HunterState): Promise<boolean> => {
    const acc = latestAccountRef.current;
    const tok = latestTokenRef.current;
    if (!acc || !tok) return false;
    const targetState = stateToSave || latestHunterRef.current;

    if (isSavingRef.current) {
      queuedSaveStateRef.current = targetState;
      return false;
    }

    isSavingRef.current = true;
    setSaveStatus('SAVING');
    let ok = false;
    try {
      const res = await fetch('/api/save', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${tok}`,
        },
        body: JSON.stringify({ hunterState: targetState }),
      });
      if (!res.ok) {
        throw new Error(`HTTP ${res.status}`);
      }
      const data = await res.json();
      setSaveStatus('SAVED');
      setLastSavedAt(data.updatedAt || Date.now());
      retryCountRef.current = 0;
      if (!queuedSaveStateRef.current) {
        isDirtyRef.current = false;
        try { localStorage.removeItem(unsavedBackupKey(acc.name)); } catch {}
      }
      if (data.payout && (data.payout.gold > 0 || data.payout.gems > 0)) {
        skipNextSaveRef.current = true;
        setHunter(prev => ({
          ...prev,
          gold: prev.gold + (data.payout.gold || 0),
          gems: prev.gems + (data.payout.gems || 0),
        }));
        showToast(
          `【売上】マーケット売上を受取！ +${(data.payout.gold || 0).toLocaleString()} G / +${(data.payout.gems || 0).toLocaleString()} 竜晶石`
        );
      }
      ok = true;
    } catch {
      setSaveStatus('ERROR');
      isDirtyRef.current = true;
      try {
        localStorage.setItem(
          unsavedBackupKey(acc.name),
          JSON.stringify({ savedAt: Date.now(), hunterState: targetState })
        );
      } catch {}
      // Exponential backoff retry (2s -> 5s -> 10s, up to 3 automatic retries)
      const attempt = retryCountRef.current;
      if (attempt < 3) {
        const delay = attempt === 0 ? 2000 : attempt === 1 ? 5000 : 10000;
        retryCountRef.current = attempt + 1;
        if (retryTimerRef.current) clearTimeout(retryTimerRef.current);
        retryTimerRef.current = window.setTimeout(() => {
          if (isDirtyRef.current && latestTokenRef.current) {
            void performCloudSave(latestHunterRef.current);
          }
        }, delay);
      }
    } finally {
      isSavingRef.current = false;
      const queued = queuedSaveStateRef.current;
      queuedSaveStateRef.current = null;
      if (queued && latestTokenRef.current) {
        void performCloudSave(queued);
      }
    }
    return ok;
  };

  const flushSaveNow = async (): Promise<boolean> => {
    if (debounceTimerRef.current) {
      clearTimeout(debounceTimerRef.current);
      debounceTimerRef.current = null;
    }
    if (retryTimerRef.current) {
      clearTimeout(retryTimerRef.current);
      retryTimerRef.current = null;
    }
    if (!latestAccountRef.current || !latestTokenRef.current) return false;
    retryCountRef.current = 0;
    return performCloudSave(latestHunterRef.current);
  };

  useEffect(() => {
    if (skipNextSaveRef.current) {
      skipNextSaveRef.current = false;
      return;
    }

    if (!account || !sessionToken) {
      try {
        localStorage.setItem(GUEST_SAVE_KEY, JSON.stringify(hunter));
      } catch {
        // ignore storage quota errors
      }
      return;
    }

    isDirtyRef.current = true;
    try {
      localStorage.setItem(
        unsavedBackupKey(account.name),
        JSON.stringify({ savedAt: Date.now(), hunterState: hunter })
      );
    } catch {}

    if (debounceTimerRef.current) clearTimeout(debounceTimerRef.current);
    debounceTimerRef.current = window.setTimeout(() => {
      debounceTimerRef.current = null;
      void performCloudSave(hunter);
    }, 1800);

    return () => {
      if (debounceTimerRef.current) clearTimeout(debounceTimerRef.current);
    };
  }, [hunter, account, sessionToken]);

  // Flush unsaved changes on tab switch, mobile background, pagehide, and periodic self-heal checkpoint
  useEffect(() => {
    const handleVisibility = () => {
      if (document.visibilityState === 'hidden' && isDirtyRef.current && latestTokenRef.current) {
        void flushSaveNow();
      }
    };
    const handlePageHide = () => {
      if (isDirtyRef.current && latestTokenRef.current) {
        void flushSaveNow();
      }
    };
    const handleBeforeUnload = (e: BeforeUnloadEvent) => {
      if (isDirtyRef.current && latestTokenRef.current) {
        void flushSaveNow();
        e.preventDefault();
        e.returnValue = '';
      }
    };
    const checkpointTimer = window.setInterval(() => {
      if (isDirtyRef.current && !isSavingRef.current && latestTokenRef.current) {
        void performCloudSave(latestHunterRef.current);
      }
    }, 20000);

    document.addEventListener('visibilitychange', handleVisibility);
    window.addEventListener('pagehide', handlePageHide);
    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => {
      document.removeEventListener('visibilitychange', handleVisibility);
      window.removeEventListener('pagehide', handlePageHide);
      window.removeEventListener('beforeunload', handleBeforeUnload);
      clearInterval(checkpointTimer);
    };
  }, []);

  const handleAuthSuccess = (
    token: string,
    acc: AccountInfo,
    serverState: HunterState | null,
    payout: { gold: number; gems: number },
    rolledUniqueSkill?: UniqueSkill | null
  ) => {
    setSessionToken(token);
    setAccount(acc);
    setSaveStatus('SAVED');
    setLastSavedAt(acc.updatedAt);

    let recoveredFromBackup = false;
    if (serverState) {
      let chosenState: HunterState = { ...createInitialHunter(), ...serverState, name: acc.name };
      try {
        const rawBackup = localStorage.getItem(unsavedBackupKey(acc.name));
        if (rawBackup) {
          const parsed = JSON.parse(rawBackup);
          if (parsed && parsed.hunterState && Number(parsed.savedAt) > Number(acc.updatedAt || 0) + 1500) {
            chosenState = { ...createInitialHunter(), ...parsed.hunterState, name: acc.name };
            recoveredFromBackup = true;
          } else {
            localStorage.removeItem(unsavedBackupKey(acc.name));
          }
        }
      } catch {}
      skipNextSaveRef.current = !recoveredFromBackup;
      isDirtyRef.current = recoveredFromBackup;
      setHunter(chosenState);
    } else {
      setHunter(prev => ({ ...prev, name: acc.name }));
    }

    if (rolledUniqueSkill) {
      setRevealedUniqueSkill(rolledUniqueSkill);
    }

    if (payout && (payout.gold > 0 || payout.gems > 0)) {
      showToast(
        `おかえりなさい ${acc.name}！ マーケット売上 +${payout.gold.toLocaleString()} G / +${payout.gems.toLocaleString()} 竜晶石 を受け取りました！`
      );
    } else if (rolledUniqueSkill) {
      showToast(`${acc.name} のアカウント登録完了！固有スキル獲得＆「リリース特典」が受取可能になりました！`);
    } else {
      showToast(`${acc.name} としてログインしました（アカウント自動セーブ有効）！`);
    }
  };

  const handleClaimReleaseBonus = async () => {
    if (!sessionToken || claimingReleaseBonus) return;
    setClaimingReleaseBonus(true);
    if (debounceTimerRef.current) {
      clearTimeout(debounceTimerRef.current);
      debounceTimerRef.current = null;
    }
    if (retryTimerRef.current) {
      clearTimeout(retryTimerRef.current);
      retryTimerRef.current = null;
    }
    try {
      let lastError = 'リリース特典の受け取りに失敗しました。';
      for (let attempt = 0; attempt < 3; attempt++) {
        const res = await fetch('/api/account/claim-release-bonus', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${sessionToken}`,
          },
          body: JSON.stringify({ hunterState: latestHunterRef.current }),
        });
        const data = await res.json().catch(() => ({}));
        if (res.ok) {
          if (data.hunterState) {
            handleSyncServerState(data.hunterState);
          } else {
            skipNextSaveRef.current = true;
            setHunter(prev => ({
              ...prev,
              gold: (Number(prev.gold) || 0) + (data.bonusGold ?? 10000),
              gems: (Number(prev.gems) || 0) + (data.bonusGems ?? 1500),
              releaseBonusClaimed: true,
            }));
          }
          isDirtyRef.current = false;
          setShowReleaseBonusModal(false);
          sound.playFanfare();
          showToast(
            `リリース特典を受け取りました！ +${(data.bonusGold ?? 10000).toLocaleString()} G / +${(data.bonusGems ?? 1500).toLocaleString()} 竜晶石`
          );
          return;
        }
        lastError = data.error || lastError;
        if (res.status === 503 || data.retryable) {
          await new Promise(r => setTimeout(r, 700 + attempt * 500));
          continue;
        }
        break;
      }
      showToast(lastError);
    } catch {
      showToast('サーバーへの接続に失敗しました。もう一度お試しください。');
    } finally {
      setClaimingReleaseBonus(false);
    }
  };

  const handleClaimApologyBonus = async () => {
    if (!sessionToken || claimingApologyBonus) return;
    setClaimingApologyBonus(true);
    try {
      const res = await fetch('/api/account/claim-apology-bonus', {
        method: 'POST',
        headers: { Authorization: `Bearer ${sessionToken}` },
      });
      const data = await res.json();
      if (!res.ok) {
        showToast(data.error || 'お詫び補償の受け取りに失敗しました。');
        return;
      }
      if (data.hunterState) {
        handleSyncServerState(data.hunterState);
      }
      sound.playFanfare();
      showToast(
        `お詫び補償（第${data.rank}位）を受け取りました！ +${(data.bonusGems ?? 0).toLocaleString()} 竜晶石 / +${(data.bonusGold ?? 0).toLocaleString()} G`
      );
    } catch {
      showToast('サーバーへの接続に失敗しました。');
    } finally {
      setClaimingApologyBonus(false);
    }
  };

  const handleClaimNewYearApology = async () => {
    if (!sessionToken || claimingNewYearApology) return;
    setClaimingNewYearApology(true);
    try {
      let lastError = 'お詫び報酬の受け取りに失敗しました。';
      for (let attempt = 0; attempt < 3; attempt++) {
        const res = await fetch('/api/account/claim-newyear-apology', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${sessionToken}`,
          },
          body: JSON.stringify({ hunterState: latestHunterRef.current }),
        });
        const data = await res.json().catch(() => ({}));
        if (res.ok) {
          if (data.hunterState) {
            handleSyncServerState(data.hunterState);
          } else {
            skipNextSaveRef.current = true;
            setHunter(prev => ({
              ...prev,
              gems: (Number(prev.gems) || 0) + (data.bonusGems ?? 50000),
              newYearApology50kClaimed: true,
            }));
          }
          isDirtyRef.current = false;
          sound.playFanfare();
          showToast(`お詫びの竜晶石 ${(data.bonusGems ?? 50000).toLocaleString()} 個を受け取りました！お正月ガチャをお楽しみください！`);
          return;
        }
        lastError = data.error || lastError;
        if (res.status === 503 || data.retryable) {
          await new Promise(r => setTimeout(r, 700 + attempt * 500));
          continue;
        }
        break;
      }
      showToast(lastError);
    } catch {
      showToast('サーバーへの接続に失敗しました。もう一度お試しください。');
    } finally {
      setClaimingNewYearApology(false);
    }
  };

  const handleLogout = async () => {
    if (sessionToken) {
      if (isDirtyRef.current) {
        await flushSaveNow();
      }
      try {
        await fetch('/api/auth/logout', {
          method: 'POST',
          headers: { Authorization: `Bearer ${sessionToken}` },
        });
      } catch {
        // ignore
      }
    }
    if (debounceTimerRef.current) clearTimeout(debounceTimerRef.current);
    if (retryTimerRef.current) clearTimeout(retryTimerRef.current);
    isDirtyRef.current = false;
    setAccount(null);
    setSessionToken(null);
    setFriendsState({ friends: [], incoming: [], outgoing: [] });
    setSaveStatus('IDLE');
    setLastSavedAt(null);
    setShowReleaseBonusModal(false);
    setRevealedUniqueSkill(null);
    skipNextSaveRef.current = true;
    setHunter(loadGuestSave());
    showToast('ログアウトしました（ゲストモードへ切り替え）。');
  };

  const handleSyncServerState = (nextState: HunterState) => {
    skipNextSaveRef.current = true;
    setHunter(prev => migrateDragonOniAura({ ...prev, ...nextState }));
  };

  const handleClaimLoginReward = (reward: LoginReward) => {
    sound.playFanfare();
    localStorage.setItem('dhc_last_login_date', todayStr);
    const nextStreak = (reward.day % 7) + 1;
    localStorage.setItem('dhc_login_streak', nextStreak.toString());
    setLastLoginDate(todayStr);
    setLoginStreak(nextStreak);

    let updatedInv = [...hunter.inventory];
    reward.items.forEach(it => {
      const existing = updatedInv.find(i => i.name === it.name);
      if (existing) {
        updatedInv = updatedInv.map(i => i.name === it.name ? { ...i, count: i.count + it.count } : i);
      } else {
        updatedInv.push({
          id: `item_login_${Date.now()}_${Math.random()}`,
          name: it.name,
          count: it.count,
          type: it.type,
          description: it.description,
          sellPrice: 100,
        });
      }
    });

    setHunter(prev => ({
      ...prev,
      gold: prev.gold + reward.gold,
      gems: prev.gems + reward.gems,
      inventory: updatedInv,
    }));

    showToast(`【ログイン】ボーナス獲得！ 竜晶石 +${reward.gems}個、${reward.gold.toLocaleString()}G！`);
  };

  const handleToggleMute = () => {
    const nextMuted = !isMuted;
    setIsMuted(nextMuted);
    sound.setMuted(nextMuted);
  };

  const handleUpdateHunter = (updated: Partial<HunterState>) => {
    setHunter(prev => ({ ...prev, ...updated }));
  };

  const handleStartQuest = (quest: Quest) => {
    const target = MONSTERS_DATABASE.find(m => m.id === quest.targetMonsterId) || MONSTERS_DATABASE[0];
    sound.playFanfare();
    const freshMonster: Monster = {
      ...target,
      hp: target.maxHp,
      parts: target.parts ? target.parts.map(p => ({ ...p, hp: p.maxHp, broken: false })) : [],
    };
    setActiveQuest(quest);
    setActiveDungeonFloor(null);
    setBattleReturnOrigin(null);
    setBattleMonster(freshMonster);
    setCurrentTab('battle');
    showToast(`クエスト出発: ${quest.title}！`);
  };

  const handleFightMonster = (monster: Monster, origin?: ForgeBattleOrigin | CookingBattleOrigin) => {
    sound.playFanfare();
    const freshMonster: Monster = {
      ...monster,
      hp: monster.maxHp,
      parts: monster.parts ? monster.parts.map(p => ({ ...p, hp: p.maxHp, broken: false })) : [],
    };
    setActiveQuest(null);
    setActiveDungeonFloor(null);
    setDungeonRunState(null);
    setActiveDailyMutation(null);
    setActiveBossRushStage(null);
    setActiveHrExam(null);
    setActiveHiddenEncounter(null);
    setBattleReturnOrigin(origin || null);
    setBattleKey(k => k + 1);
    setBattleMonster(freshMonster);
    setCurrentTab('battle');
    showToast(`素材狩り開始: ${monster.name} に挑む！`);
  };

  const handleStartDungeonFloor = (floor: number, mode: DungeonMode = 'NORMAL') => {
    const isInfinite = mode === 'INFINITE';
    const startFloor = isInfinite
      ? Math.max(1, Math.floor(floor))
      : Math.max(1, Math.min(DUNGEON_MAX_FLOOR, Math.floor(floor)));
    const blockEnd = isInfinite
      ? Math.ceil(startFloor / 10) * 10
      : Math.min(DUNGEON_MAX_FLOOR, Math.ceil(startFloor / 10) * 10);
    const monster = generateDungeonFloorMonster(startFloor, mode);
    const hiddenRoll = startFloor % 10 !== 0 && Math.random() < 0.12
      ? (Math.random() < 0.55 ? 'GOLD_SLIME' : 'MERCHANT')
      : null;
    sound.playFanfare();
    setActiveQuest(null);
    setActiveDailyMutation(null);
    setActiveBossRushStage(null);
    setActiveHrExam(null);
    setActiveHiddenEncounter(hiddenRoll);
    setBattleReturnOrigin(null);
    setActiveDungeonFloor(startFloor);
    setActiveDungeonMode(mode);
    setDungeonRunState({
      mode,
      startFloor,
      endFloor: blockEnd,
      totalGold: 0,
      totalGems: 0,
    });
    setBattleKey(k => k + 1);
    setBattleMonster(monster);
    setCurrentTab('battle');
    const prefix = isInfinite ? '∞' : mode === 'DANGER' ? '危' : mode === 'URA' ? '裏' : '';
    const hiddenNote = hiddenRoll === 'GOLD_SLIME'
      ? ' 【隠し部屋】黄金スライム出現！'
      : hiddenRoll === 'MERCHANT'
      ? ' 【隠し部屋】迷宮の行商人遭遇！'
      : '';
    showToast(
      (isInfinite
        ? `無限ダンジョン ${prefix}${startFloor}F〜${prefix}${blockEnd}F へ突入！`
        : mode === 'DANGER'
        ? `危険ダンジョン ${prefix}${startFloor}F〜${prefix}${blockEnd}F（1F〜GOD+）へ突入！`
        : mode === 'URA'
        ? `裏ダンジョン ${prefix}${startFloor}F〜${prefix}${blockEnd}F（連続バトル・敵5倍）へ突入！`
        : `深淵百層ダンジョン ${startFloor}F〜${blockEnd}F 連続バトルへ突入！`) + hiddenNote
    );
  };

  const handleStartDailyMutation = () => {
    const mut = getTodayDailyMutation();
    const scale = Math.max(1, hunter.hr * 0.22);
    const maxHp = Math.round(18000 * scale * mut.enemyStatMult);
    const boss: Monster = {
      id: `mut_${mut.id}_${getTodayKeyJst()}`,
      name: mut.enemyName,
      title: `日替わり変異・${mut.name}`,
      species: '古龍種',
      element: mut.enemyElement,
      rarity: mut.enemyRarity,
      level: Math.max(40, hunter.hr + 15),
      exp: 0,
      maxExp: 100,
      hp: maxHp,
      maxHp,
      mp: 999,
      maxMp: 999,
      atk: Math.round(320 * Math.pow(scale, 0.72) * mut.enemyStatMult),
      def: Math.round(180 * Math.pow(scale, 0.65) * mut.enemyStatMult),
      spd: Math.round(150 * Math.pow(scale, 0.4) * (mut.id === 'HYPER_SPEED' ? 1.6 : 1)),
      friendship: 0,
      iconSymbol: 'bolt',
      skills: [],
      scoutRate: 0,
      carveRewards: [{ name: '変異の輝石', chance: 100, count: 2 }],
      isMegaBoss: true,
    };
    sound.playFanfare();
    setActiveQuest(null);
    setActiveDungeonFloor(null);
    setDungeonRunState(null);
    setActiveBossRushStage(null);
    setActiveHrExam(null);
    setActiveHiddenEncounter(null);
    setActiveDailyMutation(mut);
    setBattleKey(k => k + 1);
    setBattleMonster(boss);
    setCurrentTab('battle');
    showToast(`日替わり変異ダンジョン「${mut.name}」に挑戦！（${mut.badge}）`);
  };

  const buildBossRushMonster = (stage: number): Monster => {
    const def = getBossRushStage(stage);
    return {
      id: `rush_${stage}`,
      name: def.name,
      title: `ボスラッシュ 第${stage}戦`,
      species: '古龍種',
      element: def.element,
      rarity: def.rarity,
      level: 50 + stage * 15,
      exp: 0,
      maxExp: 100,
      hp: def.hp,
      maxHp: def.hp,
      mp: 999,
      maxMp: 999,
      atk: def.atk,
      def: def.def,
      spd: def.spd,
      friendship: 0,
      iconSymbol: def.iconSymbol,
      skills: [],
      scoutRate: 0,
      carveRewards: [{ name: '覇王の結晶', chance: 100, count: 1 }],
      isMegaBoss: true,
    };
  };

  const handleStartBossRush = (stage = 1) => {
    const boss = buildBossRushMonster(stage);
    sound.playFanfare();
    setActiveQuest(null);
    setActiveDungeonFloor(null);
    setDungeonRunState(null);
    setActiveDailyMutation(null);
    setActiveHrExam(null);
    setActiveHiddenEncounter(null);
    setActiveBossRushStage(stage);
    setBattleKey(k => k + 1);
    setBattleMonster(boss);
    setCurrentTab('battle');
    showToast(`ボスラッシュ連戦 第${stage}戦「${boss.name}」に挑む！`);
  };

  const handleStartHrExam = (exam: HrExamDef) => {
    const boss: Monster = {
      id: `exam_${exam.hrReq}`,
      name: exam.bossName,
      title: `HR${exam.hrReq} ${exam.title}`,
      species: '古龍種',
      element: exam.element,
      rarity: exam.rarity,
      level: exam.hrReq + 5,
      exp: 0,
      maxExp: 100,
      hp: exam.hp,
      maxHp: exam.hp,
      mp: 999,
      maxMp: 999,
      atk: exam.atk,
      def: exam.def,
      spd: exam.spd,
      friendship: 0,
      iconSymbol: exam.iconSymbol,
      skills: [],
      scoutRate: 0,
      carveRewards: [{ name: '昇格の証', chance: 100, count: 1 }],
      isMegaBoss: true,
    };
    sound.playFanfare();
    setShowChronicleModal(false);
    setActiveQuest(null);
    setActiveDungeonFloor(null);
    setDungeonRunState(null);
    setActiveDailyMutation(null);
    setActiveBossRushStage(null);
    setActiveHiddenEncounter(null);
    setActiveHrExam(exam);
    setBattleKey(k => k + 1);
    setBattleMonster(boss);
    setCurrentTab('battle');
    showToast(`昇格試験「${exam.title}」開始！${exam.bossName} を撃破せよ！`);
  };

  const handleRetreatDungeon = () => {
    sound.playClick();
    setBattleMonster(null);
    setActiveDungeonFloor(null);
    setDungeonRunState(null);
    setActiveDailyMutation(null);
    setActiveBossRushStage(null);
    setActiveHrExam(null);
    setActiveHiddenEncounter(null);
    setCurrentTab('dungeon');
    showToast('連続バトルから帰還しました。');
  };

  const handleBattleEnd = (
    result: 'VICTORY' | 'DEFEAT' | 'SCOUTED',
    carvedMaterials: Array<{ name: string; count: number }>,
    newMonster?: Monster,
    rematch?: boolean
  ) => {
    const completedFloor = activeDungeonFloor;
    const completedMode = activeDungeonMode;
    const completedMutation = activeDailyMutation;
    const completedRushStage = activeBossRushStage;
    const completedExam = activeHrExam;
    const completedHidden = activeHiddenEncounter;

    if (result === 'VICTORY' || result === 'SCOUTED') {
      if (completedMutation) {
        sound.playFanfare();
        const todayKey = getTodayKeyJst();
        setHunter(prev => ({
          ...prev,
          gold: prev.gold + completedMutation.rewardGold,
          gems: prev.gems + completedMutation.rewardGems,
          dailyMutationClearedDate: todayKey,
          totalKills: (prev.totalKills || 0) + 1,
          totalBattles: (Number(prev.totalBattles) || 0) + 1,
        }));
        showToast(`【制覇】日替わり変異「${completedMutation.name}」制覇！ +${completedMutation.rewardGold.toLocaleString()}G / +${completedMutation.rewardGems}竜晶石`);
        void reportWorldNews('DUNGEON', `${hunter.name} が日替わり変異「${completedMutation.name}」を制覇しました！`);
        setActiveDailyMutation(null);
        setBattleMonster(null);
        setCurrentTab('dungeon');
        return;
      }

      if (completedRushStage !== null) {
        const rushDef = getBossRushStage(completedRushStage);
        sound.playFanfare();
        const unlockedNow = completedRushStage === 20 && !(hunter.unlockedAuraIds || []).includes('THUNDER_EMPEROR');
        setHunter(prev => {
          const nextBest = Math.max(prev.bossRushBest || 0, completedRushStage);
          const nextAuras = new Set(prev.unlockedAuraIds || []);
          if (nextBest >= 20) nextAuras.add('THUNDER_EMPEROR');
          return {
            ...prev,
            hp: Math.min(prev.maxHp, prev.hp + Math.round(prev.maxHp * 0.25)),
            mp: Math.min(prev.maxMp, prev.mp + Math.round(prev.maxMp * 0.3)),
            gold: prev.gold + rushDef.rewardGold,
            gems: prev.gems + rushDef.rewardGems,
            bossRushBest: nextBest,
            unlockedAuraIds: Array.from(nextAuras),
            totalKills: (prev.totalKills || 0) + 1,
            totalBattles: (Number(prev.totalBattles) || 0) + 1,
          };
        });
        if (completedRushStage >= 20 || completedRushStage === 10 || completedRushStage === 5) {
          void reportWorldNews('DUNGEON', `${hunter.name} がボスラッシュ連戦 ${completedRushStage}連勝 を達成！`);
        }
        const nextStage = completedRushStage + 1;
        const nextBoss = buildBossRushMonster(nextStage);
        showToast(
          unlockedNow
            ? `【解放】ボスラッシュ20連勝達成！秘宝オーラ「雷帝神のオーラ」を解放！ +${rushDef.rewardGold.toLocaleString()}G / +${rushDef.rewardGems}竜晶石`
            : `【連勝】第${completedRushStage}戦撃破！ +${rushDef.rewardGold.toLocaleString()}G / +${rushDef.rewardGems}竜晶石 → 第${nextStage}戦へ！`
        );
        setActiveBossRushStage(nextStage);
        setBattleKey(k => k + 1);
        setBattleMonster(nextBoss);
        setCurrentTab('battle');
        return;
      }

      if (completedExam) {
        sound.playFanfare();
        setHunter(prev => {
          const clearedSet = new Set(prev.hrExamsCleared || []);
          clearedSet.add(completedExam.hrReq);
          const auraSet = new Set(prev.unlockedAuraIds || []);
          if (completedExam.unlockAuraId) auraSet.add(completedExam.unlockAuraId);
          return {
            ...prev,
            gold: prev.gold + completedExam.rewardGold,
            gems: prev.gems + completedExam.rewardGems,
            hrExamsCleared: Array.from(clearedSet),
            unlockedAuraIds: Array.from(auraSet),
            totalKills: (prev.totalKills || 0) + 1,
            totalBattles: (Number(prev.totalBattles) || 0) + 1,
          };
        });
        showToast(`【合格】昇格試験「${completedExam.title}」合格！ ${completedExam.rewardNote}`);
        void reportWorldNews('EXAM', `${hunter.name} がHR${completedExam.hrReq}「${completedExam.title}」に合格しました！`);
        setActiveHrExam(null);
        setBattleMonster(null);
        setCurrentTab('hub');
        return;
      }

      const floorInfo = completedFloor ? getDungeonFloorInfo(completedFloor, completedMode) : null;
      const rarity = battleMonster?.rarity || 'N';
      const hiddenGold = completedHidden === 'GOLD_SLIME' ? 12000 : completedHidden === 'MERCHANT' ? 5000 : 0;
      const hiddenGems = completedHidden === 'GOLD_SLIME' ? 100 : completedHidden === 'MERCHANT' ? 50 : 0;
      const rewardGold = (floorInfo
        ? floorInfo.rewardGold
        : rarity === 'N' ? 35 : rarity === 'UC' ? 80 : rarity === 'R' ? 180 : rarity === 'SR' ? 400 : rarity === 'INFINITY' ? 150000 : 900) + hiddenGold;
      const rewardGems = (floorInfo
        ? floorInfo.rewardGems
        : rarity === 'N' ? 15 : rarity === 'UC' ? 30 : rarity === 'R' ? 50 : rarity === 'INFINITY' ? 5000 : 100) + hiddenGems;

      let updatedInv = [...hunter.inventory];
      if (completedHidden === 'MERCHANT') {
        const ex = updatedInv.find(i => i.name === '鎧玉');
        if (ex) {
          updatedInv = updatedInv.map(i => i.name === '鎧玉' ? { ...i, count: i.count + 3 } : i);
        } else {
          updatedInv.push({
            id: `mat_armor_orb_${Date.now()}`,
            name: '鎧玉',
            count: 3,
            type: 'MATERIAL',
            description: '迷宮の行商人から譲り受けた防具強化玉。',
            sellPrice: 200,
          });
        }
      }
      carvedMaterials.forEach(loot => {
        const existing = updatedInv.find(i => i.name === loot.name);
        if (existing) {
          updatedInv = updatedInv.map(i =>
            i.name === loot.name ? { ...i, count: i.count + loot.count } : i
          );
        } else {
          updatedInv.push({
            id: `mat_${Date.now()}_${Math.random()}`,
            name: loot.name,
            count: loot.count,
            type: 'MATERIAL',
            description: `${battleMonster?.name || 'モンスター'}から自動剥ぎ取りで入手した素材。`,
            sellPrice: 15,
          });
        }
      });

      const updatedRecruited = [...hunter.recruitedMonsters];
      const updatedPartyIds = [...hunter.activePartyIds];

      const updatedOwnedWeapons = [...hunter.ownedWeapons];
      let unlockedExclusiveName: string | null = null;
      if (completedFloor === DUNGEON_MAX_FLOOR && completedMode !== 'DANGER' && completedMode !== 'INFINITE') {
        const rewardName = completedMode === 'URA' ? '6ちゃんソード' : '魔の双剣・テンペスト';
        const template = WEAPONS_DATABASE.find(w => w.name === rewardName);
        if (template) {
          const uniqueReward: Weapon = {
            ...template,
            id: `${template.id}_dg_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
          };
          updatedOwnedWeapons.push(uniqueReward);
          unlockedExclusiveName = rewardName;
        }
      }
      if (completedMode === 'INFINITE' && completedFloor === 500) {
        const infPlusTemplate = WEAPONS_DATABASE.find(w => w.id === INF_PLUS_DUNGEON_500_WEAPON_ID);
        if (infPlusTemplate) {
          const uniqueInfPlus: Weapon = {
            ...infPlusTemplate,
            id: `${infPlusTemplate.id}_500f_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
          };
          updatedOwnedWeapons.push(uniqueInfPlus);
          unlockedExclusiveName = infPlusTemplate.name;
        }
      }

      let bonusGold = 0;
      let bonusGems = 0;
      let milestoneReward: DungeonMilestoneReward | null = null;
      const updatedOwnedArmors = [...hunter.ownedArmors];
      const updatedOwnedSkills = [...hunter.ownedSkills];
      const updatedEquippedSkills = [...hunter.equippedSkills];

      const currentRun = completedFloor && dungeonRunState ? dungeonRunState : null;
      const isContinuingRun = Boolean(currentRun && completedFloor && completedFloor < currentRun.endFloor);
      const isMilestoneComplete = Boolean(currentRun && completedFloor && completedFloor === currentRun.endFloor);

      if (isMilestoneComplete && currentRun) {
        milestoneReward = rollDungeonMilestoneReward(currentRun.startFloor, currentRun.endFloor, completedMode);
        bonusGold = milestoneReward.bonusGold;
        bonusGems = milestoneReward.bonusGems;
        milestoneReward.bonusItems.forEach(it => {
          const existing = updatedInv.find(x => x.id === it.id || x.name === it.name);
          if (existing) {
            updatedInv = updatedInv.map(x =>
              x.id === existing.id ? { ...x, count: x.count + it.count } : x
            );
          } else {
            updatedInv.push({
              id: it.id,
              name: it.name,
              count: it.count,
              type: it.type,
              description: it.description,
              sellPrice: 25,
            });
          }
        });
        if (milestoneReward.bonusWeapon) {
          updatedOwnedWeapons.push(milestoneReward.bonusWeapon);
          if (['SR', 'SSR', 'UR', 'LR', 'SEC', 'GOD', 'GOD+', 'EARTH', 'UNIVERSE', 'ULTIMATE', 'INFINITY'].includes(milestoneReward.bonusWeapon.rarity)) {
            void handleBlessingPull({
              itemType: 'WEAPON',
              name: milestoneReward.bonusWeapon.name,
              rarity: milestoneReward.bonusWeapon.rarity,
              sourceLabel: '迷宮10階層突破報酬',
            });
          }
        }
        if (milestoneReward.bonusArmor) {
          updatedOwnedArmors.push(milestoneReward.bonusArmor);
          if (['SR', 'SSR', 'UR', 'LR', 'SEC', 'GOD', 'GOD+', 'EARTH', 'UNIVERSE', 'ULTIMATE', 'INFINITY'].includes(milestoneReward.bonusArmor.rarity)) {
            void handleBlessingPull({
              itemType: 'ARMOR',
              name: milestoneReward.bonusArmor.name,
              rarity: milestoneReward.bonusArmor.rarity,
              sourceLabel: '迷宮10階層突破報酬',
            });
          }
        }
        if (milestoneReward.bonusSkill) {
          updatedOwnedSkills.push(milestoneReward.bonusSkill);
          if (updatedEquippedSkills.length < 4) updatedEquippedSkills.push(milestoneReward.bonusSkill);
          if (['SR', 'SSR', 'UR', 'LR', 'SEC', 'GOD', 'GOD+', 'EARTH', 'UNIVERSE', 'ULTIMATE', 'INFINITY'].includes(milestoneReward.bonusSkill.rarity)) {
            void handleBlessingPull({
              itemType: 'SKILL',
              name: milestoneReward.bonusSkill.name,
              rarity: milestoneReward.bonusSkill.rarity,
              sourceLabel: '迷宮10階層突破報酬',
            });
          }
        }
      }

      let grantedDangerAura = false;
      if (completedFloor === DUNGEON_MAX_FLOOR && completedMode === 'DANGER') {
        grantedDangerAura = true;
        void handleBlessingPull({
          itemType: 'UNIQUE_SKILL',
          name: '竜鬼神のオーラ（秘宝オーラ）',
          rarity: 'INFINITY',
          sourceLabel: '危険ダンジョン100F制覇',
        });
        void reportWorldNews('DUNGEON', `速報！${hunter.name} が危険ダンジョン100Fを完全制覇しました！`);
      }

      if (grantedDangerAura) {
        sound.playFanfare();
        showToast('危険100F完全制覇！超強化オメガクロニクルを撃破し秘宝「竜鬼神のオーラ(固有スキル別枠・毎T攻撃+15%)」を開放！');
      } else if (unlockedExclusiveName) {
        sound.playFanfare();
        const isInfPlus500 = completedMode === 'INFINITE' && completedFloor === 500;
        void handleBlessingPull({
          itemType: 'WEAPON',
          name: unlockedExclusiveName,
          rarity: isInfPlus500 ? 'INF+' : 'INFINITY',
          sourceLabel: isInfPlus500 ? '無限ダンジョン500F制覇' : completedMode === 'URA' ? '裏ダンジョン100F制覇' : 'ダンジョン100F制覇',
        });
        void reportWorldNews(
          'DUNGEON',
          isInfPlus500
            ? `歴史的偉業！${hunter.name} が無限ダンジョン ∞500F を制覇し特殊レアINF+「${unlockedExclusiveName}」を獲得！`
            : `${hunter.name} が${completedMode === 'URA' ? '裏' : '表'}100Fを制覇し「${unlockedExclusiveName}」を獲得！`
        );
        showToast(
          isInfPlus500
            ? `∞500F制覇！特殊レア「INF+」武器『${unlockedExclusiveName}』を獲得！（初撃ATK×2・10T異常無効）`
            : completedMode === 'URA'
            ? `裏100F完全制覇！限定武器「${unlockedExclusiveName} (ATK 8,800)」を入手！`
            : `100F完全制覇！限定武器「${unlockedExclusiveName}」を入手！`
        );
      } else if (isMilestoneComplete && milestoneReward) {
        sound.playFanfare();
        const prefix = completedMode === 'INFINITE' ? '∞' : completedMode === 'DANGER' ? '危' : completedMode === 'URA' ? '裏' : '';
        if (completedMode === 'INFINITE' && completedFloor && (completedFloor % 50 === 0 || completedFloor === 20)) {
          void reportWorldNews('DUNGEON', `${hunter.name} が無限ダンジョン ∞${completedFloor}F に到達しました！`);
        }
        showToast(`${prefix}${completedFloor}F突破！10階層ランダム報酬「${milestoneReward.summaryLabel}」を獲得！`);
      } else if (result === 'SCOUTED' && newMonster) {
        const uniquePet: Monster = {
          ...newMonster,
          id: `${newMonster.id}_${Date.now()}`,
        };
        updatedRecruited.push(uniquePet);
        if (updatedPartyIds.length < 3) {
          updatedPartyIds.push(uniquePet.id);
        }
        showToast(`【仲間】${uniquePet.name} をスカウト！ 魔物編成で武器・防具をD&D装備できます！`);
      } else if (completedFloor) {
        const prefix = completedMode === 'INFINITE' ? `∞${completedFloor}F` : completedMode === 'DANGER' ? `危${completedFloor}F` : completedMode === 'URA' ? `裏${completedFloor}F` : `${completedFloor}F`;
        const hiddenToast = completedHidden === 'GOLD_SLIME'
          ? '（黄金スライム撃破ボーナス込！）'
          : completedHidden === 'MERCHANT'
          ? '（行商人報酬 鎧玉×3込！）'
          : '';
        showToast(`【踏破】${prefix} 踏破！ ${rewardGold.toLocaleString()}G / 竜晶石+${rewardGems.toLocaleString()} を獲得！${hiddenToast}`);
      } else {
        showToast(`クリア！ 報酬 ${rewardGold.toLocaleString()}G / 竜晶石+${rewardGems.toLocaleString()} と自動剥ぎ取り素材を獲得！`);
      }

      const newClearedIds = activeQuest && !hunter.clearedQuestIds.includes(activeQuest.id)
        ? [...hunter.clearedQuestIds, activeQuest.id]
        : hunter.clearedQuestIds;

      const currentReached = hunter.dungeonFloorReached || 1;
      const currentUraReached = hunter.uraDungeonFloorReached || 1;
      const currentDangerReached = hunter.dangerDungeonFloorReached || 1;
      const currentInfiniteReached = hunter.infiniteDungeonFloorReached || 1;
      const nextFloorReached = completedFloor && completedMode === 'NORMAL'
        ? Math.min(DUNGEON_MAX_FLOOR, Math.max(currentReached, completedFloor + 1))
        : currentReached;
      const nextUraReached = completedFloor && completedMode === 'URA'
        ? Math.min(DUNGEON_MAX_FLOOR, Math.max(currentUraReached, completedFloor + 1))
        : currentUraReached;
      const nextDangerReached = completedFloor && completedMode === 'DANGER'
        ? Math.min(DUNGEON_MAX_FLOOR, Math.max(currentDangerReached, completedFloor + 1))
        : currentDangerReached;
      const nextInfiniteReached = completedFloor && completedMode === 'INFINITE'
        ? Math.max(currentInfiniteReached, completedFloor + 1)
        : currentInfiniteReached;

      const defeatedBaseId = battleMonster?.id?.replace(/_dg_\d+$/, '');
      const nextNormalCleared = Boolean(hunter.dungeonNormalCleared) || (completedFloor === DUNGEON_MAX_FLOOR && completedMode === 'NORMAL');
      const nextUraCleared = Boolean(hunter.dungeonUraCleared) || (completedFloor === DUNGEON_MAX_FLOOR && completedMode === 'URA');
      const nextDangerCleared = Boolean(hunter.dungeonDangerCleared) || (completedFloor === DUNGEON_MAX_FLOOR && completedMode === 'DANGER');

      setHunter(prev => {
        const nextDefeated = new Set(prev.defeatedMonsterIds || []);
        if (result === 'VICTORY' && defeatedBaseId) {
          nextDefeated.add(defeatedBaseId);
          if (completedFloor === DUNGEON_MAX_FLOOR) nextDefeated.add('boss_omega_chronicle');
        }
        const recoverHp = isContinuingRun ? Math.min(prev.maxHp, prev.hp + Math.round(prev.maxHp * 0.15)) : prev.hp;
        const recoverMp = isContinuingRun ? Math.min(prev.maxMp, prev.mp + Math.round(prev.maxMp * 0.2)) : prev.mp;
        const prevOwnedUnique = Array.isArray(prev.ownedUniqueSkills) ? prev.ownedUniqueSkills : [];
        const auraSet = new Set(prev.unlockedAuraIds || []);
        if (grantedDangerAura) auraSet.add('DRAGON_ONI');
        const nextMastery = { ...(prev.weaponMastery || {}) };
        if (prev.equippedWeapon) {
          const mk = getWeaponMasteryKey(prev.equippedWeapon);
          nextMastery[mk] = (nextMastery[mk] || 0) + 1;
        }
        if (prev.subWeapon) {
          const sk = getWeaponMasteryKey(prev.subWeapon);
          nextMastery[sk] = (nextMastery[sk] || 0) + 1;
        }
        const nextArmorMastery = { ...(prev.armorMastery || {}) };
        if (prev.equippedArmor) {
          const ak = getArmorMasteryKey(prev.equippedArmor);
          nextArmorMastery[ak] = (nextArmorMastery[ak] || 0) + 1;
        }
        let nextPass = addWeeklyPassProgress(prev.weeklyPass, 'kills', 1);
        const isHighRarityBoss = ['SSR', 'UR', 'LR', 'SEC', 'GOD', 'GOD+', 'EARTH', 'UNIVERSE', 'ULTIMATE', 'INFINITY'].includes(rarity);
        if ((completedFloor && completedFloor % 10 === 0) || isHighRarityBoss) {
          nextPass = addWeeklyPassProgress(nextPass, 'bossKills', 1);
        }
        if (completedFloor) {
          nextPass = addWeeklyPassProgress(nextPass, 'dungeonFloors', 1);
        }
        return {
          ...prev,
          hp: recoverHp,
          mp: recoverMp,
          gold: prev.gold + rewardGold + bonusGold,
          gems: prev.gems + rewardGems + bonusGems,
          tension: 0,
          ownedWeapons: updatedOwnedWeapons,
          ownedArmors: updatedOwnedArmors,
          ownedSkills: updatedOwnedSkills,
          equippedSkills: updatedEquippedSkills,
          ownedUniqueSkills: prevOwnedUnique,
          equippedUniqueSkill: prev.equippedUniqueSkill,
          hasDragonOniAura: grantedDangerAura ? true : prev.hasDragonOniAura,
          dragonOniAuraEnabled: grantedDangerAura ? true : prev.dragonOniAuraEnabled,
          unlockedAuraIds: Array.from(auraSet),
          activePartyIds: updatedPartyIds,
          recruitedMonsters: updatedRecruited,
          inventory: updatedInv,
          clearedQuestIds: newClearedIds,
          dungeonFloorReached: nextFloorReached,
          uraDungeonFloorReached: nextUraReached,
          dangerDungeonFloorReached: nextDangerReached,
          infiniteDungeonFloorReached: nextInfiniteReached,
          dungeonNormalCleared: nextNormalCleared,
          dungeonUraCleared: nextUraCleared,
          dungeonDangerCleared: nextDangerCleared,
          totalKills: Math.max(prev.totalKills || 0, prev.clearedQuestIds.length) + 1,
          totalBattles: (Number(prev.totalBattles) || 0) + 1,
          defeatedMonsterIds: Array.from(nextDefeated),
          weaponMastery: nextMastery,
          armorMastery: nextArmorMastery,
          weeklyPass: nextPass,
        };
      });

      if (rematch && !completedFloor && !completedMutation && completedRushStage === null && !completedExam && battleMonster) {
        const freshRematch: Monster = {
          ...battleMonster,
          hp: battleMonster.maxHp,
          parts: battleMonster.parts ? battleMonster.parts.map(p => ({ ...p, hp: p.maxHp, broken: false })) : [],
        };
        sound.playFanfare();
        setBattleKey(k => k + 1);
        setBattleMonster(freshRematch);
        setCurrentTab('battle');
        showToast(`再戦開始: ${battleMonster.name} に再び挑む！`);
        return;
      }

      if (isContinuingRun && currentRun && completedFloor) {
        const nextFloor = completedFloor + 1;
        const nextHidden = nextFloor % 10 !== 0 && Math.random() < 0.12
          ? (Math.random() < 0.55 ? 'GOLD_SLIME' : 'MERCHANT')
          : null;
        setDungeonRunState({
          ...currentRun,
          totalGold: currentRun.totalGold + rewardGold,
          totalGems: currentRun.totalGems + rewardGems,
        });
        setActiveHiddenEncounter(nextHidden);
        setActiveDungeonFloor(nextFloor);
        setBattleKey(k => k + 1);
        setBattleMonster(generateDungeonFloorMonster(nextFloor, completedMode));
        setCurrentTab('battle');
        return;
      }

      if (isMilestoneComplete && currentRun && milestoneReward) {
        setMilestoneModalData({
          reward: milestoneReward,
          totalGold: currentRun.totalGold + rewardGold,
          totalGems: currentRun.totalGems + rewardGems,
          exclusiveWeaponName: unlockedExclusiveName,
        });
      }
    } else {
      const failedInfinite = Boolean(completedFloor && completedMode === 'INFINITE');
      if (completedRushStage !== null) {
        showToast(`ボスラッシュは第${completedRushStage}戦で敗退…（自己ベスト: ${Math.max(hunter.bossRushBest || 0, completedRushStage - 1)}連勝）`);
      } else if (failedInfinite) {
        showToast(`無限ダンジョン ∞${completedFloor}F で敗北……最初から（1F）やり直しになります！`);
      } else if (!rematch) {
        showToast('力尽きてしまった……キャンプで態勢を整えました。');
      }
      setHunter(prev => ({
        ...prev,
        hp: prev.maxHp,
        mp: prev.maxMp,
        tension: 0,
        infiniteDungeonFloorReached: failedInfinite ? 1 : prev.infiniteDungeonFloorReached,
        totalBattles: (Number(prev.totalBattles) || 0) + 1,
      }));
      if (rematch && !completedFloor && !completedMutation && completedRushStage === null && !completedExam && battleMonster) {
        const freshRematch: Monster = {
          ...battleMonster,
          hp: battleMonster.maxHp,
          parts: battleMonster.parts ? battleMonster.parts.map(p => ({ ...p, hp: p.maxHp, broken: false })) : [],
        };
        sound.playFanfare();
        setBattleKey(k => k + 1);
        setBattleMonster(freshRematch);
        setCurrentTab('battle');
        showToast(`再戦開始: 体勢を立て直して ${battleMonster.name} に挑む！`);
        return;
      }
    }

    const originToRestore = battleReturnOrigin;
    setBattleMonster(null);
    setActiveQuest(null);
    setActiveDungeonFloor(null);
    setDungeonRunState(null);
    setActiveDailyMutation(null);
    setActiveBossRushStage(null);
    setActiveHrExam(null);
    setActiveHiddenEncounter(null);
    setBattleReturnOrigin(null);

    if (originToRestore?.from === 'FORGE' && !completedFloor && !completedMutation && completedRushStage === null) {
      setForgeRestoreState({ tab: originToRestore.forgeTab, detail: originToRestore.forgeDetail });
      setCurrentTab('forge');
    } else if (originToRestore?.from === 'COOKING' && !completedFloor && !completedMutation && completedRushStage === null) {
      setCookingRestoreRecipeId(originToRestore.cookingRecipeId);
      setCurrentTab('cooking');
    } else {
      setCurrentTab(completedFloor || completedMutation || completedRushStage !== null ? 'dungeon' : 'hub');
    }
  };

  const handleObtainWeapon = (weapon: Weapon) => {
    setHunter(prev => {
      const uniqueWeapon: Weapon = {
        ...weapon,
        id: `${weapon.id}_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      };
      showToast(`【武器】「${weapon.name} (${weapon.rarity})」を獲得！`);
      return {
        ...prev,
        ownedWeapons: [...prev.ownedWeapons, uniqueWeapon],
      };
    });
  };

  const handleObtainArmor = (armor: Armor) => {
    setHunter(prev => {
      const uniqueArmor: Armor = {
        ...armor,
        id: `${armor.id}_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      };
      showToast(`【防具】「${armor.name} (${armor.rarity})」を獲得！`);
      return {
        ...prev,
        ownedArmors: [...prev.ownedArmors, uniqueArmor],
      };
    });
  };

  const handleObtainSkill = (skill: Skill) => {
    setHunter(prev => {
      const uniqueSkill: Skill = {
        ...skill,
        id: `${skill.id}_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      };
      showToast(`【秘技】「${skill.name} (${skill.rarity})」を獲得！`);
      const updatedOwned = [...prev.ownedSkills, uniqueSkill];
      const updatedEquipped = prev.equippedSkills.length < 4 ? [...prev.equippedSkills, uniqueSkill] : prev.equippedSkills;
      return {
        ...prev,
        ownedSkills: updatedOwned,
        equippedSkills: updatedEquipped,
      };
    });
  };

  const handleBlessingPull = async (item: {
    itemType: 'WEAPON' | 'ARMOR' | 'SKILL' | 'UNIQUE_SKILL';
    name: string;
    rarity: Rarity;
    sourceLabel?: string;
  }) => {
    try {
      await fetch('/api/chat/blessing', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          senderName: hunter.name,
          itemType: item.itemType,
          itemName: item.name,
          rarity: item.rarity,
          sourceLabel: item.sourceLabel,
        }),
      });
    } catch {
      // ignore transient network errors
    }
  };

  const handleCasinoBlessing = async (payload: {
    itemType: 'CASINO_GOLD' | 'CASINO_GEMS';
    amount: number;
    gameName: string;
    multiplier?: number;
  }) => {
    try {
      await fetch('/api/chat/blessing', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          senderName: hunter.name,
          itemType: payload.itemType,
          amount: payload.amount,
          gameName: payload.gameName,
          multiplier: payload.multiplier,
        }),
      });
    } catch {
      // ignore transient network errors
    }
  };

  if (showTitle) {
    return (
      <>
        <TitleScreen
          account={account}
          onStartGame={() => setShowTitle(false)}
          onOpenLogin={() => setShowAccountModal(true)}
        />
        {showAccountModal && (
          <AccountModal
            account={account}
            sessionToken={sessionToken}
            saveStatus={saveStatus}
            lastSavedAt={lastSavedAt}
            hunter={hunter}
            onClose={() => setShowAccountModal(false)}
            onAuthSuccess={handleAuthSuccess}
            onAccountUpdated={setAccount}
            onLogout={handleLogout}
            onForceSave={flushSaveNow}
            onRestoreCloudState={handleRestoreFirestoreState}
          />
        )}
        {revealedUniqueSkill && (
          <UniqueSkillRevealModal
            skill={revealedUniqueSkill}
            onClose={() => {
              setRevealedUniqueSkill(null);
              if (account && !hunter.releaseBonusClaimed) {
                setShowTitle(false);
                setShowReleaseBonusModal(true);
              }
            }}
          />
        )}
      </>
    );
  }

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col font-sans selection:bg-amber-400 selection:text-slate-950">
      <Header
        currentTab={currentTab}
        onSelectTab={tab => {
          if (tab === 'battle' && !battleMonster) return;
          if (tab === 'loadout') setLoadoutInitialTab('EQUIP');
          setCurrentTab(tab);
        }}
        onReturnTitle={() => setShowTitle(true)}
        gold={hunter.gold}
        gems={hunter.gems}
        isMuted={isMuted}
        onToggleMute={handleToggleMute}
        onOpenLoginBonus={() => setShowLoginBonusModal(true)}
        onOpenTitles={() => setShowTitlesModal(true)}
        onOpenChronicle={() => setShowChronicleModal(true)}
        chronicleBadgeCount={chronicleBadgeCount}
        onOpenAccount={() => setShowAccountModal(true)}
        account={account}
        saveStatus={saveStatus}
        hasUnclaimedLoginBonus={!hasClaimedToday}
        pendingFriendCount={friendsState.incoming.length}
        unreadMailCount={unreadMailCount}
        inBattle={!!battleMonster}
      />

      <WorldNewsTicker items={worldNews} />

      {mailToast && (
        <button
          type="button"
          onClick={() => {
            sound.playClick();
            setMailToast(null);
            setCurrentTab('mail');
          }}
          className="fixed top-20 right-4 z-[150] max-w-xs px-4 py-3 rounded-xl bg-gradient-to-r from-[#2c210e] to-[#1a130b] border-2 border-amber-400 shadow-2xl text-left flex items-center gap-2.5 animate-fadeIn hover:border-amber-200"
        >
          <span className="material-symbols-outlined text-amber-300 text-2xl shrink-0">mark_email_unread</span>
          <div className="min-w-0">
            <div className="text-[10px] font-black text-amber-300 tracking-wider">新着メール</div>
            <div className="text-xs font-bold text-white truncate">{mailToast.text}</div>
          </div>
        </button>
      )}

      {account && !hunter.releaseBonusClaimed && (
        <div className="bg-gradient-to-r from-[#2c220f] via-[#3a2c12] to-[#2c220f] border-b border-[#d4af57]/50 px-4 py-2">
          <button
            type="button"
            onClick={() => {
              sound.playClick();
              setShowReleaseBonusModal(true);
            }}
            className="w-full max-w-6xl mx-auto flex items-center justify-center gap-2.5 text-xs font-black text-[#f4e4b5] hover:text-white transition-colors"
          >
            <Gift className="w-4 h-4 text-[#dfbc67] shrink-0" />
            <span>リリース特典（10,000 G ＋ 1,500 竜晶石）が受け取れます！</span>
            <span className="px-2.5 py-0.5 rounded bg-gradient-to-b from-[#e5c874] to-[#b58d34] text-[#141008] font-black text-[11px] shrink-0">
              受け取る
            </span>
          </button>
        </div>
      )}

      {(() => {
        const apology = account ? getApologyRewardForName(account.name) : null;
        if (!apology || hunter.apologyRewardClaimed) return null;
        return (
          <div className="bg-gradient-to-r from-indigo-950 via-fuchsia-950 to-indigo-950 border-b border-cyan-400/60 px-4 py-2">
            <button
              type="button"
              disabled={claimingApologyBonus}
              onClick={() => {
                sound.playClick();
                void handleClaimApologyBonus();
              }}
              className="w-full max-w-6xl mx-auto flex flex-wrap items-center justify-center gap-2.5 text-xs font-black text-cyan-100 hover:text-white transition-colors disabled:opacity-60"
            >
              <Gift className="w-4 h-4 text-cyan-300 shrink-0" />
              <span>
                【お詫び補償 第{apology.rank}位】{apology.gems.toLocaleString()} 竜晶石 ＋ {apology.gold.toLocaleString()} G が受け取れます！
              </span>
              <span className="px-2.5 py-0.5 rounded bg-gradient-to-r from-cyan-400 to-fuchsia-400 text-stone-950 font-black text-[11px] shrink-0">
                {claimingApologyBonus ? '受取中…' : '受け取る'}
              </span>
            </button>
          </div>
        );
      })()}

      {account && !hunter.newYearApology50kClaimed && (
        <div className="bg-gradient-to-r from-rose-950 via-amber-900/90 to-rose-950 border-b border-amber-300/80 px-4 py-2.5 shadow-lg">
          <button
            type="button"
            disabled={claimingNewYearApology}
            onClick={() => {
              sound.playClick();
              void handleClaimNewYearApology();
            }}
            className="w-full max-w-6xl mx-auto flex flex-wrap items-center justify-center gap-2.5 text-xs font-black text-amber-100 hover:text-white transition-colors disabled:opacity-60"
          >
            <Gift className="w-4 h-4 text-amber-300 shrink-0" />
            <span>
              【全員お詫び配布】不具合のお詫びとして <strong className="text-yellow-300">50,000 竜晶石</strong> をプレゼント！（お正月ガチャ10連分）
            </span>
            <span className="px-3 py-0.5 rounded bg-gradient-to-r from-amber-300 via-yellow-200 to-rose-300 text-stone-950 font-black text-[11px] shrink-0 shadow">
              {claimingNewYearApology ? '受取中…' : '今すぐ受け取る'}
            </span>
          </button>
        </div>
      )}

      {rtInvite && currentTab !== 'pvp' && (
        <div className="bg-gradient-to-r from-rose-950 via-amber-950 to-rose-950 border-b border-amber-400/70 px-4 py-2">
          <div className="w-full max-w-6xl mx-auto flex flex-wrap items-center justify-center gap-3 text-xs font-bold text-amber-100">
            <span className="flex items-center gap-1.5">
            <span className="material-symbols-outlined text-[18px]">swords</span>
            {rtInvite.fromName} からリアルタイム対戦の挑戦状が届いています！
          </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  sound.playTension();
                  sendRtEvent('RTPVP_INVITE_ACCEPT', { inviteId: rtInvite.inviteId });
                  clearRtInvite();
                  setCurrentTab('pvp');
                }}
                className="px-3 py-1 rounded bg-gradient-to-r from-rose-500 to-amber-400 text-stone-950 font-black text-[11px]"
              >
                受けて立つ
              </button>
              <button
                type="button"
                onClick={() => {
                  sound.playClick();
                  sendRtEvent('RTPVP_INVITE_DECLINE', { inviteId: rtInvite.inviteId });
                  clearRtInvite();
                }}
                className="px-2.5 py-1 rounded bg-slate-800 text-slate-200 text-[11px]"
              >
                辞退
              </button>
            </div>
          </div>
        </div>
      )}

      {notification && (
        <div className="bg-amber-500/10 border-b border-amber-500/20 text-amber-300 text-xs px-4 py-2 text-center font-medium animate-fadeIn google-emoji">
          {notification}
        </div>
      )}

      <main className="flex-1 pb-24 sm:pb-20">
        {currentTab === 'hub' && (
          <>
            <div className="max-w-7xl mx-auto px-4 pt-3 flex justify-end">
              <button
                type="button"
                onClick={() => {
                  sound.playClick();
                  setShowChronicleModal(true);
                }}
                className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-gradient-to-r from-[#241b0f] to-[#17111c] hover:from-[#322614] hover:to-[#221929] border border-[#c9a44c]/50 text-[11px] font-black text-[#f5df9e] shadow-md transition-all"
              >
                <span className="material-symbols-outlined text-base text-[#e5c874]">workspace_premium</span>
                <span>実績図鑑・累計ログボ・昇格試験</span>
                {chronicleBadgeCount > 0 && (
                  <span className="px-1.5 py-0.5 rounded-full bg-rose-600 text-white text-[9px] font-black leading-none">
                    {chronicleBadgeCount}
                  </span>
                )}
              </button>
            </div>
            <HubView
              hunter={hunter}
              quests={QUESTS_DATABASE}
              monsters={MONSTERS_DATABASE}
              onlineCount={onlineCount}
              onStartQuest={handleStartQuest}
              onOpenGacha={() => setCurrentTab('gacha')}
              onOpenForge={() => setCurrentTab('forge')}
              onOpenMaterials={() => setCurrentTab('materials')}
              onOpenLoginBonus={() => setShowLoginBonusModal(true)}
              onOpenUniqueSkills={() => {
                setLoadoutInitialTab('UNIQUE_SKILLS');
                setCurrentTab('loadout');
              }}
              onOpenTitles={() => setShowTitlesModal(true)}
            />
          </>
        )}

        {currentTab === 'dungeon' && (
          <DungeonView
            hunter={hunter}
            onStartFloor={handleStartDungeonFloor}
            onStartDailyMutation={handleStartDailyMutation}
            onStartBossRush={() => handleStartBossRush(1)}
          />
        )}

        {currentTab === 'raid' && (
          <RaidView
            hunter={hunter}
            account={account}
            sessionToken={sessionToken}
            liveRaid={raidLiveData}
            onUpdateHunter={updated => setHunter(prev => ({ ...prev, ...updated }))}
            onSyncServerState={serverState => {
              skipNextSaveRef.current = true;
              setHunter(serverState);
            }}
            onOpenAccount={() => setShowAccountModal(true)}
          />
        )}

        {currentTab === 'chat' && (
          <ChatView
            messages={onlineMessages}
            onlineCount={onlineCount}
            connected={wsConnected}
            senderName={hunter.name}
            senderHr={hunter.hr}
            onSendMessage={(text, id, room) => sendChatMessage(hunter.name, hunter.hr, text, id, room)}
            onFirestoreMessages={mergeExternalMessages}
          />
        )}

        {currentTab === 'pvp' && (
          <PvpView
            account={account}
            sessionToken={sessionToken}
            pvpUpdateTick={pvpUpdateTick}
            connected={wsConnected}
            onOpenAccount={() => setShowAccountModal(true)}
            rtLobby={rtLobby}
            rtQueueCount={rtQueueCount}
            rtRoom={rtRoom}
            rtRoomCode={rtRoomCode}
            rtInvite={rtInvite}
            rtError={rtError}
            rtNotice={rtNotice}
            sendRtEvent={sendRtEvent}
            clearRtRoom={clearRtRoom}
            clearRtRoomCode={clearRtRoomCode}
            clearRtInvite={clearRtInvite}
            clearRtError={clearRtError}
            clearRtNotice={clearRtNotice}
          />
        )}

        {currentTab === 'guild' && (
          <GuildView
            account={account}
            sessionToken={sessionToken}
            guildUpdateTick={guildUpdateTick}
            hunter={hunter}
            onUpdateHunter={handleUpdateHunter}
            onOpenAccount={() => setShowAccountModal(true)}
          />
        )}

        {currentTab === 'battle' && battleMonster && (
          <BattleView
            key={`btl_${battleKey}`}
            monster={battleMonster}
            hunter={hunter}
            dungeonFloor={activeDungeonFloor}
            dungeonRunProgress={
              activeDungeonFloor && dungeonRunState
                ? {
                    currentStep: activeDungeonFloor - dungeonRunState.startFloor + 1,
                    totalSteps: dungeonRunState.endFloor - dungeonRunState.startFloor + 1,
                    startFloor: dungeonRunState.startFloor,
                    endFloor: dungeonRunState.endFloor,
                    mode: dungeonRunState.mode,
                  }
                : null
            }
            dailyMutation={activeDailyMutation}
            bossRushStage={activeBossRushStage}
            hrExam={activeHrExam}
            hiddenEncounterType={activeHiddenEncounter}
            onRetreatDungeon={handleRetreatDungeon}
            returnLabel={
              battleReturnOrigin?.from === 'FORGE'
                ? '詳細・素材狩り（工房）へ戻る'
                : battleReturnOrigin?.from === 'COOKING'
                ? '詳細・素材狩り（料理）へ戻る'
                : undefined
            }
            onRematch={
              !activeDungeonFloor && !activeDailyMutation && activeBossRushStage === null && !activeHrExam
                ? (res, loot, scout) => handleBattleEnd(res, loot, scout, true)
                : undefined
            }
            onBattleEnd={handleBattleEnd}
            onUpdateHunter={handleUpdateHunter}
          />
        )}

        {currentTab === 'loadout' && (
          <LoadoutView
            hunter={hunter}
            onUpdateHunter={handleUpdateHunter}
            initialTab={loadoutInitialTab}
            sessionToken={sessionToken}
            onSyncServerState={handleSyncServerState}
            onUniqueSkillRevealed={setRevealedUniqueSkill}
          />
        )}

        {currentTab === 'party' && (
          <PartyView
            hunter={hunter}
            onUpdateHunter={handleUpdateHunter}
          />
        )}

        {currentTab === 'materials' && (
          <MaterialsView
            hunter={hunter}
            onUpdateHunter={handleUpdateHunter}
          />
        )}

        {currentTab === 'shop' && (
          <ShopView
            hunter={hunter}
            onUpdateHunter={handleUpdateHunter}
          />
        )}

        {currentTab === 'forge' && (
          <ForgeView
            hunter={hunter}
            onUpdateHunter={handleUpdateHunter}
            onBlessingPull={handleBlessingPull}
            onFightMonster={handleFightMonster}
            initialTab={forgeRestoreState?.tab}
            initialDetailTarget={forgeRestoreState?.detail || null}
            onConsumeInitialState={() => setForgeRestoreState(null)}
          />
        )}

        {currentTab === 'workshop_extra' && (
          <JewelMasteryDismantleView
            hunter={hunter}
            onUpdateHunter={handleUpdateHunter}
          />
        )}

        {currentTab === 'expedition' && (
          <ExpeditionView
            hunter={hunter}
            onUpdateHunter={handleUpdateHunter}
          />
        )}

        {currentTab === 'fishing' && (
          <FishingView
            hunter={hunter}
            onUpdateHunter={handleUpdateHunter}
          />
        )}

        {currentTab === 'pass' && (
          <BattlePassView
            hunter={hunter}
            onUpdateHunter={handleUpdateHunter}
          />
        )}

        {currentTab === 'market' && (
          <MarketView
            hunter={hunter}
            account={account}
            sessionToken={sessionToken}
            listings={marketListings}
            onOpenAccount={() => setShowAccountModal(true)}
            onSyncServerState={handleSyncServerState}
            onRefreshListings={setMarketListings}
          />
        )}

        {currentTab === 'jobs' && (
          <JobsView
            hunter={hunter}
            onUpdateHunter={handleUpdateHunter}
          />
        )}

        {currentTab === 'ranking' && (
          <RankingView
            hunter={hunter}
            account={account}
            sessionToken={sessionToken}
            ranking={ranking}
            friendsState={friendsState}
            onRefreshRanking={setRanking}
            onSyncServerState={handleSyncServerState}
            onUpdateHunter={handleUpdateHunter}
            onOpenAccount={() => setShowAccountModal(true)}
            onSendFriendRequest={handleSendFriendRequest}
            onOpenFriends={() => setCurrentTab('friends')}
          />
        )}

        {currentTab === 'friends' && (
          <FriendsView
            account={account}
            sessionToken={sessionToken}
            friendsState={friendsState}
            onFriendsStateChange={setFriendsState}
            onRefreshFriends={() => fetchFriends(sessionToken)}
            onSendFriendRequest={handleSendFriendRequest}
            onOpenAccount={() => setShowAccountModal(true)}
            onOpenRanking={() => setCurrentTab('ranking')}
            rentedFriendName={hunter.rentedFriendName || null}
            onRentFriend={friend => {
              if (!friend) {
                handleUpdateHunter({
                  rentedFriendName: null,
                  rentedFriendPower: 0,
                  rentedFriendElement: null,
                });
                showToast('フレンドの助っ人を解除しました。');
              } else {
                handleUpdateHunter({
                  rentedFriendName: friend.name,
                  rentedFriendPower: friend.powerScore,
                });
                sound.playClick();
                showToast(`【助っ人】${friend.name} を助っ人に編成しました！（戦闘時 ATK+8%＆奇数T追撃）`);
              }
            }}
          />
        )}

        {currentTab === 'gacha' && (
          <GachaView
            hunter={hunter}
            onUpdateHunter={handleUpdateHunter}
            onObtainWeapon={handleObtainWeapon}
            onObtainArmor={handleObtainArmor}
            onObtainSkill={handleObtainSkill}
            onBlessingPull={handleBlessingPull}
          />
        )}

        {currentTab === 'cooking' && (
          <CookingView
            hunter={hunter}
            onUpdateHunter={handleUpdateHunter}
            onFightMonster={handleFightMonster}
            initialDetailRecipeId={cookingRestoreRecipeId}
            onConsumeInitialState={() => setCookingRestoreRecipeId(null)}
          />
        )}

        {currentTab === 'casino' && (
          <CasinoView
            hunter={hunter}
            arenaLiveData={arenaLiveData}
            onUpdateHunter={handleUpdateHunter}
            onRecordWin={() => {
              setHunter(prev => ({
                ...prev,
                casinoWins: (prev.casinoWins || 0) + 1,
                weeklyPass: addWeeklyPassProgress(prev.weeklyPass, 'casinoWins', 1),
              }));
            }}
            onCasinoBlessing={handleCasinoBlessing}
          />
        )}

        {currentTab === 'mail' && (
          <MailView
            account={account}
            sessionToken={sessionToken}
            hunter={hunter}
            friends={friendsState}
            mailUpdateTick={mailUpdateTick}
            onOpenAccount={() => setShowAccountModal(true)}
            onSyncServerState={handleSyncServerState}
            onBadgeCountChange={setUnreadMailCount}
          />
        )}
      </main>

      {currentTab !== 'chat' && (
        <FloatingMiniChat
          messages={onlineMessages}
          onlineCount={onlineCount}
          connected={wsConnected}
          senderName={hunter.name}
          senderHr={hunter.hr}
          onSendMessage={(text, id, room) => sendChatMessage(hunter.name, hunter.hr, text, id, room)}
          onOpenFullChat={() => setCurrentTab('chat')}
        />
      )}

      {showAccountModal && (
        <AccountModal
          account={account}
          sessionToken={sessionToken}
          saveStatus={saveStatus}
          lastSavedAt={lastSavedAt}
          hunter={hunter}
          onClose={() => setShowAccountModal(false)}
          onAuthSuccess={handleAuthSuccess}
          onAccountUpdated={setAccount}
          onLogout={handleLogout}
          onForceSave={flushSaveNow}
          onRestoreCloudState={handleRestoreFirestoreState}
        />
      )}

      {showLoginBonusModal && (
        <LoginBonusModal
          hunter={hunter}
          onClose={() => setShowLoginBonusModal(false)}
          onClaimReward={handleClaimLoginReward}
          hasClaimedToday={hasClaimedToday}
          currentDay={loginStreak}
        />
      )}

      {showReleaseBonusModal && account && !hunter.releaseBonusClaimed && (
        <ReleaseBonusModal
          onClose={() => setShowReleaseBonusModal(false)}
          onClaim={handleClaimReleaseBonus}
          claiming={claimingReleaseBonus}
        />
      )}

      {revealedUniqueSkill && (
        <UniqueSkillRevealModal
          skill={revealedUniqueSkill}
          onClose={() => {
            setRevealedUniqueSkill(null);
            if (account && !hunter.releaseBonusClaimed) {
              setShowReleaseBonusModal(true);
            }
          }}
        />
      )}

      {showTitlesModal && (
        <TitlesModal
          hunter={hunter}
          onClose={() => setShowTitlesModal(false)}
          onEquipTitle={titleId => {
            handleUpdateHunter({ equippedTitleId: titleId });
            showToast(titleId ? '称号を装備しました！' : '称号を外しました。');
          }}
        />
      )}

      <ChronicleModal
        open={showChronicleModal}
        onClose={() => setShowChronicleModal(false)}
        hunter={hunter}
        onUpdateHunter={handleUpdateHunter}
        onStartHrExam={handleStartHrExam}
      />

      {milestoneModalData && (
        <DungeonMilestoneModal
          reward={milestoneModalData.reward}
          totalGold={milestoneModalData.totalGold}
          totalGems={milestoneModalData.totalGems}
          exclusiveWeaponName={milestoneModalData.exclusiveWeaponName}
          onContinueNext={() => {
            const nextStart = milestoneModalData.reward.endFloor + 1;
            const nextMode = milestoneModalData.reward.mode;
            setMilestoneModalData(null);
            handleStartDungeonFloor(nextStart, nextMode);
          }}
          onClose={() => setMilestoneModalData(null)}
        />
      )}

      <footer className="border-t border-slate-900 bg-slate-950 py-4 px-6 text-center text-xs text-slate-500">
        ドラゴンハンター・クロニクル (Dragon Hunter Chronicles)
      </footer>
    </div>
  );
}
