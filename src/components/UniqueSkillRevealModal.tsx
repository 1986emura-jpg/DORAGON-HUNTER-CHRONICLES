import React from 'react';
import { Sparkles, X, Shield, Swords, Zap, Heart } from 'lucide-react';
import { Rarity, UniqueSkill } from '../types/game';

interface UniqueSkillRevealModalProps {
  skill: UniqueSkill;
  onClose: () => void;
}

const RARITY_STYLE: Record<Rarity, string> = {
  SUSHI: 'rarity-sushi-badge',
  'INF+': 'rarity-infplus-badge',
  INFINITY: 'rarity-inf-badge',
  EX: 'rarity-ex-badge',
  GXR: 'rarity-gxr-badge',
  ETR: 'rarity-etr-badge',
  ULTIMATE: 'rarity-ultimate-badge',
  UNIVERSE: 'rarity-universe-badge',
  EARTH: 'rarity-earth-badge',
  'GOD+': 'from-amber-300 via-rose-400 to-yellow-200 text-slate-950 border-amber-200',
  GOD: 'from-amber-400 to-yellow-200 text-slate-950 border-amber-300',
  SEC: 'from-cyan-400 to-indigo-400 text-slate-950 border-cyan-200',
  LR: 'from-rose-400 to-orange-400 text-slate-950 border-rose-300',
  UR: 'from-purple-400 to-fuchsia-400 text-slate-950 border-purple-300',
  SSR: 'from-amber-400 to-amber-600 text-slate-950 border-amber-300',
  SR: 'from-violet-400 to-indigo-500 text-white border-violet-300',
  R: 'from-sky-400 to-blue-600 text-white border-sky-300',
  UC: 'from-emerald-400 to-teal-600 text-slate-950 border-emerald-300',
  N: 'from-stone-400 to-stone-600 text-white border-stone-300',
};

export const UniqueSkillRevealModal: React.FC<UniqueSkillRevealModalProps> = ({ skill, onClose }) => {
  const badgeStyle = RARITY_STYLE[skill.rarity] || RARITY_STYLE.N;
  const rarityLabel = skill.rarity === 'INFINITY' ? 'INF' : skill.rarity;

  return (
    <div className="fixed inset-0 z-[155] bg-black/88 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="w-full max-w-md royal-surface rounded-2xl shadow-2xl overflow-hidden animate-fadeIn">
        <div className="flex items-center justify-between px-5 py-4 border-b border-[#c9a44c]/30 bg-[#0b0a08]">
          <div className="flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-[#dfbc67]" />
            <h2 className="text-base font-black text-[#f4e4b5] font-serif">固有スキル授与</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1 text-stone-400 hover:text-stone-100 rounded hover:bg-stone-800/70"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 space-y-5 text-center">
          <div className="text-xs text-stone-300">
            全200種の固有スキル（N〜INF）から、<br />
            運命の1つがあなたのアカウントに宿りました！
          </div>

          <div className={`p-5 rounded-2xl border space-y-3 ${
            skill.rarity === 'INFINITY' ? 'rarity-inf-card' : 'bg-[#0b0907] border-[#d4af57]/55'
          }`}>
            <div className="flex items-center justify-center">
              <span className={`px-3 py-1 rounded-full text-xs font-black tracking-widest ${
                skill.rarity === 'INFINITY' ? badgeStyle : `border bg-gradient-to-r ${badgeStyle}`
              }`}>
                {rarityLabel} ランク
              </span>
            </div>

            <div className="text-2xl font-black font-serif text-[#f8e7b7]">
              {skill.name}
            </div>

            <p className="text-xs text-stone-300 leading-relaxed">
              {skill.description}
            </p>

            <div className="grid grid-cols-2 gap-2 pt-2 text-[11px] font-mono">
              <div className="p-2 rounded-lg bg-stone-950 border border-stone-800 flex items-center justify-center gap-1.5 text-rose-300">
                <Swords className="w-3.5 h-3.5" />
                <span>ATK +{skill.atkBonus}</span>
              </div>
              <div className="p-2 rounded-lg bg-stone-950 border border-stone-800 flex items-center justify-center gap-1.5 text-sky-300">
                <Shield className="w-3.5 h-3.5" />
                <span>DEF +{skill.defBonus}</span>
              </div>
              <div className="p-2 rounded-lg bg-stone-950 border border-stone-800 flex items-center justify-center gap-1.5 text-emerald-300">
                <Zap className="w-3.5 h-3.5" />
                <span>SPD +{skill.spdBonus}</span>
              </div>
              <div className="p-2 rounded-lg bg-stone-950 border border-stone-800 flex items-center justify-center gap-1.5 text-amber-300">
                <Heart className="w-3.5 h-3.5" />
                <span>HP +{skill.hpBonus}</span>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-center gap-2 pt-1 text-[10px] font-mono text-stone-300">
              <span className="px-2 py-0.5 rounded bg-stone-900 border border-stone-700">会心 +{skill.critBonus}%</span>
              <span className="px-2 py-0.5 rounded bg-stone-900 border border-stone-700">ドロップ運 +{skill.dropBonus}%</span>
              <span className="px-2 py-0.5 rounded bg-stone-900 border border-stone-700">威力倍率 ×{skill.damageMult}</span>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="w-full py-3 rounded-xl bg-gradient-to-b from-[#e5c874] to-[#b58d34] hover:from-[#f0d88d] hover:to-[#c59b3e] text-[#141008] font-black text-sm shadow-lg"
          >
            装備して冒険を始める
          </button>
        </div>
      </div>
    </div>
  );
};
