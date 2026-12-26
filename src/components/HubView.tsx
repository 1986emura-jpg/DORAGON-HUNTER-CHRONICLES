import React, { useState } from 'react';
import {
  Compass,
  Sparkles,
  ChevronRight,
  CheckCircle2,
  Search,
  Gift,
  Radio,
} from 'lucide-react';
import { Quest, Monster, HunterState, ChatMessage } from '../types/game';
import { VisualBadge } from './VisualBadge';
import { ExpBar } from './ExpBar';
import { getTitleById } from '../data/titlesData';
import { sound } from '../utils/audio';

interface HubViewProps {
  hunter: HunterState;
  quests: Quest[];
  monsters: Monster[];
  onlineMessages?: ChatMessage[];
  onlineCount: number;
  wsConnected?: boolean;
  onSendChatMessage?: (text: string, id?: string) => ChatMessage;
  onStartQuest: (quest: Quest) => void;
  onOpenGacha: () => void;
  onOpenForge: () => void;
  onOpenMaterials: () => void;
  onOpenLoginBonus?: () => void;
  onOpenUniqueSkills?: () => void;
  onOpenTitles?: () => void;
}

type QuestFilter = 'ALL' | 'NOVICE' | 'LOW' | 'HIGH' | 'MASTER' | 'ELDER_RAID';

