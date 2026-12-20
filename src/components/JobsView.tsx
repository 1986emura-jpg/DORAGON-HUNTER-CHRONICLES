import React, { useState } from 'react';
import { Lock, CheckCircle2, Sparkles, Shield, Sword } from 'lucide-react';
import { HunterState, JobDefinition, JobId, JobTier } from '../types/game';
import {
  JOBS_DATABASE,
  getEffectiveHunterStats,
  getJobById,
  isJobUnlocked,
} from '../data/jobsData';
import { sound } from '../utils/audio';

interface JobsViewProps {
  hunter: HunterState;
  onUpdateHunter: (updated: Partial<HunterState>) => void;
}

const TIER_META: Record<JobTier, { label: string; badge: string }> = {
  BASIC: { label: '基本職 (6種)', badge: 'bg-slate-800 text-slate-200 border-slate-600' },
  ADVANCED: { label: '上級職 (7種 · 基本職HR40)', badge: 'bg-amber-950/60 text-amber-300 border-amber-500/60' },
  SPECIAL: { label: '特級職 (9種 · 上級職HR80)', badge: 'bg-fuchsia-950/60 text-fuchsia-200 border-fuchsia-400/70' },
};

export const JobsView: React.FC<JobsViewProps> = ({ hunter, onUpdateHunter }) => {
  const [tierFilter, setTierFilter] = useState<'ALL' | JobTier>('ALL');
  const [toast, setToast] = useState<string | null>(null);

  const jobHrs = hunter.jobHrs || {};
  const activeJob = getJobById(hunter.currentJobId);
  const eff = getEffectiveHunterStats(hunter);
  const h = eff.hidden;

  const notify = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(prev => (prev === msg ? null : prev)), 3500);
  };

  const handleSelectJob = (job: JobDefinition) => {
    if (!isJobUnlocked(job, jobHrs)) {
      sound.playClick();
      notify(`「${job.name}」の転職条件をまだ満たしていません。`);
      return;
    }
    sound.playFanfare();
    const nextJobHrs = { ...jobHrs, [job.id]: jobHrs[job.id] || 1 };
    onUpdateHunter({
      currentJobId: job.id,
      jobHrs: nextJobHrs,
      ...(job.dualWield ? {} : { subWeapon: null }),
    });
    notify(`職業を「${job.name}（${job.tierLabel}）」に変更しました！`);
  };

  const renderRequirementText = (job: JobDefinition) => {
    if (!job.requiredJobs || job.requiredJobs.length === 0) return '最初から転職可能';
    const joiner = job.requireMode === 'ALL' ? ' かつ ' : ' または ';
    return job.requiredJobs
      .map(req => {
        const reqJob = getJobById(req.jobId);
        const cur = jobHrs[req.jobId] || 1;
        return `${reqJob.name} HR${req.hr}（現在${cur}）`;
      })
      .join(joiner);
  };

  const tiersToShow: JobTier[] = tierFilter === 'ALL' ? ['BASIC', 'ADVANCED', 'SPECIAL'] : [tierFilter];

  return (
    <div className="w-full max-w-7xl mx-auto px-4 py-6 space-y-5">
      {/* Top Horizontal Header & Active Job Summary */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow-xl flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex items-center gap-4 min-w-0">
          <div className={`w-14 h-14 rounded-2xl bg-gradient-to-br border flex items-center justify-center shrink-0 ${activeJob.colorClass}`}>
            <span className="material-symbols-outlined text-3xl">{activeJob.iconSymbol}</span>
          </div>
          <div className="min-w-0 space-y-1">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-slate-800 border border-slate-700 text-amber-300">
                {activeJob.tierLabel}
              </span>
              <h1 className="text-xl font-black text-slate-100 font-serif">{activeJob.name}</h1>
              <span className="text-xs font-mono text-cyan-300 font-bold">
                職業HR {jobHrs[activeJob.id] || 1}
              </span>
              {activeJob.dualWield && (
                <span className="text-[10px] font-black px-2 py-0.5 rounded bg-amber-400 text-slate-950">
                  二刀流可能
                </span>
              )}
            </div>
            <p className="text-xs text-slate-300">{activeJob.traitName}：{activeJob.traitDescription}</p>
          </div>
        </div>

        {/* Effective Stats Horizontal Strip */}
        <div className="flex items-center gap-2 overflow-x-auto pb-1 shrink-0 font-mono text-xs">
          {[
            { label: 'ATK', val: eff.atk, cls: 'text-red-400' },
            { label: 'DEF', val: eff.def, cls: 'text-cyan-400' },
            { label: 'SPD', val: eff.spd, cls: 'text-emerald-400' },
            { label: 'HP', val: eff.maxHp, cls: 'text-lime-300' },
            { label: 'MP', val: eff.maxMp, cls: 'text-blue-300' },
          ].map(s => (
            <div key={s.label} className="px-3 py-2 bg-slate-950 border border-slate-800 rounded-xl text-center min-w-[68px]">
              <div className="text-[10px] text-slate-500">{s.label}</div>
              <div className={`text-sm font-black tabular-nums ${s.cls}`}>{s.val}</div>
            </div>
          ))}
        </div>
      </div>

      {toast && (
        <div className="p-3 bg-emerald-950/70 border border-emerald-500/60 text-emerald-200 text-xs font-bold rounded-xl text-center">
          {toast}
        </div>
      )}

      {/* Hidden Stats (裏ステータス & 個体値補正) Horizontal Strip */}
      <div className="bg-gradient-to-r from-indigo-950/60 via-slate-900 to-purple-950/60 border border-indigo-500/40 rounded-2xl p-4 shadow-lg space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-sm font-bold text-indigo-200">
            <Sparkles className="w-4 h-4 text-amber-300" />
            <span>裏ステータス解析（個体値補正・職業特性）</span>
          </div>
          <div className="flex items-center gap-2 text-xs font-mono">
            <span className="px-2 py-0.5 rounded bg-slate-950 border border-amber-400/60 text-amber-300 font-black">
              個体値ランク {h.ivGrade}
            </span>
            <span className="text-slate-300">合計 {h.ivTotal}/64</span>
          </div>
        </div>

        <div className="flex items-stretch gap-2.5 overflow-x-auto pb-1 font-mono text-xs">
          {[
            { label: '会心率', val: `${h.critRate}%`, cls: 'text-amber-300' },
            { label: '会心倍率', val: `${h.critDamage}%`, cls: 'text-orange-300' },
            { label: '回避率', val: `${h.evasion}%`, cls: 'text-emerald-300' },
            { label: '呪文威力', val: `${h.spellPower}%`, cls: 'text-purple-300' },
            { label: '回復魔力', val: `${h.healPower}%`, cls: 'text-lime-300' },
            { label: '異常付与', val: `${h.statusInflict}%`, cls: 'text-fuchsia-300' },
            { label: '異常耐性', val: `${h.statusResist}%`, cls: 'text-cyan-300' },
            { label: '被ダメ軽減', val: `${h.damageCut}%`, cls: 'text-sky-300' },
            { label: '反撃率', val: `${h.counterRate}%`, cls: 'text-rose-300' },
            { label: '2回行動率', val: `${h.doubleAction}%`, cls: 'text-yellow-300' },
            { label: '毎T MP回復', val: `+${h.mpRegen}`, cls: 'text-blue-300' },
            { label: 'ドロップ運', val: `${h.dropLuck}%`, cls: 'text-amber-200' },
          ].map(item => (
            <div
              key={item.label}
              className="min-w-[96px] shrink-0 px-3 py-2 rounded-xl bg-slate-950/90 border border-slate-800 text-center"
            >
              <div className="text-[10px] text-slate-400">{item.label}</div>
              <div className={`text-sm font-black tabular-nums mt-0.5 ${item.cls}`}>{item.val}</div>
            </div>
          ))}
        </div>
      </div>

      {/* Tier Filter */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1 text-xs font-bold">
        {[
          { id: 'ALL', label: `全職業 (${JOBS_DATABASE.length})` },
          { id: 'BASIC', label: '基本職 (6)' },
          { id: 'ADVANCED', label: '上級職 (7)' },
          { id: 'SPECIAL', label: '特級職 (9)' },
        ].map(f => (
          <button
            key={f.id}
            onClick={() => { sound.playClick(); setTierFilter(f.id as any); }}
            className={`px-4 py-2 rounded-lg border whitespace-nowrap transition-colors ${
              tierFilter === f.id
                ? 'bg-amber-400 text-slate-950 border-amber-300'
                : 'bg-slate-900 text-slate-300 border-slate-800 hover:border-slate-700'
            }`}
          >
            {f.label}
          </button>
        ))}
      </div>

      {/* Horizontal Job Carousels per Tier */}
      <div className="space-y-6">
        {tiersToShow.map(tier => {
          const jobs = JOBS_DATABASE.filter(j => j.tier === tier);
          return (
            <section key={tier} className="space-y-3">
              <div className="flex items-center gap-2">
                <span className={`text-xs font-bold px-2.5 py-1 rounded-lg border ${TIER_META[tier].badge}`}>
                  {TIER_META[tier].label}
                </span>
                <span className="text-[11px] text-slate-500">← 横にスクロール →</span>
              </div>

              <div className="flex flex-row gap-3.5 overflow-x-auto pb-3 snap-x">
                {jobs.map(job => {
                  const unlocked = isJobUnlocked(job, jobHrs);
                  const isActive = activeJob.id === job.id;
                  const myHr = jobHrs[job.id] || 1;
                  return (
                    <div
                      key={job.id}
                      className={`w-[270px] shrink-0 snap-start rounded-2xl p-4 border bg-gradient-to-br flex flex-col justify-between gap-3 transition-all ${
                        isActive
                          ? `${job.colorClass} ring-2 ring-amber-400 shadow-xl`
                          : unlocked
                          ? `${job.colorClass} opacity-95 hover:opacity-100`
                          : 'from-slate-900 to-slate-950 border-slate-800 opacity-75'
                      }`}
                    >
                      <div className="space-y-2">
                        <div className="flex items-start justify-between gap-2">
                          <div className="flex items-center gap-2.5 min-w-0">
                            <div className="w-10 h-10 rounded-xl bg-slate-950/70 border border-white/10 flex items-center justify-center shrink-0">
                              <span className="material-symbols-outlined text-2xl">{job.iconSymbol}</span>
                            </div>
                            <div className="min-w-0">
                              <h3 className="text-sm font-black text-slate-100 truncate">{job.name}</h3>
                              <div className="text-[10px] text-slate-300 truncate">{job.roleLabel}</div>
                            </div>
                          </div>
                          <span className="text-[10px] font-mono font-bold px-1.5 py-0.5 rounded bg-slate-950/80 border border-slate-700 text-cyan-300 shrink-0">
                            HR{myHr}
                          </span>
                        </div>

                        <p className="text-[11px] text-slate-200 leading-relaxed min-h-[34px]">
                          {job.description}
                        </p>

                        {/* Growth Rates Mini Bar */}
                        <div className="grid grid-cols-5 gap-1 text-[9px] font-mono text-center bg-slate-950/70 border border-slate-800 rounded-lg p-1.5">
                          <div><div className="text-slate-500">攻</div><div className="text-red-300 font-bold">+{job.growth.atk}</div></div>
                          <div><div className="text-slate-500">防</div><div className="text-cyan-300 font-bold">+{job.growth.def}</div></div>
                          <div><div className="text-slate-500">速</div><div className="text-emerald-300 font-bold">+{job.growth.spd}</div></div>
                          <div><div className="text-slate-500">HP</div><div className="text-lime-300 font-bold">+{job.growth.hp}</div></div>
                          <div><div className="text-slate-500">MP</div><div className="text-blue-300 font-bold">+{job.growth.mp}</div></div>
                        </div>

                        <div className="text-[10px] text-amber-200/90 flex items-center gap-1">
                          {job.dualWield ? <Sword className="w-3 h-3 shrink-0" /> : <Shield className="w-3 h-3 shrink-0" />}
                          <span className="truncate">{job.traitName}</span>
                        </div>

                        {job.tier !== 'BASIC' && (
                          <div className="text-[10px] text-slate-400 leading-snug bg-slate-950/60 rounded-lg p-1.5 border border-slate-800/80">
                            条件: {renderRequirementText(job)}
                          </div>
                        )}
                      </div>

                      <button
                        type="button"
                        onClick={() => handleSelectJob(job)}
                        disabled={!unlocked && !isActive}
                        className={`w-full py-2 rounded-xl text-xs font-black flex items-center justify-center gap-1.5 transition-colors ${
                          isActive
                            ? 'bg-emerald-500/20 border border-emerald-400 text-emerald-300'
                            : unlocked
                            ? 'bg-amber-400 hover:bg-amber-300 text-slate-950 shadow'
                            : 'bg-slate-800 border border-slate-700 text-slate-500 cursor-not-allowed'
                        }`}
                      >
                        {isActive ? (
                          <>
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            <span>現在の職業</span>
                          </>
                        ) : unlocked ? (
                          <span>この職業に転職する</span>
                        ) : (
                          <>
                            <Lock className="w-3.5 h-3.5" />
                            <span>未解放</span>
                          </>
                        )}
                      </button>
                    </div>
                  );
                })}
              </div>
            </section>
          );
        })}
      </div>
    </div>
  );
};
