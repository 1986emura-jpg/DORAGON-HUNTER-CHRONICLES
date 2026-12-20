import React, { useState } from 'react';
import { Award, ArrowLeftRight, Sword, Shield } from 'lucide-react';
import { Monster, HunterState } from '../types/game';
import { MONSTERS_DATABASE } from '../data/monstersData';
import { VisualBadge } from './VisualBadge';
import { MonsterEquipModal } from './MonsterEquipModal';
import { sound } from '../utils/audio';

interface PartyViewProps {
  hunter: HunterState;
  onUpdateHunter: (updated: Partial<HunterState>) => void;
}

export const PartyView: React.FC<PartyViewProps> = ({ hunter, onUpdateHunter }) => {
  const [selectedMonsterId, setSelectedMonsterId] = useState<string>(
    hunter.recruitedMonsters[0]?.id || MONSTERS_DATABASE[0].id
  );
  const [equipModalMonster, setEquipModalMonster] = useState<Monster | null>(null);
  const [viewMode, setViewMode] = useState<'PARTY' | 'COMPENDIUM'>('PARTY');

  const selectedMonster =
    hunter.recruitedMonsters.find(m => m.id === selectedMonsterId) ||
    MONSTERS_DATABASE.find(m => m.id === selectedMonsterId) ||
    hunter.recruitedMonsters[0] ||
    MONSTERS_DATABASE[0];

  const isSelectedRecruited = hunter.recruitedMonsters.some(m => m.id === selectedMonster.id);

  const handleToggleActive = (monsterId: string) => {
    sound.playClick();
    const isActive = hunter.activePartyIds.includes(monsterId);
    let newPartyIds = [...hunter.activePartyIds];

    if (isActive) {
      newPartyIds = newPartyIds.filter(id => id !== monsterId);
    } else {
      if (newPartyIds.length >= 3) {
        newPartyIds[2] = monsterId;
      } else {
        newPartyIds.push(monsterId);
      }
    }

    onUpdateHunter({ activePartyIds: newPartyIds });
  };

  const handleTrainMonster = (monster: Monster) => {
    const cost = monster.level * 180;
    if (hunter.gold < cost) return;

    sound.playFanfare();
    const updatedMonsters = hunter.recruitedMonsters.map(m => {
      if (m.id === monster.id) {
        return {
          ...m,
          level: m.level + 1,
          maxHp: m.maxHp + 80,
          hp: m.maxHp + 80,
          maxMp: m.maxMp + 25,
          mp: m.maxMp + 25,
          atk: m.atk + 12,
          def: m.def + 8,
          spd: m.spd + 3,
          friendship: Math.min(100, m.friendship + 10),
        };
      }
      return m;
    });

    onUpdateHunter({
      gold: hunter.gold - cost,
      recruitedMonsters: updatedMonsters,
    });
  };

  const wAtk = selectedMonster.equippedWeapon?.atk || 0;
  const wSpd = selectedMonster.equippedWeapon?.spd || 0;
  const aDef = selectedMonster.equippedArmor?.def || 0;
  const aSpd = selectedMonster.equippedArmor?.spd || 0;

  return (
    <div className="w-full max-w-6xl mx-auto px-4 py-6 space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-800 pb-4">
        <div>
          <h1 className="text-xl font-bold text-slate-100 flex items-center gap-2 font-serif">
            <Award className="w-5 h-5 text-amber-400" />
            <span>オトモ魔物編成・装備 ＆ モンスター図鑑</span>
          </h1>
          <p className="text-xs text-slate-400 mt-0.5">
            仲間モンスターをタップすると装備詳細が開き、ドラッグ＆ドロップで武器・防具を装備させられます。
          </p>
        </div>

        <div className="flex items-center gap-1 p-1 bg-slate-900 border border-slate-800 rounded-lg text-xs">
          <button
            onClick={() => { sound.playClick(); setViewMode('PARTY'); }}
            className={`px-3 py-1.5 rounded font-bold transition-colors ${
              viewMode === 'PARTY' ? 'bg-amber-400 text-slate-950' : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            所持オトモ ({hunter.recruitedMonsters.length}体)
          </button>
          <button
            onClick={() => { sound.playClick(); setViewMode('COMPENDIUM'); }}
            className={`px-3 py-1.5 rounded font-bold transition-colors ${
              viewMode === 'COMPENDIUM' ? 'bg-amber-400 text-slate-950' : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            図鑑 ({MONSTERS_DATABASE.length}種)
          </button>
        </div>
      </div>

      {/* Main Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Selected Monster Inspector (Left 7 cols) */}
        <div className="lg:col-span-7 bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden shadow-lg space-y-4 p-5">
          <div className="flex flex-col sm:flex-row items-start gap-4">
            <VisualBadge
              type="monster"
              name={selectedMonster.name}
              element={selectedMonster.element}
              rarity={selectedMonster.rarity}
              iconSymbol={selectedMonster.iconSymbol}
              size="lg"
            />

            <div className="space-y-2 flex-1 min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="text-[10px] px-2 py-0.5 bg-slate-800 border border-slate-700 rounded text-amber-300 font-mono">
                  Lv.{selectedMonster.level}
                </span>
                <span className="text-xs text-slate-400">{selectedMonster.species}</span>
                {hunter.activePartyIds.includes(selectedMonster.id) && (
                  <span className="text-[10px] px-2 py-0.5 bg-emerald-950/80 border border-emerald-700 text-emerald-300 rounded font-bold">
                    出撃中
                  </span>
                )}
              </div>

              <h2 className="text-lg font-bold text-slate-100 font-serif">{selectedMonster.name}</h2>
              <p className="text-xs text-slate-400">{selectedMonster.title}</p>

              {/* Stats */}
              <div className="grid grid-cols-3 gap-2 text-xs pt-1 font-mono">
                <div className="p-2 bg-slate-950 rounded border border-slate-800/80">
                  <div className="text-slate-500 text-[10px]">HP</div>
                  <div className="text-slate-200 font-bold tabular-nums">{selectedMonster.hp}/{selectedMonster.maxHp}</div>
                </div>
                <div className="p-2 bg-slate-950 rounded border border-slate-800/80">
                  <div className="text-slate-500 text-[10px]">MP</div>
                  <div className="text-slate-200 font-bold tabular-nums">{selectedMonster.mp}/{selectedMonster.maxMp}</div>
                </div>
                <div className="p-2 bg-slate-950 rounded border border-slate-800/80">
                  <div className="text-slate-500 text-[10px]">ATK</div>
                  <div className="text-amber-400 font-bold tabular-nums">{selectedMonster.atk + wAtk}</div>
                </div>
                <div className="p-2 bg-slate-950 rounded border border-slate-800/80">
                  <div className="text-slate-500 text-[10px]">DEF</div>
                  <div className="text-cyan-400 font-bold tabular-nums">{selectedMonster.def + aDef}</div>
                </div>
                <div className="p-2 bg-slate-950 rounded border border-slate-800/80">
                  <div className="text-slate-500 text-[10px]">SPD</div>
                  <div className="text-purple-400 font-bold tabular-nums">{selectedMonster.spd + wSpd + aSpd}</div>
                </div>
                <div className="p-2 bg-slate-950 rounded border border-slate-800/80">
                  <div className="text-slate-500 text-[10px]">きずな</div>
                  <div className="text-emerald-400 font-bold tabular-nums">{selectedMonster.friendship}%</div>
                </div>
              </div>

              {isSelectedRecruited && (
                <div className="flex flex-wrap items-center gap-2 pt-2">
                  <button
                    onClick={() => { sound.playClick(); setEquipModalMonster(selectedMonster); }}
                    className="py-2 px-3 bg-gradient-to-r from-amber-400 to-orange-400 hover:from-amber-300 hover:to-orange-300 text-slate-950 font-black text-xs rounded-lg transition-colors flex items-center gap-1.5 shadow"
                  >
                    <Sword className="w-3.5 h-3.5" />
                    <span>装備変更 (D&D)</span>
                  </button>

                  <button
                    disabled={hunter.gold < selectedMonster.level * 180}
                    onClick={() => handleTrainMonster(selectedMonster)}
                    className="py-2 px-3 bg-slate-800 hover:bg-slate-700 disabled:opacity-40 text-amber-300 border border-slate-700 font-bold text-xs rounded-lg transition-colors"
                  >
                    特訓 ({selectedMonster.level * 180} G)
                  </button>

                  <button
                    onClick={() => handleToggleActive(selectedMonster.id)}
                    className="py-2 px-3 bg-slate-800 hover:bg-slate-700 text-slate-200 font-medium text-xs rounded-lg border border-slate-700 transition-colors"
                  >
                    {hunter.activePartyIds.includes(selectedMonster.id) ? '出撃解除' : '出撃編成'}
                  </button>
                </div>
              )}
            </div>
          </div>

          {/* Monster Equipped Gear Summary */}
          {isSelectedRecruited && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-3 border-t border-slate-800">
              <button
                onClick={() => { sound.playClick(); setEquipModalMonster(selectedMonster); }}
                className="p-3 bg-slate-950 hover:bg-slate-900 border border-amber-900/50 rounded-xl flex items-center gap-3 text-left transition-colors"
              >
                {selectedMonster.equippedWeapon ? (
                  <>
                    <VisualBadge
                      type="weapon"
                      name={selectedMonster.equippedWeapon.name}
                      rarity={selectedMonster.equippedWeapon.rarity}
                      element={selectedMonster.equippedWeapon.element}
                      weaponType={selectedMonster.equippedWeapon.type}
                      size="sm"
                    />
                    <div className="min-w-0">
                      <div className="text-[10px] text-amber-400 font-bold">武器</div>
                      <div className="text-xs font-bold text-slate-100 truncate">{selectedMonster.equippedWeapon.name}</div>
                      <div className="text-[10px] font-mono text-amber-300">ATK +{selectedMonster.equippedWeapon.atk}</div>
                    </div>
                  </>
                ) : (
                  <div className="flex items-center gap-2 text-xs text-slate-500">
                    <Sword className="w-4 h-4" />
                    <span>武器未装備（タップしてD&D装備）</span>
                  </div>
                )}
              </button>

              <button
                onClick={() => { sound.playClick(); setEquipModalMonster(selectedMonster); }}
                className="p-3 bg-slate-950 hover:bg-slate-900 border border-cyan-900/50 rounded-xl flex items-center gap-3 text-left transition-colors"
              >
                {selectedMonster.equippedArmor ? (
                  <>
                    <VisualBadge
                      type="armor"
                      name={selectedMonster.equippedArmor.name}
                      rarity={selectedMonster.equippedArmor.rarity}
                      size="sm"
                    />
                    <div className="min-w-0">
                      <div className="text-[10px] text-cyan-400 font-bold">防具</div>
                      <div className="text-xs font-bold text-slate-100 truncate">{selectedMonster.equippedArmor.name}</div>
                      <div className="text-[10px] font-mono text-cyan-300">DEF +{selectedMonster.equippedArmor.def}</div>
                    </div>
                  </>
                ) : (
                  <div className="flex items-center gap-2 text-xs text-slate-500">
                    <Shield className="w-4 h-4" />
                    <span>防具未装備（タップしてD&D装備）</span>
                  </div>
                )}
              </button>
            </div>
          )}

          {/* Skills */}
          <div className="border-t border-slate-800 pt-3">
            <h3 className="text-xs font-bold text-slate-300 mb-2">所持わざ・呪文</h3>
            <div className="flex flex-row gap-2 overflow-x-auto pb-1">
              {selectedMonster.skills.map(sk => (
                <div key={sk.id} className="min-w-[210px] shrink-0 p-2.5 bg-slate-950 rounded-lg border border-slate-800 text-xs space-y-0.5">
                  <div className="flex items-center justify-between font-bold text-slate-200">
                    <span>{sk.name}</span>
                    <span className="font-mono text-[10px] text-blue-400">MP {sk.mpCost}</span>
                  </div>
                  <p className="text-[11px] text-slate-400 leading-tight">{sk.description}</p>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Monster Roster Box (Right 5 cols) */}
        <div className="lg:col-span-5 bg-slate-900 border border-slate-800 rounded-2xl p-4 space-y-3 shadow-lg">
          <h2 className="text-xs font-bold text-slate-300 flex items-center justify-between">
            <span>
              {viewMode === 'PARTY'
                ? `所持オトモ (${hunter.recruitedMonsters.length}体)`
                : `モンスター図鑑 (${MONSTERS_DATABASE.length}種)`}
            </span>
            <span className="text-[10px] text-amber-300">仲間をタップで装備詳細</span>
          </h2>

          {viewMode === 'PARTY' && hunter.recruitedMonsters.length === 0 ? (
            <div className="py-12 text-center text-xs text-slate-500">
              まだ仲間モンスターがいません。<br />戦闘中に「スカウトオーブ」で仲間にしましょう！
            </div>
          ) : (
            <div className="flex flex-row gap-2.5 overflow-x-auto pb-2">
              {(viewMode === 'PARTY' ? hunter.recruitedMonsters : MONSTERS_DATABASE).map(m => {
                const isRecruited = hunter.recruitedMonsters.some(rec => rec.id === m.id);
                const isActive = hunter.activePartyIds.includes(m.id);
                const isSelected = selectedMonster?.id === m.id;

                return (
                  <div
                    key={m.id}
                    onClick={() => {
                      sound.playClick();
                      setSelectedMonsterId(m.id);
                      if (isRecruited) {
                        setEquipModalMonster(m);
                      }
                    }}
                    className={`min-w-[235px] shrink-0 p-2.5 rounded-lg border transition-all cursor-pointer flex items-center justify-between gap-3 ${
                      isSelected
                        ? 'border-amber-400 bg-amber-950/20 ring-1 ring-amber-400'
                        : 'border-slate-800 bg-slate-950/60 hover:border-slate-700'
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <VisualBadge
                        type="monster"
                        name={m.name}
                        element={m.element}
                        rarity={m.rarity}
                        iconSymbol={m.iconSymbol}
                        size="sm"
                      />
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <span className="text-xs font-bold text-slate-200 truncate">{m.name}</span>
                          {isActive && (
                            <span className="text-[9px] px-1 bg-emerald-900 text-emerald-300 rounded font-bold">出撃</span>
                          )}
                          {!isRecruited && viewMode === 'COMPENDIUM' && (
                            <span className="text-[9px] px-1 bg-slate-800 text-slate-400 rounded">未獲得</span>
                          )}
                        </div>
                        <div className="text-[11px] text-slate-400 font-mono">
                          Lv.{m.level} · ATK {m.atk + (m.equippedWeapon?.atk || 0)} · DEF {m.def + (m.equippedArmor?.def || 0)}
                        </div>
                      </div>
                    </div>

                    {isRecruited && (
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          handleToggleActive(m.id);
                        }}
                        className={`p-1.5 rounded text-[11px] font-bold transition-colors shrink-0 ${
                          isActive
                            ? 'bg-emerald-950 text-emerald-400 border border-emerald-700'
                            : 'bg-slate-800 hover:bg-slate-700 text-slate-300 border border-slate-700'
                        }`}
                        title={isActive ? '出撃解除' : '出撃編成'}
                      >
                        <ArrowLeftRight className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Drag & Drop Equipment Modal for Companion Monsters */}
      {equipModalMonster && (
        <MonsterEquipModal
          monster={equipModalMonster}
          hunter={hunter}
          onClose={() => setEquipModalMonster(null)}
          onUpdateHunter={onUpdateHunter}
        />
      )}
    </div>
  );
};
