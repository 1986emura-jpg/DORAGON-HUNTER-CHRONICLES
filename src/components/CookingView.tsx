import React, { useEffect, useMemo, useState } from 'react';
import { Utensils, Store, Search, CheckCircle2, Sparkles, Swords, X, Package } from 'lucide-react';
import { HunterState, InventoryItem, Monster, Rarity } from '../types/game';
import { MONSTERS_DATABASE, getMonstersDroppingMaterial } from '../data/monstersData';
import { addWeeklyPassProgress } from '../data/newFeaturesData';
import {
  COOKING_RECIPES_200,
  FOOD_CATEGORY_META,
  SHOP_BASIC_INGREDIENTS,
  FoodCategory,
  FoodIngredient,
  HIDDEN_BOOST_LABELS,
  HiddenBoostKey,
  CookingRecipe,
} from '../data/cookingData';
import { GoldCoinIcon } from './CurrencyHud';
import { sound } from '../utils/audio';

export interface CookingBattleOrigin {
  from: 'COOKING';
  cookingRecipeId: string;
}

interface CookingViewProps {
  hunter: HunterState;
  onUpdateHunter: (updated: Partial<HunterState>) => void;
  onFightMonster?: (monster: Monster, origin?: CookingBattleOrigin) => void;
  initialDetailRecipeId?: string | null;
  onConsumeInitialState?: () => void;
}

const RARITY_BADGE: Record<Rarity, string> = {
  N: 'bg-slate-700 text-slate-200',
  UC: 'bg-emerald-900/80 text-emerald-200 border border-emerald-500/40',
  R: 'bg-sky-900/80 text-sky-200 border border-sky-500/40',
  SR: 'bg-purple-900/80 text-purple-200 border border-purple-500/40',
  SSR: 'bg-amber-900/80 text-amber-200 border border-amber-400/50',
  UR: 'bg-orange-900/80 text-orange-200 border border-orange-400/60',
  LR: 'bg-rose-900/80 text-rose-200 border border-rose-400/60',
  SEC: 'bg-cyan-900/80 text-cyan-200 border border-cyan-400/70',
  GOD: 'bg-amber-400 text-slate-950 font-black',
  'GOD+': 'bg-gradient-to-r from-rose-500 via-amber-300 to-cyan-400 text-slate-950 font-black',
  EARTH: 'rarity-earth-badge font-black',
  UNIVERSE: 'rarity-universe-badge font-black',
  ULTIMATE: 'rarity-ultimate-badge font-black',
  ETR: 'rarity-etr-badge font-black',
  GXR: 'rarity-gxr-badge font-black',
  EX: 'rarity-ex-badge font-black',
  INFINITY: 'bg-gradient-to-r from-cyan-300 via-fuchsia-400 to-amber-300 text-slate-950 font-black',
  'INF+': 'rarity-infplus-badge font-black',
  SUSHI: 'rarity-sushi-badge font-black',
};

const RARITY_FILTERS: Array<'ALL' | Rarity> = ['ALL', 'N', 'UC', 'R', 'SR', 'SSR', 'UR', 'LR', 'SEC', 'GOD', 'GOD+', 'EARTH', 'UNIVERSE', 'ULTIMATE', 'ETR', 'GXR', 'EX', 'INFINITY', 'INF+'];

