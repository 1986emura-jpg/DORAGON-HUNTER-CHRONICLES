import React, { useEffect, useState } from 'react';
import { ShoppingBag, ArrowDownUp, Sparkles, Plus, Check } from 'lucide-react';
import { HunterState, InventoryItem } from '../types/game';
import { GoldCoinIcon, DragonGemIcon } from './CurrencyHud';
import { getCurrentWanderingMerchant, WanderingOffer } from '../data/extraSystemsData';
import { sound } from '../utils/audio';

interface ShopViewProps {
  hunter: HunterState;
  onUpdateHunter: (updated: Partial<HunterState>) => void;
}

interface ShopProduct {
  id: string;
  name: string;
  category: 'RECOVERY' | 'UPGRADE_MAT' | 'LIMIT_MAT' | 'TOOL';
  cost: number;
  currency: 'GOLD' | 'GEMS';
  item: InventoryItem;
  description: string;
}

export const SHOP_CATALOG: ShopProduct[] = [
  // Recovery
  {
    id: 'shop_herb',
    name: 'やくそう (Healing Herb)',
    category: 'RECOVERY',
    cost: 20,
    currency: 'GOLD',
    item: { id: 'item_herb', name: 'やくそう', count: 1, type: 'HEAL', effectPower: 60, description: 'HPを60回復する薬草。', sellPrice: 10 },
    description: '傷口を癒やす基本の薬草。HPを60回復。',
  },
  {
    id: 'shop_great_herb',
    name: '上やくそう (Great Herb)',
    category: 'RECOVERY',
    cost: 80,
    currency: 'GOLD',
    item: { id: 'item_great_herb', name: '上やくそう', count: 1, type: 'HEAL', effectPower: 180, description: 'HPを180回復する。', sellPrice: 40 },
    description: '厳選された薬草。HPを180回復。',
  },
  {
    id: 'shop_elixir',
    name: '特効薬 (Elixir)',
    category: 'RECOVERY',
    cost: 250,
    currency: 'GOLD',
    item: { id: 'item_elixir', name: '特効薬', count: 1, type: 'HEAL', effectPower: 400, description: 'HPを400回復する。', sellPrice: 120 },
    description: '調合された滋養強壮薬。HPを400回復。',
  },
  {
    id: 'shop_steak',
    name: 'こんがり肉 (Well-Done Steak)',
    category: 'RECOVERY',
    cost: 100,
    currency: 'GOLD',
    item: { id: 'item_steak', name: 'こんがり肉', count: 1, type: 'BUFF', effectPower: 30, description: 'MPを30回復し共闘技を支える。', sellPrice: 50 },
    description: 'スタミナ満点！MPを即座に30回復させる。',
  },
  {
    id: 'shop_leaf',
    name: 'せかいじゅの葉 (Yggdrasil Leaf)',
    category: 'RECOVERY',
    cost: 1200,
    currency: 'GOLD',
    item: { id: 'item_leaf', name: 'せかいじゅの葉', count: 1, type: 'HEAL', effectPower: 9999, description: '全回復する奇跡の葉。', sellPrice: 600 },
    description: '力尽きてもHP完全全快で復活する神秘の葉。',
  },

  // Battle Tools
  {
    id: 'shop_scout_orb',
    name: 'スカウトオーブ (Scout Sphere)',
    category: 'TOOL',
    cost: 120,
    currency: 'GOLD',
    item: { id: 'item_scout_orb', name: 'スカウトオーブ', count: 1, type: 'BALL', effectPower: 30, description: 'モンスター捕獲成功率を大幅加算。', sellPrice: 60 },
    description: '魔物を仲間に引き寄せる魔導球。',
  },
  {
    id: 'shop_flash_bomb',
    name: '閃光玉 (Flash Bomb)',
    category: 'TOOL',
    cost: 150,
    currency: 'GOLD',
    item: { id: 'item_flash_bomb', name: '閃光玉', count: 1, type: 'BUFF', effectPower: 2, description: '強烈な閃光でモンスターを目眩まし。', sellPrice: 75 },
    description: '強い光でモンスターを1〜2ターン行動不能にする。',
  },

  // Upgrade Materials (武器・防具のレベルを上げる素材)
  {
    id: 'shop_iron_ore',
    name: '強化鉄鉱石 (Enhance Ore)',
    category: 'UPGRADE_MAT',
    cost: 60,
    currency: 'GOLD',
    item: { id: 'mat_iron_ore', name: '強化鉄鉱石', count: 1, type: 'UPGRADE_MAT', effectPower: 100, description: '武具のレベルを上げるための基本鉱石。', sellPrice: 30 },
    description: '武具工房で武器・防具のEXPを+100増加させる。',
  },
  {
    id: 'shop_armor_sphere_1',
    name: '尖鎧玉 (Sharp Armor Sphere)',
    category: 'UPGRADE_MAT',
    cost: 200,
    currency: 'GOLD',
    item: { id: 'mat_sphere_sharp', name: '尖鎧玉', count: 1, type: 'UPGRADE_MAT', effectPower: 400, description: '武具のEXPを+400増加させる。', sellPrice: 100 },
    description: '武具工房で武器・防具のEXPを+400増加させる。',
  },
  {
    id: 'shop_armor_sphere_2',
    name: '堅鎧玉 (Hard Armor Sphere)',
    category: 'UPGRADE_MAT',
    cost: 500,
    currency: 'GOLD',
    item: { id: 'mat_sphere_hard', name: '堅鎧玉', count: 1, type: 'UPGRADE_MAT', effectPower: 1200, description: '武具のEXPを+1200増加させる。', sellPrice: 250 },
    description: '武具工房で武器・防具のEXPを+1200増加させる。',
  },
  {
    id: 'shop_armor_sphere_3',
    name: '重鎧玉 (Heavy Armor Sphere)',
    category: 'UPGRADE_MAT',
    cost: 1500,
    currency: 'GOLD',
    item: { id: 'mat_sphere_heavy', name: '重鎧玉', count: 1, type: 'UPGRADE_MAT', effectPower: 3500, description: '武具のEXPを+3500増加させる。', sellPrice: 750 },
    description: '高密度結晶。武具のEXPを+3500大幅増加。',
  },

  // Limit Break Materials (凸素材)
  {
    id: 'shop_limit_crystal',
    name: '限界突破の輝石 (Limit Break Crystal)',
    category: 'LIMIT_MAT',
    cost: 2500,
    currency: 'GOLD',
    item: { id: 'mat_limit_crystal', name: '限界突破の輝石', count: 1, type: 'LIMIT_MAT', effectPower: 1, description: '武器・防具・技の凸段階を+1アップする。', sellPrice: 1200 },
    description: '同名重複がなくても、武具や技を1段階「凸」できる貴重な結晶。',
  },
  {
    id: 'shop_god_awakening',
    name: '神龍の覚醒石 (Divine Awakening Stone)',
    category: 'LIMIT_MAT',
    cost: 400,
    currency: 'GEMS',
    item: { id: 'mat_god_stone', name: '神龍の覚醒石', count: 1, type: 'LIMIT_MAT', effectPower: 1, description: '神話級(GOD/GOD+)の凸を強化する奇跡の宝玉。', sellPrice: 2000 },
    description: '竜晶石で手に入る至高の覚醒石。GOD・GOD+武具の凸を即座に+1可能。',
  },
];

