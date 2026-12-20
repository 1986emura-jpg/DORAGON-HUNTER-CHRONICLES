import React, { useState, useMemo } from 'react';
import { Package, Search, Gem, Hammer, HeartPulse, Sparkles, Ticket, Coins, ArrowUpDown } from 'lucide-react';
import { HunterState, InventoryItem } from '../types/game';
import { GoldCoinIcon } from './CurrencyHud';
import { sound } from '../utils/audio';

interface MaterialsViewProps {
  hunter: HunterState;
  onUpdateHunter: (updated: Partial<HunterState>) => void;
}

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
  const [filter, setFilter] = useState<MatFilter>('ALL');
  const [sortMode, setSortMode] = useState<SortMode>('COUNT_DESC');
  const [query, setQuery] = useState('');
  const [toast, setToast] = useState<string | null>(null);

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

  return (
    <div className="w-full max-w-6xl mx-auto px-4 py-6 space-y-6">
      {/* Header & Summary */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow-xl space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h1 className="text-xl font-bold text-slate-100 flex items-center gap-2 font-serif">
              <Package className="w-5 h-5 text-amber-400" />
              <span>素材・アイテム倉庫</span>
            </h1>
            <p className="text-xs text-slate-400 mt-0.5">
              自動剥ぎ取りで集めたモンスター素材や強化鉱石・限界突破石を一覧管理できます。
            </p>
          </div>
          <div className="flex items-center gap-2 text-xs font-mono">
            <div className="px-3 py-1.5 bg-slate-950 border border-amber-500/40 rounded-lg text-amber-300 font-bold flex items-center gap-1.5">
              <GoldCoinIcon className="w-4 h-4" />
              <span>{hunter.gold.toLocaleString()} G</span>
            </div>
          </div>
        </div>

        {/* Summary KPI row */}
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
      </div>

      {toast && (
        <div className="p-3 bg-emerald-950/70 border border-emerald-500/50 text-emerald-200 text-xs font-bold rounded-xl text-center">
          {toast}
        </div>
      )}

      {/* Filter & Search Toolbar */}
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

      {/* Materials Grid */}
      {filtered.length === 0 ? (
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-12 text-center text-xs text-slate-500">
          条件に一致する素材・アイテムがありません。クエストをクリアして素材を集めましょう！
        </div>
      ) : (
        <div className="grid grid-rows-2 grid-flow-col gap-4 overflow-x-auto pb-3 auto-cols-[290px]">
          {filtered.map(item => {
            const meta = TYPE_META[item.type] || TYPE_META.MATERIAL;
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
    </div>
  );
};
