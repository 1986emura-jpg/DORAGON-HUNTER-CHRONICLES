import React, { useMemo, useState } from 'react';
import { Armor, HunterState, Rarity, Weapon } from '../types/game';
import {
  ARMOR_SPHERE_ID,
  ARMOR_SPHERE_NAME,
  GEM_SHARD_ID,
  GEM_SHARD_NAME,
  JEWEL_CRYSTAL_ID,
  JEWEL_CRYSTAL_NAME,
  JEWEL_MAX_LEVEL,
  JEWELS_DATABASE,
  MASTERY_MILESTONES,
  UPGRADE_STONE_ID,
  UPGRADE_STONE_NAME,
  addInventoryItemCount,
  addWeeklyPassProgress,
  formatJewelBonus,
  getArmorMasteryInfo,
  getArmorMasteryKey,
  getDismantleYield,
  getInventoryCount,
  getItemMaxSlots,
  getJewelById,
  getJewelLevel,
  getJewelUpgradeCost,
  getScaledJewelBonus,
  getWeaponMasteryInfo,
  getWeaponMasteryKey,
} from '../data/newFeaturesData';
import { GoldCoinIcon, DragonGemIcon } from './CurrencyHud';
import { sound } from '../utils/audio';

interface JewelMasteryDismantleViewProps {
  hunter: HunterState;
  onUpdateHunter: (updated: Partial<HunterState>) => void;
  initialSubTab?: 'JEWELS' | 'MASTERY' | 'DISMANTLE';
}

const DISMANTLE_RARITIES: Rarity[] = ['N', 'UC', 'R', 'SR', 'SSR', 'UR'];

