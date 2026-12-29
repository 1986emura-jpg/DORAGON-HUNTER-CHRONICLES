import React, { useState, useEffect, useMemo } from 'react';
import { Shield, Sword, ArrowUpCircle, Sparkles, Check, Layers, ChevronRight, GripVertical, Combine, RefreshCw, Coins } from 'lucide-react';
import { HunterState, Weapon, Armor, Skill, Monster, TacticMode, UniqueSkill, Rarity, LoadoutPreset } from '../types/game';
import { VisualBadge } from './VisualBadge';
import { SwordVisual } from './SwordVisual';
import { ExpBar } from './ExpBar';
import { SynthesisView } from './SynthesisView';
import { MonsterEquipModal } from './MonsterEquipModal';
import { GoldCoinIcon, DragonGemIcon } from './CurrencyHud';
import { getEffectiveHunterStats, getJobById } from '../data/jobsData';
import { rollRandomUniqueSkill } from '../data/uniqueSkillsData';
import { WEAPON_MAX_LEVEL, getWeaponUpgradeGoldCost } from '../data/weaponsData';
import { ARMOR_MAX_LEVEL } from '../data/armorsData';
import { formatAccessoryEffects } from '../data/accessoriesData';
import { SECRET_AURAS, getUnlockedAurasForHunter } from '../data/extraSystemsData';
import {
  MAX_EQUIPPED_MONSTER_HEARTS,
  formatMonsterHeartBonuses,
  getEquippedMonsterHearts,
  getMonsterHeartRarityScore,
} from '../utils/monsterHearts';
import { sound } from '../utils/audio';

const SKILL_MAX_LEVEL = 100;

const RARITY_ORDER: Record<Rarity, number> = {
  N: 1, UC: 2, R: 3, SR: 4, SSR: 5, UR: 6, LR: 7, SEC: 8, GOD: 9, 'GOD+': 10, EARTH: 11, UNIVERSE: 12, ULTIMATE: 13, ETR: 14, GXR: 15, EX: 16, INFINITY: 17, 'INF+': 18, SUSHI: 19,
};

type EquipSortMode = 'OBTAINED' | 'RARITY' | 'STAT' | 'LEVEL' | 'COUNT';

function getWeaponSellPrice(w: Weapon): number {
  const rScore = RARITY_ORDER[w.rarity] || 1;
  const baseCost = Number(w.cost) > 0 ? Math.floor(Number(w.cost) * 0.45) : rScore * rScore * 200;
  return Math.max(80, baseCost + rScore * 120 + (Math.max(1, w.level) - 1) * 60 + (w.limitBreak || 0) * 400);
}

function getArmorSellPrice(a: Armor): number {
  const rScore = RARITY_ORDER[a.rarity] || 1;
  const baseCost = Number(a.cost) > 0 ? Math.floor(Number(a.cost) * 0.45) : rScore * rScore * 200;
  return Math.max(80, baseCost + rScore * 120 + (Math.max(1, a.level) - 1) * 60 + (a.limitBreak || 0) * 400);
}

function getEquipStackKey(item: { name: string; rarity: Rarity; level: number; limitBreak: number; isSynthesized?: boolean }): string {
  return `${item.name}__${item.rarity}__${item.level}__${item.limitBreak || 0}__${item.isSynthesized ? '1' : '0'}`;
}

export type LoadoutTab = 'EQUIP' | 'ACCESSORY' | 'HEARTS' | 'SYNTHESIS' | 'SKILLS' | 'UNIQUE_SKILLS' | 'PARTY' | 'UPGRADE_WEAPON' | 'UPGRADE_ARMOR' | 'UPGRADE_SKILL';

interface LoadoutViewProps {
  hunter: HunterState;
  onUpdateHunter: (updated: Partial<HunterState>) => void;
  initialTab?: LoadoutTab;
  sessionToken?: string | null;
  onSyncServerState?: (nextState: HunterState) => void;
  onUniqueSkillRevealed?: (skill: UniqueSkill) => void;
}

type DragPayload = { kind: 'WEAPON'; id: string } | { kind: 'ARMOR'; id: string };

