import { HiddenStats, HunterState, JobDefinition, JobId } from '../types/game';
import { getArmorMasteryInfo, getArmorMasteryKey, getEquippedJewelTotals, getWeaponMasteryInfo, getWeaponMasteryKey } from './newFeaturesData';
import { getEquippedMonsterHeartTotals } from '../utils/monsterHearts';

export const JOBS_DATABASE: JobDefinition[] = [
  // ==================== 基本職 (6) ====================
  {
    id: 'WARRIOR',
    name: '戦士',
    tier: 'BASIC',
    tierLabel: '基本職',
    iconSymbol: 'swords',
    roleLabel: '攻守バランス物理前衛',
    description: '攻守のバランスに優れた物理前衛職です。',
    traitName: '戦士の根性',
    traitDescription: '物理攻撃と耐久力が安定して成長し、被ダメージを軽減する。',
    colorClass: 'from-amber-700/40 to-slate-900 border-amber-500/60 text-amber-300',
    growth: { atk: 4, def: 3, spd: 1, hp: 26, mp: 4 },
    statMult: { atk: 1.1, def: 1.1, spd: 1.0, hp: 1.1, mp: 0.95 },
    hiddenBonus: { critRate: 5, damageCut: 6, counterRate: 8 },
  },
  {
    id: 'MARTIAL_ARTIST',
    name: '武闘家',
    tier: 'BASIC',
    tierLabel: '基本職',
    iconSymbol: 'sports_mma',
    roleLabel: '高速・会心アタッカー',
    description: '素早さと会心率が高いアタッカーです。',
    traitName: '会心の型',
    traitDescription: '会心率と回避率が大きく伸び、手数と瞬間火力で敵を圧倒する。',
    colorClass: 'from-orange-700/40 to-slate-900 border-orange-500/60 text-orange-300',
    growth: { atk: 4, def: 2, spd: 3, hp: 22, mp: 4 },
    statMult: { atk: 1.12, def: 0.96, spd: 1.2, hp: 1.04, mp: 0.9 },
    hiddenBonus: { critRate: 16, critDamage: 18, evasion: 10 },
  },
  {
    id: 'MAGE',
    name: '魔法使い',
    tier: 'BASIC',
    tierLabel: '基本職',
    iconSymbol: 'auto_fix_high',
    roleLabel: '攻撃呪文の後衛職',
    description: '強力な攻撃呪文を操る後衛職です。',
    traitName: '魔力集中',
    traitDescription: '呪文威力と最大MPが大きく伸び、毎ターンMPが少しずつ回復する。',
    colorClass: 'from-indigo-700/40 to-slate-900 border-indigo-500/60 text-indigo-300',
    growth: { atk: 2, def: 1, spd: 2, hp: 16, mp: 12 },
    statMult: { atk: 0.95, def: 0.9, spd: 1.08, hp: 0.92, mp: 1.25 },
    hiddenBonus: { spellPower: 25, mpRegen: 4, statusInflict: 6 },
  },
  {
    id: 'PRIEST',
    name: '僧侶',
    tier: 'BASIC',
    tierLabel: '基本職',
    iconSymbol: 'volunteer_activism',
    roleLabel: '回復・支援ヒーラー',
    description: '回復呪文で味方を支えるヒーラーです。',
    traitName: '聖なる祈り',
    traitDescription: '回復魔力と状態異常耐性が大きく上昇し、長期戦を支える。',
    colorClass: 'from-emerald-700/40 to-slate-900 border-emerald-500/60 text-emerald-300',
    growth: { atk: 2, def: 2, spd: 1, hp: 20, mp: 10 },
    statMult: { atk: 0.92, def: 1.06, spd: 1.02, hp: 1.05, mp: 1.2 },
    hiddenBonus: { healPower: 32, statusResist: 15, mpRegen: 5 },
  },
  {
    id: 'THIEF',
    name: '盗賊',
    tier: 'BASIC',
    tierLabel: '基本職',
    iconSymbol: 'visibility_off',
    roleLabel: '状態異常・補助トリックスター',
    description: '高い素早さで状態異常や補助をこなします。',
    traitName: '盗人の勘',
    traitDescription: '素早さ・回避率・異常付与率・レアドロップ運に優れる。',
    colorClass: 'from-teal-700/40 to-slate-900 border-teal-500/60 text-teal-300',
    growth: { atk: 3, def: 2, spd: 4, hp: 19, mp: 6 },
    statMult: { atk: 1.03, def: 0.96, spd: 1.26, hp: 0.98, mp: 1.02 },
    hiddenBonus: { evasion: 14, statusInflict: 18, dropLuck: 22 },
  },
  {
    id: 'DANCER',
    name: '踊り子',
    tier: 'BASIC',
    tierLabel: '基本職',
    iconSymbol: 'music_note',
    roleLabel: '支援・状態異常サポーター',
    description: '踊りによる味方のサポートや状態異常が得意です。',
    traitName: '魅惑のステップ',
    traitDescription: '回避率と異常付与率に優れ、2回行動の芽を秘める。',
    colorClass: 'from-pink-700/40 to-slate-900 border-pink-500/60 text-pink-300',
    growth: { atk: 2, def: 2, spd: 3, hp: 18, mp: 8 },
    statMult: { atk: 0.98, def: 0.96, spd: 1.22, hp: 0.98, mp: 1.12 },
    hiddenBonus: { evasion: 12, statusInflict: 16, healPower: 14, doubleAction: 6 },
  },

  // ==================== 上級職 (7) — 基本職HR40 ====================
  {
    id: 'BATTLEMASTER',
    name: 'バトルマスター',
    tier: 'ADVANCED',
    tierLabel: '上級職',
    iconSymbol: 'local_fire_department',
    roleLabel: '超物理アタッカー',
    description: '戦士か武闘家HR40で転職可能。物理攻撃に特化したアタッカーです。',
    traitName: '怒涛の闘気',
    traitDescription: '圧倒的な攻撃力と会心倍率を誇り、一撃必殺の火力を叩き込む。',
    colorClass: 'from-red-700/50 to-slate-900 border-red-400/70 text-red-300',
    requireMode: 'ANY',
    requiredJobs: [
      { jobId: 'WARRIOR', hr: 40 },
      { jobId: 'MARTIAL_ARTIST', hr: 40 },
    ],
    growth: { atk: 7, def: 3, spd: 2, hp: 28, mp: 5 },
    statMult: { atk: 1.28, def: 1.0, spd: 1.08, hp: 1.12, mp: 0.95 },
    hiddenBonus: { critRate: 22, critDamage: 30, counterRate: 10 },
  },
  {
    id: 'SAGE',
    name: '賢者',
    tier: 'ADVANCED',
    tierLabel: '上級職',
    iconSymbol: 'menu_book',
    roleLabel: '万能攻防キャスター',
    description: '魔法使いか僧侶HR40で転職可能。攻撃呪文と回復呪文の両方を高い水準で扱えます。',
    traitName: 'やまびこの叡智',
    traitDescription: '呪文威力と回復魔力を同時に高め、MP回復力も優秀。',
    colorClass: 'from-violet-700/50 to-slate-900 border-violet-400/70 text-violet-300',
    requireMode: 'ANY',
    requiredJobs: [
      { jobId: 'MAGE', hr: 40 },
      { jobId: 'PRIEST', hr: 40 },
    ],
    growth: { atk: 3, def: 2, spd: 2, hp: 22, mp: 15 },
    statMult: { atk: 1.0, def: 1.05, spd: 1.08, hp: 1.05, mp: 1.38 },
    hiddenBonus: { spellPower: 38, healPower: 38, mpRegen: 8, statusResist: 12 },
  },
  {
    id: 'RANGER',
    name: 'レンジャー',
    tier: 'ADVANCED',
    tierLabel: '上級職',
    iconSymbol: 'forest',
    roleLabel: '影縛り・ブレス対策',
    description: '武闘家か盗賊HR40で転職可能。全体攻撃による敵の行動封じ（影縛り）とフバーハによるブレス対策が優秀です。',
    traitName: '影縛り＆フバーハ',
    traitDescription: '攻撃時に低確率で敵を縛り上げ行動を封じ、ブレス系被ダメージも軽減。',
    colorClass: 'from-emerald-700/50 to-slate-900 border-lime-400/70 text-lime-300',
    requireMode: 'ANY',
    requiredJobs: [
      { jobId: 'MARTIAL_ARTIST', hr: 40 },
      { jobId: 'THIEF', hr: 40 },
    ],
    growth: { atk: 5, def: 3, spd: 4, hp: 25, mp: 8 },
    statMult: { atk: 1.15, def: 1.05, spd: 1.28, hp: 1.08, mp: 1.08 },
    hiddenBonus: { statusInflict: 24, evasion: 16, damageCut: 10, dropLuck: 18 },
  },
  {
    id: 'ARMAMENTALIST',
    name: '魔法戦士',
    tier: 'ADVANCED',
    tierLabel: '上級職',
    iconSymbol: 'bolt',
    roleLabel: '強化・MPパサー',
    description: '戦士か魔法使いHR40で転職可能。味方の強化やMPパサーによるサポートが得意です。',
    traitName: 'フォース付与・MP供給',
    traitDescription: '物理と呪文の両方を高水準で伸ばし、高いMP回復で継戦力を強化。',
    colorClass: 'from-sky-700/50 to-slate-900 border-sky-400/70 text-sky-300',
    requireMode: 'ANY',
    requiredJobs: [
      { jobId: 'WARRIOR', hr: 40 },
      { jobId: 'MAGE', hr: 40 },
    ],
    growth: { atk: 5, def: 3, spd: 3, hp: 24, mp: 12 },
    statMult: { atk: 1.18, def: 1.08, spd: 1.12, hp: 1.08, mp: 1.28 },
    hiddenBonus: { spellPower: 28, mpRegen: 10, critRate: 12, statusInflict: 10 },
  },
  {
    id: 'PALADIN',
    name: 'パラディン',
    tier: 'ADVANCED',
    tierLabel: '上級職',
    iconSymbol: 'shield',
    roleLabel: '鉄壁の盾役',
    description: '戦士か僧侶HR40で転職可能。高い耐久力で味方のダメージを肩代わりする盾役です。',
    traitName: 'パラディンガード',
    traitDescription: '高い防御力と被ダメ軽減で前線を守り抜き、異常耐性も非常に高い。',
    colorClass: 'from-cyan-700/50 to-slate-900 border-cyan-400/70 text-cyan-200',
    requireMode: 'ANY',
    requiredJobs: [
      { jobId: 'WARRIOR', hr: 40 },
      { jobId: 'PRIEST', hr: 40 },
    ],
    growth: { atk: 4, def: 6, spd: 1, hp: 36, mp: 8 },
    statMult: { atk: 1.04, def: 1.32, spd: 0.96, hp: 1.3, mp: 1.1 },
    hiddenBonus: { damageCut: 22, statusResist: 25, healPower: 18, counterRate: 12 },
  },
  {
    id: 'SUPERSTAR',
    name: 'スーパースター',
    tier: 'ADVANCED',
    tierLabel: '上級職',
    iconSymbol: 'star',
    roleLabel: '補助特化スター',
    description: '魔法使いか踊り子HR40で転職可能。補助に特化しています。',
    traitName: 'ショータイム',
    traitDescription: '異常付与・回復・回避・ドロップ運を総合的に引き上げ、2回行動も発現。',
    colorClass: 'from-fuchsia-700/50 to-slate-900 border-fuchsia-400/70 text-fuchsia-300',
    requireMode: 'ANY',
    requiredJobs: [
      { jobId: 'MAGE', hr: 40 },
      { jobId: 'DANCER', hr: 40 },
    ],
    growth: { atk: 3, def: 3, spd: 4, hp: 24, mp: 12 },
    statMult: { atk: 1.04, def: 1.08, spd: 1.24, hp: 1.1, mp: 1.24 },
    hiddenBonus: { healPower: 25, statusInflict: 20, evasion: 18, doubleAction: 10, dropLuck: 20 },
  },
  {
    id: 'PIRATE',
    name: '海賊',
    tier: 'ADVANCED',
    tierLabel: '上級職',
    iconSymbol: 'anchor',
    roleLabel: '威圧・高火力重装',
    description: '戦士か盗賊HR40で転職可能。威圧による敵の弱体化や高い攻撃力による攻撃をこなします。',
    traitName: '威圧の覇気',
    traitDescription: '敵の攻撃威力を削ぎつつ豪快な火力で押し切る。',
    colorClass: 'from-blue-800/50 to-slate-900 border-blue-400/70 text-blue-300',
    requireMode: 'ANY',
    requiredJobs: [
      { jobId: 'WARRIOR', hr: 40 },
      { jobId: 'THIEF', hr: 40 },
    ],
    growth: { atk: 6, def: 4, spd: 3, hp: 30, mp: 6 },
    statMult: { atk: 1.24, def: 1.14, spd: 1.12, hp: 1.16, mp: 1.0 },
    hiddenBonus: { damageCut: 12, statusInflict: 18, critRate: 14, dropLuck: 25 },
  },

  // ==================== 特級職 (9) — 上級職HR80 ====================
  {
    id: 'GODHAND',
    name: 'ゴッドハンド',
    tier: 'SPECIAL',
    tierLabel: '特級職',
    iconSymbol: 'front_hand',
    roleLabel: '高耐久・単体ガード物理',
    description: 'バトマスかパラディンHR80で転職可能。高耐久と単体攻撃のガードを兼ね備えた物理アタッカーです。',
    traitName: 'ゴッドガード＆怒り覚醒',
    traitDescription: '被弾するたび怒りゲージが蓄積。MAX到達で5ターンの間、全ステータスが+200%（3倍）に覚醒する。',
    colorClass: 'from-amber-600/60 via-orange-900/50 to-slate-950 border-amber-300 text-amber-200',
    requireMode: 'ANY',
    requiredJobs: [
      { jobId: 'BATTLEMASTER', hr: 80 },
      { jobId: 'PALADIN', hr: 80 },
    ],
    growth: { atk: 9, def: 7, spd: 3, hp: 46, mp: 8 },
    statMult: { atk: 1.42, def: 1.38, spd: 1.12, hp: 1.38, mp: 1.05 },
    hiddenBonus: { critRate: 28, critDamage: 35, damageCut: 26, counterRate: 24, statusResist: 20 },
  },
  {
    id: 'ARCHMAGE',
    name: '大魔道士',
    tier: 'SPECIAL',
    tierLabel: '特級職',
    iconSymbol: 'flare',
    roleLabel: '連続呪文・超高火力魔導',
    description: '賢者か魔法戦士HR80で転職可能。すべてのスキルを他職の2.5倍の威力で発動できる魔導の頂点。',
    traitName: '魔導極限（スキル2.5倍）',
    traitDescription: '攻撃・回復を含め、すべてのスキルを他の職業の2.5倍の威力で放つ。',
    colorClass: 'from-purple-600/60 via-indigo-900/50 to-slate-950 border-purple-300 text-purple-200',
    requireMode: 'ANY',
    requiredJobs: [
      { jobId: 'SAGE', hr: 80 },
      { jobId: 'ARMAMENTALIST', hr: 80 },
    ],
    growth: { atk: 4, def: 3, spd: 4, hp: 28, mp: 20 },
    statMult: { atk: 1.08, def: 1.06, spd: 1.18, hp: 1.1, mp: 1.6 },
    hiddenBonus: { spellPower: 68, mpRegen: 14, doubleAction: 18, critDamage: 20 },
  },
  {
    id: 'HIGH_PRIEST',
    name: '大神官',
    tier: 'SPECIAL',
    tierLabel: '特級職',
    iconSymbol: 'healing',
    roleLabel: '最強回復・神聖支援',
    description: '賢者＋スーパースター両方HR80で転職可能。毎ターンHP15%回復＆開幕に全員のATK/DEF+50%。',
    traitName: '聖母の祈り＆開幕神聖加護',
    traitDescription: '毎ターンHPを15%回復し、バトル開始時に味方と自分のATK・DEFを終了まで+50%強化する。',
    colorClass: 'from-emerald-600/60 via-teal-900/50 to-slate-950 border-emerald-300 text-emerald-200',
    requireMode: 'ALL',
    requiredJobs: [
      { jobId: 'SAGE', hr: 80 },
      { jobId: 'SUPERSTAR', hr: 80 },
    ],
    growth: { atk: 4, def: 5, spd: 4, hp: 36, mp: 18 },
    statMult: { atk: 1.06, def: 1.24, spd: 1.2, hp: 1.26, mp: 1.55 },
    hiddenBonus: { healPower: 80, statusResist: 40, mpRegen: 16, damageCut: 16, doubleAction: 12 },
  },
  {
    id: 'NINJA',
    name: 'ニンジャ',
    tier: 'SPECIAL',
    tierLabel: '特級職',
    iconSymbol: 'wind_power',
    roleLabel: '分身2回行動・妨害',
    description: 'レンジャーか海賊HR80で転職可能。分身で毎ターン確定2回行動＆影縫いで毎ターン25%行動不能。',
    traitName: '影分身（毎ターン2回行動）＆影縫い',
    traitDescription: '分身して毎ターン確定2回行動が可能。特殊スキル「影縫い」で毎ターン25%の確率で敵を行動不能にする。',
    colorClass: 'from-slate-600/60 via-teal-950/60 to-slate-950 border-cyan-300 text-cyan-200',
    requireMode: 'ANY',
    requiredJobs: [
      { jobId: 'RANGER', hr: 80 },
      { jobId: 'PIRATE', hr: 80 },
    ],
    growth: { atk: 7, def: 4, spd: 8, hp: 32, mp: 10 },
    statMult: { atk: 1.32, def: 1.12, spd: 1.52, hp: 1.18, mp: 1.18 },
    hiddenBonus: { doubleAction: 28, evasion: 28, statusInflict: 32, critRate: 22, dropLuck: 28 },
  },
  {
    id: 'SPELLBLADE',
    name: '魔剣士',
    tier: 'SPECIAL',
    tierLabel: '特級職',
    iconSymbol: 'electric_bolt',
    roleLabel: '物魔融合・瞬間最大火力',
    description: 'バトマス＋魔法戦士両方HR80で転職可能。自分の武器にスキルを宿して威力と特殊効果を上乗せ。',
    traitName: '魔剣エンチャント（武器宿し）',
    traitDescription: '戦闘中に任意のスキルを武器に宿し、通常攻撃へスキル威力と特殊効果（異常・デバフ等）を付与する。',
    colorClass: 'from-rose-600/60 via-purple-900/50 to-slate-950 border-rose-300 text-rose-200',
    requireMode: 'ALL',
    requiredJobs: [
      { jobId: 'BATTLEMASTER', hr: 80 },
      { jobId: 'ARMAMENTALIST', hr: 80 },
    ],
    growth: { atk: 10, def: 4, spd: 5, hp: 36, mp: 15 },
    statMult: { atk: 1.52, def: 1.12, spd: 1.24, hp: 1.22, mp: 1.38 },
    hiddenBonus: { critRate: 28, critDamage: 45, spellPower: 52, mpRegen: 10 },
  },
  {
    id: 'GUARDIAN',
    name: '守り人',
    tier: 'SPECIAL',
    tierLabel: '特級職',
    iconSymbol: 'verified_user',
    roleLabel: '絶対守護の聖盾役',
    description: 'パラディン＋スーパースター両方HR80で転職可能。毎ターンDEFが+50%ずつ上昇していく鉄壁の盾。',
    traitName: '不屈の聖壁（毎ターンDEF+50%）',
    traitDescription: 'ターンを重ねるたびにDEFが+50%ずつ際限なく積み上がる、絶対守護の聖盾役。',
    colorClass: 'from-sky-500/50 via-blue-950/60 to-slate-950 border-sky-200 text-sky-100',
    requireMode: 'ALL',
    requiredJobs: [
      { jobId: 'PALADIN', hr: 80 },
      { jobId: 'SUPERSTAR', hr: 80 },
    ],
    growth: { atk: 5, def: 9, spd: 3, hp: 52, mp: 12 },
    statMult: { atk: 1.14, def: 1.6, spd: 1.1, hp: 1.55, mp: 1.28 },
    hiddenBonus: { damageCut: 36, statusResist: 45, healPower: 30, counterRate: 18 },
  },
  {
    id: 'DRAGON',
    name: 'ドラゴン',
    tier: 'SPECIAL',
    tierLabel: '特級職',
    iconSymbol: 'whatshot',
    roleLabel: '攻防一体・竜化の覇者',
    description: '海賊か魔法戦士HR80で転職可能。MP3/4消費で竜化し全ステ+250%、大やけどのブレスを放つ。',
    traitName: '竜化変身＆業火ブレス（大やけど）',
    traitDescription: 'MPを3/4消費して変身すると全ステ+250%。敵を「大やけど」(ATK半減・DEF-50%・毎ターン1/8減少)にするブレスが撃てる。',
    colorClass: 'from-purple-700/60 via-rose-900/50 to-slate-950 border-fuchsia-300 text-fuchsia-200',
    requireMode: 'ANY',
    requiredJobs: [
      { jobId: 'PIRATE', hr: 80 },
      { jobId: 'ARMAMENTALIST', hr: 80 },
    ],
    growth: { atk: 9, def: 6, spd: 4, hp: 44, mp: 12 },
    statMult: { atk: 1.44, def: 1.32, spd: 1.2, hp: 1.4, mp: 1.26 },
    hiddenBonus: { spellPower: 40, damageCut: 20, critDamage: 30, counterRate: 16, statusResist: 25 },
  },
  {
    id: 'THUNDER_SAGE',
    name: '天地雷鳴士',
    tier: 'SPECIAL',
    tierLabel: '特級職',
    iconSymbol: 'thunderstorm',
    roleLabel: '四精霊召喚・属性魔導',
    description: '賢者かレンジャーHR80で転職可能。毎ターン「天・地・雷・鳴」の精霊が巡り支援と追撃を行う。',
    traitName: '四精霊降臨＆天地轟雷陣',
    traitDescription: '毎ターン天(回復)・地(堅守)・雷(追撃麻痺)・鳴(火力連撃)の精霊が降臨し、専用奥義「天地轟雷陣」も放てる。',
    colorClass: 'from-yellow-600/50 via-cyan-950/60 to-slate-950 border-yellow-300 text-yellow-200',
    requireMode: 'ANY',
    requiredJobs: [
      { jobId: 'SAGE', hr: 80 },
      { jobId: 'RANGER', hr: 80 },
    ],
    growth: { atk: 6, def: 4, spd: 5, hp: 34, mp: 17 },
    statMult: { atk: 1.22, def: 1.18, spd: 1.28, hp: 1.22, mp: 1.48 },
    hiddenBonus: { spellPower: 48, healPower: 38, statusInflict: 26, mpRegen: 14, dropLuck: 20 },
  },
  {
    id: 'MAJIN',
    name: '魔人',
    tier: 'SPECIAL',
    tierLabel: '特級職',
    iconSymbol: 'all_inclusive',
    roleLabel: '二刀流・会心＆高耐久',
    description: 'バトマスHR80で転職可能。武器の二刀流が可能で、会心の一撃と耐久力に優れた物理アタッカーです。',
    traitName: '二刀流（サブ武器装備可能）',
    traitDescription: '武器を2本同時装備でき、圧倒的な会心率・会心倍率・耐久力を発揮する。',
    colorClass: 'from-red-600/60 via-amber-900/50 to-slate-950 border-amber-200 text-amber-100',
    requireMode: 'ANY',
    requiredJobs: [{ jobId: 'BATTLEMASTER', hr: 80 }],
    growth: { atk: 10, def: 6, spd: 4, hp: 46, mp: 8 },
    statMult: { atk: 1.5, def: 1.32, spd: 1.18, hp: 1.38, mp: 1.05 },
    hiddenBonus: { critRate: 35, critDamage: 50, damageCut: 22, counterRate: 20, doubleAction: 14 },
    dualWield: true,
  },
];

