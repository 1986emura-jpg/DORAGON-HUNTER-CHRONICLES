import React, { useState } from 'react';
import { Award, CalendarCheck, GraduationCap, X, CheckCircle2, Swords, Lock } from 'lucide-react';
import { HunterState } from '../types/game';
import {
  ACHIEVEMENTS_LIST,
  CUMULATIVE_LOGIN_MILESTONES,
  HR_EXAMS,
  HrExamDef,
} from '../data/extraSystemsData';
import { GoldCoinIcon, DragonGemIcon } from './CurrencyHud';
import { sound } from '../utils/audio';

interface ChronicleModalProps {
  open: boolean;
  onClose: () => void;
  hunter: HunterState;
  onUpdateHunter: (updated: Partial<HunterState>) => void;
  onStartHrExam: (exam: HrExamDef) => void;
  initialTab?: 'ACHIEVEMENTS' | 'LOGIN' | 'EXAMS';
}

export const ChronicleModal: React.FC<ChronicleModalProps> = ({
  open,
  onClose,
  hunter,
  onUpdateHunter,
  onStartHrExam,
  initialTab = 'ACHIEVEMENTS',
}) => {
  const [tab, setTab] = useState<'ACHIEVEMENTS' | 'LOGIN' | 'EXAMS'>(initialTab);
  const [notice, setNotice] = useState<string | null>(null);

  if (!open) return null;

  const claimedAch = hunter.claimedAchievementIds || [];
  const claimedDays = hunter.claimedTotalLoginDays || [];
  const totalDays = Math.max(1, hunter.totalLoginDays || hunter.loginStreak || 1);
  const clearedExams = hunter.hrExamsCleared || [];

  const claimableAchCount = ACHIEVEMENTS_LIST.filter(
    a => !claimedAch.includes(a.id) && a.progressFn(hunter) >= a.target
  ).length;
  const claimableLoginCount = CUMULATIVE_LOGIN_MILESTONES.filter(
    m => !claimedDays.includes(m.days) && totalDays >= m.days
  ).length;

  const showToast = (msg: string) => {
    setNotice(msg);
    window.setTimeout(() => setNotice(prev => (prev === msg ? null : prev)), 3500);
  };

  const handleClaimAchievement = (id: string) => {
    const def = ACHIEVEMENTS_LIST.find(a => a.id === id);
    if (!def || claimedAch.includes(id)) return;
    if (def.progressFn(hunter) < def.target) return;
    sound.playFanfare();
    onUpdateHunter({
      gold: hunter.gold + def.rewardGold,
      gems: hunter.gems + def.rewardGems,
      claimedAchievementIds: [...claimedAch, id],
    });
    showToast(`実績「${def.title}」の報酬（${def.rewardGold.toLocaleString()}G / ${def.rewardGems}竜晶石）を受取！`);
  };

  const handleClaimLoginMilestone = (days: number) => {
    const m = CUMULATIVE_LOGIN_MILESTONES.find(x => x.days === days);
    if (!m || claimedDays.includes(days) || totalDays < days) return;
    sound.playFanfare();
    const nextAuras = new Set(hunter.unlockedAuraIds || []);
    if (m.bonusAuraId) nextAuras.add(m.bonusAuraId);
    onUpdateHunter({
      gold: hunter.gold + m.rewardGold,
      gems: hunter.gems + m.rewardGems,
      claimedTotalLoginDays: [...claimedDays, days],
      unlockedAuraIds: Array.from(nextAuras),
      ...(m.bonusAuraId && !hunter.activeAuraId ? { activeAuraId: m.bonusAuraId } : {}),
    });
    showToast(`累計${days}日ボーナス受取！ ${m.rewardGold.toLocaleString()}G + ${m.rewardGems}竜晶石${m.note ? `（${m.note}）` : ''}`);
  };

  return (
    <div className="fixed inset-0 z-[120] bg-black/80 backdrop-blur-sm flex items-center justify-center p-3 sm:p-6">
      <div className="w-full max-w-4xl max-h-[88vh] rounded-2xl bg-[#0e0d0b] border border-[#c9a44c]/60 shadow-2xl flex flex-col overflow-hidden">
        {/* Header */}
        <div className="px-5 py-4 border-b border-[#c9a44c]/25 flex items-center justify-between gap-3 bg-gradient-to-r from-[#231b0d] to-[#110f0d]">
          <div>
            <div className="text-[10px] font-bold tracking-[0.22em] text-[#dfbc67]">HUNTER CHRONICLE</div>
            <h2 className="text-lg sm:text-xl font-black font-serif royal-text-gold">実績・累計ログイン・昇格試験</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-9 h-9 rounded-lg bg-stone-900 border border-stone-700 text-stone-300 hover:text-white flex items-center justify-center"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Tabs */}
        <div className="grid grid-cols-3 gap-2 p-3 bg-black/50 border-b border-stone-800 text-xs font-bold">
          <button
            type="button"
            onClick={() => { sound.playClick(); setTab('ACHIEVEMENTS'); }}
            className={`py-2.5 rounded-xl flex items-center justify-center gap-1.5 transition-all ${
              tab === 'ACHIEVEMENTS' ? 'bg-amber-400 text-stone-950' : 'bg-stone-900 text-stone-300 hover:bg-stone-800'
            }`}
          >
            <Award className="w-4 h-4" />
            <span>実績図鑑{claimableAchCount > 0 ? ` (${claimableAchCount})` : ''}</span>
          </button>
          <button
            type="button"
            onClick={() => { sound.playClick(); setTab('LOGIN'); }}
            className={`py-2.5 rounded-xl flex items-center justify-center gap-1.5 transition-all ${
              tab === 'LOGIN' ? 'bg-emerald-400 text-stone-950' : 'bg-stone-900 text-stone-300 hover:bg-stone-800'
            }`}
          >
            <CalendarCheck className="w-4 h-4" />
            <span>累計ログイン{claimableLoginCount > 0 ? ` (${claimableLoginCount})` : ''}</span>
          </button>
          <button
            type="button"
            onClick={() => { sound.playClick(); setTab('EXAMS'); }}
            className={`py-2.5 rounded-xl flex items-center justify-center gap-1.5 transition-all ${
              tab === 'EXAMS' ? 'bg-cyan-400 text-stone-950' : 'bg-stone-900 text-stone-300 hover:bg-stone-800'
            }`}
          >
            <GraduationCap className="w-4 h-4" />
            <span>HR昇格試験</span>
          </button>
        </div>

        {notice && (
          <div className="mx-4 mt-3 p-2.5 rounded-xl bg-emerald-950/80 border border-emerald-500/60 text-emerald-200 text-xs font-bold text-center">
            {notice}
          </div>
        )}

        {/* Body */}
        <div className="p-4 overflow-y-auto flex-1 space-y-3">
          {tab === 'ACHIEVEMENTS' && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {ACHIEVEMENTS_LIST.map(a => {
                const prog = a.progressFn(hunter);
                const pct = Math.min(100, Math.round((prog / a.target) * 100));
                const done = prog >= a.target;
                const claimed = claimedAch.includes(a.id);
                return (
                  <div
                    key={a.id}
                    className={`rounded-xl p-3.5 border flex flex-col justify-between gap-2.5 ${
                      claimed
                        ? 'bg-stone-950/60 border-stone-800 opacity-70'
                        : done
                        ? 'bg-amber-950/30 border-amber-400/70'
                        : 'bg-slate-900/70 border-slate-800'
                    }`}
                  >
                    <div className="space-y-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-sm font-black text-white">{a.title}</span>
                        {claimed ? (
                          <span className="text-[10px] font-bold text-emerald-400 flex items-center gap-1">
                            <CheckCircle2 className="w-3.5 h-3.5" /> 受取済
                          </span>
                        ) : (
                          <span className="text-[10px] font-mono text-amber-300">{Math.min(prog, a.target)}/{a.target}</span>
                        )}
                      </div>
                      <p className="text-[11px] text-stone-400">{a.description}</p>
                      <div className="h-1.5 rounded-full bg-stone-950 overflow-hidden">
                        <div className="h-full bg-gradient-to-r from-amber-500 to-yellow-300" style={{ width: `${pct}%` }} />
                      </div>
                    </div>
                    <div className="flex items-center justify-between gap-2 text-[11px] font-mono pt-1 border-t border-white/5">
                      <div className="flex items-center gap-2">
                        <span className="text-amber-300 flex items-center gap-0.5"><GoldCoinIcon className="w-3 h-3" />{a.rewardGold.toLocaleString()}</span>
                        <span className="text-cyan-300 flex items-center gap-0.5"><DragonGemIcon className="w-3 h-3" />{a.rewardGems}</span>
                      </div>
                      {!claimed && (
                        <button
                          type="button"
                          disabled={!done}
                          onClick={() => handleClaimAchievement(a.id)}
                          className={`px-3 py-1 rounded-lg text-[11px] font-black ${
                            done ? 'bg-amber-400 hover:bg-amber-300 text-stone-950' : 'bg-stone-800 text-stone-500 cursor-not-allowed'
                          }`}
                        >
                          {done ? '受取' : '未達成'}
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {tab === 'LOGIN' && (
            <div className="space-y-4">
              <div className="rounded-xl p-4 bg-emerald-950/30 border border-emerald-500/40 flex items-center justify-between">
                <div>
                  <div className="text-xs text-emerald-300 font-bold">あなたの累計ログイン日数</div>
                  <div className="text-2xl font-black font-mono text-white">{totalDays} <span className="text-sm text-stone-400">日目</span></div>
                </div>
                <div className="text-right text-[11px] text-stone-300">
                  連続記録: <strong className="text-amber-300">{hunter.loginStreak || 1}日</strong>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {CUMULATIVE_LOGIN_MILESTONES.map(m => {
                  const unlocked = totalDays >= m.days;
                  const claimed = claimedDays.includes(m.days);
                  return (
                    <div
                      key={m.days}
                      className={`rounded-xl p-4 border flex flex-col justify-between gap-3 ${
                        claimed
                          ? 'bg-stone-950/60 border-stone-800 opacity-70'
                          : unlocked
                          ? 'bg-emerald-950/35 border-emerald-400/70'
                          : 'bg-slate-900 border-slate-800'
                      }`}
                    >
                      <div className="space-y-1">
                        <div className="text-xs font-mono font-black text-emerald-300">累計 {m.days}日目</div>
                        <div className="text-sm font-black text-white">{m.title}</div>
                        <div className="text-xs font-mono text-amber-300">
                          {m.rewardGold.toLocaleString()} G + {m.rewardGems.toLocaleString()} 竜晶石
                        </div>
                        {m.note && <div className="text-[10px] font-bold text-indigo-300">{m.note}</div>}
                      </div>
                      <button
                        type="button"
                        disabled={!unlocked || claimed}
                        onClick={() => handleClaimLoginMilestone(m.days)}
                        className={`w-full py-2 rounded-lg text-xs font-black ${
                          claimed
                            ? 'bg-stone-800 text-emerald-400 cursor-default'
                            : unlocked
                            ? 'bg-emerald-400 hover:bg-emerald-300 text-stone-950'
                            : 'bg-stone-800 text-stone-500 cursor-not-allowed'
                        }`}
                      >
                        {claimed ? '受取済' : unlocked ? '報酬を受け取る' : `あと ${m.days - totalDays}日`}
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {tab === 'EXAMS' && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {HR_EXAMS.map(exam => {
                const unlocked = (hunter.hr || 1) >= exam.hrReq;
                const cleared = clearedExams.includes(exam.hrReq);
                return (
                  <div
                    key={exam.hrReq}
                    className={`rounded-xl p-4 border flex flex-col justify-between gap-3 ${
                      cleared
                        ? 'bg-cyan-950/25 border-cyan-500/50'
                        : unlocked
                        ? 'bg-slate-900 border-amber-400/60'
                        : 'bg-stone-950/70 border-stone-800 opacity-70'
                    }`}
                  >
                    <div className="space-y-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-mono font-black px-2 py-0.5 rounded bg-cyan-500/20 text-cyan-200 border border-cyan-400/40">
                          HR {exam.hrReq} 試験
                        </span>
                        {cleared && (
                          <span className="text-[10px] font-bold text-emerald-300 flex items-center gap-1">
                            <CheckCircle2 className="w-3.5 h-3.5" /> 合格済
                          </span>
                        )}
                      </div>
                      <div className="text-sm font-black text-white">{exam.title}：{exam.bossName}</div>
                      <div className="text-[11px] font-mono text-stone-400">
                        HP {exam.hp.toLocaleString()} · ATK {exam.atk.toLocaleString()} · DEF {exam.def.toLocaleString()}
                      </div>
                      <div className="text-[11px] font-bold text-amber-300">{exam.rewardNote}</div>
                    </div>
                    <button
                      type="button"
                      disabled={!unlocked}
                      onClick={() => {
                        sound.playSlash(true);
                        onClose();
                        onStartHrExam(exam);
                      }}
                      className={`w-full py-2 rounded-xl text-xs font-black flex items-center justify-center gap-1.5 ${
                        !unlocked
                          ? 'bg-stone-800 text-stone-500 cursor-not-allowed'
                          : cleared
                          ? 'bg-cyan-900/60 hover:bg-cyan-800 border border-cyan-400/60 text-cyan-100'
                          : 'bg-gradient-to-r from-cyan-500 to-amber-400 hover:from-cyan-400 hover:to-amber-300 text-stone-950'
                      }`}
                    >
                      {unlocked ? <Swords className="w-4 h-4" /> : <Lock className="w-4 h-4" />}
                      <span>{unlocked ? (cleared ? '再挑戦する' : '昇格試験に挑戦！') : `HR ${exam.hrReq} で解放`}</span>
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
