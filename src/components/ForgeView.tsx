import React, { useEffect, useState } from 'react';
import { Hammer, Check, Sparkles, Filter, Search, Swords, X } from 'lucide-react';
import { Accessory, Armor, HunterState, Monster, Rarity, Weapon } from '../types/game';
import { WEAPONS_DATABASE } from '../data/weaponsData';
import { ARMORS_DATABASE } from '../data/armorsData';
import { ACCESSORIES_DATABASE, formatAccessoryEffects } from '../data/accessoriesData';
import { getMonstersDroppingMaterial, MONSTERS_DATABASE } from '../data/monstersData';
import { addWeeklyPassProgress } from '../data/newFeaturesData';
import { VisualBadge } from './VisualBadge';
import { sound } from '../utils/audio';

export type ForgeDetailItem =
  | { kind: 'WEAPON'; item: Weapon }
  | { kind: 'ARMOR'; item: Armor }
  | { kind: 'ACCESSORY'; item: Accessory };

export interface ForgeBattleOrigin {
  from: 'FORGE';
  forgeTab: 'WEAPONS' | 'ARMOR' | 'ACCESSORIES';
  forgeDetail: ForgeDetailItem | null;
}

interface ForgeViewProps {
  hunter: HunterState;
  onUpdateHunter: (updated: Partial<HunterState>) => void;
  onBlessingPull?: (item: { itemType: 'WEAPON' | 'ARMOR'; name: string; rarity: Rarity; sourceLabel?: string }) => void;
  onFightMonster?: (monster: Monster, origin?: ForgeBattleOrigin) => void;
  initialTab?: 'WEAPONS' | 'ARMOR' | 'ACCESSORIES';
  initialDetailTarget?: ForgeDetailItem | null;
  onConsumeInitialState?: () => void;
}

const getForgeDifficulty = (rarity: Rarity): { label: string; cls: string } => {
  if (rarity === 'N' || rarity === 'UC') return { label: '易', cls: 'bg-emerald-950/70 text-emerald-300 border-emerald-700/50' };
  if (rarity === 'R' || rarity === 'SR') return { label: '並', cls: 'bg-sky-950/70 text-sky-300 border-sky-700/50' };
  if (rarity === 'SSR' || rarity === 'UR') return { label: '難', cls: 'bg-amber-950/70 text-amber-300 border-amber-700/50' };
  if (rarity === 'LR' || rarity === 'SEC') return { label: '極難', cls: 'bg-orange-950/70 text-orange-300 border-orange-700/50' };
  return { label: '禁忌', cls: 'bg-rose-950/70 text-rose-300 border-rose-600/60' };
};

