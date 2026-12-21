import React, { useState } from 'react';
import { Combine, Sword, Shield, Zap, ArrowRight, Sparkles } from 'lucide-react';
import { Armor, HunterState, Skill, Weapon } from '../types/game';
import { VisualBadge } from './VisualBadge';
import { sound } from '../utils/audio';
import { synthesizeArmors, synthesizeSkills, synthesizeWeapons, synthValue } from '../utils/synthesis';

interface SynthesisViewProps {
  hunter: HunterState;
  onUpdateHunter: (updated: Partial<HunterState>) => void;
}

type SynthType = 'WEAPON' | 'ARMOR' | 'SKILL';

export const SynthesisView: React.FC<SynthesisViewProps> = ({ hunter, onUpdateHunter }) => {
  const [synthType, setSynthType] = useState<SynthType>('WEAPON');
  const [slotAId, setSlotAId] = useState<string>('');
  const [slotBId, setSlotBId] = useState<string>('');
  const [notice, setNotice] = useState<string | null>(null);

  const showNotice = (msg: string) => {
    setNotice(msg);
    setTimeout(() => setNotice(prev => (prev === msg ? null : prev)), 4000);
  };

  const switchType = (t: SynthType) => {
    sound.playClick();
    setSynthType(t);
    setSlotAId('');
    setSlotBId('');
  };

  const isAlreadySynthesized = (item: { isSynthesized?: boolean; name: string }): boolean =>
    Boolean(item.isSynthesized) || item.name.startsWith('合成・');

  const handlePickItem = (id: string, blocked?: boolean) => {
    if (blocked) {
      showNotice('合成済みの装備・技は2回目の合成に使用できません。');
      return;
    }
    sound.playClick();
    if (id === slotAId) {
      setSlotAId('');
      return;
    }
    if (id === slotBId) {
      setSlotBId('');
      return;
    }
    if (!slotAId) setSlotAId(id);
    else setSlotBId(id);
  };

  const weaponA = synthType === 'WEAPON' ? hunter.ownedWeapons.find(w => w.id === slotAId) : undefined;
  const weaponB = synthType === 'WEAPON' ? hunter.ownedWeapons.find(w => w.id === slotBId) : undefined;
  const armorA = synthType === 'ARMOR' ? hunter.ownedArmors.find(a => a.id === slotAId) : undefined;
  const armorB = synthType === 'ARMOR' ? hunter.ownedArmors.find(a => a.id === slotBId) : undefined;
  const skillA = synthType === 'SKILL' ? hunter.ownedSkills.find(s => s.id === slotAId) : undefined;
  const skillB = synthType === 'SKILL' ? hunter.ownedSkills.find(s => s.id === slotBId) : undefined;

  const canFuse =
    (synthType === 'WEAPON' && weaponA && weaponB && weaponA.id !== weaponB.id && !isAlreadySynthesized(weaponA) && !isAlreadySynthesized(weaponB)) ||
    (synthType === 'ARMOR' && armorA && armorB && armorA.id !== armorB.id && !isAlreadySynthesized(armorA) && !isAlreadySynthesized(armorB)) ||
    (synthType === 'SKILL' && skillA && skillB && skillA.id !== skillB.id && !isAlreadySynthesized(skillA) && !isAlreadySynthesized(skillB));

  const handleExecuteFusion = () => {
    if (!canFuse) {
      showNotice('合成済みのアイテムは再合成できません。');
      return;
    }

    if (synthType === 'WEAPON' && weaponA && weaponB) {
      const fused = synthesizeWeapons(weaponA, weaponB);
      const remaining = hunter.ownedWeapons.filter(w => w.id !== weaponA.id && w.id !== weaponB.id);
      const isEquippedAffected = hunter.equippedWeapon.id === weaponA.id || hunter.equippedWeapon.id === weaponB.id;
      const nextMonsters = hunter.recruitedMonsters.map(m =>
        m.equippedWeapon && (m.equippedWeapon.id === weaponA.id || m.equippedWeapon.id === weaponB.id)
          ? { ...m, equippedWeapon: null }
          : m
      );
      sound.playFanfare();
      onUpdateHunter({
        ownedWeapons: [fused, ...remaining],
        equippedWeapon: isEquippedAffected ? fused : hunter.equippedWeapon,
        recruitedMonsters: nextMonsters,
      });
      setSlotAId('');
      setSlotBId('');
      showNotice(`合成成功！「${fused.name}」誕生！（ATK ${fused.atk} / SPD ${fused.spd}）`);
    } else if (synthType === 'ARMOR' && armorA && armorB) {
      const fused = synthesizeArmors(armorA, armorB);
      const remaining = hunter.ownedArmors.filter(a => a.id !== armorA.id && a.id !== armorB.id);
      const isEquippedAffected = hunter.equippedArmor.id === armorA.id || hunter.equippedArmor.id === armorB.id;
      const nextMonsters = hunter.recruitedMonsters.map(m =>
        m.equippedArmor && (m.equippedArmor.id === armorA.id || m.equippedArmor.id === armorB.id)
          ? { ...m, equippedArmor: null }
          : m
      );
      sound.playFanfare();
      onUpdateHunter({
        ownedArmors: [fused, ...remaining],
        equippedArmor: isEquippedAffected ? fused : hunter.equippedArmor,
        recruitedMonsters: nextMonsters,
      });
      setSlotAId('');
      setSlotBId('');
      showNotice(`合成成功！「${fused.name}」誕生！（DEF ${fused.def} / SPD ${fused.spd}）`);
    } else if (synthType === 'SKILL' && skillA && skillB) {
      const fused = synthesizeSkills(skillA, skillB);
      const remaining = hunter.ownedSkills.filter(s => s.id !== skillA.id && s.id !== skillB.id);
      const nextEquipped = hunter.equippedSkills.filter(s => s.id !== skillA.id && s.id !== skillB.id);
      if (nextEquipped.length < 4 && (hunter.equippedSkills.some(s => s.id === skillA.id || s.id === skillB.id))) {
        nextEquipped.push(fused);
      }
      sound.playFanfare();
      onUpdateHunter({
        ownedSkills: [fused, ...remaining],
        equippedSkills: nextEquipped,
      });
      setSlotAId('');
      setSlotBId('');
      showNotice(`合成成功！「${fused.name}」誕生！（威力 ${fused.power}）`);
    }
  };

  return (
    <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow-xl space-y-5">
      <div>
        <h2 className="text-base font-bold text-slate-100 font-serif flex items-center gap-2">
          <Combine className="w-5 h-5 text-amber-400" />
          <span>同種合成（武器×武器 / 防具×防具 / 技×技）</span>
        </h2>
        <p className="text-xs text-slate-400 mt-1">
          同じ種類の2つを合成できます。合成後の各性能は <strong className="text-amber-300">(性能A + 性能B) × 1.5（小数点切り捨て）</strong> になります。
          <strong className="text-rose-300 ml-1">※一度合成で強化されたものは再合成できません。</strong>
        </p>
      </div>

      {notice && (
        <div className="p-3 bg-emerald-950/70 border border-emerald-500/50 text-emerald-200 text-xs font-bold rounded-xl text-center">
          {notice}
        </div>
      )}

      {/* Type Tabs (strict same-type synthesis) */}
      <div className="grid grid-cols-3 gap-2 text-xs font-bold">
        <button
          onClick={() => switchType('WEAPON')}
          className={`py-2.5 rounded-xl border flex items-center justify-center gap-1.5 transition-colors ${
            synthType === 'WEAPON' ? 'bg-amber-400 text-slate-950 border-amber-300' : 'bg-slate-950 text-slate-300 border-slate-800 hover:border-slate-700'
          }`}
        >
          <Sword className="w-4 h-4" />
          <span>武器＋武器</span>
        </button>
        <button
          onClick={() => switchType('ARMOR')}
          className={`py-2.5 rounded-xl border flex items-center justify-center gap-1.5 transition-colors ${
            synthType === 'ARMOR' ? 'bg-cyan-400 text-slate-950 border-cyan-300' : 'bg-slate-950 text-slate-300 border-slate-800 hover:border-slate-700'
          }`}
        >
          <Shield className="w-4 h-4" />
          <span>防具＋防具</span>
        </button>
        <button
          onClick={() => switchType('SKILL')}
          className={`py-2.5 rounded-xl border flex items-center justify-center gap-1.5 transition-colors ${
            synthType === 'SKILL' ? 'bg-purple-400 text-slate-950 border-purple-300' : 'bg-slate-950 text-slate-300 border-slate-800 hover:border-slate-700'
          }`}
        >
          <Zap className="w-4 h-4" />
          <span>技＋技</span>
        </button>
      </div>

      {/* Fusion Preview Stage */}
      <div className="grid grid-cols-1 md:grid-cols-11 gap-3 items-center bg-slate-950 border border-slate-800 rounded-2xl p-4">
        {/* Slot A */}
        <div className="md:col-span-3 p-3 rounded-xl border border-dashed border-slate-700 min-h-[110px] flex flex-col items-center justify-center text-center gap-1.5">
          <div className="text-[10px] font-bold text-slate-400">ベース素材 A</div>
          {weaponA ? (
            <>
              <VisualBadge type="weapon" name={weaponA.name} rarity={weaponA.rarity} element={weaponA.element} weaponType={weaponA.type} size="md" />
              <div className="text-xs font-bold text-slate-100 truncate max-w-full">{weaponA.name}</div>
              <div className="text-[10px] font-mono text-amber-300">ATK {weaponA.atk} / SPD {weaponA.spd}</div>
            </>
          ) : armorA ? (
            <>
              <VisualBadge type="armor" name={armorA.name} rarity={armorA.rarity} size="md" />
              <div className="text-xs font-bold text-slate-100 truncate max-w-full">{armorA.name}</div>
              <div className="text-[10px] font-mono text-cyan-300">DEF {armorA.def} / SPD {armorA.spd}</div>
            </>
          ) : skillA ? (
            <>
              <VisualBadge type="skill" name={skillA.name} rarity={skillA.rarity} element={skillA.element} size="md" />
              <div className="text-xs font-bold text-slate-100 truncate max-w-full">{skillA.name}</div>
              <div className="text-[10px] font-mono text-purple-300">威力 {skillA.power}</div>
            </>
          ) : (
            <div className="text-xs text-slate-600">下から選択</div>
          )}
        </div>

        <div className="hidden md:flex justify-center text-slate-500 font-black text-xl">＋</div>

        {/* Slot B */}
        <div className="md:col-span-3 p-3 rounded-xl border border-dashed border-slate-700 min-h-[110px] flex flex-col items-center justify-center text-center gap-1.5">
          <div className="text-[10px] font-bold text-slate-400">合成素材 B</div>
          {weaponB ? (
            <>
              <VisualBadge type="weapon" name={weaponB.name} rarity={weaponB.rarity} element={weaponB.element} weaponType={weaponB.type} size="md" />
              <div className="text-xs font-bold text-slate-100 truncate max-w-full">{weaponB.name}</div>
              <div className="text-[10px] font-mono text-amber-300">ATK {weaponB.atk} / SPD {weaponB.spd}</div>
            </>
          ) : armorB ? (
            <>
              <VisualBadge type="armor" name={armorB.name} rarity={armorB.rarity} size="md" />
              <div className="text-xs font-bold text-slate-100 truncate max-w-full">{armorB.name}</div>
              <div className="text-[10px] font-mono text-cyan-300">DEF {armorB.def} / SPD {armorB.spd}</div>
            </>
          ) : skillB ? (
            <>
              <VisualBadge type="skill" name={skillB.name} rarity={skillB.rarity} element={skillB.element} size="md" />
              <div className="text-xs font-bold text-slate-100 truncate max-w-full">{skillB.name}</div>
              <div className="text-[10px] font-mono text-purple-300">威力 {skillB.power}</div>
            </>
          ) : (
            <div className="text-xs text-slate-600">下から選択</div>
          )}
        </div>

        <div className="hidden md:flex justify-center text-amber-400">
          <ArrowRight className="w-6 h-6" />
        </div>

        {/* Result Preview */}
        <div className="md:col-span-3 p-3 rounded-xl border border-amber-500/40 bg-amber-950/15 min-h-[110px] flex flex-col items-center justify-center text-center gap-1">
          <div className="text-[10px] font-bold text-amber-300">合成結果（×1.5倍・切捨）</div>
          {weaponA && weaponB ? (
            <>
              <div className="text-xs font-black text-slate-100 truncate max-w-full">
                合成・{weaponA.name.replace(/^合成・/, '')}
              </div>
              <div className="text-xs font-mono text-amber-300 font-bold">
                ATK {Math.max(1, synthValue(weaponA.atk, weaponB.atk))}
              </div>
              <div className="text-[10px] font-mono text-slate-400">
                ({weaponA.atk}+{weaponB.atk})×1.5
              </div>
              <div className="text-[11px] font-mono text-purple-300">
                SPD {synthValue(weaponA.spd, weaponB.spd)}
              </div>
            </>
          ) : armorA && armorB ? (
            <>
              <div className="text-xs font-black text-slate-100 truncate max-w-full">
                合成・{armorA.name.replace(/^合成・/, '')}
              </div>
              <div className="text-xs font-mono text-cyan-300 font-bold">
                DEF {Math.max(1, synthValue(armorA.def, armorB.def))}
              </div>
              <div className="text-[10px] font-mono text-slate-400">
                ({armorA.def}+{armorB.def})×1.5
              </div>
              <div className="text-[11px] font-mono text-purple-300">
                SPD {synthValue(armorA.spd, armorB.spd)}
              </div>
            </>
          ) : skillA && skillB ? (
            <>
              <div className="text-xs font-black text-slate-100 truncate max-w-full">
                合成・{skillA.name.replace(/^合成・/, '')}
              </div>
              <div className="text-xs font-mono text-purple-300 font-bold">
                威力 {Math.max(1, synthValue(skillA.power, skillB.power))}
              </div>
              <div className="text-[10px] font-mono text-slate-400">
                ({skillA.power}+{skillB.power})×1.5
              </div>
            </>
          ) : (
            <div className="text-xs text-slate-500">2つ選ぶと結果を表示</div>
          )}
        </div>
      </div>

      <button
        disabled={!canFuse}
        onClick={handleExecuteFusion}
        className="w-full py-3 bg-gradient-to-r from-amber-400 to-orange-500 hover:from-amber-300 hover:to-orange-400 disabled:opacity-40 text-slate-950 font-black text-xs rounded-xl shadow flex items-center justify-center gap-2 transition-colors"
      >
        <Sparkles className="w-4 h-4" />
        <span>合成を実行する（選択した2つを消費して強化版を生成）</span>
      </button>

      {/* Selectable Pool */}
      <div className="space-y-2">
        <div className="text-xs font-bold text-slate-300">
          所持{synthType === 'WEAPON' ? '武器' : synthType === 'ARMOR' ? '防具' : '技'}一覧（2つ選択 · ← 横スクロール）
        </div>
        <div className="flex flex-row gap-2.5 overflow-x-auto pb-2">
          {synthType === 'WEAPON' &&
            hunter.ownedWeapons.map(w => {
              const tag = w.id === slotAId ? 'A' : w.id === slotBId ? 'B' : null;
              const locked = isAlreadySynthesized(w);
              return (
                <button
                  key={w.id}
                  disabled={locked}
                  onClick={() => handlePickItem(w.id, locked)}
                  className={`min-w-[235px] shrink-0 p-2.5 rounded-xl border flex items-center gap-2.5 text-left transition-all ${
                    locked
                      ? 'bg-slate-950/50 border-slate-800 opacity-50 cursor-not-allowed'
                      : tag
                      ? 'bg-amber-950/40 border-amber-400 ring-1 ring-amber-400'
                      : 'bg-slate-950 border-slate-800 hover:border-slate-700'
                  }`}
                >
                  <VisualBadge type="weapon" name={w.name} rarity={w.rarity} element={w.element} weaponType={w.type} size="sm" />
                  <div className="min-w-0 flex-1">
                    <div className="text-xs font-bold text-slate-100 truncate">{w.name}</div>
                    <div className="text-[10px] font-mono text-amber-300">ATK {w.atk} · SPD {w.spd}</div>
                  </div>
                  {locked ? (
                    <span className="px-1.5 py-0.5 rounded bg-slate-800 text-rose-300 border border-rose-500/40 font-bold text-[10px] whitespace-nowrap">合成済</span>
                  ) : tag ? (
                    <span className="px-2 py-0.5 rounded bg-amber-400 text-slate-950 font-black text-[10px]">{tag}</span>
                  ) : null}
                </button>
              );
            })}

          {synthType === 'ARMOR' &&
            hunter.ownedArmors.map(a => {
              const tag = a.id === slotAId ? 'A' : a.id === slotBId ? 'B' : null;
              const locked = isAlreadySynthesized(a);
              return (
                <button
                  key={a.id}
                  disabled={locked}
                  onClick={() => handlePickItem(a.id, locked)}
                  className={`min-w-[235px] shrink-0 p-2.5 rounded-xl border flex items-center gap-2.5 text-left transition-all ${
                    locked
                      ? 'bg-slate-950/50 border-slate-800 opacity-50 cursor-not-allowed'
                      : tag
                      ? 'bg-cyan-950/40 border-cyan-400 ring-1 ring-cyan-400'
                      : 'bg-slate-950 border-slate-800 hover:border-slate-700'
                  }`}
                >
                  <VisualBadge type="armor" name={a.name} rarity={a.rarity} size="sm" />
                  <div className="min-w-0 flex-1">
                    <div className="text-xs font-bold text-slate-100 truncate">{a.name}</div>
                    <div className="text-[10px] font-mono text-cyan-300">DEF {a.def} · SPD {a.spd}</div>
                  </div>
                  {locked ? (
                    <span className="px-1.5 py-0.5 rounded bg-slate-800 text-rose-300 border border-rose-500/40 font-bold text-[10px] whitespace-nowrap">合成済</span>
                  ) : tag ? (
                    <span className="px-2 py-0.5 rounded bg-cyan-400 text-slate-950 font-black text-[10px]">{tag}</span>
                  ) : null}
                </button>
              );
            })}

          {synthType === 'SKILL' &&
            (hunter.ownedSkills.length < 2 ? (
              <div className="w-full py-8 text-center text-xs text-slate-500">
                合成するには同じ種類の技が2つ以上必要です。
              </div>
            ) : (
              hunter.ownedSkills.map(s => {
                const tag = s.id === slotAId ? 'A' : s.id === slotBId ? 'B' : null;
                const locked = isAlreadySynthesized(s);
                return (
                  <button
                    key={s.id}
                    disabled={locked}
                    onClick={() => handlePickItem(s.id, locked)}
                    className={`min-w-[235px] shrink-0 p-2.5 rounded-xl border flex items-center gap-2.5 text-left transition-all ${
                      locked
                        ? 'bg-slate-950/50 border-slate-800 opacity-50 cursor-not-allowed'
                        : tag
                        ? 'bg-purple-950/40 border-purple-400 ring-1 ring-purple-400'
                        : 'bg-slate-950 border-slate-800 hover:border-slate-700'
                    }`}
                  >
                    <VisualBadge type="skill" name={s.name} rarity={s.rarity} element={s.element} size="sm" />
                    <div className="min-w-0 flex-1">
                      <div className="text-xs font-bold text-slate-100 truncate">{s.name}</div>
                      <div className="text-[10px] font-mono text-purple-300">威力 {s.power} · MP {s.mpCost}</div>
                    </div>
                    {locked ? (
                      <span className="px-1.5 py-0.5 rounded bg-slate-800 text-rose-300 border border-rose-500/40 font-bold text-[10px] whitespace-nowrap">合成済</span>
                    ) : tag ? (
                      <span className="px-2 py-0.5 rounded bg-purple-400 text-slate-950 font-black text-[10px]">{tag}</span>
                    ) : null}
                  </button>
                );
              })
            ))}
        </div>
      </div>
    </div>
  );
};