export function getJobById(jobId?: JobId): JobDefinition {
  return JOBS_DATABASE.find(j => j.id === jobId) || JOBS_DATABASE[0];
}

export function isJobUnlocked(job: JobDefinition, jobHrs: Record<string, number> = {}): boolean {
  if (job.tier === 'BASIC' || !job.requiredJobs || job.requiredJobs.length === 0) return true;
  if (job.requireMode === 'ALL') {
    return job.requiredJobs.every(req => (jobHrs[req.jobId] || 1) >= req.hr);
  }
  return job.requiredJobs.some(req => (jobHrs[req.jobId] || 1) >= req.hr);
}

/** Deterministic individual value (個体値) bonus derived from hunter name & active job */
function computeIvSeed(hunter: HunterState): number {
  const str = `${hunter.name}_${hunter.currentJobId || 'WARRIOR'}`;
  let h = 0;
  for (let i = 0; i < str.length; i++) {
    h = (h * 31 + str.charCodeAt(i)) % 10000;
  }
  return h;
}

export function calculateHiddenStats(hunter: HunterState): HiddenStats {
  const job = getJobById(hunter.currentJobId);
  const jobHr = (hunter.jobHrs?.[job.id] || 1);
  const hrScale = Math.floor(jobHr / 10);
  const b = job.hiddenBonus;

  const seed = computeIvSeed(hunter);
  const ivAtk = (seed % 16) + 1;
  const ivDef = ((seed >> 3) % 16) + 1;
  const ivSpd = ((seed >> 5) % 16) + 1;
  const ivMag = ((seed >> 7) % 16) + 1;
  const ivTotal = ivAtk + ivDef + ivSpd + ivMag; // 4..64

  const ivGrade: HiddenStats['ivGrade'] =
    ivTotal >= 54 ? 'S+' :
    ivTotal >= 44 ? 'S' :
    ivTotal >= 34 ? 'A' :
    ivTotal >= 24 ? 'B' : 'C';

  const weaponTierBonus =
    hunter.equippedWeapon.rarity === 'SUSHI' ? 40 :
    hunter.equippedWeapon.rarity === 'INF+' ? 42 :
    hunter.equippedWeapon.rarity === 'INFINITY' ? 35 :
    hunter.equippedWeapon.rarity === 'EX' ? 32 :
    hunter.equippedWeapon.rarity === 'GXR' ? 29 :
    hunter.equippedWeapon.rarity === 'ETR' ? 26 :
    hunter.equippedWeapon.rarity === 'ULTIMATE' ? 24 :
    hunter.equippedWeapon.rarity === 'UNIVERSE' ? 20 :
    hunter.equippedWeapon.rarity === 'EARTH' ? 16 :
    hunter.equippedWeapon.rarity === 'GOD+' ? 12 :
    hunter.equippedWeapon.rarity === 'GOD' ? 8 : 0;

  const usk = hunter.equippedUniqueSkill;
  const food = hunter.foodHiddenBonus || {};
  const accFx = hunter.equippedAccessory?.effects || {};
  const jwl = getEquippedJewelTotals(hunter);
  const wMastery = getWeaponMasteryInfo(hunter.weaponMastery?.[getWeaponMasteryKey(hunter.equippedWeapon)] || 0);
  const aMastery = getArmorMasteryInfo(hunter.armorMastery?.[getArmorMasteryKey(hunter.equippedArmor)] || 0);
  const hearts = getEquippedMonsterHeartTotals(hunter);
  const isCritBoostInf = usk?.specialEffect === 'CRIT_BOOST' || usk?.id?.startsWith('usk_208');
  const isStatusImmuneInf = Boolean(usk?.specialEffect === 'STATUS_IMMUNE' || usk?.id?.startsWith('usk_206') || accFx.statusImmune);

  return {
    critRate: Math.min(98, 8 + (b.critRate || 0) + hrScale + Math.floor(ivAtk / 3) + Math.floor(weaponTierBonus / 2) + (usk?.critBonus || 0) + (food.critRate || 0) + (accFx.critRate || 0) + jwl.critRate + Math.round(wMastery.critBonus) + hearts.critRate + (isCritBoostInf ? 30 : 0)),
    critDamage: 150 + (b.critDamage || 0) + hrScale * 2 + weaponTierBonus + (food.critDamage || 0) + (accFx.critDamage || 0) + jwl.critDamage,
    evasion: Math.min(75, 5 + (b.evasion || 0) + Math.floor(ivSpd / 3) + (food.evasion || 0) + (accFx.evasion || 0) + hearts.evasion),
    spellPower: 100 + (b.spellPower || 0) + hrScale * 2 + ivMag + (food.spellPower || 0),
    healPower: 100 + (b.healPower || 0) + hrScale * 2 + ivMag + (food.healPower || 0),
    statusInflict: Math.min(98, 10 + (b.statusInflict || 0) + Math.floor(hrScale * 1.5) + (food.statusInflict || 0) + (accFx.statusInflict || 0) + jwl.statusInflict),
    statusResist: isStatusImmuneInf ? 100 : Math.min(95, 5 + (b.statusResist || 0) + hrScale + Math.floor(ivDef / 3) + (food.statusResist || 0)),
    damageCut: Math.min(80, (b.damageCut || 0) + Math.floor(hrScale / 2) + (food.damageCut || 0) + (accFx.damageCut || 0) + jwl.damageCut + Math.round(aMastery.damageCutBonus)),
    counterRate: Math.min(70, (b.counterRate || 0) + Math.floor(ivDef / 4) + (food.counterRate || 0)),
    doubleAction: Math.min(65, (b.doubleAction || 0) + Math.floor(hrScale / 3) + (food.doubleAction || 0)),
    mpRegen: 2 + (b.mpRegen || 0) + Math.floor(hrScale / 2) + (food.mpRegen || 0) + (accFx.regenMp || 0),
    dropLuck: 100 + (b.dropLuck || 0) + hrScale + (usk?.dropBonus || 0) + (food.dropLuck || 0) + (accFx.dropLuck || 0) + jwl.dropLuck + hearts.dropLuck,
    gachaLuck: food.gachaLuck || 0,
    ivGrade,
    ivTotal,
  };
}

