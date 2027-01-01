import React, { useState } from 'react';
import {
  Menu,
  X,
  Volume2,
  VolumeX,
  Gift,
  Cloud,
  Trophy,
  Shield,
  Home,
  Sword,
  Layers,
  PawPrint,
  Package,
  ShoppingBag,
  Hammer,
  Store,
  Sparkles,
  Users,
  LogOut,
  Castle,
  MessageSquare,
  Swords,
  Utensils,
} from 'lucide-react';
import { sound } from '../utils/audio';
import { AccountInfo } from '../types/game';
import { CurrencyHud } from './CurrencyHud';
import { AvatarImage } from './AvatarImage';

export type NavTab =
  | 'hub'
  | 'dungeon'
  | 'battle'
  | 'loadout'
  | 'jobs'
  | 'party'
  | 'materials'
  | 'shop'
  | 'forge'
  | 'market'
  | 'pvp'
  | 'guild'
  | 'chat'
  | 'ranking'
  | 'friends'
  | 'gacha'
  | 'cooking'
  | 'casino'
  | 'raid'
  | 'mail'
  | 'workshop_extra'
  | 'expedition'
  | 'fishing'
  | 'pass';

interface HeaderProps {
  currentTab: NavTab;
  onSelectTab: (tab: NavTab) => void;
  onReturnTitle: () => void;
  gold: number;
  gems: number;
  isMuted: boolean;
  onToggleMute: () => void;
  onOpenLoginBonus: () => void;
  onOpenTitles?: () => void;
  onOpenChronicle?: () => void;
  chronicleBadgeCount?: number;
  onOpenAccount: () => void;
  account: AccountInfo | null;
  saveStatus: 'IDLE' | 'SAVING' | 'SAVED' | 'ERROR';
  hasUnclaimedLoginBonus: boolean;
  pendingFriendCount: number;
  unreadMailCount?: number;
  inBattle: boolean;
}

