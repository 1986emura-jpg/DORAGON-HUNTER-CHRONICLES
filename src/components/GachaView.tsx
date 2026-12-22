import React, { useState, useMemo } from 'react';
import { Sparkles, Award, Zap, Shield, Sword, X, Star } from 'lucide-react';
import { Weapon, Armor, Skill, HunterState, Rarity } from '../types/game';
import { WEAPONS_DATABASE } from '../data/weaponsData';
import { ARMORS_DATABASE } from '../data/armorsData';
import { ALL_SKILLS } from '../data/skillsData';
import { VisualBadge } from './VisualBadge';
import { SwordVisual } from './SwordVisual';
import { DragonGemIcon } from './CurrencyHud';
import { sound } from '../utils/audio';

interface GachaViewProps {
  hunter: HunterState;
  onUpdateHunter: (updated: Partial<HunterState>) => void;
  onObtainWeapon: (weapon: Weapon) => void;
  onObtainArmor: (armor: Armor) => void;
  onObtainSkill: (skill: Skill) => void;
  onBlessingPull?: (item: { itemType: 'WEAPON' | 'ARMOR' | 'SKILL'; name: string; rarity: Rarity }) => void;
}

type GachaBanner = 'WEAPON' | 'ARMOR' | 'SKILL';

interface GachaResultItem {
  id: string;
  name: string;
  type: 'WEAPON' | 'ARMOR' | 'SKILL';
  rarity: Rarity;
  itemData: Weapon | Armor | Skill;
}

const JACKPOT_RARITIES: Rarity[] = ['INFINITY', 'ULTIMATE', 'UNIVERSE', 'EARTH', 'GOD+', 'GOD', 'SEC', 'LR'];

