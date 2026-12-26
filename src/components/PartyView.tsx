import React, { useEffect, useState } from 'react';
import { Award, ArrowLeftRight, Sword, Shield } from 'lucide-react';
import { Monster, HunterState } from '../types/game';
import { MONSTERS_DATABASE } from '../data/monstersData';
import { VisualBadge } from './VisualBadge';
import { MonsterEquipModal } from './MonsterEquipModal';
import { sound } from '../utils/audio';

const MONSTER_MAX_LEVEL = 100;
const TRAINING_COST_GOLD = 500;
const TRAINING_MS_PER_LEVEL = 60 * 60 * 1000; // 1 hour = +1 level

interface PartyViewProps {
  hunter: HunterState;
  onUpdateHunter: (updated: Partial<HunterState>) => void;
}

function formatDuration(ms: number): string {
  const sec = Math.max(0, Math.floor(ms / 1000));
  const h = Math.floor(sec / 3600);
  const m = Math.floor((sec % 3600) / 60);
  const s = sec % 60;
  return `${h > 0 ? `${h}時間` : ''}${String(m).padStart(2, '0')}分${String(s).padStart(2, '0')}秒`;
}

export const PartyView: React.FC<PartyViewProps> = ({ hunter, onUpdateHunter }) => {
  const [selectedMonsterId, setSelectedMonsterId] = useState<string>(
    hunter.recruitedMonsters[0]?.id || MONSTERS_DATABASE[0].id
  );
  const [equipModalMonster, setEquipModalMonster] = useState<Monster | null>(null);
  const [viewMode, setViewMode] = useState<'PARTY' | 'TRAINING' | 'BREED' | 'COMPENDIUM'>('PARTY');
  const [nowTs, setNowTs] = useState<number>(() => Date.now());
  const [trainingMsg, setTrainingMsg] = useState<string | null>(null);
  const [parentAId, setParentAId] = useState<string>('');
  const [parentBId, setParentBId] = useState<string>('');

  useEffect(() => {
    if (viewMode !== 'TRAINING' && !(hunter.trainingMonsters?.length)) return;
    const id = window.setInterval(() => setNowTs(Date.now()), 1000);
    return () => clearInterval(id);
  }, [viewMode, hunter.trainingMonsters?.length]);

  const trainingList = hunter.trainingMonsters || [];
  const trainingMap = new Map(trainingList.map(t => [t.monsterId, t.depositedAt]));

  const notifyTraining = (msg: string) => {
    setTrainingMsg(msg);
    window.setTimeout(() => setTrainingMsg(prev => (prev === msg ? null : prev)), 4000);
  };

  const selectedMonster =
    hunter.recruitedMonsters.find(m => m.id === selectedMonsterId) ||
    MONSTERS_DATABASE.find(m => m.id === selectedMonsterId) ||
    hunter.recruitedMonsters[0] ||
    MONSTERS_DATABASE[0];

  const isSelectedRecruited = hunter.recruitedMonsters.some(m => m.id === selectedMonster.id);
  const isSelectedTraining = trainingMap.has(selectedMonster.id);

  const handleToggleActive = (monsterId: string) => {
    if (trainingMap.has(monsterId)) {
      notifyTraining('練習場に預けているモンスターは先に呼び戻してください。');
      return;
    }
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
    if (monster.level >= MONSTER_MAX_LEVEL) {
      notifyTraining(`すでに最大レベル（Lv.${MONSTER_MAX_LEVEL}）です！`);
      return;
    }
    const cost = monster.level * 180;
    if (hunter.gold < cost) return;

    sound.playFanfare();
    const updatedMonsters = hunter.recruitedMonsters.map(m => {
      if (m.id === monster.id) {
        return {
          ...m,
          level: Math.min(MONSTER_MAX_LEVEL, m.level + 1),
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

  const handleDepositTraining = (monster: Monster) => {
    if (trainingMap.has(monster.id)) return;
    if (monster.level >= MONSTER_MAX_LEVEL) {
      notifyTraining(`「${monster.name}」はすでに最大レベル（Lv.${MONSTER_MAX_LEVEL}）です！`);
      return;
    }
    if (hunter.gold < TRAINING_COST_GOLD) {
      notifyTraining(`ゴールドが不足しています（必要: ${TRAINING_COST_GOLD} G）。`);
      return;
    }
    sound.playMagic('heal');
    const nextTraining = [...trainingList, { monsterId: monster.id, depositedAt: Date.now() }];
    const nextParty = hunter.activePartyIds.filter(id => id !== monster.id);
    onUpdateHunter({
      gold: hunter.gold - TRAINING_COST_GOLD,
      trainingMonsters: nextTraining,
      activePartyIds: nextParty,
    });
    notifyTraining(`「${monster.name}」を練習場に預けました（${TRAINING_COST_GOLD} G）。1時間ごとに +1レベル上昇します！`);
  };

  const handleRecallTraining = (monster: Monster) => {
    const depositedAt = trainingMap.get(monster.id);
    if (depositedAt === undefined) return;
    const elapsedMs = Math.max(0, Date.now() - depositedAt);
    const rawLevels = Math.floor(elapsedMs / TRAINING_MS_PER_LEVEL);
    const maxGain = Math.max(0, MONSTER_MAX_LEVEL - monster.level);
    const gainedLevels = Math.min(maxGain, rawLevels);

    const updatedMonsters = hunter.recruitedMonsters.map(m => {
      if (m.id !== monster.id || gainedLevels <= 0) return m;
      return {
        ...m,
        level: Math.min(MONSTER_MAX_LEVEL, m.level + gainedLevels),
        maxHp: m.maxHp + 80 * gainedLevels,
        hp: m.maxHp + 80 * gainedLevels,
        maxMp: m.maxMp + 25 * gainedLevels,
        mp: m.maxMp + 25 * gainedLevels,
        atk: m.atk + 12 * gainedLevels,
        def: m.def + 8 * gainedLevels,
        spd: m.spd + 3 * gainedLevels,
        friendship: Math.min(100, m.friendship + 5 * gainedLevels),
      };
    });

    const nextTraining = trainingList.filter(t => t.monsterId !== monster.id);
    onUpdateHunter({
      recruitedMonsters: updatedMonsters,
      trainingMonsters: nextTraining,
    });

    if (gainedLevels > 0) {
      sound.playFanfare();
      notifyTraining(`「${monster.name}」を呼び戻しました！ Lv.${monster.level} → Lv.${Math.min(MONSTER_MAX_LEVEL, monster.level + gainedLevels)} (+${gainedLevels}Lv)`);
    } else {
      sound.playClick();
      notifyTraining(`「${monster.name}」を呼び戻しました（預け直しには再度 ${TRAINING_COST_GOLD} G 必要です）。`);
    }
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
            <span>オトモ魔物編成・練習場 ＆ モンスター図鑑</span>
          </h1>
          <p className="text-xs text-slate-400 mt-0.5">
            最大レベルはLv.{MONSTER_MAX_LEVEL}。練習場に預けると1時間ごとに自動でレベルが上がります（1回 {TRAINING_COST_GOLD} G）。
          </p>
        </div>

        <div className="flex items-center gap-1 p-1 bg-slate-900 border border-slate-800 rounded-lg text-xs shrink-0">
          <button
            onClick={() => { sound.playClick(); setViewMode('PARTY'); }}
            className={`px-3 py-1.5 rounded font-bold transition-colors ${
              viewMode === 'PARTY' ? 'bg-amber-400 text-slate-950' : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            所持 ({hunter.recruitedMonsters.length})
          </button>
          <button
            onClick={() => { sound.playClick(); setViewMode('TRAINING'); }}
            className={`px-3 py-1.5 rounded font-bold transition-colors flex items-center gap-1 ${
              viewMode === 'TRAINING' ? 'bg-emerald-400 text-slate-950' : 'text-emerald-300 hover:text-emerald-200'
            }`}
          >
            <span className="material-symbols-outlined text-[14px]">fitness_center</span>
            <span>練習場 ({trainingList.length})</span>
          </button>
          <button
            onClick={() => { sound.playClick(); setViewMode('BREED'); }}
            className={`px-3 py-1.5 rounded font-bold transition-colors flex items-center gap-1 ${
              viewMode === 'BREED' ? 'bg-fuchsia-400 text-slate-950' : 'text-fuchsia-300 hover:text-fuchsia-200'
            }`}
          >
            <span className="material-symbols-outlined text-[14px]">auto_awesome</span>
            <span>配合</span>
          </button>
          <button
            onClick={() => { sound.playClick(); setViewMode('COMPENDIUM'); }}
            className={`px-3 py-1.5 rounded font-bold transition-colors ${
              viewMode === 'COMPENDIUM' ? 'bg-amber-400 text-slate-950' : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            図鑑 ({MONSTERS_DATABASE.length})
          </button>
        </div>
      </div>

      {trainingMsg && (
        <div className="p-3 rounded-xl bg-emerald-950/70 border border-emerald-500/60 text-emerald-200 text-xs font-bold flex items-center justify-between gap-2">
          <span>{trainingMsg}</span>
          <button onClick={() => setTrainingMsg(null)} className="text-emerald-300 font-bold">× </button>
        </div>
      )}

      {/* MONSTER BREEDING / INHERITANCE (#12) */}
      {viewMode === 'BREED' ? (() => {
        const BREED_COST = 3000;
        const breedable = hunter.recruitedMonsters.filter(
          m => !trainingMap.has(m.id) && !m.equippedWeapon && !m.equippedArmor
        );
        const pA = breedable.find(m => m.id === parentAId) || null;
        const pB = breedable.find(m => m.id === parentBId && m.id !== parentAId) || null;
        const canBreed = Boolean(pA && pB && hunter.gold >= BREED_COST);

        const handleBreed = () => {
          if (!pA || !pB || hunter.gold < BREED_COST) return;
          const strongParent = pA.maxHp + pA.atk * 5 >= pB.maxHp + pB.atk * 5 ? pA : pB;
          const inheritedSkills = [...pA.skills, ...pB.skills].filter(
            (s, idx, arr) => arr.findIndex(x => x.id === s.id) === idx
          ).slice(0, 4);
          const offspringLevel = Math.min(
            MONSTER_MAX_LEVEL,
            Math.max(pA.level, pB.level) + Math.max(1, Math.floor(Math.min(pA.level, pB.level) * 0.25))
          );
          const offspring: Monster = {
            ...strongParent,
            id: `bred_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
            name: `${strongParent.name}・改`,
            title: '配合継承体',
            level: offspringLevel,
            exp: 0,
            maxHp: Math.round(Math.max(pA.maxHp, pB.maxHp) * 1.25 + Math.min(pA.maxHp, pB.maxHp) * 0.15),
            hp: Math.round(Math.max(pA.maxHp, pB.maxHp) * 1.25 + Math.min(pA.maxHp, pB.maxHp) * 0.15),
            maxMp: Math.round(Math.max(pA.maxMp, pB.maxMp) * 1.2),
            mp: Math.round(Math.max(pA.maxMp, pB.maxMp) * 1.2),
            atk: Math.round(Math.max(pA.atk, pB.atk) * 1.22 + Math.min(pA.atk, pB.atk) * 0.15),
            def: Math.round(Math.max(pA.def, pB.def) * 1.2 + Math.min(pA.def, pB.def) * 0.12),
            spd: Math.round(Math.max(pA.spd, pB.spd) * 1.15),
            friendship: Math.min(100, Math.max(pA.friendship, pB.friendship) + 15),
            skills: inheritedSkills,
            equippedWeapon: null,
            equippedArmor: null,
          };
          const remaining = hunter.recruitedMonsters.filter(m => m.id !== pA.id && m.id !== pB.id);
          const nextParty = hunter.activePartyIds.filter(id => id !== pA.id && id !== pB.id);
          sound.playFanfare();
          onUpdateHunter({
            gold: hunter.gold - BREED_COST,
            recruitedMonsters: [offspring, ...remaining],
            activePartyIds: nextParty.length < 3 ? [...nextParty, offspring.id] : nextParty,
            monsterBreedingCount: (hunter.monsterBreedingCount || 0) + 1,
          });
          setParentAId('');
          setParentBId('');
          setSelectedMonsterId(offspring.id);
          notifyTraining(`配合大成功！「${offspring.name}」(Lv.${offspring.level} / ATK ${offspring.atk}) が誕生しました！`);
        };

        return (
          <div className="space-y-5">
            <div className="rounded-2xl p-5 border border-fuchsia-500/50 bg-gradient-to-br from-fuchsia-950/50 via-slate-950 to-indigo-950/40 space-y-2">
              <div className="text-[10px] font-bold tracking-widest text-fuchsia-300">MONSTER BREEDING & INHERITANCE</div>
              <h2 className="text-lg font-black text-white">モンスター配合（継承システム）</h2>
              <p className="text-xs text-slate-300">
                2体のオトモ魔物を配合して、能力大幅強化＆スキル最大4種を継承した上位個体「〜・改」を生み出します（費用 {BREED_COST.toLocaleString()} G）。※装備中・練習場預け中の個体は除外されます。
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="rounded-2xl bg-slate-900 border border-slate-800 p-4 space-y-2">
                <div className="text-xs font-black text-amber-300">親モンスター A（選択中: {pA?.name || '未選択'}）</div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-64 overflow-y-auto pr-1">
                  {breedable.map(m => (
                    <button
                      key={`a_${m.id}`}
                      type="button"
                      disabled={m.id === parentBId}
                      onClick={() => { sound.playClick(); setParentAId(m.id); }}
                      className={`p-2.5 rounded-xl border text-left text-xs transition-all ${
                        parentAId === m.id
                          ? 'bg-amber-500/20 border-amber-400 text-amber-100'
                          : m.id === parentBId
                          ? 'opacity-40 bg-slate-950 border-slate-800 cursor-not-allowed'
                          : 'bg-slate-950 border-slate-800 hover:border-slate-600 text-slate-200'
                      }`}
                    >
                      <div className="font-bold truncate">{m.name}</div>
                      <div className="text-[10px] font-mono text-slate-400">Lv.{m.level} · HP {m.maxHp} · ATK {m.atk}</div>
                    </button>
                  ))}
                </div>
              </div>

              <div className="rounded-2xl bg-slate-900 border border-slate-800 p-4 space-y-2">
                <div className="text-xs font-black text-cyan-300">親モンスター B（選択中: {pB?.name || '未選択'}）</div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-64 overflow-y-auto pr-1">
                  {breedable.map(m => (
                    <button
                      key={`b_${m.id}`}
                      type="button"
                      disabled={m.id === parentAId}
                      onClick={() => { sound.playClick(); setParentBId(m.id); }}
                      className={`p-2.5 rounded-xl border text-left text-xs transition-all ${
                        parentBId === m.id
                          ? 'bg-cyan-500/20 border-cyan-400 text-cyan-100'
                          : m.id === parentAId
                          ? 'opacity-40 bg-slate-950 border-slate-800 cursor-not-allowed'
                          : 'bg-slate-950 border-slate-800 hover:border-slate-600 text-slate-200'
                      }`}
                    >
                      <div className="font-bold truncate">{m.name}</div>
                      <div className="text-[10px] font-mono text-slate-400">Lv.{m.level} · HP {m.maxHp} · ATK {m.atk}</div>
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="rounded-2xl bg-slate-950 border border-fuchsia-500/50 p-4 flex flex-wrap items-center justify-between gap-4">
              <div className="text-xs text-slate-300">
                {pA && pB ? (
                  <span>
                    <strong className="text-amber-300">{pA.name}</strong> × <strong className="text-cyan-300">{pB.name}</strong>
                    {' → '}能力大幅強化＋スキル継承個体誕生！（所持G: {hunter.gold.toLocaleString()}）
                  </span>
                ) : (
                  <span>配合する2体のモンスターを選択してください（現在候補 {breedable.length}体）。</span>
                )}
              </div>
              <button
                type="button"
                disabled={!canBreed}
                onClick={handleBreed}
                className={`px-6 py-2.5 rounded-xl text-xs font-black transition-all ${
                  canBreed
                    ? 'bg-gradient-to-r from-fuchsia-500 to-amber-500 hover:from-fuchsia-400 hover:to-amber-400 text-slate-950 shadow-lg'
                    : 'bg-slate-800 text-slate-500 border border-slate-700 cursor-not-allowed'
                }`}
              >
                配合を実行（{BREED_COST.toLocaleString()} G）
              </button>
            </div>
          </div>
        );
      })() : viewMode === 'TRAINING' ? (
        <div className="space-y-5">
          <div className="royal-surface rounded-2xl p-5 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-base font-black text-[#f5df9e] flex items-center gap-2">
                  <span className="material-symbols-outlined text-emerald-400">fitness_center</span>
                  モンスター練習場
                </h2>
                <p className="text-xs text-stone-300 mt-0.5">
                  1回 <strong className="text-amber-300">{TRAINING_COST_GOLD} G</strong> で預けると、<strong className="text-emerald-300">約1時間で1レベル</strong>（最大Lv.{MONSTER_MAX_LEVEL}）上がります。いつでも呼び戻せますが、再度預ける場合は {TRAINING_COST_GOLD} G がかかります。
                </p>
              </div>
              <div className="px-3 py-1.5 rounded-lg bg-black/60 border border-amber-500/40 text-xs font-mono font-bold text-amber-300">
                所持: {hunter.gold.toLocaleString()} G
              </div>
            </div>
          </div>

          {/* Currently Training */}
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 space-y-3">
            <h3 className="text-sm font-black text-emerald-300">預け中のモンスター ({trainingList.length}体)</h3>
            {trainingList.length === 0 ? (
              <div className="py-8 text-center text-xs text-slate-500">
                現在練習場に預けているモンスターはいません。下の一覧から預けてみましょう。
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {trainingList.map(entry => {
                  const m = hunter.recruitedMonsters.find(x => x.id === entry.monsterId);
                  if (!m) return null;
                  const elapsedMs = Math.max(0, nowTs - entry.depositedAt);
                  const rawLevels = Math.floor(elapsedMs / TRAINING_MS_PER_LEVEL);
                  const maxGain = Math.max(0, MONSTER_MAX_LEVEL - m.level);
                  const gained = Math.min(maxGain, rawLevels);
                  const isMax = m.level + gained >= MONSTER_MAX_LEVEL;
                  const msIntoCurrent = elapsedMs % TRAINING_MS_PER_LEVEL;
                  const pct = isMax ? 100 : Math.min(100, Math.round((msIntoCurrent / TRAINING_MS_PER_LEVEL) * 100));
                  const remainMs = isMax ? 0 : TRAINING_MS_PER_LEVEL - msIntoCurrent;

                  return (
                    <div key={m.id} className="rounded-xl bg-slate-950 border border-emerald-500/40 p-4 space-y-3">
                      <div className="flex items-center justify-between gap-3">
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
                            <div className="text-sm font-black text-white truncate">{m.name}</div>
                            <div className="text-[11px] font-mono text-emerald-300">
                              Lv.{m.level} {gained > 0 ? `→ Lv.${m.level + gained} (+${gained})` : '(成長中)'}
                            </div>
                          </div>
                        </div>

                        <button
                          type="button"
                          onClick={() => handleRecallTraining(m)}
                          className="px-3.5 py-2 rounded-lg bg-gradient-to-b from-amber-300 to-amber-500 hover:from-amber-200 text-stone-950 font-black text-xs shrink-0"
                        >
                          呼び戻す
                        </button>
                      </div>

                      <div className="space-y-1">
                        <div className="flex justify-between text-[10px] font-mono text-slate-400">
                          <span>経過: {formatDuration(elapsedMs)}</span>
                          <span>{isMax ? '最大レベル到達!' : `次の+1Lvまで ${formatDuration(remainMs)}`}</span>
                        </div>
                        <div className="h-2 rounded-full bg-slate-900 overflow-hidden border border-slate-800">
                          <div
                            className="h-full bg-gradient-to-r from-emerald-500 to-lime-400 transition-all duration-500"
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Available to Deposit */}
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 space-y-3">
            <h3 className="text-sm font-black text-slate-200">預けられる所持モンスター</h3>
            {hunter.recruitedMonsters.filter(m => !trainingMap.has(m.id)).length === 0 ? (
              <div className="py-8 text-center text-xs text-slate-500">預けられるモンスターがいません。</div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                {hunter.recruitedMonsters
                  .filter(m => !trainingMap.has(m.id))
                  .map(m => {
                    const isMax = m.level >= MONSTER_MAX_LEVEL;
                    const cantAfford = hunter.gold < TRAINING_COST_GOLD;
                    return (
                      <div key={m.id} className="p-3 rounded-xl bg-slate-950 border border-slate-800 flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2.5 min-w-0">
                          <VisualBadge
                            type="monster"
                            name={m.name}
                            element={m.element}
                            rarity={m.rarity}
                            iconSymbol={m.iconSymbol}
                            size="sm"
                          />
                          <div className="min-w-0">
                            <div className="text-xs font-bold text-slate-100 truncate">{m.name}</div>
                            <div className="text-[10px] font-mono text-slate-400">
                              Lv.{m.level}/{MONSTER_MAX_LEVEL}
                            </div>
                          </div>
                        </div>

                        <button
                          type="button"
                          disabled={isMax || cantAfford}
                          onClick={() => handleDepositTraining(m)}
                          className="px-2.5 py-1.5 rounded-lg bg-emerald-500/20 hover:bg-emerald-500/30 border border-emerald-400/50 disabled:opacity-35 text-emerald-200 text-[11px] font-bold shrink-0"
                        >
                          {isMax ? 'MAX' : `預ける ${TRAINING_COST_GOLD}G`}
                        </button>
                      </div>
                    );
                  })}
              </div>
            )}
          </div>
        </div>
      ) : (
        /* Main Grid (Party / Compendium) */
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
                    Lv.{selectedMonster.level}/{MONSTER_MAX_LEVEL}
                  </span>
                  <span className="text-xs text-slate-400">{selectedMonster.species}</span>
                  {hunter.activePartyIds.includes(selectedMonster.id) && (
                    <span className="text-[10px] px-2 py-0.5 bg-emerald-950/80 border border-emerald-700 text-emerald-300 rounded font-bold">
                      出撃中
                    </span>
                  )}
                  {isSelectedTraining && (
                    <span className="text-[10px] px-2 py-0.5 bg-cyan-950/80 border border-cyan-600 text-cyan-200 rounded font-bold">
                      練習中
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
                      disabled={selectedMonster.level >= MONSTER_MAX_LEVEL || hunter.gold < selectedMonster.level * 180}
                      onClick={() => handleTrainMonster(selectedMonster)}
                      className="py-2 px-3 bg-slate-800 hover:bg-slate-700 disabled:opacity-40 text-amber-300 border border-slate-700 font-bold text-xs rounded-lg transition-colors"
                    >
                      {selectedMonster.level >= MONSTER_MAX_LEVEL
                        ? `最大Lv.${MONSTER_MAX_LEVEL}`
                        : `特訓 (${(selectedMonster.level * 180).toLocaleString()} G)`}
                    </button>

                    {!isSelectedTraining ? (
                      <button
                        disabled={selectedMonster.level >= MONSTER_MAX_LEVEL || hunter.gold < TRAINING_COST_GOLD}
                        onClick={() => handleDepositTraining(selectedMonster)}
                        className="py-2 px-3 bg-emerald-950/70 hover:bg-emerald-900/70 disabled:opacity-40 text-emerald-200 border border-emerald-500/40 font-bold text-xs rounded-lg transition-colors"
                      >
                        練習場へ ({TRAINING_COST_GOLD}G)
                      </button>
                    ) : (
                      <button
                        onClick={() => handleRecallTraining(selectedMonster)}
                        className="py-2 px-3 bg-cyan-950/80 hover:bg-cyan-900/80 text-cyan-200 border border-cyan-500/50 font-bold text-xs rounded-lg transition-colors"
                      >
                        練習場から呼戻
                      </button>
                    )}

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
                  const inTraining = trainingMap.has(m.id);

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
                            {inTraining && (
                              <span className="text-[9px] px-1 bg-cyan-900 text-cyan-200 rounded font-bold">練習中</span>
                            )}
                            {!isRecruited && viewMode === 'COMPENDIUM' && (
                              <span className="text-[9px] px-1 bg-slate-800 text-slate-400 rounded">未獲得</span>
                            )}
                          </div>
                          <div className="text-[11px] text-slate-400 font-mono">
                            Lv.{m.level}/{MONSTER_MAX_LEVEL} · ATK {m.atk + (m.equippedWeapon?.atk || 0)} · DEF {m.def + (m.equippedArmor?.def || 0)}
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
      )}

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
