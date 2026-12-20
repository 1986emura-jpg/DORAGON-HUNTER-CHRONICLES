import React, { useState } from 'react';
import { X, GripVertical, Sword, Shield, Unplug } from 'lucide-react';
import { Armor, HunterState, Monster, Weapon } from '../types/game';
import { VisualBadge } from './VisualBadge';
import { sound } from '../utils/audio';

interface MonsterEquipModalProps {
  monster: Monster;
  hunter: HunterState;
  onClose: () => void;
  onUpdateHunter: (updated: Partial<HunterState>) => void;
}

type DragPayload = { kind: 'WEAPON'; id: string } | { kind: 'ARMOR'; id: string };

export const MonsterEquipModal: React.FC<MonsterEquipModalProps> = ({
  monster,
  hunter,
  onClose,
  onUpdateHunter,
}) => {
  const [dragging, setDragging] = useState<DragPayload | null>(null);
  const [overSlot, setOverSlot] = useState<'WEAPON' | 'ARMOR' | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  // Always read latest monster snapshot from hunter.recruitedMonsters
  const liveMonster = hunter.recruitedMonsters.find(m => m.id === monster.id) || monster;

  const wAtk = liveMonster.equippedWeapon?.atk || 0;
  const wSpd = liveMonster.equippedWeapon?.spd || 0;
  const aDef = liveMonster.equippedArmor?.def || 0;
  const aSpd = liveMonster.equippedArmor?.spd || 0;

  const showNotice = (msg: string) => {
    setNotice(msg);
    setTimeout(() => setNotice(prev => (prev === msg ? null : prev)), 3000);
  };

  const equipWeaponToMonster = (weapon: Weapon) => {
    if (hunter.equippedWeapon.id === weapon.id) {
      showNotice('この武器はハンターが装備中です。先にハンターの装備を変更してください。');
      return;
    }
    sound.playSlash(false);
    // Remove from any other monster that holds the same weapon ID to prevent duplication
    const nextMonsters = hunter.recruitedMonsters.map(m => {
      if (m.id === liveMonster.id) {
        return { ...m, equippedWeapon: weapon };
      }
      if (m.equippedWeapon?.id === weapon.id) {
        return { ...m, equippedWeapon: null };
      }
      return m;
    });
    onUpdateHunter({ recruitedMonsters: nextMonsters });
    showNotice(`${liveMonster.name} に「${weapon.name}」を装備しました！`);
  };

  const equipArmorToMonster = (armor: Armor) => {
    if (hunter.equippedArmor.id === armor.id) {
      showNotice('この防具はハンターが装備中です。先にハンターの装備を変更してください。');
      return;
    }
    sound.playMagic('heal');
    const nextMonsters = hunter.recruitedMonsters.map(m => {
      if (m.id === liveMonster.id) {
        return { ...m, equippedArmor: armor };
      }
      if (m.equippedArmor?.id === armor.id) {
        return { ...m, equippedArmor: null };
      }
      return m;
    });
    onUpdateHunter({ recruitedMonsters: nextMonsters });
    showNotice(`${liveMonster.name} に「${armor.name}」を装備しました！`);
  };

  const unequip = (slot: 'WEAPON' | 'ARMOR') => {
    sound.playClick();
    const nextMonsters = hunter.recruitedMonsters.map(m => {
      if (m.id !== liveMonster.id) return m;
      return slot === 'WEAPON' ? { ...m, equippedWeapon: null } : { ...m, equippedArmor: null };
    });
    onUpdateHunter({ recruitedMonsters: nextMonsters });
    showNotice(`${slot === 'WEAPON' ? '武器' : '防具'}を外しました。`);
  };

  const handleDropOnSlot = (slot: 'WEAPON' | 'ARMOR', e: React.DragEvent) => {
    e.preventDefault();
    setOverSlot(null);
    let payload: DragPayload | null = dragging;
    if (!payload) {
      try {
        payload = JSON.parse(e.dataTransfer.getData('application/json'));
      } catch {
        payload = null;
      }
    }
    setDragging(null);
    if (!payload) return;

    if (slot === 'WEAPON') {
      if (payload.kind !== 'WEAPON') {
        showNotice('武器スロットには武器のみドロップできます！');
        return;
      }
      const w = hunter.ownedWeapons.find(x => x.id === payload!.id);
      if (w) equipWeaponToMonster(w);
    } else {
      if (payload.kind !== 'ARMOR') {
        showNotice('防具スロットには防具のみドロップできます！');
        return;
      }
      const a = hunter.ownedArmors.find(x => x.id === payload!.id);
      if (a) equipArmorToMonster(a);
    }
  };

  return (
    <div className="fixed inset-0 z-[100] bg-slate-950/85 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="w-full max-w-4xl max-h-[92vh] bg-slate-900 border border-slate-700 rounded-2xl shadow-2xl flex flex-col overflow-hidden animate-fadeIn">
        {/* Header */}
        <div className="px-5 py-4 bg-slate-950/80 border-b border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-3 min-w-0">
            <VisualBadge
              type="monster"
              name={liveMonster.name}
              element={liveMonster.element}
              rarity={liveMonster.rarity}
              iconSymbol={liveMonster.iconSymbol}
              size="sm"
            />
            <div className="min-w-0">
              <h2 className="text-base font-black text-slate-100 truncate">
                {liveMonster.name} の装備詳細
              </h2>
              <p className="text-[11px] text-amber-300">
                下の武器・防具をスロットへドラッグ＆ドロップして装備させましょう
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-slate-100 rounded-lg hover:bg-slate-800"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-5 space-y-5">
          {notice && (
            <div className="p-2.5 rounded-xl bg-amber-500/20 border border-amber-400/60 text-amber-200 text-xs font-bold text-center">
              {notice}
            </div>
          )}

          {/* Stats breakdown */}
          <div className="grid grid-cols-3 gap-3 text-xs font-mono">
            <div className="p-3 bg-slate-950 border border-amber-900/40 rounded-xl">
              <div className="text-[10px] text-amber-400 font-bold">こうげき力 (ATK)</div>
              <div className="text-lg font-black text-slate-100">{liveMonster.atk + wAtk}</div>
              <div className="text-[10px] text-slate-400">基礎 {liveMonster.atk} + 武器 {wAtk}</div>
            </div>
            <div className="p-3 bg-slate-950 border border-cyan-900/40 rounded-xl">
              <div className="text-[10px] text-cyan-400 font-bold">しゅび力 (DEF)</div>
              <div className="text-lg font-black text-slate-100">{liveMonster.def + aDef}</div>
              <div className="text-[10px] text-slate-400">基礎 {liveMonster.def} + 防具 {aDef}</div>
            </div>
            <div className="p-3 bg-slate-950 border border-purple-900/40 rounded-xl">
              <div className="text-[10px] text-purple-400 font-bold">すばやさ (SPD)</div>
              <div className="text-lg font-black text-slate-100">{liveMonster.spd + wSpd + aSpd}</div>
              <div className="text-[10px] text-slate-400">基礎 {liveMonster.spd} + 補正 {wSpd + aSpd}</div>
            </div>
          </div>

          {/* Drop Zones */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {/* Weapon Slot */}
            <div
              onDragOver={e => { e.preventDefault(); setOverSlot('WEAPON'); }}
              onDragLeave={() => setOverSlot(null)}
              onDrop={e => handleDropOnSlot('WEAPON', e)}
              className={`p-4 rounded-2xl border-2 border-dashed transition-all min-h-[120px] flex flex-col justify-between ${
                overSlot === 'WEAPON'
                  ? 'border-amber-400 bg-amber-500/15 scale-[1.01]'
                  : dragging?.kind === 'WEAPON'
                  ? 'border-amber-400/70 bg-amber-950/20'
                  : 'border-amber-900/60 bg-slate-950'
              }`}
            >
              <div className="flex items-center justify-between text-xs mb-2">
                <span className="font-bold text-amber-400 flex items-center gap-1.5">
                  <Sword className="w-4 h-4" />
                  武器スロット（ここにドロップ）
                </span>
                {liveMonster.equippedWeapon && (
                  <button
                    onClick={() => unequip('WEAPON')}
                    className="text-[11px] text-rose-400 hover:text-rose-300 flex items-center gap-1"
                  >
                    <Unplug className="w-3 h-3" />
                    外す
                  </button>
                )}
              </div>

              {liveMonster.equippedWeapon ? (
                <div className="flex items-center gap-3">
                  <VisualBadge
                    type="weapon"
                    name={liveMonster.equippedWeapon.name}
                    rarity={liveMonster.equippedWeapon.rarity}
                    element={liveMonster.equippedWeapon.element}
                    weaponType={liveMonster.equippedWeapon.type}
                    size="md"
                  />
                  <div className="min-w-0">
                    <div className="text-sm font-bold text-slate-100 truncate">{liveMonster.equippedWeapon.name}</div>
                    <div className="text-xs font-mono text-amber-300">
                      ATK +{liveMonster.equippedWeapon.atk} · SPD {liveMonster.equippedWeapon.spd >= 0 ? `+${liveMonster.equippedWeapon.spd}` : liveMonster.equippedWeapon.spd}
                    </div>
                  </div>
                </div>
              ) : (
                <div className="text-center py-4 text-xs text-slate-500">未装備（武器をドラッグして装着）</div>
              )}
            </div>

            {/* Armor Slot */}
            <div
              onDragOver={e => { e.preventDefault(); setOverSlot('ARMOR'); }}
              onDragLeave={() => setOverSlot(null)}
              onDrop={e => handleDropOnSlot('ARMOR', e)}
              className={`p-4 rounded-2xl border-2 border-dashed transition-all min-h-[120px] flex flex-col justify-between ${
                overSlot === 'ARMOR'
                  ? 'border-cyan-400 bg-cyan-500/15 scale-[1.01]'
                  : dragging?.kind === 'ARMOR'
                  ? 'border-cyan-400/70 bg-cyan-950/20'
                  : 'border-cyan-900/60 bg-slate-950'
              }`}
            >
              <div className="flex items-center justify-between text-xs mb-2">
                <span className="font-bold text-cyan-400 flex items-center gap-1.5">
                  <Shield className="w-4 h-4" />
                  防具スロット（ここにドロップ）
                </span>
                {liveMonster.equippedArmor && (
                  <button
                    onClick={() => unequip('ARMOR')}
                    className="text-[11px] text-rose-400 hover:text-rose-300 flex items-center gap-1"
                  >
                    <Unplug className="w-3 h-3" />
                    外す
                  </button>
                )}
              </div>

              {liveMonster.equippedArmor ? (
                <div className="flex items-center gap-3">
                  <VisualBadge
                    type="armor"
                    name={liveMonster.equippedArmor.name}
                    rarity={liveMonster.equippedArmor.rarity}
                    size="md"
                  />
                  <div className="min-w-0">
                    <div className="text-sm font-bold text-slate-100 truncate">{liveMonster.equippedArmor.name}</div>
                    <div className="text-xs font-mono text-cyan-300">
                      DEF +{liveMonster.equippedArmor.def} · SPD {liveMonster.equippedArmor.spd >= 0 ? `+${liveMonster.equippedArmor.spd}` : liveMonster.equippedArmor.spd}
                    </div>
                  </div>
                </div>
              ) : (
                <div className="text-center py-4 text-xs text-slate-500">未装備（防具をドラッグして装着）</div>
              )}
            </div>
          </div>

          {/* Draggable Owned Weapons */}
          <div className="space-y-2">
            <h3 className="text-xs font-bold text-amber-400">所持武器（ドラッグして上の武器スロットへ）</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5 max-h-48 overflow-y-auto pr-1">
              {hunter.ownedWeapons.map(w => {
                const isHunterEquipped = hunter.equippedWeapon.id === w.id;
                const isHere = liveMonster.equippedWeapon?.id === w.id;
                const otherPet = hunter.recruitedMonsters.find(m => m.id !== liveMonster.id && m.equippedWeapon?.id === w.id);
                return (
                  <div
                    key={w.id}
                    draggable={!isHunterEquipped}
                    onDragStart={e => {
                      const payload: DragPayload = { kind: 'WEAPON', id: w.id };
                      setDragging(payload);
                      e.dataTransfer.setData('application/json', JSON.stringify(payload));
                    }}
                    onDragEnd={() => { setDragging(null); setOverSlot(null); }}
                    className={`p-2.5 rounded-xl border flex items-center gap-2.5 select-none transition-all ${
                      isHunterEquipped
                        ? 'bg-slate-950/50 border-slate-800 opacity-50 cursor-not-allowed'
                        : isHere
                        ? 'bg-amber-950/40 border-amber-400 cursor-grab'
                        : 'bg-slate-950 border-slate-800 hover:border-amber-500/60 cursor-grab active:cursor-grabbing'
                    }`}
                  >
                    <GripVertical className="w-3.5 h-3.5 text-slate-500 shrink-0" />
                    <VisualBadge type="weapon" name={w.name} rarity={w.rarity} element={w.element} weaponType={w.type} size="sm" />
                    <div className="min-w-0 flex-1">
                      <div className="text-xs font-bold text-slate-100 truncate">{w.name}</div>
                      <div className="text-[10px] font-mono text-amber-300">ATK +{w.atk}</div>
                      {isHunterEquipped && <div className="text-[9px] text-slate-400">狩人装備中</div>}
                      {isHere && <div className="text-[9px] text-amber-300 font-bold">装備中</div>}
                      {otherPet && <div className="text-[9px] text-emerald-400 truncate">{otherPet.name}装備中</div>}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Draggable Owned Armors */}
          <div className="space-y-2 pt-2 border-t border-slate-800">
            <h3 className="text-xs font-bold text-cyan-400">所持防具（ドラッグして上の防具スロットへ）</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5 max-h-48 overflow-y-auto pr-1">
              {hunter.ownedArmors.map(a => {
                const isHunterEquipped = hunter.equippedArmor.id === a.id;
                const isHere = liveMonster.equippedArmor?.id === a.id;
                const otherPet = hunter.recruitedMonsters.find(m => m.id !== liveMonster.id && m.equippedArmor?.id === a.id);
                return (
                  <div
                    key={a.id}
                    draggable={!isHunterEquipped}
                    onDragStart={e => {
                      const payload: DragPayload = { kind: 'ARMOR', id: a.id };
                      setDragging(payload);
                      e.dataTransfer.setData('application/json', JSON.stringify(payload));
                    }}
                    onDragEnd={() => { setDragging(null); setOverSlot(null); }}
                    className={`p-2.5 rounded-xl border flex items-center gap-2.5 select-none transition-all ${
                      isHunterEquipped
                        ? 'bg-slate-950/50 border-slate-800 opacity-50 cursor-not-allowed'
                        : isHere
                        ? 'bg-cyan-950/40 border-cyan-400 cursor-grab'
                        : 'bg-slate-950 border-slate-800 hover:border-cyan-500/60 cursor-grab active:cursor-grabbing'
                    }`}
                  >
                    <GripVertical className="w-3.5 h-3.5 text-slate-500 shrink-0" />
                    <VisualBadge type="armor" name={a.name} rarity={a.rarity} size="sm" />
                    <div className="min-w-0 flex-1">
                      <div className="text-xs font-bold text-slate-100 truncate">{a.name}</div>
                      <div className="text-[10px] font-mono text-cyan-300">DEF +{a.def}</div>
                      {isHunterEquipped && <div className="text-[9px] text-slate-400">狩人装備中</div>}
                      {isHere && <div className="text-[9px] text-cyan-300 font-bold">装備中</div>}
                      {otherPet && <div className="text-[9px] text-emerald-400 truncate">{otherPet.name}装備中</div>}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
