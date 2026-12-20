import React, { useState } from 'react';
import { X, Gift, CheckCircle2, Sparkles, Calendar, Coins, Crown, Flame } from 'lucide-react';
import { HunterState, InventoryItem } from '../types/game';
import { sound } from '../utils/audio';
import dragonGemArt from '../assets/images/dragon_gem_crystal_1797742805467.jpg';

const BonusDragonGemArt: React.FC<{ className?: string }> = ({ className = 'w-10 h-10' }) => {
  const [failed, setFailed] = useState(false);
  if (failed) {
    return (
      <svg viewBox="0 0 48 48" className={className} aria-hidden="true">
        <defs>
          <linearGradient id="bgem_fb" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#cffafe" />
            <stop offset="45%" stopColor="#0ea5e9" />
            <stop offset="100%" stopColor="#1e3a8a" />
          </linearGradient>
        </defs>
        <polygon points="24,3 38,16 32,45 16,45 10,16" fill="url(#bgem_fb)" stroke="#e5c670" strokeWidth="2.2" />
        <polygon points="24,8 32,17 24,40 16,17" fill="#7dd3fc" opacity="0.45" />
      </svg>
    );
  }
  return (
    <div className={`${className} rounded-xl overflow-hidden border border-[#d4af57]/60 bg-[#0d1016] shadow-md shadow-sky-900/40 shrink-0`}>
      <img
        src={dragonGemArt}
        alt="竜晶石"
        referrerPolicy="no-referrer"
        onError={() => setFailed(true)}
        className="w-full h-full object-cover scale-110"
      />
    </div>
  );
};

export interface LoginReward {
  day: number;
  title: string;
  gold: number;
  gems: number;
  items: Array<{ name: string; count: number; type: InventoryItem['type']; description: string }>;
  highlight?: boolean;
}

export const LOGIN_BONUS_SCHEDULE: LoginReward[] = [
  {
    day: 1,
    title: '冒険者の門出',
    gold: 1000,
    gems: 300,
    items: [{ name: '回復薬グレート', count: 5, type: 'HEAL', description: 'HPを120回復する秘伝薬。' }],
  },
  {
    day: 2,
    title: '鍛冶の心得',
    gold: 1500,
    gems: 500,
    items: [
      { name: '武器強化鉱石', count: 15, type: 'UPGRADE_MAT', description: '武器レベルを強化する剛鉱石。' },
      { name: 'スカウトオーブ', count: 5, type: 'BALL', description: '魔物をスカウトする専用玉。' },
    ],
  },
  {
    day: 3,
    title: '堅守の加護',
    gold: 2500,
    gems: 800,
    items: [{ name: '防具強化霊石', count: 15, type: 'UPGRADE_MAT', description: '防具レベルを強化する神秘石。' }],
  },
  {
    day: 4,
    title: '狩人の知恵',
    gold: 3500,
    gems: 1200,
    items: [
      { name: '秘技の奥義書', count: 5, type: 'UPGRADE_MAT', description: '秘技・技の強化書。' },
      { name: '閃光玉', count: 5, type: 'BUFF', description: '魔物を眩惑させる閃光玉。' },
    ],
  },
  {
    day: 5,
    title: '限界突破の輝き',
    gold: 5000,
    gems: 1800,
    highlight: true,
    items: [{ name: '限界突破の虹結晶', count: 3, type: 'LIMIT_MAT', description: '武器・防具・技を凸できる希少素材。' }],
  },
  {
    day: 6,
    title: '神竜の導き',
    gold: 8000,
    gems: 2500,
    highlight: true,
    items: [
      { name: '神竜の覚醒石', count: 2, type: 'LIMIT_MAT', description: '高レア武具を限界突破する覚醒石。' },
      { name: '特級スカウトボール', count: 5, type: 'BALL', description: 'スカウト率を大きく高める上級球。' },
    ],
  },
  {
    day: 7,
    title: '覇王の栄光 (特大報酬)',
    gold: 15000,
    gems: 5000,
    highlight: true,
    items: [
      { name: 'SSR確定召喚チケット', count: 1, type: 'TICKET', description: 'SSR以上の秘宝・武具が確定で排出される召喚札。' },
      { name: '限界突破の虹結晶', count: 5, type: 'LIMIT_MAT', description: '限界突破用の虹結晶。' },
    ],
  },
];