export function getEffectiveHunterStats(hunter: HunterState) {
  const job = getJobById(hunter.currentJobId);
  const usk = hunter.equippedUniqueSkill;
  const accFx = hunter.equippedAccessory?.effects || {};
  const jwl = getEquippedJewelTotals(hunter);
  const wMastery = getWeaponMasteryInfo(hunter.weaponMastery?.[getWeaponMasteryKey(hunter.equippedWeapon)] || 0);
  const aMastery = getArmorMasteryInfo(hunter.armorMastery?.[getArmorMasteryKey(hunter.equippedArmor)] || 0);
  const hearts = getEquippedMonsterHeartTotals(hunter);
  const subAtk = job.dualWield && hunter.subWeapon ? Math.floor(hunter.subWeapon.atk * 0.85) : 0;
  const subSpd = job.dualWield && hunter.subWeapon ? Math.floor(hunter.subWeapon.spd * 0.5) : 0;
  const rawAtk = hunter.baseAtk + hunter.equippedWeapon.atk + subAtk + (usk?.atkBonus || 0) + hearts.atk;
  const rawDef = hunter.baseDef + hunter.equippedArmor.def + (usk?.defBonus || 0) + hearts.def;
  const rawSpd = hunter.baseSpd + hunter.equippedWeapon.spd + hunter.equippedArmor.spd + subSpd + (usk?.spdBonus || 0) + hearts.spd;
  const dmgMult = usk?.damageMult || 1;
  const accAtkMult = 1 + ((accFx.atkPct || 0) + jwl.atkPct + wMastery.atkPctBonus + hearts.atkPct) / 100;
  const accDefMult = 1 + ((accFx.defPct || 0) + jwl.defPct + aMastery.defPctBonus + hearts.defPct) / 100;
  const accSpdMult = 1 + ((accFx.spdPct || 0) + jwl.spdPct) / 100;
  const accHpMult = 1 + ((accFx.hpPct || 0) + jwl.hpPct + aMastery.hpPctBonus + hearts.hpPct) / 100;
  const accMpMult = 1 + ((accFx.mpPct || 0) + jwl.mpPct) / 100;

  return {
    atk: Math.max(1, Math.floor(rawAtk * job.statMult.atk * dmgMult * accAtkMult)),
    def: Math.max(1, Math.floor(rawDef * job.statMult.def * accDefMult)),
    spd: Math.max(1, Math.floor(rawSpd * job.statMult.spd * accSpdMult)),
    maxHp: Math.max(10, Math.floor((hunter.maxHp + (usk?.hpBonus || 0) + hearts.hp) * job.statMult.hp * accHpMult)),
    maxMp: Math.max(5, Math.floor((hunter.maxMp + hearts.mp) * job.statMult.mp * accMpMult)),
    job,
    subAtk,
    jewelTotals: jwl,
    weaponMastery: wMastery,
    armorMastery: aMastery,
    monsterHeartTotals: hearts,
    hidden: calculateHiddenStats(hunter),
  };
}

/** Combat ranking PT: 討伐数 × 10 + HR × 100 */
export function calculatePowerScore(hunter: HunterState): number {
  const clearedCount = Array.isArray(hunter.clearedQuestIds) ? hunter.clearedQuestIds.length : 0;
  const totalKills = Math.max(Number(hunter.totalKills) || 0, clearedCount);
  const hr = Math.max(1, Number(hunter.hr) || 1);
  return Math.max(0, Math.floor(totalKills * 10 + hr * 100));
}
