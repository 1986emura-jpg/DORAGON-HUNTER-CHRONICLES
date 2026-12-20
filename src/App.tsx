import React, { useState, useEffect, useRef } from 'react';
import { Header, NavTab } from './components/Header';
import { HubView } from './components/HubView';
import { BattleView } from './components/BattleView';
import { LoadoutView } from './components/LoadoutView';
import { PartyView } from './components/PartyView';
import { MaterialsView } from './components/MaterialsView';
import { ShopView } from './components/ShopView';
import { ForgeView } from './components/ForgeView';
import { GachaView } from './components/GachaView';
import { MarketView } from './components/MarketView';
import { JobsView } from './components/JobsView';
import { RankingView } from './components/RankingView';
import { FriendsView } from './components/FriendsView';
import { TitleScreen } from './components/TitleScreen';
import { AccountModal } from './components/AccountModal';
import { LoginBonusModal, LoginReward } from './components/LoginBonusModal';
import { AccountInfo, FriendsState, HunterState, Monster, Quest, Weapon, Armor, Skill } from './types/game';
import {
  MONSTERS_DATABASE,
  QUESTS_DATABASE,
  INITIAL_STARTER_WEAPON,
  INITIAL_STARTER_ARMOR,
  INITIAL_INVENTORY,
} from './data/gameData';
import { useOnlineSync } from './utils/useOnlineSync';
import { sound } from './utils/audio';

const GUEST_SAVE_KEY = 'dhc_guest_save_v2';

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
    equippedSkills: [],
    ownedWeapons: [INITIAL_STARTER_WEAPON],
    ownedArmors: [INITIAL_STARTER_ARMOR],
    ownedSkills: [],
    activePartyIds: [],
    recruitedMonsters: [],
    inventory: [...INITIAL_INVENTORY],
    tactic: 'AGGRESSIVE',
    clearedQuestIds: [],
    currentJobId: 'WARRIOR',
    jobHrs: { WARRIOR: 1 },
    subWeapon: null,
  };
}

