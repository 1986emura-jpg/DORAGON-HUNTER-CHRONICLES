import React, { useState, useMemo, useEffect } from 'react';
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

type GachaBanner = 'NEW_YEAR' | 'WEAPON' | 'ARMOR' | 'SKILL';

const NEW_YEAR_TICKET_ID = 'ticket_new_year';
const NEW_YEAR_TICKET_NAME = 'お正月ガチャチケット';
const NEW_YEAR_TICKET_COST = 5000;
const NEW_YEAR_END_MS = new Date('2027-01-10T23:59:59+09:00').getTime();

function formatNewYearCountdown(remainingMs: number): { ended: boolean; label: string; days: number; hours: number; minutes: number; seconds: number } {
  if (remainingMs <= 0) {
    return { ended: true, label: '開催期間終了', days: 0, hours: 0, minutes: 0, seconds: 0 };
  }
  const totalSec = Math.floor(remainingMs / 1000);
  const days = Math.floor(totalSec / 86400);
  const hours = Math.floor((totalSec % 86400) / 3600);
  const minutes = Math.floor((totalSec % 3600) / 60);
  const seconds = totalSec % 60;
  return {
    ended: false,
    label: `あと ${days}日 ${hours}時間 ${minutes}分`,
    days,
    hours,
    minutes,
    seconds,
  };
}

interface GachaResultItem {
  id: string;
  name: string;
  type: 'WEAPON' | 'ARMOR' | 'SKILL';
  rarity: Rarity;
  itemData: Weapon | Armor | Skill;
}

const JACKPOT_RARITIES: Rarity[] = ['INFINITY', 'EX', 'GXR', 'ETR', 'ULTIMATE', 'UNIVERSE', 'EARTH', 'GOD+', 'GOD', 'SEC', 'LR'];
const isSushiWeapon = (w: Weapon) => w.id === 'w_sushi_sword' || w.isNewYearExclusive || w.name === '寿司ソード';
const isNormalGachaWeapon = (w: Weapon) => !w.isDungeonExclusive && !isSushiWeapon(w) && w.rarity !== 'INF+';

