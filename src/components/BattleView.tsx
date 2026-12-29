import React, { useEffect, useRef, useState } from 'react';
import {
  Sword,
  Sparkles,
  Shield,
  Package,
  Award,
  Crosshair,
  Zap,
  Users,
  CheckCircle2,
  AlertCircle
} from 'lucide-react';
import { Monster, MonsterHeart, HunterState, MonsterPart, Skill, ActiveStatus, ElementType } from '../types/game';
import { VisualBadge } from './VisualBadge';
import { sound } from '../utils/audio';
import { createMonsterHeartFromMonster, formatMonsterHeartBonuses } from '../utils/monsterHearts';
import {
  STATUS_META_MAP,
  applyStatusCondition,
  calculateStatusTickDamage,
  checkParalysisImmobilized,
  checkConfusionSelfAttack,
  applyStatusDamageModifier,
  tickStatusTurn,
} from '../utils/statusEffects';
import { getMonsterExpReward, processHunterExpGain, LevelUpResult } from '../utils/levelSystem';
import { getEffectiveHunterStats, getJobById } from '../data/jobsData';
import { isFoodIngredientName } from '../data/cookingData';
import { ExpBar } from './ExpBar';
import { DungeonMode } from '../data/dungeonData';
import {
  DailyMutationDef,
  HrExamDef,
  getChainMultiplier,
  getSecretAuraById,
  getUnlockedAurasForHunter,
  isElementWeakness,
} from '../data/extraSystemsData';

export interface DungeonRunProgress {
  currentStep: number;
  totalSteps: number;
  startFloor: number;
  endFloor: number;
  mode: DungeonMode;
}

interface FloatingDamagePopup {
  id: number;
  text: string;
  label?: string;
  colorClass: string;
  isCrit?: boolean;
  offsetX: number;
}

interface BattleViewProps {
  monster: Monster;
  hunter: HunterState;
  dungeonFloor?: number | null;
  dungeonRunProgress?: DungeonRunProgress | null;
  isRaidMode?: boolean;
  raidBossLiveHp?: number;
  dailyMutation?: DailyMutationDef | null;
  bossRushStage?: number | null;
  hrExam?: HrExamDef | null;
  hiddenEncounterType?: 'GOLD_SLIME' | 'MERCHANT' | null;
  onRaidDamageDealt?: (damage: number, actionLabel: string) => void;
  onExitRaid?: () => void;
  onRetreatDungeon?: () => void;
  returnLabel?: string;
  onRematch?: (
    result: 'VICTORY' | 'DEFEAT' | 'SCOUTED',
    carvedMaterials: Array<{ name: string; count: number }>,
    scoutedMonster?: Monster
  ) => void;
  onBattleEnd: (
    result: 'VICTORY' | 'DEFEAT' | 'SCOUTED',
    carvedMaterials: Array<{ name: string; count: number }>,
    scoutedMonster?: Monster
  ) => void;
  onUpdateHunter: (updated: Partial<HunterState>) => void;
}

