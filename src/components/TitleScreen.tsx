import React from 'react';
import {
  Sword,
  LogIn,
  PawPrint,
  Hammer,
  Shield,
  Trophy,
  ChevronDown,
  UserCheck,
} from 'lucide-react';
import titleHeroImg from '../assets/images/dragon_title_hero_1797730341791.jpg';
import { AccountInfo } from '../types/game';
import { AvatarImage } from './AvatarImage';
import { sound } from '../utils/audio';

interface TitleScreenProps {
  account: AccountInfo | null;
  onStartGame: () => void;
  onOpenLogin: () => void;
}

const FEATURES = [
  {
    icon: <PawPrint className="w-5 h-5 text-[#dfbc67]" />,
    title: '魔物スカウト＆育成',
    desc: '立ちはだかる魔物や古龍を仲間にして編成。仲間にした魔物にも武器・防具をドラッグ＆ドロップで自在に装備できます。',
  },
  {
    icon: <Hammer className="w-5 h-5 text-[#dfbc67]" />,
    title: '部位破壊＆自動剥ぎ取り',
    desc: '巨大竜の部位を破壊し、戦闘終了後は素材を自動剥ぎ取り。集めた素材で武器・防具を各300種類以上から錬成できます。',
  },
  {
    icon: <Shield className="w-5 h-5 text-[#dfbc67]" />,
    title: '22種の職業と裏ステータス',
    desc: '基本職・上級職・特級職を極め、会心率や2回行動などの裏ステータスと二刀流を解放。同種合成でさらなる限界へ。',
  },
  {
    icon: <Trophy className="w-5 h-5 text-[#dfbc67]" />,
    title: '市場・ランキング・フレンド',
    desc: '武器・防具・技・魔物の自由売買、1位から序列表示されるリアルタイムTOP50ランキング、フレンド機能を搭載。',
  },
];

