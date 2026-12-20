import React, { useState } from 'react';
import { Store, Lock, Tag, ShoppingCart, Trash2, Coins, Gem, AlertCircle, CheckCircle2, Sparkles, Package } from 'lucide-react';
import {
  AccountInfo,
  Armor,
  HunterState,
  InventoryItem,
  MarketItemType,
  MarketListing,
  Monster,
  Skill,
  UniqueSkill,
  Weapon,
} from '../types/game';
import { VisualBadge } from './VisualBadge';
import { GoldCoinIcon, DragonGemIcon } from './CurrencyHud';
import { sound } from '../utils/audio';

interface MarketViewProps {
  hunter: HunterState;
  account: AccountInfo | null;
  sessionToken: string | null;
  listings: MarketListing[];
  onOpenAccount: () => void;
  onSyncServerState: (nextState: HunterState) => void;
  onRefreshListings: (nextListings: MarketListing[]) => void;
}

const ITEM_TYPE_LABEL: Record<MarketItemType, string> = {
  WEAPON: '武器',
  ARMOR: '防具',
  SKILL: '技',
  MONSTER: '魔物',
  UNIQUE_SKILL: '固有スキル',
  MATERIAL: '素材',
};

export const MarketView: React.FC<MarketViewProps> = ({
  hunter,
  account,
  sessionToken,
  listings,
  onOpenAccount,
  onSyncServerState,
  onRefreshListings,
}) => {
  const [tab, setTab] = useState<'BROWSE' | 'SELL'>('BROWSE');
  const [typeFilter, setTypeFilter] = useState<'ALL' | MarketItemType>('ALL');
  const [sellType, setSellType] = useState<MarketItemType>('WEAPON');
  const [selectedItemId, setSelectedItemId] = useState<string>('');
  const [qtyInput, setQtyInput] = useState<string>('1');
  const [currency, setCurrency] = useState<'GOLD' | 'GEMS'>('GOLD');
  const [priceInput, setPriceInput] = useState<string>('500');
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<{ kind: 'ok' | 'err'; text: string } | null>(null);

  const showNotice = (kind: 'ok' | 'err', text: string) => {
    setNotice({ kind, text });
    setTimeout(() => setNotice(null), 4000);
  };

  const sellableWeapons = hunter.ownedWeapons.filter(
    w =>
      w.id !== hunter.equippedWeapon.id &&
      w.id !== hunter.subWeapon?.id &&
      !hunter.recruitedMonsters.some(m => m.equippedWeapon?.id === w.id)
  );
  const sellableArmors = hunter.ownedArmors.filter(
    a =>
      a.id !== hunter.equippedArmor.id &&
      !hunter.recruitedMonsters.some(m => m.equippedArmor?.id === a.id)
  );
  const sellableSkills = hunter.ownedSkills;
  const sellableUniqueSkills = hunter.ownedUniqueSkills || [];
  const sellableMaterials = hunter.inventory.filter(i => i.count > 0);
  const sellableMonsters = hunter.recruitedMonsters.filter(
    m => !m.equippedWeapon && !m.equippedArmor
  );

  const selectedMaterial =
    sellType === 'MATERIAL'
      ? sellableMaterials.find(m => m.id === selectedItemId) || null
      : null;

  const filteredListings = listings.filter(l => typeFilter === 'ALL' || l.itemType === typeFilter);

  const saveStateFirst = async (): Promise<boolean> => {
    if (!sessionToken) return false;
    const res = await fetch('/api/save', {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${sessionToken}`,
      },
      body: JSON.stringify({ hunterState: hunter }),
    });
    return res.ok;
  };

  const handleCreateListing = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!sessionToken || !account) {
      onOpenAccount();
      return;
    }
    const price = Math.floor(Number(priceInput));
    if (!selectedItemId) {
      showNotice('err', '出品するアイテムを選択してください。');
      return;
    }
    if (!Number.isFinite(price) || price < 1) {
      showNotice('err', '価格は1以上の整数で指定してください。');
      return;
    }
    let quantity = 1;
    if (sellType === 'MATERIAL') {
      quantity = Math.floor(Number(qtyInput));
      if (!selectedMaterial || !Number.isFinite(quantity) || quantity < 1 || quantity > selectedMaterial.count) {
        showNotice('err', '出品個数は所持数以内の1以上で指定してください。');
        return;
      }
    }

    setBusy(true);
    try {
      await saveStateFirst();
      const res = await fetch('/api/market/list', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${sessionToken}`,
        },
        body: JSON.stringify({
          itemType: sellType,
          itemId: selectedItemId,
          quantity: sellType === 'MATERIAL' ? quantity : undefined,
          currency,
          price,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        showNotice('err', data.error || '出品に失敗しました。');
        return;
      }
      sound.playFanfare();
      if (data.hunterState) onSyncServerState(data.hunterState);
      setSelectedItemId('');
      setQtyInput('1');
      showNotice(
        'ok',
        `「${data.listing.itemData.name}${sellType === 'MATERIAL' && quantity > 1 ? `×${quantity}` : ''}」を ${price.toLocaleString()} ${currency === 'GOLD' ? 'G' : '竜晶石'} で出品しました！`
      );
      setTab('BROWSE');
    } catch {
      showNotice('err', 'サーバー通信に失敗しました。');
    } finally {
      setBusy(false);
    }
  };

  const handleBuy = async (listing: MarketListing) => {
    if (!sessionToken || !account) {
      onOpenAccount();
      return;
    }
    setBusy(true);
    try {
      await saveStateFirst();
      const res = await fetch(`/api/market/buy/${encodeURIComponent(listing.id)}`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${sessionToken}` },
      });
      const data = await res.json();
      if (!res.ok) {
        showNotice('err', data.error || '購入に失敗しました。');
        return;
      }
      sound.playFanfare();
      if (data.hunterState) onSyncServerState(data.hunterState);
      const qtyTxt = listing.itemType === 'MATERIAL' && (listing.quantity || 1) > 1 ? `×${listing.quantity}` : '';
      showNotice('ok', `「${listing.itemData.name}${qtyTxt}」を購入しました！`);
    } catch {
      showNotice('err', '購入処理に失敗しました。');
    } finally {
      setBusy(false);
    }
  };

  const handleCancel = async (listing: MarketListing) => {
    if (!sessionToken) return;
    setBusy(true);
    try {
      const res = await fetch(`/api/market/${encodeURIComponent(listing.id)}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${sessionToken}` },
      });
      const data = await res.json();
      if (!res.ok) {
        showNotice('err', data.error || '取り下げに失敗しました。');
        return;
      }
      sound.playClick();
      if (data.hunterState) onSyncServerState(data.hunterState);
      showNotice('ok', `「${listing.itemData.name}」の出品を取り下げました。`);
    } catch {
      showNotice('err', '取り下げに失敗しました。');
    } finally {
      setBusy(false);
    }
  };

  const handleManualRefresh = async () => {
    try {
      const res = await fetch('/api/market');
      const data = await res.json();
      if (Array.isArray(data.listings)) {
        onRefreshListings(data.listings);
      }
    } catch {
      // ignore
    }
  };

  const renderItemStats = (l: MarketListing) => {
    if (l.itemType === 'WEAPON') {
      const w = l.itemData as Weapon;
      return `ATK +${w.atk} · SPD ${w.spd >= 0 ? `+${w.spd}` : w.spd}${w.limitBreak > 0 ? ` · ${w.limitBreak}凸` : ''}`;
    }
    if (l.itemType === 'ARMOR') {
      const a = l.itemData as Armor;
      return `DEF +${a.def} · SPD ${a.spd >= 0 ? `+${a.spd}` : a.spd}${a.limitBreak > 0 ? ` · ${a.limitBreak}凸` : ''}`;
    }
    if (l.itemType === 'MONSTER') {
      const m = l.itemData as Monster;
      return `Lv.${m.level} · ATK ${m.atk} · DEF ${m.def} · SPD ${m.spd}`;
    }
    if (l.itemType === 'UNIQUE_SKILL') {
      const u = l.itemData as UniqueSkill;
      return `ATK+${u.atkBonus} DEF+${u.defBonus} 会心+${u.critBonus}% ×${u.damageMult}`;
    }
    if (l.itemType === 'MATERIAL') {
      const it = l.itemData as InventoryItem;
      return `個数 ×${l.quantity || it.count || 1} · 売値 ${(it.sellPrice || 10).toLocaleString()}G/個`;
    }
    const s = l.itemData as Skill;
    return `威力 ${s.power} · MP ${s.mpCost}${s.limitBreak > 0 ? ` · ${s.limitBreak}凸` : ''}`;
  };

  return (
    <div className="w-full max-w-6xl mx-auto px-4 py-6 space-y-6">
      {/* Header */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow-xl flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-slate-100 flex items-center gap-2 font-serif">
            <Store className="w-5 h-5 text-amber-400" />
            <span>ハンター売買マーケット</span>
          </h1>
          <p className="text-xs text-slate-400 mt-0.5">
            武器・防具・技・魔物・固有スキル・素材をゴールドまたは竜晶石の自由な価格で売買できます。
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

      {!account && (
        <div className="p-4 rounded-2xl bg-amber-500/10 border border-amber-500/40 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 text-xs text-amber-200">
            <Lock className="w-4 h-4 text-amber-400 shrink-0" />
            <span>売買・出品を行うにはアカウントログイン（名前とパスワードのみ）が必要です。</span>
          </div>
          <button
            onClick={onOpenAccount}
            className="px-4 py-2 bg-amber-400 hover:bg-amber-300 text-slate-950 font-bold text-xs rounded-lg whitespace-nowrap shrink-0"
          >
            アカウントを開く
          </button>
        </div>
      )}

      {notice && (
        <div
          className={`p-3 rounded-xl border text-xs font-bold flex items-center gap-2 ${
            notice.kind === 'ok'
              ? 'bg-emerald-950/70 border-emerald-500/60 text-emerald-200'
              : 'bg-rose-950/70 border-rose-500/60 text-rose-200'
          }`}
        >
          {notice.kind === 'ok' ? <CheckCircle2 className="w-4 h-4 shrink-0" /> : <AlertCircle className="w-4 h-4 shrink-0" />}
          <span>{notice.text}</span>
        </div>
      )}

      <div className="flex items-center justify-between gap-3 border-b border-slate-800 pb-3">
        <div className="flex items-center gap-2 text-xs font-bold">
          <button
            onClick={() => { sound.playClick(); setTab('BROWSE'); }}
            className={`px-4 py-2 rounded-lg flex items-center gap-1.5 transition-colors ${
              tab === 'BROWSE' ? 'bg-amber-400 text-slate-950' : 'bg-slate-900 text-slate-400 hover:text-slate-200'
            }`}
          >
            <ShoppingCart className="w-3.5 h-3.5" />
            <span>出品一覧 ({listings.length})</span>
          </button>
          <button
            onClick={() => { sound.playClick(); setTab('SELL'); }}
            className={`px-4 py-2 rounded-lg flex items-center gap-1.5 transition-colors ${
              tab === 'SELL' ? 'bg-amber-400 text-slate-950' : 'bg-slate-900 text-slate-400 hover:text-slate-200'
            }`}
          >
            <Tag className="w-3.5 h-3.5" />
            <span>出品する</span>
          </button>
        </div>

        <button
          onClick={handleManualRefresh}
          className="px-3 py-1.5 bg-slate-900 hover:bg-slate-800 text-slate-300 border border-slate-700 rounded-lg text-xs"
        >
          最新に更新
        </button>
      </div>

      {/* BROWSE */}
      {tab === 'BROWSE' && (
        <div className="space-y-4">
          <div className="flex items-center gap-1.5 text-xs overflow-x-auto pb-1">
            {[
              { id: 'ALL', label: 'すべて' },
              { id: 'WEAPON', label: '武器' },
              { id: 'ARMOR', label: '防具' },
              { id: 'SKILL', label: '技・呪文' },
              { id: 'UNIQUE_SKILL', label: '固有スキル' },
              { id: 'MATERIAL', label: '素材' },
              { id: 'MONSTER', label: '魔物' },
            ].map(f => (
              <button
                key={f.id}
                onClick={() => setTypeFilter(f.id as 'ALL' | MarketItemType)}
                className={`px-3 py-1 rounded-lg border font-bold whitespace-nowrap ${
                  typeFilter === f.id
                    ? 'bg-slate-800 border-amber-400 text-amber-300'
                    : 'bg-slate-950 border-slate-800 text-slate-400'
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>

          {filteredListings.length === 0 ? (
            <div className="bg-slate-900 border border-slate-800 rounded-2xl p-12 text-center text-xs text-slate-500">
              現在出品されているアイテムはありません。「出品する」タブから最初の出品をしてみましょう！
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {filteredListings.map(l => {
                const isMine = account && l.sellerName === account.name;
                const rarityLabel =
                  l.itemType === 'MATERIAL'
                    ? '素材'
                    : (l.itemData as Weapon | Armor | Skill | Monster | UniqueSkill).rarity === 'INFINITY'
                    ? 'INF'
                    : (l.itemData as Weapon | Armor | Skill | Monster | UniqueSkill).rarity;
                const isInfListing =
                  l.itemType !== 'MATERIAL' &&
                  (l.itemData as Weapon | Armor | Skill | Monster | UniqueSkill).rarity === 'INFINITY';
                return (
                  <div
                    key={l.id}
                    className={`rounded-2xl p-4 shadow-md flex flex-col justify-between gap-3 ${
                      isInfListing
                        ? 'rarity-inf-card'
                        : 'bg-slate-900 border border-slate-800'
                    }`}
                  >
                    <div className="flex items-start gap-3">
                      {l.itemType === 'UNIQUE_SKILL' ? (
                        <div className={`w-12 h-12 rounded-xl border flex items-center justify-center shrink-0 ${
                          isInfListing
                            ? 'rarity-inf-badge'
                            : 'bg-gradient-to-br from-amber-500/25 to-purple-900/40 border-amber-400/50'
                        }`}>
                          <Sparkles className={`w-6 h-6 ${isInfListing ? 'text-cyan-100' : 'text-amber-300'}`} />
                        </div>
                      ) : l.itemType === 'MATERIAL' ? (
                        <div className="w-12 h-12 rounded-xl bg-slate-950 border border-amber-700/50 flex items-center justify-center shrink-0">
                          <Package className="w-6 h-6 text-amber-400" />
                        </div>
                      ) : (
                        <VisualBadge
                          type={
                            l.itemType === 'WEAPON'
                              ? 'weapon'
                              : l.itemType === 'ARMOR'
                              ? 'armor'
                              : l.itemType === 'MONSTER'
                              ? 'monster'
                              : 'skill'
                          }
                          name={l.itemData.name}
                          rarity={(l.itemData as Weapon | Armor | Skill | Monster).rarity}
                          element={l.itemType === 'ARMOR' ? 'NONE' : (l.itemData as Weapon | Skill | Monster).element}
                          weaponType={l.itemType === 'WEAPON' ? (l.itemData as Weapon).type : undefined}
                          iconSymbol={l.itemType === 'MONSTER' ? (l.itemData as Monster).iconSymbol : undefined}
                          size="md"
                        />
                      )}

                      <div className="min-w-0 flex-1 space-y-1">
                        <div className="flex items-center gap-1.5 text-[10px]">
                          <span className="px-1.5 py-0.5 rounded bg-slate-800 text-slate-300 font-bold">
                            {ITEM_TYPE_LABEL[l.itemType]}
                          </span>
                          <span className="font-mono text-amber-300">{rarityLabel}</span>
                        </div>
                        <h3 className="text-sm font-bold text-slate-100 truncate">
                          {l.itemData.name}
                          {l.itemType === 'MATERIAL' && (l.quantity || 1) > 1 ? ` ×${l.quantity}` : ''}
                        </h3>
                        <div className="text-[11px] font-mono text-cyan-300">{renderItemStats(l)}</div>
                        <div className="text-[10px] text-slate-400">出品者: {l.sellerName}</div>
                      </div>
                    </div>

                    <div className="pt-2.5 border-t border-slate-800 flex items-center justify-between gap-2">
                      <div className={`font-mono font-black text-sm flex items-center gap-1 ${l.currency === 'GOLD' ? 'text-amber-300' : 'text-cyan-300'}`}>
                        {l.currency === 'GOLD' ? <GoldCoinIcon className="w-4 h-4" /> : <DragonGemIcon className="w-4 h-4" />}
                        <span>{l.price.toLocaleString()} {l.currency === 'GOLD' ? 'G' : '竜晶石'}</span>
                      </div>

                      {isMine ? (
                        <button
                          disabled={busy}
                          onClick={() => handleCancel(l)}
                          className="px-3 py-1.5 bg-slate-800 hover:bg-rose-950/60 text-rose-300 border border-rose-700/50 rounded-lg text-xs font-bold flex items-center gap-1"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          <span>取り下げ</span>
                        </button>
                      ) : (
                        <button
                          disabled={busy}
                          onClick={() => handleBuy(l)}
                          className="px-4 py-1.5 bg-amber-400 hover:bg-amber-300 disabled:opacity-40 text-slate-950 rounded-lg text-xs font-black"
                        >
                          購入する
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* SELL */}
      {tab === 'SELL' && (
        <form onSubmit={handleCreateListing} className="bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow-xl space-y-5">
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2 text-xs font-bold">
            {(['WEAPON', 'ARMOR', 'SKILL', 'UNIQUE_SKILL', 'MATERIAL', 'MONSTER'] as MarketItemType[]).map(t => {
              const count =
                t === 'WEAPON' ? sellableWeapons.length :
                t === 'ARMOR' ? sellableArmors.length :
                t === 'SKILL' ? sellableSkills.length :
                t === 'UNIQUE_SKILL' ? sellableUniqueSkills.length :
                t === 'MATERIAL' ? sellableMaterials.length :
                sellableMonsters.length;
              return (
                <button
                  type="button"
                  key={t}
                  onClick={() => { setSellType(t); setSelectedItemId(''); setQtyInput('1'); }}
                  className={`py-2.5 px-2 rounded-xl border transition-colors ${
                    sellType === t
                      ? 'bg-amber-400 text-slate-950 border-amber-300'
                      : 'bg-slate-950 text-slate-300 border-slate-800 hover:border-slate-700'
                  }`}
                >
                  {ITEM_TYPE_LABEL[t]} ({count})
                </button>
              );
            })}
          </div>

          <div className="space-y-2">
            <div className="text-xs font-bold text-slate-300">
              出品する{ITEM_TYPE_LABEL[sellType]}を選択
            </div>
            <div className="flex flex-row gap-2.5 overflow-x-auto pb-2">
              {sellType === 'WEAPON' &&
                sellableWeapons.map(w => (
                  <button
                    type="button"
                    key={w.id}
                    onClick={() => setSelectedItemId(w.id)}
                    className={`min-w-[225px] shrink-0 p-2.5 rounded-xl border flex items-center gap-2.5 text-left ${
                      selectedItemId === w.id ? 'bg-amber-950/40 border-amber-400 ring-1 ring-amber-400' : 'bg-slate-950 border-slate-800 hover:border-slate-700'
                    }`}
                  >
                    <VisualBadge type="weapon" name={w.name} rarity={w.rarity} element={w.element} weaponType={w.type} size="sm" />
                    <div className="min-w-0 flex-1">
                      <div className="text-xs font-bold text-slate-100 truncate">{w.name}</div>
                      <div className="text-[10px] font-mono text-amber-300">{w.rarity === 'INFINITY' ? 'INF' : w.rarity} · ATK +{w.atk}</div>
                    </div>
                  </button>
                ))}

              {sellType === 'ARMOR' &&
                sellableArmors.map(a => (
                  <button
                    type="button"
                    key={a.id}
                    onClick={() => setSelectedItemId(a.id)}
                    className={`min-w-[225px] shrink-0 p-2.5 rounded-xl border flex items-center gap-2.5 text-left ${
                      selectedItemId === a.id ? 'bg-cyan-950/40 border-cyan-400 ring-1 ring-cyan-400' : 'bg-slate-950 border-slate-800 hover:border-slate-700'
                    }`}
                  >
                    <VisualBadge type="armor" name={a.name} rarity={a.rarity} size="sm" />
                    <div className="min-w-0 flex-1">
                      <div className="text-xs font-bold text-slate-100 truncate">{a.name}</div>
                      <div className="text-[10px] font-mono text-cyan-300">{a.rarity === 'INFINITY' ? 'INF' : a.rarity} · DEF +{a.def}</div>
                    </div>
                  </button>
                ))}

              {sellType === 'SKILL' &&
                sellableSkills.map(s => (
                  <button
                    type="button"
                    key={s.id}
                    onClick={() => setSelectedItemId(s.id)}
                    className={`min-w-[225px] shrink-0 p-2.5 rounded-xl border flex items-center gap-2.5 text-left ${
                      selectedItemId === s.id ? 'bg-purple-950/40 border-purple-400 ring-1 ring-purple-400' : 'bg-slate-950 border-slate-800 hover:border-slate-700'
                    }`}
                  >
                    <VisualBadge type="skill" name={s.name} rarity={s.rarity} element={s.element} size="sm" />
                    <div className="min-w-0 flex-1">
                      <div className="text-xs font-bold text-slate-100 truncate">{s.name}</div>
                      <div className="text-[10px] font-mono text-purple-300">{s.rarity === 'INFINITY' ? 'INF' : s.rarity} · 威力 {s.power}</div>
                    </div>
                  </button>
                ))}

              {sellType === 'UNIQUE_SKILL' &&
                (sellableUniqueSkills.length === 0 ? (
                  <div className="w-full py-6 text-center text-xs text-slate-500">
                    出品可能な固有スキルがありません（アカウント登録するとランダムで1つ獲得できます）。
                  </div>
                ) : (
                  sellableUniqueSkills.map(u => (
                    <button
                      type="button"
                      key={u.id}
                      onClick={() => setSelectedItemId(u.id)}
                      className={`min-w-[245px] shrink-0 p-2.5 rounded-xl border flex items-center gap-2.5 text-left ${
                        selectedItemId === u.id ? 'bg-amber-950/50 border-amber-400 ring-1 ring-amber-400' : 'bg-slate-950 border-slate-800 hover:border-slate-700'
                      }`}
                    >
                      <div className="w-9 h-9 rounded-lg bg-amber-500/20 border border-amber-400/50 flex items-center justify-center shrink-0">
                        <Sparkles className="w-4 h-4 text-amber-300" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="text-xs font-bold text-slate-100 truncate">{u.name}</div>
                        <div className="text-[10px] font-mono text-amber-300">
                          {u.rarity === 'INFINITY' ? 'INF' : u.rarity} · ATK+{u.atkBonus} · ×{u.damageMult}
                        </div>
                      </div>
                    </button>
                  ))
                ))}

              {sellType === 'MATERIAL' &&
                (sellableMaterials.length === 0 ? (
                  <div className="w-full py-6 text-center text-xs text-slate-500">
                    出品可能な素材・アイテムがありません。
                  </div>
                ) : (
                  sellableMaterials.map(it => (
                    <button
                      type="button"
                      key={it.id}
                      onClick={() => { setSelectedItemId(it.id); setQtyInput('1'); }}
                      className={`min-w-[230px] shrink-0 p-2.5 rounded-xl border flex items-center gap-2.5 text-left ${
                        selectedItemId === it.id ? 'bg-amber-950/40 border-amber-400 ring-1 ring-amber-400' : 'bg-slate-950 border-slate-800 hover:border-slate-700'
                      }`}
                    >
                      <div className="w-9 h-9 rounded-lg bg-slate-900 border border-slate-700 flex items-center justify-center shrink-0">
                        <Package className="w-4 h-4 text-amber-400" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="text-xs font-bold text-slate-100 truncate">{it.name}</div>
                        <div className="text-[10px] font-mono text-cyan-300">所持 ×{it.count}</div>
                      </div>
                    </button>
                  ))
                ))}

              {sellType === 'MONSTER' &&
                (sellableMonsters.length === 0 ? (
                  <div className="w-full py-6 text-center text-xs text-slate-500">
                    出品可能な仲間魔物がいません。
                  </div>
                ) : (
                  sellableMonsters.map(m => (
                    <button
                      type="button"
                      key={m.id}
                      onClick={() => setSelectedItemId(m.id)}
                      className={`min-w-[235px] shrink-0 p-2.5 rounded-xl border flex items-center gap-2.5 text-left ${
                        selectedItemId === m.id ? 'bg-emerald-950/40 border-emerald-400 ring-1 ring-emerald-400' : 'bg-slate-950 border-slate-800 hover:border-slate-700'
                      }`}
                    >
                      <VisualBadge type="monster" name={m.name} rarity={m.rarity} element={m.element} iconSymbol={m.iconSymbol} size="sm" />
                      <div className="min-w-0 flex-1">
                        <div className="text-xs font-bold text-slate-100 truncate">{m.name}</div>
                        <div className="text-[10px] font-mono text-emerald-300">Lv.{m.level} · ATK {m.atk}</div>
                      </div>
                    </button>
                  ))
                ))}
            </div>
          </div>

          {sellType === 'MATERIAL' && selectedMaterial && (
            <div className="flex items-center gap-3 bg-slate-950 border border-slate-800 rounded-xl p-3 text-xs">
              <label className="font-bold text-slate-300 shrink-0">出品個数 (最大 {selectedMaterial.count})</label>
              <input
                type="number"
                min={1}
                max={selectedMaterial.count}
                value={qtyInput}
                onChange={e => setQtyInput(e.target.value)}
                className="w-28 bg-slate-900 border border-slate-700 rounded-lg px-3 py-1.5 font-mono text-slate-100 focus:outline-none focus:border-amber-400"
              />
              <button
                type="button"
                onClick={() => setQtyInput(String(selectedMaterial.count))}
                className="px-2.5 py-1 bg-slate-800 hover:bg-slate-700 text-amber-300 rounded font-bold"
              >
                全数
              </button>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-3 border-t border-slate-800">
            <div>
              <label className="block text-xs font-bold text-slate-300 mb-1.5">取引通貨</label>
              <div className="grid grid-cols-2 gap-2 text-xs font-bold">
                <button
                  type="button"
                  onClick={() => setCurrency('GOLD')}
                  className={`py-2.5 rounded-lg border flex items-center justify-center gap-1.5 ${
                    currency === 'GOLD' ? 'bg-amber-500/20 border-amber-400 text-amber-300' : 'bg-slate-950 border-slate-800 text-slate-400'
                  }`}
                >
                  <Coins className="w-4 h-4" />
                  <span>ゴールド</span>
                </button>
                <button
                  type="button"
                  onClick={() => setCurrency('GEMS')}
                  className={`py-2.5 rounded-lg border flex items-center justify-center gap-1.5 ${
                    currency === 'GEMS' ? 'bg-cyan-500/20 border-cyan-400 text-cyan-300' : 'bg-slate-950 border-slate-800 text-slate-400'
                  }`}
                >
                  <Gem className="w-4 h-4" />
                  <span>竜晶石</span>
                </button>
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-300 mb-1.5">
                価格 ({currency === 'GOLD' ? 'G' : '竜晶石'})
              </label>
              <input
                type="number"
                min={1}
                max={9999999}
                value={priceInput}
                onChange={e => setPriceInput(e.target.value)}
                className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2.5 text-sm font-mono text-slate-100 focus:outline-none focus:border-amber-400"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={busy || !selectedItemId}
            className="w-full py-3 bg-amber-400 hover:bg-amber-300 disabled:opacity-40 text-slate-950 font-black text-xs rounded-xl shadow transition-colors"
          >
            {!account ? 'ログインして出品する' : 'マーケットに出品する'}
          </button>
        </form>
      )}
    </div>
  );
};