export const HubView: React.FC<HubViewProps> = ({
  hunter,
  quests,
  monsters,
  onlineCount,
  onStartQuest,
  onOpenGacha,
  onOpenForge,
  onOpenMaterials,
  onOpenLoginBonus,
  onOpenUniqueSkills,
  onOpenTitles,
}) => {
  const [filterRank, setFilterRank] = useState<QuestFilter>('ALL');
  const [onlyUncleared, setOnlyUncleared] = useState<boolean>(false);
  const [searchQuery, setSearchQuery] = useState<string>('');

  const filteredQuests = quests.filter(q => {
    if (filterRank !== 'ALL') {
      if (filterRank === 'ELDER_RAID') {
        if (q.rank !== 'ELDER_RAID' && q.rank !== 'GOD_RAID') return false;
      } else if (q.rank !== filterRank) {
        return false;
      }
    }
    const isCleared = hunter.clearedQuestIds.includes(q.id);
    if (onlyUncleared && isCleared) return false;
    if (searchQuery.trim()) {
      const qLower = searchQuery.toLowerCase();
      const matchName = q.targetMonsterName.toLowerCase().includes(qLower);
      const matchEnv = q.environment.toLowerCase().includes(qLower);
      const matchTitle = q.title.toLowerCase().includes(qLower);
      if (!matchName && !matchEnv && !matchTitle) return false;
    }
    return true;
  });

  const rankCounts = {
    ALL: quests.length,
    NOVICE: quests.filter(q => q.rank === 'NOVICE').length,
    LOW: quests.filter(q => q.rank === 'LOW').length,
    HIGH: quests.filter(q => q.rank === 'HIGH').length,
    MASTER: quests.filter(q => q.rank === 'MASTER').length,
    ELDER_RAID: quests.filter(q => q.rank === 'ELDER_RAID' || q.rank === 'GOD_RAID').length,
  };

  return (
    <div className="w-full max-w-6xl mx-auto px-4 py-6 space-y-6">
      {/* Hero Banner */}
      <div className="relative rounded-2xl overflow-hidden border border-slate-800 bg-gradient-to-r from-slate-950 via-slate-900 to-slate-950 p-6 sm:p-7 shadow-2xl">
        <div className="absolute top-0 right-0 w-96 h-96 bg-amber-500/5 rounded-full blur-3xl pointer-events-none" />
        <div className="relative z-10 flex flex-col md:flex-row md:items-end justify-between gap-6">
          <div className="space-y-2 max-w-2xl">
            <div className="flex items-center gap-2 text-xs text-amber-400 font-mono">
              <span className="flex items-center gap-1.5 text-emerald-400 font-semibold">
                <Radio className="w-3.5 h-3.5" />
                <span>オンライン接続中 · {onlineCount}名</span>
              </span>
              <span>·</span>
              <span>竜都アステリア中央集会所</span>
            </div>

            <h1 className="text-2xl sm:text-3xl font-black text-slate-100 tracking-tight font-serif">
              竜都ギルド中央酒場 · クエスト掲示板
            </h1>

            <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
              全225種以上の討伐クエスト（終焉覇竜オメガクロニクル降臨）、全300種超の魔物、固有スキル200種、追加素材50種とドロップ逆引き図鑑を搭載。周回チャットは右上のメニューから開けます。
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              onClick={() => { sound.playClick(); onOpenGacha(); }}
              className="px-4 py-2.5 text-xs font-bold bg-gradient-to-r from-amber-400 to-amber-500 hover:from-amber-300 hover:to-amber-400 text-slate-950 rounded-lg flex items-center gap-1.5 shadow-md"
            >
              <Sparkles className="w-4 h-4" />
              <span>秘宝召喚</span>
            </button>

            <button
              onClick={() => { sound.playClick(); onOpenForge(); }}
              className="px-4 py-2.5 text-xs font-medium bg-slate-800 hover:bg-slate-700 text-slate-100 rounded-lg border border-slate-700 transition-colors"
            >
              武具工房
            </button>

            <button
              onClick={() => { sound.playClick(); onOpenMaterials(); }}
              className="px-4 py-2.5 text-xs font-medium bg-slate-800 hover:bg-slate-700 text-slate-100 rounded-lg border border-slate-700 transition-colors"
            >
              素材倉庫
            </button>

            {onOpenLoginBonus && (
              <button
                onClick={() => { sound.playClick(); onOpenLoginBonus(); }}
                className="px-4 py-2.5 text-xs font-bold bg-amber-500/20 hover:bg-amber-500/30 text-amber-300 rounded-lg border border-amber-500/40 flex items-center gap-1.5 transition-colors"
              >
                <Gift className="w-4 h-4 text-amber-400" />
                <span>ボーナス</span>
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Hunter Profile Card */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 sm:p-5 shadow-xl space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-amber-500/30 to-slate-900 border border-amber-500/40 flex items-center justify-center font-serif font-black text-amber-300 text-base">
              Lv.{hunter.level}
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <span className="font-black text-slate-100 text-sm">{hunter.name}</span>
                <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-slate-800 text-amber-400 border border-slate-700">
                  HR {hunter.hr}
                </span>
                {(() => {
                  const title = getTitleById(hunter.equippedTitleId);
                  return (
                    <button
                      type="button"
                      onClick={() => {
                        if (onOpenTitles) {
                          sound.playClick();
                          onOpenTitles();
                        }
                      }}
                      className={`text-[10px] px-2 py-0.5 rounded border flex items-center gap-1 font-bold transition-colors ${
                        title
                          ? title.rarity === 'MYTHIC'
                            ? 'rarity-inf-badge'
                            : 'bg-amber-950/70 border-amber-400/50 text-amber-200 hover:border-amber-300'
                          : 'bg-slate-950 border-slate-700 text-slate-400 hover:text-amber-200 hover:border-amber-500/40'
                      }`}
                    >
                      <span className="material-symbols-outlined text-xs">military_tech</span>
                      <span>{title ? title.name : '称号設定'}</span>
                    </button>
                  );
                })()}
                <span className="text-[10px] text-slate-400">
                  討伐済: {hunter.clearedQuestIds.length}クエスト
                </span>
              </div>
              <div className="text-[11px] text-slate-400 font-mono flex flex-wrap items-center gap-3 pt-0.5">
                <span>ATK: <strong className="text-red-400">{hunter.baseAtk + hunter.equippedWeapon.atk}</strong></span>
                <span>DEF: <strong className="text-blue-400">{hunter.baseDef + hunter.equippedArmor.def}</strong></span>
                <span>SPD: <strong className="text-emerald-400">{hunter.baseSpd + hunter.equippedWeapon.spd + hunter.equippedArmor.spd}</strong></span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <VisualBadge
              type="weapon"
              name={hunter.equippedWeapon.name}
              rarity={hunter.equippedWeapon.rarity}
              element={hunter.equippedWeapon.element}
              weaponType={hunter.equippedWeapon.type}
              size="sm"
            />
            <span className="text-xs font-bold text-slate-200">{hunter.equippedWeapon.name}</span>
          </div>
        </div>

        <ExpBar level={hunter.level} exp={hunter.exp} maxExp={hunter.maxExp} />

        {/* Equipped Unique Skill Showcase */}
        <div
          onClick={() => {
            if (onOpenUniqueSkills) {
              sound.playClick();
              onOpenUniqueSkills();
            }
          }}
          className={`rounded-xl p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2 transition-all ${
            onOpenUniqueSkills ? 'cursor-pointer hover:brightness-110' : ''
          } ${
            hunter.equippedUniqueSkill?.rarity === 'INFINITY'
              ? 'rarity-inf-card'
              : 'bg-slate-950/90 border border-slate-800 hover:border-amber-500/40'
          }`}
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <span
              className={`px-2 py-0.5 rounded-full text-[10px] font-black shrink-0 tracking-wider ${
                hunter.equippedUniqueSkill?.rarity === 'INFINITY'
                  ? 'rarity-inf-badge'
                  : hunter.equippedUniqueSkill
                  ? 'bg-fuchsia-600/30 border border-fuchsia-400/60 text-fuchsia-200'
                  : 'bg-slate-800 text-slate-400'
              }`}
            >
              {hunter.equippedUniqueSkill
                ? hunter.equippedUniqueSkill.rarity === 'INFINITY'
                  ? 'INF'
                  : hunter.equippedUniqueSkill.rarity
                : '未装備'}
            </span>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 text-cyan-300 shrink-0" />
                <span className={`text-xs font-black truncate ${
                  hunter.equippedUniqueSkill?.rarity === 'INFINITY' ? 'rarity-inf-text' : 'text-amber-200'
                }`}>
                  固有スキル: {hunter.equippedUniqueSkill ? hunter.equippedUniqueSkill.name : 'アカウント登録でランダム獲得'}
                </span>
              </div>
              {hunter.equippedUniqueSkill && (
                <div className="text-[10px] text-slate-400 font-mono truncate">
                  ATK+{hunter.equippedUniqueSkill.atkBonus} · DEF+{hunter.equippedUniqueSkill.defBonus} · SPD+{hunter.equippedUniqueSkill.spdBonus} · 威力×{hunter.equippedUniqueSkill.damageMult}
                </div>
              )}
            </div>
          </div>
          <span className="text-[10px] font-bold text-cyan-300 shrink-0 flex items-center gap-0.5">
            <span>詳細・変更</span>
            <ChevronRight className="w-3.5 h-3.5" />
          </span>
        </div>
      </div>

      {/* Full-Width Quest Board (chat moved to dedicated 周回チャット menu) */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 sm:p-5 shadow-lg space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Compass className="w-5 h-5 text-amber-400" />
            <h2 className="text-base sm:text-lg font-bold text-slate-100 font-serif">
              討伐依頼掲示板 ({filteredQuests.length}件)
            </h2>
          </div>

          <label className="flex items-center gap-2 text-xs text-slate-300 cursor-pointer select-none">
            <input
              type="checkbox"
              checked={onlyUncleared}
              onChange={e => setOnlyUncleared(e.target.checked)}
              className="rounded border-slate-700 bg-slate-950 text-amber-500 focus:ring-0"
            />
            <span>未クリアのみ</span>
          </label>
        </div>

        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 text-xs border-b border-slate-800/80">
          {[
            { id: 'ALL', label: `全依頼 (${rankCounts.ALL})` },
            { id: 'NOVICE', label: `Rank 1 駆け出し (${rankCounts.NOVICE})` },
            { id: 'LOW', label: `Rank 2-3 下位 (${rankCounts.LOW})` },
            { id: 'HIGH', label: `Rank 4-6 上位 (${rankCounts.HIGH})` },
            { id: 'MASTER', label: `Rank 7-9 マスター (${rankCounts.MASTER})` },
            { id: 'ELDER_RAID', label: `Rank 10-12 神話 (${rankCounts.ELDER_RAID})` },
          ].map(f => (
            <button
              key={f.id}
              onClick={() => { sound.playClick(); setFilterRank(f.id as QuestFilter); }}
              className={`px-3 py-1.5 rounded-lg whitespace-nowrap transition-colors ${
                filterRank === f.id
                  ? 'bg-amber-400 text-slate-950 font-bold'
                  : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800'
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>

        <div className="relative">
          <Search className="w-4 h-4 text-slate-500 absolute left-3 top-2.5 pointer-events-none" />
          <input
            type="text"
            placeholder="魔物名、地域、クエスト名で検索…"
            value={searchQuery}
            onChange={e => setSearchQuery(e.target.value)}
            className="w-full bg-slate-950 border border-slate-800 rounded-lg pl-9 pr-3 py-1.5 text-xs text-slate-200 focus:outline-none focus:border-amber-400"
          />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 max-h-[600px] overflow-y-auto pr-1">
          {filteredQuests.length === 0 ? (
            <div className="col-span-full text-center py-12 text-slate-500 text-xs">
              条件に一致するクエストがありません。
            </div>
          ) : (
            filteredQuests.map(quest => {
              const targetMonster = monsters.find(m => m.id === quest.targetMonsterId);
              const isCleared = hunter.clearedQuestIds.includes(quest.id);
              const isUnderleveled = hunter.hr < quest.recommendedHr;

              return (
                <div
                  key={quest.id}
                  className={`group p-3.5 rounded-xl border transition-all ${
                    isCleared
                      ? 'bg-slate-950/60 border-slate-800/80 hover:border-slate-700'
                      : 'bg-slate-950 border-slate-800 hover:border-amber-500/50 hover:bg-slate-900/60'
                  }`}
                >
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="flex items-start gap-3 flex-1 min-w-0">
                      {targetMonster && (
                        <VisualBadge
                          type="monster"
                          name={targetMonster.name}
                          element={targetMonster.element}
                          rarity={targetMonster.rarity}
                          iconSymbol={targetMonster.iconSymbol}
                          size="md"
                        />
                      )}

                      <div className="space-y-1 min-w-0 flex-1">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="text-[10px] px-1.5 py-0.5 rounded font-mono font-bold bg-slate-800 text-amber-300 border border-slate-700">
                            {quest.rankLabel}
                          </span>
                          <span className="text-xs text-slate-400 font-mono">推奨HR {quest.recommendedHr}</span>
                          {isCleared && (
                            <span className="flex items-center gap-1 text-[10px] text-emerald-400 font-bold bg-emerald-950/70 border border-emerald-800/80 px-1.5 py-0.5 rounded">
                              <CheckCircle2 className="w-3 h-3" />
                              <span>CLEAR</span>
                            </span>
                          )}
                        </div>

                        <h3 className="text-sm font-bold text-slate-100 group-hover:text-amber-300 transition-colors truncate">
                          {quest.title}
                        </h3>

                        <div className="flex items-center gap-2 text-[11px] font-mono text-slate-400">
                          <span className="text-amber-400 font-semibold">{quest.rewardGold.toLocaleString()} G</span>
                          <span>·</span>
                          <span className="text-blue-400">{quest.rewardExp} EXP</span>
                          <span>·</span>
                          <span className="text-cyan-400">{quest.rewardGems} 竜晶石</span>
                        </div>
                      </div>
                    </div>

                    <div className="flex sm:flex-col items-center sm:items-end justify-between gap-1.5 shrink-0">
                      <button
                        onClick={() => onStartQuest(quest)}
                        className="w-full sm:w-auto px-4 py-2 bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 text-slate-950 font-bold text-xs rounded-lg flex items-center justify-center gap-1 shadow transition-all active:scale-95"
                      >
                        <span>出発</span>
                        <ChevronRight className="w-3.5 h-3.5" />
                      </button>
                      {isUnderleveled && (
                        <span className="text-[10px] text-rose-400 font-mono">※推奨HR未満</span>
                      )}
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
};