export const ShopView: React.FC<ShopViewProps> = ({ hunter, onUpdateHunter }) => {
  const [activeTab, setActiveTab] = useState<'BUY' | 'SELL' | 'WANDERING'>('BUY');
  const [categoryFilter, setCategoryFilter] = useState<string>('ALL');
  const [buyAmount, setBuyAmount] = useState<number>(1);
  const [notification, setNotification] = useState<string | null>(null);
  const [nowTs, setNowTs] = useState<number>(() => Date.now());
  const [boughtOfferIds, setBoughtOfferIds] = useState<string[]>([]);

  useEffect(() => {
    if (activeTab !== 'WANDERING') return;
    const id = window.setInterval(() => setNowTs(Date.now()), 1000);
    return () => clearInterval(id);
  }, [activeTab]);

  const merchant = getCurrentWanderingMerchant(nowTs);
  const merchantSec = Math.ceil(merchant.remainingMs / 1000);
  const mH = Math.floor(merchantSec / 3600);
  const mM = Math.floor((merchantSec % 3600) / 60);
  const mS = merchantSec % 60;

  const handleBuyWandering = (offer: WanderingOffer) => {
    if (boughtOfferIds.includes(offer.id)) return;
    if (offer.currency === 'GOLD' && hunter.gold < offer.cost) {
      setNotification('ゴールドが不足しています！');
      setTimeout(() => setNotification(null), 3000);
      return;
    }
    if (offer.currency === 'GEMS' && hunter.gems < offer.cost) {
      setNotification('竜晶石が不足しています！');
      setTimeout(() => setNotification(null), 3000);
      return;
    }
    sound.playFanfare();
    const updatedInv = [...hunter.inventory];
    const idx = updatedInv.findIndex(i => i.name === offer.item.name);
    if (idx >= 0) updatedInv[idx] = { ...updatedInv[idx], count: updatedInv[idx].count + offer.item.count };
    else updatedInv.push({ ...offer.item });
    onUpdateHunter({
      gold: offer.currency === 'GOLD' ? hunter.gold - offer.cost : hunter.gold,
      gems: offer.currency === 'GEMS' ? hunter.gems - offer.cost : hunter.gems,
      inventory: updatedInv,
    });
    setBoughtOfferIds(prev => [...prev, offer.id]);
    setNotification(`行商人の特価品「${offer.name}」を購入しました！`);
    setTimeout(() => setNotification(null), 3500);
  };

  const handleBuy = (product: ShopProduct) => {
    const totalCost = product.cost * buyAmount;
    if (product.currency === 'GOLD' && hunter.gold < totalCost) {
      setNotification('所持金（ゴールド）が不足しています！');
      setTimeout(() => setNotification(null), 3000);
      return;
    }
    if (product.currency === 'GEMS' && hunter.gems < totalCost) {
      setNotification('竜晶石が不足しています！');
      setTimeout(() => setNotification(null), 3000);
      return;
    }

    sound.playClick();
    const updatedInv = [...hunter.inventory];
    const existing = updatedInv.find(i => i.name === product.item.name);
    if (existing) {
      existing.count += buyAmount;
    } else {
      updatedInv.push({ ...product.item, count: buyAmount });
    }

    onUpdateHunter({
      gold: product.currency === 'GOLD' ? hunter.gold - totalCost : hunter.gold,
      gems: product.currency === 'GEMS' ? hunter.gems - totalCost : hunter.gems,
      inventory: updatedInv,
    });

    setNotification(`「${product.name}」を ${buyAmount}個 購入しました！`);
    setTimeout(() => setNotification(null), 3000);
  };

  const handleSell = (item: InventoryItem) => {
    if (item.count <= 0) return;
    sound.playClick();
    const sellPrice = item.sellPrice || 10;
    const updatedInv = hunter.inventory
      .map(i => (i.id === item.id ? { ...i, count: i.count - 1 } : i))
      .filter(i => i.count > 0);

    onUpdateHunter({
      gold: hunter.gold + sellPrice,
      inventory: updatedInv,
    });

    setNotification(`「${item.name}」を売却し、${sellPrice}G を獲得しました！`);
    setTimeout(() => setNotification(null), 3000);
  };

  const filteredCatalog = SHOP_CATALOG.filter(p => {
    if (categoryFilter === 'ALL') return true;
    return p.category === categoryFilter;
  });

  return (
    <div className="w-full max-w-6xl mx-auto px-4 py-6 space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-800 pb-4">
        <div>
          <h1 className="text-xl font-bold text-slate-100 flex items-center gap-2">
            <ShoppingBag className="w-5 h-5 text-amber-400" />
            <span>ギルド資材道具屋 (Guild Shop)</span>
          </h1>
          <p className="text-xs text-slate-400 mt-0.5">
            回復薬、スカウト道具、武具レベルアップ素材（鎧玉）、凸機能用「限界突破石」の売買。
          </p>
        </div>

        <div className="flex items-center gap-3">
          <div className="bg-slate-900 border border-amber-500/40 px-3 py-1.5 rounded-lg flex items-center gap-1.5 text-xs font-mono">
            <GoldCoinIcon className="w-4 h-4" />
            <span className="text-amber-300 font-bold tabular-nums">{hunter.gold.toLocaleString()} G</span>
          </div>
          <div className="bg-slate-900 border border-cyan-500/40 px-3 py-1.5 rounded-lg flex items-center gap-1.5 text-xs font-mono">
            <DragonGemIcon className="w-4 h-4" />
            <span className="text-cyan-300 font-bold tabular-nums">{hunter.gems.toLocaleString()}</span>
          </div>
        </div>
      </div>

      {notification && (
        <div className="p-2.5 rounded-lg bg-emerald-950/80 border border-emerald-700 text-emerald-300 text-xs font-bold text-center">
          {notification}
        </div>
      )}

      {/* Buy / Sell Tabs */}
      <div className="flex items-center justify-between border-b border-slate-800 pb-2">
        <div className="flex items-center gap-2">
          <button
            onClick={() => setActiveTab('BUY')}
            className={`px-4 py-2 rounded-lg text-xs font-bold transition-all ${
              activeTab === 'BUY' ? 'bg-amber-400 text-slate-950' : 'bg-slate-900 text-slate-400 hover:text-slate-200'
            }`}
          >
            アイテム購入 (Buy)
          </button>
          <button
            onClick={() => setActiveTab('SELL')}
            className={`px-4 py-2 rounded-lg text-xs font-bold transition-all ${
              activeTab === 'SELL' ? 'bg-amber-400 text-slate-950' : 'bg-slate-900 text-slate-400 hover:text-slate-200'
            }`}
          >
            素材・アイテム売却 (Sell)
          </button>
          <button
            onClick={() => { sound.playClick(); setActiveTab('WANDERING'); }}
            className={`px-4 py-2 rounded-lg text-xs font-bold transition-all flex items-center gap-1 ${
              activeTab === 'WANDERING'
                ? 'bg-emerald-400 text-slate-950 shadow'
                : 'bg-emerald-950/50 border border-emerald-500/40 text-emerald-300 hover:text-emerald-100'
            }`}
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>ゲリラ行商人</span>
          </button>
        </div>

        {activeTab === 'BUY' && (
          <div className="flex items-center gap-1 text-xs">
            <span className="text-slate-400 mr-1">購入個数:</span>
            {[1, 5, 10].map(cnt => (
              <button
                key={cnt}
                onClick={() => setBuyAmount(cnt)}
                className={`px-2.5 py-1 rounded font-mono font-bold ${
                  buyAmount === cnt ? 'bg-amber-400 text-slate-950' : 'bg-slate-900 text-slate-300 hover:bg-slate-800'
                }`}
              >
                ×{cnt}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Category filter for BUY */}
      {activeTab === 'BUY' && (
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <button
            onClick={() => setCategoryFilter('ALL')}
            className={`px-3 py-1 rounded-lg border ${
              categoryFilter === 'ALL' ? 'bg-slate-800 border-amber-400 text-amber-300' : 'bg-slate-900 border-slate-800 text-slate-400'
            }`}
          >
            全て
          </button>
          <button
            onClick={() => setCategoryFilter('RECOVERY')}
            className={`px-3 py-1 rounded-lg border ${
              categoryFilter === 'RECOVERY' ? 'bg-slate-800 border-amber-400 text-amber-300' : 'bg-slate-900 border-slate-800 text-slate-400'
            }`}
          >
            回復・消耗品
          </button>
          <button
            onClick={() => setCategoryFilter('TOOL')}
            className={`px-3 py-1 rounded-lg border ${
              categoryFilter === 'TOOL' ? 'bg-slate-800 border-amber-400 text-amber-300' : 'bg-slate-900 border-slate-800 text-slate-400'
            }`}
          >
            スカウト・狩猟道具
          </button>
          <button
            onClick={() => setCategoryFilter('UPGRADE_MAT')}
            className={`px-3 py-1 rounded-lg border ${
              categoryFilter === 'UPGRADE_MAT' ? 'bg-slate-800 border-amber-400 text-amber-300' : 'bg-slate-900 border-slate-800 text-slate-400'
            }`}
          >
            武具レベル強化素材 (鎧玉)
          </button>
          <button
            onClick={() => setCategoryFilter('LIMIT_MAT')}
            className={`px-3 py-1 rounded-lg border ${
              categoryFilter === 'LIMIT_MAT' ? 'bg-slate-800 border-amber-400 text-amber-300' : 'bg-slate-900 border-slate-800 text-slate-400'
            }`}
          >
            限界突破素材 (凸石)
          </button>
        </div>
      )}

      {/* BUY Horizontal Grid */}
      {activeTab === 'BUY' && (
        <div className="grid grid-rows-2 grid-flow-col gap-4 overflow-x-auto pb-3 auto-cols-[270px]">
          {filteredCatalog.map(prod => (
            <div
              key={prod.id}
              className="p-4 rounded-xl border border-slate-800 bg-slate-900 flex flex-col justify-between gap-3 shadow-sm hover:border-slate-700 transition-all"
            >
              <div>
                <div className="flex items-center justify-between mb-1">
                  <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-slate-800 text-slate-300">
                    {prod.category === 'UPGRADE_MAT' ? '強化素材' : prod.category === 'LIMIT_MAT' ? '凸石' : prod.category === 'TOOL' ? '狩猟具' : '回復薬'}
                  </span>
                  <span className={`font-mono font-bold text-xs ${prod.currency === 'GEMS' ? 'text-cyan-400' : 'text-amber-400'}`}>
                    {(prod.cost * buyAmount).toLocaleString()} {prod.currency === 'GEMS' ? '竜晶石' : 'G'}
                  </span>
                </div>

                <h3 className="text-sm font-bold text-slate-100">{prod.name}</h3>
                <p className="text-xs text-slate-400 mt-1 leading-relaxed">{prod.description}</p>
              </div>

              <button
                onClick={() => handleBuy(prod)}
                className="w-full py-2 bg-amber-400 hover:bg-amber-300 text-slate-950 font-bold text-xs rounded-lg transition-colors flex items-center justify-center gap-1.5 shadow"
              >
                <span>×{buyAmount}個 購入する</span>
              </button>
            </div>
          ))}
        </div>
      )}

      {/* SELL Grid */}
      {activeTab === 'SELL' && (
        <div className="space-y-3">
          <div className="text-xs text-slate-400">所持しているアイテムや剥ぎ取り素材を売却できます:</div>
          <div className="grid grid-rows-2 grid-flow-col gap-3 overflow-x-auto pb-3 auto-cols-[270px]">
            {hunter.inventory.map(item => (
              <div
                key={item.id}
                className="p-3 bg-slate-900 border border-slate-800 rounded-xl flex items-center justify-between gap-3 text-xs"
              >
                <div>
                  <div className="font-bold text-slate-200">{item.name}</div>
                  <div className="text-[10px] text-slate-400">所持数: {item.count} · 売却単価: {item.sellPrice || 10}G</div>
                </div>

                <button
                  onClick={() => handleSell(item)}
                  className="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-amber-400 border border-slate-700 font-bold rounded-lg transition-colors"
                >
                  1個売却
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* WANDERING MERCHANT (#49) */}
      {activeTab === 'WANDERING' && (
        <div className="space-y-4">
          <div className="rounded-2xl p-4 border border-emerald-500/50 bg-gradient-to-r from-emerald-950/60 via-slate-950 to-amber-950/40 flex flex-wrap items-center justify-between gap-3">
            <div>
              <div className="text-[10px] font-bold tracking-widest text-emerald-300">WANDERING GUERRILLA MERCHANT</div>
              <h2 className="text-lg font-black text-white">迷宮の行商人（3時間限定セレクト）</h2>
              <p className="text-xs text-slate-300">普段より大幅割引されたレア強化素材や覚醒石を数量限定で販売中！</p>
            </div>
            <div className="px-4 py-2 rounded-xl bg-black/70 border border-emerald-400/50 text-center font-mono">
              <div className="text-[10px] text-emerald-300">次回品替えまで</div>
              <div className="text-lg font-black text-white tabular-nums">
                {String(mH).padStart(2, '0')}:{String(mM).padStart(2, '0')}:{String(mS).padStart(2, '0')}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {merchant.offers.map(offer => {
              const soldOut = boughtOfferIds.includes(offer.id);
              return (
                <div
                  key={offer.id}
                  className="rounded-2xl border border-emerald-500/40 bg-slate-900 p-4 flex flex-col justify-between gap-3 shadow-lg"
                >
                  <div className="space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[10px] font-black px-2 py-0.5 rounded bg-emerald-500/20 border border-emerald-400/50 text-emerald-200">
                        {offer.tag}
                      </span>
                      <span className="text-[10px] font-mono text-slate-500 line-through">
                        {offer.originalCost.toLocaleString()}
                      </span>
                    </div>
                    <h3 className="text-sm font-black text-white">{offer.name}</h3>
                    <p className="text-xs text-slate-400">{offer.description}</p>
                    <div className={`text-base font-mono font-black ${offer.currency === 'GEMS' ? 'text-cyan-300' : 'text-amber-300'}`}>
                      {offer.cost.toLocaleString()} {offer.currency === 'GEMS' ? '竜晶石' : 'G'}
                    </div>
                  </div>
                  <button
                    type="button"
                    disabled={soldOut}
                    onClick={() => handleBuyWandering(offer)}
                    className={`w-full py-2.5 rounded-xl text-xs font-black transition-all ${
                      soldOut
                        ? 'bg-slate-800 text-slate-500 border border-slate-700 cursor-not-allowed'
                        : 'bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-400 hover:to-teal-400 text-slate-950 shadow'
                    }`}
                  >
                    {soldOut ? '購入済' : '特価で購入する'}
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};