export const CookingView: React.FC<CookingViewProps> = ({
  hunter,
  onUpdateHunter,
  onFightMonster,
  initialDetailRecipeId,
  onConsumeInitialState,
}) => {
  const [activeTab, setActiveTab] = useState<'COOK' | 'SHOP'>('COOK');
  const [search, setSearch] = useState('');
  const [rarityFilter, setRarityFilter] = useState<'ALL' | Rarity>('ALL');
  const [shopCat, setShopCat] = useState<'ALL' | FoodCategory>('ALL');
  const [cookFilter, setCookFilter] = useState<'ALL' | 'CRAFTABLE' | 'HIDDEN'>('ALL');
  const [notice, setNotice] = useState<{ kind: 'ok' | 'err'; text: string } | null>(null);
  const [detailRecipe, setDetailRecipe] = useState<CookingRecipe | null>(() =>
    initialDetailRecipeId ? COOKING_RECIPES_200.find(r => r.id === initialDetailRecipeId) || null : null
  );

  useEffect(() => {
    if (initialDetailRecipeId) {
      const found = COOKING_RECIPES_200.find(r => r.id === initialDetailRecipeId) || null;
      if (found) {
        setActiveTab('COOK');
        setDetailRecipe(found);
      }
      onConsumeInitialState?.();
    }
  }, [initialDetailRecipeId, onConsumeInitialState]);

  const showNotice = (kind: 'ok' | 'err', text: string) => {
    setNotice({ kind, text });
    window.setTimeout(() => setNotice(prev => (prev?.text === text ? null : prev)), 3500);
  };

  const countOwned = (name: string): number =>
    hunter.inventory
      .filter(i => i.name === name)
      .reduce((sum, i) => sum + (Number(i.count) || 0), 0);

  const canCook = (recipe: CookingRecipe): boolean => {
    if (hunter.gold < recipe.costGold) return false;
    return recipe.ingredients.every(req => countOwned(req.name) >= req.count);
  };

  const handleCook = (recipe: CookingRecipe) => {
    if (hunter.gold < recipe.costGold) {
      showNotice('err', `調理費用（${recipe.costGold.toLocaleString()} G）が不足しています！`);
      return;
    }
    if (!canCook(recipe)) {
      showNotice('err', '食材が不足しています。基本食材は素材屋さん、希少食材はモンスター討伐で入手できます。');
      return;
    }

    let updatedInv = [...hunter.inventory];
    for (const req of recipe.ingredients) {
      let remaining = req.count;
      updatedInv = updatedInv
        .map(item => {
          if (item.name === req.name && remaining > 0) {
            const take = Math.min(item.count, remaining);
            remaining -= take;
            return { ...item, count: item.count - take };
          }
          return item;
        })
        .filter(item => item.count > 0);
    }

    const nextHidden = { ...(hunter.foodHiddenBonus || {}) };
    if (recipe.hiddenBoost) {
      (Object.entries(recipe.hiddenBoost) as Array<[HiddenBoostKey, number]>).forEach(([k, v]) => {
        nextHidden[k] = (nextHidden[k] || 0) + v;
      });
    }

    const nextCookedMap = {
      ...(hunter.cookedCountMap || {}),
      [recipe.id]: ((hunter.cookedCountMap || {})[recipe.id] || 0) + 1,
    };

    const addHp = recipe.baseBoost.hp || 0;
    const addMp = recipe.baseBoost.mp || 0;
    const addAtk = recipe.baseBoost.atk || 0;
    const addDef = recipe.baseBoost.def || 0;
    const addSpd = recipe.baseBoost.spd || 0;

    onUpdateHunter({
      gold: hunter.gold - recipe.costGold,
      inventory: updatedInv,
      maxHp: hunter.maxHp + addHp,
      hp: hunter.hp + addHp,
      maxMp: hunter.maxMp + addMp,
      mp: hunter.mp + addMp,
      baseAtk: hunter.baseAtk + addAtk,
      baseDef: hunter.baseDef + addDef,
      baseSpd: hunter.baseSpd + addSpd,
      foodHiddenBonus: nextHidden,
      cookedCountMap: nextCookedMap,
      weeklyPass: addWeeklyPassProgress(hunter.weeklyPass, 'cookCount', 1),
    });

    sound.playFanfare();
    const parts: string[] = [];
    if (addHp) parts.push(`HP+${addHp}`);
    if (addMp) parts.push(`MP+${addMp}`);
    if (addAtk) parts.push(`ATK+${addAtk}`);
    if (addDef) parts.push(`DEF+${addDef}`);
    if (addSpd) parts.push(`SPD+${addSpd}`);
    if (recipe.hiddenBoost) {
      Object.entries(recipe.hiddenBoost).forEach(([k, v]) => {
        parts.push(`${HIDDEN_BOOST_LABELS[k as HiddenBoostKey]}+${v}`);
      });
    }
    showNotice('ok', `「${recipe.name}」を調理して完食！ ${parts.join(' / ')} 恒久UP！`);
  };

  const handleCookToInventory = (recipe: CookingRecipe) => {
    if (hunter.gold < recipe.costGold) {
      showNotice('err', `調理費用（${recipe.costGold.toLocaleString()} G）が不足しています！`);
      return;
    }
    if (!canCook(recipe)) {
      showNotice('err', '食材が不足しています。詳細・素材狩りボタンからドロップ元モンスターを確認できます。');
      return;
    }

    let updatedInv = [...hunter.inventory];
    for (const req of recipe.ingredients) {
      let remaining = req.count;
      updatedInv = updatedInv
        .map(item => {
          if (item.name === req.name && remaining > 0) {
            const take = Math.min(item.count, remaining);
            remaining -= take;
            return { ...item, count: item.count - take };
          }
          return item;
        })
        .filter(item => item.count > 0);
    }

    const dishId = `dish_${recipe.id}`;
    const existing = updatedInv.find(i => i.id === dishId || i.name === recipe.name);
    const boostParts: string[] = [];
    if (recipe.baseBoost.hp) boostParts.push(`HP+${recipe.baseBoost.hp}`);
    if (recipe.baseBoost.mp) boostParts.push(`MP+${recipe.baseBoost.mp}`);
    if (recipe.baseBoost.atk) boostParts.push(`ATK+${recipe.baseBoost.atk}`);
    if (recipe.baseBoost.def) boostParts.push(`DEF+${recipe.baseBoost.def}`);
    if (recipe.baseBoost.spd) boostParts.push(`SPD+${recipe.baseBoost.spd}`);
    if (recipe.hiddenBoost) {
      Object.entries(recipe.hiddenBoost).forEach(([k, v]) => {
        boostParts.push(`${HIDDEN_BOOST_LABELS[k as HiddenBoostKey]}+${v}`);
      });
    }

    const nextItem: InventoryItem = existing
      ? { ...existing, count: existing.count + 1 }
      : {
          id: dishId,
          name: recipe.name,
          count: 1,
          type: 'MATERIAL',
          sellPrice: Math.max(50, Math.round(recipe.costGold * 0.8)),
          description: `[料理] ${boostParts.join(' / ')}（マーケット出品可能）`,
        };

    if (existing) {
      updatedInv = updatedInv.map(i => (i.id === existing.id ? nextItem : i));
    } else {
      updatedInv.push(nextItem);
    }

    onUpdateHunter({
      gold: hunter.gold - recipe.costGold,
      inventory: updatedInv,
      weeklyPass: addWeeklyPassProgress(hunter.weeklyPass, 'cookCount', 1),
    });
    sound.playFanfare();
    showNotice('ok', `「${recipe.name}」を調理して所持品に保管しました！マーケットの「料理」タブから出品できます。`);
  };

  const handleHuntMonsterById = (monsterId: string) => {
    if (!onFightMonster) return;
    const found = MONSTERS_DATABASE.find(m => m.id === monsterId);
    if (!found) return;
    sound.playSlash(true);
    const origin: CookingBattleOrigin | undefined = detailRecipe
      ? { from: 'COOKING', cookingRecipeId: detailRecipe.id }
      : undefined;
    setDetailRecipe(null);
    onFightMonster(found, origin);
  };

  const handleBuyIngredient = (ing: FoodIngredient, qty: number) => {
    const total = ing.buyPrice * qty;
    if (hunter.gold < total) {
      showNotice('err', `ゴールドが不足しています（必要: ${total.toLocaleString()} G）。`);
      return;
    }

    const updatedInv = [...hunter.inventory];
    const existingIdx = updatedInv.findIndex(i => i.name === ing.name);
    if (existingIdx >= 0) {
      updatedInv[existingIdx] = { ...updatedInv[existingIdx], count: updatedInv[existingIdx].count + qty };
    } else {
      const newItem: InventoryItem = {
        id: ing.id,
        name: ing.name,
        count: qty,
        type: 'MATERIAL',
        description: `[食材・${ing.categoryLabel}] ${ing.description}`,
        sellPrice: ing.sellPrice,
      };
      updatedInv.push(newItem);
    }

    onUpdateHunter({
      gold: hunter.gold - total,
      inventory: updatedInv,
    });
    sound.playClick();
    showNotice('ok', `食材「${ing.name}」×${qty} を購入しました！`);
  };

  const filteredRecipes = useMemo(() => {
    const q = search.trim().toLowerCase();
    return COOKING_RECIPES_200.filter(r => {
      if (rarityFilter !== 'ALL' && r.rarity !== rarityFilter) return false;
      if (cookFilter === 'CRAFTABLE' && !canCook(r)) return false;
      if (cookFilter === 'HIDDEN' && (!r.hiddenBoost || Object.keys(r.hiddenBoost).length === 0)) return false;
      if (q) {
        const hitName = r.name.toLowerCase().includes(q);
        const hitCat = r.categoryLabel.toLowerCase().includes(q);
        const hitIng = r.ingredients.some(i => i.name.toLowerCase().includes(q));
        if (!hitName && !hitCat && !hitIng) return false;
      }
      return true;
    });
  }, [search, rarityFilter, cookFilter, hunter.inventory, hunter.gold]);

  const filteredIngredients = useMemo(() => {
    const q = search.trim().toLowerCase();
    return SHOP_BASIC_INGREDIENTS.filter(ing => {
      if (shopCat !== 'ALL' && ing.category !== shopCat) return false;
      if (rarityFilter !== 'ALL' && ing.rarity !== rarityFilter) return false;
      if (q && !ing.name.toLowerCase().includes(q) && !ing.categoryLabel.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [shopCat, rarityFilter, search]);

  const totalFoodHiddenEntries = Object.entries(hunter.foodHiddenBonus || {}).filter(([, v]) => (v || 0) > 0) as Array<[HiddenBoostKey, number]>;
  const totalCookedDishes = Object.values(hunter.cookedCountMap || {}).reduce((s, n) => s + n, 0);

  return (
    <div className="w-full max-w-6xl mx-auto px-4 py-6 space-y-5">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-800 pb-4">
        <div>
          <h1 className="text-xl font-bold text-slate-100 flex items-center gap-2 font-serif">
            <Utensils className="w-5 h-5 text-amber-400" />
            <span>狩人キッチン・料理専門素材屋</span>
          </h1>
          <p className="text-xs text-slate-400 mt-0.5">
            食材100種・料理300種で基礎ステータス・裏ステータス・ガチャ運を恒久強化（累計調理: {totalCookedDishes}回）。希少食材はモンスター討伐で入手できます。
          </p>
        </div>

        <div className="bg-slate-900 border border-amber-500/40 px-3.5 py-2 rounded-xl flex items-center gap-2 font-mono text-xs shrink-0">
          <GoldCoinIcon className="w-4 h-4" />
          <span className="font-black text-amber-300 tabular-nums">{hunter.gold.toLocaleString()} G</span>
        </div>
      </div>

      {/* Permanent cooking hidden stat summary */}
      {totalFoodHiddenEntries.length > 0 && (
        <div className="bg-slate-900/90 border border-amber-500/30 rounded-xl px-4 py-2.5 flex flex-wrap items-center gap-2 text-[11px]">
          <span className="font-bold text-amber-300 flex items-center gap-1">
            <Sparkles className="w-3.5 h-3.5" />
            <span>料理による裏ステ上昇累計:</span>
          </span>
          {totalFoodHiddenEntries.map(([k, v]) => (
            <span key={k} className="px-2 py-0.5 rounded bg-slate-950 border border-slate-800 font-mono text-emerald-300">
              {HIDDEN_BOOST_LABELS[k]}+{v}
            </span>
          ))}
        </div>
      )}

      {notice && (
        <div
          className={`px-4 py-2.5 rounded-xl border text-xs font-bold flex items-center gap-2 ${
            notice.kind === 'ok'
              ? 'bg-emerald-950/70 border-emerald-600/60 text-emerald-200'
              : 'bg-rose-950/70 border-rose-600/60 text-rose-200'
          }`}
        >
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{notice.text}</span>
        </div>
      )}

      {/* Main Tabs: Cooking Kitchen / Ingredient Shop */}
      <div className="flex items-center gap-2 border-b border-slate-800 pb-2">
        <button
          type="button"
          onClick={() => { sound.playClick(); setActiveTab('COOK'); }}
          className={`flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-bold transition-all ${
            activeTab === 'COOK' ? 'bg-amber-400 text-slate-950 shadow' : 'bg-slate-900 text-slate-400 hover:text-slate-200'
          }`}
        >
          <Utensils className="w-4 h-4" />
          <span>料理作成 (全300種)</span>
        </button>
        <button
          type="button"
          onClick={() => { sound.playClick(); setActiveTab('SHOP'); }}
          className={`flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-bold transition-all ${
            activeTab === 'SHOP' ? 'bg-amber-400 text-slate-950 shadow' : 'bg-slate-900 text-slate-400 hover:text-slate-200'
          }`}
        >
          <Store className="w-4 h-4" />
          <span>基本食材屋 ({SHOP_BASIC_INGREDIENTS.length}種)</span>
        </button>
      </div>

      {/* Search & Filters */}
      <div className="space-y-2.5">
        <div className="flex flex-col sm:flex-row gap-2">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-500 absolute left-3 top-2.5 pointer-events-none" />
            <input
              type="text"
              value={search}
              onChange={e => setSearch(e.target.value)}
              placeholder={activeTab === 'COOK' ? '料理名・食材名で検索…' : '食材名・カテゴリで検索…'}
              className="w-full bg-slate-950 border border-slate-800 rounded-lg pl-9 pr-3 py-2 text-xs text-slate-100 focus:outline-none focus:border-amber-400"
            />
          </div>

          {activeTab === 'COOK' && (
            <div className="flex items-center gap-1.5 overflow-x-auto">
              {[
                { id: 'ALL', label: '全料理' },
                { id: 'CRAFTABLE', label: '作成可能のみ' },
                { id: 'HIDDEN', label: '裏ステ・ガチャ運' },
              ].map(f => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => { sound.playClick(); setCookFilter(f.id as any); }}
                  className={`px-3 py-2 rounded-lg text-xs font-bold whitespace-nowrap border ${
                    cookFilter === f.id
                      ? 'bg-amber-500/20 border-amber-400 text-amber-200'
                      : 'bg-slate-900 border-slate-800 text-slate-400 hover:text-slate-200'
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Shop Category Filter */}
        {activeTab === 'SHOP' && (
          <div className="space-y-2">
            <div className="text-[11px] text-amber-200/90 bg-amber-950/30 border border-amber-500/30 rounded-lg px-3 py-2 flex items-center gap-2">
              <span className="material-symbols-outlined text-base text-amber-400">info</span>
              <span>素材屋では最低限の基本食材（Nランク）のみ取り扱います。UC以上の希少食材はモンスターからドロップします。</span>
            </div>
            <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
              <button
                type="button"
                onClick={() => { sound.playClick(); setShopCat('ALL'); }}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold whitespace-nowrap border ${
                  shopCat === 'ALL' ? 'bg-amber-400 text-slate-950 border-amber-300' : 'bg-slate-900 border-slate-800 text-slate-400'
                }`}
              >
                すべて ({SHOP_BASIC_INGREDIENTS.length})
              </button>
              {(Object.keys(FOOD_CATEGORY_META) as FoodCategory[]).map(cat => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => { sound.playClick(); setShopCat(cat); }}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold whitespace-nowrap border flex items-center gap-1 ${
                    shopCat === cat ? 'bg-amber-400 text-slate-950 border-amber-300' : 'bg-slate-900 border-slate-800 text-slate-400'
                  }`}
                >
                  <span className="material-symbols-outlined text-sm">{FOOD_CATEGORY_META[cat].icon}</span>
                  <span>{FOOD_CATEGORY_META[cat].label}</span>
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Rarity Filter */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
          {RARITY_FILTERS.map(rf => (
            <button
              key={rf}
              type="button"
              onClick={() => { sound.playClick(); setRarityFilter(rf); }}
              className={`px-2.5 py-1 rounded text-[11px] font-mono font-bold whitespace-nowrap border ${
                rarityFilter === rf
                  ? 'bg-slate-100 text-slate-950 border-white'
                  : 'bg-slate-950 border-slate-800 text-slate-400 hover:text-slate-200'
              }`}
            >
              {rf === 'ALL' ? '全ランク' : rf === 'INFINITY' ? 'INF' : rf}
            </button>
          ))}
        </div>
      </div>

      {/* COOKING RECIPES TAB */}
      {activeTab === 'COOK' && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
          {filteredRecipes.length === 0 ? (
            <div className="col-span-full py-12 text-center text-xs text-slate-500">
              条件に一致する料理がありません。
            </div>
          ) : (
            filteredRecipes.map(recipe => {
              const ready = canCook(recipe);
              const cookedCnt = (hunter.cookedCountMap || {})[recipe.id] || 0;
              return (
                <div
                  key={recipe.id}
                  className={`p-4 rounded-xl border bg-slate-900 flex flex-col justify-between gap-3 ${
                    ready ? 'border-amber-400/70' : 'border-slate-800'
                  }`}
                >
                  <div className="space-y-2">
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-2 min-w-0">
                        <div className="w-9 h-9 rounded-lg bg-slate-950 border border-amber-500/30 text-amber-300 flex items-center justify-center shrink-0">
                          <span className="material-symbols-outlined text-xl">{recipe.icon}</span>
                        </div>
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <span className={`text-[10px] px-1.5 py-0.5 rounded font-mono ${RARITY_BADGE[recipe.rarity]}`}>
                              {recipe.rarity === 'INFINITY' ? 'INF' : recipe.rarity}
                            </span>
                            <span className="text-[10px] text-slate-400">{recipe.categoryLabel}</span>
                            {cookedCnt > 0 && (
                              <span className="text-[10px] font-mono text-emerald-400">調理済×{cookedCnt}</span>
                            )}
                          </div>
                          <h3 className="text-sm font-black text-slate-100 truncate">{recipe.name}</h3>
                        </div>
                      </div>
                    </div>

                    {/* Base & Hidden Stat Gains */}
                    <div className="flex flex-wrap gap-1 text-[10px] font-mono">
                      {recipe.baseBoost.hp && <span className="px-1.5 py-0.5 rounded bg-emerald-950/70 text-emerald-300 border border-emerald-700/40">HP+{recipe.baseBoost.hp}</span>}
                      {recipe.baseBoost.mp && <span className="px-1.5 py-0.5 rounded bg-blue-950/70 text-blue-300 border border-blue-700/40">MP+{recipe.baseBoost.mp}</span>}
                      {recipe.baseBoost.atk && <span className="px-1.5 py-0.5 rounded bg-rose-950/70 text-rose-300 border border-rose-700/40">ATK+{recipe.baseBoost.atk}</span>}
                      {recipe.baseBoost.def && <span className="px-1.5 py-0.5 rounded bg-cyan-950/70 text-cyan-300 border border-cyan-700/40">DEF+{recipe.baseBoost.def}</span>}
                      {recipe.baseBoost.spd && <span className="px-1.5 py-0.5 rounded bg-purple-950/70 text-purple-300 border border-purple-700/40">SPD+{recipe.baseBoost.spd}</span>}
                      {recipe.hiddenBoost && Object.entries(recipe.hiddenBoost).map(([k, v]) => (
                        <span
                          key={k}
                          className={`px-1.5 py-0.5 rounded border font-bold ${
                            k === 'gachaLuck'
                              ? 'bg-fuchsia-950/80 text-fuchsia-200 border-fuchsia-400/50'
                              : 'bg-amber-950/70 text-amber-200 border-amber-500/40'
                          }`}
                        >
                          裏:{HIDDEN_BOOST_LABELS[k as HiddenBoostKey]}+{v}
                        </span>
                      ))}
                    </div>

                    {/* Required Ingredients */}
                    <div className="bg-slate-950 border border-slate-800 rounded-lg p-2 space-y-1 text-[11px]">
                      {recipe.ingredients.map(req => {
                        const have = countOwned(req.name);
                        const ok = have >= req.count;
                        return (
                          <div key={req.name} className="flex items-center justify-between font-mono">
                            <span className="text-slate-300 truncate">{req.name}</span>
                            <span className={ok ? 'text-emerald-400 font-bold' : 'text-rose-400'}>
                              {have}/{req.count}
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <div className={`flex items-center justify-between text-[11px] font-mono px-2 py-1 rounded border ${
                      hunter.gold >= recipe.costGold
                        ? 'bg-slate-950 border-slate-800 text-amber-300'
                        : 'bg-rose-950/40 border-rose-700/50 text-rose-300'
                    }`}>
                      <span>調理費用</span>
                      <span className="font-bold">{recipe.costGold.toLocaleString()} G</span>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        sound.playClick();
                        setDetailRecipe(recipe);
                      }}
                      className="w-full py-1.5 bg-slate-800 hover:bg-slate-700 border border-amber-500/40 text-amber-200 font-bold text-[11px] rounded-lg flex items-center justify-center gap-1.5 transition-colors"
                    >
                      <Search className="w-3.5 h-3.5" />
                      <span>詳細・素材狩り</span>
                    </button>
                    <div className="grid grid-cols-2 gap-1.5">
                      <button
                        type="button"
                        disabled={!ready}
                        onClick={() => handleCook(recipe)}
                        className={`py-2 px-1.5 rounded-lg text-[11px] font-black transition-all flex items-center justify-center gap-1 ${
                          ready
                            ? 'bg-gradient-to-r from-amber-400 to-amber-500 hover:from-amber-300 hover:to-amber-400 text-slate-950 shadow'
                            : 'bg-slate-800 text-slate-500 cursor-not-allowed'
                        }`}
                      >
                        <Utensils className="w-3.5 h-3.5 shrink-0" />
                        <span>食べる</span>
                      </button>
                      <button
                        type="button"
                        disabled={!ready}
                        onClick={() => handleCookToInventory(recipe)}
                        className={`py-2 px-1.5 rounded-lg text-[11px] font-black transition-all flex items-center justify-center gap-1 border ${
                          ready
                            ? 'bg-emerald-950/80 hover:bg-emerald-900 border-emerald-400/70 text-emerald-200 shadow'
                            : 'bg-slate-800 border-slate-700 text-slate-500 cursor-not-allowed'
                        }`}
                      >
                        <Package className="w-3.5 h-3.5 shrink-0" />
                        <span>保管(売る)</span>
                      </button>
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>
      )}

      {/* COOKING INGREDIENT SHOP TAB */}
      {activeTab === 'SHOP' && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {filteredIngredients.length === 0 ? (
            <div className="col-span-full py-12 text-center text-xs text-slate-500">
              条件に一致する食材がありません。
            </div>
          ) : (
            filteredIngredients.map(ing => {
              const owned = countOwned(ing.name);
              const canBuy1 = hunter.gold >= ing.buyPrice;
              const canBuy10 = hunter.gold >= ing.buyPrice * 10;
              return (
                <div
                  key={ing.id}
                  className="p-3.5 rounded-xl bg-slate-900 border border-slate-800 flex flex-col justify-between gap-2.5"
                >
                  <div className="space-y-1">
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-2 min-w-0">
                        <div className="w-8 h-8 rounded-lg bg-slate-950 border border-slate-700 text-amber-300 flex items-center justify-center shrink-0">
                          <span className="material-symbols-outlined text-lg">{ing.icon}</span>
                        </div>
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5">
                            <span className={`text-[10px] px-1.5 py-0.5 rounded font-mono ${RARITY_BADGE[ing.rarity]}`}>
                              {ing.rarity === 'INFINITY' ? 'INF' : ing.rarity}
                            </span>
                            <span className="text-[10px] text-slate-400">{ing.categoryLabel}</span>
                          </div>
                          <h3 className="text-sm font-bold text-slate-100 truncate">{ing.name}</h3>
                        </div>
                      </div>
                      <span className="text-[10px] font-mono text-amber-300 shrink-0">所持 {owned}</span>
                    </div>
                    <p className="text-[11px] text-slate-400 leading-snug">{ing.description}</p>
                  </div>

                  <div className="flex items-center justify-between gap-2 pt-1 border-t border-slate-800">
                    <div className="font-mono text-xs font-black text-amber-300">
                      {ing.buyPrice.toLocaleString()} G
                    </div>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        disabled={!canBuy1}
                        onClick={() => handleBuyIngredient(ing, 1)}
                        className="px-3 py-1.5 rounded-lg bg-amber-400 hover:bg-amber-300 disabled:opacity-40 text-slate-950 font-black text-[11px]"
                      >
                        ×1購入
                      </button>
                      <button
                        type="button"
                        disabled={!canBuy10}
                        onClick={() => handleBuyIngredient(ing, 10)}
                        className="px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 disabled:opacity-40 text-amber-200 border border-amber-500/40 font-bold text-[11px]"
                      >
                        ×10
                      </button>
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>
      )}
      {/* Recipe Detail & Material Drop Lookup Modal */}
      {detailRecipe && (
        <div
          className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setDetailRecipe(null)}
        >
          <div
            className="w-full max-w-2xl max-h-[88vh] overflow-y-auto bg-slate-950 border border-amber-500/50 rounded-2xl p-5 shadow-2xl space-y-4"
            onClick={e => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3 border-b border-slate-800 pb-3">
              <div>
                <div className="text-[11px] font-mono text-amber-400 font-bold">
                  料理レシピ詳細 · {detailRecipe.rarity === 'INFINITY' ? 'INF' : detailRecipe.rarity} · {detailRecipe.categoryLabel}
                </div>
                <h2 className="text-lg font-black text-white mt-0.5">{detailRecipe.name}</h2>
                <p className="text-xs text-slate-400 mt-1">
                  調理して食べるか、保管してマーケットの「料理」カテゴリで販売できます。
                </p>
              </div>
              <button
                type="button"
                onClick={() => setDetailRecipe(null)}
                className="p-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-slate-400 hover:text-white border border-slate-700 shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-3">
              <div className="text-xs font-bold text-amber-300">
                必要食材とドロップ元モンスター（ボタンから即バトル開始！）
              </div>

              {detailRecipe.ingredients.map((req, idx) => {
                const playerHas = countOwned(req.name);
                const hasEnough = playerHas >= req.count;
                const isShopBasic = SHOP_BASIC_INGREDIENTS.some(s => s.name === req.name);
                const sources = getMonstersDroppingMaterial(req.name);

                return (
                  <div key={`${req.name}_${idx}`} className="p-3.5 rounded-xl bg-slate-900 border border-slate-800 space-y-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-sm font-bold text-slate-100">
                        {req.name}
                        {isShopBasic && (
                          <span className="ml-2 text-[10px] px-1.5 py-0.5 rounded bg-emerald-950 border border-emerald-500/50 text-emerald-300 font-normal">
                            基本食材屋で購入可
                          </span>
                        )}
                      </span>
                      <span className={`text-xs font-mono font-bold px-2 py-0.5 rounded border ${
                        hasEnough
                          ? 'bg-emerald-950/70 border-emerald-600/50 text-emerald-300'
                          : 'bg-rose-950/60 border-rose-600/50 text-rose-300'
                      }`}>
                        所持 {playerHas} / 必要 {req.count}
                      </span>
                    </div>

                    {sources.length === 0 ? (
                      <div className="text-xs text-slate-400">
                        {isShopBasic ? '「基本食材屋」タブで購入できます。' : 'ダンジョン宝箱や素材屋で入手できます。'}
                      </div>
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
                <span className="text-slate-400">調理費用: <strong className="text-amber-300">{detailRecipe.costGold.toLocaleString()} G</strong></span>
                <span className="text-slate-400">所持ゴールド: <strong className="text-slate-200">{hunter.gold.toLocaleString()} G</strong></span>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