export const ForgeView: React.FC<ForgeViewProps> = ({
  hunter,
  onUpdateHunter,
  onBlessingPull,
  onFightMonster,
  initialTab,
  initialDetailTarget,
  onConsumeInitialState,
}) => {
  const [tab, setTab] = useState<'WEAPONS' | 'ARMOR' | 'ACCESSORIES'>(initialTab || 'WEAPONS');
  const [filterType, setFilterType] = useState<string>('ALL');
  const [filterRarity, setFilterRarity] = useState<string>('ALL');
  const [onlyCraftable, setOnlyCraftable] = useState<boolean>(true);
  const [detailTarget, setDetailTarget] = useState<ForgeDetailItem | null>(initialDetailTarget || null);

  useEffect(() => {
    if (initialTab || initialDetailTarget) {
      if (initialTab) setTab(initialTab);
      if (initialDetailTarget) setDetailTarget(initialDetailTarget);
      onConsumeInitialState?.();
    }
  }, [initialTab, initialDetailTarget, onConsumeInitialState]);

  const canCraft = (reqMaterials: Array<{ name: string; count: number }>, cost: number) => {
    if (hunter.gold < cost) return false;
    for (const req of reqMaterials) {
      const invItem = hunter.inventory.find(i => i.name === req.name);
      if (!invItem || invItem.count < req.count) return false;
    }
    return true;
  };

  const consumeMaterials = (reqMaterials: Array<{ name: string; count: number }>) => {
    let updatedInv = [...hunter.inventory];
    for (const req of reqMaterials) {
      updatedInv = updatedInv.map(i =>
        i.name === req.name ? { ...i, count: i.count - req.count } : i
      );
    }
    return updatedInv;
  };

  const handleCraftWeapon = (weapon: Weapon) => {
    if (!canCraft(weapon.requiredMaterials, weapon.cost)) return;
    sound.playSlash(true);
    const updatedInv = consumeMaterials(weapon.requiredMaterials);
    onUpdateHunter({
      gold: hunter.gold - weapon.cost,
      equippedWeapon: weapon,
      ownedWeapons: hunter.ownedWeapons.some(w => w.id === weapon.id)
        ? hunter.ownedWeapons
        : [...hunter.ownedWeapons, weapon],
      inventory: updatedInv,
      weeklyPass: addWeeklyPassProgress(hunter.weeklyPass, 'forgeCount', 1),
    });
    if (onBlessingPull && ['SSR', 'UR', 'LR', 'SEC', 'GOD', 'GOD+', 'EARTH', 'UNIVERSE', 'ULTIMATE', 'ETR', 'GXR', 'EX', 'INFINITY', 'INF+'].includes(weapon.rarity)) {
      onBlessingPull({ itemType: 'WEAPON', name: weapon.name, rarity: weapon.rarity, sourceLabel: '武具錬成' });
    }
  };

  const handleCraftArmor = (armor: Armor) => {
    if (!canCraft(armor.requiredMaterials, armor.cost)) return;
    sound.playMagic('heal');
    const updatedInv = consumeMaterials(armor.requiredMaterials);
    onUpdateHunter({
      gold: hunter.gold - armor.cost,
      equippedArmor: armor,
      ownedArmors: hunter.ownedArmors.some(a => a.id === armor.id)
        ? hunter.ownedArmors
        : [...hunter.ownedArmors, armor],
      inventory: updatedInv,
      weeklyPass: addWeeklyPassProgress(hunter.weeklyPass, 'forgeCount', 1),
    });
    if (onBlessingPull && ['SSR', 'UR', 'LR', 'SEC', 'GOD', 'GOD+', 'EARTH', 'UNIVERSE', 'ULTIMATE', 'ETR', 'GXR', 'EX', 'INFINITY', 'INF+'].includes(armor.rarity)) {
      onBlessingPull({ itemType: 'ARMOR', name: armor.name, rarity: armor.rarity, sourceLabel: '武具錬成' });
    }
  };

  const handleCraftAccessory = (acc: Accessory) => {
    if (!canCraft(acc.requiredMaterials, acc.cost)) return;
    sound.playFanfare();
    const updatedInv = consumeMaterials(acc.requiredMaterials);
    const prevOwned = Array.isArray(hunter.ownedAccessories) ? hunter.ownedAccessories : [];
    onUpdateHunter({
      gold: hunter.gold - acc.cost,
      equippedAccessory: acc,
      ownedAccessories: prevOwned.some(a => a.id === acc.id) ? prevOwned : [...prevOwned, acc],
      inventory: updatedInv,
      weeklyPass: addWeeklyPassProgress(hunter.weeklyPass, 'forgeCount', 1),
    });
  };

  const handleHuntMonsterById = (monsterId: string) => {
    if (!onFightMonster) return;
    const found = MONSTERS_DATABASE.find(m => m.id === monsterId);
    if (!found) return;
    sound.playClick();
    const origin: ForgeBattleOrigin = {
      from: 'FORGE',
      forgeTab: tab,
      forgeDetail: detailTarget,
    };
    setDetailTarget(null);
    onFightMonster(found, origin);
  };

  const isTrulyCraftable = (item: { isCraftable: boolean; isGachaExclusive?: boolean; isDungeonExclusive?: boolean; isNewYearExclusive?: boolean }) =>
    Boolean(item.isCraftable && !item.isGachaExclusive && !item.isDungeonExclusive && !item.isNewYearExclusive);

  const filteredWeapons = WEAPONS_DATABASE.filter(w => {
    if (onlyCraftable && !isTrulyCraftable(w)) return false;
    if (filterType !== 'ALL' && w.type !== filterType) return false;
    if (filterRarity !== 'ALL' && w.rarity !== filterRarity) return false;
    return true;
  });

  const filteredArmors = ARMORS_DATABASE.filter(a => {
    if (onlyCraftable && !isTrulyCraftable(a)) return false;
    if (filterRarity !== 'ALL' && a.rarity !== filterRarity) return false;
    return true;
  });

  const filteredAccessories = ACCESSORIES_DATABASE.filter(a => {
    if (filterRarity !== 'ALL' && a.rarity !== filterRarity) return false;
    return true;
  });

  const craftableWeaponsCount = WEAPONS_DATABASE.filter(isTrulyCraftable).length;
  const ownedAccessories = Array.isArray(hunter.ownedAccessories) ? hunter.ownedAccessories : [];

  return (
    <div className="w-full max-w-6xl mx-auto px-4 py-6 space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-800 pb-4">
        <div>
          <h1 className="text-xl font-bold text-slate-100 flex items-center gap-2">
            <Hammer className="w-5 h-5 text-amber-400" />
            <span>竜骨・魔甲の武具工房 (Blacksmith Forge)</span>
          </h1>
          <p className="text-xs text-slate-400 mt-0.5">
            「詳細・素材狩り」ボタンで素材を落とすモンスター一覧を表示し、その場から即討伐バトルを開始できます（生産可能武器: <strong className="text-amber-400 font-mono">{craftableWeaponsCount}種</strong> / アクセ: <strong className="text-fuchsia-300 font-mono">{ACCESSORIES_DATABASE.length}種</strong>）。
          </p>
        </div>

        {/* Tab switcher */}
        <div className="flex items-center gap-1 p-1 bg-slate-900 border border-slate-800 rounded-lg overflow-x-auto">
          <button
            onClick={() => {
              sound.playClick();
              setTab('WEAPONS');
            }}
            className={`px-3 py-1.5 text-xs font-bold rounded transition-colors whitespace-nowrap ${
              tab === 'WEAPONS' ? 'bg-amber-400 text-slate-950 shadow-sm' : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            武器 ({WEAPONS_DATABASE.length})
          </button>
          <button
            onClick={() => {
              sound.playClick();
              setTab('ARMOR');
            }}
            className={`px-3 py-1.5 text-xs font-bold rounded transition-colors whitespace-nowrap ${
              tab === 'ARMOR' ? 'bg-amber-400 text-slate-950 shadow-sm' : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            防具 ({ARMORS_DATABASE.length})
          </button>
          <button
            onClick={() => {
              sound.playClick();
              setTab('ACCESSORIES');
            }}
            className={`px-3 py-1.5 text-xs font-bold rounded transition-colors whitespace-nowrap ${
              tab === 'ACCESSORIES' ? 'bg-fuchsia-400 text-slate-950 shadow-sm' : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            アクセサリー ({ACCESSORIES_DATABASE.length})
          </button>
        </div>
      </div>

      {/* Hunter Current Gear Card */}
      <div className="p-4 bg-slate-900 border border-slate-800 rounded-xl flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 shadow-md">
        <div className="flex items-center gap-4 min-w-0">
          <VisualBadge
            type="weapon"
            name={hunter.equippedWeapon.name}
            element={hunter.equippedWeapon.element}
            rarity={hunter.equippedWeapon.rarity}
            weaponType={hunter.equippedWeapon.type}
            iconSymbol={hunter.equippedWeapon.iconSymbol}
            size="md"
          />
          <div className="min-w-0">
            <div className="text-[11px] text-slate-400">現在装備中の武具・アクセサリー</div>
            <div className="text-sm font-bold text-slate-100 truncate">
              {hunter.equippedWeapon.name} ＆ {hunter.equippedArmor.name}
            </div>
            <div className="text-xs text-amber-400 mt-0.5 font-mono truncate">
              ATK: {hunter.baseAtk + hunter.equippedWeapon.atk} · DEF: {hunter.baseDef + hunter.equippedArmor.def}
              {hunter.equippedAccessory ? ` · 装飾: ${hunter.equippedAccessory.name}` : ' · 装飾: なし'}
            </div>
          </div>
        </div>

        <div className="text-xs font-mono text-slate-300 bg-slate-950 px-3 py-1.5 rounded border border-slate-800 shrink-0">
          所持金: <strong className="text-amber-400">{hunter.gold.toLocaleString()} G</strong>
        </div>
      </div>

      {/* Filter Toolbar */}
      <div className="flex flex-wrap items-center gap-3 bg-slate-900/60 border border-slate-800/80 p-3 rounded-xl text-xs">
        <div className="flex items-center gap-2">
          <Filter className="w-3.5 h-3.5 text-amber-400" />
          <span className="text-slate-300 font-bold">フィルター:</span>
        </div>

        {tab === 'WEAPONS' && (
          <select
            value={filterType}
            onChange={e => setFilterType(e.target.value)}
            className="bg-slate-950 border border-slate-800 rounded px-2.5 py-1 text-slate-200"
          >
            <option value="ALL">全武器種</option>
            <option value="GREATSWORD">大剣</option>
            <option value="LONGSWORD">太刀</option>
            <option value="KATANA">刀</option>
            <option value="SWORD_SHIELD">片手剣</option>
            <option value="DUAL_BLADES">双剣</option>
            <option value="KUNAI">クナイ</option>
            <option value="AXE">斧</option>
            <option value="MAGIC_SWORD">魔剣</option>
            <option value="DUAL_MAGIC">双魔剣</option>
            <option value="HAMMER">ハンマー</option>
            <option value="HUNTING_HORN">狩猟笛</option>
            <option value="LANCE">槍</option>
            <option value="BOW">弓</option>
          </select>
        )}

        <select
          value={filterRarity}
          onChange={e => setFilterRarity(e.target.value)}
          className="bg-slate-950 border border-slate-800 rounded px-2.5 py-1 text-slate-200"
        >
          <option value="ALL">全レアリティ</option>
          <option value="INF+">INF+ (無限+)</option>
          <option value="INFINITY">INF (無限)</option>
          <option value="EX">EX (エクストラ)</option>
          <option value="GXR">GXR (ギャラクシー)</option>
          <option value="ETR">ETR (エターナル)</option>
          <option value="ULTIMATE">ULTIMATE (究極)</option>
          <option value="UNIVERSE">UNIVERSE (宇宙)</option>
          <option value="EARTH">EARTH (大地)</option>
          <option value="GOD+">GOD+ (禁忌)</option>
          <option value="GOD">GOD (禁忌)</option>
          <option value="SEC">SEC (極難)</option>
          <option value="LR">LR (極難)</option>
          <option value="UR">UR (難)</option>
          <option value="SSR">SSR (難)</option>
          <option value="SR">SR (並)</option>
          <option value="R">R (並)</option>
          <option value="UC">UC (易)</option>
          <option value="N">N (易)</option>
        </select>

        {tab !== 'ACCESSORIES' && (
          <label className="flex items-center gap-1.5 cursor-pointer text-slate-300">
            <input
              type="checkbox"
              checked={onlyCraftable}
              onChange={e => setOnlyCraftable(e.target.checked)}
              className="rounded bg-slate-950 border-slate-700"
            />
            <span>生産可能のみ表示</span>
          </label>
        )}
      </div>

      {/* Items Horizontal Grid */}
      <div className="grid grid-rows-2 grid-flow-col gap-4 overflow-x-auto pb-3 auto-cols-[328px]">
        {tab === 'WEAPONS' &&
          filteredWeapons.map(weapon => {
            const isEquipped = hunter.equippedWeapon.id === weapon.id;
            const isOwned = hunter.ownedWeapons.some(w => w.id === weapon.id);
            const trulyCraftable = isTrulyCraftable(weapon);
            const craftable = trulyCraftable && canCraft(weapon.requiredMaterials, weapon.cost);
            const diff = getForgeDifficulty(weapon.rarity);

            return (
              <div
                key={weapon.id}
                className={`bg-slate-900 border rounded-xl p-4 flex flex-col justify-between gap-3 transition-all ${
                  isEquipped ? 'border-amber-400 ring-1 ring-amber-400' : 'border-slate-800 hover:border-slate-700'
                }`}
              >
                <div className="flex items-start gap-3.5">
                  <VisualBadge
                    type="weapon"
                    name={weapon.name}
                    element={weapon.element}
                    rarity={weapon.rarity}
                    weaponType={weapon.type}
                    iconSymbol={weapon.iconSymbol}
                    size="md"
                  />

                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-1 mb-1">
                      <span className="text-[11px] font-mono px-2 py-0.5 bg-slate-800 rounded text-amber-300 font-bold">
                        ATK +{weapon.atk}
                      </span>
                      {weapon.isCraftable && (
                        <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded border ${diff.cls}`}>
                          難易度: {diff.label}
                        </span>
                      )}
                    </div>

                    <h3 className="text-sm font-bold text-slate-100 truncate">{weapon.name}</h3>
                    <p className="text-xs text-slate-400 mt-1 line-clamp-2 leading-relaxed">{weapon.description}</p>

                    <div className="mt-2 pt-2 border-t border-slate-800/80 space-y-1">
                      <div className="flex flex-wrap gap-1">
                        {weapon.isNewYearExclusive ? (
                          <span className="text-[10px] text-rose-300 font-bold">年末ガチャ限定（0.001%・生産不可）</span>
                        ) : weapon.isDungeonExclusive ? (
                          <span className="text-[10px] text-rose-400 font-bold">ダンジョン限定武器（生産不可）</span>
                        ) : !trulyCraftable ? (
                          <span className="text-[10px] text-amber-400 font-bold">ガチャ限定武器（生産不可）</span>
                        ) : weapon.requiredMaterials.length === 0 ? (
                          <span className="text-[10px] text-slate-500 font-mono">初期装備</span>
                        ) : (
                          weapon.requiredMaterials.map((req, idx) => {
                            const playerHas = hunter.inventory.find(i => i.name === req.name)?.count || 0;
                            const hasEnough = playerHas >= req.count;
                            return (
                              <span
                                key={idx}
                                className={`text-[10px] font-mono px-1.5 py-0.5 rounded border ${
                                  hasEnough ? 'bg-slate-800 border-slate-700 text-slate-300' : 'bg-red-950/40 border-red-900/60 text-red-300'
                                }`}
                              >
                                {req.name}: {playerHas}/{req.count}
                              </span>
                            );
                          })
                        )}
                        {weapon.cost > 0 && (
                          <span className="text-[10px] font-mono px-1.5 py-0.5 bg-slate-800 border border-slate-700 rounded text-amber-400 font-bold">
                            {weapon.cost.toLocaleString()} G
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                </div>

                <div className="space-y-1.5">
                  {trulyCraftable && weapon.requiredMaterials.length > 0 && (
                    <button
                      type="button"
                      onClick={() => {
                        sound.playClick();
                        setDetailTarget({ kind: 'WEAPON', item: weapon });
                      }}
                      className="w-full py-1.5 bg-slate-800 hover:bg-slate-700 border border-amber-500/40 text-amber-200 font-bold text-[11px] rounded-lg flex items-center justify-center gap-1.5 transition-colors"
                    >
                      <Search className="w-3.5 h-3.5" />
                      <span>詳細・素材狩り</span>
                    </button>
                  )}

                  {isEquipped ? (
                    <div className="w-full py-2 bg-emerald-950/80 border border-emerald-700 text-emerald-300 font-bold text-xs rounded-lg flex items-center justify-center gap-1.5">
                      <Check className="w-4 h-4" />
                      <span>現在装備中</span>
                    </div>
                  ) : trulyCraftable ? (
                    <button
                      disabled={!craftable}
                      onClick={() => handleCraftWeapon(weapon)}
                      className="w-full py-2 bg-amber-400 hover:bg-amber-300 disabled:opacity-40 text-slate-950 font-bold text-xs rounded-lg transition-colors shadow"
                    >
                      生産して装備する
                    </button>
                  ) : isOwned ? (
                    <button
                      onClick={() => onUpdateHunter({ equippedWeapon: weapon })}
                      className="w-full py-2 bg-purple-600 hover:bg-purple-500 text-white font-bold text-xs rounded-lg transition-colors shadow"
                    >
                      所持武器として装備する
                    </button>
                  ) : (
                    <div className="w-full py-2 bg-slate-950 border border-slate-800 text-slate-500 font-bold text-xs rounded-lg text-center">
                      {weapon.isNewYearExclusive ? '未所持（年末ガチャ限定 0.001%）' : weapon.isDungeonExclusive ? '未所持（ダンジョン限定）' : '未所持（ガチャ限定）'}
                    </div>
                  )}
                </div>
              </div>
            );
          })}

        {tab === 'ARMOR' &&
          filteredArmors.map(armor => {
            const isEquipped = hunter.equippedArmor.id === armor.id;
            const isOwned = hunter.ownedArmors.some(a => a.id === armor.id);
            const trulyCraftable = isTrulyCraftable(armor);
            const craftable = trulyCraftable && canCraft(armor.requiredMaterials, armor.cost);
            const diff = getForgeDifficulty(armor.rarity);

            return (
              <div
                key={armor.id}
                className={`bg-slate-900 border rounded-xl p-4 flex flex-col justify-between gap-3 transition-all ${
                  isEquipped ? 'border-amber-400 ring-1 ring-amber-400' : 'border-slate-800 hover:border-slate-700'
                }`}
              >
                <div className="flex items-start gap-3.5">
                  <VisualBadge type="armor" name={armor.name} rarity={armor.rarity} size="md" />

                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-1 mb-1">
                      <span className="text-[11px] font-mono px-2 py-0.5 bg-slate-800 rounded text-blue-300 font-bold">
                        DEF +{armor.def}
                      </span>
                      {armor.isCraftable && (
                        <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded border ${diff.cls}`}>
                          難易度: {diff.label}
                        </span>
                      )}
                    </div>

                    <h3 className="text-sm font-bold text-slate-100 truncate">{armor.name}</h3>
                    <p className="text-xs text-slate-400 mt-1 line-clamp-2 leading-relaxed">{armor.description}</p>

                    <div className="mt-2 pt-2 border-t border-slate-800/80 space-y-1">
                      <div className="flex flex-wrap gap-1">
                        {!trulyCraftable ? (
                          <span className="text-[10px] text-amber-400 font-bold">ガチャ限定防具（生産不可）</span>
                        ) : (
                          armor.requiredMaterials.map((req, idx) => {
                            const playerHas = hunter.inventory.find(i => i.name === req.name)?.count || 0;
                            const hasEnough = playerHas >= req.count;
                            return (
                              <span
                                key={idx}
                                className={`text-[10px] font-mono px-1.5 py-0.5 rounded border ${
                                  hasEnough ? 'bg-slate-800 border-slate-700 text-slate-300' : 'bg-red-950/40 border-red-900/60 text-red-300'
                                }`}
                              >
                                {req.name}: {playerHas}/{req.count}
                              </span>
                            );
                          })
                        )}
                        {armor.cost > 0 && (
                          <span className="text-[10px] font-mono px-1.5 py-0.5 bg-slate-800 border border-slate-700 rounded text-amber-400 font-bold">
                            {armor.cost.toLocaleString()} G
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                </div>

                <div className="space-y-1.5">
                  {trulyCraftable && armor.requiredMaterials.length > 0 && (
                    <button
                      type="button"
                      onClick={() => {
                        sound.playClick();
                        setDetailTarget({ kind: 'ARMOR', item: armor });
                      }}
                      className="w-full py-1.5 bg-slate-800 hover:bg-slate-700 border border-amber-500/40 text-amber-200 font-bold text-[11px] rounded-lg flex items-center justify-center gap-1.5 transition-colors"
                    >
                      <Search className="w-3.5 h-3.5" />
                      <span>詳細・素材狩り</span>
                    </button>
                  )}

                  {isEquipped ? (
                    <div className="w-full py-2 bg-emerald-950/80 border border-emerald-700 text-emerald-300 font-bold text-xs rounded-lg flex items-center justify-center gap-1.5">
                      <Check className="w-4 h-4" />
                      <span>現在装備中</span>
                    </div>
                  ) : trulyCraftable ? (
                    <button
                      disabled={!craftable}
                      onClick={() => handleCraftArmor(armor)}
                      className="w-full py-2 bg-amber-400 hover:bg-amber-300 disabled:opacity-40 text-slate-950 font-bold text-xs rounded-lg transition-colors shadow"
                    >
                      生産して装備する
                    </button>
                  ) : isOwned ? (
                    <button
                      onClick={() => onUpdateHunter({ equippedArmor: armor })}
                      className="w-full py-2 bg-purple-600 hover:bg-purple-500 text-white font-bold text-xs rounded-lg transition-colors shadow"
                    >
                      所持防具として装備する
                    </button>
                  ) : (
                    <div className="w-full py-2 bg-slate-950 border border-slate-800 text-slate-500 font-bold text-xs rounded-lg text-center">
                      未所持（ガチャ限定）
                    </div>
                  )}
                </div>
              </div>
            );
          })}

        {tab === 'ACCESSORIES' &&
          filteredAccessories.map(acc => {
            const isEquipped = hunter.equippedAccessory?.id === acc.id;
            const isOwned = ownedAccessories.some(a => a.id === acc.id);
            const craftable = canCraft(acc.requiredMaterials, acc.cost);
            const diff = getForgeDifficulty(acc.rarity);
            const fxTags = formatAccessoryEffects(acc.effects);

            return (
              <div
                key={acc.id}
                className={`bg-slate-900 border rounded-xl p-4 flex flex-col justify-between gap-3 transition-all ${
                  isEquipped ? 'border-fuchsia-400 ring-1 ring-fuchsia-400' : 'border-slate-800 hover:border-slate-700'
                }`}
              >
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-1">
                    <span className="text-[10px] font-black px-2 py-0.5 rounded bg-fuchsia-950/70 border border-fuchsia-500/50 text-fuchsia-200 font-mono">
                      {acc.rarity === 'INFINITY' ? 'INF' : acc.rarity}
                    </span>
                    <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded border ${diff.cls}`}>
                      難易度: {diff.label}
                    </span>
                  </div>

                  <div>
                    <h3 className="text-sm font-bold text-slate-100 flex items-center gap-1.5 truncate">
                      <Sparkles className="w-3.5 h-3.5 text-fuchsia-300 shrink-0" />
                      <span className="truncate">{acc.name}</span>
                    </h3>
                    <p className="text-[11px] text-slate-400 mt-0.5 line-clamp-2">{acc.description}</p>
                  </div>

                  <div className="flex flex-wrap gap-1">
                    {fxTags.map((t, i) => (
                      <span
                        key={i}
                        className={`text-[10px] font-bold px-1.5 py-0.5 rounded border ${
                          t === 'デバフ無効'
                            ? 'bg-emerald-950/70 border-emerald-500/50 text-emerald-200'
                            : 'bg-slate-950 border-slate-700 text-amber-200'
                        }`}
                      >
                        {t}
                      </span>
                    ))}
                  </div>

                  <div className="pt-2 border-t border-slate-800/80 flex flex-wrap gap-1">
                    {acc.requiredMaterials.map((req, idx) => {
                      const playerHas = hunter.inventory.find(i => i.name === req.name)?.count || 0;
                      const hasEnough = playerHas >= req.count;
                      return (
                        <span
                          key={idx}
                          className={`text-[10px] font-mono px-1.5 py-0.5 rounded border ${
                            hasEnough ? 'bg-slate-800 border-slate-700 text-slate-300' : 'bg-red-950/40 border-red-900/60 text-red-300'
                          }`}
                        >
                          {req.name}: {playerHas}/{req.count}
                        </span>
                      );
                    })}
                    <span className="text-[10px] font-mono px-1.5 py-0.5 bg-slate-800 border border-slate-700 rounded text-amber-400 font-bold">
                      {acc.cost.toLocaleString()} G
                    </span>
                  </div>
                </div>

                <div className="space-y-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      sound.playClick();
                      setDetailTarget({ kind: 'ACCESSORY', item: acc });
                    }}
                    className="w-full py-1.5 bg-slate-800 hover:bg-slate-700 border border-fuchsia-500/40 text-fuchsia-200 font-bold text-[11px] rounded-lg flex items-center justify-center gap-1.5 transition-colors"
                  >
                    <Search className="w-3.5 h-3.5" />
                    <span>詳細・素材狩り</span>
                  </button>

                  {isEquipped ? (
                    <button
                      type="button"
                      onClick={() => onUpdateHunter({ equippedAccessory: null })}
                      className="w-full py-2 bg-emerald-950/80 border border-emerald-700 text-emerald-300 font-bold text-xs rounded-lg flex items-center justify-center gap-1.5"
                    >
                      <Check className="w-4 h-4" />
                      <span>装備中（タップで外す）</span>
                    </button>
                  ) : isOwned ? (
                    <button
                      type="button"
                      onClick={() => {
                        sound.playClick();
                        onUpdateHunter({ equippedAccessory: acc });
                      }}
                      className="w-full py-2 bg-purple-600 hover:bg-purple-500 text-white font-bold text-xs rounded-lg transition-colors shadow"
                    >
                      所持中・装備する
                    </button>
                  ) : (
                    <button
                      type="button"
                      disabled={!craftable}
                      onClick={() => handleCraftAccessory(acc)}
                      className="w-full py-2 bg-fuchsia-400 hover:bg-fuchsia-300 disabled:opacity-40 text-slate-950 font-bold text-xs rounded-lg transition-colors shadow"
                    >
                      作成して装備する
                    </button>
                  )}
                </div>
              </div>
            );
          })}
      </div>

      {/* Recipe Detail & Material Hunting Modal */}
      {detailTarget && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-2xl max-h-[88vh] overflow-y-auto bg-slate-950 border border-amber-500/50 rounded-2xl p-5 shadow-2xl space-y-4">
            <div className="flex items-start justify-between gap-3 border-b border-slate-800 pb-3">
              <div>
                <div className="text-[11px] font-mono text-amber-400 font-bold">
                  {detailTarget.kind === 'WEAPON' ? '武器レシピ詳細' : detailTarget.kind === 'ARMOR' ? '防具レシピ詳細' : 'アクセサリーレシピ詳細'}
                  {' · '}
                  {detailTarget.item.rarity === 'INFINITY' ? 'INF' : detailTarget.item.rarity}
                </div>
                <h2 className="text-lg font-black text-white mt-0.5">{detailTarget.item.name}</h2>
                <p className="text-xs text-slate-400 mt-1">{detailTarget.item.description}</p>
                {detailTarget.kind === 'ACCESSORY' && (
                  <div className="flex flex-wrap gap-1.5 mt-2">
                    {formatAccessoryEffects(detailTarget.item.effects).map((tag, i) => (
                      <span key={i} className="text-[10px] font-bold px-2 py-0.5 rounded bg-fuchsia-950/70 border border-fuchsia-500/50 text-fuchsia-200">
                        {tag}
                      </span>
                    ))}
                  </div>
                )}
              </div>
              <button
                type="button"
                onClick={() => setDetailTarget(null)}
                className="p-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-slate-400 hover:text-white border border-slate-700 shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-3">
              <div className="text-xs font-bold text-amber-300">
                必要素材とドロップ元モンスター（各ボタンから即バトル開始！）
              </div>

              {detailTarget.item.requiredMaterials.map((req, idx) => {
                const playerHas = hunter.inventory.find(i => i.name === req.name)?.count || 0;
                const hasEnough = playerHas >= req.count;
                const sources = getMonstersDroppingMaterial(req.name);

                return (
                  <div key={`${req.name}_${idx}`} className="p-3.5 rounded-xl bg-slate-900 border border-slate-800 space-y-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-sm font-bold text-slate-100">{req.name}</span>
                      <span className={`text-xs font-mono font-bold px-2 py-0.5 rounded border ${
                        hasEnough
                          ? 'bg-emerald-950/70 border-emerald-600/50 text-emerald-300'
                          : 'bg-rose-950/60 border-rose-600/50 text-rose-300'
                      }`}>
                        所持 {playerHas} / 必要 {req.count}
                      </span>
                    </div>

                    {sources.length === 0 ? (
                      <div className="text-xs text-slate-500">直接ドロップするモンスターは現在登録されていません（ショップ・ダンジョン等）。</div>
                    ) : (
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        {sources.slice(0, 10).map((src, sIdx) => (
                          <div
                            key={`${src.monsterId}_${sIdx}`}
                            className="p-2 rounded-lg bg-slate-950 border border-slate-800 flex items-center justify-between gap-2"
                          >
                            <div className="min-w-0">
                              <div className="text-xs font-bold text-slate-200 truncate">{src.monsterName}</div>
                              <div className="text-[10px] font-mono text-slate-400">
                                [{src.monsterRarity === 'INFINITY' ? 'INF' : src.monsterRarity}] ドロップ率 {Math.round(src.chance * 100)}%
                              </div>
                            </div>
                            {onFightMonster && (
                              <button
                                type="button"
                                onClick={() => handleHuntMonsterById(src.monsterId)}
                                className="px-2.5 py-1.5 rounded-lg bg-amber-400 hover:bg-amber-300 text-slate-950 font-black text-[10px] flex items-center gap-1 shrink-0 shadow"
                              >
                                <Swords className="w-3 h-3" />
                                <span>今すぐ討伐</span>
                              </button>
                            )}
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })}

              <div className="flex items-center justify-between pt-2 border-t border-slate-800 text-xs font-mono">
                <span className="text-slate-400">必要ゴールド: <strong className="text-amber-300">{detailTarget.item.cost.toLocaleString()} G</strong></span>
                <span className="text-slate-400">所持ゴールド: <strong className="text-slate-200">{hunter.gold.toLocaleString()} G</strong></span>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