export const GachaView: React.FC<GachaViewProps> = ({
  hunter,
  onUpdateHunter,
  onObtainWeapon,
  onObtainArmor,
  onObtainSkill,
  onBlessingPull,
}) => {
  const [activeBanner, setActiveBanner] = useState<GachaBanner>('NEW_YEAR');
  const [isPulling, setIsPulling] = useState<boolean>(false);
  const [pullResults, setPullResults] = useState<GachaResultItem[] | null>(null);
  const [notification, setNotification] = useState<{ kind: 'ok' | 'err'; text: string } | null>(null);
  const [previewItem, setPreviewItem] = useState<GachaResultItem | null>(null);
  const [nowMs, setNowMs] = useState<number>(() => Date.now());

  useEffect(() => {
    const id = window.setInterval(() => setNowMs(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, []);

  const newYearCountdown = formatNewYearCountdown(NEW_YEAR_END_MS - nowMs);
  const sushiSwordDef = useMemo(() => WEAPONS_DATABASE.find(w => isSushiWeapon(w)) || null, []);

  const showNotice = (kind: 'ok' | 'err', text: string) => {
    setNotification({ kind, text });
    window.setTimeout(() => setNotification(prev => (prev?.text === text ? null : prev)), 3600);
  };

  // Featured jackpot preview list for current banner
  const jackpotPreview = useMemo<GachaResultItem[]>(() => {
    const rankOrder: Record<Rarity, number> = {
      SUSHI: -2, 'INF+': -1, INFINITY: 0, EX: 1, GXR: 2, ETR: 3, ULTIMATE: 4, UNIVERSE: 5, EARTH: 6, 'GOD+': 7, GOD: 8, SEC: 9, LR: 10, UR: 11, SSR: 12, SR: 13, R: 14, UC: 15, N: 16,
    };

    if (activeBanner === 'NEW_YEAR') {
      const list: GachaResultItem[] = [];
      if (sushiSwordDef) {
        list.push({ id: sushiSwordDef.id, name: sushiSwordDef.name, type: 'WEAPON', rarity: 'SUSHI', itemData: sushiSwordDef });
      }
      const topWeapons = WEAPONS_DATABASE
        .filter(w => isNormalGachaWeapon(w) && ['INFINITY', 'EX', 'GXR', 'ETR', 'ULTIMATE', 'UNIVERSE', 'EARTH', 'GOD+'].includes(w.rarity))
        .sort((a, b) => rankOrder[a.rarity] - rankOrder[b.rarity] || b.atk - a.atk)
        .slice(0, 4)
        .map(w => ({ id: w.id, name: w.name, type: 'WEAPON' as const, rarity: w.rarity, itemData: w }));
      const topArmors = ARMORS_DATABASE
        .filter(a => ['INFINITY', 'EX', 'GXR', 'ETR', 'ULTIMATE', 'UNIVERSE', 'GOD+'].includes(a.rarity))
        .sort((a, b) => rankOrder[a.rarity] - rankOrder[b.rarity] || b.def - a.def)
        .slice(0, 2)
        .map(a => ({ id: a.id, name: a.name, type: 'ARMOR' as const, rarity: a.rarity, itemData: a }));
      const topSkill = ALL_SKILLS
        .filter(s => ['INFINITY', 'EX', 'GXR', 'ETR', 'ULTIMATE', 'GOD+'].includes(s.rarity))
        .sort((a, b) => rankOrder[a.rarity] - rankOrder[b.rarity] || b.power - a.power)
        .slice(0, 1)
        .map(s => ({ id: s.id, name: s.name, type: 'SKILL' as const, rarity: s.rarity, itemData: s }));
      return [...list, ...topWeapons, ...topArmors, ...topSkill];
    }
    if (activeBanner === 'WEAPON') {
      return WEAPONS_DATABASE
        .filter(w => isNormalGachaWeapon(w) && JACKPOT_RARITIES.includes(w.rarity))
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
  }, [activeBanner, sushiSwordDef]);

  const eqUsk = hunter.equippedUniqueSkill;
  const hasGacha5x = Boolean(
    eqUsk?.specialEffect === 'GACHA_RATE_5X' ||
    eqUsk?.id?.startsWith('usk_207') ||
    eqUsk?.description?.includes('5倍') ||
    eqUsk?.name?.includes('ミリオンラック') ||
    eqUsk?.name?.includes('アストラルラック') ||
    eqUsk?.name?.includes('ミリオンゼニス')
  );
  const gachaLuckPct = hunter.foodHiddenBonus?.gachaLuck || 0;
  const gachaMult = (hasGacha5x ? 5 : 1) * (1 + gachaLuckPct / 100);

  const rollRarity = (guaranteedSrOrHigher = false): Rarity => {
    const roll = Math.random() * 100;
    if (roll < 0.025 * gachaMult) return 'INFINITY';
    if (roll < 0.045 * gachaMult) return 'EX';
    if (roll < 0.07 * gachaMult) return 'GXR';
    if (roll < 0.1 * gachaMult) return 'ETR';
    if (roll < 0.14 * gachaMult) return 'ULTIMATE';
    if (roll < 0.2 * gachaMult) return 'UNIVERSE';
    if (roll < 0.28 * gachaMult) return 'EARTH';
    if (roll < 0.4 * gachaMult) return 'GOD+';
    if (roll < 0.65 * gachaMult) return 'GOD';
    if (roll < 1.25 * gachaMult) return 'SEC';
    if (roll < 2.8 * gachaMult) return 'LR';
    if (roll < 6.4 * gachaMult) return 'UR';
    if (roll < 14.5 * gachaMult) return 'SSR';
    if (guaranteedSrOrHigher || roll < 34.0) return 'SR';
    if (roll < 60.0) return 'R';
    if (roll < 82.0) return 'UC';
    return 'N';
  };

  const rollNewYearRarity = (): Rarity => {
    // Strictly SSR or higher (never N/UC/R/SR), boosted by gachaMult!
    const roll = Math.random() * 100;
    if (roll < 0.25 * gachaMult) return 'INFINITY';
    if (roll < 0.6 * gachaMult) return 'EX';
    if (roll < 1.1 * gachaMult) return 'GXR';
    if (roll < 1.8 * gachaMult) return 'ETR';
    if (roll < 2.8 * gachaMult) return 'ULTIMATE';
    if (roll < 4.2 * gachaMult) return 'UNIVERSE';
    if (roll < 6.0 * gachaMult) return 'EARTH';
    if (roll < 9.0 * gachaMult) return 'GOD+';
    if (roll < 14.0 * gachaMult) return 'GOD';
    if (roll < 21.5 * gachaMult) return 'SEC';
    if (roll < 33.0 * gachaMult) return 'LR';
    if (roll < 55.0 * gachaMult) return 'UR';
    return 'SSR';
  };

  const handleExchangeNewYearTicket = (qty: 1 | 10) => {
    const cost = NEW_YEAR_TICKET_COST * qty;
    if (hunter.gems < cost) {
      showNotice('err', `竜晶石が不足しています（必要: ${cost.toLocaleString()} 竜晶石）。`);
      return;
    }
    const existing = hunter.inventory.find(i => i.id === NEW_YEAR_TICKET_ID);
    const updatedInv = existing
      ? hunter.inventory.map(i => (i.id === NEW_YEAR_TICKET_ID ? { ...i, count: i.count + qty } : i))
      : [
          ...hunter.inventory,
          {
            id: NEW_YEAR_TICKET_ID,
            name: NEW_YEAR_TICKET_NAME,
            type: 'TICKET' as const,
            count: qty,
            sellPrice: 0,
            description: 'お正月限定ガチャ（SSR以上確定・寿司ソード0.001%）を引ける特別なチケット。',
          },
        ];
    onUpdateHunter({
      gems: hunter.gems - cost,
      inventory: updatedInv,
    });
    sound.playFanfare();
    showNotice('ok', `竜晶石 ${cost.toLocaleString()} 個を「${NEW_YEAR_TICKET_NAME}」×${qty}枚 と交換しました！`);
  };

  const executePull = (count: 1 | 10) => {
    if (activeBanner === 'NEW_YEAR') {
      if (newYearCountdown.ended) {
        showNotice('err', 'お正月限定ガチャの開催期間は終了しました。');
        return;
      }
      const nyTickets = hunter.inventory.find(i => i.id === NEW_YEAR_TICKET_ID)?.count || 0;
      if (nyTickets < count) {
        showNotice('err', `${NEW_YEAR_TICKET_NAME}が不足しています（所持: ${nyTickets}枚 / 必要: ${count}枚）。竜晶石5,000個で1枚交換できます。`);
        return;
      }

      sound.playTension();
      setIsPulling(true);
      setPullResults(null);

      const updatedInv = hunter.inventory
        .map(i => (i.id === NEW_YEAR_TICKET_ID ? { ...i, count: i.count - count } : i))
        .filter(i => i.id !== NEW_YEAR_TICKET_ID || i.count > 0);
      onUpdateHunter({ inventory: updatedInv });

      setTimeout(() => {
        const results: GachaResultItem[] = [];
        let hasBig = false;

        for (let i = 0; i < count; i++) {
          // Exact 0.001% (0.00001) exclusive chance for 寿司ソード (SUSHI rank)
          if (sushiSwordDef && Math.random() < 0.00001) {
            hasBig = true;
            results.push({
              id: `res_sushi_${Date.now()}_${i}`,
              name: sushiSwordDef.name,
              type: 'WEAPON',
              rarity: 'SUSHI',
              itemData: sushiSwordDef,
            });
            onObtainWeapon(sushiSwordDef);
            onBlessingPull?.({ itemType: 'WEAPON', name: sushiSwordDef.name, rarity: 'SUSHI' });
            continue;
          }

          const rarity = rollNewYearRarity();
          if (['GOD', 'GOD+', 'EARTH', 'UNIVERSE', 'ULTIMATE', 'INFINITY'].includes(rarity)) hasBig = true;

          const kindRoll = Math.random();
          if (kindRoll < 0.48) {
            const pool = WEAPONS_DATABASE.filter(w => isNormalGachaWeapon(w) && w.rarity === rarity);
            const chosen = pool.length > 0
              ? pool[Math.floor(Math.random() * pool.length)]
              : WEAPONS_DATABASE.find(w => isNormalGachaWeapon(w) && w.rarity === 'SSR') || WEAPONS_DATABASE[0];
            results.push({ id: `res_ny_${Date.now()}_${i}`, name: chosen.name, type: 'WEAPON', rarity: chosen.rarity, itemData: chosen });
            onObtainWeapon(chosen);
            onBlessingPull?.({ itemType: 'WEAPON', name: chosen.name, rarity: chosen.rarity });
          } else if (kindRoll < 0.78) {
            const pool = ARMORS_DATABASE.filter(a => a.rarity === rarity);
            const chosen = pool.length > 0
              ? pool[Math.floor(Math.random() * pool.length)]
              : ARMORS_DATABASE.find(a => a.rarity === 'SSR') || ARMORS_DATABASE[0];
            results.push({ id: `res_ny_${Date.now()}_${i}`, name: chosen.name, type: 'ARMOR', rarity: chosen.rarity, itemData: chosen });
            onObtainArmor(chosen);
            onBlessingPull?.({ itemType: 'ARMOR', name: chosen.name, rarity: chosen.rarity });
          } else {
            const pool = ALL_SKILLS.filter(s => s.rarity === rarity);
            const chosen = pool.length > 0
              ? pool[Math.floor(Math.random() * pool.length)]
              : ALL_SKILLS.find(s => s.rarity === 'SSR') || ALL_SKILLS[0];
            results.push({ id: `res_ny_${Date.now()}_${i}`, name: chosen.name, type: 'SKILL', rarity: chosen.rarity, itemData: chosen });
            onObtainSkill(chosen);
            onBlessingPull?.({ itemType: 'SKILL', name: chosen.name, rarity: chosen.rarity });
          }
        }

        if (hasBig) sound.playFanfare();
        else sound.playMagic('heal');
        setPullResults(results);
        setIsPulling(false);
      }, 950);
      return;
    }

    const costGems = count === 1 ? 150 : 1500;
    const ticketItem = hunter.inventory.find(i => i.id === 'ticket_gacha');
    const useTicket = count === 1 && ticketItem && ticketItem.count > 0;

    if (!useTicket && hunter.gems < costGems) {
      showNotice('err', '竜晶石が不足しています！クエストやログインボーナスで入手してください。');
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
          const pool = WEAPONS_DATABASE.filter(w => isNormalGachaWeapon(w) && w.rarity === rarity);
          const chosen = pool.length > 0 ? pool[Math.floor(Math.random() * pool.length)] : WEAPONS_DATABASE.find(w => isNormalGachaWeapon(w)) || WEAPONS_DATABASE[0];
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
  const newYearTicketCount = hunter.inventory.find(i => i.id === NEW_YEAR_TICKET_ID)?.count || 0;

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
            <strong className="text-fuchsia-300">INF: {Math.min(100, 0.025 * gachaMult).toFixed(3)}%</strong> · GOD+: <strong className="text-rose-400">{Math.min(100, 0.12 * gachaMult).toFixed(2)}%</strong> · GOD: <strong className="text-amber-400">{Math.min(100, 0.25 * gachaMult).toFixed(2)}%</strong> · SSR+: <strong className="text-emerald-300">{Math.min(100, 14.5 * gachaMult).toFixed(2)}%</strong>
            {(hasGacha5x || gachaLuckPct > 0) && (
              <span className="ml-2 inline-flex items-center px-2 py-0.5 rounded bg-emerald-950/90 border border-emerald-400/60 text-emerald-200 font-bold text-[10px]">
                ガチャ確率 ×{gachaMult.toFixed(2)}発動中（{hasGacha5x ? `固有:${eqUsk?.name} 5倍` : ''}{hasGacha5x && gachaLuckPct > 0 ? ' + ' : ''}{gachaLuckPct > 0 ? `料理運+${gachaLuckPct}%` : ''}）
              </span>
            )}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 font-mono text-xs">
          <div className="bg-slate-900 border border-cyan-500/40 px-3 py-1.5 rounded-lg text-cyan-300 font-black tabular-nums flex items-center gap-1.5">
            <DragonGemIcon className="w-4 h-4" />
            <span>{hunter.gems.toLocaleString()}</span>
          </div>
          <div className="bg-slate-900 border border-slate-800 px-3 py-1.5 rounded-lg text-amber-300 font-black tabular-nums">
            召喚札: {ticketCount} 枚
          </div>
          <div className="bg-rose-950/80 border border-amber-400/60 px-3 py-1.5 rounded-lg text-amber-200 font-black tabular-nums flex items-center gap-1">
            <span className="material-symbols-outlined text-sm text-rose-300">confirmation_number</span>
            <span>お正月札: {newYearTicketCount} 枚</span>
          </div>
        </div>
      </div>

      {notification && (
        <div className={`p-3 border text-xs rounded-xl shadow-lg flex items-center justify-between ${
          notification.kind === 'ok'
            ? 'bg-emerald-950/80 border-emerald-400 text-emerald-200'
            : 'bg-rose-950/80 border-rose-500 text-rose-200'
        }`}>
          <span>{notification.text}</span>
          <button onClick={() => setNotification(null)} className="font-bold ml-2">×</button>
        </div>
      )}

      {/* Banner Tabs */}
      <div className="flex items-center gap-2 border-b border-slate-800/80 pb-2 overflow-x-auto">
        <button
          onClick={() => { sound.playClick(); setActiveBanner('NEW_YEAR'); setPullResults(null); }}
          className={`flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-black whitespace-nowrap transition-all border ${
            activeBanner === 'NEW_YEAR'
              ? 'bg-gradient-to-r from-rose-600 via-amber-400 to-rose-600 text-slate-950 border-amber-200 shadow-lg shadow-amber-900/40'
              : 'bg-rose-950/50 text-amber-200 border-amber-500/50 hover:bg-rose-900/60'
          }`}
        >
          <span className="material-symbols-outlined text-base">celebration</span>
          <span>お正月限定ガチャ (SSR以上確定)</span>
        </button>

        <button
          onClick={() => { sound.playClick(); setActiveBanner('WEAPON'); setPullResults(null); }}
          className={`flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-bold whitespace-nowrap transition-all ${
            activeBanner === 'WEAPON' ? 'bg-amber-400 text-slate-950 shadow-md' : 'bg-slate-900 text-slate-400 hover:text-slate-200'
          }`}
        >
          <Sword className="w-4 h-4" />
          <span>武器召喚 (全{WEAPONS_DATABASE.filter(w => isNormalGachaWeapon(w)).length}種)</span>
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
      {activeBanner === 'NEW_YEAR' ? (
        <div className="relative rounded-3xl overflow-hidden border-2 border-[#f6d365] bg-gradient-to-br from-[#3b0612] via-[#17040b] to-[#291904] p-5 sm:p-7 shadow-[0_0_45px_rgba(245,158,11,0.3)] space-y-6">
          {/* Decorative Gold Corner Flourishes */}
          <div className="pointer-events-none absolute top-3 left-3 w-10 h-10 border-t-2 border-l-2 border-[#fde68a]" />
          <div className="pointer-events-none absolute top-3 right-3 w-10 h-10 border-t-2 border-r-2 border-[#fde68a]" />
          <div className="pointer-events-none absolute bottom-3 left-3 w-10 h-10 border-b-2 border-l-2 border-[#fde68a]" />
          <div className="pointer-events-none absolute bottom-3 right-3 w-10 h-10 border-b-2 border-r-2 border-[#fde68a]" />
          <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_20%_20%,rgba(253,224,71,0.14),transparent_45%),radial-gradient(circle_at_85%_80%,rgba(244,63,94,0.18),transparent_45%)]" />

          <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-5">
            <div className="space-y-2.5">
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-gradient-to-r from-[#fde68a] to-[#f59e0b] text-[#2a0a06] text-[11px] font-black shadow">
                  <span className="material-symbols-outlined text-sm">auto_awesome</span>
                  <span>新春開催・1月10日まで</span>
                </span>
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-black/70 border border-rose-400/70 text-rose-200 text-xs font-mono font-black">
                  <span className="material-symbols-outlined text-sm text-amber-300">timer</span>
                  <span>
                    {newYearCountdown.ended
                      ? '開催期間終了'
                      : `終了まで あと ${newYearCountdown.days}日 ${newYearCountdown.hours}時間 ${newYearCountdown.minutes}分 (${String(newYearCountdown.seconds).padStart(2, '0')}秒)`}
                  </span>
                </span>
              </div>

              <h2 className="text-2xl sm:text-3xl font-black font-serif tracking-wide bg-gradient-to-r from-[#fff7ed] via-[#fde047] to-[#fb7185] bg-clip-text text-transparent">
                お正月特別慶祝・至高の秘宝召喚
              </h2>
              <p className="text-xs sm:text-sm text-amber-100/90 leading-relaxed max-w-2xl">
                年末ガチャと同一内容・全枠 <strong className="text-amber-300">SSR以上確定</strong> の豪華仕様！
                さらにお正月ガチャ限定・特殊SUSHIランク刀 <strong className="text-rose-300">「寿司ソード（初期ATK 10,000）」</strong> が
                <strong className="text-yellow-300 font-mono"> 0.001%</strong> で排出されます！
              </p>

              <div className="flex flex-wrap gap-1.5 text-[10px] font-mono">
                <span className="px-2 py-0.5 rounded bg-rose-950/90 border border-rose-300/70 text-rose-200 font-black">SUSHI(寿司ソード): 0.001%</span>
                <span className="px-2 py-0.5 rounded bg-black/60 border border-cyan-400/50 text-cyan-200">INF: {Math.min(100, 0.25 * gachaMult).toFixed(2)}%</span>
                <span className="px-2 py-0.5 rounded bg-black/60 border border-amber-400/50 text-amber-200">EX/GXR/ETR: {Math.min(100, 1.55 * gachaMult).toFixed(2)}%</span>
                <span className="px-2 py-0.5 rounded bg-black/60 border border-indigo-400/50 text-indigo-200">ULT/UNI/EARTH: {Math.min(100, 4.2 * gachaMult).toFixed(2)}%</span>
                <span className="px-2 py-0.5 rounded bg-black/60 border border-rose-400/50 text-rose-200">GOD+: {Math.min(100, 3.0 * gachaMult).toFixed(2)}%</span>
                <span className="px-2 py-0.5 rounded bg-black/60 border border-yellow-400/50 text-yellow-200">GOD: {Math.min(100, 5.0 * gachaMult).toFixed(2)}%</span>
                <span className="px-2 py-0.5 rounded bg-black/60 border border-slate-500/60 text-slate-200">SEC〜SSR: 残り{(hasGacha5x || gachaLuckPct > 0) ? ` (確率×${gachaMult.toFixed(2)}適用中)` : ''}</span>
              </div>
            </div>

            {/* Ticket Exchange + Pull Buttons */}
            <div className="flex flex-col gap-3 shrink-0 lg:min-w-[290px]">
              <div className="rounded-2xl bg-black/65 border border-[#d4af57]/60 p-3 space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-bold text-amber-200 flex items-center gap-1">
                    <span className="material-symbols-outlined text-sm text-amber-300">confirmation_number</span>
                    <span>{NEW_YEAR_TICKET_NAME}</span>
                  </span>
                  <span className="font-mono font-black text-amber-300">所持 {newYearTicketCount} 枚</span>
                </div>
                <div className="grid grid-cols-2 gap-1.5">
                  <button
                    type="button"
                    disabled={hunter.gems < NEW_YEAR_TICKET_COST}
                    onClick={() => handleExchangeNewYearTicket(1)}
                    className="py-1.5 px-2 rounded-lg bg-slate-900 hover:bg-slate-800 disabled:opacity-40 border border-cyan-400/50 text-cyan-200 text-[10px] font-black font-mono"
                  >
                    1枚交換 (5,000晶)
                  </button>
                  <button
                    type="button"
                    disabled={hunter.gems < NEW_YEAR_TICKET_COST * 10}
                    onClick={() => handleExchangeNewYearTicket(10)}
                    className="py-1.5 px-2 rounded-lg bg-slate-900 hover:bg-slate-800 disabled:opacity-40 border border-cyan-300/70 text-cyan-100 text-[10px] font-black font-mono"
                  >
                    10枚交換 (50,000晶)
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 gap-2">
                <button
                  disabled={isPulling || newYearCountdown.ended || newYearTicketCount < 1}
                  onClick={() => executePull(1)}
                  className="px-5 py-2.5 bg-gradient-to-r from-[#5a0d1b] to-[#7c1d18] hover:from-[#701224] hover:to-[#96251f] disabled:opacity-45 text-[#fef08a] font-black text-xs rounded-xl border border-[#fde68a]/80 shadow-lg flex items-center justify-center gap-1.5"
                >
                  <span className="material-symbols-outlined text-base">confirmation_number</span>
                  <span>1連召喚 (チケット×1枚)</span>
                </button>
                <button
                  disabled={isPulling || newYearCountdown.ended || newYearTicketCount < 10}
                  onClick={() => executePull(10)}
                  className="px-5 py-3 bg-gradient-to-r from-[#fde047] via-[#f59e0b] to-[#fb7185] hover:brightness-110 disabled:opacity-45 text-[#22060b] font-black text-xs rounded-xl border-2 border-[#fff7ed]/80 shadow-xl shadow-amber-900/50 flex items-center justify-center gap-1.5"
                >
                  <Sparkles className="w-4 h-4" />
                  <span>豪華10連 (チケット×10枚 · 全枠SSR+)</span>
                </button>
              </div>
            </div>
          </div>

          {/* Highlighted Sushi Sword + SSR+ Showcase */}
          <div className="relative z-10 flex flex-row gap-3 overflow-x-auto pb-2 snap-x">
            {jackpotPreview.map(item => {
              const isSushi = item.rarity === 'SUSHI';
              const isInf = item.rarity === 'INFINITY';
              const isGodPlus = item.rarity === 'GOD+';
              return (
                <button
                  key={item.id}
                  onClick={() => { sound.playClick(); setPreviewItem(item); }}
                  className={`relative overflow-hidden min-w-[186px] shrink-0 snap-start p-3.5 rounded-xl border text-center flex flex-col items-center gap-2.5 transition-all hover:scale-[1.03] ${
                    isSushi
                      ? 'rarity-sushi-card'
                      : isInf
                      ? 'bg-gradient-to-b from-fuchsia-950/70 via-indigo-950/70 to-slate-950 border-cyan-300/90 shadow-lg shadow-fuchsia-500/25'
                      : isGodPlus
                      ? 'bg-gradient-to-b from-rose-950/70 to-slate-950 border-rose-400/80 shadow-lg shadow-rose-500/20'
                      : 'bg-black/75 border-amber-400/55'
                  }`}
                >
                  {isSushi && (
                    <>
                      <span className="pointer-events-none absolute top-1.5 left-1.5 w-3 h-3 border-t border-l border-[#fde68a]/80" />
                      <span className="pointer-events-none absolute top-1.5 right-1.5 w-3 h-3 border-t border-r border-[#fde68a]/80" />
                      <span className="pointer-events-none absolute bottom-1.5 left-1.5 w-3 h-3 border-b border-l border-[#fde68a]/80" />
                      <span className="pointer-events-none absolute bottom-1.5 right-1.5 w-3 h-3 border-b border-r border-[#fde68a]/80" />
                    </>
                  )}
                  <span
                    className={`text-[10px] font-black px-2.5 py-0.5 rounded-sm font-mono tracking-widest ${
                      isSushi
                        ? 'rarity-sushi-badge'
                        : isInf
                        ? 'bg-gradient-to-r from-cyan-300 via-fuchsia-400 to-amber-300 text-slate-950'
                        : isGodPlus
                        ? 'bg-gradient-to-r from-rose-500 via-amber-300 to-cyan-400 text-slate-950'
                        : 'bg-amber-400 text-slate-950'
                    }`}
                  >
                    {isSushi ? 'SUSHI · 0.001%' : isInf ? 'INF' : item.rarity}
                  </span>

                  {isSushi ? (
                    <div className="relative w-24 h-24 rounded-xl bg-gradient-to-b from-[#160a0e] via-[#09090b] to-[#120d08] border border-[#d4af37]/50 flex items-center justify-center shadow-[inset_0_0_18px_rgba(225,29,72,0.2)]">
                      <SwordVisual
                        weaponType={(item.itemData as Weapon).type}
                        weaponName={item.name}
                        element={(item.itemData as Weapon).element}
                        rarity={item.rarity}
                        size="lg"
                      />
                    </div>
                  ) : (
                    <VisualBadge
                      type={item.type === 'WEAPON' ? 'weapon' : item.type === 'ARMOR' ? 'armor' : 'skill'}
                      name={item.name}
                      rarity={item.rarity}
                      element={item.type === 'ARMOR' ? 'NONE' : (item.itemData as Weapon | Skill).element}
                      weaponType={item.type === 'WEAPON' ? (item.itemData as Weapon).type : undefined}
                      size="md"
                    />
                  )}

                  <div className="w-full space-y-1">
                    <div className={`text-xs font-black tracking-wide truncate ${isSushi ? 'text-[#fef3c7] font-serif text-sm' : 'text-slate-100'}`}>
                      {item.name}
                    </div>
                    {isSushi ? (
                      <div className="flex items-center justify-center gap-1.5 text-[10px] font-mono">
                        <span className="px-1.5 py-0.5 rounded-sm bg-rose-950/90 border border-rose-400/50 text-rose-200 font-bold">
                          ATK 10,000
                        </span>
                        <span className="px-1.5 py-0.5 rounded-sm bg-amber-950/70 border border-[#d4af37]/50 text-[#fde68a] font-bold">
                          直刀
                        </span>
                      </div>
                    ) : (
                      <div className="text-[11px] font-mono font-bold text-amber-300">
                        {item.type === 'WEAPON' && `ATK ${(item.itemData as Weapon).atk.toLocaleString()}`}
                        {item.type === 'ARMOR' && `DEF ${(item.itemData as Armor).def.toLocaleString()}`}
                        {item.type === 'SKILL' && `威力 ${(item.itemData as Skill).power.toLocaleString()}`}
                      </div>
                    )}
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      ) : (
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
      )}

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
                  item.rarity === 'SUSHI'
                    ? 'rarity-sushi-card'
                    : item.rarity === 'INFINITY'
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
                {item.rarity === 'SUSHI' && item.type === 'WEAPON' ? (
                  <div className="w-16 h-16 rounded-lg bg-[#09090b] border border-[#d4af37]/60 flex items-center justify-center shadow-[inset_0_0_14px_rgba(225,29,72,0.22)]">
                    <SwordVisual
                      weaponType={(item.itemData as Weapon).type}
                      weaponName={item.name}
                      element={(item.itemData as Weapon).element}
                      rarity={item.rarity}
                      size="md"
                    />
                  </div>
                ) : (
                  <VisualBadge
                    type={item.type === 'WEAPON' ? 'weapon' : item.type === 'ARMOR' ? 'armor' : 'skill'}
                    name={item.name}
                    rarity={item.rarity}
                    element={item.type === 'ARMOR' ? 'NONE' : (item.itemData as Weapon | Skill).element}
                    weaponType={item.type === 'WEAPON' ? (item.itemData as Weapon).type : undefined}
                    size="md"
                  />
                )}

                <div className="min-w-0 w-full">
                  <div className={`text-[10px] font-black ${
                    item.rarity === 'SUSHI' ? 'text-[#fde68a] tracking-[0.14em]' :
                    item.rarity === 'INFINITY' ? 'text-cyan-300 tracking-wider' :
                    item.rarity.includes('GOD') ? 'text-amber-300' :
                    item.rarity === 'LR' ? 'text-red-400' :
                    item.rarity === 'UR' ? 'text-purple-300' : 'text-slate-400'
                  }`}>
                    {item.rarity === 'SUSHI' ? 'SUSHI・限定' : item.rarity === 'INFINITY' ? 'INF' : item.rarity}
                  </div>
                  <div className={`text-xs font-bold truncate mt-0.5 ${item.rarity === 'SUSHI' ? 'text-[#fef3c7] font-serif' : 'text-slate-100'}`}>
                    {item.name}
                  </div>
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
            className={`relative overflow-hidden w-full max-w-md rounded-2xl p-6 shadow-2xl space-y-4 border ${
              previewItem.rarity === 'SUSHI'
                ? 'rarity-sushi-card'
                : 'bg-slate-900 border-amber-400/60'
            }`}
            onClick={e => e.stopPropagation()}
          >
            {previewItem.rarity === 'SUSHI' && (
              <>
                <span className="pointer-events-none absolute top-2.5 left-2.5 w-4 h-4 border-t border-l border-[#fde68a]/80" />
                <span className="pointer-events-none absolute top-2.5 right-2.5 w-4 h-4 border-t border-r border-[#fde68a]/80" />
                <span className="pointer-events-none absolute bottom-2.5 left-2.5 w-4 h-4 border-b border-l border-[#fde68a]/80" />
                <span className="pointer-events-none absolute bottom-2.5 right-2.5 w-4 h-4 border-b border-r border-[#fde68a]/80" />
              </>
            )}
            <div className="flex items-center justify-between">
              <span className={`text-xs font-black px-3 py-0.5 rounded-sm font-mono tracking-widest ${
                previewItem.rarity === 'SUSHI'
                  ? 'rarity-sushi-badge'
                  : previewItem.rarity === 'INFINITY'
                  ? 'bg-gradient-to-r from-cyan-300 via-fuchsia-400 to-amber-300 text-slate-950'
                  : 'bg-amber-400 text-slate-950'
              }`}>
                {previewItem.rarity === 'SUSHI' ? 'SUSHI · お正月限定 0.001%' : previewItem.rarity === 'INFINITY' ? 'INF' : previewItem.rarity}
              </span>
              <button onClick={() => setPreviewItem(null)} className="text-slate-400 hover:text-slate-100">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="flex flex-col items-center text-center gap-3">
              {previewItem.type === 'WEAPON' ? (
                <div className={`p-5 rounded-xl border ${
                  previewItem.rarity === 'SUSHI'
                    ? 'bg-gradient-to-b from-[#160a0e] via-[#09090b] to-[#120d08] border-[#d4af37]/55 shadow-[inset_0_0_28px_rgba(225,29,72,0.22)]'
                    : 'bg-slate-950 border-slate-800'
                }`}>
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

              <h3 className={`text-lg font-black font-serif tracking-wider ${
                previewItem.rarity === 'SUSHI' ? 'text-[#fef3c7]' : 'text-slate-100'
              }`}>{previewItem.name}</h3>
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
