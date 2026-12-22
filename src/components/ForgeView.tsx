import React, { useState } from 'react';
import { Shield, Sword, Hammer, Check, Sparkles, Filter } from 'lucide-react';
import { Weapon, Armor, HunterState, Rarity } from '../types/game';
import { WEAPONS_DATABASE } from '../data/weaponsData';
import { ARMORS_DATABASE } from '../data/armorsData';
import { VisualBadge } from './VisualBadge';
import { sound } from '../utils/audio';

import { getMonstersDroppingMaterial } from '../data/monstersData';

interface ForgeViewProps {
  hunter: HunterState;
  onUpdateHunter: (updated: Partial<HunterState>) => void;
  onBlessingPull?: (item: { itemType: 'WEAPON' | 'ARMOR'; name: string; rarity: Rarity; sourceLabel?: string }) => void;
}

const getForgeDifficulty = (rarity: Rarity): { label: string; cls: string } => {
  if (rarity === 'N' || rarity === 'UC') return { label: '易', cls: 'bg-emerald-950/70 text-emerald-300 border-emerald-700/50' };
  if (rarity === 'R' || rarity === 'SR') return { label: '並', cls: 'bg-sky-950/70 text-sky-300 border-sky-700/50' };
  if (rarity === 'SSR' || rarity === 'UR') return { label: '難', cls: 'bg-amber-950/70 text-amber-300 border-amber-700/50' };
  if (rarity === 'LR' || rarity === 'SEC') return { label: '極難', cls: 'bg-orange-950/70 text-orange-300 border-orange-700/50' };
  return { label: '禁忌', cls: 'bg-rose-950/70 text-rose-300 border-rose-600/60' };
};

