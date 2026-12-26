import React, { useState, useMemo } from 'react';
import { Package, Search, Gem, Hammer, HeartPulse, Sparkles, Ticket, ArrowUpDown, BookOpen } from 'lucide-react';
import { HunterState, InventoryItem } from '../types/game';
import { GoldCoinIcon } from './CurrencyHud';
import { getMaterialDropMap, MaterialDropSource } from '../data/monstersData';
import { EXPANSION_50_MATERIALS } from '../data/materialsData';
import { ALCHEMY_RECIPES, AlchemyRecipe } from '../data/extraSystemsData';
import { sound } from '../utils/audio';

interface MaterialsViewProps {
  hunter: HunterState;
  onUpdateHunter: (updated: Partial<HunterState>) => void;
}

type ViewTab = 'WAREHOUSE' | 'DROPS' | 'ALCHEMY';
type MatFilter = 'ALL' | 'MATERIAL' | 'UPGRADE_MAT' | 'LIMIT_MAT' | 'CONSUMABLE' | 'TICKET';
type SortMode = 'COUNT_DESC' | 'PRICE_DESC' | 'NAME_ASC';

const TYPE_META: Record<
  InventoryItem['type'],
  { label: string; badgeClass: string; borderClass: string; icon: React.ReactNode }
> = {
  MATERIAL: {
    label: '剥ぎ取り素材',
    badgeClass: 'bg-amber-500/20 text-amber-300 border-amber-500/40',
    borderClass: 'border-amber-800/60 hover:border-amber-500/70',
    icon: <Package className="w-5 h-5 text-amber-400" />,
  },
  UPGRADE_MAT: {
    label: '強化鉱石・鎧玉',
    badgeClass: 'bg-cyan-500/20 text-cyan-300 border-cyan-500/40',
    borderClass: 'border-cyan-800/60 hover:border-cyan-500/70',
    icon: <Hammer className="w-5 h-5 text-cyan-400" />,
  },
  LIMIT_MAT: {
    label: '限界突破石',
    badgeClass: 'bg-purple-500/20 text-purple-300 border-purple-500/40',
    borderClass: 'border-purple-800/60 hover:border-purple-500/70',
    icon: <Gem className="w-5 h-5 text-purple-400" />,
  },
  HEAL: {
    label: '回復薬',
    badgeClass: 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40',
    borderClass: 'border-emerald-800/60 hover:border-emerald-500/70',
    icon: <HeartPulse className="w-5 h-5 text-emerald-400" />,
  },
  BUFF: {
    label: '強化・狩猟具',
    badgeClass: 'bg-orange-500/20 text-orange-300 border-orange-500/40',
    borderClass: 'border-orange-800/60 hover:border-orange-500/70',
    icon: <Sparkles className="w-5 h-5 text-orange-400" />,
  },
  BALL: {
    label: 'スカウト球',
    badgeClass: 'bg-sky-500/20 text-sky-300 border-sky-500/40',
    borderClass: 'border-sky-800/60 hover:border-sky-500/70',
    icon: <Sparkles className="w-5 h-5 text-sky-400" />,
  },
  TICKET: {
    label: '召喚札',
    badgeClass: 'bg-rose-500/20 text-rose-300 border-rose-500/40',
    borderClass: 'border-rose-800/60 hover:border-rose-500/70',
    icon: <Ticket className="w-5 h-5 text-rose-400" />,
  },
};