export const LoadoutView: React.FC<LoadoutViewProps> = ({ hunter, onUpdateHunter, initialTab, sessionToken, onSyncServerState, onUniqueSkillRevealed }) => {
  const [activeTab, setActiveTab] = useState<LoadoutTab>(initialTab || 'EQUIP');
  useEffect(() => {
    if (initialTab) setActiveTab(initialTab);
  }, [initialTab]);
  const [selectedWeaponId, setSelectedWeaponId] = useState<string>(hunter.equippedWeapon.id);
  const [selectedArmorId, setSelectedArmorId] = useState<string>(hunter.equippedArmor.id);
  const [selectedSkillId, setSelectedSkillId] = useState<string>(hunter.equippedSkills[0]?.id || hunter.ownedSkills[0]?.id || '');
  const [notification, setNotification] = useState<string | null>(null);
  const [dragging, setDragging] = useState<DragPayload | null>(null);
  const [overSlot, setOverSlot] = useState<'WEAPON' | 'SUB_WEAPON' | 'ARMOR' | null>(null);
  const [equipModalMonster, setEquipModalMonster] = useState<Monster | null>(null);
  const [rerollConfirm, setRerollConfirm] = useState(false);
  const [rerolling, setRerolling] = useState(false);
  const [equipSort, setEquipSort] = useState<EquipSortMode>('RARITY');
  const [stackDuplicates, setStackDuplicates] = useState<boolean>(true);
  const [confirmBulkSell, setConfirmBulkSell] = useState<'WEAPON' | 'ARMOR' | null>(null);

  const selectedWeapon = hunter.ownedWeapons.find(w => w.id === selectedWeaponId) || hunter.equippedWeapon;
  const selectedArmor = hunter.ownedArmors.find(a => a.id === selectedArmorId) || hunter.equippedArmor;
  const selectedSkill = hunter.ownedSkills.find(s => s.id === selectedSkillId) || hunter.equippedSkills[0] || hunter.ownedSkills[0] || null;

  const notify = (msg: string) => {
    setNotification(msg);
    setTimeout(() => setNotification(prev => (prev === msg ? null : prev)), 3500);
  };

  const activeJob = getJobById(hunter.currentJobId);
  const eff = getEffectiveHunterStats(hunter);
  const totalAtk = eff.atk;
  const totalDef = eff.def;
  const totalSpd = eff.spd;

  const handleEquipWeapon = (weapon: Weapon) => {
    // If a companion monster holds this weapon, move it safely to the hunter
    const nextMonsters = hunter.recruitedMonsters.map(m =>
      m.equippedWeapon?.id === weapon.id ? { ...m, equippedWeapon: null } : m
    );
    const clearSub = hunter.subWeapon?.id === weapon.id ? { subWeapon: null } : {};
    sound.playSlash(false);
    onUpdateHunter({ equippedWeapon: weapon, recruitedMonsters: nextMonsters, ...clearSub });
    setSelectedWeaponId(weapon.id);
    notify(`「${weapon.name}」をドロップして装備しました！ (ATK+${weapon.atk})`);
  };

  const handleEquipSubWeapon = (weapon: Weapon) => {
    if (!activeJob.dualWield) {
      notify('二刀流は特級職「魔人」でのみ可能です！');
      return;
    }
    if (weapon.id === hunter.equippedWeapon.id) {
      notify('メイン武器と同じ1本はサブに装備できません！');
      return;
    }
    const nextMonsters = hunter.recruitedMonsters.map(m =>
      m.equippedWeapon?.id === weapon.id ? { ...m, equippedWeapon: null } : m
    );
    sound.playSlash(true);
    onUpdateHunter({ subWeapon: weapon, recruitedMonsters: nextMonsters });
    notify(`二刀流サブ武器に「${weapon.name}」を装備しました！ (ATK+${weapon.atk})`);
  };

  const handleEquipArmor = (armor: Armor) => {
    const nextMonsters = hunter.recruitedMonsters.map(m =>
      m.equippedArmor?.id === armor.id ? { ...m, equippedArmor: null } : m
    );
    sound.playMagic('heal');
    onUpdateHunter({ equippedArmor: armor, recruitedMonsters: nextMonsters });
    setSelectedArmorId(armor.id);
    notify(`「${armor.name}」をドロップして装備しました！ (DEF+${armor.def})`);
  };

  const handleDropOnSlot = (slot: 'WEAPON' | 'SUB_WEAPON' | 'ARMOR', e: React.DragEvent) => {
    e.preventDefault();
    setOverSlot(null);
    let payload: DragPayload | null = dragging;
    if (!payload) {
      try {
        payload = JSON.parse(e.dataTransfer.getData('application/json'));
      } catch {
        payload = null;
      }
    }
    setDragging(null);
    if (!payload) return;

    if (slot === 'WEAPON') {
      if (payload.kind !== 'WEAPON') {
        notify('武器スロットには武器のみドラッグ＆ドロップできます！');
        return;
      }
      const w = hunter.ownedWeapons.find(x => x.id === payload!.id);
      if (w) handleEquipWeapon(w);
    } else if (slot === 'SUB_WEAPON') {
      if (payload.kind !== 'WEAPON') {
        notify('サブ武器スロットには武器のみドラッグ＆ドロップできます！');
        return;
      }
      const w = hunter.ownedWeapons.find(x => x.id === payload!.id);
      if (w) handleEquipSubWeapon(w);
    } else {
      if (payload.kind !== 'ARMOR') {
        notify('防具スロットには防具のみドラッグ＆ドロップできます！');
        return;
      }
      const a = hunter.ownedArmors.find(x => x.id === payload!.id);
      if (a) handleEquipArmor(a);
    }
  };

  const handleToggleSkill = (skill: Skill) => {
    sound.playClick();
    const isEquipped = hunter.equippedSkills.some(s => s.id === skill.id);
    let newSkills = [...hunter.equippedSkills];
    if (isEquipped) {
      newSkills = newSkills.filter(s => s.id !== skill.id);
      notify(`「${skill.name}」をスロットから外しました。`);
    } else {
      if (newSkills.length >= 4) newSkills.shift();
      newSkills.push(skill);
      notify(`「${skill.name}」を技スロットにセットしました！ (${newSkills.length}/4)`);
    }
    onUpdateHunter({ equippedSkills: newSkills });
  };

  const handleTogglePartyMonster = (monsterId: string) => {
    sound.playClick();
    const isActive = hunter.activePartyIds.includes(monsterId);
    let newParty = [...hunter.activePartyIds];
    if (isActive) {
      newParty = newParty.filter(id => id !== monsterId);
      notify(`オトモ魔物を待機させました。(${newParty.length}/3)`);
    } else {
      if (newParty.length >= 3) newParty[2] = monsterId;
      else newParty.push(monsterId);
      notify(`オトモ魔物を出撃枠に編成しました！ (${newParty.length}/3)`);
    }
    onUpdateHunter({ activePartyIds: newParty });
  };

  const handleLevelUpWeapon = (weapon: Weapon) => {
    if (weapon.level >= WEAPON_MAX_LEVEL) {
      return notify(`すでに最大レベル（Lv.${WEAPON_MAX_LEVEL}）に到達しています！`);
    }
    const cost = getWeaponUpgradeGoldCost(weapon.rarity, weapon.level);
    const upgradeOre = hunter.inventory.find(i => i.type === 'UPGRADE_MAT' && i.count > 0);
    if (hunter.gold < cost) return notify(`所持金が不足しています（必要: ${cost.toLocaleString()} G）！`);
    if (!upgradeOre) return notify('強化素材（強化鉄鉱石または鎧玉）がありません！');

    sound.playSlash(true);
    const updatedInv = hunter.inventory.map(i =>
      i.id === upgradeOre.id ? { ...i, count: i.count - 1 } : i
    );
    const newAtk = weapon.atk + Math.max(3, Math.floor(weapon.atk * 0.06));
    const updatedWeapon = { ...weapon, level: weapon.level + 1, maxLevel: WEAPON_MAX_LEVEL, atk: newAtk };
    const updatedOwned = hunter.ownedWeapons.map(w => w.id === weapon.id ? updatedWeapon : w);
    onUpdateHunter({
      gold: hunter.gold - cost,
      inventory: updatedInv,
      ownedWeapons: updatedOwned,
      equippedWeapon: hunter.equippedWeapon.id === weapon.id ? updatedWeapon : hunter.equippedWeapon,
      subWeapon: hunter.subWeapon?.id === weapon.id ? updatedWeapon : hunter.subWeapon,
    });
    notify(`「${weapon.name}」が Lv.${updatedWeapon.level}/${WEAPON_MAX_LEVEL} に強化！（ATK ${newAtk}）`);
  };

  const handleLimitBreakWeapon = (weapon: Weapon) => {
    if (weapon.limitBreak >= 5) return notify('すでに最大5凸（完凸）です！');
    const limitCrystal = hunter.inventory.find(i => i.type === 'LIMIT_MAT' && i.count > 0);
    const cost = (weapon.limitBreak + 1) * 500;
    if (hunter.gold < cost || !limitCrystal) return notify('所持金または限界突破素材が不足しています！');

    sound.playFanfare();
    const updatedInv = hunter.inventory.map(i =>
      i.id === limitCrystal.id ? { ...i, count: i.count - 1 } : i
    );
    const updatedWeapon = {
      ...weapon,
      limitBreak: weapon.limitBreak + 1,
      atk: Math.floor(weapon.atk * 1.25),
      spd: weapon.spd + 3,
    };
    const updatedOwned = hunter.ownedWeapons.map(w => w.id === weapon.id ? updatedWeapon : w);
    onUpdateHunter({
      gold: hunter.gold - cost,
      inventory: updatedInv,
      ownedWeapons: updatedOwned,
      equippedWeapon: hunter.equippedWeapon.id === weapon.id ? updatedWeapon : hunter.equippedWeapon,
    });
    notify(`大成功！「${weapon.name}」が ${updatedWeapon.limitBreak}凸 に限界突破！`);
  };

  const handleLevelUpArmor = (armor: Armor) => {
    if (armor.level >= ARMOR_MAX_LEVEL) {
      return notify(`すでに最大レベル（Lv.${ARMOR_MAX_LEVEL}）に到達しています！`);
    }
    const cost = armor.level * 100;
    const upgradeOre = hunter.inventory.find(i => i.type === 'UPGRADE_MAT' && i.count > 0);
    if (hunter.gold < cost || !upgradeOre) return notify('所持金または強化素材（鎧玉）が不足しています！');

    sound.playMagic('heal');
    const updatedInv = hunter.inventory.map(i =>
      i.id === upgradeOre.id ? { ...i, count: i.count - 1 } : i
    );
    const updatedArmor = {
      ...armor,
      level: Math.min(ARMOR_MAX_LEVEL, armor.level + 1),
      maxLevel: ARMOR_MAX_LEVEL,
      def: armor.def + Math.max(3, Math.floor(armor.def * 0.1)),
    };
    const updatedOwned = hunter.ownedArmors.map(a => a.id === armor.id ? updatedArmor : a);
    onUpdateHunter({
      gold: hunter.gold - cost,
      inventory: updatedInv,
      ownedArmors: updatedOwned,
      equippedArmor: hunter.equippedArmor.id === armor.id ? updatedArmor : hunter.equippedArmor,
    });
    notify(`「${armor.name}」が Lv.${updatedArmor.level}/${ARMOR_MAX_LEVEL} に強化！（DEF ${updatedArmor.def}）`);
  };

  const handleLimitBreakArmor = (armor: Armor) => {
    if (armor.limitBreak >= 5) return notify('すでに最大5凸（完凸）です！');
    const limitCrystal = hunter.inventory.find(i => i.type === 'LIMIT_MAT' && i.count > 0);
    const cost = (armor.limitBreak + 1) * 500;
    if (hunter.gold < cost || !limitCrystal) return notify('所持金または限界突破素材が不足しています！');

    sound.playFanfare();
    const updatedInv = hunter.inventory.map(i =>
      i.id === limitCrystal.id ? { ...i, count: i.count - 1 } : i
    );
    const updatedArmor = {
      ...armor,
      limitBreak: armor.limitBreak + 1,
      def: Math.floor(armor.def * 1.25),
      spd: armor.spd + 2,
    };
    const updatedOwned = hunter.ownedArmors.map(a => a.id === armor.id ? updatedArmor : a);
    onUpdateHunter({
      gold: hunter.gold - cost,
      inventory: updatedInv,
      ownedArmors: updatedOwned,
      equippedArmor: hunter.equippedArmor.id === armor.id ? updatedArmor : hunter.equippedArmor,
    });
    notify(`大成功！「${armor.name}」が ${updatedArmor.limitBreak}凸 に限界突破！`);
  };

  const handleLimitBreakSkill = (skill: Skill) => {
    if (skill.limitBreak >= 5) return notify('すでに最大5凸（完凸）です！');
    const limitCrystal = hunter.inventory.find(i => i.type === 'LIMIT_MAT' && i.count > 0);
    const cost = (skill.limitBreak + 1) * 600;
    if (hunter.gold < cost || !limitCrystal) return notify('所持金または限界突破素材が不足しています！');

    sound.playFanfare();
    const updatedInv = hunter.inventory.map(i =>
      i.id === limitCrystal.id ? { ...i, count: i.count - 1 } : i
    );
    const updatedSkill = {
      ...skill,
      limitBreak: skill.limitBreak + 1,
      power: Math.floor(skill.power * 1.2),
      mpCost: Math.max(1, skill.mpCost - ((skill.limitBreak + 1) % 2 === 0 ? 1 : 0)),
    };
    onUpdateHunter({
      gold: hunter.gold - cost,
      inventory: updatedInv,
      ownedSkills: hunter.ownedSkills.map(s => s.id === skill.id ? updatedSkill : s),
      equippedSkills: hunter.equippedSkills.map(s => s.id === skill.id ? updatedSkill : s),
    });
    notify(`神技覚醒！「${skill.name}」が ${updatedSkill.limitBreak}凸 に到達！`);
  };

  const handleLevelUpSkill = (skill: Skill) => {
    const curLv = skill.level || 1;
    if (curLv >= SKILL_MAX_LEVEL) {
      return notify(`すでに最大レベル（Lv.${SKILL_MAX_LEVEL}）に到達しています！`);
    }
    const cost = curLv * 120;
    if (hunter.gold < cost) {
      return notify(`所持金が不足しています（必要: ${cost.toLocaleString()} G）！`);
    }
    sound.playMagic('heal');
    const nextLv = curLv + 1;
    const nextPower = skill.power > 0 ? skill.power + Math.max(2, Math.floor(skill.power * 0.04)) : 0;
    const updatedSkill: Skill = {
      ...skill,
      level: nextLv,
      power: nextPower,
    };
    onUpdateHunter({
      gold: hunter.gold - cost,
      ownedSkills: hunter.ownedSkills.map(s => s.id === skill.id ? updatedSkill : s),
      equippedSkills: hunter.equippedSkills.map(s => s.id === skill.id ? updatedSkill : s),
    });
    notify(`「${skill.name}」が Lv.${nextLv}/${SKILL_MAX_LEVEL} に強化！${nextPower > 0 ? `（威力 ${nextPower}）` : ''}`);
  };

  const isWeaponEquippedAnywhere = (weaponId: string) =>
    hunter.equippedWeapon.id === weaponId ||
    hunter.subWeapon?.id === weaponId ||
    hunter.recruitedMonsters.some(m => m.equippedWeapon?.id === weaponId);

  const isArmorEquippedAnywhere = (armorId: string) =>
    hunter.equippedArmor.id === armorId ||
    hunter.recruitedMonsters.some(m => m.equippedArmor?.id === armorId);

  const handleSellWeapon = (weaponId: string) => {
    const target = hunter.ownedWeapons.find(w => w.id === weaponId);
    if (!target) return;
    if (isWeaponEquippedAnywhere(weaponId)) {
      return notify('装備中の武器は売却できません。先に外してください。');
    }
    if (hunter.ownedWeapons.length <= 1) {
      return notify('最後の1本の武器は売却できません。');
    }
    const price = getWeaponSellPrice(target);
    sound.playClick();
    const nextOwned = hunter.ownedWeapons.filter(w => w.id !== weaponId);
    onUpdateHunter({
      gold: hunter.gold + price,
      ownedWeapons: nextOwned,
    });
    notify(`「${target.name}」を売却して +${price.toLocaleString()} G 獲得しました！`);
  };

  const handleSellArmor = (armorId: string) => {
    const target = hunter.ownedArmors.find(a => a.id === armorId);
    if (!target) return;
    if (isArmorEquippedAnywhere(armorId)) {
      return notify('装備中の防具は売却できません。先に外してください。');
    }
    if (hunter.ownedArmors.length <= 1) {
      return notify('最後の1着の防具は売却できません。');
    }
    const price = getArmorSellPrice(target);
    sound.playClick();
    const nextOwned = hunter.ownedArmors.filter(a => a.id !== armorId);
    onUpdateHunter({
      gold: hunter.gold + price,
      ownedArmors: nextOwned,
    });
    notify(`「${target.name}」を売却して +${price.toLocaleString()} G 獲得しました！`);
  };

  const weaponGroups = useMemo(() => {
    if (!stackDuplicates) {
      const list = hunter.ownedWeapons.map((w, idx) => ({
        key: w.id,
        rep: w,
        items: [w],
        idx,
      }));
      return list.sort((a, b) => {
        if (equipSort === 'RARITY') return (RARITY_ORDER[b.rep.rarity] || 0) - (RARITY_ORDER[a.rep.rarity] || 0) || b.rep.atk - a.rep.atk;
        if (equipSort === 'STAT') return b.rep.atk - a.rep.atk || (RARITY_ORDER[b.rep.rarity] || 0) - (RARITY_ORDER[a.rep.rarity] || 0);
        if (equipSort === 'LEVEL') return b.rep.level - a.rep.level || b.rep.atk - a.rep.atk;
        return a.idx - b.idx;
      });
    }
    const map = new Map<string, { key: string; rep: Weapon; items: Weapon[]; idx: number }>();
    hunter.ownedWeapons.forEach((w, idx) => {
      const k = getEquipStackKey(w);
      const ex = map.get(k);
      if (!ex) {
        map.set(k, { key: k, rep: w, items: [w], idx });
      } else {
        ex.items.push(w);
        if (!isWeaponEquippedAnywhere(ex.rep.id) && isWeaponEquippedAnywhere(w.id)) {
          ex.rep = w;
        }
      }
    });
    return [...map.values()].sort((a, b) => {
      if (equipSort === 'COUNT') return b.items.length - a.items.length || (RARITY_ORDER[b.rep.rarity] || 0) - (RARITY_ORDER[a.rep.rarity] || 0);
      if (equipSort === 'RARITY') return (RARITY_ORDER[b.rep.rarity] || 0) - (RARITY_ORDER[a.rep.rarity] || 0) || b.rep.atk - a.rep.atk;
      if (equipSort === 'STAT') return b.rep.atk - a.rep.atk || (RARITY_ORDER[b.rep.rarity] || 0) - (RARITY_ORDER[a.rep.rarity] || 0);
      if (equipSort === 'LEVEL') return b.rep.level - a.rep.level || b.rep.atk - a.rep.atk;
      return a.idx - b.idx;
    });
  }, [hunter.ownedWeapons, hunter.equippedWeapon.id, hunter.subWeapon?.id, hunter.recruitedMonsters, stackDuplicates, equipSort]);

  const armorGroups = useMemo(() => {
    if (!stackDuplicates) {
      const list = hunter.ownedArmors.map((a, idx) => ({
        key: a.id,
        rep: a,
        items: [a],
        idx,
      }));
      return list.sort((a, b) => {
        if (equipSort === 'RARITY') return (RARITY_ORDER[b.rep.rarity] || 0) - (RARITY_ORDER[a.rep.rarity] || 0) || b.rep.def - a.rep.def;
        if (equipSort === 'STAT') return b.rep.def - a.rep.def || (RARITY_ORDER[b.rep.rarity] || 0) - (RARITY_ORDER[a.rep.rarity] || 0);
        if (equipSort === 'LEVEL') return b.rep.level - a.rep.level || b.rep.def - a.rep.def;
        return a.idx - b.idx;
      });
    }
    const map = new Map<string, { key: string; rep: Armor; items: Armor[]; idx: number }>();
    hunter.ownedArmors.forEach((a, idx) => {
      const k = getEquipStackKey(a);
      const ex = map.get(k);
      if (!ex) {
        map.set(k, { key: k, rep: a, items: [a], idx });
      } else {
        ex.items.push(a);
        if (!isArmorEquippedAnywhere(ex.rep.id) && isArmorEquippedAnywhere(a.id)) {
          ex.rep = a;
        }
      }
    });
    return [...map.values()].sort((a, b) => {
      if (equipSort === 'COUNT') return b.items.length - a.items.length || (RARITY_ORDER[b.rep.rarity] || 0) - (RARITY_ORDER[a.rep.rarity] || 0);
      if (equipSort === 'RARITY') return (RARITY_ORDER[b.rep.rarity] || 0) - (RARITY_ORDER[a.rep.rarity] || 0) || b.rep.def - a.rep.def;
      if (equipSort === 'STAT') return b.rep.def - a.rep.def || (RARITY_ORDER[b.rep.rarity] || 0) - (RARITY_ORDER[a.rep.rarity] || 0);
      if (equipSort === 'LEVEL') return b.rep.level - a.rep.level || b.rep.def - a.rep.def;
      return a.idx - b.idx;
    });
  }, [hunter.ownedArmors, hunter.equippedArmor.id, hunter.recruitedMonsters, stackDuplicates, equipSort]);

  const duplicateWeaponSellInfo = useMemo(() => {
    const groups = new Map<string, Weapon[]>();
    for (const w of hunter.ownedWeapons) {
      const k = getEquipStackKey(w);
      const arr = groups.get(k) || [];
      arr.push(w);
      groups.set(k, arr);
    }
    const sellIds: string[] = [];
    let totalGold = 0;
    for (const arr of groups.values()) {
      if (arr.length <= 1) continue;
      // keep equipped ones and at least 1 total
      const unequipped = arr.filter(w => !isWeaponEquippedAnywhere(w.id));
      const keepCount = arr.length - unequipped.length > 0 ? 0 : 1;
      for (let i = keepCount; i < unequipped.length; i++) {
        sellIds.push(unequipped[i].id);
        totalGold += getWeaponSellPrice(unequipped[i]);
      }
    }
    return { sellIds, totalGold };
  }, [hunter.ownedWeapons, hunter.equippedWeapon.id, hunter.subWeapon?.id, hunter.recruitedMonsters]);

  const duplicateArmorSellInfo = useMemo(() => {
    const groups = new Map<string, Armor[]>();
    for (const a of hunter.ownedArmors) {
      const k = getEquipStackKey(a);
      const arr = groups.get(k) || [];
      arr.push(a);
      groups.set(k, arr);
    }
    const sellIds: string[] = [];
    let totalGold = 0;
    for (const arr of groups.values()) {
      if (arr.length <= 1) continue;
      const unequipped = arr.filter(a => !isArmorEquippedAnywhere(a.id));
      const keepCount = arr.length - unequipped.length > 0 ? 0 : 1;
      for (let i = keepCount; i < unequipped.length; i++) {
        sellIds.push(unequipped[i].id);
        totalGold += getArmorSellPrice(unequipped[i]);
      }
    }
    return { sellIds, totalGold };
  }, [hunter.ownedArmors, hunter.equippedArmor.id, hunter.recruitedMonsters]);

  const handleBulkSellDuplicateWeapons = () => {
    if (duplicateWeaponSellInfo.sellIds.length === 0) return;
    const idSet = new Set(duplicateWeaponSellInfo.sellIds);
    sound.playFanfare();
    onUpdateHunter({
      gold: hunter.gold + duplicateWeaponSellInfo.totalGold,
      ownedWeapons: hunter.ownedWeapons.filter(w => !idSet.has(w.id)),
    });
    setConfirmBulkSell(null);
    notify(`被り武器 ${duplicateWeaponSellInfo.sellIds.length}本 を一括売却！ +${duplicateWeaponSellInfo.totalGold.toLocaleString()} G`);
  };

  const handleBulkSellDuplicateArmors = () => {
    if (duplicateArmorSellInfo.sellIds.length === 0) return;
    const idSet = new Set(duplicateArmorSellInfo.sellIds);
    sound.playFanfare();
    onUpdateHunter({
      gold: hunter.gold + duplicateArmorSellInfo.totalGold,
      ownedArmors: hunter.ownedArmors.filter(a => !idSet.has(a.id)),
    });
    setConfirmBulkSell(null);
    notify(`被り防具 ${duplicateArmorSellInfo.sellIds.length}着 を一括売却！ +${duplicateArmorSellInfo.totalGold.toLocaleString()} G`);
  };

  return (
    <div className="w-full max-w-6xl mx-auto px-4 py-6 space-y-6">
      {notification && (
        <div className="p-3 bg-amber-500/20 border border-amber-400 text-amber-200 text-xs rounded-xl shadow-lg flex items-center justify-between">
          <span>{notification}</span>
          <button onClick={() => setNotification(null)} className="text-amber-300 font-bold ml-2">× </button>
        </div>
      )}

      {/* Header & Stats Summary */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow-lg space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-800 pb-4">
          <div>
            <h1 className="text-xl font-bold text-slate-100 flex items-center gap-2 font-serif">
              <Layers className="w-5 h-5 text-amber-400" />
              <span>装備編成（D&D）＆ 同種合成・強化</span>
            </h1>
            <p className="text-xs text-slate-400 mt-1">
              武器・防具は右の一覧から装備スロットへ<strong className="text-amber-300">ドラッグ＆ドロップ</strong>して着脱します。
            </p>
          </div>
          <div className="flex items-center gap-2.5 text-xs font-mono">
            <div className="px-3 py-1.5 bg-slate-950 border border-amber-500/40 rounded-lg text-amber-300 font-bold flex items-center gap-1.5">
              <GoldCoinIcon className="w-4 h-4" />
              <span>{hunter.gold.toLocaleString()} G</span>
            </div>
            <div className="px-3 py-1.5 bg-slate-950 border border-cyan-500/40 rounded-lg text-cyan-300 font-bold flex items-center gap-1.5">
              <DragonGemIcon className="w-4 h-4" />
              <span>{hunter.gems.toLocaleString()}</span>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-[11px] font-mono">
          <span className="px-2.5 py-1 rounded-lg bg-slate-950 border border-slate-700 text-amber-300 font-bold flex items-center gap-1">
            <span className="material-symbols-outlined text-sm">{activeJob.iconSymbol}</span>
            <span>{activeJob.name} ({activeJob.tierLabel}) · 職業HR{hunter.jobHrs?.[activeJob.id] || 1}</span>
          </span>
          <span className="px-2.5 py-1 rounded-lg bg-indigo-950/60 border border-indigo-500/40 text-indigo-200 font-bold">
            個体値 {eff.hidden.ivGrade} · 会心 {eff.hidden.critRate}% · 回避 {eff.hidden.evasion}% · 2回行動 {eff.hidden.doubleAction}%
          </span>
          {activeJob.dualWield && (
            <span className="px-2.5 py-1 rounded-lg bg-amber-400 text-slate-950 font-black">
              二刀流解放中
            </span>
          )}
          <button
            type="button"
            onClick={() => { sound.playClick(); setActiveTab('UNIQUE_SKILLS'); }}
            className={`px-2.5 py-1 rounded-lg font-bold flex items-center gap-1.5 border transition-colors ${
              hunter.equippedUniqueSkill?.rarity === 'INFINITY'
                ? 'rarity-inf-badge'
                : hunter.equippedUniqueSkill
                ? 'bg-fuchsia-950/60 border-fuchsia-400/50 text-fuchsia-200 hover:border-fuchsia-300'
                : 'bg-slate-950 border-slate-700 text-slate-400 hover:text-slate-200'
            }`}
          >
            <Sparkles className="w-3 h-3" />
            <span>
              {hunter.equippedUniqueSkill
                ? `固有: ${hunter.equippedUniqueSkill.name} (${hunter.equippedUniqueSkill.rarity === 'INFINITY' ? 'INF' : hunter.equippedUniqueSkill.rarity})`
                : '固有スキル未装備'}
            </span>
          </button>
          {hunter.hasDragonOniAura && (
            <button
              type="button"
              onClick={() => { sound.playClick(); setActiveTab('UNIQUE_SKILLS'); }}
              className={`px-2.5 py-1 rounded-lg font-bold border text-[11px] transition-colors ${
                hunter.dragonOniAuraEnabled !== false
                  ? 'bg-rose-950/70 border-rose-400/70 text-rose-200'
                  : 'bg-slate-950 border-slate-700 text-slate-400'
              }`}
            >
              秘宝: 竜鬼神のオーラ {hunter.dragonOniAuraEnabled !== false ? 'ON' : 'OFF'}
            </button>
          )}
        </div>

        <div className="flex flex-row gap-3 overflow-x-auto pb-1 text-xs font-mono">
          <div className="min-w-[110px] flex-1 p-3 bg-slate-950 border border-slate-800 rounded-xl">
            <div className="text-slate-400 text-[10px]">HP</div>
            <div className="text-emerald-400 text-base font-bold tabular-nums">{hunter.hp}/{eff.maxHp}</div>
          </div>
          <div className="min-w-[110px] flex-1 p-3 bg-slate-950 border border-slate-800 rounded-xl">
            <div className="text-slate-400 text-[10px]">MP</div>
            <div className="text-blue-400 text-base font-bold tabular-nums">{hunter.mp}/{eff.maxMp}</div>
          </div>
          <div className="min-w-[120px] flex-1 p-3 bg-slate-950 border border-amber-900/50 rounded-xl">
            <div className="text-amber-400 text-[10px] font-bold">ATK</div>
            <div className="text-slate-100 text-base font-bold tabular-nums">{totalAtk}</div>
            <div className="text-[10px] text-slate-400">{hunter.baseAtk} + {hunter.equippedWeapon.atk}{hunter.subWeapon ? ` + ${hunter.subWeapon.atk}` : ''}</div>
          </div>
          <div className="min-w-[110px] flex-1 p-3 bg-slate-950 border border-cyan-900/50 rounded-xl">
            <div className="text-cyan-400 text-[10px] font-bold">DEF</div>
            <div className="text-slate-100 text-base font-bold tabular-nums">{totalDef}</div>
            <div className="text-[10px] text-slate-400">{hunter.baseDef} + {hunter.equippedArmor.def}</div>
          </div>
          <div className="min-w-[110px] flex-1 p-3 bg-slate-950 border border-purple-900/50 rounded-xl">
            <div className="text-purple-400 text-[10px] font-bold">SPD</div>
            <div className="text-slate-100 text-base font-bold tabular-nums">{totalSpd}</div>
            <div className="text-[10px] text-slate-400">職業補正込</div>
          </div>
        </div>

        <ExpBar level={hunter.level} exp={hunter.exp} maxExp={hunter.maxExp} />

        {/* Sub Tabs */}
        <div className="flex items-center gap-2 overflow-x-auto pt-2 border-t border-slate-800 text-xs">
          {[
            { id: 'EQUIP', label: '装備変更 (D&D)' },
            { id: 'ACCESSORY', label: `アクセ (${(hunter.ownedAccessories || []).length})` },
            { id: 'HEARTS', label: `心の装備 (${(hunter.equippedMonsterHeartIds || []).length}/${MAX_EQUIPPED_MONSTER_HEARTS})` },
            { id: 'SYNTHESIS', label: '同種合成 (×0.8)', icon: true },
            { id: 'SKILLS', label: `技編成 (${hunter.equippedSkills.length}/4)` },
            { id: 'UNIQUE_SKILLS', label: `固有スキル (${(hunter.ownedUniqueSkills || []).length})` },
            { id: 'PARTY', label: `オトモ (${hunter.activePartyIds.length}/3)` },
            { id: 'UPGRADE_WEAPON', label: '武器強化・凸' },
            { id: 'UPGRADE_ARMOR', label: '防具強化・凸' },
            { id: 'UPGRADE_SKILL', label: '技凸' },
          ].map(tab => (
            <button
              key={tab.id}
              onClick={() => { sound.playClick(); setActiveTab(tab.id as any); }}
              className={`px-3.5 py-2 rounded-lg font-bold whitespace-nowrap transition-colors flex items-center gap-1.5 ${
                activeTab === tab.id ? 'bg-amber-400 text-slate-950 shadow' : 'text-slate-400 hover:bg-slate-800'
              }`}
            >
              {tab.icon && <Combine className="w-3.5 h-3.5" />}
              <span>{tab.label}</span>
            </button>
          ))}
        </div>
      </div>

      {/* TAB 1: DRAG & DROP EQUIP */}
      {activeTab === 'EQUIP' && (() => {
        const presets = hunter.loadoutPresets || [];
        const savePreset = (slot: number) => {
          sound.playClick();
          const entry: LoadoutPreset = {
            slot,
            name: `マイセット${slot}`,
            weaponId: hunter.equippedWeapon.id,
            subWeaponId: hunter.subWeapon?.id || null,
            armorId: hunter.equippedArmor.id,
            accessoryId: hunter.equippedAccessory?.id || null,
            skillIds: hunter.equippedSkills.map(s => s.id),
            uniqueSkillId: hunter.equippedUniqueSkill?.id || null,
            activeAuraId: hunter.activeAuraId || null,
            activePartyIds: [...hunter.activePartyIds],
            savedAt: Date.now(),
          };
          const next = [...presets.filter(p => p.slot !== slot), entry].sort((a, b) => a.slot - b.slot);
          onUpdateHunter({ loadoutPresets: next });
          notify(`「マイセット${slot}」に現在の装備・技・オーラ・編成を保存しました！`);
        };
        const applyPreset = (slot: number) => {
          const p = presets.find(x => x.slot === slot);
          if (!p) return notify(`マイセット${slot}はまだ保存されていません。`);
          sound.playFanfare();
          const nextW = hunter.ownedWeapons.find(w => w.id === p.weaponId) || hunter.equippedWeapon;
          const nextSub = p.subWeaponId && activeJob.dualWield
            ? hunter.ownedWeapons.find(w => w.id === p.subWeaponId && w.id !== nextW.id) || null
            : null;
          const nextA = hunter.ownedArmors.find(a => a.id === p.armorId) || hunter.equippedArmor;
          const nextAcc = p.accessoryId
            ? (hunter.ownedAccessories || []).find(a => a.id === p.accessoryId) || null
            : null;
          const nextSkills = p.skillIds
            .map(id => hunter.ownedSkills.find(s => s.id === id))
            .filter((s): s is Skill => Boolean(s))
            .slice(0, 4);
          const nextUnique = p.uniqueSkillId
            ? (hunter.ownedUniqueSkills || []).find(u => u.id === p.uniqueSkillId) || null
            : hunter.equippedUniqueSkill || null;
          const nextParty = p.activePartyIds
            .filter(id => hunter.recruitedMonsters.some(m => m.id === id))
            .slice(0, 3);
          onUpdateHunter({
            equippedWeapon: nextW,
            subWeapon: nextSub,
            equippedArmor: nextA,
            equippedAccessory: nextAcc,
            equippedSkills: nextSkills.length > 0 ? nextSkills : hunter.equippedSkills,
            equippedUniqueSkill: nextUnique,
            activeAuraId: p.activeAuraId ?? hunter.activeAuraId,
            activePartyIds: nextParty.length > 0 ? nextParty : hunter.activePartyIds,
          });
          notify(`「マイセット${slot}」を一括適用しました！`);
        };

        return (
        <div className="space-y-4">
        {/* #28 MySet Loadout Presets Bar */}
        <div className="rounded-xl bg-slate-900/90 border border-[#c9a44c]/35 p-3 space-y-2">
          <div className="flex items-center justify-between text-[11px]">
            <span className="font-black text-[#f5df9e]">マイセット（最大5枠・ワンタップ切替）</span>
            <span className="text-slate-400">武器・防具・アクセ・技・オーラ・編成を保存</span>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
            {[1, 2, 3, 4, 5].map(slot => {
              const saved = presets.find(p => p.slot === slot);
              const wName = saved ? hunter.ownedWeapons.find(w => w.id === saved.weaponId)?.name : null;
              return (
                <div key={slot} className="rounded-lg bg-slate-950 border border-slate-800 p-2 space-y-1.5">
                  <div className="text-[11px] font-black text-amber-300 flex items-center justify-between">
                    <span>セット{slot}</span>
                    {saved && <span className="text-[9px] text-emerald-400">保存済</span>}
                  </div>
                  <div className="text-[10px] text-slate-400 truncate">{wName || '未登録'}</div>
                  <div className="grid grid-cols-2 gap-1">
                    <button
                      type="button"
                      onClick={() => savePreset(slot)}
                      className="py-1 rounded bg-slate-800 hover:bg-slate-700 text-[10px] font-bold text-slate-200"
                    >
                      保存
                    </button>
                    <button
                      type="button"
                      disabled={!saved}
                      onClick={() => applyPreset(slot)}
                      className={`py-1 rounded text-[10px] font-bold ${
                        saved ? 'bg-amber-500 hover:bg-amber-400 text-slate-950' : 'bg-slate-900 text-slate-600 cursor-not-allowed'
                      }`}
                    >
                      適用
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Drop Zones + Hero Sword Showcase (Left 5 cols) */}
          <div className="lg:col-span-5 space-y-4">
            {/* Weapon Drop Zone */}
            <div
              onDragOver={e => { e.preventDefault(); setOverSlot('WEAPON'); }}
              onDragLeave={() => setOverSlot(null)}
              onDrop={e => handleDropOnSlot('WEAPON', e)}
              className={`rounded-2xl p-5 border-2 border-dashed transition-all space-y-3 ${
                overSlot === 'WEAPON'
                  ? 'border-amber-400 bg-amber-500/15 scale-[1.01] shadow-xl shadow-amber-500/20'
                  : dragging?.kind === 'WEAPON'
                  ? 'border-amber-400/70 bg-amber-950/20'
                  : 'border-amber-900/60 bg-slate-900'
              }`}
            >
              <div className="flex items-center justify-between text-xs">
                <span className="font-bold text-amber-400 flex items-center gap-1.5">
                  <Sword className="w-4 h-4" />
                  <span>装備中の武器スロット</span>
                </span>
                <span className="text-[10px] text-amber-300/90 font-mono">ここにドロップで変更</span>
              </div>

              <div className="flex items-center gap-4 bg-slate-950/90 border border-slate-800 rounded-xl p-4">
                <div className="shrink-0">
                  <SwordVisual
                    weaponType={hunter.equippedWeapon.type}
                    weaponName={hunter.equippedWeapon.name}
                    element={hunter.equippedWeapon.element}
                    rarity={hunter.equippedWeapon.rarity}
                    size="lg"
                  />
                </div>
                <div className="min-w-0 flex-1 space-y-1">
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <span className="text-[10px] px-1.5 py-0.5 rounded bg-slate-800 text-amber-300 font-mono font-bold">
                      {hunter.equippedWeapon.rarity} · Lv.{hunter.equippedWeapon.level}
                    </span>
                    {hunter.equippedWeapon.limitBreak > 0 && (
                      <span className="text-[10px] px-1.5 py-0.5 rounded bg-amber-400 text-slate-950 font-black font-mono">
                        {hunter.equippedWeapon.limitBreak}凸
                      </span>
                    )}
                  </div>
                  <h3 className="text-base font-black text-slate-100 truncate">{hunter.equippedWeapon.name}</h3>
                  <div className="text-xs text-amber-400 font-mono font-bold">
                    ATK +{hunter.equippedWeapon.atk} · SPD {hunter.equippedWeapon.spd >= 0 ? `+${hunter.equippedWeapon.spd}` : hunter.equippedWeapon.spd}
                  </div>
                  <p className="text-[11px] text-slate-400 line-clamp-2">{hunter.equippedWeapon.description}</p>
                </div>
              </div>
            </div>

            {/* Dual Wield Sub Weapon Slot (特級職: 魔人) */}
            {activeJob.dualWield && (
              <div
                onDragOver={e => { e.preventDefault(); setOverSlot('SUB_WEAPON'); }}
                onDragLeave={() => setOverSlot(null)}
                onDrop={e => handleDropOnSlot('SUB_WEAPON', e)}
                className={`rounded-2xl p-5 border-2 border-dashed transition-all space-y-3 ${
                  overSlot === 'SUB_WEAPON'
                    ? 'border-fuchsia-400 bg-fuchsia-500/15 scale-[1.01] shadow-xl shadow-fuchsia-500/20'
                    : dragging?.kind === 'WEAPON'
                    ? 'border-fuchsia-400/70 bg-fuchsia-950/20'
                    : 'border-fuchsia-900/60 bg-slate-900'
                }`}
              >
                <div className="flex items-center justify-between text-xs">
                  <span className="font-bold text-fuchsia-300 flex items-center gap-1.5">
                    <Sword className="w-4 h-4" />
                    <span>二刀流・サブ武器スロット (魔人専用)</span>
                  </span>
                  {hunter.subWeapon ? (
                    <button
                      onClick={() => onUpdateHunter({ subWeapon: null })}
                      className="text-[10px] text-rose-300 hover:underline"
                    >
                      外す
                    </button>
                  ) : (
                    <span className="text-[10px] text-fuchsia-300/90 font-mono">ここにドロップで二刀流</span>
                  )}
                </div>

                {hunter.subWeapon ? (
                  <div className="flex items-center gap-4 bg-slate-950/90 border border-slate-800 rounded-xl p-4">
                    <div className="shrink-0">
                      <SwordVisual
                        weaponType={hunter.subWeapon.type}
                        weaponName={hunter.subWeapon.name}
                        element={hunter.subWeapon.element}
                        rarity={hunter.subWeapon.rarity}
                        size="md"
                      />
                    </div>
                    <div className="min-w-0 flex-1 space-y-1">
                      <div className="text-[10px] font-mono text-fuchsia-300 font-bold">
                        {hunter.subWeapon.rarity === 'INFINITY' ? 'INF' : hunter.subWeapon.rarity} · Lv.{hunter.subWeapon.level}
                      </div>
                      <h3 className="text-sm font-black text-slate-100 truncate">{hunter.subWeapon.name}</h3>
                      <div className="text-xs text-fuchsia-300 font-mono font-bold">
                        ATK +{hunter.subWeapon.atk} · SPD {hunter.subWeapon.spd >= 0 ? `+${hunter.subWeapon.spd}` : hunter.subWeapon.spd}
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="p-4 text-center text-xs text-slate-500 bg-slate-950/50 rounded-xl border border-slate-800">
                    サブ武器未装備 — 別の武器をドラッグ＆ドロップで二刀流発動！
                  </div>
                )}
              </div>
            )}

            {/* Armor Drop Zone */}
            <div
              onDragOver={e => { e.preventDefault(); setOverSlot('ARMOR'); }}
              onDragLeave={() => setOverSlot(null)}
              onDrop={e => handleDropOnSlot('ARMOR', e)}
              className={`rounded-2xl p-5 border-2 border-dashed transition-all space-y-3 ${
                overSlot === 'ARMOR'
                  ? 'border-cyan-400 bg-cyan-500/15 scale-[1.01] shadow-xl shadow-cyan-500/20'
                  : dragging?.kind === 'ARMOR'
                  ? 'border-cyan-400/70 bg-cyan-950/20'
                  : 'border-cyan-900/60 bg-slate-900'
              }`}
            >
              <div className="flex items-center justify-between text-xs">
                <span className="font-bold text-cyan-400 flex items-center gap-1.5">
                  <Shield className="w-4 h-4" />
                  <span>装備中の防具スロット</span>
                </span>
                <span className="text-[10px] text-cyan-300/90 font-mono">ここにドロップで変更</span>
              </div>

              <div className="flex items-center gap-4 bg-slate-950/90 border border-slate-800 rounded-xl p-4">
                <VisualBadge
                  type="armor"
                  name={hunter.equippedArmor.name}
                  rarity={hunter.equippedArmor.rarity}
                  limitBreak={hunter.equippedArmor.limitBreak}
                  size="lg"
                />
                <div className="min-w-0 flex-1 space-y-1">
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <span className="text-[10px] px-1.5 py-0.5 rounded bg-slate-800 text-cyan-300 font-mono font-bold">
                      {hunter.equippedArmor.rarity === 'INFINITY' ? 'INF' : hunter.equippedArmor.rarity} · Lv.{hunter.equippedArmor.level}
                    </span>
                    {hunter.equippedArmor.limitBreak > 0 && (
                      <span className="text-[10px] px-1.5 py-0.5 rounded bg-amber-400 text-slate-950 font-black font-mono">
                        {hunter.equippedArmor.limitBreak}凸
                      </span>
                    )}
                  </div>
                  <h3 className="text-base font-black text-slate-100 truncate">{hunter.equippedArmor.name}</h3>
                  <div className="text-xs text-cyan-400 font-mono font-bold">
                    DEF +{hunter.equippedArmor.def} · SPD {hunter.equippedArmor.spd >= 0 ? `+${hunter.equippedArmor.spd}` : hunter.equippedArmor.spd}
                  </div>
                  <p className="text-[11px] text-slate-400 line-clamp-2">{hunter.equippedArmor.setSkill}</p>
                </div>
              </div>
            </div>
          </div>

          {/* Draggable Owned Equipment Pool (Right 7 cols) */}
          <div className="lg:col-span-7 bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow-lg space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <h2 className="text-sm font-bold text-slate-100">所持武具一覧（ドラッグして左のスロットへ）</h2>
                <span className="text-[10px] text-slate-400">※同じ武具は自動でまとめて「×数」表示 · 簡単にゴールド売却可能</span>
              </div>
              <div className="flex flex-wrap items-center gap-2 text-[11px]">
                <select
                  value={equipSort}
                  onChange={e => { sound.playClick(); setEquipSort(e.target.value as EquipSortMode); }}
                  className="bg-slate-950 border border-slate-700 rounded-lg px-2.5 py-1.5 text-slate-200 font-bold focus:outline-none focus:border-amber-400"
                >
                  <option value="RARITY">レアリティ順</option>
                  <option value="OBTAINED">入手順</option>
                  <option value="STAT">性能順 (ATK/DEF)</option>
                  <option value="LEVEL">レベル順</option>
                  <option value="COUNT">所持数順</option>
                </select>
                <button
                  type="button"
                  onClick={() => { sound.playClick(); setStackDuplicates(v => !v); }}
                  className={`px-2.5 py-1.5 rounded-lg border font-bold transition-colors ${
                    stackDuplicates
                      ? 'bg-amber-400/20 border-amber-400/70 text-amber-200'
                      : 'bg-slate-950 border-slate-700 text-slate-400 hover:text-slate-200'
                  }`}
                >
                  まとめる: {stackDuplicates ? 'ON' : 'OFF'}
                </button>
              </div>
            </div>

            {/* Weapons */}
            <div className="space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="text-xs font-bold text-amber-400">
                  所持武器 ({hunter.ownedWeapons.length}本{stackDuplicates ? ` / ${weaponGroups.length}種表示` : ''})
                </div>
                {duplicateWeaponSellInfo.sellIds.length > 0 && (
                  confirmBulkSell === 'WEAPON' ? (
                    <div className="flex items-center gap-1.5 text-[10px]">
                      <button
                        type="button"
                        onClick={handleBulkSellDuplicateWeapons}
                        className="px-2.5 py-1 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-black"
                      >
                        確定: {duplicateWeaponSellInfo.sellIds.length}本を売却 (+{duplicateWeaponSellInfo.totalGold.toLocaleString()}G)
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmBulkSell(null)}
                        className="px-2 py-1 rounded-lg bg-slate-800 text-slate-300 font-bold"
                      >
                        戻る
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => { sound.playClick(); setConfirmBulkSell('WEAPON'); }}
                      className="px-2.5 py-1 rounded-lg bg-amber-950/60 border border-amber-500/50 hover:bg-amber-900/60 text-amber-200 text-[10px] font-bold flex items-center gap-1"
                    >
                      <Coins className="w-3 h-3" />
                      <span>被り一括売却 ({duplicateWeaponSellInfo.sellIds.length}本 / +{duplicateWeaponSellInfo.totalGold.toLocaleString()}G)</span>
                    </button>
                  )
                )}
              </div>
              <div className="flex flex-row gap-2.5 overflow-x-auto pb-2">
                {weaponGroups.map(group => {
                  const w = group.rep;
                  const count = group.items.length;
                  const isCurrent = hunter.equippedWeapon.id === w.id || hunter.subWeapon?.id === w.id;
                  const petOwner = hunter.recruitedMonsters.find(m => m.equippedWeapon?.id === w.id);
                  const sellCandidate = group.items.find(x => !isWeaponEquippedAnywhere(x.id)) || null;
                  const sellPrice = getWeaponSellPrice(w);
                  return (
                    <div
                      key={group.key}
                      draggable
                      onDragStart={e => {
                        const payload: DragPayload = { kind: 'WEAPON', id: w.id };
                        setDragging(payload);
                        e.dataTransfer.setData('application/json', JSON.stringify(payload));
                      }}
                      onDragEnd={() => { setDragging(null); setOverSlot(null); }}
                      onClick={() => setSelectedWeaponId(w.id)}
                      className={`relative min-w-[255px] shrink-0 p-2.5 rounded-xl border flex flex-col gap-2 select-none cursor-grab active:cursor-grabbing transition-all ${
                        isCurrent
                          ? 'bg-amber-950/40 border-amber-500'
                          : 'bg-slate-950 border-slate-800 hover:border-amber-500/50'
                      }`}
                    >
                      {count > 1 && (
                        <span className="absolute -top-2 -right-2 px-1.5 py-0.5 rounded-md bg-amber-400 text-slate-950 text-[10px] font-black font-mono shadow">
                          ×{count}
                        </span>
                      )}
                      <div className="flex items-center gap-2.5">
                        <GripVertical className="w-3.5 h-3.5 text-slate-500 shrink-0" />
                        <VisualBadge
                          type="weapon"
                          name={w.name}
                          rarity={w.rarity}
                          element={w.element}
                          weaponType={w.type}
                          limitBreak={w.limitBreak}
                          size="sm"
                        />
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-1.5">
                            <span className="text-[10px] font-mono text-amber-300">{w.rarity === 'INFINITY' ? 'INF' : w.rarity} · Lv.{w.level}</span>
                            {w.limitBreak > 0 && <span className="text-[9px] px-1 bg-amber-400 text-slate-950 font-bold rounded">{w.limitBreak}凸</span>}
                          </div>
                          <div className="text-xs font-bold text-slate-200 truncate">{w.name}</div>
                          <div className="text-[10px] text-amber-400 font-mono">
                            ATK +{w.atk}{petOwner ? ` · ${petOwner.name}装備中` : ''}
                          </div>
                        </div>
                        {isCurrent && <Check className="w-4 h-4 text-amber-400 shrink-0" />}
                      </div>
                      <div className="flex items-center justify-between gap-2 pt-1.5 border-t border-slate-800/80">
                        <span className="text-[10px] font-mono text-slate-400">
                          売値: <strong className="text-amber-300">{sellPrice.toLocaleString()} G</strong>
                        </span>
                        <button
                          type="button"
                          disabled={!sellCandidate || hunter.ownedWeapons.length <= 1}
                          onClick={e => {
                            e.stopPropagation();
                            if (sellCandidate) handleSellWeapon(sellCandidate.id);
                          }}
                          className="px-2 py-0.5 rounded bg-slate-900 border border-amber-500/40 hover:bg-amber-500/20 disabled:opacity-35 text-amber-200 text-[10px] font-bold flex items-center gap-1"
                        >
                          <Coins className="w-2.5 h-2.5" />
                          <span>{count > 1 ? '1本売却' : '売却'}</span>
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Armors */}
            <div className="space-y-2 pt-3 border-t border-slate-800">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="text-xs font-bold text-cyan-400">
                  所持防具 ({hunter.ownedArmors.length}着{stackDuplicates ? ` / ${armorGroups.length}種表示` : ''})
                </div>
                {duplicateArmorSellInfo.sellIds.length > 0 && (
                  confirmBulkSell === 'ARMOR' ? (
                    <div className="flex items-center gap-1.5 text-[10px]">
                      <button
                        type="button"
                        onClick={handleBulkSellDuplicateArmors}
                        className="px-2.5 py-1 rounded-lg bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-black"
                      >
                        確定: {duplicateArmorSellInfo.sellIds.length}着を売却 (+{duplicateArmorSellInfo.totalGold.toLocaleString()}G)
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmBulkSell(null)}
                        className="px-2 py-1 rounded-lg bg-slate-800 text-slate-300 font-bold"
                      >
                        戻る
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => { sound.playClick(); setConfirmBulkSell('ARMOR'); }}
                      className="px-2.5 py-1 rounded-lg bg-cyan-950/60 border border-cyan-500/50 hover:bg-cyan-900/60 text-cyan-200 text-[10px] font-bold flex items-center gap-1"
                    >
                      <Coins className="w-3 h-3" />
                      <span>被り一括売却 ({duplicateArmorSellInfo.sellIds.length}着 / +{duplicateArmorSellInfo.totalGold.toLocaleString()}G)</span>
                    </button>
                  )
                )}
              </div>
              <div className="flex flex-row gap-2.5 overflow-x-auto pb-2">
                {armorGroups.map(group => {
                  const a = group.rep;
                  const count = group.items.length;
                  const isCurrent = hunter.equippedArmor.id === a.id;
                  const petOwner = hunter.recruitedMonsters.find(m => m.equippedArmor?.id === a.id);
                  const sellCandidate = group.items.find(x => !isArmorEquippedAnywhere(x.id)) || null;
                  const sellPrice = getArmorSellPrice(a);
                  return (
                    <div
                      key={group.key}
                      draggable
                      onDragStart={e => {
                        const payload: DragPayload = { kind: 'ARMOR', id: a.id };
                        setDragging(payload);
                        e.dataTransfer.setData('application/json', JSON.stringify(payload));
                      }}
                      onDragEnd={() => { setDragging(null); setOverSlot(null); }}
                      onClick={() => setSelectedArmorId(a.id)}
                      className={`relative min-w-[255px] shrink-0 p-2.5 rounded-xl border flex flex-col gap-2 select-none cursor-grab active:cursor-grabbing transition-all ${
                        isCurrent
                          ? 'bg-cyan-950/40 border-cyan-500'
                          : 'bg-slate-950 border-slate-800 hover:border-cyan-500/50'
                      }`}
                    >
                      {count > 1 && (
                        <span className="absolute -top-2 -right-2 px-1.5 py-0.5 rounded-md bg-cyan-400 text-slate-950 text-[10px] font-black font-mono shadow">
                          ×{count}
                        </span>
                      )}
                      <div className="flex items-center gap-2.5">
                        <GripVertical className="w-3.5 h-3.5 text-slate-500 shrink-0" />
                        <VisualBadge type="armor" name={a.name} rarity={a.rarity} limitBreak={a.limitBreak} size="sm" />
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-1.5">
                            <span className="text-[10px] font-mono text-cyan-300">{a.rarity === 'INFINITY' ? 'INF' : a.rarity} · Lv.{a.level}</span>
                            {a.limitBreak > 0 && <span className="text-[9px] px-1 bg-amber-400 text-slate-950 font-bold rounded">{a.limitBreak}凸</span>}
                          </div>
                          <div className="text-xs font-bold text-slate-200 truncate">{a.name}</div>
                          <div className="text-[10px] text-cyan-400 font-mono">
                            DEF +{a.def}{petOwner ? ` · ${petOwner.name}装備中` : ''}
                          </div>
                        </div>
                        {isCurrent && <Check className="w-4 h-4 text-cyan-400 shrink-0" />}
                      </div>
                      <div className="flex items-center justify-between gap-2 pt-1.5 border-t border-slate-800/80">
                        <span className="text-[10px] font-mono text-slate-400">
                          売値: <strong className="text-amber-300">{sellPrice.toLocaleString()} G</strong>
                        </span>
                        <button
                          type="button"
                          disabled={!sellCandidate || hunter.ownedArmors.length <= 1}
                          onClick={e => {
                            e.stopPropagation();
                            if (sellCandidate) handleSellArmor(sellCandidate.id);
                          }}
                          className="px-2 py-0.5 rounded bg-slate-900 border border-cyan-500/40 hover:bg-cyan-500/20 disabled:opacity-35 text-cyan-200 text-[10px] font-bold flex items-center gap-1"
                        >
                          <Coins className="w-2.5 h-2.5" />
                          <span>{count > 1 ? '1着売却' : '売却'}</span>
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
        </div>
        );
      })()}

      {activeTab === 'HEARTS' && (() => {
        const ownedHearts = [...(hunter.ownedMonsterHearts || [])].sort(
          (a, b) => getMonsterHeartRarityScore(b.rarity) - getMonsterHeartRarityScore(a.rarity) || b.obtainedAt - a.obtainedAt
        );
        const equippedIds = hunter.equippedMonsterHeartIds || [];
        const equippedHearts = getEquippedMonsterHearts(hunter);
        const toggleHeart = (heartId: string) => {
          sound.playClick();
          if (equippedIds.includes(heartId)) {
            onUpdateHunter({ equippedMonsterHeartIds: equippedIds.filter(id => id !== heartId) });
            notify('モンスターの心を外しました。');
            return;
          }
          if (equippedIds.length >= MAX_EQUIPPED_MONSTER_HEARTS) {
            const next = [...equippedIds.slice(1), heartId];
            onUpdateHunter({ equippedMonsterHeartIds: next });
            notify(`最大${MAX_EQUIPPED_MONSTER_HEARTS}個のため最も古い心と入れ替えました！`);
          } else {
            onUpdateHunter({ equippedMonsterHeartIds: [...equippedIds, heartId] });
            notify(`モンスターの心をセットしました！ (${equippedIds.length + 1}/${MAX_EQUIPPED_MONSTER_HEARTS})`);
          }
        };
        return (
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow-lg space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <h2 className="text-sm font-bold text-rose-200 font-serif flex items-center gap-1.5">
                  <span className="material-symbols-outlined text-base text-rose-400">favorite</span>
                  <span>モンスターの心（最大 {MAX_EQUIPPED_MONSTER_HEARTS} 個までセット可能）</span>
                </h2>
                <p className="text-xs text-slate-400 mt-0.5">
                  強いモンスターほど強力な心をドロップします。属性や種族によって伸びるステータスが変わります。
                </p>
              </div>
              {equippedHearts.length > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    sound.playClick();
                    onUpdateHunter({ equippedMonsterHeartIds: [] });
                    notify('すべてのモンスターの心を外しました。');
                  }}
                  className="px-3 py-1.5 rounded-lg bg-rose-950/70 border border-rose-500/50 text-rose-200 text-xs font-bold shrink-0"
                >
                  全て外す
                </button>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              {Array.from({ length: MAX_EQUIPPED_MONSTER_HEARTS }).map((_, idx) => {
                const h = equippedHearts[idx];
                return (
                  <div
                    key={idx}
                    className={`p-3 rounded-xl border ${
                      h ? 'bg-rose-950/35 border-rose-400/60' : 'bg-slate-950/60 border-dashed border-slate-700'
                    }`}
                  >
                    <div className="text-[10px] font-mono text-rose-300 mb-1">心の枠 #{idx + 1}</div>
                    {h ? (
                      <div className="space-y-1">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-black text-white truncate">{h.monsterName}の心</span>
                          <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-black/50 text-amber-300 border border-amber-400/40 shrink-0">
                            {h.rarity === 'INFINITY' ? 'INF' : h.rarity}
                          </span>
                        </div>
                        <div className="text-[10px] text-amber-200 font-mono">{formatMonsterHeartBonuses(h)}</div>
                        <button
                          type="button"
                          onClick={() => toggleHeart(h.id)}
                          className="text-[10px] text-rose-300 hover:underline font-bold"
                        >
                          外す
                        </button>
                      </div>
                    ) : (
                      <div className="text-[11px] text-slate-500 py-2">未装備（下の一覧からセット）</div>
                    )}
                  </div>
                );
              })}
            </div>

            {ownedHearts.length === 0 ? (
              <div className="py-10 text-center text-xs text-slate-400">
                まだモンスターの心を所持していません。モンスターを討伐すると一定確率でドロップします！
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5 max-h-[520px] overflow-y-auto pr-1">
                {ownedHearts.map(h => {
                  const isEq = equippedIds.includes(h.id);
                  return (
                    <button
                      type="button"
                      key={h.id}
                      onClick={() => toggleHeart(h.id)}
                      className={`p-3 rounded-xl border text-left space-y-1.5 transition-all ${
                        isEq
                          ? 'bg-rose-950/45 border-rose-400 ring-1 ring-rose-400'
                          : 'bg-slate-950 border-slate-800 hover:border-rose-400/50'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-black text-slate-100 truncate flex items-center gap-1.5">
                          <span className="material-symbols-outlined text-sm text-rose-400">{h.iconSymbol}</span>
                          <span className="truncate">{h.monsterName}の心</span>
                        </span>
                        <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-slate-900 border border-slate-700 text-amber-300 shrink-0">
                          {h.rarity === 'INFINITY' ? 'INF' : h.rarity}
                        </span>
                      </div>
                      <div className="text-[10px] font-mono text-amber-200">{formatMonsterHeartBonuses(h)}</div>
                      <div className="text-[10px] font-bold text-right text-rose-300">
                        {isEq ? 'セット中（タップで解除）' : 'タップしてセット'}
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        );
      })()}

      {/* TAB 2: SAME-TYPE SYNTHESIS */}
      {activeTab === 'ACCESSORY' && (() => {
        const ownedAcc = Array.isArray(hunter.ownedAccessories) ? hunter.ownedAccessories : [];
        const eqAcc = hunter.equippedAccessory || null;
        return (
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow-lg space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <h2 className="text-sm font-bold text-slate-100 font-serif flex items-center gap-1.5">
                  <Sparkles className="w-4 h-4 text-fuchsia-400" />
                  <span>アクセサリー装備（工房で作成可能・全100種）</span>
                </h2>
                <p className="text-xs text-slate-400 mt-0.5">
                  デバフ無効化・攻撃力%UP・毎ターン再生・ボス特攻など多彩な効果を1つ装備できます。
                </p>
              </div>
              {eqAcc && (
                <button
                  type="button"
                  onClick={() => {
                    sound.playClick();
                    onUpdateHunter({ equippedAccessory: null });
                    notify('アクセサリーを外しました。');
                  }}
                  className="px-3 py-1.5 rounded-lg bg-rose-950/70 border border-rose-500/50 text-rose-200 text-xs font-bold shrink-0"
                >
                  装備中のアクセサリーを外す
                </button>
              )}
            </div>

            {eqAcc ? (
              <div className="p-4 rounded-xl bg-fuchsia-950/30 border border-fuchsia-400/60 space-y-2">
                <div className="text-[11px] font-bold text-fuchsia-300">現在装備中</div>
                <div className="text-base font-black text-white flex items-center gap-2">
                  <span>{eqAcc.name}</span>
                  <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-black/50 border border-fuchsia-400/50 text-fuchsia-200">
                    {eqAcc.rarity === 'INFINITY' ? 'INF' : eqAcc.rarity}
                  </span>
                </div>
                <div className="text-xs text-slate-300">{eqAcc.description}</div>
                <div className="flex flex-wrap gap-1.5">
                  {formatAccessoryEffects(eqAcc.effects).map((t, i) => (
                    <span key={i} className="text-[10px] font-bold px-2 py-0.5 rounded bg-slate-950 border border-fuchsia-400/40 text-amber-200">
                      {t}
                    </span>
                  ))}
                </div>
              </div>
            ) : (
              <div className="p-4 rounded-xl bg-slate-950/60 border border-dashed border-slate-700 text-xs text-slate-400">
                アクセサリー未装備です。工房の「アクセサリー」タブで作成するとここに表示されます。
              </div>
            )}

            {ownedAcc.length === 0 ? (
              <div className="py-8 text-center text-xs text-slate-400">
                まだアクセサリーを所持していません。「工房 → アクセサリー」で作成しましょう！
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {ownedAcc.map(acc => {
                  const isEq = eqAcc?.id === acc.id;
                  return (
                    <button
                      type="button"
                      key={acc.id}
                      onClick={() => {
                        sound.playClick();
                        onUpdateHunter({ equippedAccessory: isEq ? null : acc });
                        notify(isEq ? `「${acc.name}」を外しました。` : `「${acc.name}」を装備しました！`);
                      }}
                      className={`p-3.5 rounded-xl border text-left space-y-2 transition-colors ${
                        isEq
                          ? 'bg-fuchsia-950/40 border-fuchsia-400 ring-1 ring-fuchsia-400'
                          : 'bg-slate-950 border-slate-800 hover:border-fuchsia-500/50'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-bold text-slate-100 truncate">{acc.name}</span>
                        <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-slate-900 border border-slate-700 text-fuchsia-300 shrink-0">
                          {acc.rarity === 'INFINITY' ? 'INF' : acc.rarity}
                        </span>
                      </div>
                      <div className="flex flex-wrap gap-1">
                        {formatAccessoryEffects(acc.effects).map((t, i) => (
                          <span key={i} className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-slate-900 border border-slate-700 text-amber-200">
                            {t}
                          </span>
                        ))}
                      </div>
                      <div className="text-[10px] font-bold text-right text-fuchsia-300">
                        {isEq ? '装備中（タップで解除）' : 'タップして装備'}
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        );
      })()}

      {activeTab === 'SYNTHESIS' && (
        <SynthesisView hunter={hunter} onUpdateHunter={onUpdateHunter} />
      )}

      {/* TAB 3: SKILLS DECK */}
      {activeTab === 'SKILLS' && (
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow-lg space-y-5">
          <div>
            <h2 className="text-sm font-bold text-slate-100 font-serif">戦闘技スロットデッキ (最大4枠)</h2>
            <p className="text-xs text-slate-400 mt-0.5">習得した技・呪文の中から戦闘で使用する4つを選択。</p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
            {[0, 1, 2, 3].map(slotIdx => {
              const skill = hunter.equippedSkills[slotIdx];
              return (
                <div
                  key={slotIdx}
                  className={`p-3.5 rounded-xl border min-h-[110px] flex flex-col justify-between ${
                    skill ? 'bg-slate-950 border-amber-500/60' : 'bg-slate-950/40 border-dashed border-slate-800 text-slate-600'
                  }`}
                >
                  <div className="flex items-center justify-between text-[10px] font-mono">
                    <span className="text-slate-500">スロット {slotIdx + 1}</span>
                    {skill && <span className="text-blue-400">MP {skill.mpCost}</span>}
                  </div>
                  {skill ? (
                    <div>
                      <div className="flex items-center gap-1.5">
                        <span className="text-xs font-bold text-slate-100">{skill.name}</span>
                        {skill.limitBreak > 0 && <span className="text-[9px] px-1 bg-amber-400 text-slate-950 font-bold rounded">{skill.limitBreak}凸</span>}
                      </div>
                      <p className="text-[10px] text-slate-400 line-clamp-2 mt-1">{skill.description}</p>
                    </div>
                  ) : (
                    <div className="text-center py-4 text-xs text-slate-600">空きスロット</div>
                  )}
                  {skill && (
                    <button onClick={() => handleToggleSkill(skill)} className="text-[10px] text-rose-400 hover:text-rose-300 text-right mt-1">
                      外す
                    </button>
                  )}
                </div>
              );
            })}
          </div>

          <div className="border-t border-slate-800 pt-4 space-y-3">
            <h3 className="text-xs font-bold text-slate-300">所持技一覧 ({hunter.ownedSkills.length}種)</h3>
            {hunter.ownedSkills.length === 0 ? (
              <div className="text-center py-10 text-slate-500 text-xs">所持している技がありません。ガチャで技を獲得しましょう！</div>
            ) : (
              <div className="flex flex-row gap-3 overflow-x-auto pb-2">
                {hunter.ownedSkills.map(sk => {
                  const isEquipped = hunter.equippedSkills.some(s => s.id === sk.id);
                  return (
                    <div
                      key={sk.id}
                      onClick={() => handleToggleSkill(sk)}
                      className={`min-w-[210px] shrink-0 p-3 rounded-xl border cursor-pointer transition-all ${
                        isEquipped ? 'bg-amber-950/30 border-amber-500' : 'bg-slate-950 border-slate-800 hover:border-slate-700'
                      }`}
                    >
                      <div className="flex items-center justify-between text-xs font-bold">
                        <span className="text-slate-100 truncate">{sk.name}</span>
                        <span className="text-blue-400 font-mono text-[10px] ml-2 shrink-0">MP {sk.mpCost}</span>
                      </div>
                      <div className="flex items-center gap-2 mt-1 text-[10px] font-mono text-slate-400">
                        <span className="text-amber-400">威力 {sk.power}</span>
                        <span>·</span>
                        <span>{sk.element}</span>
                        {sk.limitBreak > 0 && <span className="text-amber-300 font-bold">{sk.limitBreak}凸</span>}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 4: PARTY MONSTERS (tap to open D&D gear modal) */}
      {activeTab === 'PARTY' && (
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow-lg space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h2 className="text-sm font-bold text-slate-100 font-serif">出撃オトモ魔物編成 (最大3体)</h2>
              <p className="text-xs text-slate-400 mt-0.5">仲間モンスターをタップして装備詳細を開き、武器・防具をD&D装着できます。</p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            {[0, 1, 2].map(idx => {
              const mId = hunter.activePartyIds[idx];
              const monster = hunter.recruitedMonsters.find(m => m.id === mId);
              return (
                <div
                  key={idx}
                  onClick={() => monster && setEquipModalMonster(monster)}
                  className={`p-3.5 rounded-xl border min-h-[120px] flex flex-col justify-between ${
                    monster ? 'bg-slate-950 border-emerald-500/60 cursor-pointer hover:border-amber-400' : 'bg-slate-950/40 border-dashed border-slate-800 text-slate-600'
                  }`}
                >
                  <div className="text-[10px] font-mono text-slate-500">出撃枠 {idx + 1}</div>
                  {monster ? (
                    <div className="flex items-center gap-3">
                      <VisualBadge type="monster" name={monster.name} element={monster.element} rarity={monster.rarity} iconSymbol={monster.iconSymbol} size="sm" />
                      <div className="min-w-0 flex-1">
                        <div className="text-xs font-bold text-slate-100 truncate">{monster.name}</div>
                        <div className="text-[10px] text-emerald-400 font-mono">
                          ATK {monster.atk + (monster.equippedWeapon?.atk || 0)} / DEF {monster.def + (monster.equippedArmor?.def || 0)}
                        </div>
                        <div className="text-[10px] text-amber-300">タップで装備変更</div>
                      </div>
                    </div>
                  ) : (
                    <div className="text-center py-4 text-xs text-slate-600">空き枠</div>
                  )}
                  {monster && (
                    <button
                      onClick={e => { e.stopPropagation(); handleTogglePartyMonster(monster.id); }}
                      className="text-[10px] text-rose-400 hover:text-rose-300 text-right mt-1"
                    >
                      待機させる
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* TAB 5: WEAPON UPGRADE */}
      {activeTab === 'UPGRADE_WEAPON' && (
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow-lg space-y-5">
          <h2 className="text-sm font-bold text-slate-100 font-serif">武器強化 (最大Lv.{WEAPON_MAX_LEVEL}) ＆ 限界突破 (0〜5凸)</h2>
          <div className="grid grid-cols-1 md:grid-cols-12 gap-5 items-start">
            <div className="md:col-span-5 p-4 bg-slate-950 border border-slate-800 rounded-xl space-y-3">
              <div className="flex items-center gap-3">
                <SwordVisual weaponType={selectedWeapon.type} weaponName={selectedWeapon.name} element={selectedWeapon.element} rarity={selectedWeapon.rarity} size="lg" />
                <div className="min-w-0">
                  <div className="text-sm font-bold text-slate-100 truncate">{selectedWeapon.name}</div>
                  <div className="text-xs text-amber-400 font-mono">
                    {selectedWeapon.rarity === 'INFINITY' ? 'INF' : selectedWeapon.rarity} · Lv.{selectedWeapon.level}/{WEAPON_MAX_LEVEL} · {selectedWeapon.limitBreak}凸
                  </div>
                </div>
              </div>
              <div className="p-3 bg-slate-900/80 rounded-lg text-xs font-mono space-y-1">
                <div className="flex justify-between"><span>ATK</span><span className="text-amber-400 font-bold">{selectedWeapon.atk}</span></div>
                <div className="flex justify-between"><span>SPD</span><span className="text-purple-400 font-bold">{selectedWeapon.spd}</span></div>
                {selectedWeapon.level < WEAPON_MAX_LEVEL && (
                  <div className="flex justify-between pt-1 border-t border-slate-800">
                    <span className="text-slate-400">強化必要G</span>
                    <span className={hunter.gold >= getWeaponUpgradeGoldCost(selectedWeapon.rarity, selectedWeapon.level) ? 'text-amber-300 font-bold' : 'text-rose-400 font-bold'}>
                      {getWeaponUpgradeGoldCost(selectedWeapon.rarity, selectedWeapon.level).toLocaleString()} G
                    </span>
                  </div>
                )}
              </div>
              <button
                disabled={selectedWeapon.level >= WEAPON_MAX_LEVEL}
                onClick={() => handleLevelUpWeapon(selectedWeapon)}
                className="w-full py-2.5 px-3 bg-amber-400 hover:bg-amber-300 disabled:opacity-40 text-slate-950 font-bold text-xs rounded-lg flex items-center justify-center gap-2"
              >
                <ArrowUpCircle className="w-4 h-4" />
                <span>
                  {selectedWeapon.level >= WEAPON_MAX_LEVEL
                    ? `最大レベル到達 (Lv.${WEAPON_MAX_LEVEL})`
                    : `レベルアップ (${getWeaponUpgradeGoldCost(selectedWeapon.rarity, selectedWeapon.level).toLocaleString()} G + 強化鉱石)`}
                </span>
              </button>
              <button disabled={selectedWeapon.limitBreak >= 5} onClick={() => handleLimitBreakWeapon(selectedWeapon)} className="w-full py-2.5 px-3 bg-gradient-to-r from-amber-500 to-rose-500 disabled:opacity-40 text-slate-950 font-black text-xs rounded-lg flex items-center justify-center gap-2">
                <Sparkles className="w-4 h-4" />
                <span>{selectedWeapon.limitBreak >= 5 ? '完凸達成済' : `限界突破 (+25% ATK) · ${selectedWeapon.limitBreak + 1}凸へ`}</span>
              </button>
            </div>
            <div className="md:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-80 overflow-y-auto pr-1">
              {hunter.ownedWeapons.map(w => (
                <div key={w.id} onClick={() => setSelectedWeaponId(w.id)} className={`p-2.5 rounded-xl border flex items-center gap-2.5 cursor-pointer ${selectedWeapon.id === w.id ? 'bg-amber-950/40 border-amber-400' : 'bg-slate-950 border-slate-800 hover:border-slate-700'}`}>
                  <VisualBadge type="weapon" name={w.name} rarity={w.rarity} element={w.element} weaponType={w.type} size="sm" />
                  <div className="min-w-0">
                    <div className="text-xs font-bold text-slate-200 truncate">{w.name}</div>
                    <div className="text-[10px] text-amber-400 font-mono">Lv.{w.level}/{WEAPON_MAX_LEVEL} · {w.limitBreak}凸 · ATK {w.atk}</div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* TAB 6: ARMOR UPGRADE */}
      {activeTab === 'UPGRADE_ARMOR' && (
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow-lg space-y-5">
          <h2 className="text-sm font-bold text-slate-100 font-serif">防具強化 (最大Lv.{ARMOR_MAX_LEVEL}) ＆ 限界突破 (0〜5凸)</h2>
          <div className="grid grid-cols-1 md:grid-cols-12 gap-5 items-start">
            <div className="md:col-span-5 p-4 bg-slate-950 border border-slate-800 rounded-xl space-y-3">
              <div className="flex items-center gap-3">
                <VisualBadge type="armor" name={selectedArmor.name} rarity={selectedArmor.rarity} limitBreak={selectedArmor.limitBreak} size="md" />
                <div className="min-w-0">
                  <div className="text-sm font-bold text-slate-100 truncate">{selectedArmor.name}</div>
                  <div className="text-xs text-cyan-400 font-mono">Lv.{selectedArmor.level}/{ARMOR_MAX_LEVEL} · {selectedArmor.limitBreak}凸</div>
                </div>
              </div>
              <div className="p-3 bg-slate-900/80 rounded-lg text-xs font-mono space-y-1">
                <div className="flex justify-between"><span>DEF</span><span className="text-cyan-400 font-bold">{selectedArmor.def}</span></div>
                <div className="flex justify-between"><span>SPD</span><span className="text-purple-400 font-bold">{selectedArmor.spd}</span></div>
              </div>
              <button disabled={selectedArmor.level >= ARMOR_MAX_LEVEL} onClick={() => handleLevelUpArmor(selectedArmor)} className="w-full py-2.5 px-3 bg-cyan-400 hover:bg-cyan-300 disabled:opacity-40 text-slate-950 font-bold text-xs rounded-lg flex items-center justify-center gap-2">
                <ArrowUpCircle className="w-4 h-4" />
                <span>{selectedArmor.level >= ARMOR_MAX_LEVEL ? `最大レベル到達 (Lv.${ARMOR_MAX_LEVEL})` : `レベルアップ (${(selectedArmor.level * 100).toLocaleString()} G + 鎧玉)`}</span>
              </button>
              <button disabled={selectedArmor.limitBreak >= 5} onClick={() => handleLimitBreakArmor(selectedArmor)} className="w-full py-2.5 px-3 bg-gradient-to-r from-cyan-400 to-purple-500 disabled:opacity-40 text-slate-950 font-black text-xs rounded-lg flex items-center justify-center gap-2">
                <Sparkles className="w-4 h-4" />
                <span>{selectedArmor.limitBreak >= 5 ? '完凸達成済' : `限界突破 (+25% DEF) · ${selectedArmor.limitBreak + 1}凸へ`}</span>
              </button>
            </div>
            <div className="md:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-80 overflow-y-auto pr-1">
              {hunter.ownedArmors.map(a => (
                <div key={a.id} onClick={() => setSelectedArmorId(a.id)} className={`p-2.5 rounded-xl border flex items-center gap-2.5 cursor-pointer ${selectedArmor.id === a.id ? 'bg-cyan-950/40 border-cyan-400' : 'bg-slate-950 border-slate-800 hover:border-slate-700'}`}>
                  <VisualBadge type="armor" name={a.name} rarity={a.rarity} size="sm" />
                  <div className="min-w-0">
                    <div className="text-xs font-bold text-slate-200 truncate">{a.name}</div>
                    <div className="text-[10px] text-cyan-400 font-mono">Lv.{a.level}/{ARMOR_MAX_LEVEL} · {a.limitBreak}凸 · DEF {a.def}</div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* TAB 7: SKILL LIMIT BREAK */}
      {activeTab === 'UPGRADE_SKILL' && (
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow-lg space-y-5">
          <h2 className="text-sm font-bold text-slate-100 font-serif">技・呪文の強化 (最大Lv.{SKILL_MAX_LEVEL}) ＆ 限界突破 (0〜5凸)</h2>
          {hunter.ownedSkills.length === 0 ? (
            <div className="text-center py-12 text-slate-500 text-xs">所持している技がありません。</div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-12 gap-5 items-start">
              {selectedSkill && (
                <div className="md:col-span-5 p-4 bg-slate-950 border border-slate-800 rounded-xl space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-slate-100">{selectedSkill.name}</span>
                    <span className="text-blue-400 font-mono text-xs">MP {selectedSkill.mpCost}</span>
                  </div>
                  <div className="p-3 bg-slate-900/80 rounded-lg text-xs font-mono space-y-1">
                    <div className="flex justify-between"><span>レベル</span><span className="text-emerald-300 font-bold">Lv.{selectedSkill.level || 1}/{SKILL_MAX_LEVEL}</span></div>
                    <div className="flex justify-between"><span>威力</span><span className="text-amber-400 font-bold">{selectedSkill.power}</span></div>
                    <div className="flex justify-between"><span>凸段階</span><span className="text-amber-300 font-bold">{selectedSkill.limitBreak}/5凸</span></div>
                  </div>
                  <button
                    disabled={(selectedSkill.level || 1) >= SKILL_MAX_LEVEL}
                    onClick={() => handleLevelUpSkill(selectedSkill)}
                    className="w-full py-2.5 px-3 bg-emerald-400 hover:bg-emerald-300 disabled:opacity-40 text-slate-950 font-bold text-xs rounded-lg flex items-center justify-center gap-2"
                  >
                    <ArrowUpCircle className="w-4 h-4" />
                    <span>
                      {(selectedSkill.level || 1) >= SKILL_MAX_LEVEL
                        ? `最大レベル到達 (Lv.${SKILL_MAX_LEVEL})`
                        : `スキルレベルアップ (${((selectedSkill.level || 1) * 120).toLocaleString()} G)`}
                    </span>
                  </button>
                  <button disabled={selectedSkill.limitBreak >= 5} onClick={() => handleLimitBreakSkill(selectedSkill)} className="w-full py-2.5 px-3 bg-amber-400 disabled:opacity-40 text-slate-950 font-bold text-xs rounded-lg">
                    {selectedSkill.limitBreak >= 5 ? '完凸達成済' : `技限界突破 · ${selectedSkill.limitBreak + 1}凸へ`}
                  </button>
                </div>
              )}
              <div className="md:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-80 overflow-y-auto pr-1">
                {hunter.ownedSkills.map(sk => (
                  <div key={sk.id} onClick={() => setSelectedSkillId(sk.id)} className={`p-2.5 rounded-xl border flex items-center justify-between cursor-pointer ${selectedSkill?.id === sk.id ? 'bg-amber-950/40 border-amber-400' : 'bg-slate-950 border-slate-800'}`}>
                    <div className="min-w-0">
                      <div className="text-xs font-bold text-slate-200 truncate">{sk.name}</div>
                      <div className="text-[10px] text-amber-400 font-mono">Lv.{sk.level || 1}/{SKILL_MAX_LEVEL} · 威力 {sk.power} · {sk.limitBreak}凸</div>
                    </div>
                    <ChevronRight className="w-4 h-4 text-slate-600" />
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* TAB: UNIQUE SKILLS */}
      {activeTab === 'UNIQUE_SKILLS' && (() => {
        const ownedUnique = hunter.ownedUniqueSkills || [];
        const equippedUnique = hunter.equippedUniqueSkill || null;
        const rarityBadge = (r: Rarity) => {
          switch (r) {
            case 'SUSHI': return 'rarity-sushi-badge tracking-widest';
            case 'INF+': return 'rarity-infplus-badge tracking-widest';
            case 'INFINITY': return 'rarity-inf-badge tracking-widest';
            case 'EX': return 'rarity-ex-badge';
            case 'GXR': return 'rarity-gxr-badge';
            case 'ETR': return 'rarity-etr-badge';
            case 'ULTIMATE': return 'rarity-ultimate-badge';
            case 'UNIVERSE': return 'rarity-universe-badge';
            case 'EARTH': return 'rarity-earth-badge';
            case 'GOD+': return 'bg-gradient-to-r from-amber-300 via-rose-400 to-yellow-200 text-slate-950 border-amber-200';
            case 'GOD': return 'bg-amber-400 text-slate-950 border-amber-200';
            case 'SEC': return 'bg-cyan-400 text-slate-950 border-cyan-200';
            case 'LR': return 'bg-rose-400 text-slate-950 border-rose-200';
            case 'UR': return 'bg-purple-400 text-slate-950 border-purple-200';
            case 'SSR': return 'bg-amber-500 text-slate-950 border-amber-300';
            case 'SR': return 'bg-violet-500 text-white border-violet-300';
            case 'R': return 'bg-sky-500 text-white border-sky-300';
            case 'UC': return 'bg-emerald-500 text-slate-950 border-emerald-300';
            default: return 'bg-stone-600 text-white border-stone-400';
          }
        };
        const handleEquipUnique = (sk: UniqueSkill) => {
          sound.playClick();
          onUpdateHunter({ equippedUniqueSkill: sk });
          notify(`固有スキル「${sk.name}」を装備しました！`);
        };
        const handleUnequipUnique = () => {
          sound.playClick();
          onUpdateHunter({ equippedUniqueSkill: null });
          notify('固有スキルを外しました。');
        };
        const REROLL_COST = 50000;
        const canAffordReroll = (Number(hunter.gold) || 0) >= REROLL_COST;
        const handleRerollUnique = async () => {
          if (rerolling || !canAffordReroll) {
            notify(`ゴールドが不足しています（必要: ${REROLL_COST.toLocaleString()} G）。`);
            return;
          }
          setRerolling(true);
          try {
            if (sessionToken) {
              const res = await fetch('/api/account/reroll-unique-skill', {
                method: 'POST',
                headers: { Authorization: `Bearer ${sessionToken}` },
              });
              const data = await res.json();
              if (!res.ok) {
                notify(data.error || '固有スキルの変更に失敗しました。');
                return;
              }
              if (data.hunterState && onSyncServerState) {
                onSyncServerState(data.hunterState);
              }
              const rolled = data.rolledUniqueSkill as UniqueSkill;
              sound.playFanfare();
              setRerollConfirm(false);
              notify(`固有スキルを「${rolled.name} (${rolled.rarity === 'INFINITY' ? 'INF' : rolled.rarity})」に変更しました！`);
              if (onUniqueSkillRevealed && rolled) onUniqueSkillRevealed(rolled);
            } else {
              const prevName = equippedUnique?.name || '';
              let rolled = rollRandomUniqueSkill();
              for (let i = 0; i < 10 && prevName && rolled.name === prevName; i++) {
                rolled = rollRandomUniqueSkill();
              }
              onUpdateHunter({
                gold: (Number(hunter.gold) || 0) - REROLL_COST,
                ownedUniqueSkills: [...ownedUnique, rolled],
                equippedUniqueSkill: rolled,
              });
              sound.playFanfare();
              setRerollConfirm(false);
              notify(`固有スキルを「${rolled.name} (${rolled.rarity === 'INFINITY' ? 'INF' : rolled.rarity})」に変更しました！`);
              if (onUniqueSkillRevealed) onUniqueSkillRevealed(rolled);
            }
          } catch {
            notify('サーバー通信に失敗しました。');
          } finally {
            setRerolling(false);
          }
        };
        return (
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow-lg space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <h2 className="text-sm font-bold text-slate-100 font-serif flex items-center gap-1.5">
                  <Sparkles className="w-4 h-4 text-amber-400" />
                  <span>固有スキル装備（全200種・N〜INF）</span>
                </h2>
                <p className="text-xs text-slate-400 mt-0.5">
                  アカウント作成時の授与や、50,000 Gで新しい固有スキルへ変更できます。
                </p>
              </div>
              <div className="flex items-center gap-2 shrink-0 flex-wrap">
                <div className="text-[11px] font-mono text-amber-300 bg-slate-950 border border-slate-800 px-3 py-1.5 rounded-lg">
                  所持: {ownedUnique.length}個
                </div>
                <button
                  type="button"
                  disabled={rerolling || !canAffordReroll}
                  onClick={() => {
                    sound.playClick();
                    setRerollConfirm(true);
                  }}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-black bg-gradient-to-b from-[#e5c874] to-[#b58d34] hover:from-[#f0d88d] hover:to-[#c59b3e] disabled:opacity-40 text-[#141008] border border-[#f5e4b2]"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${rerolling ? 'animate-spin' : ''}`} />
                  <span>50,000 Gで変更</span>
                </button>
              </div>
            </div>

            {rerollConfirm && (
              <div className="p-3.5 rounded-xl bg-amber-950/35 border border-amber-500/50 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
                <div className="flex items-center gap-2 text-amber-100">
                  <GoldCoinIcon className="w-4 h-4 shrink-0" />
                  <span>
                    <strong>50,000 G</strong> を消費して新しい固有スキルを抽選・装備します（元のスキルは所持一覧に残ります）。よろしいですか？
                  </span>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    disabled={rerolling || !canAffordReroll}
                    onClick={handleRerollUnique}
                    className="px-3.5 py-1.5 rounded-lg bg-amber-400 hover:bg-amber-300 text-stone-950 font-black"
                  >
                    {rerolling ? '抽選中…' : '変更を実行'}
                  </button>
                  <button
                    type="button"
                    disabled={rerolling}
                    onClick={() => setRerollConfirm(false)}
                    className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300"
                  >
                    キャンセル
                  </button>
                </div>
              </div>
            )}

            {/* #25 Multi Secret Aura Selector (Separate from Unique Skill) */}
            {(() => {
              const unlockedAuras = getUnlockedAurasForHunter(hunter);
              const activeId = hunter.activeAuraId && unlockedAuras.includes(hunter.activeAuraId as any)
                ? hunter.activeAuraId
                : hunter.hasDragonOniAura && hunter.dragonOniAuraEnabled !== false
                ? 'DRAGON_ONI'
                : null;
              return (
                <div className="p-4 rounded-xl border border-rose-500/40 bg-slate-950/80 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <span className="text-[10px] font-black px-2 py-0.5 rounded bg-rose-950 border border-rose-400/60 text-rose-200 mr-2">
                        秘宝オーラ枠（固有スキル別枠）
                      </span>
                      <span className="text-sm font-black text-white">解放済オーラ ({unlockedAuras.length}/{SECRET_AURAS.length})</span>
                    </div>
                    {activeId && (
                      <button
                        type="button"
                        onClick={() => {
                          sound.playClick();
                          onUpdateHunter({ activeAuraId: null, dragonOniAuraEnabled: false });
                          notify('秘宝オーラを停止しました。');
                        }}
                        className="px-3 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-[11px] font-bold text-slate-300"
                      >
                        すべてOFF
                      </button>
                    )}
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {SECRET_AURAS.map(aura => {
                      const unlocked = unlockedAuras.includes(aura.id);
                      const isActive = activeId === aura.id;
                      return (
                        <div
                          key={aura.id}
                          className={`rounded-xl p-3 border transition-all flex flex-col justify-between gap-2 ${
                            isActive
                              ? `bg-gradient-to-br ${aura.colorClass} shadow-lg`
                              : unlocked
                              ? 'bg-slate-900 border-slate-700'
                              : 'bg-black/50 border-dashed border-slate-800 opacity-65'
                          }`}
                        >
                          <div className="space-y-1">
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-xs font-black text-white">{aura.name}</span>
                              <span className={`text-[9px] font-bold px-1.5 py-0.5 rounded border ${aura.badgeColor}`}>
                                {aura.shortEffect}
                              </span>
                            </div>
                            <p className="text-[11px] text-slate-300">{aura.description}</p>
                          </div>
                          {unlocked ? (
                            <button
                              type="button"
                              onClick={() => {
                                sound.playFanfare();
                                onUpdateHunter({
                                  activeAuraId: aura.id,
                                  ...(aura.id === 'DRAGON_ONI' ? { dragonOniAuraEnabled: true } : {}),
                                });
                                notify(`秘宝オーラ「${aura.name}」を発動セットしました！`);
                              }}
                              className={`w-full py-1.5 rounded-lg text-[11px] font-black ${
                                isActive
                                  ? 'bg-white text-slate-950'
                                  : 'bg-slate-800 hover:bg-slate-700 text-amber-200 border border-slate-600'
                              }`}
                            >
                              {isActive ? '発動中 (装備中)' : 'このオーラを発動'}
                            </button>
                          ) : (
                            <div className="text-[10px] text-slate-500 font-bold">解放条件: {aura.unlockHint}</div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              );
            })()}

            {/* Active Unique Skill Slot */}
            <div className={`p-4 rounded-xl border ${
              equippedUnique?.rarity === 'INFINITY'
                ? 'rarity-inf-card'
                : equippedUnique
                ? 'bg-slate-950 border-amber-500/60'
                : 'bg-slate-950/40 border-dashed border-slate-800'
            }`}>
              <div className="flex items-center justify-between mb-2">
                <span className="text-[11px] font-bold text-amber-400">装備中の固有スキル</span>
                {equippedUnique && (
                  <button
                    onClick={handleUnequipUnique}
                    className="text-[11px] text-rose-400 hover:text-rose-300 font-bold"
                  >
                    外す
                  </button>
                )}
              </div>
              {equippedUnique ? (
                <div className="space-y-2.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className={`px-2 py-0.5 rounded text-[10px] font-black border ${rarityBadge(equippedUnique.rarity)}`}>
                      {equippedUnique.rarity === 'INFINITY' ? 'INF' : equippedUnique.rarity}
                    </span>
                    <span className="text-base font-black text-amber-200 font-serif">{equippedUnique.name}</span>
                  </div>
                  <p className="text-xs text-slate-300">{equippedUnique.description}</p>
                  <div className="flex flex-wrap gap-2 text-[11px] font-mono">
                    <span className="px-2 py-1 rounded bg-slate-900 border border-slate-800 text-rose-300">ATK +{equippedUnique.atkBonus}</span>
                    <span className="px-2 py-1 rounded bg-slate-900 border border-slate-800 text-sky-300">DEF +{equippedUnique.defBonus}</span>
                    <span className="px-2 py-1 rounded bg-slate-900 border border-slate-800 text-emerald-300">SPD +{equippedUnique.spdBonus}</span>
                    <span className="px-2 py-1 rounded bg-slate-900 border border-slate-800 text-amber-300">HP +{equippedUnique.hpBonus}</span>
                    <span className="px-2 py-1 rounded bg-slate-900 border border-slate-800 text-purple-300">会心 +{equippedUnique.critBonus}%</span>
                    <span className="px-2 py-1 rounded bg-slate-900 border border-slate-800 text-cyan-300">ドロップ +{equippedUnique.dropBonus}%</span>
                    <span className="px-2 py-1 rounded bg-slate-900 border border-slate-800 text-yellow-300">EXP +{equippedUnique.expBonus}%</span>
                    <span className="px-2 py-1 rounded bg-slate-900 border border-slate-800 text-orange-300">威力 ×{equippedUnique.damageMult}</span>
                  </div>
                </div>
              ) : (
                <div className="py-4 text-center text-xs text-slate-500">
                  固有スキルが装備されていません。アカウント登録またはマーケットで入手できます。
                </div>
              )}
            </div>

            {/* Owned Unique Skills List */}
            <div className="border-t border-slate-800 pt-4 space-y-3">
              <h3 className="text-xs font-bold text-slate-300">所持している固有スキル一覧</h3>
              {ownedUnique.length === 0 ? (
                <div className="text-center py-10 text-slate-500 text-xs">
                  所持している固有スキルがありません。アカウント登録で1つランダム獲得できます！
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                  {ownedUnique.map(sk => {
                    const isEquipped = equippedUnique?.id === sk.id;
                    return (
                      <div
                        key={sk.id}
                        className={`p-3.5 rounded-xl border flex flex-col justify-between gap-3 transition-all ${
                          sk.rarity === 'INFINITY'
                            ? `rarity-inf-card ${isEquipped ? 'ring-2 ring-cyan-300' : ''}`
                            : isEquipped
                            ? 'bg-amber-950/25 border-amber-400'
                            : 'bg-slate-950 border-slate-800 hover:border-slate-700'
                        }`}
                      >
                        <div className="space-y-1.5">
                          <div className="flex items-center justify-between gap-2">
                            <span className={`px-2 py-0.5 rounded text-[10px] font-black border ${rarityBadge(sk.rarity)}`}>
                              {sk.rarity === 'INFINITY' ? 'INF' : sk.rarity}
                            </span>
                            <span className="text-[10px] font-mono text-slate-400">×{sk.damageMult}</span>
                          </div>
                          <div className="text-sm font-bold text-slate-100">{sk.name}</div>
                          <p className="text-[11px] text-slate-400 line-clamp-2">{sk.description}</p>
                          <div className="flex flex-wrap gap-1 text-[10px] font-mono text-slate-300 pt-1">
                            <span>ATK+{sk.atkBonus}</span>
                            <span>DEF+{sk.defBonus}</span>
                            <span>SPD+{sk.spdBonus}</span>
                            <span>HP+{sk.hpBonus}</span>
                          </div>
                        </div>
                        <button
                          onClick={() => handleEquipUnique(sk)}
                          disabled={isEquipped}
                          className={`w-full py-1.5 rounded-lg text-xs font-bold transition-colors ${
                            isEquipped
                              ? 'bg-amber-400/20 text-amber-300 border border-amber-400/40 cursor-default'
                              : 'bg-amber-400 hover:bg-amber-300 text-slate-950'
                          }`}
                        >
                          {isEquipped ? '装備中' : '装備する'}
                        </button>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        );
      })()}

      {equipModalMonster && (
        <MonsterEquipModal
          monster={equipModalMonster}
          hunter={hunter}
          onClose={() => setEquipModalMonster(null)}
          onUpdateHunter={onUpdateHunter}
        />
      )}
    </div>
  );
};