function loadGuestSave(): HunterState {
  try {
    const raw = localStorage.getItem(GUEST_SAVE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === 'object' && parsed.equippedWeapon && parsed.equippedArmor) {
        return { ...createInitialHunter(), ...parsed };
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
    listings: marketListings,
    setListings: setMarketListings,
    ranking,
    setRanking,
    friendUpdateTick,
    connected: wsConnected,
    sendChatMessage,
  } = useOnlineSync();

  const [hunter, setHunter] = useState<HunterState>(() => loadGuestSave());

  // Account auth state (sessionToken stays strictly in React memory — never in localStorage)
  const [account, setAccount] = useState<AccountInfo | null>(null);
  const [sessionToken, setSessionToken] = useState<string | null>(null);
  const [saveStatus, setSaveStatus] = useState<'IDLE' | 'SAVING' | 'SAVED' | 'ERROR'>('IDLE');
  const [lastSavedAt, setLastSavedAt] = useState<number | null>(null);
  const [showAccountModal, setShowAccountModal] = useState<boolean>(false);
  const [friendsState, setFriendsState] = useState<FriendsState>({
    friends: [],
    incoming: [],
    outgoing: [],
  });

  const [showTitle, setShowTitle] = useState<boolean>(true);
  const [currentTab, setCurrentTab] = useState<NavTab>('hub');
  const [battleMonster, setBattleMonster] = useState<Monster | null>(null);
  const [activeQuest, setActiveQuest] = useState<Quest | null>(null);
  const [isMuted, setIsMuted] = useState<boolean>(false);
  const [showLoginBonusModal, setShowLoginBonusModal] = useState<boolean>(false);

  const skipNextSaveRef = useRef<boolean>(false);

  // Daily Login Bonus
  const todayStr = new Date().toISOString().slice(0, 10);
  const [lastLoginDate, setLastLoginDate] = useState<string>(() => localStorage.getItem('dhc_last_login_date') || '');
  const [loginStreak, setLoginStreak] = useState<number>(() => {
    const saved = localStorage.getItem('dhc_login_streak');
    return saved ? parseInt(saved, 10) : 1;
  });
  const hasClaimedToday = lastLoginDate === todayStr;

  const [notification, setNotification] = useState<string | null>(
    'ゲストとしてすぐに遊べます。「アカウント」から名前とパスワードだけで登録すると自動保存＆売買市場が使えます！'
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

  // Automatic save effect (Guest -> localStorage, Logged-in Account -> Server debounced autosave)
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

    const timer = window.setTimeout(async () => {
      setSaveStatus('SAVING');
      try {
        const res = await fetch('/api/save', {
          method: 'PUT',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${sessionToken}`,
          },
          body: JSON.stringify({ hunterState: hunter }),
        });
        if (!res.ok) {
          setSaveStatus('ERROR');
          return;
        }
        const data = await res.json();
        setSaveStatus('SAVED');
        setLastSavedAt(data.updatedAt || Date.now());
        if (data.payout && (data.payout.gold > 0 || data.payout.gems > 0)) {
          skipNextSaveRef.current = true;
          setHunter(prev => ({
            ...prev,
            gold: prev.gold + (data.payout.gold || 0),
            gems: prev.gems + (data.payout.gems || 0),
          }));
          showToast(
            `💰 マーケット売上を受取！ +${(data.payout.gold || 0).toLocaleString()} G / +${(data.payout.gems || 0).toLocaleString()} 竜晶石`
          );
        }
      } catch {
        setSaveStatus('ERROR');
      }
    }, 1000);

    return () => clearTimeout(timer);
  }, [hunter, account, sessionToken]);

  const handleAuthSuccess = (
    token: string,
    acc: AccountInfo,
    serverState: HunterState | null,
    payout: { gold: number; gems: number }
  ) => {
    setSessionToken(token);
    setAccount(acc);
    setSaveStatus('SAVED');
    setLastSavedAt(acc.updatedAt);

    if (serverState) {
      skipNextSaveRef.current = true;
      setHunter({ ...createInitialHunter(), ...serverState, name: acc.name });
    } else {
      setHunter(prev => ({ ...prev, name: acc.name }));
    }

    if (payout && (payout.gold > 0 || payout.gems > 0)) {
      showToast(
        `おかえりなさい ${acc.name}！ マーケット売上 +${payout.gold.toLocaleString()} G / +${payout.gems.toLocaleString()} 竜晶石 を受け取りました！`
      );
    } else {
      showToast(`${acc.name} としてログインしました（アカウント自動セーブ有効）！`);
    }
  };

  const handleLogout = async () => {
    if (sessionToken) {
      try {
        await fetch('/api/auth/logout', {
          method: 'POST',
          headers: { Authorization: `Bearer ${sessionToken}` },
        });
      } catch {
        // ignore
      }
    }
    setAccount(null);
    setSessionToken(null);
    setFriendsState({ friends: [], incoming: [], outgoing: [] });
    setSaveStatus('IDLE');
    setLastSavedAt(null);
    skipNextSaveRef.current = true;
    setHunter(loadGuestSave());
    showToast('ログアウトしました（ゲストモードへ切り替え）。');
  };

  const handleSyncServerState = (nextState: HunterState) => {
    skipNextSaveRef.current = true;
    setHunter(prev => ({ ...prev, ...nextState }));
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

    showToast(`🎁 ログインボーナス獲得！ 竜晶石 +${reward.gems}個、${reward.gold.toLocaleString()}G！`);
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
    setBattleMonster(freshMonster);
    setCurrentTab('battle');
    showToast(`クエスト出発: ${quest.title}！`);
  };

  const handleBattleEnd = (
    result: 'VICTORY' | 'DEFEAT' | 'SCOUTED',
    carvedMaterials: Array<{ name: string; count: number }>,
    newMonster?: Monster
  ) => {
    if (result === 'VICTORY' || result === 'SCOUTED') {
      const rarity = battleMonster?.rarity || 'N';
      const rewardGold = rarity === 'N' ? 35 : rarity === 'UC' ? 80 : rarity === 'R' ? 180 : rarity === 'SR' ? 400 : rarity === 'INFINITY' ? 5000 : 900;
      const rewardGems = rarity === 'N' ? 15 : rarity === 'UC' ? 30 : rarity === 'R' ? 50 : rarity === 'INFINITY' ? 500 : 100;

      let updatedInv = [...hunter.inventory];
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

      if (result === 'SCOUTED' && newMonster) {
        const uniquePet: Monster = {
          ...newMonster,
          id: `${newMonster.id}_${Date.now()}`,
        };
        updatedRecruited.push(uniquePet);
        if (updatedPartyIds.length < 3) {
          updatedPartyIds.push(uniquePet.id);
        }
        showToast(`✨ ${uniquePet.name} をスカウト！ 魔物編成で武器・防具をD&D装備できます！`);
      } else {
        showToast(`クリア！ 報酬 ${rewardGold}G / 竜晶石+${rewardGems} と自動剥ぎ取り素材を獲得！`);
      }

      const newClearedIds = activeQuest && !hunter.clearedQuestIds.includes(activeQuest.id)
        ? [...hunter.clearedQuestIds, activeQuest.id]
        : hunter.clearedQuestIds;

      setHunter(prev => ({
        ...prev,
        gold: prev.gold + rewardGold,
        gems: prev.gems + rewardGems,
        tension: 0,
        activePartyIds: updatedPartyIds,
        recruitedMonsters: updatedRecruited,
        inventory: updatedInv,
        clearedQuestIds: newClearedIds,
      }));
    } else {
      showToast('力尽きてしまった……キャンプで態勢を整えました。');
      setHunter(prev => ({ ...prev, hp: prev.maxHp, mp: prev.maxMp, tension: 0 }));
    }

    setBattleMonster(null);
    setActiveQuest(null);
    setCurrentTab('hub');
  };

  const handleObtainWeapon = (weapon: Weapon) => {
    setHunter(prev => {
      const uniqueWeapon: Weapon = {
        ...weapon,
        id: `${weapon.id}_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      };
      showToast(`⚔️ 武器「${weapon.name} (${weapon.rarity})」を獲得！`);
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
      showToast(`🛡️ 防具「${armor.name} (${armor.rarity})」を獲得！`);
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
      showToast(`✨ 秘技「${skill.name} (${skill.rarity})」を獲得！`);
      const updatedOwned = [...prev.ownedSkills, uniqueSkill];
      const updatedEquipped = prev.equippedSkills.length < 4 ? [...prev.equippedSkills, uniqueSkill] : prev.equippedSkills;
      return {
        ...prev,
        ownedSkills: updatedOwned,
        equippedSkills: updatedEquipped,
      };
    });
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
          setCurrentTab(tab);
        }}
        onReturnTitle={() => setShowTitle(true)}
        gold={hunter.gold}
        gems={hunter.gems}
        isMuted={isMuted}
        onToggleMute={handleToggleMute}
        onOpenLoginBonus={() => setShowLoginBonusModal(true)}
        onOpenAccount={() => setShowAccountModal(true)}
        account={account}
        saveStatus={saveStatus}
        hasUnclaimedLoginBonus={!hasClaimedToday}
        pendingFriendCount={friendsState.incoming.length}
        inBattle={!!battleMonster}
      />

      {notification && (
        <div className="bg-amber-500/10 border-b border-amber-500/20 text-amber-300 text-xs px-4 py-2 text-center font-medium animate-fadeIn google-emoji">
          {notification}
        </div>
      )}

      <main className="flex-1 pb-16">
        {currentTab === 'hub' && (
          <HubView
            hunter={hunter}
            quests={QUESTS_DATABASE}
            monsters={MONSTERS_DATABASE}
            onlineMessages={onlineMessages}
            onlineCount={onlineCount}
            wsConnected={wsConnected}
            onSendChatMessage={(text, id) => sendChatMessage(hunter.name, hunter.hr, text, id)}
            onStartQuest={handleStartQuest}
            onOpenGacha={() => setCurrentTab('gacha')}
            onOpenForge={() => setCurrentTab('forge')}
            onOpenMaterials={() => setCurrentTab('materials')}
            onOpenLoginBonus={() => setShowLoginBonusModal(true)}
          />
        )}

        {currentTab === 'battle' && battleMonster && (
          <BattleView
            monster={battleMonster}
            hunter={hunter}
            onBattleEnd={handleBattleEnd}
            onUpdateHunter={handleUpdateHunter}
          />
        )}

        {currentTab === 'loadout' && (
          <LoadoutView
            hunter={hunter}
            onUpdateHunter={handleUpdateHunter}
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
          />
        )}

        {currentTab === 'gacha' && (
          <GachaView
            hunter={hunter}
            onUpdateHunter={handleUpdateHunter}
            onObtainWeapon={handleObtainWeapon}
            onObtainArmor={handleObtainArmor}
            onObtainSkill={handleObtainSkill}
          />
        )}
      </main>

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

      <footer className="border-t border-slate-900 bg-slate-950 py-4 px-6 text-center text-xs text-slate-500">
        ドラゴンハンター・クロニクル (Dragon Hunter Chronicles)
      </footer>
    </div>
  );
}