export const MaterialsView: React.FC<MaterialsViewProps> = ({ hunter, onUpdateHunter }) => {
  const [viewTab, setViewTab] = useState<ViewTab>('WAREHOUSE');
  const [filter, setFilter] = useState<MatFilter>('ALL');
  const [sortMode, setSortMode] = useState<SortMode>('COUNT_DESC');
  const [query, setQuery] = useState('');
  const [dropQuery, setDropQuery] = useState('');
  const [onlyNew50, setOnlyNew50] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  const dropMap = useMemo(() => getMaterialDropMap(), []);
  const new50Names = useMemo(() => new Set(EXPANSION_50_MATERIALS.map(m => m.name)), []);

  const showNotice = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(prev => (prev === msg ? null : prev)), 3000);
  };

  const summary = useMemo(() => {
    const active = hunter.inventory.filter(i => i.count > 0);
    const totalCount = active.reduce((acc, i) => acc + i.count, 0);
    const materialKinds = active.filter(i => i.type === 'MATERIAL').length;
    const totalValue = active.reduce((acc, i) => acc + (i.sellPrice || 10) * i.count, 0);
    return { kindCount: active.length, totalCount, materialKinds, totalValue };
  }, [hunter.inventory]);

  const filtered = useMemo(() => {
    let items = hunter.inventory.filter(i => i.count > 0);
    if (filter === 'CONSUMABLE') {
      items = items.filter(i => i.type === 'HEAL' || i.type === 'BUFF' || i.type === 'BALL');
    } else if (filter !== 'ALL') {
      items = items.filter(i => i.type === filter);
    }
    if (query.trim()) {
      const q = query.trim().toLowerCase();
      items = items.filter(i => i.name.toLowerCase().includes(q) || i.description.toLowerCase().includes(q));
    }
    return [...items].sort((a, b) => {
      if (sortMode === 'COUNT_DESC') return b.count - a.count;
      if (sortMode === 'PRICE_DESC') return (b.sellPrice || 0) - (a.sellPrice || 0);
      return a.name.localeCompare(b.name, 'ja');
    });
  }, [hunter.inventory, filter, query, sortMode]);

  const dropCatalog = useMemo(() => {
    const q = dropQuery.trim().toLowerCase();
    const entries: Array<{ materialName: string; isNew50: boolean; sources: MaterialDropSource[] }> = [];
    dropMap.forEach((sources, materialName) => {
      const isNew = new50Names.has(materialName);
      if (onlyNew50 && !isNew) return;
      if (q) {
        const matchMat = materialName.toLowerCase().includes(q);
        const matchMon = sources.some(s => s.monsterName.toLowerCase().includes(q) || s.monsterSpecies.toLowerCase().includes(q));
        if (!matchMat && !matchMon) return;
      }
      entries.push({ materialName, isNew50: isNew, sources });
    });
    return entries.sort((a, b) => {
      if (a.isNew50 !== b.isNew50) return a.isNew50 ? -1 : 1;
      return a.materialName.localeCompare(b.materialName, 'ja');
    });
  }, [dropMap, dropQuery, onlyNew50, new50Names]);

  const handleSell = (item: InventoryItem, amount: number) => {
    const sellAmt = Math.min(amount, item.count);
    if (sellAmt <= 0) return;
    sound.playClick();
    const gain = (item.sellPrice || 10) * sellAmt;
    const updatedInv = hunter.inventory
      .map(i => (i.id === item.id ? { ...i, count: i.count - sellAmt } : i))
      .filter(i => i.count > 0);
    onUpdateHunter({ gold: hunter.gold + gain, inventory: updatedInv });
    showNotice(`「${item.name}」×${sellAmt} を売却し、${gain.toLocaleString()} G を獲得！`);
  };

  const totalMaterialQty = useMemo(
    () => hunter.inventory.filter(i => i.type === 'MATERIAL' && i.count > 0).reduce((s, i) => s + i.count, 0),
    [hunter.inventory]
  );

  const handleCraftAlchemy = (recipe: AlchemyRecipe) => {
    if (totalMaterialQty < recipe.requiredMatCount) {
      showNotice(`剥ぎ取り素材が不足しています（必要: ${recipe.requiredMatCount}個 / 所持: ${totalMaterialQty}個）`);
      return;
    }
    if (hunter.gold < recipe.requiredGold) {
      showNotice(`ゴールドが不足しています（必要: ${recipe.requiredGold.toLocaleString()} G）`);
      return;
    }
    sound.playFanfare();
    let remaining = recipe.requiredMatCount;
    // Consume surplus materials with highest counts first
    const matsByQty = [...hunter.inventory]
      .filter(i => i.type === 'MATERIAL' && i.count > 0)
      .sort((a, b) => b.count - a.count);
    const consumeMap = new Map<string, number>();
    for (const m of matsByQty) {
      if (remaining <= 0) break;
      const take = Math.min(m.count, remaining);
      consumeMap.set(m.id, take);
      remaining -= take;
    }
    let nextInv = hunter.inventory
      .map(i => (consumeMap.has(i.id) ? { ...i, count: i.count - (consumeMap.get(i.id) || 0) } : i))
      .filter(i => i.count > 0);

    let nextGold = hunter.gold - recipe.requiredGold;
    let nextGems = hunter.gems;

    if (recipe.rewardKind === 'GOLD') {
      nextGold += recipe.rewardAmount;
    } else if (recipe.rewardKind === 'GEMS') {
      nextGems += recipe.rewardAmount;
    } else if (recipe.rewardItem) {
      const idx = nextInv.findIndex(i => i.name === recipe.rewardItem!.name);
      if (idx >= 0) {
        nextInv = nextInv.map((it, k) => (k === idx ? { ...it, count: it.count + recipe.rewardItem!.count } : it));
      } else {
        nextInv = [...nextInv, { ...recipe.rewardItem }];
      }
    }

    onUpdateHunter({
      gold: nextGold,
      gems: nextGems,
      inventory: nextInv,
      alchemyCount: (hunter.alchemyCount || 0) + 1,
    });
    showNotice(`合成成功！「${recipe.name}」を練成しました！`);
  };

  return (
    <div className="w-full max-w-6xl mx-auto px-4 py-6 space-y-6">
      {/* Header & Summary */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow-xl space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h1 className="text-xl font-bold text-slate-100 flex items-center gap-2 font-serif">
              <Package className="w-5 h-5 text-amber-400" />
              <span>素材倉庫 · ドロップ逆引き図鑑</span>
            </h1>
            <p className="text-xs text-slate-400 mt-0.5">
              追加素材50種を含む全素材の所持管理と、どのモンスターからドロップするかの逆引き検索ができます。
            </p>
          </div>
          <div className="flex items-center gap-2 text-xs font-mono">
            <div className="px-3 py-1.5 bg-slate-950 border border-amber-500/40 rounded-lg text-amber-300 font-bold flex items-center gap-1.5">
              <GoldCoinIcon className="w-4 h-4" />
              <span>{hunter.gold.toLocaleString()} G</span>
            </div>
          </div>
        </div>

        {/* Mode Switcher */}
        <div className="grid grid-cols-3 gap-2 p-1 bg-slate-950 border border-slate-800 rounded-xl text-xs font-bold">
          <button
            onClick={() => { sound.playClick(); setViewTab('WAREHOUSE'); }}
            className={`py-2 rounded-lg flex items-center justify-center gap-1.5 transition-colors ${
              viewTab === 'WAREHOUSE' ? 'bg-amber-400 text-slate-950' : 'text-slate-400 hover:text-slate-100'
            }`}
          >
            <Package className="w-4 h-4" />
            <span>所持倉庫 ({summary.kindCount})</span>
          </button>
          <button
            onClick={() => { sound.playClick(); setViewTab('DROPS'); }}
            className={`py-2 rounded-lg flex items-center justify-center gap-1.5 transition-colors ${
              viewTab === 'DROPS' ? 'bg-amber-400 text-slate-950' : 'text-slate-400 hover:text-slate-100'
            }`}
          >
            <BookOpen className="w-4 h-4" />
            <span>ドロップ図鑑</span>
          </button>
          <button
            onClick={() => { sound.playClick(); setViewTab('ALCHEMY'); }}
            className={`py-2 rounded-lg flex items-center justify-center gap-1.5 transition-colors ${
              viewTab === 'ALCHEMY' ? 'bg-purple-400 text-slate-950' : 'text-purple-300 hover:text-purple-100'
            }`}
          >
            <Sparkles className="w-4 h-4" />
            <span>素材変換・合成所</span>
          </button>
        </div>

        {viewTab === 'WAREHOUSE' && (
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs font-mono">
            <div className="p-3 bg-slate-950 border border-slate-800 rounded-xl">
              <div className="text-slate-400 text-[10px]">所持アイテム種</div>
              <div className="text-lg font-black text-slate-100 tabular-nums">{summary.kindCount} <span className="text-[11px] font-normal text-slate-400">種</span></div>
            </div>
            <div className="p-3 bg-slate-950 border border-amber-900/40 rounded-xl">
              <div className="text-amber-400 text-[10px]">剥ぎ取り素材種</div>
              <div className="text-lg font-black text-amber-300 tabular-nums">{summary.materialKinds} <span className="text-[11px] font-normal text-slate-400">種</span></div>
            </div>
            <div className="p-3 bg-slate-950 border border-slate-800 rounded-xl">
              <div className="text-slate-400 text-[10px]">総所持個数</div>
              <div className="text-lg font-black text-cyan-300 tabular-nums">{summary.totalCount.toLocaleString()} <span className="text-[11px] font-normal text-slate-400">個</span></div>
            </div>
            <div className="p-3 bg-slate-950 border border-slate-800 rounded-xl">
              <div className="text-slate-400 text-[10px]">倉庫資産価値</div>
              <div className="text-lg font-black text-emerald-300 tabular-nums">{summary.totalValue.toLocaleString()} <span className="text-[11px] font-normal text-slate-400">G</span></div>
            </div>
          </div>
        )}
      </div>

      {toast && (
        <div className="p-3 bg-emerald-950/70 border border-emerald-500/50 text-emerald-200 text-xs font-bold rounded-xl text-center">
          {toast}
        </div>
      )}

      {viewTab === 'WAREHOUSE' ? (
        <>
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 bg-slate-900/80 border border-slate-800 rounded-xl p-3">
            <div className="flex items-center gap-1.5 overflow-x-auto pb-1 md:pb-0 text-xs">
              {[
                { id: 'ALL', label: 'すべて' },
                { id: 'MATERIAL', label: '剥ぎ取り素材' },
                { id: 'UPGRADE_MAT', label: '強化鉱石・鎧玉' },
                { id: 'LIMIT_MAT', label: '限界突破石' },
                { id: 'CONSUMABLE', label: '回復・狩猟具' },
                { id: 'TICKET', label: '召喚札' },
              ].map(tab => (
                <button
                  key={tab.id}
                  onClick={() => { sound.playClick(); setFilter(tab.id as MatFilter); }}
                  className={`px-3 py-1.5 rounded-lg font-bold whitespace-nowrap transition-colors ${
                    filter === tab.id ? 'bg-amber-400 text-slate-950' : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-2">
              <div className="relative flex-1 md:w-52">
                <Search className="w-3.5 h-3.5 text-slate-500 absolute left-2.5 top-2.5 pointer-events-none" />
                <input
                  type="text"
                  value={query}
                  onChange={e => setQuery(e.target.value)}
                  placeholder="素材名で検索…"
                  className="w-full bg-slate-950 border border-slate-700 rounded-lg pl-8 pr-2.5 py-1.5 text-xs text-slate-100 focus:outline-none focus:border-amber-400"
                />
              </div>

              <div className="flex items-center gap-1 bg-slate-950 border border-slate-700 rounded-lg px-2 py-1 text-xs">
                <ArrowUpDown className="w-3.5 h-3.5 text-slate-400" />
                <select
                  value={sortMode}
                  onChange={e => setSortMode(e.target.value as SortMode)}
                  className="bg-transparent text-slate-200 focus:outline-none"
                >
                  <option value="COUNT_DESC">所持数順</option>
                  <option value="PRICE_DESC">単価順</option>
                  <option value="NAME_ASC">名前順</option>
                </select>
              </div>
            </div>
          </div>

          {filtered.length === 0 ? (
            <div className="bg-slate-900 border border-slate-800 rounded-2xl p-12 text-center text-xs text-slate-500">
              条件に一致する素材・アイテムがありません。クエストをクリアして素材を集めましょう！
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {filtered.map(item => {
                const meta = TYPE_META[item.type] || TYPE_META.MATERIAL;
                const dropSources = dropMap.get(item.name) || [];
                return (
                  <div
                    key={item.id}
                    className={`bg-slate-900 border ${meta.borderClass} rounded-2xl p-4 shadow-md transition-all flex flex-col justify-between gap-3`}
                  >
                    <div className="flex items-start gap-3">
                      <div className="w-12 h-12 rounded-xl bg-slate-950 border border-slate-800 flex items-center justify-center shrink-0">
                        {meta.icon}
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between gap-2">
                          <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded border ${meta.badgeClass}`}>
                            {meta.label}
                          </span>
                          <span className="font-mono text-sm font-black text-amber-300 tabular-nums">
                            ×{item.count}
                          </span>
                        </div>
                        <h3 className="text-sm font-bold text-slate-100 mt-1 truncate">{item.name}</h3>
                        <p className="text-[11px] text-slate-400 mt-0.5 line-clamp-2 leading-relaxed">
                          {item.description}
                        </p>
                      </div>
                    </div>

                    {dropSources.length > 0 && (
                      <div className="text-[10px] bg-slate-950/80 border border-slate-800 rounded-lg px-2.5 py-1.5 text-slate-300 space-y-0.5">
                        <div className="text-amber-400 font-bold">主なドロップ元 ({dropSources.length}体)</div>
                        <div className="truncate text-slate-300">
                          {dropSources.slice(0, 2).map(s => `${s.monsterName}(${Math.round(s.chance * 100)}%)`).join(' / ')}
                        </div>
                      </div>
                    )}

                    <div className="flex items-center justify-between pt-2.5 border-t border-slate-800/80 text-xs">
                      <span className="text-[11px] font-mono text-slate-400">
                        売値: <strong className="text-amber-400">{(item.sellPrice || 10).toLocaleString()} G</strong> /個
                      </span>
                      <div className="flex items-center gap-1.5">
                        <button
                          onClick={() => handleSell(item, 1)}
                          className="px-2.5 py-1 bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 rounded-lg font-bold text-[11px] transition-colors"
                        >
                          1個売る
                        </button>
                        {item.count > 1 && (
                          <button
                            onClick={() => handleSell(item, item.count)}
                            className="px-2.5 py-1 bg-amber-500/20 hover:bg-amber-500/30 text-amber-300 border border-amber-500/40 rounded-lg font-bold text-[11px] transition-colors"
                          >
                            全売り
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </>
      ) : (
        /* Drop Table Reverse Lookup Viewer */
        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-slate-900 border border-slate-800 rounded-xl p-3">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-slate-500 absolute left-3 top-2.5 pointer-events-none" />
              <input
                type="text"
                value={dropQuery}
                onChange={e => setDropQuery(e.target.value)}
                placeholder="素材名 または モンスター名・種族で検索…"
                className="w-full bg-slate-950 border border-slate-700 rounded-lg pl-9 pr-3 py-2 text-xs text-slate-100 focus:outline-none focus:border-amber-400"
              />
            </div>

            <label className="flex items-center gap-2 text-xs text-slate-200 cursor-pointer select-none px-2">
              <input
                type="checkbox"
                checked={onlyNew50}
                onChange={e => setOnlyNew50(e.target.checked)}
                className="rounded border-slate-700 bg-slate-950 text-amber-500"
              />
              <span>追加50種のみ表示</span>
            </label>
          </div>

          <div className="text-[11px] text-slate-400 font-mono">
            表示中: <strong className="text-amber-300">{dropCatalog.length}</strong> 素材（最大120件表示）
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 max-h-[640px] overflow-y-auto pr-1">
            {dropCatalog.slice(0, 120).map(entry => {
              const ownedCount = hunter.inventory.find(i => i.name === entry.materialName)?.count || 0;
              return (
                <div
                  key={entry.materialName}
                  className={`rounded-xl border p-3.5 space-y-2.5 ${
                    entry.isNew50
                      ? 'bg-[#12110e] border-amber-500/40'
                      : 'bg-slate-900 border-slate-800'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="text-sm font-bold text-slate-100 truncate">{entry.materialName}</span>
                      {entry.isNew50 && (
                        <span className="text-[9px] font-bold px-1.5 py-0.5 rounded bg-amber-500/20 text-amber-300 border border-amber-500/40 shrink-0">
                          追加素材
                        </span>
                      )}
                    </div>
                    <span className="text-[11px] font-mono text-cyan-300 shrink-0">
                      所持: {ownedCount}
                    </span>
                  </div>

                  <div className="space-y-1 max-h-36 overflow-y-auto pr-1">
                    {entry.sources.slice(0, 8).map((src, i) => (
                      <div
                        key={`${src.monsterId}_${i}`}
                        className="flex items-center justify-between gap-2 text-[11px] bg-slate-950/90 border border-slate-800/80 rounded-lg px-2.5 py-1"
                      >
                        <div className="flex items-center gap-1.5 min-w-0">
                          <span className="text-[9px] font-mono font-bold px-1.5 py-0.5 rounded bg-slate-800 text-amber-300 shrink-0">
                            {src.monsterRarity}
                          </span>
                          <span className="text-slate-200 font-bold truncate">{src.monsterName}</span>
                        </div>
                        <div className="flex items-center gap-2 shrink-0 font-mono text-[10px]">
                          <span className={src.sourceType === 'PART' ? 'text-rose-300' : 'text-emerald-300'}>
                            {src.sourceLabel}
                          </span>
                          <span className="text-amber-300 font-bold">
                            {Math.round(src.chance * 100)}%
                          </span>
                        </div>
                      </div>
                    ))}
                    {entry.sources.length > 8 && (
                      <div className="text-[10px] text-slate-500 text-right font-mono">
                        他 {entry.sources.length - 8} 体のモンスターからドロップ
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {viewTab === 'ALCHEMY' && (
        <div className="space-y-4">
          <div className="rounded-xl p-4 bg-purple-950/25 border border-purple-500/40 flex flex-wrap items-center justify-between gap-2 text-xs">
            <div>
              <div className="font-black text-purple-200 text-sm">素材変換・上位合成所（練成釜）</div>
              <div className="text-slate-300 mt-0.5">
                所持数の多い剥ぎ取り素材から自動で消費し、鎧玉・限界突破の輝石・ゴールド・竜晶石へ変換します。
              </div>
            </div>
            <div className="px-3 py-1.5 rounded-lg bg-black/60 border border-purple-400/50 font-mono text-purple-200 font-bold">
              剥ぎ取り素材合計: {totalMaterialQty} 個
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {ALCHEMY_RECIPES.map(recipe => {
              const canCraft = totalMaterialQty >= recipe.requiredMatCount && hunter.gold >= recipe.requiredGold;
              return (
                <div
                  key={recipe.id}
                  className={`rounded-2xl border p-4 flex flex-col justify-between gap-3 ${recipe.badgeClass}`}
                >
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between gap-2 text-[10px] font-mono">
                      <span className="px-2 py-0.5 rounded bg-black/50 text-slate-200 font-bold">
                        素材 {recipe.requiredMatCount}個
                      </span>
                      {recipe.requiredGold > 0 && (
                        <span className="text-amber-300 font-bold">+{recipe.requiredGold.toLocaleString()} G</span>
                      )}
                    </div>
                    <h3 className="text-sm font-black text-white">{recipe.name}</h3>
                    <p className="text-xs text-slate-300 leading-relaxed">{recipe.description}</p>
                  </div>
                  <button
                    type="button"
                    disabled={!canCraft}
                    onClick={() => handleCraftAlchemy(recipe)}
                    className={`w-full py-2.5 rounded-xl font-black text-xs transition-all ${
                      canCraft
                        ? 'bg-gradient-to-r from-purple-500 to-amber-500 hover:from-purple-400 hover:to-amber-400 text-slate-950 shadow'
                        : 'bg-slate-900 border border-slate-800 text-slate-500 cursor-not-allowed'
                    }`}
                  >
                    {canCraft ? '変換・練成する' : '素材またはGが不足'}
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