export const GachaView: React.FC<GachaViewProps> = ({
  hunter,
  onUpdateHunter,
  onObtainWeapon,
  onObtainArmor,
  onObtainSkill,
  onBlessingPull,
}) => {
  const [activeBanner, setActiveBanner] = useState<GachaBanner>('WEAPON');
  const [isPulling, setIsPulling] = useState<boolean>(false);
  const [pullResults, setPullResults] = useState<GachaResultItem[] | null>(null);
  const [notification, setNotification] = useState<string | null>(null);
  const [previewItem, setPreviewItem] = useState<GachaResultItem | null>(null);

  // Featured jackpot preview list for current banner
  const jackpotPreview = useMemo<GachaResultItem[]>(() => {
    const rankOrder: Record<Rarity, number> = {
      INFINITY: 0, ULTIMATE: 1, UNIVERSE: 2, EARTH: 3, 'GOD+': 4, GOD: 5, SEC: 6, LR: 7, UR: 8, SSR: 9, SR: 10, R: 11, UC: 12, N: 13,
    };

    if (activeBanner === 'WEAPON') {
      return WEAPONS_DATABASE
        .filter(w => !w.isDungeonExclusive && JACKPOT_RARITIES.includes(w.rarity))
        .sort((a, b) => rankOrder[a.rarity] - rankOrder[b.rarity] || b.atk - a.atk)
        .slice(0, 8)
        .map(w => ({ id: w.id, name: w.name, type: 'WEAPON', rarity: w.rarity, itemData: w }));
    }
    if (activeBanner === 'ARMOR') {
      return ARMORS_DATABASE
        .filter(a => JACKPOT_RARITIES.includes(a.rarity))
        .sort((a, b) => rankOrder[a.rarity] - rankOrder[b.rarity] || b.def - a.def)
        .slice(0, 8)
        .map(a => ({ id: a.id, name: a.name, type: 'ARMOR', rarity: a.rarity, itemData: a }));
    }
    return ALL_SKILLS
      .filter(s => JACKPOT_RARITIES.includes(s.rarity))
      .sort((a, b) => rankOrder[a.rarity] - rankOrder[b.rarity] || b.power - a.power)
      .slice(0, 8)
      .map(s => ({ id: s.id, name: s.name, type: 'SKILL', rarity: s.rarity, itemData: s }));
  }, [activeBanner]);

  const hasGacha5x =
    hunter.equippedUniqueSkill?.specialEffect === 'GACHA_RATE_5X' ||
    Boolean(hunter.equippedUniqueSkill?.id?.startsWith('usk_207'));
  const gachaLuckPct = hunter.foodHiddenBonus?.gachaLuck || 0;
  const gachaMult = (hasGacha5x ? 5 : 1) * (1 + gachaLuckPct / 100);

  const rollRarity = (guaranteedSrOrHigher = false): Rarity => {
    const roll = Math.random() * 100;
    if (roll < 0.03 * gachaMult) return 'INFINITY';
    if (roll < 0.06 * gachaMult) return 'ULTIMATE';
    if (roll < 0.1 * gachaMult) return 'UNIVERSE';
    if (roll < 0.16 * gachaMult) return 'EARTH';
    if (roll < 0.25 * gachaMult) return 'GOD+';
    if (roll < 0.45 * gachaMult) return 'GOD';
    if (roll < 1.0 * gachaMult) return 'SEC';
    if (roll < 2.5 * gachaMult) return 'LR';
    if (roll < 6.0 * gachaMult) return 'UR';
    if (roll < 14.0 * gachaMult) return 'SSR';
    if (guaranteedSrOrHigher || roll < 34.0) return 'SR';
    if (roll < 60.0) return 'R';
    if (roll < 82.0) return 'UC';
    return 'N';
  };

  const executePull = (count: 1 | 10) => {
    const costGems = count === 1 ? 150 : 1500;
    const ticketItem = hunter.inventory.find(i => i.id === 'ticket_gacha');
    const useTicket = count === 1 && ticketItem && ticketItem.count > 0;

    if (!useTicket && hunter.gems < costGems) {
      setNotification('竜晶石が不足しています！クエストやログインボーナスで入手してください。');
      setTimeout(() => setNotification(null), 3000);
      return;
    }

    sound.playTension();
    setIsPulling(true);
    setPullResults(null);

    if (useTicket) {
      const updatedInv = hunter.inventory.map(i =>
        i.id === 'ticket_gacha' ? { ...i, count: i.count - 1 } : i
      );
      onUpdateHunter({ inventory: updatedInv });
    } else {
      onUpdateHunter({ gems: hunter.gems - costGems });
    }

    setTimeout(() => {
      const results: GachaResultItem[] = [];
      let hasGod = false;

      for (let i = 0; i < count; i++) {
        const isGuaranteed10th = count === 10 && i === 9;
        const rarity = rollRarity(isGuaranteed10th);
        if (['GOD', 'GOD+', 'EARTH', 'UNIVERSE', 'ULTIMATE', 'INFINITY'].includes(rarity)) hasGod = true;

        if (activeBanner === 'WEAPON') {
          const pool = WEAPONS_DATABASE.filter(w => !w.isDungeonExclusive && w.rarity === rarity);
          const chosen = pool.length > 0 ? pool[Math.floor(Math.random() * pool.length)] : WEAPONS_DATABASE.find(w => !w.isDungeonExclusive) || WEAPONS_DATABASE[0];
          results.push({ id: `res_${Date.now()}_${i}`, name: chosen.name, type: 'WEAPON', rarity, itemData: chosen });
          onObtainWeapon(chosen);
          if (onBlessingPull && ['SSR', 'UR', 'LR', 'SEC', 'GOD', 'GOD+', 'EARTH', 'UNIVERSE', 'ULTIMATE', 'INFINITY'].includes(rarity)) {
            onBlessingPull({ itemType: 'WEAPON', name: chosen.name, rarity });
          }
        } else if (activeBanner === 'ARMOR') {
          const pool = ARMORS_DATABASE.filter(a => a.rarity === rarity);
          const chosen = pool.length > 0 ? pool[Math.floor(Math.random() * pool.length)] : ARMORS_DATABASE[0];
          results.push({ id: `res_${Date.now()}_${i}`, name: chosen.name, type: 'ARMOR', rarity, itemData: chosen });
          onObtainArmor(chosen);
          if (onBlessingPull && ['SSR', 'UR', 'LR', 'SEC', 'GOD', 'GOD+', 'EARTH', 'UNIVERSE', 'ULTIMATE', 'INFINITY'].includes(rarity)) {
            onBlessingPull({ itemType: 'ARMOR', name: chosen.name, rarity });
          }
        } else {
          const pool = ALL_SKILLS.filter(s => s.rarity === rarity);
          const chosen = pool.length > 0 ? pool[Math.floor(Math.random() * pool.length)] : ALL_SKILLS[0];
          results.push({ id: `res_${Date.now()}_${i}`, name: chosen.name, type: 'SKILL', rarity, itemData: chosen });
          onObtainSkill(chosen);
          if (onBlessingPull && ['SSR', 'UR', 'LR', 'SEC', 'GOD', 'GOD+', 'EARTH', 'UNIVERSE', 'ULTIMATE', 'INFINITY'].includes(rarity)) {
            onBlessingPull({ itemType: 'SKILL', name: chosen.name, rarity });
          }
        }
      }

      if (hasGod) sound.playFanfare();
      else sound.playMagic('heal');

      setPullResults(results);
      setIsPulling(false);
    }, 900);
  };

  const ticketCount = hunter.inventory.find(i => i.id === 'ticket_gacha')?.count || 0;

  return (
    <div className="w-full max-w-6xl mx-auto px-4 py-6 space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-800 pb-4">
        <div>
          <h1 className="text-xl font-bold text-slate-100 flex items-center gap-2 font-serif">
            <Sparkles className="w-5 h-5 text-amber-400" />
            <span>竜神の秘宝召喚（11段階レアリティ）</span>
          </h1>
          <p className="text-xs text-slate-400 mt-0.5">
            <strong className="text-fuchsia-300">INF: {(0.03 * gachaMult).toFixed(2)}%</strong> · GOD+: <strong className="text-rose-400">{(0.05 * gachaMult).toFixed(2)}%</strong> · GOD: <strong className="text-amber-400">{(0.2 * gachaMult).toFixed(2)}%</strong> · SEC: {(0.72 * gachaMult).toFixed(2)}% · LR: {(1.5 * gachaMult).toFixed(2)}%
            {(hasGacha5x || gachaLuckPct > 0) && (
              <span className="ml-2 text-emerald-300 font-bold">
                (確率×{gachaMult.toFixed(2)}発動中!)
              </span>
            )}
          </p>
        </div>

        <div className="flex items-center gap-2 font-mono text-xs">
          <div className="bg-slate-900 border border-cyan-500/40 px-3 py-1.5 rounded-lg text-cyan-300 font-black tabular-nums flex items-center gap-1.5">
            <DragonGemIcon className="w-4 h-4" />
            <span>{hunter.gems.toLocaleString()}</span>
          </div>
          <div className="bg-slate-900 border border-slate-800 px-3 py-1.5 rounded-lg text-amber-300 font-black tabular-nums">
            召喚札: {ticketCount} 枚
          </div>
        </div>
      </div>

      {notification && (
        <div className="p-3 bg-rose-950/80 border border-rose-500 text-rose-200 text-xs rounded-xl shadow-lg flex items-center justify-between">
          <span>{notification}</span>
          <button onClick={() => setNotification(null)} className="text-rose-400 font-bold ml-2">✕</button>
        </div>
      )}

      {/* Banner Tabs */}
      <div className="flex items-center gap-2 border-b border-slate-800/80 pb-2 overflow-x-auto">
        <button
          onClick={() => { sound.playClick(); setActiveBanner('WEAPON'); setPullResults(null); }}
          className={`flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-bold whitespace-nowrap transition-all ${
            activeBanner === 'WEAPON' ? 'bg-amber-400 text-slate-950 shadow-md' : 'bg-slate-900 text-slate-400 hover:text-slate-200'
          }`}
        >
          <Sword className="w-4 h-4" />
          <span>武器召喚 (全{WEAPONS_DATABASE.filter(w => !w.isDungeonExclusive).length}種)</span>
        </button>

        <button
          onClick={() => { sound.playClick(); setActiveBanner('ARMOR'); setPullResults(null); }}
          className={`flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-bold whitespace-nowrap transition-all ${
            activeBanner === 'ARMOR' ? 'bg-amber-400 text-slate-950 shadow-md' : 'bg-slate-900 text-slate-400 hover:text-slate-200'
          }`}
        >
          <Shield className="w-4 h-4" />
          <span>防具召喚 (全{ARMORS_DATABASE.length}種)</span>
        </button>

        <button
          onClick={() => { sound.playClick(); setActiveBanner('SKILL'); setPullResults(null); }}
          className={`flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-bold whitespace-nowrap transition-all ${
            activeBanner === 'SKILL' ? 'bg-amber-400 text-slate-950 shadow-md' : 'bg-slate-900 text-slate-400 hover:text-slate-200'
          }`}
        >
          <Zap className="w-4 h-4" />
          <span>技・呪文召喚 (全{ALL_SKILLS.length}種)</span>
        </button>
      </div>

      {/* Showcase + Jackpot Preview */}
      <div className="rounded-2xl overflow-hidden border border-slate-800 bg-gradient-to-br from-slate-950 via-slate-900 to-slate-950 p-6 shadow-xl space-y-6">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-2">
            <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded bg-amber-400/20 text-amber-300 border border-amber-500/40 text-xs font-bold">
              <Star className="w-3.5 h-3.5" />
              <span>当たり枠プレビュー · タップで性能詳細を確認</span>
            </div>
            <h2 className="text-xl sm:text-2xl font-black text-slate-100 font-serif">
              {activeBanner === 'WEAPON' && '神剣降臨ピックアップ'}
              {activeBanner === 'ARMOR' && '神聖防具ピックアップ'}
              {activeBanner === 'SKILL' && '究極秘技ピックアップ'}
            </h2>
          </div>

          <div className="flex flex-col sm:flex-row items-center gap-2.5 shrink-0">
            <button
              disabled={isPulling}
              onClick={() => executePull(1)}
              className="w-full sm:w-auto px-5 py-3 bg-slate-800 hover:bg-slate-700 disabled:opacity-50 text-slate-100 font-bold text-xs rounded-xl border border-slate-700 shadow"
            >
              1回召喚 ({ticketCount > 0 ? '召喚札×1' : '150 竜晶石'})
            </button>

            <button
              disabled={isPulling}
              onClick={() => executePull(10)}
              className="w-full sm:w-auto px-7 py-3 bg-gradient-to-r from-amber-400 to-amber-500 hover:from-amber-300 hover:to-amber-400 disabled:opacity-50 text-slate-950 font-black text-xs rounded-xl flex items-center justify-center gap-1.5 shadow-lg shadow-amber-900/30"
            >
              <Sparkles className="w-4 h-4" />
              <span>10連召喚 (1,500 竜晶石 · SR以上確定)</span>
            </button>
          </div>
        </div>

        {/* Featured Jackpot Cards Horizontal Row */}
        <div className="flex flex-row gap-3 overflow-x-auto pb-2 snap-x">
          {jackpotPreview.map(item => {
            const isInf = item.rarity === 'INFINITY';
            const isGodPlus = item.rarity === 'GOD+';
            const isGod = item.rarity === 'GOD';
            return (
              <button
                key={item.id}
                onClick={() => { sound.playClick(); setPreviewItem(item); }}
                className={`min-w-[168px] shrink-0 snap-start p-3 rounded-xl border text-center flex flex-col items-center gap-2 transition-all hover:scale-[1.03] ${
                  isInf
                    ? 'bg-gradient-to-b from-fuchsia-950/60 via-indigo-950/60 to-slate-950 border-cyan-300/90 shadow-lg shadow-fuchsia-500/25'
                    : isGodPlus
                    ? 'bg-gradient-to-b from-rose-950/60 to-slate-950 border-rose-400/80 shadow-lg shadow-rose-500/20'
                    : isGod
                    ? 'bg-gradient-to-b from-amber-950/50 to-slate-950 border-amber-400/80 shadow-lg shadow-amber-500/15'
                    : item.rarity === 'SEC'
                    ? 'bg-gradient-to-b from-cyan-950/40 to-slate-950 border-cyan-500/60'
                    : 'bg-slate-950/80 border-red-500/50'
                }`}
              >
                <span
                  className={`text-[10px] font-black px-2.5 py-0.5 rounded-full font-mono tracking-wider ${
                    isInf
                      ? 'bg-gradient-to-r from-cyan-300 via-fuchsia-400 to-amber-300 text-slate-950'
                      : isGodPlus
                      ? 'bg-gradient-to-r from-rose-500 via-amber-300 to-cyan-400 text-slate-950'
                      : isGod
                      ? 'bg-amber-400 text-slate-950'
                      : item.rarity === 'SEC'
                      ? 'bg-cyan-400 text-slate-950'
                      : 'bg-red-500 text-white'
                  }`}
                >
                  {isInf ? 'INF' : item.rarity}
                </span>

                <VisualBadge
                  type={item.type === 'WEAPON' ? 'weapon' : item.type === 'ARMOR' ? 'armor' : 'skill'}
                  name={item.name}
                  rarity={item.rarity}
                  element={item.type === 'ARMOR' ? 'NONE' : (item.itemData as Weapon | Skill).element}
                  weaponType={item.type === 'WEAPON' ? (item.itemData as Weapon).type : undefined}
                  size="md"
                />

                <div className="w-full space-y-0.5">
                  <div className="text-xs font-bold text-slate-100 truncate">{item.name}</div>
                  <div className="text-[11px] font-mono text-amber-300 font-bold">
                    {item.type === 'WEAPON' && `ATK ${(item.itemData as Weapon).atk}`}
                    {item.type === 'ARMOR' && `DEF ${(item.itemData as Armor).def}`}
                    {item.type === 'SKILL' && `威力 ${(item.itemData as Skill).power}`}
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Pulling Animation */}
      {isPulling && (
        <div className="text-center py-12 space-y-4">
          <div className="w-20 h-20 mx-auto rounded-full bg-gradient-to-tr from-rose-500 via-amber-400 to-cyan-500 animate-spin p-1 flex items-center justify-center shadow-2xl">
            <div className="w-full h-full bg-slate-950 rounded-full flex items-center justify-center">
              <Sparkles className="w-8 h-8 text-amber-400 animate-pulse" />
            </div>
          </div>
          <div className="text-sm font-bold text-amber-300 animate-pulse">
            竜神の光が収束中…… 秘宝が出現します！
          </div>
        </div>
      )}

      {/* Results */}
      {pullResults && !isPulling && (
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 space-y-4 shadow-xl">
          <div className="flex items-center justify-between border-b border-slate-800 pb-3">
            <h3 className="text-sm font-bold text-slate-100 flex items-center gap-2">
              <Award className="w-4 h-4 text-amber-400" />
              <span>召喚結果一覧 ({pullResults.length}連)</span>
            </h3>
            <button onClick={() => setPullResults(null)} className="text-xs text-slate-400 hover:text-slate-200">
              閉じる
            </button>
          </div>

          <div className="flex flex-row gap-3 overflow-x-auto pb-2 snap-x">
            {pullResults.map((item, idx) => (
              <div
                key={idx}
                onClick={() => setPreviewItem(item)}
                className={`min-w-[155px] shrink-0 snap-start p-3 rounded-xl border flex flex-col items-center text-center space-y-2 cursor-pointer transition-all ${
                  item.rarity === 'INFINITY'
                    ? 'border-cyan-300 bg-gradient-to-b from-fuchsia-950/60 to-slate-950 ring-2 ring-cyan-300/80 shadow-xl shadow-fuchsia-500/25'
                    : item.rarity.includes('GOD')
                    ? 'border-amber-300 bg-amber-950/40 ring-2 ring-amber-300 shadow-xl'
                    : item.rarity === 'LR' || item.rarity === 'SEC'
                    ? 'border-cyan-400 bg-cyan-950/20'
                    : item.rarity === 'UR'
                    ? 'border-purple-400 bg-purple-950/20'
                    : 'border-slate-800 bg-slate-950/60'
                }`}
              >
                <VisualBadge
                  type={item.type === 'WEAPON' ? 'weapon' : item.type === 'ARMOR' ? 'armor' : 'skill'}
                  name={item.name}
                  rarity={item.rarity}
                  element={item.type === 'ARMOR' ? 'NONE' : (item.itemData as Weapon | Skill).element}
                  weaponType={item.type === 'WEAPON' ? (item.itemData as Weapon).type : undefined}
                  size="md"
                />

                <div className="min-w-0 w-full">
                  <div className={`text-[10px] font-black ${
                    item.rarity === 'INFINITY' ? 'text-cyan-300 tracking-wider' :
                    item.rarity.includes('GOD') ? 'text-amber-300' :
                    item.rarity === 'LR' ? 'text-red-400' :
                    item.rarity === 'UR' ? 'text-purple-300' : 'text-slate-400'
                  }`}>
                    {item.rarity === 'INFINITY' ? 'INF' : item.rarity}
                  </div>
                  <div className="text-xs font-bold text-slate-100 truncate mt-0.5">{item.name}</div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Preview Detail Modal */}
      {previewItem && (
        <div
          className="fixed inset-0 z-[110] bg-slate-950/85 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setPreviewItem(null)}
        >
          <div
            className="w-full max-w-md bg-slate-900 border border-amber-400/60 rounded-2xl p-6 shadow-2xl space-y-4"
            onClick={e => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <span className={`text-xs font-black px-3 py-0.5 rounded-full font-mono tracking-wider ${
                previewItem.rarity === 'INFINITY'
                  ? 'bg-gradient-to-r from-cyan-300 via-fuchsia-400 to-amber-300 text-slate-950'
                  : 'bg-amber-400 text-slate-950'
              }`}>
                {previewItem.rarity === 'INFINITY' ? 'INF' : previewItem.rarity}
              </span>
              <button onClick={() => setPreviewItem(null)} className="text-slate-400 hover:text-slate-100">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="flex flex-col items-center text-center gap-3">
              {previewItem.type === 'WEAPON' ? (
                <div className="p-4 rounded-2xl bg-slate-950 border border-slate-800">
                  <SwordVisual
                    weaponType={(previewItem.itemData as Weapon).type}
                    weaponName={previewItem.name}
                    element={(previewItem.itemData as Weapon).element}
                    rarity={previewItem.rarity}
                    size="xl"
                  />
                </div>
              ) : (
                <VisualBadge
                  type={previewItem.type === 'ARMOR' ? 'armor' : 'skill'}
                  name={previewItem.name}
                  rarity={previewItem.rarity}
                  element={previewItem.type === 'ARMOR' ? 'NONE' : (previewItem.itemData as Skill).element}
                  size="lg"
                />
              )}

              <h3 className="text-lg font-black text-slate-100 font-serif">{previewItem.name}</h3>
            </div>

            <div className="bg-slate-950 border border-slate-800 rounded-xl p-3 text-xs font-mono space-y-1.5">
              {previewItem.type === 'WEAPON' && (
                <>
                  <div className="flex justify-between">
                    <span className="text-slate-400">攻撃力 (ATK)</span>
                    <span className="text-amber-300 font-bold">+{(previewItem.itemData as Weapon).atk}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-400">すばやさ (SPD)</span>
                    <span className="text-purple-300 font-bold">+{(previewItem.itemData as Weapon).spd}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-400">武器種 / 属性</span>
                    <span className="text-slate-200">{(previewItem.itemData as Weapon).typeName} / {(previewItem.itemData as Weapon).element}</span>
                  </div>
                </>
              )}
              {previewItem.type === 'ARMOR' && (
                <>
                  <div className="flex justify-between">
                    <span className="text-slate-400">防御力 (DEF)</span>
                    <span className="text-cyan-300 font-bold">+{(previewItem.itemData as Armor).def}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-400">すばやさ (SPD)</span>
                    <span className="text-purple-300 font-bold">{(previewItem.itemData as Armor).spd}</span>
                  </div>
                  <div className="text-amber-300 text-[11px] pt-1">{(previewItem.itemData as Armor).setSkill}</div>
                </>
              )}
              {previewItem.type === 'SKILL' && (
                <>
                  <div className="flex justify-between">
                    <span className="text-slate-400">威力</span>
                    <span className="text-amber-300 font-bold">{(previewItem.itemData as Skill).power}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-400">消費MP</span>
                    <span className="text-blue-300 font-bold">{(previewItem.itemData as Skill).mpCost}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-400">属性</span>
                    <span className="text-slate-200">{(previewItem.itemData as Skill).element}</span>
                  </div>
                </>
              )}
            </div>

            <p className="text-xs text-slate-300 leading-relaxed">{previewItem.itemData.description}</p>
          </div>
        </div>
      )}
    </div>
  );
};