export const BattleView: React.FC<BattleViewProps> = ({
  monster: initialMonster,
  hunter,
  dungeonFloor = null,
  dungeonRunProgress = null,
  isRaidMode = false,
  raidBossLiveHp,
  dailyMutation = null,
  bossRushStage = null,
  hrExam = null,
  hiddenEncounterType = null,
  onRaidDamageDealt,
  onExitRaid,
  onRetreatDungeon,
  returnLabel,
  onRematch,
  onBattleEnd,
  onUpdateHunter,
}) => {
  const [enemy, setEnemy] = useState<Monster>({ ...initialMonster, status: null });
  const [hunterStatus, setHunterStatus] = useState<ActiveStatus | null>(null);
  const [hunterStatuses, setHunterStatuses] = useState<ActiveStatus[]>([]);
  const [hunterAtkDebuff, setHunterAtkDebuff] = useState<{ pct: number; turns: number } | null>(null);
  const [hunterDefDebuff, setHunterDefDebuff] = useState<{ pct: number; turns: number } | null>(null);
  const [hunterSkillSealTurns, setHunterSkillSealTurns] = useState<number>(0);
  const [selectedPartId, setSelectedPartId] = useState<string>(
    initialMonster.parts && initialMonster.parts.length > 0 ? initialMonster.parts[0].id : ''
  );
  const [battleLogs, setBattleLogs] = useState<string[]>([
    `野性の ${initialMonster.name} が立ちはだかった！`,
    `竜狩人の戦いが始まった！`,
  ]);
  const [turn, setTurn] = useState<number>(1);
  const [actionMenu, setActionMenu] = useState<'MAIN' | 'SKILLS' | 'ITEMS' | 'MONSTER_ORDERS' | 'INFUSE'>('MAIN');
  const [isProcessing, setIsProcessing] = useState<boolean>(false);
  const [isBlinded, setIsBlinded] = useState<number>(0);
  const [isHunterGuarding, setIsHunterGuarding] = useState<boolean>(false);
  const [enemyAtkDebuff, setEnemyAtkDebuff] = useState<{ pct: number; turns: number } | null>(null);
  const [enemyAtkBuff, setEnemyAtkBuff] = useState<{ mult: number; turns: number } | null>(null);
  const [enemyEvasionBuff, setEnemyEvasionBuff] = useState<{ pct: number; turns: number } | null>(null);
  const [enemyCureCooldown, setEnemyCureCooldown] = useState<number>(0);
  const [enemySkillSealTurns, setEnemySkillSealTurns] = useState<number>(0);
  // #1 Elemental weakness chain counter
  const [weakChain, setWeakChain] = useState<number>(0);
  // Special SUSHI Rank: 寿司ソード passive (+5%, +10%, +15%... cumulative ATK per enemy hit taken)
  const [sushiHitCount, setSushiHitCount] = useState<number>(0);
  const [sushiAtkBonusPct, setSushiAtkBonusPct] = useState<number>(0);
  const hasSushiSword = Boolean(
    hunter.equippedWeapon?.name?.includes('寿司ソード') ||
    hunter.equippedWeapon?.rarity === 'SUSHI' ||
    hunter.subWeapon?.name?.includes('寿司ソード') ||
    hunter.subWeapon?.rarity === 'SUSHI'
  );
  // INF+ special passive: Turn 1 ATK x2 & immune to enemy status ailments for 10 turns
  const hasInfPlusGear = Boolean(
    hunter.equippedWeapon?.rarity === 'INF+' ||
    hunter.subWeapon?.rarity === 'INF+' ||
    hunter.equippedArmor?.rarity === 'INF+'
  );
  const [hunterAtkBuff, setHunterAtkBuff] = useState<{ mult: number; turns: number } | null>(null);
  const [hunterEvasionBuff, setHunterEvasionBuff] = useState<{ pct: number; turns: number } | null>(null);
  const [hunterDoubleAtkBuff, setHunterDoubleAtkBuff] = useState<{ pct: number; turns: number } | null>(null);

  // Floating damage & heal popups
  const popupIdRef = useRef<number>(1);
  const [enemyPopups, setEnemyPopups] = useState<FloatingDamagePopup[]>([]);
  const [hunterPopups, setHunterPopups] = useState<FloatingDamagePopup[]>([]);
  const [lastEnemyDmg, setLastEnemyDmg] = useState<{ amount: number; isCrit?: boolean; label?: string } | null>(null);
  const [lastHunterDmg, setLastHunterDmg] = useState<{ amount: number; isHeal?: boolean; label?: string } | null>(null);

  const pushEnemyPopup = (text: string, colorClass: string, label?: string, isCrit = false) => {
    const id = popupIdRef.current++;
    const offsetX = (Math.random() - 0.5) * 64;
    setEnemyPopups(prev => [...prev.slice(-4), { id, text, label, colorClass, isCrit, offsetX }]);
    window.setTimeout(() => {
      setEnemyPopups(prev => prev.filter(p => p.id !== id));
    }, 1400);
  };

  const pushHunterPopup = (text: string, colorClass: string, label?: string) => {
    const id = popupIdRef.current++;
    const offsetX = (Math.random() - 0.5) * 48;
    setHunterPopups(prev => [...prev.slice(-4), { id, text, label, colorClass, offsetX }]);
    window.setTimeout(() => {
      setHunterPopups(prev => prev.filter(p => p.id !== id));
    }, 1400);
  };

  // Victory / EXP / Level up state
  const [battlePhase, setBattlePhase] = useState<'FIGHTING' | 'CARVING' | 'SCOUT_SUCCESS' | 'GAMEOVER'>('FIGHTING');
  const [carvedLoot, setCarvedLoot] = useState<Array<{ name: string; count: number }>>([]);
  const [scoutedMonster, setScoutedMonster] = useState<Monster | null>(null);
  const [earnedExp, setEarnedExp] = useState<number>(0);
  const [levelUpData, setLevelUpData] = useState<LevelUpResult | null>(null);
  const [droppedHeart, setDroppedHeart] = useState<MonsterHeart | null>(null);
  const victoryTriggeredRef = useRef<boolean>(false);

  const partyMonsters = hunter.recruitedMonsters.filter(m => hunter.activePartyIds.includes(m.id));
  const companionAutoMode = hunter.companionAutoMode || 'AUTO_STRONGEST';
  const [companionHpMap, setCompanionHpMap] = useState<Record<string, number>>(() => {
    const map: Record<string, number> = {};
    for (const m of hunter.recruitedMonsters.filter(x => hunter.activePartyIds.includes(x.id))) {
      map[m.id] = Math.max(1, Number(m.maxHp) || Number(m.hp) || 100);
    }
    return map;
  });
  const [companionsActedThisTurn, setCompanionsActedThisTurn] = useState<Record<string, boolean>>({});
  const getCompanionMaxHp = (pet: Monster) => Math.max(1, Number(pet.maxHp) || Number(pet.hp) || 100);
  const getCompanionLiveHp = (pet: Monster) =>
    companionHpMap[pet.id] !== undefined ? companionHpMap[pet.id] : getCompanionMaxHp(pet);

  // Effective stats including active Job multipliers, Majin dual-wield subWeapon, and Hidden Stats
  const activeJob = getJobById(hunter.currentJobId);
  const eff = getEffectiveHunterStats(hunter);
  const hidden = eff.hidden;

  // Job-specific battle mechanics (Majin unchanged!)
  const isGodhand = activeJob.id === 'GODHAND';
  const isArchmage = activeJob.id === 'ARCHMAGE';
  const isHighPriest = activeJob.id === 'HIGH_PRIEST';
  const isNinja = activeJob.id === 'NINJA';
  const isSpellblade = activeJob.id === 'SPELLBLADE';
  const isGuardian = activeJob.id === 'GUARDIAN';
  const isDragonJob = activeJob.id === 'DRAGON';
  const isThunderSage = activeJob.id === 'THUNDER_SAGE';

  const [godhandRage, setGodhandRage] = useState<number>(0); // 0..100
  const [godhandAwakenTurns, setGodhandAwakenTurns] = useState<number>(0); // 5 turns +200% all stats
  const [ninjaActionsLeft, setNinjaActionsLeft] = useState<number>(isNinja ? 2 : 1);
  const [infusedSkill, setInfusedSkill] = useState<Skill | null>(null);
  const [isDragonTransformed, setIsDragonTransformed] = useState<boolean>(false);
  const [guardianDefStackPct, setGuardianDefStackPct] = useState<number>(0); // +50% per turn

  // Thunder Sage 4-spirit rotation
  const SPIRITS = [
    { key: 'HEAVEN', name: '天・光霊', desc: '毎T HP10%&MP15回復', color: 'text-amber-200 border-amber-400/60 bg-amber-950/60' },
    { key: 'EARTH', name: '地・岩霊', desc: 'DEF+40%&被ダメ軽減', color: 'text-emerald-200 border-emerald-400/60 bg-emerald-950/60' },
    { key: 'THUNDER', name: '雷・迅霊', desc: '雷追撃&麻痺判定', color: 'text-yellow-200 border-yellow-400/60 bg-yellow-950/60' },
    { key: 'WIND', name: '鳴・風霊', desc: 'ATK+35%&連撃強化', color: 'text-cyan-200 border-cyan-400/60 bg-cyan-950/60' },
  ] as const;
  const activeSpirit = isThunderSage ? SPIRITS[(turn - 1) % 4] : null;

  // Stat multipliers from job mechanics
  const jobAllStatMult =
    (isGodhand && godhandAwakenTurns > 0 ? 3.0 : 1.0) *
    (isDragonJob && isDragonTransformed ? 3.5 : 1.0);
  const highPriestAuraMult = isHighPriest ? 1.5 : 1.0; // Battle-start ATK & DEF +50% until battle ends
  const spiritAtkMult = activeSpirit?.key === 'WIND' ? 1.35 : 1.0;
  const spiritDefMult = activeSpirit?.key === 'EARTH' ? 1.4 : 1.0;
  const guardianDefMult = isGuardian ? 1 + guardianDefStackPct / 100 : 1.0;

  const totalHunterAtk = Math.floor(eff.atk * jobAllStatMult * highPriestAuraMult * spiritAtkMult);
  const totalHunterDef = Math.floor(eff.def * jobAllStatMult * highPriestAuraMult * guardianDefMult * spiritDefMult);
  const totalHunterSpd = Math.floor(eff.spd * jobAllStatMult);

  useEffect(() => {
    if (isHighPriest) {
      addLog('【大神官・神聖加護】バトル開始！ 自分と味方オトモ全員のATK・DEFがバトル終了まで+50%上昇！');
    } else if (isNinja) {
      addLog('【ニンジャ・影分身】分身が展開された！ 毎ターン2回行動可能＆影縫いで毎ターン25%敵を行動不能！');
    } else if (isGuardian) {
      addLog('【守り人・不屈の聖壁】毎ターンDEFが+50%ずつ上昇していく！');
    } else if (isArchmage) {
      addLog('【大魔道士・魔導極限】すべてのスキルを他の職業の2.5倍の威力で発動できる！');
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const addLog = (msg: string) => {
    setBattleLogs(prev => [msg, ...prev.slice(0, 15)]);
  };

  // INF rank unique skill passive effect checks + Secret Aura slot (#25) + Accessory effects + Friend Assist (#38)
  const usk = hunter.equippedUniqueSkill;
  const acc = hunter.equippedAccessory;
  const accFx = acc?.effects;
  const unlockedAuras = getUnlockedAurasForHunter(hunter);
  const resolvedAuraId = hunter.activeAuraId && unlockedAuras.includes(hunter.activeAuraId as any)
    ? hunter.activeAuraId
    : hunter.hasDragonOniAura && hunter.dragonOniAuraEnabled !== false
    ? 'DRAGON_ONI'
    : null;
  const activeAura = getSecretAuraById(resolvedAuraId);
  const uskFx = usk?.specialEffect || (
    usk?.id?.startsWith('usk_201') ? 'REGEN_HP_15' :
    usk?.id?.startsWith('usk_202') ? 'STACK_ATK_15' :
    usk?.id?.startsWith('usk_203') ? 'STACK_DEF_15' :
    usk?.id?.startsWith('usk_204') ? 'INFLICT_POISON_ON_HIT' :
    usk?.id?.startsWith('usk_205') ? 'BOSS_DMG_100' :
    usk?.id?.startsWith('usk_206') ? 'STATUS_IMMUNE' :
    usk?.id?.startsWith('usk_207') ? 'GACHA_RATE_5X' :
    usk?.id?.startsWith('usk_208') ? 'CRIT_BOOST' :
    undefined
  );
  const hasAtkStack15 = uskFx === 'STACK_ATK_15' || Boolean(activeAura?.atkStackPct);
  const hasDefStack15 = uskFx === 'STACK_DEF_15' || Boolean(activeAura?.defStackPct);
  const hasStatusImmune = uskFx === 'STATUS_IMMUNE' || Boolean(accFx?.statusImmune);
  const infStackTurns = Math.max(0, turn - 1);
  const friendBoostMult = hunter.rentedFriendName ? 1.08 : 1.0;
  const totalHunterAtkWithInf = Math.floor(
    (hasAtkStack15
      ? totalHunterAtk * (1 + ((activeAura?.atkStackPct || 15) / 100) * infStackTurns)
      : totalHunterAtk) *
      friendBoostMult *
      (hasSushiSword && sushiAtkBonusPct > 0 ? 1 + sushiAtkBonusPct / 100 : 1)
  );
  const totalHunterDefWithInf = hasDefStack15
    ? Math.floor(totalHunterDef * (1 + ((activeAura?.defStackPct || 15) / 100) * infStackTurns))
    : totalHunterDef;
  const effectiveCritRate = hidden.critRate + (activeAura?.critBonus || 0);
  const effectiveCritDmgPct = dailyMutation?.id === 'CRIT_3X' ? Math.max(hidden.critDamage, 300) : hidden.critDamage;
  const effectiveDoubleAction = Math.min(
    95,
    (dailyMutation?.id === 'HYPER_SPEED' ? Math.min(85, hidden.doubleAction + 25) : hidden.doubleAction) +
      (hunterDoubleAtkBuff ? Math.round(hunterDoubleAtkBuff.pct * 100) : 0)
  );
  const isBossEnemy = Boolean(
    enemy.isMegaBoss ||
    enemy.id.startsWith('boss_') ||
    bossRushStage !== null ||
    hrExam !== null ||
    ['GOD', 'GOD+', 'EARTH', 'UNIVERSE', 'ULTIMATE', 'ETR', 'GXR', 'EX', 'INFINITY', 'INF+'].includes(enemy.rarity) ||
    enemy.title.includes('ボス') ||
    enemy.title.includes('古龍') ||
    enemy.title.includes('覇竜') ||
    (dungeonFloor !== null && dungeonFloor % 10 === 0)
  );

  // Helper to inflict a status condition (POISON applied twice escalates to TOXIC / 猛毒!)
  const applyEnemyStatus = (statusType: ReturnType<typeof applyStatusCondition>['type']) => {
    setEnemy(prev => {
      const escalated: ReturnType<typeof applyStatusCondition>['type'] =
        statusType === 'POISON' && (prev.status?.type === 'POISON' || prev.status?.type === 'TOXIC')
          ? 'TOXIC'
          : statusType;
      const newStatus = applyStatusCondition(escalated);
      const meta = STATUS_META_MAP[escalated];
      if (escalated === 'TOXIC' && statusType === 'POISON') {
        addLog(`【猛毒化】${prev.name} は毒を重ねがけされ【${meta.name}】状態に悪化した！ (${meta.description})`);
        pushEnemyPopup('猛毒化！', 'text-fuchsia-300', '毒×2');
      } else {
        addLog(`【状態異常付与】${prev.name} は【${meta.name}】状態になった！ (${meta.description})`);
      }
      return { ...prev, status: newStatus };
    });
  };

  const isOmegaChronicleBoss =
    enemy.id.includes('omega_chronicle') || enemy.name.includes('オメガクロニクル');
  const activeHunterStatuses: ActiveStatus[] =
    hunterStatuses.length > 0 ? hunterStatuses : hunterStatus ? [hunterStatus] : [];
  const hasHunterStatus = (t: ActiveStatus['type']) => activeHunterStatuses.some(s => s.type === t);

  const applyHunterStatus = (statusType: ReturnType<typeof applyStatusCondition>['type']) => {
    if (hasInfPlusGear && turn <= 10) {
      addLog(`【INF+加護】相手の異常状態付与を無効化した！（残り${11 - turn}ターン）`);
      pushHunterPopup('異常無効', 'text-cyan-200', `INF+加護 残${11 - turn}T`);
      return;
    }
    if (hasStatusImmune) {
      const source = accFx?.statusImmune ? `アクセサリー「${acc?.name}」` : `固有スキル「${usk?.name}」`;
      addLog(`【異常状態無効】${source}が状態異常を防いだ！`);
      return;
    }
    const escalated: ReturnType<typeof applyStatusCondition>['type'] =
      statusType === 'POISON' && (hasHunterStatus('POISON') || hasHunterStatus('TOXIC'))
        ? 'TOXIC'
        : statusType;
    const newStatus = applyStatusCondition(escalated);
    setHunterStatus(newStatus);
    setHunterStatuses([newStatus]);
    onUpdateHunter({ status: newStatus });
    const meta = STATUS_META_MAP[escalated];
    if (escalated === 'TOXIC' && statusType === 'POISON') {
      pushHunterPopup('猛毒化！', 'text-fuchsia-300', '毒×2');
      addLog(`【猛毒化】${hunter.name} は毒を2回受けて【${meta.name}】状態になってしまった！ (${meta.description})`);
    } else {
      addLog(`【状態異常被弾】${hunter.name} は【${meta.name}】状態になってしまった！ (${meta.description})`);
    }
  };

  // Omega Chronicle inflicts EVERY debuff simultaneously in a single attack!
  const applyAllDebuffsToHunter = () => {
    if (hasInfPlusGear && turn <= 10) {
      addLog(`【INF+加護】終焉覇竜の全デバフ付与を無効化した！（残り${11 - turn}ターン）`);
      pushHunterPopup('全デバフ無効', 'text-cyan-200', `INF+加護 残${11 - turn}T`);
      return;
    }
    if (hasStatusImmune) {
      const source = accFx?.statusImmune ? `アクセサリー「${acc?.name}」` : `固有スキル「${usk?.name}」`;
      addLog(`【異常状態無効】${source}が終焉覇竜の全デバフを無効化した！`);
      return;
    }
    const allTypes: Array<ActiveStatus['type']> = ['POISON', 'PARALYSIS', 'BURN', 'TOXIC', 'CONFUSION'];
    const allStatuses = allTypes.map(t => applyStatusCondition(t));
    setHunterStatuses(allStatuses);
    setHunterStatus(allStatuses[0]);
    setHunterAtkDebuff({ pct: 0.4, turns: 3 });
    setHunterDefDebuff({ pct: 0.4, turns: 3 });
    setHunterSkillSealTurns(2);
    onUpdateHunter({ status: allStatuses[0], activeStatuses: allStatuses });
    pushHunterPopup('全デバフ！', 'text-fuchsia-300', '終焉の呪縛');
    addLog(`【終焉覇竜・全デバフ同時付与】${hunter.name} は「毒・麻痺・やけど・猛毒・混乱・ATK-40%・DEF-40%・スキル封印」すべてを受けた！`);
  };

  // Sync live World Boss HP when fighting in Raid Mode
  useEffect(() => {
    if (!isRaidMode || typeof raidBossLiveHp !== 'number') return;
    setEnemy(prev => (prev.hp === raidBossLiveHp ? prev : { ...prev, hp: Math.max(0, raidBossLiveHp) }));
    if (raidBossLiveHp <= 0 && !victoryTriggeredRef.current && battlePhase === 'FIGHTING') {
      handleVictoryTrigger();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isRaidMode, raidBossLiveHp]);

  const reportRaidHit = (damage: number, actionLabel: string) => {
    if (!isRaidMode || !onRaidDamageDealt || damage <= 0) return;
    onRaidDamageDealt(Math.floor(damage), actionLabel);
  };

  // Victory triggering helper with AUTOMATIC carving (3 carves merged cleanly)
  const handleVictoryTrigger = () => {
    if (victoryTriggeredRef.current) return;
    victoryTriggeredRef.current = true;
    sound.playFanfare();
    if (isRaidMode) {
      addLog(`ワールドレイドボス「${enemy.name}」の討伐が達成されました！`);
      setBattlePhase('CARVING');
      setIsProcessing(false);
      return;
    }
    addLog(`討伐完了！ ${enemy.name} を倒した！`);

    // Roll every entry in carveRewards independently with significantly boosted drop rates
    // (Previously a break-on-first-match bug meant only dropTable[0] ever dropped!)
    const dropTable = enemy.carveRewards || [];
    const autoItems: Array<{ name: string; count: number }> = [];
    for (const reward of dropTable) {
      const baseChance = reward.chance > 1 ? reward.chance / 100 : reward.chance;
      const boostedChance = Math.min(1, Math.max(baseChance * 1.45, baseChance + 0.25));
      if (Math.random() <= boostedChance) {
        const qty = Math.max(1, Number(reward.count) || 1);
        autoItems.push({ name: reward.name, count: qty });
      }
    }
    // Guarantee at least 2 distinct materials (including at least 1 non-food material if present)
    const nonFoodDrops = dropTable.filter(r => !isFoodIngredientName(r.name));
    if (nonFoodDrops.length > 0 && !autoItems.some(a => !isFoodIngredientName(a.name))) {
      const guaranteed = nonFoodDrops[Math.floor(Math.random() * nonFoodDrops.length)];
      autoItems.push({ name: guaranteed.name, count: Math.max(1, Number(guaranteed.count) || 1) });
    }
    if (autoItems.length < 2 && dropTable.length > 0) {
      const extra = dropTable[Math.floor(Math.random() * dropTable.length)];
      autoItems.push({ name: extra.name, count: Math.max(1, Number(extra.count) || 1) });
    }
    // Bonus guaranteed food ingredient drop from monster food table (meat/veg/fruit/sweet/seafood)
    const foodDrops = dropTable.filter(r => isFoodIngredientName(r.name));
    if (foodDrops.length > 0 && !autoItems.some(a => isFoodIngredientName(a.name))) {
      const pickedFood = foodDrops[Math.floor(Math.random() * foodDrops.length)];
      autoItems.push({ name: pickedFood.name, count: 1 });
    }
    if (foodDrops.length > 1 && Math.random() < 0.7) {
      const pickedFood2 = foodDrops[Math.floor(Math.random() * foodDrops.length)];
      autoItems.push({ name: pickedFood2.name, count: 1 });
    }

    setCarvedLoot(prev => {
      const merged = new Map<string, number>();
      [...prev, ...autoItems].forEach(it => {
        merged.set(it.name, (merged.get(it.name) || 0) + it.count);
      });
      return Array.from(merged.entries()).map(([name, count]) => ({ name, count }));
    });
    addLog(`自動剥ぎ取り完了！ ${autoItems.map(a => a.name).join('、')} を入手！`);

    // Roll Monster Heart drop (stronger monsters drop stronger hearts!)
    const heartBaseChance = isBossEnemy ? 0.6 : 0.3;
    const heartChance = Math.min(0.95, heartBaseChance + Math.max(0, (hidden.dropLuck - 100) / 500));
    let newHeart: MonsterHeart | null = null;
    if (Math.random() < heartChance) {
      newHeart = createMonsterHeartFromMonster(enemy);
      setDroppedHeart(newHeart);
      addLog(`【心の結晶ドロップ！】${enemy.name} の心を入手した！（${formatMonsterHeartBonuses(newHeart)}）`);
    }

    // Calculate EXP reward
    const expGain = getMonsterExpReward(enemy.rarity, enemy.level);
    setEarnedExp(expGain);

    const { updatedHunter, levelUpResult } = processHunterExpGain(hunter, expGain);
    if (levelUpResult) {
      setLevelUpData(levelUpResult);
      addLog(`レベルアップ！ Lv.${levelUpResult.newLevel} に到達！ 基礎ステータスが上昇！`);
    } else {
      addLog(`経験値 +${expGain} EXP 獲得！ (あと ${hunter.maxExp - (hunter.exp + expGain)} EXP でレベルアップ)`);
    }

    onUpdateHunter({
      ...updatedHunter,
      ...(newHeart ? { ownedMonsterHearts: [...(hunter.ownedMonsterHearts || []), newHeart] } : {}),
    });
    setBattlePhase('CARVING');
    setIsProcessing(false);
  };

  // Attack execution by Hunter
  const executeAttack = (isSkill = false, skillPower = 0, skillElement: ElementType = 'NONE', skillName = '', skill?: Skill) => {
    if (isProcessing || battlePhase !== 'FIGHTING') return;
    setIsProcessing(true);

    // Check Paralysis for Hunter
    if (activeHunterStatuses.some(s => checkParalysisImmobilized(s))) {
      addLog(`【麻痺発動】${hunter.name} は体が痺れて動けない！ ターンをスキップ！`);
      executeTurnEnd(enemy.hp, enemy.parts || []);
      return;
    }

    // Check Confusion for Hunter (50% self attack)
    if (activeHunterStatuses.some(s => checkConfusionSelfAttack(s))) {
      const selfDmg = Math.max(1, Math.floor(totalHunterAtk * 0.4));
      const newHp = Math.max(0, hunter.hp - selfDmg);
      onUpdateHunter({ hp: newHp });
      sound.playSlash(false);
      pushHunterPopup(`-${selfDmg.toLocaleString()}`, 'text-purple-300', '混乱自傷');
      setLastHunterDmg({ amount: selfDmg, label: '混乱自傷' });
      addLog(`【混乱自傷】${hunter.name} は混乱して自分を攻撃してしまった！ ${selfDmg} のダメージ！`);
      if (newHp <= 0) {
        addLog(`力尽きてしまった……キャンプに戻ります。`);
        setBattlePhase('GAMEOVER');
        setIsProcessing(false);
        return;
      }
      executeTurnEnd(enemy.hp, enemy.parts || []);
      return;
    }

    const isCrit = Math.random() * 100 < effectiveCritRate;
    sound.playSlash(isCrit);

    const effectiveSkill = isSkill ? skill : (isSpellblade && infusedSkill ? infusedSkill : undefined);
    const effectiveSkillPower = isSkill ? skillPower : (isSpellblade && infusedSkill ? infusedSkill.power : 0);
    const effectiveElement = isSkill ? skillElement : (isSpellblade && infusedSkill ? infusedSkill.element : (hunter.equippedWeapon?.element || 'NONE'));
    const effectiveSkillName = isSkill ? skillName : (isSpellblade && infusedSkill ? `魔剣・${infusedSkill.name}` : '');
    const archmageMult = isArchmage && isSkill ? 2.5 : 1.0;

    const spellBoost = isSkill ? (hidden.spellPower / 100) * archmageMult : (isSpellblade && infusedSkill ? hidden.spellPower / 100 : 1.0);
    const effAtkNow = hunterAtkDebuff
      ? Math.max(1, Math.floor(totalHunterAtkWithInf * (1 - hunterAtkDebuff.pct)))
      : totalHunterAtkWithInf;
    let baseDmg = isSkill && isArchmage
      ? Math.floor((effAtkNow + effectiveSkillPower * (hidden.spellPower / 100)) * 2.5)
      : effAtkNow + (effectiveSkillPower > 0 ? Math.floor(effectiveSkillPower * spellBoost) : 0);
    if (isCrit) baseDmg = Math.floor(baseDmg * (effectiveCritDmgPct / 100));
    // Status-inflicting debuff skills bypass target DEF (防御貫通)
    const isStatusDebuffPierce = Boolean(effectiveSkill && (effectiveSkill.inflictsStatus || effectiveSkill.type === 'STATUS'));
    // Enemy DEF mitigation (GREAT_BURN 大やけど halves enemy DEF by 50%!)
    const rawEnemyDef = Math.max(enemy.def, Math.round(enemy.level * 1.6));
    const effectiveEnemyDef = enemy.status?.type === 'GREAT_BURN' ? Math.floor(rawEnemyDef * 0.5) : rawEnemyDef;
    const enemyDefMitigationPct = Math.min(60, Math.floor((effectiveEnemyDef / (effectiveEnemyDef + 950)) * 60));
    let totalDmg = isStatusDebuffPierce
      ? Math.max(1, Math.floor(baseDmg))
      : Math.max(1, Math.floor((baseDmg - effectiveEnemyDef * 0.72) * (1 - enemyDefMitigationPct / 100)));
    // #1 Elemental Weakness Chain
    const attackElement = effectiveElement;
    const hitWeakness = isElementWeakness(attackElement, enemy.element);
    let nextChain = weakChain;
    if (hitWeakness) {
      nextChain = weakChain + 1;
      setWeakChain(nextChain);
      const chainMult = getChainMultiplier(nextChain);
      totalDmg = Math.floor(totalDmg * 1.25 * chainMult);
    } else if (attackElement !== 'NONE' && weakChain > 0 && !isZeroDamageSkillCheck(skill)) {
      setWeakChain(0);
      nextChain = 0;
    }
    if (uskFx === 'BOSS_DMG_100' && isBossEnemy) {
      totalDmg = Math.floor(totalDmg * 2);
    }
    if (activeAura?.bossDmgBonusPct && isBossEnemy) {
      totalDmg = Math.floor(totalDmg * (1 + activeAura.bossDmgBonusPct / 100));
    }
    if (accFx?.bossDmgPct && isBossEnemy) {
      totalDmg = Math.floor(totalDmg * (1 + accFx.bossDmgPct / 100));
    }
    if (eff.jewelTotals?.bossDmgPct && isBossEnemy) {
      totalDmg = Math.floor(totalDmg * (1 + eff.jewelTotals.bossDmgPct / 100));
    }
    // #38 Friend Rental Assist Strike (every odd turn)
    let friendAssistDmg = 0;
    if (hunter.rentedFriendName && turn % 2 === 1) {
      friendAssistDmg = Math.max(25, Math.floor((hunter.rentedFriendPower || totalHunterAtk) * 0.18));
      totalDmg += friendAssistDmg;
    }

    // Double action check (ニンジャ/魔人/大魔道士 etc.)
    const isDoubleAction = Math.random() * 100 < effectiveDoubleAction;
    if (isDoubleAction) {
      totalDmg = Math.floor(totalDmg * 1.7);
    }
    // Self ATK x2 buff & INF+ Turn-1 ATK x2 passive
    if (hunterAtkBuff && hunterAtkBuff.mult > 1) {
      totalDmg = Math.floor(totalDmg * hunterAtkBuff.mult);
    }
    const isInfPlusFirstTurn = hasInfPlusGear && turn === 1;
    if (isInfPlusFirstTurn) {
      totalDmg = Math.floor(totalDmg * 2);
      addLog('【INF+初撃覚醒】最初のターン効果でATKが2倍になった！');
    }
    function isZeroDamageSkillCheck(s?: Skill): boolean {
      return Boolean(s && s.power <= 0 && (s.debuffAtkPct || s.sealEnemySkills || s.buffAtkMult || s.buffEvasionPct || s.buffDoubleActionPct));
    }

    // Status burn reduces damage by half!
    if (hasHunterStatus('BURN')) {
      totalDmg = Math.max(1, Math.floor(totalDmg * 0.5));
    }

    // Check if skill is pure buff/debuff/seal without damage
    const isZeroDamageSupport = isSkill && skill && skill.power <= 0 && (
      skill.debuffAtkPct || skill.sealEnemySkills || skill.buffAtkMult || skill.buffEvasionPct || skill.buffDoubleActionPct
    );

    // Apply effects from active skill OR Spellblade infused weapon skill!
    const effectSkill = effectiveSkill;
    if (effectSkill && effectSkill.buffAtkMult && effectSkill.buffAtkMult > 1) {
      const turns = effectSkill.buffAtkTurns ?? 3;
      setHunterAtkBuff({ mult: effectSkill.buffAtkMult, turns });
      pushHunterPopup(`ATK ×${effectSkill.buffAtkMult}`, 'text-amber-300', `${turns}ターン`);
      addLog(`【攻撃力強化】${hunter.name} の攻撃力が ${turns}ターンの間 ${effectSkill.buffAtkMult}倍 になった！`);
    }
    if (effectSkill && effectSkill.buffEvasionPct && effectSkill.buffEvasionPct > 0) {
      const turns = effectSkill.buffEvasionTurns ?? 3;
      setHunterEvasionBuff({ pct: effectSkill.buffEvasionPct, turns });
      pushHunterPopup(`回避+${Math.round(effectSkill.buffEvasionPct * 100)}%`, 'text-sky-300', `${turns}ターン`);
      addLog(`【回避率上昇】${hunter.name} の回避率が ${turns}ターンの間 +${Math.round(effectSkill.buffEvasionPct * 100)}% 上昇した！`);
    }
    if (effectSkill && effectSkill.buffDoubleActionPct && effectSkill.buffDoubleActionPct > 0) {
      const turns = effectSkill.buffDoubleActionTurns ?? 3;
      setHunterDoubleAtkBuff({ pct: effectSkill.buffDoubleActionPct, turns });
      pushHunterPopup(`2回攻撃+${Math.round(effectSkill.buffDoubleActionPct * 100)}%`, 'text-violet-300', `${turns}ターン`);
      addLog(`【連撃率上昇】${hunter.name} の2回攻撃発生確率が ${turns}ターンの間 +${Math.round(effectSkill.buffDoubleActionPct * 100)}% 上昇した！`);
    }
    if (effectSkill && effectSkill.debuffAtkPct) {
      const pct = effectSkill.debuffAtkPct;
      const turns = effectSkill.debuffTurns ?? 3;
      setEnemyAtkDebuff({ pct, turns });
      pushEnemyPopup(`ATK -${Math.round(pct * 100)}%`, 'text-cyan-300', `${turns}ターン`);
      addLog(`【攻撃力低下】${enemy.name} の攻撃力が ${turns}ターンの間 ${Math.round(pct * 100)}% 低下した！`);
    }
    if (effectSkill && effectSkill.sealEnemySkills) {
      const turns = effectSkill.sealTurns ?? 3;
      setEnemySkillSealTurns(turns);
      pushEnemyPopup('スキル封印！', 'text-indigo-200', `${turns}ターン`);
      addLog(`【スキル封印】${enemy.name} の技・呪文を ${turns}ターンの間 封印した！`);
    }
    if (effectSkill && effectSkill.inflictsStatus) {
      const chance = Math.min(1, (effectSkill.statusChance ?? 0.65) + hidden.statusInflict / 200);
      if (Math.random() <= chance) {
        applyEnemyStatus(effectSkill.inflictsStatus);
      }
    }
    // INF unique skill or Weapon-only INF+ poison jewel: poison enemy whenever dealing damage
    if (!isZeroDamageSupport && totalDmg > 0 && (uskFx === 'INFLICT_POISON_ON_HIT' || eff.jewelTotals?.poisonOnHit)) {
      if (eff.jewelTotals?.poisonOnHit) {
        addLog('【毒撃の宝珠 INF+】攻撃ヒットにより敵に毒を付与！');
      }
      applyEnemyStatus('POISON');
    }

    if (isZeroDamageSupport) {
      sound.playMagic('thunder');
      executeTurnEnd(enemy.hp, enemy.parts || []);
      return;
    }

    // Enemy evasion buff check
    if (enemyEvasionBuff && Math.random() < enemyEvasionBuff.pct) {
      sound.playClick();
      pushEnemyPopup('回避！', 'text-sky-300', `MISS (${Math.round(enemyEvasionBuff.pct * 100)}%)`);
      addLog(`【敵回避】${enemy.name} は俊敏に身をかわし、攻撃を回避した！`);
      executeTurnEnd(enemy.hp, enemy.parts || []);
      return;
    }

    // Part breaking
    let updatedParts = enemy.parts ? [...enemy.parts] : [];
    let partBreakMsg = '';
    if (selectedPartId && updatedParts.length > 0) {
      updatedParts = updatedParts.map(part => {
        if (part.id === selectedPartId && !part.broken) {
          const newPartHp = Math.max(0, part.hp - totalDmg);
          if (newPartHp === 0 && !part.broken) {
            sound.playPartBreak();
            partBreakMsg = `【部位破壊達成！】${enemy.name} の「${part.name}」を破壊！ 素材「${part.dropReward.name}」入手！`;
            setCarvedLoot(prev => [...prev, part.dropReward]);
            return { ...part, hp: 0, broken: true };
          }
          return { ...part, hp: newPartHp };
        }
        return part;
      });
    }

    const newEnemyHp = Math.max(0, enemy.hp - totalDmg);
    setEnemy(prev => ({ ...prev, hp: newEnemyHp, parts: updatedParts }));
    reportRaidHit(totalDmg, isSkill ? skillName : '通常攻撃');

    pushEnemyPopup(
      `-${totalDmg.toLocaleString()}`,
      isCrit ? 'text-amber-300' : isStatusDebuffPierce ? 'text-fuchsia-300' : 'text-white',
      isStatusDebuffPierce ? '防御貫通' : isCrit ? '会心！' : isDoubleAction ? '2回行動' : isSkill ? skillName : undefined,
      isCrit
    );
    setLastEnemyDmg({
      amount: totalDmg,
      isCrit,
      label: isStatusDebuffPierce ? `${skillName} (防御貫通)` : isCrit ? '会心の一撃' : isSkill ? skillName : '通常攻撃',
    });

    const atkLabel = isSkill
      ? `【${skillName}${isArchmage ? ' ×2.5' : ''}】`
      : effectiveSkillName
      ? `【${effectiveSkillName}】${hunter.name} の攻撃！`
      : `${hunter.name} の攻撃！`;
    const chainNote = hitWeakness ? ` 弱点チェイン×${nextChain}(${getChainMultiplier(nextChain).toFixed(2)}倍)！` : '';
    const assistNote = friendAssistDmg > 0 && hunter.rentedFriendName ? ` 助っ人${hunter.rentedFriendName}が+${friendAssistDmg}追撃！` : '';
    let lifestealNote = '';
    if (totalDmg > 0 && (eff.jewelTotals?.lifestealPct || 0) > 0 && hunter.hp < eff.maxHp) {
      const healAmt = Math.max(1, Math.floor((totalDmg * eff.jewelTotals.lifestealPct) / 100));
      const nextHp = Math.min(eff.maxHp, hunter.hp + healAmt);
      if (nextHp > hunter.hp) {
        onUpdateHunter({ hp: nextHp });
        pushHunterPopup(`+${nextHp - hunter.hp}`, 'text-emerald-300', '吸血珠');
        lifestealNote = ` 吸血+${nextHp - hunter.hp}HP`;
      }
    }
    addLog(`${atkLabel}${isCrit ? ' 会心の一撃！' : ''}${isDoubleAction ? ' 2回行動連撃！' : ''}${hunterStatus?.type === 'BURN' ? ' (やけどで威力半減)' : ''}${chainNote}${assistNote}${lifestealNote} ${enemy.name} に ${totalDmg} のダメージ！`);
    if (partBreakMsg) addLog(partBreakMsg);

    if (newEnemyHp <= 0) {
      handleVictoryTrigger();
      return;
    }

    // Ninja Shadow Clone: guaranteed 2 actions every turn!
    if (isNinja && ninjaActionsLeft > 1) {
      setNinjaActionsLeft(prev => prev - 1);
      pushHunterPopup('分身追撃！', 'text-cyan-200', 'あと1回行動可能');
      addLog('【ニンジャ・影分身】分身の力で続けて2回目の行動ができる！');
      setIsProcessing(false);
      return;
    }

    executeTurnEnd(newEnemyHp, updatedParts);
  };

  // Guard action
  const handleGuard = () => {
    if (isProcessing || battlePhase !== 'FIGHTING') return;
    setIsProcessing(true);
    setIsHunterGuarding(true);
    sound.playMagic('heal');
    addLog(`${hunter.name} は身構えてガードした！ 次のターンの被ダメージを半減する！`);
    executeTurnEnd(enemy.hp, enemy.parts || []);
  };

  const COOP_UNISON_MP_COST = 20;

  // Co-Op Unison Art (合体連携技 — MP消費発動)
  const handleCoOpUnison = (pet: Monster) => {
    if (isProcessing || battlePhase !== 'FIGHTING') return;
    if (hunter.mp < COOP_UNISON_MP_COST) {
      addLog(`MPが足りません！（合体技には MP ${COOP_UNISON_MP_COST} が必要）`);
      return;
    }
    setIsProcessing(true);
    sound.playSlash(true);
    sound.playMagic('thunder');

    const petAtk = pet.atk + (pet.equippedWeapon?.atk || 0);
    let unisonDmg = Math.floor((totalHunterAtk + petAtk) * 2.2);
    unisonDmg = applyStatusDamageModifier(unisonDmg, hunterStatus);

    const newEnemyHp = Math.max(0, enemy.hp - unisonDmg);
    setEnemy(prev => ({ ...prev, hp: newEnemyHp }));
    reportRaidHit(unisonDmg, `${pet.name}合体奥義`);
    onUpdateHunter({ mp: Math.max(0, hunter.mp - COOP_UNISON_MP_COST) });
    pushEnemyPopup(`-${unisonDmg.toLocaleString()}`, 'text-amber-300', '合体奥義！', true);
    setLastEnemyDmg({ amount: unisonDmg, isCrit: true, label: '合体奥義' });

    addLog(`【合体奥義発動！】${hunter.name} ＆ ${pet.name} の「絆の竜神連撃」（MP-${COOP_UNISON_MP_COST}）！ ${enemy.name} に ${unisonDmg} の超絶ダメージ！`);

    if (newEnemyHp <= 0) {
      handleVictoryTrigger();
      return;
    }

    executeTurnEnd(newEnemyHp, enemy.parts || []);
  };

  // Direct Companion Command execution (FIX: does NOT end the hunter's turn!)
  const executeCompanionSkill = (pet: Monster, skill: Skill) => {
    if (isProcessing || battlePhase !== 'FIGHTING') return;
    if (getCompanionLiveHp(pet) <= 0) {
      addLog(`オトモ「${pet.name}」は戦闘不能のため行動できません。`);
      return;
    }
    if (companionsActedThisTurn[pet.id]) {
      addLog(`オトモ「${pet.name}」はこのターン既に行動済みです。`);
      return;
    }
    setCompanionsActedThisTurn(prev => ({ ...prev, [pet.id]: true }));

    if (skill.type === 'HEAL') {
      const heal = Math.max(60, skill.power);
      onUpdateHunter({ hp: Math.min(hunter.maxHp, hunter.hp + heal) });
      sound.playMagic('heal');
      pushHunterPopup(`+${heal.toLocaleString()}`, 'text-emerald-300', skill.name);
      setLastHunterDmg({ amount: heal, isHeal: true, label: skill.name });
      addLog(`オトモ「${pet.name}」が【${skill.name}】を詠唱！ ハンターのHPが ${heal} 回復！（続けてあなたの行動を選べます）`);
      setActionMenu('MAIN');
      return;
    }

    // Companion debuff / seal effects
    if (skill.debuffAtkPct) {
      const turns = skill.debuffTurns ?? 3;
      setEnemyAtkDebuff({ pct: skill.debuffAtkPct, turns });
      pushEnemyPopup(`ATK -${Math.round(skill.debuffAtkPct * 100)}%`, 'text-cyan-300', `${turns}ターン`);
      addLog(`オトモ「${pet.name}」の【${skill.name}】！ ${enemy.name} の攻撃力が ${Math.round(skill.debuffAtkPct * 100)}% 低下！`);
    }
    if (skill.sealEnemySkills) {
      const turns = skill.sealTurns ?? 3;
      setEnemySkillSealTurns(turns);
      pushEnemyPopup('スキル封印！', 'text-indigo-200', `${turns}ターン`);
      addLog(`オトモ「${pet.name}」の【${skill.name}】！ ${enemy.name} のスキルを封印した！`);
    }

    // Status skill execution by companion
    if (skill.inflictsStatus) {
      sound.playMagic(skill.element === 'FIRE' ? 'fire' : skill.element === 'THUNDER' ? 'thunder' : 'heal');
      applyEnemyStatus(skill.inflictsStatus);
      const meta = STATUS_META_MAP[skill.inflictsStatus];
      addLog(`オトモ「${pet.name}」が【${skill.name}】を放ち、${enemy.name} を【${meta.name}】状態にした！（続けてあなたの行動を選べます）`);
      setActionMenu('MAIN');
      return;
    }

    // Attack skill
    const isCrit = Math.random() < 0.25;
    sound.playSlash(isCrit);
    sound.playMagic(skill.element === 'FIRE' ? 'fire' : skill.element === 'THUNDER' ? 'thunder' : 'heal');

    const petAtk = Math.floor((pet.atk + (pet.equippedWeapon?.atk || 0)) * highPriestAuraMult);
    let baseDmg = petAtk + Math.floor(skill.power * 1.1);
    if (isCrit) baseDmg = Math.floor(baseDmg * 1.5);
    const effEnemyDefNow = enemy.status?.type === 'GREAT_BURN' ? Math.floor(enemy.def * 0.5) : enemy.def;
    let totalDmg = Math.max(1, Math.floor(baseDmg - effEnemyDefNow * 0.55));

    // Part breaking
    let updatedParts = enemy.parts ? [...enemy.parts] : [];
    let partBreakMsg = '';
    if (selectedPartId && updatedParts.length > 0) {
      updatedParts = updatedParts.map(part => {
        if (part.id === selectedPartId && !part.broken) {
          const newPartHp = Math.max(0, part.hp - totalDmg);
          if (newPartHp === 0 && !part.broken) {
            sound.playPartBreak();
            partBreakMsg = `【部位破壊達成！】オトモ「${pet.name}」の一撃で「${part.name}」を破壊！ 素材「${part.dropReward.name}」入手！`;
            setCarvedLoot(prev => [...prev, part.dropReward]);
            return { ...part, hp: 0, broken: true };
          }
          return { ...part, hp: newPartHp };
        }
        return part;
      });
    }

    const newEnemyHp = Math.max(0, enemy.hp - totalDmg);
    setEnemy(prev => ({ ...prev, hp: newEnemyHp, parts: updatedParts }));
    reportRaidHit(totalDmg, `${pet.name}:${skill.name}`);
    pushEnemyPopup(`-${totalDmg.toLocaleString()}`, isCrit ? 'text-amber-300' : 'text-emerald-200', pet.name, isCrit);
    setLastEnemyDmg({ amount: totalDmg, isCrit, label: pet.name });

    addLog(`オトモ「${pet.name}」の【${skill.name}】！${isCrit ? ' 会心の一撃！' : ''} ${enemy.name} に ${totalDmg} の大ダメージ！（続けてあなたの行動を選べます）`);
    if (partBreakMsg) addLog(partBreakMsg);

    setActionMenu('MAIN');

    if (newEnemyHp <= 0) {
      handleVictoryTrigger();
    }
  };

  // Turn End: Status Ticks + Companion Monsters Co-Op Turn + Enemy Attack
  const executeTurnEnd = (currentEnemyHp: number, currentParts: MonsterPart[]) => {
    setTimeout(() => {
      let enemyHp = currentEnemyHp;

      // 1. Status tick damage on Enemy (Poison 1/8, Burn 1/12, Toxic 1/4)
      if (enemy.status) {
        const tickDmg = calculateStatusTickDamage(enemy.status, enemy.maxHp);
        if (tickDmg > 0) {
          enemyHp = Math.max(0, enemyHp - tickDmg);
          const meta = STATUS_META_MAP[enemy.status.type];
          reportRaidHit(tickDmg, `${meta.name}ダメージ`);
          pushEnemyPopup(`-${tickDmg.toLocaleString()}`, 'text-purple-300', `${meta.name}・貫通`);
          addLog(`${meta.icon}【${meta.name}ダメージ(防御貫通)】${enemy.name} は状態異常により ${tickDmg.toLocaleString()} のダメージを受けた！`);
        }

        // Confusion turn tick
        if (enemy.status.type === 'CONFUSION') {
          const updated = tickStatusTurn(enemy.status);
          if (!updated) {
            setEnemy(prev => ({ ...prev, status: null }));
            addLog(`${enemy.name} の混乱が解けた！`);
          } else {
            setEnemy(prev => ({ ...prev, status: updated }));
          }
        }
      }

      setEnemy(prev => ({ ...prev, hp: enemyHp }));

      if (enemyHp <= 0) {
        handleVictoryTrigger();
        return;
      }

      // 2. Stacked status tick damage on Hunter (Poison 1/8, Burn 1/12, Toxic 1/4)
      if (activeHunterStatuses.length > 0) {
        let totalTickDmg = 0;
        const tickNames: string[] = [];
        for (const st of activeHunterStatuses) {
          const td = calculateStatusTickDamage(st, hunter.maxHp);
          if (td > 0) {
            totalTickDmg += td;
            tickNames.push(STATUS_META_MAP[st.type].name);
          }
        }
        if (totalTickDmg > 0) {
          const nextHunterHp = Math.max(0, hunter.hp - totalTickDmg);
          onUpdateHunter({ hp: nextHunterHp });
          pushHunterPopup(`-${totalTickDmg.toLocaleString()}`, 'text-purple-300', `${tickNames.join('・')}・貫通`);
          setLastHunterDmg({ amount: totalTickDmg, label: `${tickNames.join('・')} (防御貫通)` });
          addLog(`【状態異常ダメージ(${tickNames.join('・')}・防御貫通)】${hunter.name} は合計 ${totalTickDmg.toLocaleString()} のダメージを受けた！`);

          if (nextHunterHp <= 0) {
            addLog(`状態異常のダメージにより力尽きてしまった……`);
            setBattlePhase('GAMEOVER');
            setIsProcessing(false);
            return;
          }
        }

        const nextList = activeHunterStatuses
          .map(st => (st.type === 'CONFUSION' ? tickStatusTurn(st) : st))
          .filter((st): st is ActiveStatus => st !== null);
        if (nextList.length !== activeHunterStatuses.length) {
          addLog(`${hunter.name} の混乱が解けた！`);
        }
        setHunterStatuses(nextList);
        setHunterStatus(nextList[0] || null);
        onUpdateHunter({ status: nextList[0] || null, activeStatuses: nextList });
      }

      // 3. Party monsters co-op autonomous actions (auto strongest skill or skip if already acted manually)
      partyMonsters.forEach(pet => {
        if (enemyHp <= 0) return;
        if (getCompanionLiveHp(pet) <= 0) return;
        if (companionsActedThisTurn[pet.id]) return;
        if (companionAutoMode === 'MANUAL') return; // Wait for manual command next turn

        const lowHp = hunter.hp < hunter.maxHp * 0.45;
        const healSkills = pet.skills.filter(s => s.type === 'HEAL').sort((a, b) => (b.power || 0) - (a.power || 0));
        const dmgSkills = pet.skills.filter(s => s.type !== 'HEAL').sort((a, b) => (b.power || 0) - (a.power || 0));

        if (lowHp && healSkills.length > 0) {
          const hs = healSkills[0];
          const heal = Math.max(60, hs.power);
          onUpdateHunter({ hp: Math.min(hunter.maxHp, hunter.hp + heal) });
          sound.playMagic('heal');
          pushHunterPopup(`+${heal}`, 'text-emerald-300', `${pet.name}:${hs.name}`);
          setLastHunterDmg({ amount: heal, isHeal: true, label: pet.name });
          addLog(`オトモ「${pet.name}」が自動判断で【${hs.name}】！ HPを ${heal} 回復！`);
        } else if (dmgSkills.length > 0) {
          const best = dmgSkills[0];
          const petAtk = Math.floor((pet.atk + (pet.equippedWeapon?.atk || 0)) * highPriestAuraMult);
          const effEnemyDefNow = enemy.status?.type === 'GREAT_BURN' ? Math.floor(enemy.def * 0.5) : enemy.def;
          const petDmg = Math.max(1, Math.floor((petAtk + best.power * 1.1) * (0.9 + Math.random() * 0.25) - effEnemyDefNow * 0.45));
          enemyHp = Math.max(0, enemyHp - petDmg);
          if (best.inflictsStatus) applyEnemyStatus(best.inflictsStatus);
          reportRaidHit(petDmg, `オトモ:${pet.name}:${best.name}`);
          sound.playSlash(false);
          pushEnemyPopup(`-${petDmg.toLocaleString()}`, 'text-emerald-200', `${pet.name}:${best.name}`);
          setLastEnemyDmg({ amount: petDmg, label: pet.name });
          addLog(`オトモ「${pet.name}」が最強技【${best.name}】を自動発動！ ${enemy.name} に ${petDmg} のダメージ！`);
        } else {
          const petAtk = Math.floor((pet.atk + (pet.equippedWeapon?.atk || 0)) * highPriestAuraMult);
          const petDmg = Math.max(1, Math.floor(petAtk * (0.8 + Math.random() * 0.4) - enemy.def * 0.45));
          enemyHp = Math.max(0, enemyHp - petDmg);
          reportRaidHit(petDmg, `オトモ:${pet.name}`);
          sound.playSlash(false);
          pushEnemyPopup(`-${petDmg.toLocaleString()}`, 'text-emerald-200', pet.name);
          setLastEnemyDmg({ amount: petDmg, label: pet.name });
          addLog(`オトモ「${pet.name}」の突撃！ ${enemy.name} に ${petDmg} のダメージ！`);
        }
      });

      // Thunder Sage Spirit auto effect: THUNDER lightning follow-up
      if (enemyHp > 0 && activeSpirit?.key === 'THUNDER') {
        const boltDmg = Math.max(20, Math.floor(totalHunterAtk * 0.55));
        enemyHp = Math.max(0, enemyHp - boltDmg);
        pushEnemyPopup(`-${boltDmg.toLocaleString()}`, 'text-yellow-300', '雷・迅霊追撃');
        addLog(`【雷・迅霊】天から雷が落ち ${enemy.name} に ${boltDmg} の追撃ダメージ！`);
        if (Math.random() < 0.3) applyEnemyStatus('PARALYSIS');
      }

      setEnemy(prev => ({ ...prev, hp: enemyHp }));

      if (enemyHp <= 0) {
        handleVictoryTrigger();
        return;
      }

      // 4. Enemy Turn
      setTimeout(() => {
        const finishTurnCommon = () => {
          setCompanionsActedThisTurn({});
          if (isNinja) setNinjaActionsLeft(2);
          if (isGuardian) {
            setGuardianDefStackPct(prev => prev + 50);
            addLog(`【守り人・不屈の聖壁】防御力がさらに+50%上昇！（累計 +${guardianDefStackPct + 50}%）`);
          }
          if (isGodhand && godhandAwakenTurns > 0) {
            setGodhandAwakenTurns(t => {
              const next = Math.max(0, t - 1);
              if (next === 0) addLog('【ゴッドハンド】怒り覚醒が終了した。');
              return next;
            });
          }
          if (isHighPriest && hunter.hp > 0) {
            const hpHeal = Math.max(1, Math.floor(hunter.maxHp * 0.15));
            onUpdateHunter({ hp: Math.min(hunter.maxHp, hunter.hp + hpHeal) });
            pushHunterPopup(`+${hpHeal.toLocaleString()}`, 'text-emerald-300', '大神官 15%回復');
            addLog(`【大神官・聖母の祈り】HPが15%（${hpHeal.toLocaleString()}）回復した！`);
          }
          if (activeSpirit?.key === 'HEAVEN' && hunter.hp > 0) {
            const hpH = Math.max(1, Math.floor(hunter.maxHp * 0.1));
            onUpdateHunter({
              hp: Math.min(hunter.maxHp, hunter.hp + hpH),
              mp: Math.min(hunter.maxMp, hunter.mp + 15),
            });
            pushHunterPopup(`+${hpH}`, 'text-amber-200', '天・光霊 +15MP');
            addLog(`【天・光霊】HPを ${hpH}、MPを 15 回復した！`);
          }
          setTurn(t => t + 1);
          setIsHunterGuarding(false);
          setIsProcessing(false);
        };

        if (isBlinded > 0) {
          addLog(`${enemy.name} は閃光で目が眩んで動けない！`);
          setIsBlinded(b => b - 1);
          finishTurnCommon();
          return;
        }

        // Ninja Shadow Bind passive: 25% chance every turn to immobilize enemy!
        if (isNinja && Math.random() < 0.25) {
          sound.playMagic('thunder');
          pushEnemyPopup('影縫い！', 'text-cyan-300', '行動不可');
          addLog(`【ニンジャ・影縫い】25%の確率発動！ ${enemy.name} の影を縫い止め、行動不能にした！`);
          finishTurnCommon();
          return;
        }

        // Check Enemy Paralysis (30% chance immobilized)
        if (checkParalysisImmobilized(enemy.status)) {
          addLog(`【麻痺発動】${enemy.name} は身体が痺れて動けない！ 攻撃をスキップした！`);
          finishTurnCommon();
          return;
        }

        // Check Enemy Confusion (50% chance self attack)
        if (checkConfusionSelfAttack(enemy.status)) {
          const selfDmg = Math.max(1, Math.floor(enemy.atk * 0.5));
          const nextEnemyHp = Math.max(0, enemy.hp - selfDmg);
          setEnemy(prev => ({ ...prev, hp: nextEnemyHp }));
          reportRaidHit(selfDmg, '混乱自傷');
          sound.playSlash(false);
          pushEnemyPopup(`-${selfDmg.toLocaleString()}`, 'text-purple-300', '混乱自傷');
          addLog(`【混乱発動】${enemy.name} は混乱して自分自身に攻撃した！ (${selfDmg} 自傷ダメージ)`);

          if (nextEnemyHp <= 0) {
            handleVictoryTrigger();
            return;
          }

          setTurn(t => t + 1);
          setIsHunterGuarding(false);
          setIsProcessing(false);
          return;
        }

        // Enemy Smart AI Turn
        const sealBlocked = enemySkillSealTurns > 0;
        const smartTierHigh = ['LR', 'SEC', 'GOD', 'GOD+', 'EARTH', 'UNIVERSE', 'ULTIMATE', 'ETR', 'GXR', 'EX', 'INFINITY', 'INF+'].includes(enemy.rarity);
        const tickEnemyBuffs = () => {
          if (enemyAtkDebuff) {
            if (enemyAtkDebuff.turns <= 1) {
              setEnemyAtkDebuff(null);
              addLog(`${enemy.name} の攻撃力低下が解除された。`);
            } else {
              setEnemyAtkDebuff({ pct: enemyAtkDebuff.pct, turns: enemyAtkDebuff.turns - 1 });
            }
          }
          if (enemyAtkBuff) {
            setEnemyAtkBuff(b => (b && b.turns > 1 ? { mult: b.mult, turns: b.turns - 1 } : null));
          }
          if (enemyEvasionBuff) {
            setEnemyEvasionBuff(b => (b && b.turns > 1 ? { pct: b.pct, turns: b.turns - 1 } : null));
          }
          if (enemyCureCooldown > 0) {
            setEnemyCureCooldown(c => Math.max(0, c - 1));
          }
          if (enemySkillSealTurns > 0) {
            if (enemySkillSealTurns <= 1) {
              setEnemySkillSealTurns(0);
              addLog(`${enemy.name} のスキル封印が解けた。`);
            } else {
              setEnemySkillSealTurns(s => s - 1);
            }
          }
          if (hunterAtkDebuff) {
            setHunterAtkDebuff(d => (d && d.turns > 1 ? { pct: d.pct, turns: d.turns - 1 } : null));
          }
          if (hunterDefDebuff) {
            setHunterDefDebuff(d => (d && d.turns > 1 ? { pct: d.pct, turns: d.turns - 1 } : null));
          }
          if (hunterAtkBuff) {
            setHunterAtkBuff(b => (b && b.turns > 1 ? { mult: b.mult, turns: b.turns - 1 } : null));
          }
          if (hunterEvasionBuff) {
            setHunterEvasionBuff(b => (b && b.turns > 1 ? { pct: b.pct, turns: b.turns - 1 } : null));
          }
          if (hunterDoubleAtkBuff) {
            setHunterDoubleAtkBuff(b => (b && b.turns > 1 ? { pct: b.pct, turns: b.turns - 1 } : null));
          }
          if (hunterSkillSealTurns > 0) {
            setHunterSkillSealTurns(s => Math.max(0, s - 1));
          }
        };

        // 1. Smart AI: Cure own status condition!
        if (!sealBlocked && enemy.status && enemyCureCooldown === 0) {
          const cureChance = smartTierHigh ? 0.58 : 0.38;
          if (Math.random() < cureChance) {
            const curedName = STATUS_META_MAP[enemy.status.type].name;
            sound.playMagic('heal');
            setEnemy(prev => ({ ...prev, status: null }));
            setEnemyCureCooldown(3);
            pushEnemyPopup('異常回復！', 'text-emerald-300', '浄化の魔光');
            addLog(`【敵呪文・浄化の魔光】${enemy.name} は【${curedName}】状態を回復した！`);
            tickEnemyBuffs();
            setTurn(t => t + 1);
            setIsHunterGuarding(false);
            setIsProcessing(false);
            return;
          }
        }

        // 2. Smart AI: Self ATK x2 Buff skill!
        if (!sealBlocked && !enemyAtkBuff && Math.random() < (smartTierHigh ? 0.2 : 0.12)) {
          sound.playMagic('thunder');
          setEnemyAtkBuff({ mult: 2, turns: 3 });
          pushEnemyPopup('ATK ×2！', 'text-amber-300', '覇気倍加');
          addLog(`【敵スキル・覇気倍加】${enemy.name} は闘気を解放し、3ターンの間ダメージが2倍になった！`);
          tickEnemyBuffs();
          setTurn(t => t + 1);
          setIsHunterGuarding(false);
          setIsProcessing(false);
          return;
        }

        // 3. Smart AI: Self Evasion UP Buff skill!
        if (!sealBlocked && !enemyEvasionBuff && Math.random() < (smartTierHigh ? 0.18 : 0.1)) {
          sound.playMagic('heal');
          setEnemyEvasionBuff({ pct: 0.35, turns: 3 });
          pushEnemyPopup('回避 +35%！', 'text-sky-300', '霧幻のヴェール');
          addLog(`【敵スキル・霧幻のヴェール】${enemy.name} の回避率が3ターンの間 +35% 上昇した！`);
          tickEnemyBuffs();
          setTurn(t => t + 1);
          setIsHunterGuarding(false);
          setIsProcessing(false);
          return;
        }

        // Enemy Attack or Enemy Spell / Status Skill (affected by ATK debuff, ATK x2 buff & skill seal!)
        const debuffedAtk = enemyAtkDebuff
          ? Math.max(1, Math.floor(enemy.atk * (1 - enemyAtkDebuff.pct)))
          : enemy.atk;
        const effectiveEnemyAtk = enemyAtkBuff ? Math.floor(debuffedAtk * enemyAtkBuff.mult) : debuffedAtk;
        const effHunterDef = hunterDefDebuff
          ? Math.max(0, Math.floor(totalHunterDefWithInf * (1 - hunterDefDebuff.pct)))
          : totalHunterDefWithInf;

        // Pre-decide offensive spell or status-inflicting debuff attack
        const statusSkill = enemy.skills.find(s => s.inflictsStatus);
        const attackSpell = enemy.skills.find(s => s.type === 'ATTACK' && s.power > 0);
        const willCastSpell = Boolean(!isOmegaChronicleBoss && !sealBlocked && Math.random() < (smartTierHigh ? 0.42 : 0.28));
        const willInflictStatus = Boolean(
          !isOmegaChronicleBoss && !willCastSpell && statusSkill && statusSkill.inflictsStatus && !sealBlocked && Math.random() < 0.3
        );
        const spellName = attackSpell?.name || (
          enemy.element === 'FIRE' ? 'ヘルフレイム' :
          enemy.element === 'ICE' ? 'ブリザードストーム' :
          enemy.element === 'THUNDER' ? 'サンダーボルト' :
          enemy.element === 'WATER' ? 'タイダルウェーブ' :
          enemy.element === 'DARK' ? 'ダークフレア' :
          enemy.element === 'HOLY' ? 'ホーリージャッジ' :
          enemy.element === 'DRAGON' ? 'ドラゴニックブレス' : 'フォースブラスト'
        );

        let rawEnemyDmg = willInflictStatus
          ? Math.max(1, Math.floor(effectiveEnemyAtk * 1.2))
          : willCastSpell
          ? Math.max(1, Math.floor(effectiveEnemyAtk * 1.55 - effHunterDef * 0.25))
          : Math.max(1, Math.floor(effectiveEnemyAtk * 1.2 - effHunterDef * 0.4));

        // Enemy status condition: Burn halves raw damage!
        rawEnemyDmg = applyStatusDamageModifier(rawEnemyDmg, enemy.status);

        // Hidden stat: Damage Cut mitigation (status-inflicting debuff attacks bypass DEF & damageCut)
        if (!willInflictStatus) {
          rawEnemyDmg = Math.max(1, Math.floor(rawEnemyDmg * (1 - hidden.damageCut / 100)));
        }

        // Hunter guarding reduces damage by half!
        if (isHunterGuarding) {
          rawEnemyDmg = Math.max(1, Math.floor(rawEnemyDmg * 0.5));
        }

        // Hidden stat + buff: Evasion check
        const effectiveEvasion = Math.min(90, hidden.evasion + (hunterEvasionBuff ? Math.round(hunterEvasionBuff.pct * 100) : 0));
        const evaded = !isHunterGuarding && Math.random() * 100 < effectiveEvasion;

        // Hidden stat: per-turn MP regen
        const nextMp = Math.min(hunter.maxMp, hunter.mp + hidden.mpRegen);
        const totalRegenPct = (uskFx === 'REGEN_HP_15' ? 15 : 0) + (activeAura?.regenHpPct || 0) + (accFx?.regenHpPct || 0);

        // Enemy can also target a living companion monster! (35% chance)
        const livingCompanions = partyMonsters.filter(p => getCompanionLiveHp(p) > 0);
        if (!isOmegaChronicleBoss && livingCompanions.length > 0 && Math.random() < 0.35) {
          const targetPet = livingCompanions[Math.floor(Math.random() * livingCompanions.length)];
          const petDef = Math.floor((targetPet.def + (targetPet.equippedArmor?.def || 0)) * highPriestAuraMult);
          const petDmgTaken = Math.max(1, Math.floor(applyStatusDamageModifier(effectiveEnemyAtk * 1.15 - petDef * 0.45, enemy.status)));
          const prevPetHp = getCompanionLiveHp(targetPet);
          const nextPetHp = Math.max(0, prevPetHp - petDmgTaken);
          setCompanionHpMap(prev => ({ ...prev, [targetPet.id]: nextPetHp }));
          sound.playSlash(false);
          pushHunterPopup(`-${petDmgTaken.toLocaleString()}`, 'text-orange-300', `被弾:${targetPet.name}`);
          addLog(
            `【オトモ被弾】${enemy.name} の攻撃がオトモ「${targetPet.name}」に命中！ ${petDmgTaken.toLocaleString()} ダメージ` +
            `${nextPetHp === 0 ? `（${targetPet.name} は戦闘不能になった！）` : `（残HP ${nextPetHp.toLocaleString()}）`}`
          );
          tickEnemyBuffs();
          setCompanionsActedThisTurn({});
          if (isNinja) setNinjaActionsLeft(2);
          if (isGuardian) setGuardianDefStackPct(prev => prev + 50);
          if (isGodhand && godhandAwakenTurns > 0) setGodhandAwakenTurns(t => Math.max(0, t - 1));
          if (isHighPriest && hunter.hp > 0) {
            const hpHeal = Math.max(1, Math.floor(hunter.maxHp * 0.15));
            onUpdateHunter({ hp: Math.min(hunter.maxHp, hunter.hp + hpHeal) });
            pushHunterPopup(`+${hpHeal.toLocaleString()}`, 'text-emerald-300', '大神官 15%回復');
            addLog(`【大神官・聖母の祈り】HPが15%（${hpHeal.toLocaleString()}）回復した！`);
          }
          setTurn(t => t + 1);
          setIsHunterGuarding(false);
          setIsProcessing(false);
          return;
        }

        if (evaded) {
          sound.playClick();
          pushHunterPopup('回避！', 'text-sky-300', 'MISS');
          addLog(`${enemy.name} の攻撃を華麗に回避した！（回避率 ${effectiveEvasion}%）`);
          onUpdateHunter({ mp: nextMp });
        } else {
          if (isOmegaChronicleBoss) {
            sound.playMagic('thunder');
            applyAllDebuffsToHunter();
            pushHunterPopup(`-${rawEnemyDmg.toLocaleString()}`, 'text-fuchsia-300', '全デバフ攻撃');
            addLog(`${enemy.name} の終焉の連撃！ ${hunter.name} は ${rawEnemyDmg.toLocaleString()} のダメージ＆全デバフを受けた！`);
          } else if (willCastSpell) {
            sound.playMagic('thunder');
            pushHunterPopup(
              `-${rawEnemyDmg.toLocaleString()}`,
              'text-violet-300',
              `呪文: ${spellName}`
            );
            addLog(
              `【敵呪文】${enemy.name} は「${spellName}」を唱えた！ ${hunter.name} は ${rawEnemyDmg.toLocaleString()} のダメージ！` +
              `${enemyAtkBuff ? ' (ダメージ2倍中！)' : ''}` +
              `${isHunterGuarding ? ' (ガードで半減！)' : ''}`
            );
          } else if (willInflictStatus && statusSkill && statusSkill.inflictsStatus) {
            sound.playMagic('fire');
            applyHunterStatus(statusSkill.inflictsStatus);
            pushHunterPopup(`-${rawEnemyDmg.toLocaleString()}`, 'text-fuchsia-300', `${STATUS_META_MAP[statusSkill.inflictsStatus].name}・貫通`);
            addLog(`${enemy.name} の異常付与攻撃（防御貫通）！ ${hunter.name} は ${rawEnemyDmg.toLocaleString()} ダメージ！`);
          } else {
            sound.playMagic('fire');
            if (sealBlocked && (statusSkill || attackSpell)) {
              addLog(`【スキル封印中】${enemy.name} の技・呪文は封じられている！`);
            }
            pushHunterPopup(
              `-${rawEnemyDmg.toLocaleString()}`,
              isHunterGuarding ? 'text-cyan-300' : 'text-rose-400',
              isHunterGuarding ? 'ガード' : enemyAtkBuff ? 'ATK×2' : enemyAtkDebuff ? '弱体中' : undefined
            );
            addLog(
              `${enemy.name} の猛攻！ ${hunter.name} は ${rawEnemyDmg} のダメージを受けた！` +
              `${isHunterGuarding ? ' (ガードで半減！)' : ''}` +
              `${enemyAtkBuff ? ' (ダメージ2倍中！)' : ''}` +
              `${enemyAtkDebuff ? ` (攻撃力-${Math.round(enemyAtkDebuff.pct * 100)}%中！)` : ''}` +
              `${enemy.status?.type === 'BURN' ? ' (やけどで威力半減中！)' : ''}`
            );
          }

          // Armor-only INF+ poison jewel: taking damage poisons the enemy!
          if (rawEnemyDmg > 0 && eff.jewelTotals?.poisonOnDamageTaken) {
            addLog(`【毒棘の宝珠 INF+】被弾反撃により ${enemy.name} に毒状態を付与した！`);
            applyEnemyStatus('POISON');
          }

          // God Hand Rage Gauge: every hit taken builds Rage; MAX triggers 5 turns +200% ALL stats!
          if (isGodhand && rawEnemyDmg > 0) {
            if (godhandAwakenTurns <= 0) {
              const nextRage = Math.min(100, godhandRage + 34);
              if (nextRage >= 100) {
                setGodhandRage(0);
                setGodhandAwakenTurns(5);
                sound.playFanfare();
                pushHunterPopup('怒り覚醒！', 'text-amber-300', '全ステ+200% 5T');
                addLog('【ゴッドハンド・怒り覚醒】怒りゲージがMAX！ 5ターンの間、全ステータスが+200%（3倍）上昇した！');
              } else {
                setGodhandRage(nextRage);
                addLog(`【ゴッドハンド】被弾で怒りゲージ蓄積！（${nextRage}% / 100%）`);
              }
            }
          }

          if (hasSushiSword && rawEnemyDmg > 0) {
            const nextHits = sushiHitCount + 1;
            const stepPct = nextHits * 5;
            const nextTotalPct = sushiAtkBonusPct + stepPct;
            setSushiHitCount(nextHits);
            setSushiAtkBonusPct(nextTotalPct);
            addLog(`【寿司ソード覚醒】被弾${nextHits}回目！ ATKが +${stepPct}% 上昇（累計 +${nextTotalPct}%）！`);
            pushHunterPopup(`ATK +${stepPct}%`, 'text-rose-200', `寿司覚醒 累計+${nextTotalPct}%`);
          }

          setLastHunterDmg({
            amount: rawEnemyDmg,
            label: isHunterGuarding ? 'ガード軽減' : willCastSpell ? `呪文:${spellName}` : willInflictStatus ? `${enemy.name} (防御貫通)` : enemy.name,
          });
          const newHunterHp = Math.max(0, hunter.hp - rawEnemyDmg);
          const effectiveRegenPct = totalRegenPct + (isHighPriest ? 15 : 0);
          if (newHunterHp > 0 && effectiveRegenPct > 0) {
            const regenAmt = Math.max(1, Math.floor(hunter.maxHp * (effectiveRegenPct / 100)));
            const healedHp = Math.min(hunter.maxHp, newHunterHp + regenAmt);
            pushHunterPopup(`+${regenAmt.toLocaleString()}`, 'text-emerald-300', `再生+${effectiveRegenPct}%`);
            addLog(`【自動再生】毎ターン終了効果でHPが ${regenAmt.toLocaleString()} (${effectiveRegenPct}%) 回復した！`);
            onUpdateHunter({ hp: healedHp, mp: nextMp });
          } else {
            onUpdateHunter({ hp: newHunterHp, mp: nextMp });
          }

          if (newHunterHp <= 0) {
            addLog(`力尽きてしまった……キャンプに戻ります。`);
            setBattlePhase('GAMEOVER');
          }
        }
        if (evaded && (totalRegenPct > 0 || isHighPriest) && hunter.hp < hunter.maxHp) {
          const pct = totalRegenPct + (isHighPriest ? 15 : 0);
          const regenAmt = Math.max(1, Math.floor(hunter.maxHp * (pct / 100)));
          pushHunterPopup(`+${regenAmt.toLocaleString()}`, 'text-emerald-300', `再生+${pct}%`);
          addLog(`【自動再生】毎ターン終了効果でHPが ${regenAmt.toLocaleString()} (${pct}%) 回復した！`);
          onUpdateHunter({ hp: Math.min(hunter.maxHp, hunter.hp + regenAmt), mp: nextMp });
        }
        if (hasAtkStack15) {
          const label = activeAura?.atkStackPct && uskFx !== 'STACK_ATK_15' ? activeAura.name : '無限闘気';
          addLog(`【${label}】攻撃力がさらに15%上昇！（累積 +${turn * 15}%）`);
        }
        if (hasDefStack15) {
          const dLabel = activeAura?.defStackPct && uskFx !== 'STACK_DEF_15' ? activeAura.name : '無限神壁';
          addLog(`【${dLabel}】防御力がさらに15%上昇！（累積 +${turn * 15}%）`);
        }

        tickEnemyBuffs();
        setCompanionsActedThisTurn({});
        if (isNinja) setNinjaActionsLeft(2);
        if (isGuardian) {
          setGuardianDefStackPct(prev => prev + 50);
          addLog(`【守り人・不屈の聖壁】防御力がさらに+50%上昇！（累計 +${guardianDefStackPct + 50}%）`);
        }
        if (isGodhand && godhandAwakenTurns > 0) {
          setGodhandAwakenTurns(t => {
            const next = Math.max(0, t - 1);
            if (next === 0) addLog('【ゴッドハンド】怒り覚醒が終了した。');
            return next;
          });
        }
        if (activeSpirit?.key === 'HEAVEN' && hunter.hp > 0) {
          const hpH = Math.max(1, Math.floor(hunter.maxHp * 0.1));
          onUpdateHunter({
            hp: Math.min(hunter.maxHp, hunter.hp + hpH),
            mp: Math.min(hunter.maxMp, hunter.mp + 15),
          });
          addLog(`【天・光霊】HPを ${hpH}、MPを 15 回復した！`);
        }
        setTurn(t => t + 1);
        setIsHunterGuarding(false);
        setIsProcessing(false);
      }, 500);
    }, 450);
  };

  // Scout Capture Orb
  const handleScout = () => {
    if (isProcessing || battlePhase !== 'FIGHTING') return;
    setIsProcessing(true);

    const hpMissingPct = ((enemy.maxHp - enemy.hp) / enemy.maxHp) * 60;
    const totalScoutRate = Math.min(95, Math.floor(enemy.scoutRate + hpMissingPct));

    const scoutOrb = hunter.inventory.find(i => i.id === 'item_scout_orb');
    if (!scoutOrb || scoutOrb.count <= 0) {
      addLog('スカウトオーブがありません！ ショップで購入してください。');
      setIsProcessing(false);
      return;
    }

    const updatedInv = hunter.inventory.map(i =>
      i.id === 'item_scout_orb' ? { ...i, count: i.count - 1 } : i
    );
    onUpdateHunter({ inventory: updatedInv });

    addLog(`スカウトオーブを投げた！ スカウト成功率: ${totalScoutRate}%！`);
    const success = Math.random() * 100 < totalScoutRate;
    sound.playScoutThrow(success);

    setTimeout(() => {
      if (success) {
        sound.playFanfare();
        addLog(`スカウト大成功！！ ${enemy.name} は仲間になりたそうにこちらを見ている！`);

        // Calculate EXP reward for scouting too!
        const expGain = getMonsterExpReward(enemy.rarity, enemy.level);
        setEarnedExp(expGain);
        const { updatedHunter, levelUpResult } = processHunterExpGain(hunter, expGain);
        if (levelUpResult) {
          setLevelUpData(levelUpResult);
        }
        onUpdateHunter(updatedHunter);

        setScoutedMonster({ ...enemy, hp: enemy.maxHp, friendship: 60 });
        setBattlePhase('SCOUT_SUCCESS');
      } else {
        addLog(`スカウト失敗！ ${enemy.name} は激昂した！`);
        executeTurnEnd(enemy.hp, enemy.parts || []);
      }
      setIsProcessing(false);
    }, 800);
  };

  const handleCompleteBattle = () => {
    if (battlePhase === 'SCOUT_SUCCESS' && scoutedMonster) {
      onBattleEnd('SCOUTED', carvedLoot, scoutedMonster);
    } else if (battlePhase === 'CARVING') {
      onBattleEnd('VICTORY', carvedLoot);
    } else {
      onBattleEnd('DEFEAT', []);
    }
  };

  const handleRematchClick = () => {
    if (!onRematch) return;
    sound.playClick();
    if (battlePhase === 'SCOUT_SUCCESS' && scoutedMonster) {
      onRematch('SCOUTED', carvedLoot, scoutedMonster);
    } else if (battlePhase === 'CARVING') {
      onRematch('VICTORY', carvedLoot);
    } else {
      onRematch('DEFEAT', []);
    }
  };

  return (
    <div className="w-full max-w-6xl mx-auto px-4 py-6 space-y-6">
      {/* Top Status Banner */}
      <div className="flex flex-wrap items-center justify-between gap-4 bg-slate-900 border border-slate-800 p-3 rounded-lg text-xs text-slate-300">
        <div className="flex items-center gap-3 flex-wrap">
          <span className="font-mono font-bold text-amber-400 text-sm">TURN {turn}</span>
          {isRaidMode && (
            <>
              <span className="text-slate-500">·</span>
              <span className="font-mono font-black px-2 py-0.5 rounded border border-rose-500/70 bg-rose-950/70 text-rose-200">
                ワールドレイド・フルバトル（ATK 500 / DEF 5,000）
              </span>
            </>
          )}
          {dungeonFloor && (
            <>
              <span className="text-slate-500">·</span>
              <span className={`font-mono font-black px-2 py-0.5 rounded border ${
                dungeonRunProgress?.mode === 'DANGER'
                  ? 'text-yellow-200 bg-red-950/90 border-red-500/70'
                  : dungeonRunProgress?.mode === 'URA'
                  ? 'text-rose-200 bg-rose-950/70 border-rose-500/50'
                  : 'text-fuchsia-300 bg-fuchsia-950/60 border-fuchsia-500/40'
              }`}>
                {dungeonRunProgress?.mode === 'INFINITE' ? `∞${dungeonFloor}F / ∞` : dungeonRunProgress?.mode === 'DANGER' ? `危${dungeonFloor}F / 100F` : dungeonRunProgress?.mode === 'URA' ? `裏${dungeonFloor}F / 100F` : `${dungeonFloor}F / 100F`}
                {dungeonRunProgress ? ` · ${dungeonRunProgress.currentStep}/${dungeonRunProgress.totalSteps}連戦` : ''}
              </span>
            </>
          )}
          {hasSushiSword && (
            <span className="font-mono font-black px-2 py-0.5 rounded border border-rose-300/80 bg-rose-950/75 text-rose-100 flex items-center gap-1">
              <span className="material-symbols-outlined text-[14px]">set_meal</span>
              寿司ソード ATK+{sushiAtkBonusPct}% ({sushiHitCount}被弾)
            </span>
          )}
          {weakChain > 0 && (
            <span className="font-mono font-black px-2 py-0.5 rounded border border-amber-400/70 bg-amber-950/70 text-amber-200 animate-pulse flex items-center gap-1">
              <span className="material-symbols-outlined text-[14px]">bolt</span>
              弱点チェイン ×{weakChain} ({getChainMultiplier(weakChain).toFixed(2)}倍)
            </span>
          )}
          {activeAura && (
            <span className={`font-bold px-2 py-0.5 rounded border flex items-center gap-1 ${activeAura.badgeColor}`}>
              <span className="material-symbols-outlined text-[14px]">auto_awesome</span>
              {activeAura.name}
            </span>
          )}
          {hunter.rentedFriendName && (
            <span className="font-bold px-2 py-0.5 rounded border border-emerald-500/50 bg-emerald-950/60 text-emerald-200 flex items-center gap-1">
              <span className="material-symbols-outlined text-[14px]">handshake</span>
              助っ人: {hunter.rentedFriendName}
            </span>
          )}
          {dailyMutation && (
            <span className="font-black px-2 py-0.5 rounded border border-fuchsia-400/70 bg-fuchsia-950/80 text-fuchsia-200">
              変異: {dailyMutation.badge}
            </span>
          )}
          {bossRushStage !== null && (
            <span className="font-black px-2 py-0.5 rounded border border-orange-400/70 bg-orange-950/80 text-orange-200 flex items-center gap-1">
              <span className="material-symbols-outlined text-[14px]">local_fire_department</span>
              ボスラッシュ 第{bossRushStage}戦
            </span>
          )}
          {hrExam && (
            <span className="font-black px-2 py-0.5 rounded border border-cyan-400/70 bg-cyan-950/80 text-cyan-200 flex items-center gap-1">
              <span className="material-symbols-outlined text-[14px]">school</span>
              HR{hrExam.hrReq}昇格試験
            </span>
          )}
          {hiddenEncounterType && (
            <span className="font-black px-2 py-0.5 rounded border border-yellow-300 bg-yellow-900/70 text-yellow-200 animate-pulse flex items-center gap-1">
              <span className="material-symbols-outlined text-[14px]">
                {hiddenEncounterType === 'GOLD_SLIME' ? 'diamond' : 'backpack'}
              </span>
              {hiddenEncounterType === 'GOLD_SLIME' ? '隠し部屋: 黄金スライム遭遇！報酬3倍' : '隠し部屋: 迷宮のボーナス行商人！'}
            </span>
          )}
        </div>
        {isRaidMode && onExitRaid && (
          <button
            type="button"
            onClick={onExitRaid}
            className="px-3 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-600 text-slate-200 font-bold text-xs"
          >
            レイド画面へ戻る
          </button>
        )}
      </div>

      {/* Arena Split View */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Monster Card (Left: 7 cols) — Unified clean monster UI for all monsters including mega boss */}
        <div className="lg:col-span-7 bg-slate-900 border border-slate-800 rounded-xl overflow-hidden shadow-xl">
          <div className="relative p-6 bg-gradient-to-br from-slate-950 via-slate-900 to-slate-950 flex flex-col items-center justify-center text-center space-y-3 overflow-hidden">
            {/* Floating damage / debuff numbers over enemy */}
            {enemyPopups.map(pop => (
              <div
                key={pop.id}
                className="pointer-events-none absolute top-1/3 z-30 animate-damage-float text-center"
                style={{ left: `calc(50% + ${pop.offsetX}px)` }}
              >
                {pop.label && (
                  <div className={`text-[10px] font-black drop-shadow-[0_2px_4px_rgba(0,0,0,0.95)] ${pop.isCrit ? 'text-amber-300' : 'text-slate-100'}`}>
                    {pop.label}
                  </div>
                )}
                <div className={`font-mono font-black leading-none drop-shadow-[0_3px_8px_rgba(0,0,0,0.95)] ${pop.isCrit ? 'text-4xl' : 'text-3xl'} ${pop.colorClass}`}>
                  {pop.text}
                </div>
              </div>
            ))}

            <VisualBadge
              type="monster"
              name={enemy.name}
              element={enemy.element}
              rarity={enemy.rarity}
              iconSymbol={enemy.iconSymbol}
              size="lg"
            />

            <div>
              <div className="flex items-center justify-center gap-2 mb-1">
                <span className="text-xs font-bold px-2 py-0.5 rounded bg-slate-800 text-amber-300 border border-slate-700 font-mono">
                  {enemy.rarity === 'INFINITY' ? 'INF' : enemy.rarity} · Lv.{enemy.level}
                </span>
                <span className="text-xs text-slate-400">{enemy.species}</span>
              </div>
              <h2 className="text-2xl font-black text-slate-100 font-serif">{enemy.name}</h2>
              <p className="text-xs text-slate-400">{enemy.title}</p>
            </div>

            {/* Active Status & Buff / Debuff / Seal Badges on Monster */}
            {(enemy.status || enemyAtkDebuff || enemyAtkBuff || enemyEvasionBuff || enemySkillSealTurns > 0) && (
              <div className="flex flex-wrap items-center justify-center gap-2">
                {enemy.status && (
                  <div className={`px-3 py-1 rounded-lg border flex items-center gap-1.5 ${STATUS_META_MAP[enemy.status.type].bgClass} ${STATUS_META_MAP[enemy.status.type].borderClass}`}>
                    <span className="material-symbols-outlined text-[15px]">{STATUS_META_MAP[enemy.status.type].icon}</span>
                    <span className={`text-xs font-bold ${STATUS_META_MAP[enemy.status.type].colorClass}`}>
                      {STATUS_META_MAP[enemy.status.type].name}
                      {enemy.status.type === 'CONFUSION' && ` (残${enemy.status.turnsRemaining ?? 3}T)`}
                    </span>
                  </div>
                )}
                {enemyAtkBuff && (
                  <div className="px-2.5 py-1 rounded-lg border border-amber-400/70 bg-amber-950/70 text-amber-200 text-xs font-bold font-mono">
                    ATK ×{enemyAtkBuff.mult} (残{enemyAtkBuff.turns}T)
                  </div>
                )}
                {enemyEvasionBuff && (
                  <div className="px-2.5 py-1 rounded-lg border border-sky-400/70 bg-sky-950/70 text-sky-200 text-xs font-bold font-mono">
                    回避 +{Math.round(enemyEvasionBuff.pct * 100)}% (残{enemyEvasionBuff.turns}T)
                  </div>
                )}
                {enemyAtkDebuff && (
                  <div className="px-2.5 py-1 rounded-lg border border-cyan-500/60 bg-cyan-950/60 text-cyan-200 text-xs font-bold font-mono">
                    ATK -{Math.round(enemyAtkDebuff.pct * 100)}% (残{enemyAtkDebuff.turns}T)
                  </div>
                )}
                {enemySkillSealTurns > 0 && (
                  <div className="px-2.5 py-1 rounded-lg border border-indigo-400/70 bg-indigo-950/70 text-indigo-200 text-xs font-bold font-mono">
                    スキル封印 (残{enemySkillSealTurns}T)
                  </div>
                )}
              </div>
            )}

            {/* Monster HP, Last Damage Taken & Stats */}
            <div className="w-full max-w-md space-y-2">
              <div className="flex items-center justify-between text-xs font-mono">
                <span className="text-slate-400">HP</span>
                <div className="flex items-center gap-2">
                  {lastEnemyDmg && (
                    <span className={`text-[11px] font-black px-2 py-0.5 rounded ${lastEnemyDmg.isCrit ? 'bg-amber-500/20 text-amber-300 border border-amber-400/50' : 'bg-rose-950/70 text-rose-200 border border-rose-500/40'}`}>
                      与ダメ {lastEnemyDmg.amount.toLocaleString()}
                    </span>
                  )}
                  <span className="font-bold text-slate-100 tabular-nums">
                    {enemy.hp.toLocaleString()} / {enemy.maxHp.toLocaleString()}
                  </span>
                </div>
              </div>
              <div className="w-full bg-slate-800 h-3 rounded-full overflow-hidden border border-slate-700">
                <div
                  className={`h-full transition-all duration-300 ${
                    enemy.hp / enemy.maxHp > 0.5 ? 'bg-emerald-500' : enemy.hp / enemy.maxHp > 0.2 ? 'bg-amber-500' : 'bg-red-500'
                  }`}
                  style={{ width: `${Math.max(0, (enemy.hp / enemy.maxHp) * 100)}%` }}
                />
              </div>

              <div className="flex justify-around text-[11px] font-mono text-slate-400 pt-1">
                <span>
                  ATK:{' '}
                  <strong className={enemy.status?.type === 'GREAT_BURN' ? 'text-orange-300' : enemyAtkBuff ? 'text-amber-300' : enemyAtkDebuff ? 'text-cyan-300' : 'text-red-400'}>
                    {(() => {
                      const d = enemyAtkDebuff ? Math.max(1, Math.floor(enemy.atk * (1 - enemyAtkDebuff.pct))) : enemy.atk;
                      const b = enemyAtkBuff ? Math.floor(d * enemyAtkBuff.mult) : d;
                      return (enemy.status?.type === 'GREAT_BURN' || enemy.status?.type === 'BURN' ? Math.max(1, Math.floor(b * 0.5)) : b).toLocaleString();
                    })()}
                  </strong>
                  {(enemy.status?.type === 'GREAT_BURN' || enemy.status?.type === 'BURN') && (
                    <span className="text-[10px] text-orange-300 ml-1">(半減)</span>
                  )}
                </span>
                <span>
                  DEF:{' '}
                  {(() => {
                    const rawDef = Math.max(enemy.def, Math.round(enemy.level * 1.6));
                    const effDef = enemy.status?.type === 'GREAT_BURN' ? Math.floor(rawDef * 0.5) : rawDef;
                    const mitPct = Math.min(60, Math.floor((effDef / (effDef + 950)) * 60));
                    return (
                      <>
                        <strong className={enemy.status?.type === 'GREAT_BURN' ? 'text-orange-300' : 'text-blue-400'}>
                          {effDef.toLocaleString()}
                        </strong>
                        <span className="text-[10px] text-sky-300 ml-1">
                          (-{mitPct}%{enemy.status?.type === 'GREAT_BURN' ? ' / 大やけど半減' : ''})
                        </span>
                      </>
                    );
                  })()}
                </span>
                <span>SPD: <strong className="text-emerald-400">{enemy.spd.toLocaleString()}</strong></span>
              </div>
            </div>
          </div>

          {/* Breakable Parts */}
          {enemy.parts && enemy.parts.length > 0 && (
            <div className="p-4 border-t border-slate-800 bg-slate-950/60">
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-bold text-slate-300 flex items-center gap-1.5">
                  <Crosshair className="w-3.5 h-3.5 text-amber-400" />
                  <span>部位破壊ターゲット (Click to target part)</span>
                </span>
                <span className="text-[11px] text-slate-500">破壊で専用素材ドロップ</span>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                {enemy.parts.map(part => {
                  const isSelected = selectedPartId === part.id;
                  const pct = Math.max(0, (part.hp / part.maxHp) * 100);
                  return (
                    <button
                      key={part.id}
                      onClick={() => {
                        sound.playClick();
                        setSelectedPartId(part.id);
                      }}
                      className={`p-2 rounded-lg border text-left transition-all ${
                        part.broken
                          ? 'border-slate-800 bg-slate-900/40 opacity-50 text-slate-500'
                          : isSelected
                          ? 'border-amber-400 bg-amber-950/40 text-amber-200 ring-1 ring-amber-400'
                          : 'border-slate-800 bg-slate-900 hover:border-slate-700 text-slate-300'
                      }`}
                    >
                      <div className="flex items-center justify-between text-xs mb-1">
                        <span className="font-bold truncate">{part.name}</span>
                        {part.broken ? (
                          <span className="text-[10px] text-red-400 font-bold">破壊済</span>
                        ) : (
                          <span className="text-[10px] font-mono tabular-nums">{part.hp}HP</span>
                        )}
                      </div>
                      <div className="w-full bg-slate-800 h-1.5 rounded-full overflow-hidden">
                        <div
                          className={`h-full ${part.broken ? 'bg-red-500' : 'bg-amber-400'}`}
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        {/* Hunter & Command Deck (Right: 5 cols) */}
        <div className="lg:col-span-5 space-y-4">
          {/* Hunter Status */}
          <div className="relative bg-slate-900 border border-slate-800 rounded-xl p-4 space-y-3 shadow-lg overflow-hidden">
            {/* Floating damage / heal numbers over hunter */}
            {hunterPopups.map(pop => (
              <div
                key={pop.id}
                className="pointer-events-none absolute top-1/3 z-30 animate-damage-float text-center"
                style={{ left: `calc(50% + ${pop.offsetX}px)` }}
              >
                {pop.label && (
                  <div className="text-[10px] font-black text-slate-100 drop-shadow-[0_2px_4px_rgba(0,0,0,0.95)]">
                    {pop.label}
                  </div>
                )}
                <div className={`font-mono font-black text-2xl leading-none drop-shadow-[0_3px_8px_rgba(0,0,0,0.95)] ${pop.colorClass}`}>
                  {pop.text}
                </div>
              </div>
            ))}

            <div className="flex items-center justify-between">
              <div>
                <div className="text-sm font-black text-slate-100 flex items-center gap-1.5 flex-wrap">
                  <span>{hunter.name}</span>
                  <span className="text-[10px] font-mono px-1.5 py-0.5 bg-amber-500/20 text-amber-300 border border-amber-500/40 rounded">
                    Lv.{hunter.level}
                  </span>
                  <span className="text-[10px] px-1.5 py-0.5 bg-indigo-950/70 text-indigo-200 border border-indigo-500/40 rounded font-bold">
                    {activeJob.name} HR{hunter.jobHrs?.[activeJob.id] || 1}
                  </span>
                </div>
                <div className="text-[11px] text-slate-400 font-mono">
                  HR {hunter.hr} · {hunter.equippedWeapon.name}{hunter.subWeapon ? ` / ${hunter.subWeapon.name}` : ''}
                </div>
                {(hasInfPlusGear || hunterAtkBuff || hunterEvasionBuff || hunterDoubleAtkBuff) && (
                  <div className="flex flex-wrap gap-1 mt-1">
                    {hasInfPlusGear && turn <= 10 && (
                      <span className="text-[9px] font-black px-1.5 py-0.5 rounded rarity-infplus-badge">
                        INF+加護 異常無効(残{11 - turn}T){turn === 1 ? '・初撃ATK×2' : ''}
                      </span>
                    )}
                    {hunterAtkBuff && (
                      <span className="text-[9px] font-bold px-1.5 py-0.5 rounded bg-amber-500/20 text-amber-200 border border-amber-400/50">
                        ATK×{hunterAtkBuff.mult}(残{hunterAtkBuff.turns}T)
                      </span>
                    )}
                    {hunterEvasionBuff && (
                      <span className="text-[9px] font-bold px-1.5 py-0.5 rounded bg-sky-500/20 text-sky-200 border border-sky-400/50">
                        回避+{Math.round(hunterEvasionBuff.pct * 100)}%(残{hunterEvasionBuff.turns}T)
                      </span>
                    )}
                    {hunterDoubleAtkBuff && (
                      <span className="text-[9px] font-bold px-1.5 py-0.5 rounded bg-violet-500/20 text-violet-200 border border-violet-400/50">
                        2回攻撃+{Math.round(hunterDoubleAtkBuff.pct * 100)}%(残{hunterDoubleAtkBuff.turns}T)
                      </span>
                    )}
                  </div>
                )}
              </div>
            </div>

            {/* Stacked Status & Debuff Badges on Hunter */}
            {(activeHunterStatuses.length > 0 || hunterAtkDebuff || hunterDefDebuff || hunterSkillSealTurns > 0) && (
              <div className="flex flex-wrap gap-1.5">
                {activeHunterStatuses.map(st => (
                  <div
                    key={st.type}
                    className={`px-2 py-1 rounded-lg border flex items-center gap-1 text-[11px] font-bold ${STATUS_META_MAP[st.type].bgClass} ${STATUS_META_MAP[st.type].borderClass} ${STATUS_META_MAP[st.type].colorClass}`}
                  >
                    <span className="material-symbols-outlined text-[14px]">{STATUS_META_MAP[st.type].icon}</span>
                    <span>
                      {STATUS_META_MAP[st.type].name}
                      {st.type === 'CONFUSION' && `(${st.turnsRemaining ?? 3}T)`}
                    </span>
                  </div>
                ))}
                {hunterAtkDebuff && (
                  <div className="px-2 py-1 rounded-lg border border-cyan-500/60 bg-cyan-950/70 text-cyan-200 text-[11px] font-bold font-mono">
                    ATK -{Math.round(hunterAtkDebuff.pct * 100)}% ({hunterAtkDebuff.turns}T)
                  </div>
                )}
                {hunterDefDebuff && (
                  <div className="px-2 py-1 rounded-lg border border-sky-500/60 bg-sky-950/70 text-sky-200 text-[11px] font-bold font-mono">
                    DEF -{Math.round(hunterDefDebuff.pct * 100)}% ({hunterDefDebuff.turns}T)
                  </div>
                )}
                {hunterSkillSealTurns > 0 && (
                  <div className="px-2 py-1 rounded-lg border border-indigo-400/70 bg-indigo-950/70 text-indigo-200 text-[11px] font-bold font-mono">
                    スキル封印 ({hunterSkillSealTurns}T)
                  </div>
                )}
              </div>
            )}

            {/* HP, MP & Core Stats ATK/DEF/SPD */}
            <div className="grid grid-cols-2 gap-2 text-xs">
              <div>
                <div className="flex items-center justify-between text-[11px] text-slate-400 mb-0.5 font-mono gap-1">
                  <span>HP</span>
                  <div className="flex items-center gap-1">
                    {lastHunterDmg && (
                      <span className={`text-[9px] font-black px-1 py-0 rounded ${lastHunterDmg.isHeal ? 'bg-emerald-950/80 text-emerald-300 border border-emerald-500/40' : 'bg-rose-950/80 text-rose-300 border border-rose-500/40'}`}>
                        {lastHunterDmg.isHeal ? `回復+${lastHunterDmg.amount}` : `被ダメ${lastHunterDmg.amount}`}
                      </span>
                    )}
                    <span className="tabular-nums">{hunter.hp}/{hunter.maxHp}</span>
                  </div>
                </div>
                <div className="w-full bg-slate-800 h-2 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-emerald-500 transition-all"
                    style={{ width: `${(hunter.hp / hunter.maxHp) * 100}%` }}
                  />
                </div>
              </div>
              <div>
                <div className="flex justify-between text-[11px] text-slate-400 mb-0.5 font-mono">
                  <span>MP</span>
                  <span className="tabular-nums">{hunter.mp}/{hunter.maxMp}</span>
                </div>
                <div className="w-full bg-slate-800 h-2 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-blue-500 transition-all"
                    style={{ width: `${(hunter.mp / hunter.maxMp) * 100}%` }}
                  />
                </div>
              </div>
            </div>

            <div className="flex justify-around text-[10px] font-mono text-slate-400 pt-1 border-t border-slate-800/80">
              <span>ATK: <strong className="text-red-400 font-bold">{totalHunterAtk}</strong></span>
              <span>DEF: <strong className="text-blue-400 font-bold">{totalHunterDef}</strong></span>
              <span>SPD: <strong className="text-emerald-400 font-bold">{totalHunterSpd}</strong></span>
            </div>

            {/* Job-specific battle status badges & gauges */}
            {(isGodhand || isArchmage || isHighPriest || isNinja || isSpellblade || isGuardian || isDragonJob || isThunderSage) && (
              <div className="flex flex-wrap gap-1.5 text-[10px] font-mono">
                {isGodhand && (
                  <div className={`px-2 py-0.5 rounded border font-bold ${godhandAwakenTurns > 0 ? 'bg-amber-500/25 border-amber-300 text-amber-200 animate-pulse' : 'bg-orange-950/60 border-orange-500/50 text-orange-200'}`}>
                    {godhandAwakenTurns > 0 ? `怒り覚醒 全ステ+200% (残${godhandAwakenTurns}T)` : `怒りゲージ ${godhandRage}%/100%`}
                  </div>
                )}
                {isArchmage && (
                  <div className="px-2 py-0.5 rounded border bg-purple-950/70 border-purple-400/60 text-purple-200 font-bold">
                    大魔道士: スキル威力×2.5
                  </div>
                )}
                {isHighPriest && (
                  <div className="px-2 py-0.5 rounded border bg-emerald-950/70 border-emerald-400/60 text-emerald-200 font-bold">
                    神聖加護: 全員ATK/DEF+50%・毎T15%回復
                  </div>
                )}
                {isNinja && (
                  <div className="px-2 py-0.5 rounded border bg-cyan-950/70 border-cyan-400/60 text-cyan-200 font-bold">
                    影分身: 残{ninjaActionsLeft}/2回行動 · 影縫い25%
                  </div>
                )}
                {isSpellblade && (
                  <div className="px-2 py-0.5 rounded border bg-rose-950/70 border-rose-400/60 text-rose-200 font-bold">
                    {infusedSkill ? `武器宿し: ${infusedSkill.name}` : '魔剣士: 武器宿し未選択'}
                  </div>
                )}
                {isGuardian && (
                  <div className="px-2 py-0.5 rounded border bg-sky-950/70 border-sky-400/60 text-sky-200 font-bold">
                    不屈の聖壁: DEF+{guardianDefStackPct}%
                  </div>
                )}
                {isDragonJob && (
                  <div className={`px-2 py-0.5 rounded border font-bold ${isDragonTransformed ? 'bg-fuchsia-500/25 border-fuchsia-300 text-fuchsia-100 animate-pulse' : 'bg-fuchsia-950/70 border-fuchsia-500/50 text-fuchsia-200'}`}>
                    {isDragonTransformed ? '竜化変身中: 全ステ+250%' : 'ドラゴン: MP3/4で変身可能'}
                  </div>
                )}
                {activeSpirit && (
                  <div className={`px-2 py-0.5 rounded border font-bold ${activeSpirit.color}`}>
                    {activeSpirit.name}（{activeSpirit.desc}）
                  </div>
                )}
              </div>
            )}

            {/* Active Companion monsters with Auto/Manual toggle, live HP & Co-Op Unison Art buttons */}
            <div className="border-t border-slate-800 pt-2">
              <div className="flex items-center justify-between text-[11px] text-slate-400 mb-1.5 font-medium gap-2 flex-wrap">
                <span>出撃中のオトモ魔物 ({partyMonsters.length}体)</span>
                {partyMonsters.length > 0 && (
                  <button
                    type="button"
                    onClick={() => {
                      const next = companionAutoMode === 'AUTO_STRONGEST' ? 'MANUAL' : 'AUTO_STRONGEST';
                      onUpdateHunter({ companionAutoMode: next });
                      sound.playClick();
                      addLog(next === 'AUTO_STRONGEST' ? 'オトモ行動設定: 自動で最強技を使用' : 'オトモ行動設定: 手動で技を指示（あなたの行動も同時に可能！）');
                    }}
                    className={`px-2 py-0.5 rounded text-[10px] font-bold border ${
                      companionAutoMode === 'AUTO_STRONGEST'
                        ? 'bg-emerald-950/80 border-emerald-400/60 text-emerald-200'
                        : 'bg-amber-950/80 border-amber-400/60 text-amber-200'
                    }`}
                  >
                    {companionAutoMode === 'AUTO_STRONGEST' ? '自動: 最強技' : '手動指示'}
                  </button>
                )}
                {partyMonsters.length === 0 && <span className="text-amber-400 text-[10px]">※スカウトで捕獲して仲間にしよう</span>}
              </div>

              <div className="space-y-1.5">
                {partyMonsters.map(pet => {
                  const petMax = getCompanionMaxHp(pet);
                  const petHp = getCompanionLiveHp(pet);
                  const ko = petHp <= 0;
                  const acted = Boolean(companionsActedThisTurn[pet.id]);
                  return (
                    <div key={pet.id} className={`p-2 bg-slate-950/60 border rounded-lg flex items-center justify-between gap-2 ${ko ? 'border-rose-900/60 opacity-55' : 'border-slate-800'}`}>
                      <div className="flex items-center gap-2 min-w-0 flex-1">
                        <VisualBadge
                          type="monster"
                          name={pet.name}
                          element={pet.element}
                          rarity={pet.rarity}
                          size="sm"
                        />
                        <div className="min-w-0 flex-1">
                          <div className="text-[11px] font-bold text-slate-200 truncate flex items-center gap-1.5">
                            <span className="truncate">{pet.name}</span>
                            {ko && <span className="text-[9px] text-rose-400 font-black">戦闘不能</span>}
                            {!ko && acted && <span className="text-[9px] text-emerald-400 font-bold">行動済</span>}
                          </div>
                          <div className="text-[10px] text-slate-400 font-mono truncate">
                            HP {petHp.toLocaleString()}/{petMax.toLocaleString()} · ATK {Math.floor((pet.atk + (pet.equippedWeapon?.atk || 0)) * highPriestAuraMult)}
                          </div>
                          <div className="w-full bg-slate-800 h-1 rounded-full overflow-hidden mt-0.5">
                            <div className={`h-full ${ko ? 'bg-rose-600' : 'bg-emerald-500'}`} style={{ width: `${Math.max(0, (petHp / petMax) * 100)}%` }} />
                          </div>
                        </div>
                      </div>

                      {battlePhase === 'FIGHTING' && (
                        <button
                          disabled={isProcessing || ko || hunter.mp < COOP_UNISON_MP_COST}
                          onClick={() => handleCoOpUnison(pet)}
                          className="px-2 py-1 bg-cyan-400 hover:bg-cyan-300 disabled:opacity-40 text-slate-950 font-bold text-[10px] rounded whitespace-nowrap shadow"
                        >
                          合体技 (MP {COOP_UNISON_MP_COST})
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Command Window */}
          <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 shadow-lg">
            {battlePhase === 'FIGHTING' && (
              <>
                {actionMenu === 'MAIN' && (
                  <div className="space-y-2">
                    {/* Special Job Signature Actions */}
                    {(isSpellblade || isDragonJob || isThunderSage) && (
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                        {isSpellblade && (
                          <button
                            type="button"
                            disabled={isProcessing}
                            onClick={() => { sound.playClick(); setActionMenu('INFUSE'); }}
                            className="py-2 px-3 rounded-lg bg-gradient-to-r from-rose-900/80 to-purple-900/80 hover:brightness-110 border border-rose-400/70 text-rose-100 text-xs font-black flex items-center justify-center gap-1.5"
                          >
                            <span className="material-symbols-outlined text-sm">auto_fix_high</span>
                            <span>{infusedSkill ? `武器宿し変更 (${infusedSkill.name})` : '武器にスキルを宿す'}</span>
                          </button>
                        )}
                        {isDragonJob && !isDragonTransformed && (
                          <button
                            type="button"
                            disabled={isProcessing || hunter.mp < Math.ceil(hunter.maxMp * 0.75)}
                            onClick={() => {
                              const cost = Math.ceil(hunter.maxMp * 0.75);
                              if (hunter.mp < cost) return;
                              sound.playFanfare();
                              onUpdateHunter({ mp: hunter.mp - cost });
                              setIsDragonTransformed(true);
                              pushHunterPopup('竜化覚醒！', 'text-fuchsia-200', '全ステ+250%');
                              addLog(`【ドラゴン変身】MPを ${cost}（3/4）消費して竜化した！ 全ステータス+250%！「業火ブレス」が解放された！`);
                            }}
                            className="py-2 px-3 rounded-lg bg-gradient-to-r from-fuchsia-700 to-rose-700 hover:brightness-110 disabled:opacity-40 border border-fuchsia-300/80 text-white text-xs font-black flex items-center justify-center gap-1.5"
                          >
                            <span className="material-symbols-outlined text-sm">whatshot</span>
                            <span>竜化変身 (MP {Math.ceil(hunter.maxMp * 0.75)} 消費)</span>
                          </button>
                        )}
                        {isDragonJob && isDragonTransformed && (
                          <button
                            type="button"
                            disabled={isProcessing}
                            onClick={() => {
                              const breathSkill: Skill = {
                                id: 'dragon_job_breath',
                                name: '業火ブレス（大やけど）',
                                rarity: 'GOD+',
                                mpCost: 0,
                                element: 'DRAGON',
                                description: '敵を大やけど（ATK半減・DEF-50%・毎T1/8減少）にする竜化専用ブレス',
                                power: Math.floor(totalHunterAtk * 1.8),
                                type: 'ATTACK',
                                target: 'ENEMY',
                                limitBreak: 0,
                                inflictsStatus: 'GREAT_BURN',
                                statusChance: 1.0,
                              };
                              executeAttack(true, breathSkill.power, 'DRAGON', breathSkill.name, breathSkill);
                            }}
                            className="py-2 px-3 rounded-lg bg-gradient-to-r from-rose-600 via-orange-500 to-amber-500 hover:brightness-110 text-slate-950 text-xs font-black border border-yellow-200 flex items-center justify-center gap-1.5"
                          >
                            <span className="material-symbols-outlined text-sm">local_fire_department</span>
                            <span>業火ブレス（大やけど確定）</span>
                          </button>
                        )}
                        {isThunderSage && (
                          <button
                            type="button"
                            disabled={isProcessing || hunter.mp < 25}
                            onClick={() => {
                              onUpdateHunter({ mp: Math.max(0, hunter.mp - 25) });
                              const tsSkill: Skill = {
                                id: 'thunder_sage_array',
                                name: '天地轟雷陣',
                                rarity: 'GOD+',
                                mpCost: 25,
                                element: 'THUNDER',
                                description: '四精霊の雷撃陣で特大ダメージ＋麻痺・やけど判定',
                                power: Math.floor(totalHunterAtk * 1.9),
                                type: 'ATTACK',
                                target: 'ENEMY',
                                limitBreak: 0,
                                inflictsStatus: Math.random() < 0.5 ? 'PARALYSIS' : 'BURN',
                                statusChance: 0.75,
                              };
                              executeAttack(true, tsSkill.power, 'THUNDER', tsSkill.name, tsSkill);
                            }}
                            className="py-2 px-3 rounded-lg bg-gradient-to-r from-yellow-500 to-cyan-400 hover:brightness-110 disabled:opacity-40 text-slate-950 text-xs font-black flex items-center justify-center gap-1.5"
                          >
                            <span className="material-symbols-outlined text-sm">thunderstorm</span>
                            <span>天地轟雷陣 (MP 25)</span>
                          </button>
                        )}
                      </div>
                    )}

                    <div className="grid grid-cols-2 gap-2">
                      <button
                        disabled={isProcessing}
                        onClick={() => executeAttack(false)}
                        className="flex items-center justify-center gap-2 py-3 px-4 bg-slate-800 hover:bg-slate-700 text-slate-100 rounded-lg text-xs font-bold transition-colors border border-slate-700"
                      >
                        <Sword className="w-4 h-4 text-red-400" />
                        <span>たたかう (Attack)</span>
                      </button>

                      <button
                        disabled={isProcessing}
                        onClick={() => {
                          sound.playClick();
                          setActionMenu('SKILLS');
                        }}
                        className="flex items-center justify-center gap-2 py-3 px-4 bg-slate-800 hover:bg-slate-700 text-slate-100 rounded-lg text-xs font-bold transition-colors border border-slate-700"
                      >
                        <Sparkles className="w-4 h-4 text-blue-400" />
                        <span>じゅもん・技 ({hunter.equippedSkills.length}){isArchmage ? ' ×2.5' : ''}</span>
                      </button>

                      <button
                        disabled={isProcessing}
                        onClick={() => {
                          sound.playClick();
                          setActionMenu('MONSTER_ORDERS');
                        }}
                        className="flex items-center justify-center gap-2 py-3 px-4 bg-emerald-950/40 hover:bg-emerald-900/60 text-emerald-300 rounded-lg text-xs font-bold transition-colors border border-emerald-700/60 shadow"
                      >
                        <Users className="w-4 h-4 text-emerald-400" />
                        <span>オトモ共闘指示 ({partyMonsters.length}体)</span>
                      </button>

                      <button
                        disabled={isProcessing}
                        onClick={handleGuard}
                        className="flex items-center justify-center gap-2 py-3 px-4 bg-slate-800 hover:bg-slate-700 text-slate-100 rounded-lg text-xs font-bold transition-colors border border-slate-700"
                      >
                        <Shield className="w-4 h-4 text-cyan-400" />
                        <span>ぼうぎょ (Guard)</span>
                      </button>

                      <button
                        disabled={isProcessing || isRaidMode}
                        onClick={handleScout}
                        title={isRaidMode ? 'ワールドレイドボスはスカウト不可' : 'モンスターをスカウト'}
                        className="flex items-center justify-center gap-2 py-3 px-4 bg-amber-950/40 hover:bg-amber-900/60 disabled:opacity-35 text-amber-300 rounded-lg text-xs font-bold transition-colors border border-amber-700/60"
                      >
                        <Award className="w-4 h-4 text-amber-400" />
                        <span>{isRaidMode ? 'スカウト不可' : 'スカウト (Tame)'}</span>
                      </button>

                      <button
                        disabled={isProcessing}
                        onClick={() => {
                          sound.playClick();
                          setActionMenu('ITEMS');
                        }}
                        className="flex items-center justify-center gap-2 py-2.5 px-4 bg-slate-800 hover:bg-slate-700 text-slate-100 rounded-lg text-xs font-bold transition-colors border border-slate-700"
                      >
                        <Package className="w-4 h-4 text-emerald-400" />
                        <span>どうぐ (Items)</span>
                      </button>
                    </div>
                  </div>
                )}

                {/* Submenu: Spellblade Weapon Infusion */}
                {actionMenu === 'INFUSE' && (
                  <div className="space-y-2">
                    <div className="flex items-center justify-between text-xs text-rose-200 mb-1">
                      <span className="font-bold">武器に宿すスキルを選択（通常攻撃に威力＆特殊効果を付与）</span>
                      <button onClick={() => setActionMenu('MAIN')} className="text-amber-400 hover:underline">戻る</button>
                    </div>
                    <div className="space-y-1.5 max-h-56 overflow-y-auto pr-1">
                      {[...hunter.equippedSkills, ...hunter.ownedSkills.filter(os => !hunter.equippedSkills.some(es => es.id === os.id))].slice(0, 20).map(sk => (
                        <button
                          key={sk.id}
                          type="button"
                          onClick={() => {
                            setInfusedSkill(sk);
                            sound.playMagic('thunder');
                            addLog(`【魔剣士・武器宿し】武器に「${sk.name}」を宿した！ 通常攻撃に威力+${sk.power}と特殊効果が乗る！`);
                            setActionMenu('MAIN');
                          }}
                          className={`w-full text-left p-2.5 rounded border text-xs flex items-center justify-between ${
                            infusedSkill?.id === sk.id ? 'bg-rose-950/70 border-rose-400 text-rose-100' : 'bg-slate-800 hover:bg-slate-700 border-slate-700 text-slate-200'
                          }`}
                        >
                          <div className="min-w-0">
                            <div className="font-bold truncate">{sk.name}</div>
                            <div className="text-[10px] text-slate-400 truncate">
                              威力+{sk.power}{sk.inflictsStatus ? ` / ${STATUS_META_MAP[sk.inflictsStatus].name}` : ''}{sk.debuffAtkPct ? ` / ATK-${Math.round(sk.debuffAtkPct * 100)}%` : ''}
                            </div>
                          </div>
                          <span className="text-[10px] font-bold text-rose-300 shrink-0 ml-2">
                            {infusedSkill?.id === sk.id ? '宿し中' : '宿す'}
                          </span>
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {/* Submenu: Equipped Skills */}
                {actionMenu === 'SKILLS' && (
                  <div className="space-y-2">
                    <div className="flex items-center justify-between text-xs text-slate-400 mb-1">
                      <span>セット中の技デッキ</span>
                      <button onClick={() => setActionMenu('MAIN')} className="text-amber-400 hover:underline">
                        戻る
                      </button>
                    </div>

                    {hunter.equippedSkills.length === 0 ? (
                      <div className="p-3 text-center text-xs text-slate-500 bg-slate-950 rounded border border-slate-800">
                        技がセットされていません。ガチャや編成画面で修得した技をセットしてください。
                      </div>
                    ) : (
                      <div className="space-y-1.5 max-h-56 overflow-y-auto pr-1">
                        {hunter.equippedSkills.map(sk => (
                          <button
                            key={sk.id}
                            onClick={() => {
                              if (hunterSkillSealTurns > 0) {
                                addLog(`スキル封印中のため「${sk.name}」を使えない！（残り${hunterSkillSealTurns}T）`);
                                return;
                              }
                              const effMpCost = dailyMutation?.id === 'INFINITE_MP' ? 0 : sk.mpCost;
                              if (hunter.mp < effMpCost) {
                                addLog('MPが足りません！');
                                return;
                              }
                              if (sk.type === 'HEAL' && dailyMutation?.id === 'NO_HEAL') {
                                addLog('【回復禁止】今日の変異ルールにより回復スキルは封印されている！');
                                return;
                              }
                              onUpdateHunter({ mp: hunter.mp - effMpCost });
                              if (sk.type === 'HEAL') {
                                const heal = Math.floor(sk.power * (hidden.healPower / 100) * (isArchmage ? 2.5 : 1));
                                onUpdateHunter({ hp: Math.min(hunter.maxHp, hunter.hp + heal) });
                                sound.playMagic('heal');
                                pushHunterPopup(`+${heal.toLocaleString()}`, 'text-emerald-300', isArchmage ? `${sk.name} ×2.5` : sk.name);
                                setLastHunterDmg({ amount: heal, isHeal: true, label: sk.name });
                                addLog(`${hunter.name} は ${sk.name}${isArchmage ? '（大魔道士×2.5）' : ''} を唱えた！ HPが ${heal.toLocaleString()} 回復！`);
                                setActionMenu('MAIN');
                                executeTurnEnd(enemy.hp, enemy.parts || []);
                              } else {
                                executeAttack(true, sk.power, sk.element, sk.name, sk);
                                setActionMenu('MAIN');
                              }
                            }}
                            className={`w-full text-left p-2.5 rounded border flex items-center justify-between text-xs transition-colors ${
                              sk.debuffAtkPct || sk.sealEnemySkills
                                ? 'bg-cyan-950/40 border-cyan-500/60 text-cyan-100'
                                : sk.inflictsStatus
                                ? 'bg-purple-950/40 border-purple-500/60 text-purple-200'
                                : sk.rarity.includes('GOD')
                                ? 'bg-amber-950/40 border-amber-500/80 text-amber-200'
                                : 'bg-slate-800 hover:bg-slate-700 border-slate-700 text-slate-200'
                            }`}
                          >
                            <div>
                              <div className="font-bold flex items-center gap-1.5 flex-wrap">
                                <span className="text-[10px] font-mono px-1 rounded bg-slate-800 text-amber-300 font-bold">{sk.rarity}</span>
                                {sk.limitBreak > 0 && <span className="text-[10px] text-amber-400 font-bold">{sk.limitBreak}凸</span>}
                                {sk.buffAtkMult && (
                                  <span className="text-[9px] font-bold px-1.5 py-0.2 bg-amber-500/20 text-amber-200 rounded border border-amber-400/50">
                                    ATK×{sk.buffAtkMult}
                                  </span>
                                )}
                                {sk.buffEvasionPct && (
                                  <span className="text-[9px] font-bold px-1.5 py-0.2 bg-sky-500/20 text-sky-200 rounded border border-sky-400/50">
                                    回避+{Math.round(sk.buffEvasionPct * 100)}%
                                  </span>
                                )}
                                {sk.buffDoubleActionPct && (
                                  <span className="text-[9px] font-bold px-1.5 py-0.2 bg-violet-500/20 text-violet-200 rounded border border-violet-400/50">
                                    2回+{Math.round(sk.buffDoubleActionPct * 100)}%
                                  </span>
                                )}
                                {sk.debuffAtkPct && (
                                  <span className="text-[9px] font-bold px-1.5 py-0.2 bg-cyan-500/20 text-cyan-200 rounded border border-cyan-400/50">
                                    ATK-{Math.round(sk.debuffAtkPct * 100)}%
                                  </span>
                                )}
                                {sk.sealEnemySkills && (
                                  <span className="text-[9px] font-bold px-1.5 py-0.2 bg-indigo-500/20 text-indigo-200 rounded border border-indigo-400/50">
                                    スキル封印
                                  </span>
                                )}
                                {sk.inflictsStatus && (
                                  <span className="text-[9px] font-bold px-1.5 py-0.2 bg-purple-500/20 text-purple-300 rounded border border-purple-500/40">
                                    【{STATUS_META_MAP[sk.inflictsStatus].name}技】
                                  </span>
                                )}
                                <span>{sk.name}</span>
                              </div>
                              <div className="text-slate-400 text-[10px]">{sk.description}</div>
                            </div>
                            <span className="font-mono text-blue-400 font-bold shrink-0 ml-2">MP {sk.mpCost}</span>
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                )}

                {/* Submenu: Companion Monster Orders (オトモ共闘指示) */}
                {actionMenu === 'MONSTER_ORDERS' && (
                  <div className="space-y-3">
                    <div className="flex items-center justify-between text-xs text-slate-400 mb-1">
                      <span className="font-bold text-slate-200">オトモ共闘指示 (仲間モンスターの技を発動)</span>
                      <button onClick={() => setActionMenu('MAIN')} className="text-amber-400 hover:underline">
                        戻る
                      </button>
                    </div>

                    {partyMonsters.length === 0 ? (
                      <div className="p-4 bg-slate-950 rounded-xl border border-slate-800 text-center text-xs text-slate-400 space-y-2">
                        <p className="font-bold text-slate-300">出撃中のオトモ魔物が居ません。</p>
                        <p className="text-[11px] text-amber-400">
                          野性の魔物に「スカウトオーブ」を投げて仲間にするか、編成メニューで出撃枠にセットしましょう！
                        </p>
                      </div>
                    ) : (
                      <div className="space-y-3 max-h-64 overflow-y-auto pr-1">
                        {partyMonsters.map(pet => {
                          const liveHp = getCompanionLiveHp(pet);
                          const isKo = liveHp <= 0;
                          const acted = Boolean(companionsActedThisTurn[pet.id]);
                          const petDisabled = isProcessing || isKo || acted;
                          return (
                            <div key={pet.id} className={`p-3 bg-slate-950 rounded-xl border space-y-2 ${isKo ? 'border-rose-900/60 opacity-60' : acted ? 'border-emerald-800/60 opacity-80' : 'border-slate-800'}`}>
                              <div className="flex items-center justify-between gap-2">
                                <div className="flex items-center gap-2 min-w-0">
                                  <VisualBadge type="monster" name={pet.name} element={pet.element} rarity={pet.rarity} size="sm" />
                                  <div className="min-w-0">
                                    <div className="text-xs font-bold text-slate-100 truncate flex items-center gap-1.5">
                                      <span className="truncate">{pet.name}</span>
                                      {isKo && <span className="text-[9px] px-1 py-0.5 rounded bg-rose-950 text-rose-300 border border-rose-500/40 font-black">戦闘不能</span>}
                                      {!isKo && acted && <span className="text-[9px] px-1 py-0.5 rounded bg-emerald-950 text-emerald-300 border border-emerald-500/40 font-black">行動済</span>}
                                    </div>
                                    <div className="text-[10px] text-emerald-400 font-mono">
                                      Lv.{pet.level} · HP {liveHp.toLocaleString()}/{pet.maxHp.toLocaleString()} · ATK {pet.atk + (pet.equippedWeapon?.atk || 0)}
                                    </div>
                                  </div>
                                </div>

                                <button
                                  disabled={petDisabled}
                                  onClick={() => {
                                    executeCompanionSkill(pet, {
                                      id: `basic_atk_${pet.id}`,
                                      name: '通常突撃',
                                      rarity: 'N',
                                      mpCost: 0,
                                      element: pet.element,
                                      description: 'オトモの体当たり攻撃',
                                      power: Math.floor(pet.atk * 0.7),
                                      type: 'ATTACK',
                                      target: 'ENEMY',
                                      limitBreak: 0,
                                    });
                                  }}
                                  className="px-2.5 py-1 bg-slate-800 hover:bg-slate-700 disabled:opacity-40 disabled:cursor-not-allowed text-slate-200 text-[10px] font-bold rounded border border-slate-700 shrink-0"
                                >
                                  通常こうげき
                                </button>
                              </div>

                              {/* Pet specific individual skills */}
                              <div className="space-y-1 pt-1 border-t border-slate-900">
                                <div className="text-[10px] text-slate-500 font-bold">
                                  発動させる固有わざ・状態異常技を選択（自分も行動できます）:
                                </div>
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                                  {pet.skills.map(sk => (
                                    <button
                                      key={sk.id}
                                      disabled={petDisabled}
                                      onClick={() => executeCompanionSkill(pet, sk)}
                                      className="p-2 rounded bg-slate-900 hover:bg-slate-800 disabled:opacity-40 disabled:cursor-not-allowed border border-slate-800 text-left transition-colors flex items-center justify-between text-xs"
                                    >
                                      <div className="min-w-0 flex-1">
                                        <div className="font-bold text-slate-200 text-[11px] truncate flex items-center gap-1">
                                          <span>{sk.name}</span>
                                          {sk.inflictsStatus && (
                                            <span className="text-[9px] px-1 bg-purple-500/20 text-purple-300 rounded font-normal">
                                              {STATUS_META_MAP[sk.inflictsStatus].name}
                                            </span>
                                          )}
                                        </div>
                                        <div className="text-[10px] text-slate-400 line-clamp-1">{sk.description}</div>
                                      </div>
                                      <span className="text-[10px] font-mono text-amber-400 shrink-0 ml-1">
                                        {sk.type === 'HEAL' ? `回復 ${sk.power}` : `威力 ${sk.power}`}
                                      </span>
                                    </button>
                                  ))}
                                </div>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                )}

                {/* Submenu: Items */}
                {actionMenu === 'ITEMS' && (
                  <div className="space-y-2">
                    <div className="flex items-center justify-between text-xs text-slate-400 mb-1">
                      <span>どうぐを選択</span>
                      <button onClick={() => setActionMenu('MAIN')} className="text-amber-400 hover:underline">
                        戻る
                      </button>
                    </div>
                    <div className="grid grid-cols-1 gap-1.5 max-h-48 overflow-y-auto">
                      {hunter.inventory.filter(i => i.type !== 'MATERIAL' && i.type !== 'UPGRADE_MAT' && i.type !== 'LIMIT_MAT' && i.type !== 'TICKET').map(item => (
                        <button
                          key={item.id}
                          disabled={(Number(item.count) || 0) <= 0}
                          onClick={() => {
                            const currentCount = Number(item.count) || 0;
                            if (currentCount <= 0) return;
                            if (item.type === 'BALL') {
                              sound.playClick();
                              addLog('スカウトボールはメインメニューの「スカウト」コマンドで使用できます！');
                              setActionMenu('MAIN');
                              return;
                            }
                            const updatedInv = hunter.inventory.map(i =>
                              i.id === item.id ? { ...i, count: Math.max(0, (Number(i.count) || 0) - 1) } : i
                            );
                            const isHealItem =
                              item.type === 'HEAL' ||
                              item.id === 'item_herb' ||
                              item.id === 'item_great_herb' ||
                              item.id === 'item_elixir' ||
                              item.id === 'item_leaf' ||
                              item.name.includes('やくそう') ||
                              item.name.includes('回復薬') ||
                              item.name.includes('特効薬') ||
                              item.name.includes('せかいじゅ');

                            if (isHealItem) {
                              if (dailyMutation?.id === 'NO_HEAL') {
                                addLog('【回復禁止】今日の変異ルールにより回復薬は封印されている！');
                                return;
                              }
                              const curHp = Number(hunter.hp) || 0;
                              const maxHp = Math.max(1, Number(hunter.maxHp) || 1);
                              const rawPower =
                                Number(item.effectPower) ||
                                (item.id === 'item_leaf' || item.name.includes('せかいじゅ')
                                  ? maxHp
                                  : item.id === 'item_elixir' || item.name.includes('特効薬')
                                  ? 400
                                  : item.id === 'item_great_herb' || item.name.includes('上やくそう')
                                  ? 180
                                  : item.name.includes('グレート')
                                  ? 120
                                  : 60);
                              const nextHp = Math.min(maxHp, curHp + rawPower);
                              const healedAmount = Math.max(0, nextHp - curHp);
                              const displayHeal = healedAmount > 0 ? healedAmount : rawPower;
                              const curesAll = item.id === 'item_elixir' || item.id === 'item_leaf' || item.name.includes('せかいじゅ') || item.name.includes('特効薬') || item.name.includes('エリクサー');
                              if (curesAll) {
                                setHunterStatus(null);
                                setHunterStatuses([]);
                                setHunterAtkDebuff(null);
                                setHunterDefDebuff(null);
                                setHunterSkillSealTurns(0);
                              }
                              onUpdateHunter({
                                hp: nextHp,
                                inventory: updatedInv,
                                ...(curesAll ? { status: null, activeStatuses: [] } : {}),
                              });
                              sound.playMagic('heal');
                              pushHunterPopup(`+${displayHeal.toLocaleString()}`, 'text-emerald-300', item.name);
                              setLastHunterDmg({ amount: displayHeal, isHeal: true, label: item.name });
                              addLog(`${item.name} を使用した！ HPが ${displayHeal.toLocaleString()} 回復！${curesAll ? ' すべての状態異常・デバフも浄化された！' : ''}`);
                            } else if (item.id === 'item_steak' || item.name.includes('こんがり肉')) {
                              const nextMp = Math.min(hunter.maxMp, (Number(hunter.mp) || 0) + 30);
                              onUpdateHunter({ mp: nextMp, inventory: updatedInv });
                              sound.playMagic('heal');
                              pushHunterPopup(`+30 MP`, 'text-cyan-300', 'こんがり肉');
                              addLog(`こんがり肉を食べた！ MPが 30 回復した！`);
                            } else if (item.id === 'item_flash_bomb' || item.name.includes('閃光玉')) {
                              setIsBlinded(2);
                              onUpdateHunter({ inventory: updatedInv });
                              sound.playMagic('thunder');
                              addLog(`閃光玉を投げた！ まばゆい光でモンスターの目が眩んだ！`);
                            } else if (item.type === 'BUFF') {
                              const nextMp = Math.min(hunter.maxMp, (Number(hunter.mp) || 0) + 25);
                              onUpdateHunter({ mp: nextMp, inventory: updatedInv });
                              sound.playMagic('heal');
                              pushHunterPopup(`+25 MP`, 'text-cyan-300', item.name);
                              addLog(`${item.name} を使用した！ MPが 25 回復した！`);
                            } else {
                              onUpdateHunter({ inventory: updatedInv });
                              addLog(`${item.name} を使用した！`);
                            }
                            setActionMenu('MAIN');
                            executeTurnEnd(enemy.hp, enemy.parts || []);
                          }}
                          className="p-2 bg-slate-800 hover:bg-slate-700 disabled:opacity-40 rounded border border-slate-700 flex items-center justify-between text-xs text-left"
                        >
                          <div>
                            <div className="font-medium text-slate-200">{item.name}</div>
                            <div className="text-[10px] text-slate-400">{item.description}</div>
                          </div>
                          <span className="font-mono text-amber-400 font-bold shrink-0 ml-2">×{item.count}</span>
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </>
            )}

            {/* Victory & Carve Phase with EXP Bar & Level Up Visualizer */}
            {battlePhase === 'CARVING' && (
              <div className="text-center py-4 space-y-4">
                <div className="inline-block px-3 py-1 bg-amber-500/20 text-amber-300 font-bold text-sm rounded border border-amber-500/40">
                  QUEST COMPLETE · 討伐成功！
                </div>

                {/* Level Up Banner if hunter leveled up */}
                {levelUpData && (
                  <div className="p-3 bg-gradient-to-r from-amber-950/80 via-yellow-950/80 to-amber-950/80 border border-amber-400 rounded-xl space-y-1.5 animate-fadeIn">
                    <div className="flex items-center justify-center gap-1.5 text-amber-300 font-black text-sm">
                      <Sparkles className="w-4 h-4 text-amber-400 animate-spin" />
                      <span>LEVEL UP！ Lv.{levelUpData.previousLevel} → Lv.{levelUpData.newLevel}</span>
                    </div>
                    <div className="grid grid-cols-5 gap-1 text-[10px] font-mono text-center">
                      <div className="bg-slate-900/80 p-1 rounded border border-slate-800">
                        <div className="text-slate-400">ATK</div>
                        <div className="text-red-400 font-bold">+{levelUpData.statGains.atk}</div>
                      </div>
                      <div className="bg-slate-900/80 p-1 rounded border border-slate-800">
                        <div className="text-slate-400">DEF</div>
                        <div className="text-blue-400 font-bold">+{levelUpData.statGains.def}</div>
                      </div>
                      <div className="bg-slate-900/80 p-1 rounded border border-slate-800">
                        <div className="text-slate-400">SPD</div>
                        <div className="text-emerald-400 font-bold">+{levelUpData.statGains.spd}</div>
                      </div>
                      <div className="bg-slate-900/80 p-1 rounded border border-slate-800">
                        <div className="text-slate-400">HP</div>
                        <div className="text-emerald-400 font-bold">+{levelUpData.statGains.hp}</div>
                      </div>
                      <div className="bg-slate-900/80 p-1 rounded border border-slate-800">
                        <div className="text-slate-400">MP</div>
                        <div className="text-cyan-400 font-bold">+{levelUpData.statGains.mp}</div>
                      </div>
                    </div>
                    <div className="text-[10px] text-amber-200">
                      ※ HP・MPが完全全快！{levelUpData.jobName && levelUpData.newJobHr ? `（${levelUpData.jobName} 職業HR ${levelUpData.newJobHr}）` : ''}
                    </div>
                  </div>
                )}

                {/* EXP Visualizer */}
                <div className="space-y-1 text-left">
                  <div className="flex justify-between text-xs font-mono text-slate-300 px-1">
                    <span>獲得経験値: <strong className="text-cyan-300 font-bold">+{earnedExp} EXP</strong></span>
                    <span className="text-slate-400">狩人ランク: HR {hunter.hr}</span>
                  </div>
                  <ExpBar level={hunter.level} exp={hunter.exp} maxExp={hunter.maxExp} />
                </div>

                <p className="text-xs text-emerald-300 font-bold">
                  {enemy.name} の素材を自動で剥ぎ取りました！
                </p>

                {droppedHeart && (
                  <div className="bg-rose-950/50 p-3.5 rounded-xl text-left border border-rose-400/70 space-y-1">
                    <div className="text-[11px] font-black text-rose-200 flex items-center gap-1.5">
                      <span className="material-symbols-outlined text-base text-rose-400">favorite</span>
                      <span>モンスターの心 ドロップ！</span>
                    </div>
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className="font-black text-white">{droppedHeart.monsterName}の心</span>
                      <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-black/50 text-amber-300 border border-amber-400/40">
                        {droppedHeart.rarity === 'INFINITY' ? 'INF' : droppedHeart.rarity}
                      </span>
                    </div>
                    <div className="text-[11px] font-mono text-amber-200">{formatMonsterHeartBonuses(droppedHeart)}</div>
                  </div>
                )}

                {carvedLoot.length > 0 && (
                  <div className="bg-slate-950 p-3.5 rounded-xl text-left border border-amber-500/40 space-y-1.5">
                    <div className="text-[11px] font-bold text-amber-300">自動剥ぎ取り・部位破壊 獲得素材:</div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                      {carvedLoot.map((item, idx) => (
                        <div key={idx} className="text-xs text-slate-100 font-mono bg-slate-900 border border-slate-800 rounded px-2.5 py-1.5 flex items-center justify-between">
                          <span className="truncate">{item.name}</span>
                          <span className="text-amber-300 font-black ml-2">×{item.count}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                <div className="flex flex-col sm:flex-row gap-2">
                  {!isRaidMode && !dungeonRunProgress && onRematch && (
                    <button
                      type="button"
                      onClick={handleRematchClick}
                      className="flex-1 py-2.5 bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-400 hover:to-teal-400 text-slate-950 font-black text-xs rounded-lg transition-colors shadow flex items-center justify-center gap-1.5"
                    >
                      <span className="material-symbols-outlined text-base">replay</span>
                      <span>同じモンスターと再戦</span>
                    </button>
                  )}
                  <button
                    onClick={handleCompleteBattle}
                    className="flex-1 py-2.5 bg-amber-400 hover:bg-amber-300 text-slate-950 font-black text-xs rounded-lg transition-colors shadow"
                  >
                    {isRaidMode
                      ? 'レイド画面へ戻って報酬を受け取る！'
                      : dungeonRunProgress && dungeonFloor && dungeonFloor < dungeonRunProgress.endFloor
                      ? `次の階層へ進む (${dungeonRunProgress.mode === 'DANGER' ? '危' : dungeonRunProgress.mode === 'URA' ? '裏' : ''}${dungeonFloor + 1}F)`
                      : dungeonRunProgress && dungeonFloor === dungeonRunProgress.endFloor
                      ? '10階層突破ランダム報酬を受け取る！'
                      : returnLabel || '素材を受け取って酒場へ帰還する'}
                  </button>
                  {dungeonRunProgress && dungeonFloor && dungeonFloor < dungeonRunProgress.endFloor && onRetreatDungeon && (
                    <button
                      onClick={onRetreatDungeon}
                      className="px-4 py-2.5 bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold text-xs rounded-lg border border-slate-700"
                    >
                      ここで帰還
                    </button>
                  )}
                </div>
              </div>
            )}

            {/* Scout Success with EXP Bar */}
            {battlePhase === 'SCOUT_SUCCESS' && scoutedMonster && (
              <div className="text-center py-4 space-y-4">
                <div className="inline-block px-3 py-1 bg-emerald-500/20 text-emerald-300 font-bold text-sm rounded border border-emerald-500/40">
                  SCOUT SUCCESS · スカウト成功！
                </div>

                {/* EXP Visualizer */}
                <div className="space-y-1 text-left">
                  <div className="flex justify-between text-xs font-mono text-slate-300 px-1">
                    <span>スカウト獲得経験値: <strong className="text-cyan-300 font-bold">+{earnedExp} EXP</strong></span>
                  </div>
                  <ExpBar level={hunter.level} exp={hunter.exp} maxExp={hunter.maxExp} />
                </div>

                <div className="flex items-center justify-center gap-3">
                  <VisualBadge
                    type="monster"
                    name={scoutedMonster.name}
                    element={scoutedMonster.element}
                    rarity={scoutedMonster.rarity}
                    size="md"
                  />
                  <div className="text-left">
                    <div className="text-sm font-bold text-slate-100">{scoutedMonster.name}</div>
                    <div className="text-xs text-emerald-400 font-medium">オトモ魔物に加わりました！</div>
                  </div>
                </div>

                <button
                  onClick={handleCompleteBattle}
                  className="w-full py-2.5 bg-amber-400 hover:bg-amber-300 text-slate-950 font-bold text-xs rounded-lg transition-colors"
                >
                  {dungeonRunProgress && dungeonFloor && dungeonFloor < dungeonRunProgress.endFloor
                    ? `仲間を加えて次の階層へ (${dungeonRunProgress.mode === 'URA' ? '裏' : ''}${dungeonFloor + 1}F)`
                    : '仲間と酒場へ帰還する'}
                </button>
              </div>
            )}

            {/* Game Over */}
            {battlePhase === 'GAMEOVER' && (
              <div className="text-center py-4 space-y-3">
                <div className="text-red-400 font-bold text-sm">力尽きてしまった……</div>
                <div className="flex flex-wrap items-center justify-center gap-2">
                  {!isRaidMode && !dungeonRunProgress && onRematch && (
                    <button
                      type="button"
                      onClick={handleRematchClick}
                      className="px-4 py-2 bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs rounded-lg font-black flex items-center gap-1"
                    >
                      <span className="material-symbols-outlined text-base">replay</span>
                      <span>同じモンスターと再戦</span>
                    </button>
                  )}
                  <button
                    onClick={handleCompleteBattle}
                    className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs rounded-lg font-bold"
                  >
                    {isRaidMode ? 'レイド画面へ戻る' : returnLabel || '酒場へ戻る'}
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Battle Log Box */}
      <div className="bg-slate-950 border border-slate-800 rounded-xl p-3 font-mono text-xs space-y-1">
        <div className="text-[10px] text-slate-500 font-sans font-semibold">戦況記録 (Battle Log)</div>
        <div className="h-24 overflow-y-auto space-y-1 pr-2">
          {battleLogs.map((log, idx) => (
            <div key={idx} className={idx === 0 ? 'text-amber-300 font-bold' : 'text-slate-400'}>
              › {log}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