export const TitleScreen: React.FC<TitleScreenProps> = ({
  account,
  onStartGame,
  onOpenLogin,
}) => {
  return (
    <div className="min-h-screen bg-[#080706] text-stone-100 flex flex-col">
      {/* Full-Bleed Dark Fantasy Hero */}
      <section className="relative min-h-[88vh] w-full flex flex-col items-center justify-center overflow-hidden px-4 py-16">
        <img
          src={titleHeroImg}
          alt="DORAGON HUNTER CHRONICLES"
          className="absolute inset-0 w-full h-full object-cover object-center scale-[1.02]"
          onError={e => {
            e.currentTarget.style.display = 'none';
          }}
        />
        {/* Layered atmospheric obsidian vignette */}
        <div className="absolute inset-0 bg-gradient-to-b from-[#080706]/80 via-[#080706]/55 to-[#080706]" />
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,rgba(201,164,76,0.12)_0%,rgba(8,7,6,0.65)_72%)]" />

        {/* Subtle Top Header Marker on Title Screen */}
        <div className="relative z-10 w-full max-w-4xl mx-auto text-center space-y-7">
          <div className="flex items-center justify-center gap-4">
            <span className="h-[1px] w-12 sm:w-20 bg-gradient-to-r from-transparent to-[#d4af57]/80" />
            <span className="text-[10px] sm:text-xs font-serif tracking-[0.32em] text-[#dfbc67] uppercase">
              DARK FANTASY HUNTING RPG
            </span>
            <span className="h-[1px] w-12 sm:w-20 bg-gradient-to-l from-transparent to-[#d4af57]/80" />
          </div>

          <div className="space-y-4">
            <h1 className="font-serif font-black text-3xl sm:text-5xl md:text-6xl tracking-[0.14em] leading-[1.12] royal-text-gold drop-shadow-[0_6px_28px_rgba(0,0,0,0.85)]">
              DORAGON HUNTER
              <span className="block text-2xl sm:text-4xl md:text-5xl tracking-[0.22em] mt-2">
                CHRONICLES
              </span>
            </h1>

            <p className="text-base sm:text-xl font-bold tracking-[0.28em] text-[#f5ecd3] drop-shadow-[0_2px_14px_rgba(0,0,0,0.9)]">
              伝説はここから始まる
            </p>
          </div>

          <div className="royal-divider max-w-md mx-auto" />

          {/* Action Buttons */}
          <div className="flex flex-col sm:flex-row items-center justify-center gap-3.5 pt-2">
            <button
              type="button"
              onClick={() => {
                sound.playFanfare();
                onStartGame();
              }}
              className="w-full sm:w-auto min-w-[230px] px-8 py-4 rounded-xl bg-gradient-to-b from-[#edd181] via-[#c9a145] to-[#9b7422] hover:from-[#f6dfa0] hover:to-[#b0862b] text-[#141008] font-black text-sm sm:text-base tracking-[0.14em] border border-[#fbf0cc]/80 shadow-[0_14px_38px_rgba(0,0,0,0.7),0_0_24px_rgba(201,164,76,0.28)] flex items-center justify-center gap-2.5 transition-all"
            >
              <Sword className="w-5 h-5" />
              <span>冒険を始める</span>
            </button>

            <button
              type="button"
              onClick={() => {
                sound.playClick();
                onOpenLogin();
              }}
              className="w-full sm:w-auto min-w-[210px] px-7 py-4 rounded-xl bg-[#0e0c09]/85 hover:bg-[#1a1610] text-[#f2dfb0] font-bold text-sm tracking-[0.12em] border border-[#c9a44c]/60 hover:border-[#e6cb82] shadow-[0_12px_30px_rgba(0,0,0,0.65)] flex items-center justify-center gap-2.5 transition-all backdrop-blur-xs"
            >
              {account ? (
                <>
                  <AvatarImage
                    src={account.avatarUrl}
                    alt={account.name}
                    sizeClass="w-6 h-6"
                    iconClass="w-3.5 h-3.5 text-[#dfbc67]"
                    borderClass="border border-[#d4af57]/60"
                  />
                  <span className="truncate max-w-[140px]">{account.name}</span>
                  <UserCheck className="w-4 h-4 text-emerald-400 shrink-0" />
                </>
              ) : (
                <>
                  <LogIn className="w-4 h-4 text-[#dfbc67]" />
                  <span>ログイン</span>
                </>
              )}
            </button>
          </div>

          <p className="text-[11px] text-stone-400 tracking-wide">
            ログインせずにゲストのまま即プレイ可能。アカウント登録で自動保存・市場取引・フレンドが解放されます。
          </p>
        </div>

        <a
          href="#game-overview"
          aria-label="ゲームの説明へスクロール"
          className="relative z-10 mt-10 flex flex-col items-center gap-1 text-[10px] tracking-[0.22em] text-[#c9a44c]/80 hover:text-[#f0d896] transition-colors"
        >
          <span>ABOUT</span>
          <ChevronDown className="w-4 h-4 animate-bounce" />
        </a>
      </section>

      {/* Below-the-Fold Game Overview Section */}
      <section
        id="game-overview"
        className="w-full max-w-6xl mx-auto px-4 sm:px-6 py-16 space-y-10"
      >
        <div className="text-center space-y-3">
          <div className="text-[11px] font-serif tracking-[0.26em] text-[#c9a44c] uppercase">
            WORLD &amp; SYSTEM
          </div>
          <h2 className="text-2xl sm:text-3xl font-black font-serif tracking-wide royal-text-gold">
            このゲームについて
          </h2>
          <p className="text-xs sm:text-sm text-stone-300 max-w-2xl mx-auto leading-relaxed">
            巨大竜が支配する大地を舞台に、狩人として武器を鍛え、魔物を従え、仲間と共に王座を目指す王道コマンドRPGです。名前とパスワードだけの簡単アカウントで、いつでも冒険の続きから楽しめます。
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {FEATURES.map(feat => (
            <div
              key={feat.title}
              className="royal-surface rounded-2xl p-5 space-y-3 flex flex-col"
            >
              <div className="w-10 h-10 rounded-xl bg-[#1f1910] border border-[#c9a44c]/40 flex items-center justify-center">
                {feat.icon}
              </div>
              <h3 className="text-sm font-black text-[#f5e4b5] tracking-wide">
                {feat.title}
              </h3>
              <p className="text-xs text-stone-300 leading-relaxed">
                {feat.desc}
              </p>
            </div>
          ))}
        </div>

        <div className="royal-divider" />

        <div className="text-center space-y-4 pb-4">
          <p className="text-xs sm:text-sm text-stone-400">
            準備ができたら、さっそく狩猟の旅へ出発しよう。
          </p>
          <div className="flex items-center justify-center gap-3 flex-wrap">
            <button
              type="button"
              onClick={() => {
                sound.playFanfare();
                onStartGame();
              }}
              className="px-7 py-3 rounded-xl bg-gradient-to-b from-[#edd181] via-[#c9a145] to-[#9b7422] hover:from-[#f6dfa0] hover:to-[#b0862b] text-[#141008] font-black text-xs sm:text-sm tracking-[0.12em] border border-[#fbf0cc]/70 transition-all"
            >
              冒険を始める
            </button>
            <button
              type="button"
              onClick={() => {
                sound.playClick();
                onOpenLogin();
              }}
              className="px-6 py-3 rounded-xl bg-[#110f0c] hover:bg-[#1c1812] text-[#edd79d] font-bold text-xs sm:text-sm border border-[#c9a44c]/45 transition-colors"
            >
              {account ? 'アカウント設定を開く' : 'アカウントでログイン'}
            </button>
          </div>
        </div>
      </section>

      <footer className="border-t border-[#c9a44c]/15 py-5 px-4 text-center text-[11px] font-serif tracking-[0.14em] text-stone-500">
        DORAGON HUNTER CHRONICLES
      </footer>
    </div>
  );
};