export const JewelMasteryDismantleView: React.FC<JewelMasteryDismantleViewProps> = ({
  hunter,
  onUpdateHunter,
  initialSubTab = 'JEWELS',
}) => {
  const [subTab, setSubTab] = useState<'JEWELS' | 'MASTERY' | 'DISMANTLE'>(initialSubTab);
  const [slotTarget, setSlotTarget] = useState<'WEAPON' | 'SUB' | 'ARMOR'>('WEAPON');
  const [masteryKind, setMasteryKind] = useState<'WEAPON' | 'ARMOR'>('WEAPON');
  const [dismantleKind, setDismantleKind] = useState<'WEAPON' | 'ARMOR'>('WEAPON');
  const [dismantleRarity, setDismantleRarity] = useState<'ALL' | Rarity>('ALL');
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [confirmDismantle, setConfirmDismantle] = useState(false);
  const [notice, setNotice] = useState<{ kind: 'ok' | 'err'; text: string } | null>(null);

  const showNotice = (kind: 'ok' | 'err', text: string) => {
    setNotice({ kind, text });
    window.setTimeout(() => setNotice(prev => (prev?.text === text ? null : prev)), 3800);
  };

  const crystalsOwned = getInventoryCount(hunter.inventory, JEWEL_CRYSTAL_ID);
  const gemShardsOwned = getInventoryCount(hunter.inventory, GEM_SHARD_ID);
  const ownedJewels = hunter.ownedJewels || {};
  const equippedMap = hunter.equippedJewelsByItem || {};

  const activeItem: Weapon | Armor | null =
    slotTarget === 'WEAPON'
      ? hunter.equippedWeapon
      : slotTarget === 'SUB'
      ? hunter.subWeapon || null
      : hunter.equippedArmor;

  const activeSlots = activeItem ? equippedMap[activeItem.id] || [] : [];
  const activeMaxSlots = activeItem ? getItemMaxSlots(activeItem.rarity) : 0;

  const handleCraftJewel = (jewelId: string) => {
    const def = getJewelById(jewelId);
    if (!def) return;
    if (hunter.gold < def.craftCostGold) {
      showNotice('err', `ゴールドが不足しています（必要: ${def.craftCostGold.toLocaleString()} G）。`);
      return;
    }
    if (crystalsOwned < def.craftCrystalCost) {
      showNotice('err', `${JEWEL_CRYSTAL_NAME}が不足しています（必要: ${def.craftCrystalCost}個）。武具分解・釣り・派遣で入手できます。`);
      return;
    }
    let nextInv = [...hunter.inventory];
    let need = def.craftCrystalCost;
    nextInv = nextInv
      .map(it => {
        if ((it.id === JEWEL_CRYSTAL_ID || it.name === JEWEL_CRYSTAL_NAME) && need > 0) {
          const take = Math.min(it.count, need);
          need -= take;
          return { ...it, count: it.count - take };
        }
        return it;
      })
      .filter(it => it.count > 0);

    onUpdateHunter({
      gold: hunter.gold - def.craftCostGold,
      inventory: nextInv,
      ownedJewels: {
        ...ownedJewels,
        [def.id]: (ownedJewels[def.id] || 0) + 1,
      },
      weeklyPass: addWeeklyPassProgress(hunter.weeklyPass, 'forgeCount', 1),
    });
    sound.playFanfare();
    showNotice('ok', `装飾珠「${def.name}」を精錬しました！`);
  };

  const handleUpgradeJewel = (jewelId: string) => {
    const def = getJewelById(jewelId);
    if (!def) return;
    const curLv = getJewelLevel(hunter, jewelId);
    if (curLv >= JEWEL_MAX_LEVEL) {
      showNotice('err', `「${def.name}」はすでに最大レベル（Lv.${JEWEL_MAX_LEVEL}）です！`);
      return;
    }
    const cost = getJewelUpgradeCost(def, curLv);
    if (hunter.gold < cost.gold) {
      showNotice('err', `ゴールドが不足しています（必要: ${cost.gold.toLocaleString()} G）。`);
      return;
    }
    if (crystalsOwned < cost.crystals) {
      showNotice('err', `${JEWEL_CRYSTAL_NAME}が不足しています（必要: ${cost.crystals}個）。`);
      return;
    }
    let need = cost.crystals;
    const nextInv = hunter.inventory
      .map(it => {
        if ((it.id === JEWEL_CRYSTAL_ID || it.name === JEWEL_CRYSTAL_NAME) && need > 0) {
          const take = Math.min(it.count, need);
          need -= take;
          return { ...it, count: it.count - take };
        }
        return it;
      })
      .filter(it => it.count > 0);
    const nextLv = curLv + 1;
    onUpdateHunter({
      gold: hunter.gold - cost.gold,
      inventory: nextInv,
      jewelLevels: {
        ...(hunter.jewelLevels || {}),
        [jewelId]: nextLv,
      },
    });
    sound.playFanfare();
    showNotice('ok', `装飾珠「${def.name}」を Lv.${curLv} → Lv.${nextLv} に強化しました！`);
  };

  const handleEquipJewel = (jewelId: string) => {
    if (!activeItem) return;
    if ((ownedJewels[jewelId] || 0) <= 0) return;
    const def = getJewelById(jewelId);
    if (!def) return;
    const isArmorTarget = slotTarget === 'ARMOR';
    if (def.equipRestriction === 'WEAPON' && isArmorTarget) {
      showNotice('err', `「${def.name}」は武器専用です。メイン武器またはサブ武器に装着してください。`);
      return;
    }
    if (def.equipRestriction === 'ARMOR' && !isArmorTarget) {
      showNotice('err', `「${def.name}」は防具専用です。防具スロットに装着してください。`);
      return;
    }
    if (activeSlots.length >= activeMaxSlots) {
      showNotice('err', 'この装備のスロットに空きがありません。外してから装着してください。');
      return;
    }
    onUpdateHunter({
      ownedJewels: {
        ...ownedJewels,
        [jewelId]: Math.max(0, (ownedJewels[jewelId] || 0) - 1),
      },
      equippedJewelsByItem: {
        ...equippedMap,
        [activeItem.id]: [...activeSlots, jewelId],
      },
    });
    sound.playClick();
    showNotice('ok', `「${activeItem.name}」に ${def.name} を装着しました！`);
  };

  const handleUnequipJewel = (idx: number) => {
    if (!activeItem) return;
    const jId = activeSlots[idx];
    if (!jId) return;
    const nextSlots = activeSlots.filter((_, i) => i !== idx);
    onUpdateHunter({
      ownedJewels: {
        ...ownedJewels,
        [jId]: (ownedJewels[jId] || 0) + 1,
      },
      equippedJewelsByItem: {
        ...equippedMap,
        [activeItem.id]: nextSlots,
      },
    });
    sound.playClick();
  };

  const handleExchangeShards = () => {
    if (gemShardsOwned < 10) {
      showNotice('err', `${GEM_SHARD_NAME}が10個必要です。`);
      return;
    }
    const sets = Math.floor(gemShardsOwned / 10);
    let nextInv = [...hunter.inventory];
    let need = sets * 10;
    nextInv = nextInv
      .map(it => {
        if ((it.id === GEM_SHARD_ID || it.name === GEM_SHARD_NAME) && need > 0) {
          const take = Math.min(it.count, need);
          need -= take;
          return { ...it, count: it.count - take };
        }
        return it;
      })
      .filter(it => it.count > 0);
    onUpdateHunter({
      gems: hunter.gems + sets * 25,
      inventory: nextInv,
    });
    sound.playFanfare();
    showNotice('ok', `${GEM_SHARD_NAME}×${sets * 10} を 竜晶石 +${sets * 25} に精製しました！`);
  };

  // #18 Mastery list
  const masteryList = useMemo(() => {
    const map = new Map<string, { name: string; rarity: Rarity; kills: number; equipped: boolean }>();
    const wm = hunter.weaponMastery || {};
    for (const w of hunter.ownedWeapons) {
      const k = getWeaponMasteryKey(w);
      if (!k) continue;
      if (!map.has(k)) {
        map.set(k, {
          name: w.name,
          rarity: w.rarity,
          kills: wm[k] || 0,
          equipped: hunter.equippedWeapon.name === w.name || hunter.subWeapon?.name === w.name,
        });
      }
    }
    for (const [k, kills] of Object.entries(wm)) {
      if (!map.has(k)) {
        map.set(k, { name: k, rarity: 'R', kills, equipped: hunter.equippedWeapon.name === k });
      }
    }
    return [...map.values()].sort((a, b) => Number(b.equipped) - Number(a.equipped) || b.kills - a.kills);
  }, [hunter.ownedWeapons, hunter.weaponMastery, hunter.equippedWeapon, hunter.subWeapon]);

  const armorMasteryList = useMemo(() => {
    const map = new Map<string, { name: string; rarity: Rarity; battles: number; equipped: boolean }>();
    const am = hunter.armorMastery || {};
    for (const a of hunter.ownedArmors) {
      const k = getArmorMasteryKey(a);
      if (!k) continue;
      if (!map.has(k)) {
        map.set(k, {
          name: a.name,
          rarity: a.rarity,
          battles: am[k] || 0,
          equipped: hunter.equippedArmor.name === a.name,
        });
      }
    }
    for (const [k, battles] of Object.entries(am)) {
      if (!map.has(k)) {
        map.set(k, { name: k, rarity: 'R', battles, equipped: hunter.equippedArmor.name === k });
      }
    }
    return [...map.values()].sort((a, b) => Number(b.equipped) - Number(a.equipped) || b.battles - a.battles);
  }, [hunter.ownedArmors, hunter.armorMastery, hunter.equippedArmor]);

  const handleClaimMastery = (weaponName: string, level: number, gems: number, crystals: number) => {
    const key = `${weaponName}__lv${level}`;
    const claimed = hunter.claimedMasteryMilestones || [];
    if (claimed.includes(key)) return;
    const nextInv = addInventoryItemCount(
      hunter.inventory,
      {
        id: JEWEL_CRYSTAL_ID,
        name: JEWEL_CRYSTAL_NAME,
        type: 'MATERIAL',
        description: '装飾珠の精錬に使う輝く結晶。分解・釣り・派遣で入手可能。',
        sellPrice: 200,
      },
      crystals
    );
    onUpdateHunter({
      gems: hunter.gems + gems,
      inventory: nextInv,
      claimedMasteryMilestones: [...claimed, key],
    });
    sound.playFanfare();
    showNotice('ok', `「${weaponName}」熟練Lv.${level} 達成報酬！ +${gems.toLocaleString()}竜晶石 / ${JEWEL_CRYSTAL_NAME}×${crystals}`);
  };

  const handleClaimArmorMastery = (armorName: string, level: number, gems: number, crystals: number) => {
    const key = `${armorName}__lv${level}`;
    const claimed = hunter.claimedArmorMasteryMilestones || [];
    if (claimed.includes(key)) return;
    const nextInv = addInventoryItemCount(
      hunter.inventory,
      {
        id: JEWEL_CRYSTAL_ID,
        name: JEWEL_CRYSTAL_NAME,
        type: 'MATERIAL',
        description: '装飾珠の精錬に使う輝く結晶。分解・釣り・派遣で入手可能。',
        sellPrice: 200,
      },
      crystals
    );
    onUpdateHunter({
      gems: hunter.gems + gems,
      inventory: nextInv,
      claimedArmorMasteryMilestones: [...claimed, key],
    });
    sound.playFanfare();
    showNotice('ok', `防具「${armorName}」熟練Lv.${level} 達成報酬！ +${gems.toLocaleString()}竜晶石 / ${JEWEL_CRYSTAL_NAME}×${crystals}`);
  };

  // #20 Dismantle candidates (exclude equipped & pet-equipped)
  const petWeaponIds = new Set((hunter.recruitedMonsters || []).map(m => m.equippedWeapon?.id).filter(Boolean));
  const petArmorIds = new Set((hunter.recruitedMonsters || []).map(m => m.equippedArmor?.id).filter(Boolean));

  const dismantleCandidates: Array<Weapon | Armor> = useMemo(() => {
    const src: Array<Weapon | Armor> =
      dismantleKind === 'WEAPON'
        ? hunter.ownedWeapons.filter(
            w => w.id !== hunter.equippedWeapon.id && w.id !== hunter.subWeapon?.id && !petWeaponIds.has(w.id)
          )
        : hunter.ownedArmors.filter(a => a.id !== hunter.equippedArmor.id && !petArmorIds.has(a.id));
    return src.filter(it => (dismantleRarity === 'ALL' ? true : it.rarity === dismantleRarity));
  }, [dismantleKind, dismantleRarity, hunter.ownedWeapons, hunter.ownedArmors, hunter.equippedWeapon.id, hunter.subWeapon?.id, hunter.equippedArmor.id, hunter.recruitedMonsters]);

  const selectedItems = dismantleCandidates.filter(it => selectedIds.includes(it.id));
  const totalYield = selectedItems.reduce(
    (acc, it) => {
      const y = getDismantleYield(it);
      return {
        gold: acc.gold + y.gold,
        stones: acc.stones + y.stones,
        crystals: acc.crystals + y.crystals,
        gemShards: acc.gemShards + y.gemShards,
        directGems: acc.directGems + y.directGems,
      };
    },
    { gold: 0, stones: 0, crystals: 0, gemShards: 0, directGems: 0 }
  );

  const executeDismantle = () => {
    if (selectedItems.length === 0) return;
    const removeSet = new Set(selectedItems.map(it => it.id));
    let nextInv = [...hunter.inventory];
    nextInv = addInventoryItemCount(
      nextInv,
      {
        id: dismantleKind === 'WEAPON' ? UPGRADE_STONE_ID : ARMOR_SPHERE_ID,
        name: dismantleKind === 'WEAPON' ? UPGRADE_STONE_NAME : ARMOR_SPHERE_NAME,
        type: 'UPGRADE_MAT',
        description: '装備の強化に使う素材。',
        sellPrice: 120,
      },
      totalYield.stones
    );
    nextInv = addInventoryItemCount(
      nextInv,
      {
        id: JEWEL_CRYSTAL_ID,
        name: JEWEL_CRYSTAL_NAME,
        type: 'MATERIAL',
        description: '装飾珠の精錬に使う輝く結晶。',
        sellPrice: 200,
      },
      totalYield.crystals
    );
    nextInv = addInventoryItemCount(
      nextInv,
      {
        id: GEM_SHARD_ID,
        name: GEM_SHARD_NAME,
        type: 'MATERIAL',
        description: '10個集めると竜晶石25個に精製可能。',
        sellPrice: 80,
      },
      totalYield.gemShards
    );
    // Return any socketed jewels safely
    const nextJewels = { ...ownedJewels };
    const nextEquippedMap = { ...equippedMap };
    for (const id of removeSet) {
      const socketed = nextEquippedMap[id] || [];
      for (const jId of socketed) nextJewels[jId] = (nextJewels[jId] || 0) + 1;
      delete nextEquippedMap[id];
    }

    onUpdateHunter({
      gold: hunter.gold + totalYield.gold,
      gems: hunter.gems + totalYield.directGems,
      ownedWeapons: dismantleKind === 'WEAPON' ? hunter.ownedWeapons.filter(w => !removeSet.has(w.id)) : hunter.ownedWeapons,
      ownedArmors: dismantleKind === 'ARMOR' ? hunter.ownedArmors.filter(a => !removeSet.has(a.id)) : hunter.ownedArmors,
      inventory: nextInv,
      ownedJewels: nextJewels,
      equippedJewelsByItem: nextEquippedMap,
      dismantleCount: (hunter.dismantleCount || 0) + selectedItems.length,
      weeklyPass: addWeeklyPassProgress(hunter.weeklyPass, 'dismantleCount', selectedItems.length),
    });
    sound.playSlash(true);
    showNotice(
      'ok',
      `${selectedItems.length}個を分解！ +${totalYield.gold.toLocaleString()}G / ${JEWEL_CRYSTAL_NAME}×${totalYield.crystals} / ${GEM_SHARD_NAME}×${totalYield.gemShards}`
    );
    setSelectedIds([]);
    setConfirmDismantle(false);
  };

  return (
    <div className="w-full max-w-6xl mx-auto px-3 sm:px-5 py-6 space-y-5">
      <div className="royal-surface rounded-2xl p-5 sm:p-6 space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="text-[11px] font-bold tracking-[0.18em] text-[#d4af57]">FORGE & REFINING LAB</div>
            <h1 className="text-2xl font-black font-serif royal-text-gold">
              装飾珠・武器熟練度・武具分解ラボ
            </h1>
            <p className="text-xs text-stone-300 mt-1">
              装飾珠の装着で自由なビルド構築、武器の使い込み熟練度ボーナス、余剰武具のリサイクル分解を一括管理。
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <div className="px-3 py-2 rounded-xl bg-black/70 border border-cyan-500/40 text-xs font-mono">
              <span className="text-stone-400 mr-1.5">{JEWEL_CRYSTAL_NAME}</span>
              <span className="text-cyan-300 font-black">{crystalsOwned.toLocaleString()}</span>
            </div>
            <button
              type="button"
              onClick={handleExchangeShards}
              disabled={gemShardsOwned < 10}
              className="px-3 py-2 rounded-xl bg-indigo-950/70 hover:bg-indigo-900/70 disabled:opacity-45 border border-indigo-400/50 text-xs font-bold text-indigo-100 flex items-center gap-1.5"
            >
              <DragonGemIcon className="w-3.5 h-3.5" />
              <span>欠片 {gemShardsOwned} → 精製(10個=25晶)</span>
            </button>
          </div>
        </div>

        <div className="grid grid-cols-3 gap-2">
          {[
            { id: 'JEWELS', label: '装飾珠スロット＆強化', icon: 'diamond' },
            { id: 'MASTERY', label: '武具熟練度', icon: 'military_tech' },
            { id: 'DISMANTLE', label: '分解・リサイクル', icon: 'recycling' },
          ].map(t => (
            <button
              key={t.id}
              type="button"
              onClick={() => { sound.playClick(); setSubTab(t.id as any); setConfirmDismantle(false); }}
              className={`py-2.5 px-3 rounded-xl border text-xs font-black flex items-center justify-center gap-1.5 transition-all ${
                subTab === t.id
                  ? 'bg-gradient-to-b from-[#e5c874] to-[#b58d34] text-[#141008] border-[#f7e7b8]'
                  : 'bg-stone-950 text-stone-300 border-stone-800 hover:border-[#c9a44c]/50'
              }`}
            >
              <span className="material-symbols-outlined text-[16px]">{t.icon}</span>
              <span>{t.label}</span>
            </button>
          ))}
        </div>
      </div>

      {notice && (
        <div className={`px-4 py-3 rounded-xl border text-xs font-bold ${
          notice.kind === 'ok'
            ? 'bg-emerald-950/70 border-emerald-500/60 text-emerald-200'
            : 'bg-rose-950/70 border-rose-500/60 text-rose-200'
        }`}>
          {notice.text}
        </div>
      )}

      {subTab === 'JEWELS' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          {/* Active Slots Panel */}
          <div className="lg:col-span-5 bg-slate-900 border border-slate-800 rounded-2xl p-4 space-y-4">
            <h2 className="text-sm font-black text-amber-300 font-serif flex items-center gap-1.5">
              <span className="material-symbols-outlined text-base">tune</span>
              <span>装備スロット管理</span>
            </h2>
            <div className="grid grid-cols-3 gap-1.5">
              <button
                type="button"
                onClick={() => setSlotTarget('WEAPON')}
                className={`py-2 rounded-lg text-[11px] font-bold border ${slotTarget === 'WEAPON' ? 'bg-amber-400 text-slate-950 border-amber-300' : 'bg-slate-950 text-slate-300 border-slate-800'}`}
              >
                メイン武器
              </button>
              <button
                type="button"
                onClick={() => setSlotTarget('SUB')}
                disabled={!hunter.subWeapon}
                className={`py-2 rounded-lg text-[11px] font-bold border disabled:opacity-40 ${slotTarget === 'SUB' ? 'bg-amber-400 text-slate-950 border-amber-300' : 'bg-slate-950 text-slate-300 border-slate-800'}`}
              >
                サブ武器
              </button>
              <button
                type="button"
                onClick={() => setSlotTarget('ARMOR')}
                className={`py-2 rounded-lg text-[11px] font-bold border ${slotTarget === 'ARMOR' ? 'bg-amber-400 text-slate-950 border-amber-300' : 'bg-slate-950 text-slate-300 border-slate-800'}`}
              >
                防具
              </button>
            </div>

            {activeItem && (
              <div className="p-3.5 rounded-xl bg-slate-950 border border-slate-800 space-y-3">
                <div className="flex items-center justify-between">
                  <div className="font-bold text-sm text-slate-100 truncate">{activeItem.name}</div>
                  <span className="text-[11px] font-mono text-amber-300 shrink-0">
                    {activeSlots.length} / {activeMaxSlots} スロット
                  </span>
                </div>
                <div className="space-y-2">
                  {Array.from({ length: activeMaxSlots }).map((_, idx) => {
                    const jId = activeSlots[idx];
                    const def = jId ? getJewelById(jId) : null;
                    const lv = def ? getJewelLevel(hunter, def.id) : 1;
                    const scaled = def ? getScaledJewelBonus(def, lv) : null;
                    const upCost = def && lv < JEWEL_MAX_LEVEL ? getJewelUpgradeCost(def, lv) : null;
                    const canUp = Boolean(upCost && hunter.gold >= upCost.gold && crystalsOwned >= upCost.crystals);
                    return (
                      <div
                        key={idx}
                        className={`p-2.5 rounded-lg border flex items-center justify-between gap-2 ${
                          def ? def.colorClass : 'border-dashed border-slate-700 bg-slate-900/50 text-slate-500'
                        }`}
                      >
                        {def ? (
                          <>
                            <div className="flex items-center gap-2 min-w-0">
                              <span className="material-symbols-outlined text-base shrink-0">{def.iconSymbol}</span>
                              <div className="min-w-0">
                                <div className="text-xs font-black truncate flex items-center gap-1">
                                  <span>{def.name}</span>
                                  <span className="text-[9px] font-mono px-1 rounded bg-black/50 text-amber-300 border border-amber-400/40">
                                    Lv.{lv}/{JEWEL_MAX_LEVEL}
                                  </span>
                                </div>
                                <div className="text-[10px] opacity-90">{scaled ? formatJewelBonus(scaled) : def.description}</div>
                              </div>
                            </div>
                            <div className="flex items-center gap-1 shrink-0">
                              {upCost && (
                                <button
                                  type="button"
                                  disabled={!canUp}
                                  onClick={() => handleUpgradeJewel(def.id)}
                                  title={`強化: ${upCost.gold.toLocaleString()}G + 晶${upCost.crystals}`}
                                  className="px-2 py-1 rounded bg-emerald-500/85 hover:bg-emerald-400 disabled:opacity-35 text-slate-950 text-[10px] font-black"
                                >
                                  強化
                                </button>
                              )}
                              <button
                                type="button"
                                onClick={() => handleUnequipJewel(idx)}
                                className="px-2 py-1 rounded bg-black/40 hover:bg-black/70 text-[10px] font-bold"
                              >
                                外す
                              </button>
                            </div>
                          </>
                        ) : (
                          <div className="text-[11px]">空きスロット #{idx + 1}（右の一覧から装着）</div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>

          {/* Jewel Craft & Inventory */}
          <div className="lg:col-span-7 bg-slate-900 border border-slate-800 rounded-2xl p-4 space-y-3">
            <h2 className="text-sm font-black text-cyan-300 font-serif flex items-center gap-1.5">
              <span className="material-symbols-outlined text-base">diamond</span>
              <span>装飾珠一覧（精錬＆装着）</span>
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 max-h-[540px] overflow-y-auto pr-1">
              {JEWELS_DATABASE.map(def => {
                const count = ownedJewels[def.id] || 0;
                const lv = getJewelLevel(hunter, def.id);
                const scaled = getScaledJewelBonus(def, lv);
                const upCost = lv < JEWEL_MAX_LEVEL ? getJewelUpgradeCost(def, lv) : null;
                const canCraft = hunter.gold >= def.craftCostGold && crystalsOwned >= def.craftCrystalCost;
                const canUp = Boolean(upCost && hunter.gold >= upCost.gold && crystalsOwned >= upCost.crystals);
                const isArmorTarget = slotTarget === 'ARMOR';
                const restrictionBlocked =
                  (def.equipRestriction === 'WEAPON' && isArmorTarget) ||
                  (def.equipRestriction === 'ARMOR' && !isArmorTarget);
                return (
                  <div key={def.id} className={`p-3 rounded-xl border space-y-2 ${def.colorClass}`}>
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2 min-w-0">
                        <span className="material-symbols-outlined text-lg shrink-0">{def.iconSymbol}</span>
                        <div className="min-w-0">
                          <div className="text-xs font-black truncate flex items-center gap-1.5">
                            <span>{def.name}</span>
                            <span className="text-[9px] font-mono px-1 rounded bg-black/50 text-amber-300 border border-amber-400/40 shrink-0">
                              Lv.{lv}/{JEWEL_MAX_LEVEL}
                            </span>
                          </div>
                          <div className="text-[10px] opacity-80 flex items-center gap-1.5 flex-wrap">
                            <span>{def.rarity} · 所持 {count}個</span>
                            {def.equipRestriction === 'WEAPON' && (
                              <span className="px-1.5 py-0.2 rounded bg-rose-500/25 text-rose-200 border border-rose-400/50 text-[9px] font-bold">武器専用</span>
                            )}
                            {def.equipRestriction === 'ARMOR' && (
                              <span className="px-1.5 py-0.2 rounded bg-cyan-500/25 text-cyan-200 border border-cyan-400/50 text-[9px] font-bold">防具専用</span>
                            )}
                          </div>
                        </div>
                      </div>
                    </div>
                    <div className="text-[11px] font-bold text-slate-100">
                      {formatJewelBonus(scaled)}
                      {lv > 1 && <span className="ml-1 text-[9px] text-emerald-300 font-mono">(強化済)</span>}
                    </div>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        disabled={!canCraft}
                        onClick={() => handleCraftJewel(def.id)}
                        className="flex-1 py-1.5 rounded-lg bg-slate-950/80 hover:bg-slate-900 disabled:opacity-40 border border-white/15 text-[10px] font-bold text-amber-200 flex items-center justify-center gap-1"
                      >
                        <GoldCoinIcon className="w-3 h-3" />
                        <span>{def.craftCostGold.toLocaleString()} + 晶{def.craftCrystalCost}</span>
                      </button>
                      <button
                        type="button"
                        disabled={count <= 0 || !activeItem || activeSlots.length >= activeMaxSlots || restrictionBlocked}
                        onClick={() => handleEquipJewel(def.id)}
                        className="px-3 py-1.5 rounded-lg bg-amber-400 hover:bg-amber-300 disabled:opacity-35 text-slate-950 text-[10px] font-black"
                      >
                        {restrictionBlocked ? (def.equipRestriction === 'WEAPON' ? '武器用' : '防具用') : '装着'}
                      </button>
                    </div>
                    {upCost ? (
                      <button
                        type="button"
                        disabled={!canUp}
                        onClick={() => handleUpgradeJewel(def.id)}
                        className="w-full py-1 rounded-lg bg-emerald-950/80 hover:bg-emerald-900/90 disabled:opacity-40 border border-emerald-400/40 text-emerald-200 text-[10px] font-bold flex items-center justify-center gap-1 font-mono"
                      >
                        <span className="material-symbols-outlined text-[12px]">upgrade</span>
                        <span>Lv.{lv}→{lv + 1} 強化 ({upCost.gold.toLocaleString()}G + 晶{upCost.crystals})</span>
                      </button>
                    ) : (
                      <div className="w-full py-1 text-center rounded-lg bg-amber-950/40 border border-amber-400/30 text-[10px] font-black text-amber-300">
                        最大レベル到達（Lv.{JEWEL_MAX_LEVEL} MAX）
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {subTab === 'MASTERY' && (
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 sm:p-5 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className="text-sm font-black text-amber-300 font-serif">
                {masteryKind === 'WEAPON' ? '武器熟練度・愛着レベル' : '防具熟練度・鉄壁レベル'}
              </h2>
              <p className="text-[11px] text-slate-400">
                {masteryKind === 'WEAPON' ? (
                  <>
                    戦闘勝利ごとに装備中の武器（二刀流時はサブも）の熟練度が上昇！ 1Lvごとに <strong className="text-rose-300">ATK+2% / 会心+0.8%</strong> 強化。
                  </>
                ) : (
                  <>
                    戦闘勝利ごとに装備中の防具の熟練度が上昇！ 1Lvごとに <strong className="text-sky-300">DEF+2% / HP+1% / 軽減+0.7%</strong> 強化。
                  </>
                )}
              </p>
            </div>
            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={() => { sound.playClick(); setMasteryKind('WEAPON'); }}
                className={`px-3 py-1.5 rounded-lg text-xs font-black border ${masteryKind === 'WEAPON' ? 'bg-amber-400 text-slate-950 border-amber-300' : 'bg-slate-950 text-slate-300 border-slate-800'}`}
              >
                武器熟練度
              </button>
              <button
                type="button"
                onClick={() => { sound.playClick(); setMasteryKind('ARMOR'); }}
                className={`px-3 py-1.5 rounded-lg text-xs font-black border ${masteryKind === 'ARMOR' ? 'bg-sky-400 text-slate-950 border-sky-300' : 'bg-slate-950 text-slate-300 border-slate-800'}`}
              >
                防具熟練度
              </button>
            </div>
          </div>

          {masteryKind === 'WEAPON' ? (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 max-h-[580px] overflow-y-auto pr-1">
              {masteryList.map(entry => {
                const info = getWeaponMasteryInfo(entry.kills);
                const claimed = hunter.claimedMasteryMilestones || [];
                return (
                  <div
                    key={entry.name}
                    className={`p-3.5 rounded-xl border space-y-2.5 ${
                      entry.equipped
                        ? 'bg-amber-950/20 border-amber-400/60'
                        : 'bg-slate-950 border-slate-800'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <span className="text-xs font-black text-slate-100 truncate">{entry.name}</span>
                          {entry.equipped && (
                            <span className="px-1.5 py-0.5 rounded bg-amber-400 text-slate-950 text-[9px] font-black shrink-0">装備中</span>
                          )}
                        </div>
                        <div className="text-[10px] font-mono text-amber-300">
                          熟練 Lv.{info.level} · 討伐 {info.kills}回 · ATK+{info.atkPctBonus}% / 会心+{info.critBonus}%
                        </div>
                      </div>
                    </div>
                    <div className="space-y-1">
                      <div className="h-2 rounded-full bg-slate-800 overflow-hidden">
                        <div className="h-full bg-gradient-to-r from-amber-500 to-rose-400" style={{ width: `${info.progressPct}%` }} />
                      </div>
                      <div className="text-[10px] font-mono text-slate-400 text-right">
                        {info.currentIntoLevel} / {info.neededForNext} ({info.progressPct}%)
                      </div>
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {MASTERY_MILESTONES.map(ms => {
                        const key = `${entry.name}__lv${ms.level}`;
                        const isClaimed = claimed.includes(key);
                        const reached = info.level >= ms.level;
                        return (
                          <button
                            key={ms.level}
                            type="button"
                            disabled={!reached || isClaimed}
                            onClick={() => handleClaimMastery(entry.name, ms.level, ms.gems, ms.crystals)}
                            className={`px-2 py-1 rounded text-[10px] font-bold border ${
                              isClaimed
                                ? 'bg-emerald-950/50 border-emerald-700/50 text-emerald-300'
                                : reached
                                ? 'bg-amber-400 hover:bg-amber-300 border-amber-300 text-slate-950'
                                : 'bg-slate-900 border-slate-800 text-slate-500'
                            }`}
                          >
                            {isClaimed ? `Lv.${ms.level} 済` : `Lv.${ms.level}: ${ms.gems}晶`}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 max-h-[580px] overflow-y-auto pr-1">
              {armorMasteryList.map(entry => {
                const info = getArmorMasteryInfo(entry.battles);
                const claimed = hunter.claimedArmorMasteryMilestones || [];
                return (
                  <div
                    key={entry.name}
                    className={`p-3.5 rounded-xl border space-y-2.5 ${
                      entry.equipped
                        ? 'bg-sky-950/20 border-sky-400/60'
                        : 'bg-slate-950 border-slate-800'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <span className="text-xs font-black text-slate-100 truncate">{entry.name}</span>
                          {entry.equipped && (
                            <span className="px-1.5 py-0.5 rounded bg-sky-400 text-slate-950 text-[9px] font-black shrink-0">装備中</span>
                          )}
                        </div>
                        <div className="text-[10px] font-mono text-sky-300">
                          熟練 Lv.{info.level} · 着用勝利 {info.battles}回 · DEF+{info.defPctBonus}% / HP+{info.hpPctBonus}% / 軽減+{info.damageCutBonus}%
                        </div>
                      </div>
                    </div>
                    <div className="space-y-1">
                      <div className="h-2 rounded-full bg-slate-800 overflow-hidden">
                        <div className="h-full bg-gradient-to-r from-sky-500 to-cyan-300" style={{ width: `${info.progressPct}%` }} />
                      </div>
                      <div className="text-[10px] font-mono text-slate-400 text-right">
                        {info.currentIntoLevel} / {info.neededForNext} ({info.progressPct}%)
                      </div>
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {MASTERY_MILESTONES.map(ms => {
                        const key = `${entry.name}__lv${ms.level}`;
                        const isClaimed = claimed.includes(key);
                        const reached = info.level >= ms.level;
                        return (
                          <button
                            key={ms.level}
                            type="button"
                            disabled={!reached || isClaimed}
                            onClick={() => handleClaimArmorMastery(entry.name, ms.level, ms.gems, ms.crystals)}
                            className={`px-2 py-1 rounded text-[10px] font-bold border ${
                              isClaimed
                                ? 'bg-emerald-950/50 border-emerald-700/50 text-emerald-300'
                                : reached
                                ? 'bg-sky-400 hover:bg-sky-300 border-sky-300 text-slate-950'
                                : 'bg-slate-900 border-slate-800 text-slate-500'
                            }`}
                          >
                            {isClaimed ? `Lv.${ms.level} 済` : `Lv.${ms.level}: ${ms.gems}晶`}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {subTab === 'DISMANTLE' && (
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 sm:p-5 space-y-4">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => { setDismantleKind('WEAPON'); setSelectedIds([]); setConfirmDismantle(false); }}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold border ${dismantleKind === 'WEAPON' ? 'bg-amber-400 text-slate-950 border-amber-300' : 'bg-slate-950 text-slate-300 border-slate-800'}`}
              >
                余剰武器
              </button>
              <button
                type="button"
                onClick={() => { setDismantleKind('ARMOR'); setSelectedIds([]); setConfirmDismantle(false); }}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold border ${dismantleKind === 'ARMOR' ? 'bg-amber-400 text-slate-950 border-amber-300' : 'bg-slate-950 text-slate-300 border-slate-800'}`}
              >
                余剰防具
              </button>
              <select
                value={dismantleRarity}
                onChange={e => { setDismantleRarity(e.target.value as any); setSelectedIds([]); setConfirmDismantle(false); }}
                className="px-2.5 py-1.5 rounded-lg bg-slate-950 border border-slate-700 text-xs text-slate-200"
              >
                <option value="ALL">全レアリティ</option>
                {DISMANTLE_RARITIES.map(r => (
                  <option key={r} value={r}>{r}のみ</option>
                ))}
              </select>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  setSelectedIds(dismantleCandidates.map(it => it.id));
                  setConfirmDismantle(false);
                }}
                className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-bold text-slate-200"
              >
                表示中を全選択
              </button>
              <button
                type="button"
                onClick={() => { setSelectedIds([]); setConfirmDismantle(false); }}
                className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-bold text-slate-300"
              >
                解除
              </button>
            </div>
          </div>

          <div className="text-[11px] text-slate-400">
            ※ 現在装備中・サブ武器・オトモ装備中の武具は安全のため一覧に表示されません。装着中の装飾珠は自動で返却されます。
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2 max-h-[380px] overflow-y-auto pr-1">
            {dismantleCandidates.length === 0 ? (
              <div className="col-span-full py-10 text-center text-xs text-slate-500">
                分解できる余剰{dismantleKind === 'WEAPON' ? '武器' : '防具'}がありません。
              </div>
            ) : (
              dismantleCandidates.map(it => {
                const picked = selectedIds.includes(it.id);
                const y = getDismantleYield(it);
                return (
                  <button
                    key={it.id}
                    type="button"
                    onClick={() => {
                      sound.playClick();
                      setConfirmDismantle(false);
                      setSelectedIds(prev => (prev.includes(it.id) ? prev.filter(x => x !== it.id) : [...prev, it.id]));
                    }}
                    className={`p-3 rounded-xl border text-left transition-all ${
                      picked
                        ? 'bg-rose-950/50 border-rose-400 ring-1 ring-rose-400/70'
                        : 'bg-slate-950 border-slate-800 hover:border-slate-600'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold text-slate-100 truncate">{it.name}</span>
                      <span className="text-[10px] font-mono text-amber-300 shrink-0">{it.rarity} Lv.{it.level}</span>
                    </div>
                    <div className="text-[10px] font-mono text-slate-400 mt-1">
                      +{y.gold}G / 晶{y.crystals} / 欠片{y.gemShards}{y.directGems > 0 ? ` / 竜晶石${y.directGems}` : ''}
                    </div>
                  </button>
                );
              })
            )}
          </div>

          {selectedItems.length > 0 && (
            <div className="p-4 rounded-xl bg-rose-950/30 border border-rose-500/50 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="text-xs space-y-0.5">
                <div className="font-black text-rose-200">{selectedItems.length}個を選択中 — 獲得予定:</div>
                <div className="font-mono text-amber-200">
                  +{totalYield.gold.toLocaleString()}G · {dismantleKind === 'WEAPON' ? UPGRADE_STONE_NAME : ARMOR_SPHERE_NAME}×{totalYield.stones} · {JEWEL_CRYSTAL_NAME}×{totalYield.crystals} · {GEM_SHARD_NAME}×{totalYield.gemShards}
                  {totalYield.directGems > 0 ? ` · 竜晶石+${totalYield.directGems}` : ''}
                </div>
              </div>
              {!confirmDismantle ? (
                <button
                  type="button"
                  onClick={() => setConfirmDismantle(true)}
                  className="px-4 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-black shrink-0"
                >
                  分解を確認する
                </button>
              ) : (
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={executeDismantle}
                    className="px-4 py-2.5 rounded-xl bg-rose-500 hover:bg-rose-400 text-white text-xs font-black"
                  >
                    本当に分解する
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmDismantle(false)}
                    className="px-3 py-2.5 rounded-xl bg-slate-800 text-slate-200 text-xs font-bold"
                  >
                    キャンセル
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