interface LoginBonusModalProps {
  hunter: HunterState;
  onClose: () => void;
  onClaimReward: (reward: LoginReward) => void;
  hasClaimedToday: boolean;
  currentDay: number; // 1 to 7
}

export const LoginBonusModal: React.FC<LoginBonusModalProps> = ({
  onClose,
  onClaimReward,
  hasClaimedToday,
  currentDay,
}) => {
  const activeReward = LOGIN_BONUS_SCHEDULE.find(r => r.day === currentDay) || LOGIN_BONUS_SCHEDULE[0];

  const handleClaim = () => {
    if (hasClaimedToday) return;
    sound.playFanfare();
    onClaimReward(activeReward);
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/85 backdrop-blur-md flex items-center justify-center p-4">
      <div className="bg-slate-900 border border-amber-500/30 rounded-2xl w-full max-w-3xl overflow-hidden shadow-2xl flex flex-col max-h-[92vh] animate-fadeIn">
        {/* Header */}
        <div className="p-4 bg-gradient-to-r from-amber-950/60 via-slate-950 to-amber-950/60 border-b border-amber-500/20 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="p-2 bg-amber-500/20 rounded-xl border border-amber-500/40 text-amber-300">
              <Gift className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-base sm:text-lg font-black text-amber-300 font-serif">
                  特別ログインボーナス
                </h2>
                <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-amber-500/20 text-amber-200 border border-amber-500/40">
                  DAY {currentDay} / 7
                </span>
              </div>
              <p className="text-xs text-slate-400">
                毎日ログインして竜晶石、ゴールド、強化素材、そしてSSR確定チケットをゲット！
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-200 hover:bg-slate-800 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* 7-Day Card Grid */}
        <div className="p-4 sm:p-6 overflow-y-auto space-y-5">
          <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-7 gap-2.5">
            {LOGIN_BONUS_SCHEDULE.map(reward => {
              const isPast = reward.day < currentDay || (reward.day === currentDay && hasClaimedToday);
              const isToday = reward.day === currentDay && !hasClaimedToday;

              return (
                <div
                  key={reward.day}
                  className={`relative rounded-xl p-3 flex flex-col justify-between border transition-all ${
                    isToday
                      ? 'bg-gradient-to-b from-amber-950/80 to-slate-900 border-amber-400 shadow-lg shadow-amber-500/20 ring-2 ring-amber-400/50 scale-[1.03]'
                      : isPast
                      ? 'bg-slate-950/60 border-emerald-900/60 opacity-80'
                      : 'bg-slate-950/80 border-slate-800'
                  }`}
                >
                  {/* Status Tag */}
                  <div className="flex items-center justify-between text-[10px] font-mono mb-2">
                    <span className="font-bold text-slate-400">DAY {reward.day}</span>
                    {isPast && (
                      <span className="flex items-center gap-0.5 text-emerald-400 font-bold">
                        <CheckCircle2 className="w-3 h-3" />
                        <span>済</span>
                      </span>
                    )}
                    {isToday && (
                      <span className="text-amber-300 font-bold">
                        本日
                      </span>
                    )}
                    {!isPast && !isToday && (
                      <span className="text-slate-600">未</span>
                    )}
                  </div>

                  {/* Icon & Rewards */}
                  <div className="flex flex-col items-center text-center py-1.5 space-y-1.5">
                    {reward.day === 7 ? (
                      <div className="w-10 h-10 rounded-xl bg-gradient-to-b from-amber-500/30 to-amber-900/20 border border-amber-400/60 flex items-center justify-center">
                        <Crown className="w-5 h-5 text-amber-300" />
                      </div>
                    ) : reward.day === 6 ? (
                      <div className="w-10 h-10 rounded-xl bg-gradient-to-b from-rose-500/25 to-slate-900 border border-rose-400/50 flex items-center justify-center">
                        <Flame className="w-5 h-5 text-rose-300" />
                      </div>
                    ) : reward.day === 5 ? (
                      <div className="w-10 h-10 rounded-xl bg-gradient-to-b from-cyan-500/25 to-indigo-900/30 border border-cyan-400/50 flex items-center justify-center">
                        <Sparkles className="w-5 h-5 text-cyan-200" />
                      </div>
                    ) : (
                      <BonusDragonGemArt className="w-10 h-10" />
                    )}

                    <div className="text-[11px] font-bold text-slate-200 truncate max-w-full">
                      {reward.title}
                    </div>
                    <div className="inline-flex items-center gap-1 text-[10px] text-sky-200 font-mono font-bold bg-sky-950/60 border border-sky-500/35 px-1.5 py-0.5 rounded">
                      <BonusDragonGemArt className="w-3.5 h-3.5 rounded-[4px]" />
                      <span>+{reward.gems.toLocaleString()}</span>
                    </div>
                    <div className="text-[10px] text-amber-300 font-mono">
                      +{reward.gold.toLocaleString()} G
                    </div>
                    {reward.items.map((item, idx) => (
                      <div key={idx} className="text-[9px] text-slate-400 truncate max-w-full bg-slate-900/80 px-1 py-0.5 rounded border border-slate-800">
                        {item.name} x{item.count}
                      </div>
                    ))}
                  </div>

                  {reward.highlight && (
                    <div className="mt-1 pt-1 border-t border-amber-500/20 text-center">
                      <span className="text-[9px] text-amber-400 font-bold tracking-wider">
                        特大報酬
                      </span>
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          {/* Today's Claim Action Box */}
          <div className="bg-slate-950 rounded-xl p-4 border border-[#d4af57]/30 flex flex-col sm:flex-row items-center justify-between gap-4">
            <div className="space-y-1.5 text-center sm:text-left">
              <div className="flex items-center gap-2 justify-center sm:justify-start">
                <Calendar className="w-4 h-4 text-amber-400" />
                <span className="text-xs font-bold text-slate-200">
                  DAY {currentDay}: 「{activeReward.title}」
                </span>
              </div>
              <div className="text-xs text-slate-400 flex flex-wrap items-center gap-3 justify-center sm:justify-start font-mono">
                <span className="text-sky-200 font-bold flex items-center gap-1.5 bg-sky-950/60 border border-sky-400/40 px-2 py-0.5 rounded-lg">
                  <BonusDragonGemArt className="w-5 h-5 rounded-md" />
                  <span>竜晶石 +{activeReward.gems.toLocaleString()}</span>
                </span>
                <span className="text-amber-300 font-bold flex items-center gap-1">
                  <Coins className="w-3.5 h-3.5" />
                  <span>{activeReward.gold.toLocaleString()} G</span>
                </span>
                {activeReward.items.map((it, idx) => (
                  <span key={idx} className="text-slate-300">
                    {it.name} x{it.count}
                  </span>
                ))}
              </div>
            </div>

            <button
              disabled={hasClaimedToday}
              onClick={handleClaim}
              className={`px-6 py-3 rounded-xl font-black text-xs transition-all flex items-center gap-2 shrink-0 ${
                hasClaimedToday
                  ? 'bg-slate-800 text-slate-500 cursor-not-allowed border border-slate-700'
                  : 'bg-gradient-to-r from-amber-400 to-yellow-500 hover:from-amber-300 hover:to-yellow-400 text-slate-950 shadow-lg shadow-amber-500/20 hover:scale-[1.02]'
              }`}
            >
              {hasClaimedToday ? (
                <>
                  <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                  <span>本日の報酬は受取済みです</span>
                </>
              ) : (
                <>
                  <Sparkles className="w-4 h-4 animate-spin" />
                  <span>本日のボーナスを受け取る！</span>
                </>
              )}
            </button>
          </div>
        </div>

        {/* Footer */}
        <div className="p-3 bg-slate-950 border-t border-slate-800 text-center text-[11px] text-slate-500 font-mono">
          ※ 毎日ログインすると7日目にSSR確定チケットを獲得！ 7日目受取後はDAY 1からループします。
        </div>
      </div>
    </div>
  );
};