export const Header: React.FC<HeaderProps> = ({
  currentTab,
  onSelectTab,
  onReturnTitle,
  gold,
  gems,
  isMuted,
  onToggleMute,
  onOpenLoginBonus,
  onOpenTitles,
  onOpenChronicle,
  chronicleBadgeCount = 0,
  onOpenAccount,
  account,
  saveStatus,
  hasUnclaimedLoginBonus,
  pendingFriendCount,
  unreadMailCount = 0,
  inBattle,
}) => {
  const [menuOpen, setMenuOpen] = useState(false);

  const navigate = (tab: NavTab) => {
    sound.playClick();
    onSelectTab(tab);
    setMenuOpen(false);
  };

  const navItems: Array<{
    id: NavTab;
    label: string;
    sub: string;
    icon: React.ReactNode;
    badge?: number;
    accent?: string;
  }> = [
    { id: 'hub', label: '酒場・掲示板', sub: 'クエスト受注・チャット', icon: <Home className="w-4 h-4 text-[#d6b66c]" /> },
    { id: 'dungeon', label: '深淵百層ダンジョン', sub: '表・裏・危険 1F〜100F', icon: <Castle className="w-4 h-4 text-fuchsia-300" />, accent: 'text-fuchsia-200' },
    { id: 'raid', label: 'ワールドレイド', sub: '全員協力・30分出現/10分休止', icon: <span className="material-symbols-outlined text-[18px] text-rose-400">local_fire_department</span>, accent: 'text-rose-200' },
    ...(inBattle
      ? [{ id: 'battle' as NavTab, label: '戦闘中', sub: 'クエストへ戻る', icon: <Sword className="w-4 h-4 text-rose-400" />, accent: 'text-rose-300' }]
      : []),
    { id: 'pvp', label: 'オンライン対戦', sub: 'PvP・ポイント争奪戦', icon: <Swords className="w-4 h-4 text-rose-400" />, accent: 'text-rose-200' },
    { id: 'guild', label: 'ギルド', sub: '設立・チャット・累計討伐競争', icon: <Shield className="w-4 h-4 text-amber-300" />, accent: 'text-amber-200' },
    { id: 'chat', label: '周回チャット', sub: '全体・祝福・募集ルーム', icon: <MessageSquare className="w-4 h-4 text-emerald-300" /> },
    { id: 'loadout', label: '装備・合成', sub: 'D&D編成・同種合成', icon: <Layers className="w-4 h-4 text-[#d6b66c]" /> },
    { id: 'jobs', label: '職業・裏ステ', sub: '基本・上級・特級職', icon: <Shield className="w-4 h-4 text-slate-300" /> },
    { id: 'party', label: '魔物編成', sub: 'オトモ育成・装備', icon: <PawPrint className="w-4 h-4 text-emerald-400" /> },
    { id: 'materials', label: '素材倉庫', sub: '自動剥ぎ取り素材管理', icon: <Package className="w-4 h-4 text-amber-300" /> },
    { id: 'cooking', label: '料理・素材屋', sub: '食材100種・料理300種', icon: <Utensils className="w-4 h-4 text-orange-300" />, accent: 'text-orange-200' },
    { id: 'shop', label: '道具屋', sub: '回復薬・強化石売買', icon: <ShoppingBag className="w-4 h-4 text-amber-200" /> },
    { id: 'forge', label: '武具工房', sub: '武器・防具錬成', icon: <Hammer className="w-4 h-4 text-orange-300" /> },
    { id: 'workshop_extra', label: '装飾珠・熟練・分解', sub: '珠埋め込み・熟練Lv・一括分解', icon: <span className="material-symbols-outlined text-[18px] text-fuchsia-300">diamond</span>, accent: 'text-fuchsia-200' },
    { id: 'expedition', label: '派遣探検', sub: 'オトモ採取・最大3隊同時', icon: <span className="material-symbols-outlined text-[18px] text-emerald-300">explore</span>, accent: 'text-emerald-200' },
    { id: 'fishing', label: '竜都フィッシング', sub: 'タイミング釣り・食材/珠結晶', icon: <span className="material-symbols-outlined text-[18px] text-sky-300">phishing</span>, accent: 'text-sky-200' },
    { id: 'pass', label: '週間パス・任務', sub: '無料20段階報酬・お正月チケ', icon: <span className="material-symbols-outlined text-[18px] text-amber-300">workspace_premium</span>, accent: 'text-amber-200' },
    { id: 'market', label: '売買マーケット', sub: 'プレイヤー間取引', icon: <Store className="w-4 h-4 text-cyan-300" /> },
    { id: 'ranking', label: 'ランキング', sub: '全冒険者順位・無限到達層', icon: <Trophy className="w-4 h-4 text-[#dfbc67]" />, accent: 'text-[#f0d896]' },
    {
      id: 'friends',
      label: 'フレンド',
      sub: '名前検索・申請承認',
      icon: <Users className="w-4 h-4 text-emerald-300" />,
      badge: pendingFriendCount > 0 ? pendingFriendCount : undefined,
    },
    {
      id: 'mail',
      label: 'メール・譲渡',
      sub: 'DM・ゴールド／竜晶石の送受信',
      icon: <span className="material-symbols-outlined text-[18px] text-amber-300">mail</span>,
      badge: unreadMailCount > 0 ? unreadMailCount : undefined,
      accent: unreadMailCount > 0 ? 'text-rose-200' : undefined,
    },
    { id: 'gacha', label: '秘宝召喚', sub: '10連1,500・INF武具', icon: <Sparkles className="w-4 h-4 text-cyan-300" />, accent: 'text-cyan-200' },
    { id: 'casino', label: '竜都カジノ', sub: 'スロット・ブラックジャック・闘技場', icon: <span className="material-symbols-outlined text-[18px] text-amber-300">casino</span>, accent: 'text-amber-200' },
  ];

  const totalNotif = (pendingFriendCount > 0 ? 1 : 0) + (hasUnclaimedLoginBonus ? 1 : 0) + (unreadMailCount > 0 ? 1 : 0);

  return (
    <>
      <header className="sticky top-0 z-50 bg-[#0b0a08]/95 backdrop-blur-md border-b border-[#c9a44c]/30 text-slate-100">
        <div className="max-w-7xl mx-auto px-3 sm:px-5 h-16 flex items-center justify-between gap-2">
          {/* Left: Hamburger + DORAGON HUNTER */}
          <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
            <button
              type="button"
              onClick={() => {
                sound.playClick();
                setMenuOpen(true);
              }}
              aria-label="メニューを開く"
              className="relative p-2 rounded-lg bg-stone-950 hover:bg-stone-900 border border-[#c9a44c]/40 text-[#e6cb82] transition-colors shrink-0"
            >
              <Menu className="w-5 h-5" />
              {totalNotif > 0 && (
                <span className="w-2.5 h-2.5 rounded-full bg-rose-500 border border-stone-950 absolute -top-1 -right-1" />
              )}
            </button>

            <button
              type="button"
              onClick={() => navigate('hub')}
              className="font-serif font-black text-sm sm:text-lg tracking-[0.12em] royal-text-gold whitespace-nowrap truncate"
            >
              DORAGON HUNTER
            </button>
          </div>

          {/* Right: Gold, Dragon Gems, Account ONLY */}
          <div className="flex items-center gap-1.5 sm:gap-2.5 shrink-0">
            <CurrencyHud
              gold={gold}
              gems={gems}
              compact
              onClickGems={() => navigate('gacha')}
              onClickGold={() => navigate('shop')}
            />

            <button
              type="button"
              onClick={() => {
                sound.playClick();
                onOpenAccount();
              }}
              className={`flex items-center gap-1.5 pl-1 pr-2.5 py-1 text-xs font-bold rounded-full border transition-colors whitespace-nowrap ${
                account
                  ? 'bg-stone-950/90 text-[#f3e4b8] border-[#c9a44c]/60 hover:border-[#e6cb82]'
                  : 'bg-gradient-to-b from-[#e4c46f] to-[#b8913a] hover:from-[#eed489] hover:to-[#c9a145] text-stone-950 border-[#f4dfb0]'
              }`}
            >
              <AvatarImage
                src={account?.avatarUrl}
                alt={account?.name || 'ゲスト'}
                sizeClass="w-7 h-7"
                iconClass={account ? 'w-3.5 h-3.5 text-[#dfbc67]' : 'w-3.5 h-3.5 text-stone-950'}
                borderClass={account ? 'border border-[#c9a44c]/50' : 'border border-stone-950/30'}
                bgClass={account ? 'bg-stone-900' : 'bg-[#f6e5b3]/60'}
              />
              <span className="max-w-[78px] sm:max-w-[110px] truncate">
                {account ? account.name : 'アカウント'}
              </span>
              {account && saveStatus === 'SAVING' && (
                <Cloud className="w-3 h-3 animate-pulse text-amber-300 shrink-0" />
              )}
            </button>
          </div>
        </div>
      </header>

      {/* Hamburger Slide-Over Navigation Drawer */}
      {menuOpen && (
        <div
          className="fixed inset-0 z-[120] bg-black/70 backdrop-blur-xs flex"
          onClick={() => setMenuOpen(false)}
        >
          <aside
            className="w-[295px] max-w-[85vw] h-full bg-[#0e0c09] border-r border-[#c9a44c]/40 shadow-2xl flex flex-col animate-fadeIn"
            onClick={e => e.stopPropagation()}
          >
            {/* Drawer Header */}
            <div className="px-5 py-4 border-b border-[#c9a44c]/25 flex items-center justify-between">
              <div>
                <div className="font-serif font-black text-base tracking-[0.12em] royal-text-gold">
                  DORAGON HUNTER
                </div>
                <div className="text-[10px] text-stone-400 tracking-wider">メニュー</div>
              </div>
              <button
                type="button"
                onClick={() => setMenuOpen(false)}
                aria-label="メニューを閉じる"
                className="p-1.5 rounded-lg text-stone-400 hover:text-stone-100 hover:bg-stone-800/70"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Navigation Items */}
            <nav className="flex-1 overflow-y-auto px-3 py-3 space-y-1">
              {navItems.map(item => {
                const active = currentTab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => navigate(item.id)}
                    className={`w-full flex items-center justify-between gap-3 px-3 py-2.5 rounded-xl border text-left transition-all ${
                      active
                        ? 'bg-[#c9a44c]/15 border-[#c9a44c]/65 text-[#f6e7bd]'
                        : 'bg-transparent border-transparent hover:bg-stone-900/80 hover:border-stone-800 text-stone-200'
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-8 h-8 rounded-lg bg-stone-950 border border-[#c9a44c]/25 flex items-center justify-center shrink-0">
                        {item.icon}
                      </div>
                      <div className="min-w-0">
                        <div className={`text-xs font-bold truncate ${item.accent || ''}`}>
                          {item.label}
                        </div>
                        <div className="text-[10px] text-stone-400 truncate">{item.sub}</div>
                      </div>
                    </div>
                    {item.badge !== undefined && (
                      <span className="px-1.5 py-0.5 rounded-full bg-rose-600 text-white text-[10px] font-bold shrink-0">
                        {item.badge}
                      </span>
                    )}
                  </button>
                );
              })}
            </nav>

            {/* Drawer Footer Utilities */}
            <div className="p-3 border-t border-[#c9a44c]/25 space-y-2 bg-[#0a0907]">
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => {
                    sound.playClick();
                    setMenuOpen(false);
                    onOpenLoginBonus();
                  }}
                  className={`flex items-center justify-center gap-1.5 py-2 px-2 rounded-lg text-[11px] font-bold border transition-colors ${
                    hasUnclaimedLoginBonus
                      ? 'bg-[#c9a44c]/20 border-[#d4af57] text-[#f5e3b0]'
                      : 'bg-stone-900 border-stone-800 text-stone-300 hover:border-[#c9a44c]/40'
                  }`}
                >
                  <Gift className="w-3.5 h-3.5 text-[#dfbc67]" />
                  <span>ボーナス{hasUnclaimedLoginBonus ? '!' : ''}</span>
                </button>

                <button
                  type="button"
                  onClick={onToggleMute}
                  className="flex items-center justify-center gap-1.5 py-2 px-2 rounded-lg text-[11px] font-bold bg-stone-900 border border-stone-800 text-stone-300 hover:border-[#c9a44c]/40 transition-colors"
                >
                  {isMuted ? <VolumeX className="w-3.5 h-3.5 text-stone-400" /> : <Volume2 className="w-3.5 h-3.5 text-[#dfbc67]" />}
                  <span>{isMuted ? '音 OFF' : '音 ON'}</span>
                </button>
              </div>

              {onOpenTitles && (
                <button
                  type="button"
                  onClick={() => {
                    sound.playClick();
                    setMenuOpen(false);
                    onOpenTitles();
                  }}
                  className="w-full flex items-center justify-center gap-1.5 py-2 rounded-lg text-[11px] font-bold bg-[#1a150c] hover:bg-[#251d10] text-amber-200 border border-amber-500/40 transition-colors"
                >
                  <span className="material-symbols-outlined text-base text-amber-400">military_tech</span>
                  <span>称号一覧・装備</span>
                </button>
              )}

              {onOpenChronicle && (
                <button
                  type="button"
                  onClick={() => {
                    sound.playClick();
                    setMenuOpen(false);
                    onOpenChronicle();
                  }}
                  className="w-full flex items-center justify-center gap-1.5 py-2 rounded-lg text-[11px] font-bold bg-[#17111d] hover:bg-[#23192c] text-amber-100 border border-[#c9a44c]/45 transition-colors"
                >
                  <span className="material-symbols-outlined text-base text-[#e5c874]">workspace_premium</span>
                  <span>実績・累計ログボ・昇格試験</span>
                  {chronicleBadgeCount > 0 && (
                    <span className="px-1.5 py-0.5 rounded-full bg-rose-600 text-white text-[9px] font-black leading-none">
                      {chronicleBadgeCount}
                    </span>
                  )}
                </button>
              )}

              <button
                type="button"
                onClick={() => {
                  sound.playClick();
                  setMenuOpen(false);
                  onReturnTitle();
                }}
                className="w-full flex items-center justify-center gap-1.5 py-2 rounded-lg text-[11px] font-bold text-stone-400 hover:text-stone-100 hover:bg-stone-900 border border-stone-800/80 transition-colors"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>タイトル画面へ戻る</span>
              </button>
            </div>
          </aside>
        </div>
      )}
    </>
  );
};