export const ForgeView: React.FC<ForgeViewProps> = ({ hunter, onUpdateHunter, onBlessingPull }) => {
  const [tab, setTab] = useState<'WEAPONS' | 'ARMOR'>('WEAPONS');
  const [filterType, setFilterType] = useState<string>('ALL');
  const [filterRarity, setFilterRarity] = useState<string>('ALL');
  const [onlyCraftable, setOnlyCraftable] = useState<boolean>(true);
  const [dropHintMat, setDropHintMat] = useState<string | null>(null);

  // Check if player has materials
  const canCraft = (reqMaterials: Array<{ name: string; count: number }>, cost: number) => {
    if (hunter.gold < cost) return false;
    for (const req of reqMaterials) {
      const invItem = hunter.inventory.find(i => i.name === req.name);
      if (!invItem || invItem.count < req.count) {
        return false;
      }
    }
    return true;
  };

  const handleCraftWeapon = (weapon: Weapon) => {
    if (!canCraft(weapon.requiredMaterials, weapon.cost)) return;
    sound.playSlash(true);

    let updatedInv = [...hunter.inventory];
    for (const req of weapon.requiredMaterials) {
      updatedInv = updatedInv.map(i => {
        if (i.name === req.name) {
          return { ...i, count: i.count - req.count };
        }
        return i;
      });
    }

    onUpdateHunter({
      gold: hunter.gold - weapon.cost,
      equippedWeapon: weapon,
      ownedWeapons: hunter.ownedWeapons.some(w => w.id === weapon.id) ? hunter.ownedWeapons : [...hunter.ownedWeapons, weapon],
      inventory: updatedInv,
    });
    if (onBlessingPull && ['SSR', 'UR', 'LR', 'SEC', 'GOD', 'GOD+', 'EARTH', 'UNIVERSE', 'ULTIMATE', 'INFINITY'].includes(weapon.rarity)) {
      onBlessingPull({ itemType: 'WEAPON', name: weapon.name, rarity: weapon.rarity, sourceLabel: '武具錬成' });
    }
  };

  const handleCraftArmor = (armor: Armor) => {
    if (!canCraft(armor.requiredMaterials, armor.cost)) return;
    sound.playMagic('heal');

    let updatedInv = [...hunter.inventory];
    for (const req of armor.requiredMaterials) {
      updatedInv = updatedInv.map(i => {
        if (i.name === req.name) {
          return { ...i, count: i.count - req.count };
        }
        return i;
      });
    }

    onUpdateHunter({
      gold: hunter.gold - armor.cost,
      equippedArmor: armor,
      ownedArmors: hunter.ownedArmors.some(a => a.id === armor.id) ? hunter.ownedArmors : [...hunter.ownedArmors, armor],
      inventory: updatedInv,
    });
    if (onBlessingPull && ['SSR', 'UR', 'LR', 'SEC', 'GOD', 'GOD+', 'EARTH', 'UNIVERSE', 'ULTIMATE', 'INFINITY'].includes(armor.rarity)) {
      onBlessingPull({ itemType: 'ARMOR', name: armor.name, rarity: armor.rarity, sourceLabel: '武具錬成' });
    }
  };

  // Strictly exclude limited/exclusive items from craftable filtering
  const isTrulyCraftable = (item: { isCraftable: boolean; isGachaExclusive?: boolean; isDungeonExclusive?: boolean }) =>
    Boolean(item.isCraftable && !item.isGachaExclusive && !item.isDungeonExclusive);

  // Filtered lists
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

  const craftableWeaponsCount = WEAPONS_DATABASE.filter(isTrulyCraftable).length;
  const hintSources = dropHintMat ? getMonstersDroppingMaterial(dropHintMat).slice(0, 6) : [];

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
            低ランクは手軽に、高ランクは希少素材を集めて鍛造。素材名を押すとドロップ元モンスターを表示します（生産可能武器: <strong className="text-amber-400 font-mono">{craftableWeaponsCount}種</strong>）。
          </p>
        </div>

        {/* Tab switcher */}
        <div className="flex items-center gap-1 p-1 bg-slate-900 border border-slate-800 rounded-lg">
          <button
            onClick={() => {
              sound.playClick();
              setTab('WEAPONS');
            }}
            className={`px-3 py-1.5 text-xs font-bold rounded transition-colors ${
              tab === 'WEAPONS' ? 'bg-amber-400 text-slate-950 shadow-sm' : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            武器工房 (全{WEAPONS_DATABASE.length}種)
          </button>
          <button
            onClick={() => {
              sound.playClick();
              setTab('ARMOR');
            }}
            className={`px-3 py-1.5 text-xs font-bold rounded transition-colors ${
              tab === 'ARMOR' ? 'bg-amber-400 text-slate-950 shadow-sm' : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            防具工房 (全{ARMORS_DATABASE.length}種)
          </button>
        </div>
      </div>

      {/* Hunter Current Gear Card */}
      <div className="p-4 bg-slate-900 border border-slate-800 rounded-xl flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 shadow-md">
        <div className="flex items-center gap-4">
          <VisualBadge
            type="weapon"
            name={hunter.equippedWeapon.name}
            element={hunter.equippedWeapon.element}
            rarity={hunter.equippedWeapon.rarity}
            weaponType={hunter.equippedWeapon.type}
            iconSymbol={hunter.equippedWeapon.iconSymbol}
            size="md"
          />
          <div>
            <div className="text-[11px] text-slate-400">現在装備中の武具</div>
            <div className="text-sm font-bold text-slate-100">
              {hunter.equippedWeapon.name} ＆ {hunter.equippedArmor.name}
            </div>
            <div className="text-xs text-amber-400 mt-0.5 font-mono">
              ATK: {hunter.baseAtk + hunter.equippedWeapon.atk} · DEF: {hunter.baseDef + hunter.equippedArmor.def} · {hunter.equippedArmor.setSkill}
            </div>
          </div>
        </div>

        <div className="text-xs font-mono text-slate-300 bg-slate-950 px-3 py-1.5 rounded border border-slate-800">
          所持金: <strong className="text-amber-400">{hunter.gold.toLocaleString()} G</strong>
        </div>
      </div>

      {dropHintMat && (
        <div className="p-3 bg-[#14110b] border border-amber-500/45 rounded-xl flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
          <div className="space-y-1">
            <div className="font-bold text-amber-300">「{dropHintMat}」のドロップ元モンスター</div>
            {hintSources.length === 0 ? (
              <div className="text-slate-400">該当するモンスターデータが見つかりません。</div>
            ) : (
              <div className="flex flex-wrap gap-1.5">
                {hintSources.map((s, i) => (
                  <span key={`${s.monsterId}_${i}`} className="px-2 py-0.5 rounded bg-slate-900 border border-slate-700 text-slate-200 font-mono text-[11px]">
                    [{s.monsterRarity}] {s.monsterName} ({Math.round(s.chance * 100)}%)
                  </span>
                ))}
              </div>
            )}
          </div>
          <button
            onClick={() => setDropHintMat(null)}
            className="text-[11px] text-slate-400 hover:text-white px-2 py-1 rounded border border-slate-700 shrink-0"
          >
            閉じる
          </button>
        </div>
      )}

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
          <option value="INFINITY">INF (無限)</option>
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

        <label className="flex items-center gap-1.5 cursor-pointer text-slate-300">
          <input
            type="checkbox"
            checked={onlyCraftable}
            onChange={e => setOnlyCraftable(e.target.checked)}
            className="rounded bg-slate-950 border-slate-700"
          />
          <span>生産可能のみ表示</span>
        </label>
      </div>

      {/* Items Horizontal Grid */}
      <div className="grid grid-rows-2 grid-flow-col gap-4 overflow-x-auto pb-3 auto-cols-[320px]">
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
                className={`bg-slate-900 border rounded-xl p-4 flex flex-col justify-between gap-4 transition-all ${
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

                    {/* Crafting Requirements */}
                    <div className="mt-2.5 pt-2 border-t border-slate-800/80 space-y-1">
                      <div className="text-[10px] font-bold text-slate-400">生産素材・費用 (タップで入手先):</div>
                      <div className="flex flex-wrap gap-1.5">
                        {weapon.isDungeonExclusive ? (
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
                              <button
                                type="button"
                                key={idx}
                                onClick={() => setDropHintMat(req.name)}
                                className={`text-[10px] font-mono px-1.5 py-0.5 rounded border hover:border-amber-400 transition-colors ${
                                  hasEnough ? 'bg-slate-800 border-slate-700 text-slate-300' : 'bg-red-950/40 border-red-900/60 text-red-300'
                                }`}
                              >
                                {req.name}: {playerHas}/{req.count}
                              </button>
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

                <div>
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
                      onClick={() => onUpdateHunter({
                        equippedWeapon: weapon,
                      })}
                      className="w-full py-2 bg-purple-600 hover:bg-purple-500 text-white font-bold text-xs rounded-lg transition-colors shadow"
                    >
                      所持武器として装備する
                    </button>
                  ) : (
                    <div className="w-full py-2 bg-slate-950 border border-slate-800 text-slate-500 font-bold text-xs rounded-lg text-center">
                      {weapon.isDungeonExclusive ? '未所持（ダンジョン限定）' : '未所持（ガチャ限定）'}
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
                className={`bg-slate-900 border rounded-xl p-4 flex flex-col justify-between gap-4 transition-all ${
                  isEquipped ? 'border-amber-400 ring-1 ring-amber-400' : 'border-slate-800 hover:border-slate-700'
                }`}
              >
                <div className="flex items-start gap-3.5">
                  <VisualBadge
                    type="armor"
                    name={armor.name}
                    rarity={armor.rarity}
                    size="md"
                  />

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

                    <div className="mt-2.5 pt-2 border-t border-slate-800/80 space-y-1">
                      <div className="text-[10px] font-bold text-slate-400">生産素材・費用 (タップで入手先):</div>
                      <div className="flex flex-wrap gap-1.5">
                        {!trulyCraftable ? (
                          <span className="text-[10px] text-amber-400 font-bold">ガチャ限定防具（生産不可）</span>
                        ) : (
                          armor.requiredMaterials.map((req, idx) => {
                            const playerHas = hunter.inventory.find(i => i.name === req.name)?.count || 0;
                            const hasEnough = playerHas >= req.count;
                            return (
                              <button
                                type="button"
                                key={idx}
                                onClick={() => setDropHintMat(req.name)}
                                className={`text-[10px] font-mono px-1.5 py-0.5 rounded border hover:border-amber-400 transition-colors ${
                                  hasEnough ? 'bg-slate-800 border-slate-700 text-slate-300' : 'bg-red-950/40 border-red-900/60 text-red-300'
                                }`}
                              >
                                {req.name}: {playerHas}/{req.count}
                              </button>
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

                <div>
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
                      onClick={() => onUpdateHunter({
                        equippedArmor: armor,
                      })}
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
      </div>
    </div>
  );
};
