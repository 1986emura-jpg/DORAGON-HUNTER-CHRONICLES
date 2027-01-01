/**
 * DORAGON HUNTER CHRONICLES - Google Apps Script 最新完全版バックエンド
 *
 * 【更新内容】
 * ・アカウント登録時に全200種の固有スキル（N〜INF）から完全ランダムで1つ付与
 * ・リリース特典（10,000 G ＋ 1,500 竜晶石）受取API (/api/account/claim-release-bonus)
 * ・チャットルーム分離（全体 / 雑談 / 攻略情報 / 周回募集 / 祝福の報告）※祝福は全体に出ません
 * ・マーケット拡張（武器 / 防具 / 技 / 魔物 / 固有スキル / 素材）
 * ・総合ランキング＆PvPランキングの1週間シーズン決算（1位30,000竜晶石〜50位3,000竜晶石）
 * ・オンライン対戦（非同期PvP対戦・ポイント奪い合い・戦歴）
 * ・ギルド作成 / 参加 / 脱退 / ギルド内チャット / ギルド対決
 * ・初期化関数（エディタ上部の「実行」ボタンから直接選択可能）:
 *   - INITIALIZE_ALL_SHEETS()    → 全シートを初期化（ヘッダー保持・全キャッシュ消去）
 *   - INITIALIZE_KEEP_ACCOUNTS() → アカウントとセーブだけ残して他を初期化
 *   - resetSpreadsheet()         → 全シート初期化
 *   - resetExceptAccounts()      → アカウント残して初期化
 * ・お詫び補償（対象17名限定・1人1回受取）API (/api/account/claim-apology-bonus)
 */

// ==================== Apps Script エディタの「実行」ボタン用 ====================

function INITIALIZE_ALL_SHEETS() {
  resetSpreadsheet();
}

function INITIALIZE_KEEP_ACCOUNTS() {
  resetExceptAccounts();
}

// お詫び補償対象アカウント（PT高いランキング順・18名限定）
const APOLOGY_REWARDS = [
  { rank: 1, name: '無名の均衡', gems: 15000, gold: 30000 },
  { rank: 2, name: 'Rumuu', gems: 12500, gold: 20000 },
  { rank: 3, name: '変な人', gems: 10000, gold: 15000 },
  { rank: 4, name: 'さくさくパンダ', gems: 7500, gold: 10000 },
  { rank: 5, name: 'あざみ', gems: 5000, gold: 8000 },
  { rank: 6, name: '74ニキ', gems: 3000, gold: 6000 },
  { rank: 7, name: 'サクサクゆう', gems: 3000, gold: 6000 },
  { rank: 8, name: 'KAITO_HOSHINO', gems: 3000, gold: 6000 },
  { rank: 9, name: 'ガブガッキー', gems: 3000, gold: 6000 },
  { rank: 10, name: 'トカゲ', gems: 3000, gold: 6000 },
  { rank: 11, name: 'point_', gems: 1500, gold: 5000 },
  { rank: 12, name: 'すみまる', gems: 1500, gold: 5000 },
  { rank: 13, name: 'sk_87', gems: 1500, gold: 5000 },
  { rank: 14, name: '野獣先輩', gems: 1500, gold: 5000 },
  { rank: 15, name: '！？', gems: 1500, gold: 5000 },
  { rank: 16, name: '終　了', gems: 1500, gold: 5000 },
  { rank: 17, name: 'ソ連', gems: 1500, gold: 5000 },
  { rank: 18, name: 'adgjmptw', gems: 1500, gold: 5000 },
];

function getApologyReward_(name) {
  const key = normalizeName_(name);
  if (!key) return null;
  for (let i = 0; i < APOLOGY_REWARDS.length; i++) {
    if (normalizeName_(APOLOGY_REWARDS[i].name) === key) return APOLOGY_REWARDS[i];
  }
  return null;
}

const SHEET_ACCOUNTS = 'accounts';
const SHEET_SAVES = 'saves';
const SHEET_SESSIONS = 'sessions';
const SHEET_MARKET = 'market';
const SHEET_FRIENDS = 'friends';
const SHEET_FRIEND_REQS = 'friendRequests';
const SHEET_CHAT = 'chat';
const SHEET_RANKING = 'ranking';
const SHEET_PVP_LOGS = 'pvpLogs';
const SHEET_GUILDS = 'guilds';
const SHEET_GUILD_LOGS = 'guildBattleLogs';
const SHEET_SEASONS = 'seasons';
const SHEET_MAIL = 'mail';

const CHUNK_SIZE = 42000;
const SESSION_TTL_MS = 1000 * 60 * 60 * 24 * 7;
const WEEK_MS = 1000 * 60 * 60 * 24 * 7;
const VALID_CHAT_ROOMS = ['ALL', 'TALK', 'GUIDE', 'FARM', 'BLESSING'];

const JOB_LABELS = {
  WARRIOR: '戦士',
  MARTIAL_ARTIST: '武闘家',
  MAGE: '魔法使い',
  PRIEST: '僧侶',
  THIEF: '盗賊',
  DANCER: '踊り子',
  BATTLEMASTER: 'バトルマスター',
  SAGE: '賢者',
  RANGER: 'レンジャー',
  ARMAMENTALIST: '魔法戦士',
  PALADIN: 'パラディン',
  SUPERSTAR: 'スーパースター',
  PIRATE: '海賊',
  GODHAND: 'ゴッドハンド',
  ARCHMAGE: '大魔道士',
  HIGH_PRIEST: '大神官',
  NINJA: 'ニンジャ',
  SPELLBLADE: '魔剣士',
  GUARDIAN: '守り人',
  DRAGON: 'ドラゴン',
  THUNDER_SAGE: '天地雷鳴士',
  MAJIN: '魔人',
};

// 全200種の固有スキル（N〜INF）
const UNIQUE_SKILL_TUPLES = [["usk_001","見習いの闘志","N","NONE","OFFENSE",7,3,2,13,1,1,2,1.03,"少しだけ攻撃の切れ味が増す。"],["usk_002","早歩きの癖","N","NONE","SPEED",3,3,6,14,1,1,2,1.02,"普段よりわずかに足取りが軽くなる。"],["usk_003","頑健な体つき","N","NONE","DEFENSE",4,8,2,34,1,1,2,1.02,"打たれ強さが少しだけ向上する。"],["usk_004","薬草の見分け","N","NONE","FORTUNE",3,3,2,13,1,4,5,1.02,"採取や戦利品をわずかに見つけやすい。"],["usk_005","朝練の成果","N","NONE","OFFENSE",8,3,2,14,1,1,2,1.03,"基本の素振りで筋力が鍛えられている。"],["usk_006","深呼吸の習慣","N","NONE","SUPPORT",3,6,2,24,1,1,2,1.02,"戦闘中に気持ちを落ち着かせやすい。"],["usk_007","石ころ投げ","N","NONE","OFFENSE",8,3,2,14,1,1,2,1.03,"隙を見て小石で牽制する小技。"],["usk_008","軽装の心得","N","NONE","SPEED",4,3,6,15,1,1,2,1.02,"防具の重みを逃がして動きやすい。"],["usk_009","小銭拾い","N","NONE","FORTUNE",3,3,2,14,1,4,5,1.02,"討伐後の掘り出し物に気づきやすい。"],["usk_010","丈夫な胃腸","N","NONE","DEFENSE",4,8,2,34,1,1,2,1.02,"わずかに体力上限が底上げされる。"],["usk_011","火起こしの勘","N","FIRE","MAGIC",6,3,2,13,1,1,2,1.02,"炎の扱いにほんの少し慣れている。"],["usk_012","水辺の感覚","N","WATER","SUPPORT",4,6,2,26,1,1,2,1.02,"水場でも足がもつれにくい。"],["usk_013","静電気体質","N","THUNDER","SPEED",4,3,6,15,1,1,2,1.02,"わずかに反応速度が鋭くなる。"],["usk_014","寒さ慣れ","N","ICE","DEFENSE",3,8,2,32,1,1,2,1.02,"冷気による体のこわばりを軽減。"],["usk_015","夜目の利き","N","DARK","FORTUNE",4,3,2,15,1,4,5,1.02,"暗がりでも落とし物を見逃しにくい。"],["usk_016","祈りの習慣","N","HOLY","SUPPORT",3,6,2,25,1,1,2,1.02,"穏やかな心が守りの意識を高める。"],["usk_017","竜鱗の観察","N","DRAGON","SLAYER",7,3,2,14,1,1,2,1.03,"竜の動きを少しだけ読み取れる。"],["usk_018","素直な成長","N","NONE","FORTUNE",3,3,2,13,1,4,5,1.02,"戦闘から得られる経験が少し増える。"],["usk_019","研ぎ師の真似事","N","NONE","OFFENSE",7,3,2,14,1,1,2,1.03,"刃先を少しだけ鋭く保てる。"],["usk_020","盾構えの基礎","N","NONE","DEFENSE",4,8,2,34,1,1,2,1.02,"とっさの防御が少し上手い。"],["usk_021","抜け目のなさ","N","NONE","SPEED",3,3,5,13,1,1,2,1.02,"相手の隙をわずかに狙いやすい。"],["usk_022","気まぐれ会心","N","NONE","OFFENSE",8,3,2,14,1,1,2,1.03,"ごく稀に鋭い一撃が出る。"],["usk_023","頑固一徹","N","NONE","DEFENSE",3,7,2,30,1,1,2,1.02,"簡単には怯まない芯の強さ。"],["usk_024","荷造りの達人","N","NONE","FORTUNE",4,3,2,14,1,4,5,1.02,"戦利品を少し多く持ち帰れる。"],["usk_025","体力温存","N","NONE","SUPPORT",4,6,2,28,1,1,2,1.02,"無駄な動きを減らして体力を保つ。"],["usk_026","風読みの入門","N","NONE","SPEED",3,3,5,14,1,1,2,1.02,"風向きを読んで踏み込みが速くなる。"],["usk_027","木霊のささやき","N","HOLY","FORTUNE",4,3,2,15,1,4,5,1.02,"自然の気配から学びを得る。"],["usk_028","獣道案内","N","NONE","SPEED",3,3,5,13,1,1,2,1.02,"荒れた足場でも素早く駆け抜ける。"],["usk_029","小柄な俊敏","N","NONE","SPEED",4,3,6,14,1,1,2,1.02,"重心を低く保って攻撃をかわしやすい。"],["usk_030","諦めない心","N","NONE","DEFENSE",4,8,2,35,1,1,2,1.02,"どんな相手にも立ち向かう小さな勇気。"],["usk_031","熟練の踏み込み","UC","NONE","OFFENSE",14,6,4,26,3,2,3,1.07,"間合いを一気に詰めて斬り込む。"],["usk_032","鉄壁の呼吸","UC","NONE","DEFENSE",7,15,4,64,2,2,3,1.05,"衝撃を逃がす呼吸法を身につけている。"],["usk_033","疾風の足裁き","UC","NONE","SPEED",7,6,12,30,2,2,3,1.05,"連続して位置を入れ替えやすい。"],["usk_034","鋭い観察眼","UC","NONE","OFFENSE",14,6,4,27,3,2,3,1.07,"敵の弱点位置を見抜きやすい。"],["usk_035","トレジャー感覚","UC","NONE","FORTUNE",7,6,4,29,2,8,9,1.05,"希少な素材の気配を感じ取る。"],["usk_036","炎撃の心得","UC","FIRE","MAGIC",12,6,4,26,2,2,3,1.05,"火を纏った攻撃の威力が上がる。"],["usk_037","水流の心得","UC","WATER","SUPPORT",7,12,4,52,2,2,3,1.05,"しなやかな動きで守りが安定する。"],["usk_038","雷撃の心得","UC","THUNDER","SPEED",7,6,12,30,2,2,3,1.05,"閃光のように初撃が速くなる。"],["usk_039","氷結の心得","UC","ICE","DEFENSE",7,15,4,63,2,2,3,1.05,"冷静沈着な判断で被弾を減らす。"],["usk_040","闇夜の心得","UC","DARK","OFFENSE",16,6,4,29,3,2,3,1.07,"敵の死角を突く一撃が得意。"],["usk_041","聖光の心得","UC","HOLY","SUPPORT",7,11,4,49,2,2,3,1.05,"澄んだ精神が身体能力を支える。"],["usk_042","竜狩りの手引き","UC","DRAGON","SLAYER",14,6,4,28,2,2,3,1.07,"大型魔物との立ち回りに慣れている。"],["usk_043","鍛冶場の経験","UC","FIRE","OFFENSE",16,6,4,30,3,2,3,1.07,"重たい武具を難なく振り回せる。"],["usk_044","堅実な学習","UC","NONE","FORTUNE",7,6,4,27,2,8,9,1.05,"討伐から吸収できる経験値が増える。"],["usk_045","受け流しの型","UC","NONE","DEFENSE",7,16,4,68,2,2,3,1.05,"刃の角度を変えて威力を殺す。"],["usk_046","見切り発車","UC","THUNDER","SPEED",7,6,11,27,2,2,3,1.05,"誰よりも早く行動を起こせる。"],["usk_047","弱点狙撃","UC","NONE","OFFENSE",15,6,4,29,3,2,3,1.07,"急所へ会心の一撃を叩き込みやすい。"],["usk_048","タフガイ","UC","NONE","DEFENSE",6,14,4,60,2,2,3,1.05,"鍛え抜かれた肉体で最大HPが増加。"],["usk_049","剥ぎ取り上手","UC","NONE","FORTUNE",7,6,4,28,2,8,9,1.05,"魔物から素材を丁寧に採取できる。"],["usk_050","集中維持","UC","NONE","MAGIC",13,6,4,30,2,2,3,1.05,"戦闘中ずっと集中力を途切れさせない。"],["usk_051","軽身の術","UC","NONE","SPEED",7,6,11,27,2,2,3,1.05,"重装備でも俊敏さを保てる。"],["usk_052","野性の直感","UC","NONE","FORTUNE",7,6,4,29,2,8,9,1.05,"危機と好機を本能的に嗅ぎ分ける。"],["usk_053","剛腕の素質","UC","NONE","OFFENSE",14,6,4,26,3,2,3,1.07,"生まれつき腕力が強く威力が増す。"],["usk_054","氷の平静","UC","ICE","SUPPORT",7,12,4,52,2,2,3,1.05,"動じない心が防御と会心を支える。"],["usk_055","火花の反撃","UC","FIRE","OFFENSE",16,6,4,30,3,2,3,1.07,"攻防一体で切り返す戦法。"],["usk_056","潮騒の加護","UC","WATER","DEFENSE",7,15,4,63,2,2,3,1.05,"波のように受け流して立ち回る。"],["usk_057","影踏み","UC","DARK","SPEED",7,6,12,29,2,2,3,1.05,"相手の背後に素早く回り込む。"],["usk_058","竜脈の勘","UC","DRAGON","FORTUNE",7,6,4,26,2,8,9,1.05,"大地の力から経験と運を引き寄せる。"],["usk_059","狩人の集中","R","NONE","OFFENSE",25,10,7,46,5,4,5,1.11,"一撃ごとに精度と威力が高まる。"],["usk_060","鋼鉄の意志","R","NONE","DEFENSE",12,28,7,116,3,4,5,1.08,"強大な攻撃にも揺るがない守り。"],["usk_061","一閃の才","R","THUNDER","SPEED",13,11,21,53,3,4,5,1.08,"刹那の加速で先制を取りやすい。"],["usk_062","紅蓮の血脈","R","FIRE","OFFENSE",26,10,7,48,5,4,5,1.11,"燃え上がる闘志が攻撃力を底上げ。"],["usk_063","蒼流の型","R","WATER","SUPPORT",13,22,8,96,3,4,5,1.08,"流れを制し攻守の調和を保つ。"],["usk_064","白霜の眼差し","R","ICE","OFFENSE",25,10,7,47,5,4,5,1.11,"冷徹に急所を射抜き会心率が上昇。"],["usk_065","紫電の反射","R","THUNDER","SPEED",13,11,20,50,3,4,5,1.08,"稲妻のごとき反射神経を誇る。"],["usk_066","影渡りの技","R","DARK","SPEED",13,12,22,54,3,4,5,1.08,"気配を絶ち素早く切り込む。"],["usk_067","光明の加護","R","HOLY","DEFENSE",12,27,7,113,3,4,5,1.08,"柔らかな光が身体を守り抜く。"],["usk_068","対竜戦術","R","DRAGON","SLAYER",25,11,8,52,5,4,5,1.11,"竜種のブレスと爪を見切る戦術眼。"],["usk_069","強運の導き","R","NONE","FORTUNE",12,10,7,47,3,11,14,1.08,"希少素材のドロップ率が向上する。"],["usk_070","戦場の学び","R","NONE","FORTUNE",13,11,7,51,3,11,14,1.08,"強敵からより多くの経験を吸収。"],["usk_071","剛剣の極み","R","NONE","OFFENSE",29,12,8,54,5,4,5,1.11,"一太刀に全身の重みを乗せる。"],["usk_072","金剛の皮膚","R","NONE","DEFENSE",12,27,7,115,3,4,5,1.08,"鍛え上げられた堅牢な防御体質。"],["usk_073","先陣の矜持","R","FIRE","SPEED",13,11,21,53,3,4,5,1.08,"常に最前線で先に動く気迫。"],["usk_074","急所看破","R","DARK","OFFENSE",26,10,7,48,5,4,5,1.11,"防御の薄い箇所を確実に斬り裂く。"],["usk_075","生命の泉","R","WATER","SUPPORT",13,22,8,95,3,4,5,1.08,"溢れる生命力で最大HPが大きく上昇。"],["usk_076","風斬りの舞","R","NONE","SPEED",12,10,19,46,3,4,5,1.08,"風の如き連撃のテンポを生む。"],["usk_077","魔力同調","R","HOLY","MAGIC",22,11,7,50,3,4,5,1.08,"属性の力を効率よく刃に宿す。"],["usk_078","狩猟本能","R","NONE","SLAYER",26,11,8,53,5,4,5,1.11,"獲物を追い詰めるほど力を発揮する。"],["usk_079","氷刃の冴え","R","ICE","MAGIC",22,10,7,48,3,4,5,1.08,"冴えわたる冷気が一撃を鋭利にする。"],["usk_080","雷鳴の鼓動","R","THUNDER","OFFENSE",28,11,8,52,5,4,5,1.11,"高ぶる鼓動が斬撃を加速させる。"],["usk_081","闇喰いの刃","R","DARK","SLAYER",23,10,7,47,5,4,5,1.11,"闇の気を纏い強敵を削る。"],["usk_082","聖盾の誓い","R","HOLY","DEFENSE",13,28,7,117,3,4,5,1.08,"仲間を背に揺るがず耐え抜く。"],["usk_083","古き竜の記憶","R","DRAGON","MAGIC",24,12,8,54,3,4,5,1.08,"竜の咆哮に呼応し力が高まる。"],["usk_084","熟練の鑑定眼","R","NONE","FORTUNE",12,10,7,49,3,11,14,1.08,"戦利品の目利きが際立つ。"],["usk_085","烈火の闘気","SR","FIRE","OFFENSE",41,17,11,77,8,5,7,1.17,"灼熱の闘気が全攻撃を大きく強化。"],["usk_086","深海の加護","SR","WATER","DEFENSE",21,46,12,193,5,5,7,1.12,"重厚な水圧のような守護を得る。"],["usk_087","迅雷の体術","SR","THUNDER","SPEED",22,19,36,89,5,5,7,1.12,"電撃的速度で敵を翻弄する。"],["usk_088","絶対零心の構え","SR","ICE","DEFENSE",20,45,12,187,5,5,7,1.12,"極限まで研ぎ澄まされた冷静な守り。"],["usk_089","漆黒の刃心","SR","DARK","OFFENSE",46,19,13,87,8,5,7,1.17,"闇の集中力で致命打を生み出す。"],["usk_090","黎明の祈祷","SR","HOLY","SUPPORT",20,33,12,145,5,5,7,1.12,"朝日の加護で全能力を均衡強化。"],["usk_091","飛竜殺しの勘","SR","DRAGON","SLAYER",41,18,12,84,7,5,7,1.17,"空駆ける竜を確実に撃ち落とす。"],["usk_092","黄金の嗅覚","SR","NONE","FORTUNE",22,19,13,90,5,17,22,1.12,"レア素材を引き寄せる卓越した運。"],["usk_093","鬼才の閃き","SR","NONE","FORTUNE",20,17,12,81,5,17,22,1.12,"経験値を急速に吸収する天賦の才。"],["usk_094","崩撃の理","SR","NONE","OFFENSE",47,19,13,87,8,5,7,1.17,"相手の体勢を崩し大ダメージを与える。"],["usk_095","城壁の守護","SR","NONE","DEFENSE",20,44,12,183,5,5,7,1.12,"難攻不落の城塞のごとき防御力。"],["usk_096","神速の抜刀","SR","THUNDER","SPEED",21,18,34,85,5,5,7,1.12,"抜き打ちの一閃で勝敗を決する。"],["usk_097","業火纏い","SR","FIRE","MAGIC",41,19,13,91,5,5,7,1.12,"燃え盛る火炎を武具に定着させる。"],["usk_098","激流返し","SR","WATER","OFFENSE",44,18,12,82,8,5,7,1.17,"敵の勢いを利用して倍返しする。"],["usk_099","銀氷の牙","SR","ICE","SLAYER",43,19,13,88,7,5,7,1.17,"硬い甲殻をも砕く氷の鋭撃。"],["usk_100","夜叉の眼","SR","DARK","OFFENSE",43,17,12,80,8,5,7,1.17,"修羅の洞察で会心率を大幅向上。"],["usk_101","聖騎士の威風","SR","HOLY","DEFENSE",21,47,13,199,5,5,7,1.12,"気高い威厳が敵の威力を減衰する。"],["usk_102","竜脈共振","SR","DRAGON","MAGIC",35,17,11,77,5,5,7,1.12,"大地の竜脈から魔力を引き出す。"],["usk_103","獅子奮迅","SR","NONE","OFFENSE",45,18,12,83,8,5,7,1.17,"追い込まれるほど猛威を振るう。"],["usk_104","鉄壁不屈","SR","NONE","DEFENSE",22,49,13,207,5,5,7,1.12,"致命傷すら耐え凌ぐ強靭な身体。"],["usk_105","疾風怒濤","SR","THUNDER","SPEED",20,17,32,81,5,5,7,1.12,"休む間もなく攻め立てる連撃癖。"],["usk_106","幸運の星回り","SR","HOLY","FORTUNE",22,19,13,87,5,17,22,1.12,"常に良い巡り合わせを引き寄せる。"],["usk_107","猛獣の威圧","SR","NONE","SLAYER",38,17,12,78,7,5,7,1.17,"強敵に気圧されない圧倒的気迫。"],["usk_108","双極の呼吸","SR","NONE","SUPPORT",21,36,12,156,5,5,7,1.12,"攻めと守りの切り替えが神業。"],["usk_109","紅蓮覇王の闘志","SSR","FIRE","OFFENSE",69,28,19,129,12,8,11,1.24,"灼熱の覇気が一撃を極限まで高める。"],["usk_110","蒼穹水神の護り","SSR","WATER","DEFENSE",35,77,20,322,7,8,11,1.18,"大海を統べる水神の鉄壁なる加護。"],["usk_111","雷神の閃光","SSR","THUNDER","SPEED",37,32,60,148,7,8,11,1.18,"視認不可能な神速の一閃を放つ。"],["usk_112","氷帝の冷徹眼","SSR","ICE","OFFENSE",72,29,20,134,12,8,11,1.24,"絶対的な見切りで会心を連発する。"],["usk_113","冥界の契約者","SSR","DARK","SLAYER",70,31,21,144,11,8,11,1.24,"深淵の力を借りて強敵を屠る。"],["usk_114","熾天使の祝福","SSR","HOLY","SUPPORT",33,56,19,242,7,8,11,1.18,"聖なる翼の加護で全能力が飛躍。"],["usk_115","古龍殺しの宿命","SSR","DRAGON","SLAYER",68,30,21,140,11,8,11,1.24,"古龍種に対し圧倒的な力を発揮。"],["usk_116","黄金竜の加護","SSR","HOLY","FORTUNE",37,32,22,150,7,25,32,1.18,"莫大な運と経験をもたらす祝福。"],["usk_117","無双の剛力","SSR","NONE","OFFENSE",73,29,20,136,12,8,11,1.24,"天地を揺るがす規格外の膂力。"],["usk_118","不沈の要塞","SSR","NONE","DEFENSE",36,81,21,338,7,8,11,1.18,"いかなる猛攻も弾き返す究極の守り。"],["usk_119","音速の幻影","SSR","THUNDER","SPEED",33,28,53,132,7,8,11,1.18,"残像を残すほどの圧倒的俊敏性。"],["usk_120","天眼通","SSR","HOLY","OFFENSE",76,30,21,141,12,8,11,1.24,"あらゆる弱点と軌道を先読みする。"],["usk_121","魔炎覚醒","SSR","FIRE","MAGIC",68,32,22,151,7,8,11,1.18,"内なる炎が限界を超えて燃え上がる。"],["usk_122","極氷結界","SSR","ICE","DEFENSE",34,76,20,319,7,8,11,1.18,"万物を凍てつかせる防護の壁。"],["usk_123","深淵の覇者","SSR","DARK","OFFENSE",79,32,22,147,12,8,11,1.24,"闇を従え凄まじい威力を引き出す。"],["usk_124","竜血の覚醒","SSR","DRAGON","OFFENSE",71,29,20,133,12,8,11,1.24,"古代の竜血が全身に脈打つ。"],["usk_125","戦神の導き","SSR","NONE","SLAYER",69,31,21,143,11,8,11,1.24,"数多の激戦を制した戦いの才能。"],["usk_126","百発百中の勘","SSR","NONE","OFFENSE",69,28,19,129,12,8,11,1.24,"急所へ完璧に刃を通す精度。"],["usk_127","大海原の生命力","SSR","WATER","DEFENSE",35,77,20,322,7,8,11,1.18,"枯れることのない莫大な体力。"],["usk_128","星詠みの智慧","SSR","HOLY","FORTUNE",37,32,22,148,7,25,32,1.18,"成長速度と獲得運が大幅に上昇。"],["usk_129","雷鳴の極意","SSR","THUNDER","MAGIC",60,29,20,134,7,8,11,1.18,"稲妻の破壊力を自在に制御する。"],["usk_130","修羅の凱歌","SSR","DARK","OFFENSE",77,31,21,144,12,8,11,1.24,"強大な敵ほど闘志が沸騰する。"],["usk_131","覇竜の威光","UR","DRAGON","LEGEND",103,88,63,368,18,23,33,1.35,"竜王すら一目置く圧倒的な存在感。"],["usk_132","太陽神の剛炎","UR","FIRE","OFFENSE",119,48,33,222,18,11,15,1.35,"太陽のごとき灼熱の一撃を放つ。"],["usk_133","海王神の激震","UR","WATER","SLAYER",114,51,35,237,16,11,15,1.35,"大津波のごとく敵陣を飲み込む。"],["usk_134","天雷の裁き","UR","THUNDER","SPEED",54,46,86,215,10,11,15,1.26,"神速の落雷となって弱点を貫く。"],["usk_135","永久凍土の誓い","UR","ICE","DEFENSE",58,128,34,536,10,11,15,1.26,"決して融けない絶氷の守護を得る。"],["usk_136","漆黒皇帝の権能","UR","DARK","OFFENSE",112,45,31,208,18,11,15,1.35,"暗黒の覇権であらゆる防壁を粉砕。"],["usk_137","聖王の奇跡","UR","HOLY","SUPPORT",56,96,33,416,10,11,15,1.26,"全能力を大幅に押し上げる聖加護。"],["usk_138","運命の幸運児","UR","NONE","FORTUNE",60,51,35,240,10,34,45,1.26,"稀代の強運が秘宝と成長を招く。"],["usk_139","一騎当千","UR","NONE","OFFENSE",116,47,32,217,18,11,15,1.35,"千の軍勢に匹敵する破格の武勇。"],["usk_140","不滅の肉体","UR","NONE","DEFENSE",58,129,34,541,10,11,15,1.26,"神話級の耐久力で死線を越える。"],["usk_141","刹那の支配者","UR","THUNDER","SPEED",53,45,85,211,10,11,15,1.26,"一瞬の中に無限の攻防を刻む。"],["usk_142","竜魂統合","UR","DRAGON","MAGIC",101,48,33,226,10,11,15,1.26,"竜の魂と共振し魔力を極大化。"],["usk_143","獄炎の覇道","UR","FIRE","SLAYER",117,52,36,242,16,11,15,1.35,"あらゆる鱗と鎧を焼き溶かす。"],["usk_144","極星の閃刃","UR","HOLY","OFFENSE",118,47,32,220,18,11,15,1.35,"星の光を刃に変え神域の会心を放つ。"],["usk_145","虚影の舞踏","UR","DARK","SPEED",59,50,95,235,10,11,15,1.26,"影の如く敵の攻撃をすり抜ける。"],["usk_146","氷神の加護","UR","ICE","MAGIC",95,46,31,213,10,11,15,1.26,"絶対零度の冴えが攻撃を倍化する。"],["usk_147","戦帝の覇気","UR","NONE","LEGEND",114,98,70,408,18,23,33,1.35,"戦場のすべてを支配する王者の力。"],["usk_148","古神の慧眼","UR","HOLY","FORTUNE",52,44,30,206,10,34,45,1.26,"真理を見通し膨大な報酬を得る。"],["usk_149","星界竜の王権","LR","DRAGON","LEGEND",161,138,99,575,23,31,46,1.48,"星々を統べる古龍の伝説的加護。"],["usk_150","紅蓮神帝の業火","LR","FIRE","OFFENSE",186,74,51,347,23,14,21,1.48,"星を焦がす神炎が全攻撃を極限強化。"],["usk_151","蒼天雷帝の迅雷","LR","THUNDER","SPEED",93,80,149,371,13,14,21,1.35,"光の速度で敵を断ち切る神の雷撃。"],["usk_152","聖銀白竜の祝福","LR","HOLY","SUPPORT",84,144,50,624,13,14,21,1.35,"純白の神気が攻守速すべてを昇華。"],["usk_153","冥王の絶対命令","LR","DARK","SLAYER",174,77,53,361,20,14,21,1.48,"死の宣告を宿し強大な敵を崩壊させる。"],["usk_154","絶対零度の支配","LR","ICE","DEFENSE",81,180,48,756,13,14,21,1.35,"敵の猛攻すら凍てつかせる神の守護。"],["usk_155","天運招来","LR","NONE","FORTUNE",88,75,52,350,13,46,63,1.35,"世界の理すら味方につける奇跡の運。"],["usk_156","神話級の豪腕","LR","NONE","OFFENSE",201,80,55,375,23,14,21,1.48,"山脈を両断する伝説の剛力。"],["usk_157","金剛不壊・極","LR","NONE","DEFENSE",85,188,50,788,13,14,21,1.35,"いかなる災害にも屈しない神鋼の体。"],["usk_158","時空跳躍の反射","LR","THUNDER","SPEED",91,78,146,364,13,14,21,1.35,"時を越えるような圧倒的機動力。"],["usk_159","深海の覇竜心","LR","WATER","DEFENSE",82,182,48,764,13,14,21,1.35,"果てなき生命力と堅牢さを宿す。"],["usk_160","極限開眼","LR","HOLY","OFFENSE",189,76,52,354,23,14,21,1.48,"真の弱点を穿つ究極の洞察力。"],["usk_161","黒龍の系譜","LR","DRAGON","SLAYER",182,81,56,378,20,14,21,1.48,"災厄の黒龍に匹敵する破壊の血筋。"],["usk_162","星辰の導き","LR","HOLY","FORTUNE",86,74,51,343,13,46,63,1.35,"星座の加護で経験値と運が飛躍。"],["usk_163","破滅の鼓動","LR","DARK","OFFENSE",197,79,54,368,23,14,21,1.48,"一撃ごとに破滅的な衝撃を刻む。"],["usk_164","禁忌の竜紋章","SEC","DRAGON","LEGEND",232,199,143,828,30,39,62,1.64,"封印されし古の竜紋が全能力を解放。"],["usk_165","天魔覆滅の刃","SEC","DARK","OFFENSE",267,107,74,499,30,18,29,1.64,"神も魔も等しく断ち切る禁忌の斬撃。"],["usk_166","暁光の神聖領域","SEC","HOLY","DEFENSE",134,296,79,1240,17,18,29,1.46,"聖なる結界が持ち主を絶対守護。"],["usk_167","雷光神速・絶","SEC","THUNDER","SPEED",121,104,194,484,17,18,29,1.46,"雷鳴が届く前にすべてを切り伏せる。"],["usk_168","灼熱星核の脈動","SEC","FIRE","OFFENSE",278,111,76,519,30,18,29,1.64,"恒星の核に匹敵する破壊エネルギー。"],["usk_169","永劫氷河の王冠","SEC","ICE","DEFENSE",117,259,69,1088,17,18,29,1.46,"時を止める極寒の守護を纏う。"],["usk_170","深淵水帝の渦","SEC","WATER","SLAYER",243,108,74,504,26,18,29,1.64,"万物を飲み込む底知れぬ魔流。"],["usk_171","秘宝共鳴の奇跡","SEC","NONE","FORTUNE",135,116,79,539,17,57,86,1.46,"超希少な素材と経験を引き寄せる。"],["usk_172","孤高の覇者","SEC","NONE","LEGEND",244,210,151,873,30,39,62,1.64,"ただ一人頂に立つ者の圧倒的資質。"],["usk_173","終焉の予知","SEC","DARK","OFFENSE",281,112,77,524,30,18,29,1.64,"敵の終末を見通し確実に急所を貫く。"],["usk_174","神竜覚醒の誓約","SEC","DRAGON","LEGEND",237,203,146,846,30,39,62,1.64,"竜神の加護を全身に降臨させる。"],["usk_175","虚無の盾","SEC","DARK","DEFENSE",127,282,75,1182,17,18,29,1.46,"衝撃そのものを虚無へ還す秘儀。"],["usk_176","天界の福音","SEC","HOLY","SUPPORT",136,233,80,1011,17,18,29,1.46,"限りない恩恵が戦局を根底から覆す。"],["usk_177","創世神の恩寵","GOD","HOLY","LEGEND",335,287,206,1196,38,52,85,1.83,"世界を創りし神より授かりし至高の祝福。"],["usk_178","破壊神の覇拳","GOD","FIRE","OFFENSE",386,154,106,721,38,24,39,1.83,"森羅万象を粉砕する絶対破壊の神力。"],["usk_179","竜神王の冠","GOD","DRAGON","LEGEND",386,331,238,1378,38,52,85,1.83,"あらゆる竜族を従える頂点の証。"],["usk_180","雷帝神・天叢","GOD","THUNDER","SPEED",175,150,281,699,21,24,39,1.6,"天界を駆ける神雷の速度と威力。"],["usk_181","絶対守護・神壁","GOD","HOLY","DEFENSE",187,415,110,1741,21,24,39,1.6,"神の城壁があらゆる脅威を拒む。"],["usk_182","終焉黒神の翼","GOD","DARK","SLAYER",326,145,100,677,34,24,39,1.83,"終末の闇を翼に宿し敵を滅ぼす。"],["usk_183","星海氷神の玉座","GOD","ICE","DEFENSE",182,403,107,1690,21,24,39,1.6,"星海を凍らせる絶対的な冷静と守り。"],["usk_184","黄金神の天恵","GOD","NONE","FORTUNE",195,167,115,779,21,76,117,1.6,"途方もない幸運と成長をもたらす神恵。"],["usk_185","万象一刀両断","GOD","NONE","OFFENSE",378,151,104,706,38,24,39,1.83,"概念すら断ち切る神域の剣才。"],["usk_186","不死鳥の再生律","GOD","FIRE","SUPPORT",189,324,112,1406,21,24,39,1.6,"幾度でも蘇り頂点を目指す神の生命。"],["usk_187","全知全能の瞳","GOD+","HOLY","LEGEND",489,420,302,1748,47,72,111,2.08,"万象の真理を見透かし完全支配する神瞳。"],["usk_188","超神覇竜の心臓","GOD+","DRAGON","LEGEND",527,451,324,1881,47,72,111,2.08,"原初の神竜と等しき脈動が力を際限なく引き出す。"],["usk_189","天元突破の剛刃","GOD+","FIRE","OFFENSE",604,242,166,1128,47,33,51,2.08,"限界の概念を打ち砕く超絶の攻撃力。"],["usk_190","光陰逆行の神速","GOD+","THUNDER","SPEED",255,219,410,1021,26,33,51,1.78,"光の壁を越えあらゆる敵に先んじる。"],["usk_191","聖域不滅の法","GOD+","HOLY","DEFENSE",274,607,161,2544,26,33,51,1.78,"宇宙の崩壊にすら耐える絶対の守護。"],["usk_192","奈落王の終焉歌","GOD+","DARK","SLAYER",477,212,146,990,42,33,51,2.08,"強大な存在を確実に終末へ誘う権能。"],["usk_193","創世輪廻の幸運","GOD+","NONE","FORTUNE",266,228,157,1064,26,105,153,1.78,"運命そのものを書き換える奇跡の才能。"],["usk_194","真・竜極神威","GOD+","DRAGON","LEGEND",569,488,351,2033,47,72,111,2.08,"全能力を超神域へ引き上げる究極奥義。"],["usk_195","無限境界・オメガ","INFINITY","DRAGON","LEGEND",747,640,460,2668,61,98,156,2.49,"すべての限界を無限の彼方へ押し上げる至極の固有スキル。"],["usk_196","虚空創滅の理","INFINITY","DARK","LEGEND",804,689,495,2871,61,98,156,2.49,"創世と終焉を同時に操り、あらゆる敵を無力化する絶対権能。"],["usk_197","永遠不滅の神冠","INFINITY","HOLY","DEFENSE",430,953,254,3996,34,45,72,2.08,"不滅の輝きが持ち主を守り、全能力を無限領域へ昇華させる。"],["usk_198","無窮嵐刃の覚醒","INFINITY","THUNDER","SPEED",390,334,626,1559,34,45,72,2.08,"嵐の極致と神速の刃が融合した伝説の異能。"],["usk_199","星辰無限の祝福","INFINITY","HOLY","FORTUNE",418,358,246,1673,34,143,216,2.08,"全宇宙の幸運・経験・戦利品を無限に引き寄せる奇跡の力。"],["usk_200","絶対零劫・インフィニティ","INFINITY","ICE","LEGEND",755,647,465,2697,61,98,156,2.49,"時空すら凍結させ絶対的勝利を刻む究極の固有異能。"],["usk_201","無限再生・エターナルライフ","INFINITY","HOLY","SUPPORT",406,696,239,3016,34,45,72,2.08,"【INF固有】毎ターン終了時に最大HPの15%を自動回復する。","REGEN_HP_15"],["usk_202","無限闘気・エンドレスロア","INFINITY","FIRE","OFFENSE",931,372,256,1738,61,45,72,2.49,"【INF固有】毎ターン攻撃力が15%上昇する（戦闘中累積）。","STACK_ATK_15"],["usk_203","無限神壁・インフィニットイージス","INFINITY","ICE","DEFENSE",394,872,232,3657,34,45,72,2.08,"【INF固有】毎ターン防御力が15%上昇する（戦闘中累積）。","STACK_DEF_15"],["usk_204","無限腐蝕・ヴェノムファング","INFINITY","DARK","SLAYER",814,362,249,1689,54,45,72,2.49,"【INF固有】攻撃でダメージを与えると相手を確実に毒状態にする。","INFLICT_POISON_ON_HIT"],["usk_205","無限竜殺・オメガバスター","INFINITY","DRAGON","SLAYER",736,327,225,1527,54,45,72,2.49,"【INF固有】ボスに対するダメージを100%上昇（2倍）させる。","BOSS_DMG_100"],["usk_206","無限聖域・アブソリュートクリア","INFINITY","HOLY","DEFENSE",410,908,242,3808,34,45,72,2.08,"【INF固有】あらゆる状態異常（毒・麻痺・やけど・猛毒・混乱）を無効化する。","STATUS_IMMUNE"],["usk_207","無限幸運・ミリオンラック","INFINITY","HOLY","FORTUNE",438,376,258,1754,34,143,216,2.08,"【INF固有】ガチャの当たり枠（SSR以上）の排出確率が5倍にアップする。","GACHA_RATE_5X"],["usk_208","無限閃光・クリティカルアーク","INFINITY","THUNDER","OFFENSE",853,341,234,1592,61,45,72,2.49,"【INF固有】会心の一撃が格段に出やすくなる（会心率大幅上昇）。","CRIT_BOOST"]];

function rollRandomUniqueSkill_() {
  const idx = Math.floor(Math.random() * UNIQUE_SKILL_TUPLES.length);
  const t = UNIQUE_SKILL_TUPLES[idx];
  const obj = {
    id: t[0] + '_' + Date.now() + '_' + Utilities.getUuid().slice(0, 6),
    name: t[1],
    rarity: t[2],
    element: t[3],
    category: t[4],
    atkBonus: t[5],
    defBonus: t[6],
    spdBonus: t[7],
    hpBonus: t[8],
    critBonus: t[9],
    dropBonus: t[10],
    expBonus: t[11],
    damageMult: t[12],
    description: t[13],
    isUniqueSkill: true,
  };
  if (t[14]) obj.specialEffect = t[14];
  return obj;
}

const DEFAULT_MESSAGES = [
  {
    id: 'sys_welcome',
    senderName: 'ギルドマスター',
    senderHr: 99,
    text: 'DORAGON HUNTER CHRONICLES へようこそ！アカウント登録で「リリース特典(10,000G+1,500竜晶石)」と「ランダム固有スキル(200種)」を受け取れます！',
    timestamp: Date.now(),
    isSystem: true,
    source: 'CHAT',
    room: 'ALL',
  },
];

// ==================== HTML配信 & 外部JSON API ====================

function doGet(e) {
  const action = (e && e.parameter && e.parameter.action) ? String(e.parameter.action) : '';

  if (action === 'chat') {
    if (!verifyExternalToken_(e.parameter.token)) return jsonOut_({ ok: false, error: 'Unauthorized' });
    return jsonOut_({ ok: true, messages: readChatMessages_() });
  }
  if (action === 'ranking') {
    if (!verifyExternalToken_(e.parameter.token)) return jsonOut_({ ok: false, error: 'Unauthorized' });
    return jsonOut_({ ok: true, ranking: buildTop50Ranking_(readAccountsMap_()) });
  }

  // 1. エディタ内に index.html がある場合
  try {
    return HtmlService.createHtmlOutputFromFile('index')
      .setTitle('DORAGON HUNTER CHRONICLES')
      .setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL)
      .addMetaTag('viewport', 'width=device-width, initial-scale=1.0');
  } catch (_) {}

  // 2. GITHUB_INDEX_URL から取得
  const props = PropertiesService.getScriptProperties();
  const githubIndexUrl = (props.getProperty('GITHUB_INDEX_URL') || '').trim();
  if (githubIndexUrl) {
    if (!/^https:\/\/raw\.githubusercontent\.com\/[^\s]+$/i.test(githubIndexUrl)) {
      return HtmlService.createHtmlOutput('<p style="font-family:sans-serif;padding:24px;">GITHUB_INDEX_URL は https://raw.githubusercontent.com/ で始まるURLを指定してください。</p>')
        .setTitle('設定エラー');
    }
    try {
      const ghToken = (props.getProperty('GITHUB_TOKEN') || '').trim();
      const fetchOpts = { muteHttpExceptions: true };
      if (ghToken) fetchOpts.headers = { Authorization: 'Bearer ' + ghToken };
      const res = UrlFetchApp.fetch(githubIndexUrl, fetchOpts);
      if (res.getResponseCode() >= 200 && res.getResponseCode() < 300) {
        return HtmlService.createHtmlOutput(res.getContentText('UTF-8'))
          .setTitle('DORAGON HUNTER CHRONICLES')
          .setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL)
          .addMetaTag('viewport', 'width=device-width, initial-scale=1.0');
      }
      return HtmlService.createHtmlOutput('<p style="font-family:sans-serif;padding:24px;">GitHubからindex.htmlを取得できませんでした (HTTP ' + res.getResponseCode() + ')。</p>')
        .setTitle('読み込みエラー');
    } catch (err) {
      return HtmlService.createHtmlOutput('<p style="font-family:sans-serif;padding:24px;">GitHub読み込みに失敗しました。</p>')
        .setTitle('読み込みエラー');
    }
  }

  return HtmlService.createHtmlOutput('<div style="font-family:sans-serif;padding:24px;"><h2>DORAGON HUNTER CHRONICLES</h2><p>スクリプトプロパティに GITHUB_INDEX_URL を登録するか、HTMLファイル index.html を追加してください。</p></div>')
    .setTitle('DORAGON HUNTER CHRONICLES 初期設定');
}

function doPost(e) {
  try {
    const body = JSON.parse((e && e.postData && e.postData.contents) ? e.postData.contents : '{}');
    if (!verifyExternalToken_(body.token)) return jsonOut_({ ok: false, error: 'Unauthorized' });
    if (body.action === 'addChat') {
      return jsonOut_({ ok: true, message: appendChatMessage_(body.message || {}) });
    }
    return jsonOut_({ ok: false, error: 'Unknown action' });
  } catch (err) {
    return jsonOut_({ ok: false, error: String(err) });
  }
}

function verifyExternalToken_(token) {
  const expected = PropertiesService.getScriptProperties().getProperty('GAS_API_TOKEN') || '';
  if (!expected) return false;
  return typeof token === 'string' && constantTimeEquals_(token, expected);
}

function jsonOut_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}

// ==================== 統合APIゲートウェイ ====================

function gasApi(method, path, body, authHeader) {
  const m = String(method || 'GET').toUpperCase();
  const pathStr = String(path || '');
  const qIdx = pathStr.indexOf('?');
  const cleanPath = qIdx >= 0 ? pathStr.slice(0, qIdx) : pathStr;
  const query = {};
  if (qIdx >= 0) {
    pathStr.slice(qIdx + 1).split('&').forEach(function (pair) {
      if (!pair) return;
      const eq = pair.indexOf('=');
      const k = safeDecode_(eq >= 0 ? pair.slice(0, eq) : pair);
      const v = safeDecode_(eq >= 0 ? pair.slice(eq + 1) : '');
      if (k) query[k] = v;
    });
  }
  const payload = (body && typeof body === 'object') ? body : {};
  const token = extractBearerToken_(authHeader);

  const isLocklessEndpoint =
    m === 'GET' ||
    cleanPath === '/api/presence' ||
    cleanPath === '/api/rtpvp/poll' ||
    cleanPath === '/api/rtpvp/event' ||
    cleanPath === '/api/auth/logout' ||
    cleanPath === '/api/chat' ||
    cleanPath === '/api/chat/blessing' ||
    cleanPath === '/api/raid/attack';
  const lock = LockService.getScriptLock();
  const needsLock = !isLocklessEndpoint;
  let lockAcquired = false;

  try {
    if (needsLock) {
      const maxWait = (cleanPath === '/api/save') ? 8000 : 12000;
      lockAcquired = acquireLockSoft_(lock, maxWait);
      if (!lockAcquired) {
        return {
          status: 503,
          body: {
            error: 'サーバーが混み合っています。少し待ってからもう一度お試しください。',
            retryable: true,
          },
        };
      }
    }

    // ---------- 初期一括同期（CacheServiceでシート読込を大幅削減） ----------
    if (m === 'GET' && cleanPath === '/api/state') {
      const liveOnline = touchGasOnlinePresence_(query.cid, query.leave === '1');
      const cache = CacheService.getScriptCache();
      try {
        const cached = cache.get('dhc_state_v2');
        if (cached) {
          const parsedCached = JSON.parse(cached);
          parsedCached.onlineCount = liveOnline;
          return ok_(parsedCached);
        }
      } catch (_) {}
      const accountsMap = readAccountsMap_();
      const statePayload = {
        onlineCount: liveOnline,
        messages: trimChatRoomBuckets_(getChatBufferFast_().messages, 300, 80),
        listings: readMarketListings_().map(publicListing_),
        ranking: buildTop50Ranking_(accountsMap),
        raid: buildGasWorldRaidPayload_(null),
      };
      try {
        const json = JSON.stringify(statePayload);
        if (json.length < 95000) cache.put('dhc_state_v2', json, 5);
      } catch (_) {}
      return ok_(statePayload);
    }

    // ---------- リアルタイム在席ハートビート ----------
    if ((m === 'GET' || m === 'POST') && cleanPath === '/api/presence') {
      const cid = query.cid || payload.cid || '';
      const leaving = query.leave === '1' || Boolean(payload.leave);
      return ok_({ onlineCount: touchGasOnlinePresence_(cid, leaving) });
    }

    // ---------- 軽量リアルタイムPvP（CacheService中心・ターンごとのシート書込ゼロ） ----------
    if (m === 'GET' && cleanPath === '/api/rtpvp/poll') {
      return ok_(handleRtPvpPoll_(token));
    }
    if (m === 'POST' && cleanPath === '/api/rtpvp/event') {
      return ok_(handleRtPvpEvent_(token, payload));
    }

    // ---------- 超高速チャット差分ポーリング（CacheServiceのみ・シート読込ゼロ） ----------
    if (m === 'GET' && cleanPath === '/api/chat/poll') {
      const liveOnline = touchGasOnlinePresence_(query.cid, false);
      const qSince = Number(query.since || 0);
      const qVer = Number(query.ver || 0);
      const buf = getChatBufferFast_();
      if (qVer > 0 && qVer === buf.ver) {
        return ok_({ unchanged: true, ver: buf.ver, onlineCount: liveOnline });
      }
      const list = qSince > 0
        ? buf.messages.filter(function (msg) { return (Number(msg.timestamp) || 0) >= qSince; }).slice(-100)
        : trimChatRoomBuckets_(buf.messages, 300, 80);
      return ok_({ unchanged: false, ver: buf.ver, messages: list, onlineCount: liveOnline });
    }

    // ---------- チャット送信（高速キャッシュ即時反映＋シート追記） ----------
    if (m === 'POST' && cleanPath === '/api/chat') {
      const saved = appendChatMessage_(payload);
      return ok_({ ok: true, message: saved });
    }

    // ---------- 祝福の報告（BLESSINGルーム専用・固有スキル/武器/防具/スキル/カジノ大勝利） ----------
    if (m === 'POST' && cleanPath === '/api/chat/blessing') {
      const senderName = String(payload.senderName || '狩人').trim().slice(0, 30);
      const rawType = String(payload.itemType || 'WEAPON');
      let blessText = '';
      if (rawType === 'CASINO_GOLD' || rawType === 'CASINO_GEMS') {
        const amount = Math.floor(Number(payload.amount) || 0);
        const gameName = String(payload.gameName || 'カジノ').trim().slice(0, 24);
        const mult = Number(payload.multiplier) || 0;
        const unit = rawType === 'CASINO_GOLD' ? 'G' : '竜晶石';
        if (amount < (rawType === 'CASINO_GOLD' ? 5000 : 100)) return err_(400, 'below threshold');
        const multText = mult > 0 ? '（配当×' + mult + '）' : '';
        blessText = '「' + senderName + '」様が竜都カジノ・' + gameName + 'で ' + amount.toLocaleString() + ' ' + unit + multText + ' を大勝利しました！おめでとうございます！';
      } else {
        const itemName = String(payload.itemName || '').trim().slice(0, 60);
        const rarity = String(payload.rarity || 'SSR').trim().slice(0, 12);
        const rLabel = rarity === 'INFINITY' ? 'INF' : rarity;
        const sourceLabel = String(payload.sourceLabel || '召喚').trim().slice(0, 24);
        const itemType = rawType === 'ARMOR' ? '防具' : rawType === 'SKILL' ? 'スキル' : rawType === 'UNIQUE_SKILL' ? '固有スキル' : '武器';
        if (!itemName) return err_(400, 'itemName is required');
        blessText = '「' + senderName + '」様が' + sourceLabel + 'で【' + rLabel + '】' + itemType + '「' + itemName + '」を獲得しました！おめでとうございます！';
      }
      const saved = appendChatMessage_({
        id: 'bls_' + Date.now() + '_' + Utilities.getUuid().slice(0, 6),
        senderName: '祝福の報告',
        senderHr: 99,
        text: blessText,
        timestamp: Date.now(),
        source: 'CHAT',
        isSystem: true,
        isBlessing: true,
        room: 'BLESSING',
      });
      return ok_({ ok: true, message: saved });
    }

    // ---------- チャット Sheets 同期 ----------
    if (m === 'POST' && cleanPath === '/api/chat/sync-sheets') {
      const rows = Array.isArray(payload.messages) ? payload.messages : [];
      const existing = readChatMessages_();
      const seen = {};
      existing.forEach(function (msg) { seen[msg.id] = true; });
      let added = 0;
      rows.forEach(function (r) {
        if (!r || typeof r.text !== 'string' || !r.text.trim()) return;
        const id = (typeof r.id === 'string' && r.id) ? r.id : ('sheet_' + Date.now() + '_' + Math.random().toString(36).slice(2, 7));
        if (seen[id]) return;
        appendChatMessage_({
          id: id,
          senderName: r.senderName || '名無しの狩人',
          senderHr: r.senderHr || 1,
          text: r.text,
          timestamp: r.timestamp || Date.now(),
          source: 'SHEETS',
          room: sanitizeRoom_(r.room),
        });
        seen[id] = true;
        added++;
      });
      const updated = readChatMessages_();
      return ok_({ ok: true, added: added, total: updated.length, messages: updated });
    }

    // ---------- 認証: 新規登録（固有スキル200種からランダム1種付与） ----------
    if (m === 'POST' && cleanPath === '/api/auth/register') {
      const rawName = typeof payload.name === 'string' ? payload.name.trim() : '';
      const rawPassword = typeof payload.password === 'string' ? payload.password : '';
      const initialHunterState = (payload.hunterState && typeof payload.hunterState === 'object') ? payload.hunterState : null;

      if (rawName.length < 2 || rawName.length > 20) return err_(400, '名前は2〜20文字で入力してください。');
      if (rawPassword.length < 4 || rawPassword.length > 64) return err_(400, 'パスワードは4〜64文字で入力してください。');

      const nameKey = normalizeName_(rawName);
      const accountsMap = readAccountsMap_();
      if (accountsMap[nameKey]) return err_(409, 'その名前はすでに登録されています。');

      const salt = Utilities.getUuid().replace(/-/g, '');
      const passwordHash = hashPassword_(rawPassword, salt);
      const now = Date.now();

      const rolledUniqueSkill = rollRandomUniqueSkill_();
      const existingUnique = (initialHunterState && Array.isArray(initialHunterState.ownedUniqueSkills))
        ? initialHunterState.ownedUniqueSkills : [];
      const stateCopy = initialHunterState
        ? Object.assign({}, initialHunterState, {
            name: rawName,
            ownedUniqueSkills: existingUnique.concat([rolledUniqueSkill]),
            equippedUniqueSkill: rolledUniqueSkill,
            releaseBonusClaimed: false,
          })
        : {
            name: rawName,
            ownedUniqueSkills: [rolledUniqueSkill],
            equippedUniqueSkill: rolledUniqueSkill,
            releaseBonusClaimed: false,
          };

      const record = {
        name: rawName,
        nameKey: nameKey,
        passwordHash: passwordHash,
        salt: salt,
        avatarUrl: '',
        pendingGold: 0,
        pendingGems: 0,
        pvpPoints: 1000,
        pvpWins: 0,
        pvpLosses: 0,
        createdAt: now,
        updatedAt: now,
      };
      upsertAccount_(record);
      writeHunterState_(nameKey, stateCopy);
      syncRankingSheet_(readAccountsMap_());

      // レア固有スキルは祝福の報告ルームのみに自動通知
      if (['SSR', 'UR', 'LR', 'SEC', 'GOD', 'GOD+', 'EARTH', 'UNIVERSE', 'ULTIMATE', 'INFINITY'].indexOf(rolledUniqueSkill.rarity) !== -1) {
        const rTag = rolledUniqueSkill.rarity === 'INFINITY' ? 'INF' : rolledUniqueSkill.rarity === 'UNIVERSE' ? 'UNI' : rolledUniqueSkill.rarity === 'ULTIMATE' ? 'ULT' : rolledUniqueSkill.rarity;
        appendChatMessage_({
          id: 'bls_usk_' + now + '_' + Utilities.getUuid().slice(0, 5),
          senderName: '祝福の鐘',
          senderHr: 99,
          text: '✨ ' + rawName + ' が [' + rTag + '] 固有スキル「' + rolledUniqueSkill.name + '」を覚醒しました！',
          timestamp: now,
          source: 'CHAT',
          isSystem: true,
          isBlessing: true,
          room: 'BLESSING',
        });
      }

      const sessToken = createSession_(nameKey);
      return okStatus_(201, {
        token: sessToken,
        account: publicAccount_(record),
        hunterState: stateCopy,
        payout: { gold: 0, gems: 0 },
        rolledUniqueSkill: rolledUniqueSkill,
      });
    }

    // ---------- 認証: ログイン ----------
    if (m === 'POST' && cleanPath === '/api/auth/login') {
      const rawName = typeof payload.name === 'string' ? payload.name.trim() : '';
      const rawPassword = typeof payload.password === 'string' ? payload.password : '';
      if (!rawName || !rawPassword) return err_(400, '名前とパスワードを入力してください。');

      const nameKey = normalizeName_(rawName);
      const accountsMap = readAccountsMap_();
      const record = accountsMap[nameKey];
      if (!record) return err_(401, '名前またはパスワードが正しくありません。');

      const expected = hashPassword_(rawPassword, record.salt);
      if (!constantTimeEquals_(expected, record.passwordHash)) return err_(401, '名前またはパスワードが正しくありません。');

      const hunterState = readHunterState_(nameKey);
      const payout = flushPendingPayouts_(record, hunterState);
      const sessToken = createSession_(nameKey);
      return ok_({
        token: sessToken,
        account: publicAccount_(record),
        hunterState: hunterState,
        payout: payout,
      });
    }

    // ---------- 公開: 総合＆PvP＆ダンジョン(無限層優先)ランキング ----------
    if (m === 'GET' && cleanPath === '/api/ranking') {
      const accountsMap = readAccountsMap_();
      const statesMap = readAllHunterStatesMap_();
      const settled = ensureSeasonsSettled_(accountsMap);
      const fullPower = buildTop50Ranking_(accountsMap, statesMap, true);
      const fullPvp = buildPvpRanking_(accountsMap, true, statesMap);
      const fullDungeon = buildDungeonRanking_(accountsMap, statesMap, true);

      const opt = token ? requireAuth_(token) : { ok: false };
      const viewerKey = opt.ok && opt.account ? opt.account.nameKey : null;
      const powerIdx = viewerKey ? fullPower.findIndex(function (e) { return e.nameKey === viewerKey; }) : -1;
      const pvpIdx = viewerKey ? fullPvp.findIndex(function (e) { return e.nameKey === viewerKey; }) : -1;
      const dungeonIdx = viewerKey ? fullDungeon.findIndex(function (e) { return e.nameKey === viewerKey; }) : -1;

      return ok_({
        ranking: fullPower.slice(0, 50),
        season: getRankingSeasonPayload_(settled.rankingSeason),
        pvpRanking: fullPvp.slice(0, 50),
        pvpSeason: getPvpSeasonPayload_(settled.pvpSeason),
        dungeonRanking: fullDungeon.slice(0, 50),
        totalPlayers: fullPower.length,
        myRanks: {
          power: powerIdx >= 0 ? powerIdx + 1 : null,
          pvp: pvpIdx >= 0 ? pvpIdx + 1 : null,
          dungeon: dungeonIdx >= 0 ? dungeonIdx + 1 : null,
        },
      });
    }

    // ---------- 公開: プレイヤー装備プロフィール閲覧 ----------
    const profileMatch = cleanPath.match(/^\/api\/players\/([^\/]+)\/profile$/);
    if (m === 'GET' && profileMatch) {
      const targetName = safeDecode_(profileMatch[1] || '').trim();
      const targetKey = normalizeName_(targetName);
      if (!targetKey) return err_(400, 'プレイヤー名が指定されていません。');
      const accountsMap = readAccountsMap_();
      const targetAcc = accountsMap[targetKey];
      const s = targetAcc ? readHunterState_(targetKey) : null;
      if (!targetAcc || !s) return err_(404, 'プレイヤーの装備データが見つかりませんでした。');
      const activeIds = Array.isArray(s.activePartyIds) ? s.activePartyIds : [];
      const recruited = Array.isArray(s.recruitedMonsters) ? s.recruitedMonsters : [];
      const partyMonsters = activeIds
        .map(function (id) { return recruited.find(function (mon) { return mon && mon.id === id; }); })
        .filter(Boolean)
        .slice(0, 3)
        .map(function (mon) {
          return {
            id: String(mon.id || ''),
            name: String(mon.name || ''),
            species: String(mon.species || ''),
            element: mon.element || 'NONE',
            rarity: mon.rarity || 'N',
            level: Math.max(1, Number(mon.level) || 1),
            atk: Number(mon.atk) || 0,
            def: Number(mon.def) || 0,
            spd: Number(mon.spd) || 0,
            iconSymbol: String(mon.iconSymbol || 'pets'),
            equippedWeapon: mon.equippedWeapon
              ? { name: String(mon.equippedWeapon.name || ''), rarity: mon.equippedWeapon.rarity || 'N', atk: Number(mon.equippedWeapon.atk) || 0 }
              : null,
            equippedArmor: mon.equippedArmor
              ? { name: String(mon.equippedArmor.name || ''), rarity: mon.equippedArmor.rarity || 'N', def: Number(mon.equippedArmor.def) || 0 }
              : null,
          };
        });
      const clearedCount = Array.isArray(s.clearedQuestIds) ? s.clearedQuestIds.length : 0;
      const totalKills = Math.max(Number(s.totalKills) || 0, clearedCount);
      return ok_({
        profile: {
          name: targetAcc.name,
          nameKey: targetAcc.nameKey,
          avatarUrl: targetAcc.avatarUrl || '',
          level: Math.max(1, Number(s.level) || 1),
          hr: Math.max(1, Number(s.hr) || 1),
          jobName: JOB_LABELS[String(s.currentJobId || 'WARRIOR')] || '戦士',
          powerScore: computePowerScore_(s),
          totalKills: totalKills,
          equippedTitleId: s.equippedTitleId || null,
          equippedWeapon: s.equippedWeapon || null,
          subWeapon: s.subWeapon || null,
          equippedArmor: s.equippedArmor || null,
          equippedSkills: Array.isArray(s.equippedSkills) ? s.equippedSkills.slice(0, 4) : [],
          equippedUniqueSkill: s.equippedUniqueSkill || null,
          partyMonsters: partyMonsters,
          updatedAt: targetAcc.updatedAt,
        },
      });
    }

    // ---------- 公開: マーケット一覧 ----------
    if (m === 'GET' && cleanPath === '/api/market') {
      return ok_({ listings: readMarketListings_().map(publicListing_) });
    }

    // ---------- 公開: PvP概要 ----------
    if (m === 'GET' && cleanPath === '/api/pvp/overview') {
      const accountsMap = readAccountsMap_();
      let meKey = null;
      if (token) {
        const check = requireAuth_(token);
        if (check.ok) meKey = check.account.nameKey;
      }
      const allProfiles = buildPvpRanking_(accountsMap, true);
      const me = meKey ? (allProfiles.find(function (p) { return p.nameKey === meKey; }) || null) : null;
      const opponents = allProfiles.filter(function (p) { return p.nameKey !== meKey; });
      return ok_({
        me: me,
        opponents: opponents,
        ranking: allProfiles.slice(0, 50),
        logs: readPvpLogs_().slice(0, 30),
      });
    }

    // ---------- 公開: ギルド一覧 ----------
    if (m === 'GET' && cleanPath === '/api/guilds') {
      let meKey = null;
      if (token) {
        const check = requireAuth_(token);
        if (check.ok) meKey = check.account.nameKey;
      }
      return ok_(buildGuildOverview_(meKey));
    }

    // ---------- 公開: カジノ 10分共通モンスター闘技場 ----------
    if (m === 'GET' && cleanPath === '/api/casino/arena') {
      return ok_(getGasArenaPayload_(String(query.name || '')));
    }
    if (m === 'POST' && cleanPath === '/api/casino/arena/bet') {
      const slot = Math.floor(Number(payload.slot));
      const currency = payload.currency === 'GEMS' ? 'GEMS' : 'GOLD';
      const amount = Math.floor(Number(payload.amount) || 0);
      const bettorName = String(payload.bettorName || 'ゲスト狩人').trim().slice(0, 24);
      if (slot < 0 || slot > 3 || amount <= 0) return err_(400, '有効な賭け内容を指定してください。');
      const now = Date.now();
      const roundId = Math.floor(now / 600000);
      const store = readGasArenaBets_(roundId);
      const entry = {
        id: 'abet_' + now + '_' + Utilities.getUuid().slice(0, 6),
        roundId: roundId,
        bettorName: bettorName,
        slot: slot,
        currency: currency,
        amount: amount,
        oddsAtBet: 2.5,
        createdAt: now,
      };
      store.bets.push(entry);
      writeGasArenaBets_(roundId, store);
      return ok_({ ok: true, bet: entry, arena: getGasArenaPayload_(bettorName) });
    }

    // ---------- ワールドボスレイド取得（未ログイン閲覧可） ----------
    if (m === 'GET' && cleanPath === '/api/raid') {
      let viewerKey = null;
      if (token) {
        const opt = requireAuth_(token);
        if (opt && opt.ok && opt.account) viewerKey = opt.account.nameKey;
      }
      return ok_({ raid: buildGasWorldRaidPayload_(viewerKey) });
    }

    // ---------- 以下はログイン必須 ----------
    const auth = requireAuth_(token);
    if (!auth.ok) return err_(401, auth.error);
    const account = auth.account;

    // ---------- ワールドボスレイド攻撃 ----------
    if (m === 'POST' && cleanPath === '/api/raid/attack') {
      const now = Date.now();
      const cycle = ensureGasWorldRaidCycle_(now);
      const record = cycle.record;
      if (cycle.phase !== 'ACTIVE') {
        return err_(400, '現在はインターバル休止中です。次回のボス出現をお待ちください。');
      }
      if (record.defeated || record.hp <= 0) {
        return err_(400, 'この回のワールドボスは既に討伐されました！報酬を受け取ってください。');
      }

      const rawReq = Math.floor(Number(payload.damage) || 0);
      const state = readHunterState_(account.nameKey);
      const power = state ? computePowerScore_(state) : 500;
      const maxAllowedHit = Math.max(5000, Math.min(250000, Math.floor(power * 1.35 + 15000)));
      const appliedDamage = Math.max(1, Math.min(maxAllowedHit, rawReq, record.hp));

      record.hp = Math.max(0, record.hp - appliedDamage);
      if (!record.contributors) record.contributors = {};
      const existing = record.contributors[account.nameKey];
      if (existing) {
        existing.name = account.name;
        existing.avatarUrl = account.avatarUrl || '';
        existing.damage = (Number(existing.damage) || 0) + appliedDamage;
        existing.hits = (Number(existing.hits) || 0) + 1;
        existing.updatedAt = now;
      } else {
        record.contributors[account.nameKey] = {
          name: account.name,
          nameKey: account.nameKey,
          avatarUrl: account.avatarUrl || '',
          damage: appliedDamage,
          hits: 1,
          updatedAt: now,
        };
      }

      let justDefeated = false;
      if (record.hp <= 0 && !record.defeated) {
        record.defeated = true;
        record.defeatedAt = now;
        justDefeated = true;
        const sortedTop = Object.keys(record.contributors)
          .map(function (k) { return record.contributors[k]; })
          .sort(function (a, b) { return b.damage - a.damage; });
        const top = sortedTop[0];
        appendChatMessage_({
          id: 'raid_' + now + '_' + Utilities.getUuid().slice(0, 6),
          senderName: '祝福の報告',
          senderHr: 99,
          text: '【ワールドレイド討伐達成！】「' + record.bossName + '」を全ハンターで撃破しました！最大貢献者: 「' + (top ? top.name : account.name) + '」様（累計 ' + (top ? top.damage : appliedDamage).toLocaleString() + ' ダメージ）！全員報酬を受取可能です！',
          timestamp: now,
          source: 'CHAT',
          isSystem: true,
          isBlessing: true,
          room: 'BLESSING',
        });
      }

      saveGasWorldRaidRecord_(record);
      return ok_({
        ok: true,
        appliedDamage: appliedDamage,
        justDefeated: justDefeated,
        raid: buildGasWorldRaidPayload_(account.nameKey),
      });
    }

    // ---------- ワールドボスレイド報酬受取 ----------
    if (m === 'POST' && cleanPath === '/api/raid/claim') {
      const state = readHunterState_(account.nameKey);
      if (!state) return err_(400, '先にセーブデータを同期してください。');
      const cycle = ensureGasWorldRaidCycle_(Date.now());
      const record = cycle.record;
      const mine = record.contributors && record.contributors[account.nameKey];
      if (!mine || mine.damage <= 0) {
        return err_(400, 'まだこのレイドに参加（攻撃）していません。');
      }
      if (!record.defeated && cycle.phase === 'ACTIVE') {
        return err_(400, '討伐達成後、または30分の出現時間終了後に報酬を受け取れます。');
      }
      if (!Array.isArray(record.claimedKeys)) record.claimedKeys = [];
      if (record.claimedKeys.indexOf(account.nameKey) >= 0) {
        return err_(400, 'この回のレイド報酬は既に受け取り済みです。');
      }

      const sorted = Object.keys(record.contributors)
        .map(function (k) { return record.contributors[k]; })
        .sort(function (a, b) { return b.damage - a.damage; });
      const rank = sorted.findIndex(function (c) { return c.nameKey === account.nameKey; }) + 1;

      let rewardGold = 15000;
      let rewardGems = 500;
      if (record.defeated) {
        rewardGold += 50000;
        rewardGems += 2000;
      }
      if (rank === 1) {
        rewardGold += 100000;
        rewardGems += 5000;
      } else if (rank === 2) {
        rewardGold += 60000;
        rewardGems += 3000;
      } else if (rank === 3) {
        rewardGold += 40000;
        rewardGems += 2000;
      } else if (rank <= 10) {
        rewardGold += 20000;
        rewardGems += 1000;
      }

      record.claimedKeys.push(account.nameKey);
      saveGasWorldRaidRecord_(record);

      state.gold = (Number(state.gold) || 0) + rewardGold;
      state.gems = (Number(state.gems) || 0) + rewardGems;
      account.updatedAt = Date.now();
      upsertAccount_(account);
      writeHunterState_(account.nameKey, state);

      return ok_({
        ok: true,
        rank: rank,
        defeated: Boolean(record.defeated),
        rewardGold: rewardGold,
        rewardGems: rewardGems,
        hunterState: state,
        raid: buildGasWorldRaidPayload_(account.nameKey),
      });
    }

    if (m === 'POST' && cleanPath === '/api/auth/logout') {
      deleteSession_(token);
      return ok_({ ok: true });
    }

    if (m === 'GET' && cleanPath === '/api/auth/me') {
      const hunterState = readHunterState_(account.nameKey);
      const payout = flushPendingPayouts_(account, hunterState);
      return ok_({ account: publicAccount_(account), hunterState: hunterState, payout: payout });
    }

    if (m === 'PUT' && cleanPath === '/api/account/avatar') {
      const checked = sanitizeAvatarUrl_(payload.avatarUrl);
      if (!checked.ok) return err_(400, checked.error);
      account.avatarUrl = checked.url;
      account.updatedAt = Date.now();
      upsertAccount_(account);
      syncRankingSheet_(readAccountsMap_());
      return ok_({ ok: true, account: publicAccount_(account) });
    }

    // リリース特典（10,000 G ＋ 1,500 竜晶石）
    if (m === 'POST' && cleanPath === '/api/account/claim-release-bonus') {
      let state = readHunterState_(account.nameKey);
      if (!state) {
        const incoming = (payload.hunterState && typeof payload.hunterState === 'object') ? payload.hunterState : null;
        state = incoming
          ? Object.assign({}, incoming, { name: account.name })
          : { name: account.name, gold: 0, gems: 0, releaseBonusClaimed: false };
      }
      if (state.releaseBonusClaimed) return err_(400, 'リリース特典はすでに受け取り済みです。');

      state.gold = (Number(state.gold) || 0) + 10000;
      state.gems = (Number(state.gems) || 0) + 1500;
      state.releaseBonusClaimed = true;
      account.updatedAt = Date.now();
      upsertAccount_(account);
      writeHunterState_(account.nameKey, state);
      maybeSyncRankingSheet_(true);
      invalidateStateCache_();

      return ok_({
        ok: true,
        bonusGold: 10000,
        bonusGems: 1500,
        hunterState: state,
      });
    }

    // お詫び補償（指定17アカウント限定・1回限り）
    if (m === 'POST' && cleanPath === '/api/account/claim-apology-bonus') {
      const state = readHunterState_(account.nameKey);
      if (!state) return err_(400, '先にセーブデータを読み込んでください。');
      const reward = getApologyReward_(account.name);
      if (!reward) return err_(403, 'お詫び補償の対象アカウントではありません。');
      if (state.apologyRewardClaimed) return err_(400, 'お詫び補償はすでに受け取り済みです。');

      state.gold = (Number(state.gold) || 0) + reward.gold;
      state.gems = (Number(state.gems) || 0) + reward.gems;
      state.apologyRewardClaimed = true;
      account.updatedAt = Date.now();
      upsertAccount_(account);
      writeHunterState_(account.nameKey, state);
      syncRankingSheet_(readAccountsMap_());
      invalidateStateCache_();

      return ok_({
        ok: true,
        rank: reward.rank,
        bonusGold: reward.gold,
        bonusGems: reward.gems,
        hunterState: state,
      });
    }

    // 全員お詫び配布（不具合により年末ガチャが引けなかった補償：竜晶石50,000個・全アカウント1回限り）
    if (m === 'POST' && cleanPath === '/api/account/claim-newyear-apology') {
      let state = readHunterState_(account.nameKey);
      if (!state) {
        const incoming = (payload.hunterState && typeof payload.hunterState === 'object') ? payload.hunterState : null;
        state = incoming
          ? Object.assign({}, incoming, { name: account.name })
          : { name: account.name, gold: 0, gems: 0, newYearApology50kClaimed: false };
      }
      if (state.newYearApology50kClaimed) return err_(400, 'お詫びの竜晶石50,000個はすでに受け取り済みです。');

      state.gems = (Number(state.gems) || 0) + 50000;
      state.newYearApology50kClaimed = true;
      account.updatedAt = Date.now();
      upsertAccount_(account);
      writeHunterState_(account.nameKey, state);
      maybeSyncRankingSheet_(true);
      invalidateStateCache_();

      return ok_({
        ok: true,
        bonusGems: 50000,
        hunterState: state,
      });
    }

    // 固有スキル変更（50,000 G）
    if (m === 'POST' && cleanPath === '/api/account/reroll-unique-skill') {
      const state = readHunterState_(account.nameKey);
      if (!state) return err_(400, '先にセーブデータを読み込んでください。');
      const REROLL_COST = 50000;
      const currentGold = Number(state.gold) || 0;
      if (currentGold < REROLL_COST) {
        return err_(400, 'ゴールドが不足しています（必要: 50,000 G）。');
      }
      const prevName = (state.equippedUniqueSkill && state.equippedUniqueSkill.name) || '';
      let rolled = rollRandomUniqueSkill_();
      for (let i = 0; i < 10 && prevName && rolled.name === prevName; i++) {
        rolled = rollRandomUniqueSkill_();
      }
      state.gold = currentGold - REROLL_COST;
      const owned = Array.isArray(state.ownedUniqueSkills) ? state.ownedUniqueSkills : [];
      state.ownedUniqueSkills = owned.concat([rolled]);
      state.equippedUniqueSkill = rolled;
      account.updatedAt = Date.now();
      upsertAccount_(account);
      writeHunterState_(account.nameKey, state);
      // Skip blocking full-sheet ranking rebuild during unique-skill rerolls for ultra-fast responses
      invalidateStateCache_();

      if (['SSR', 'UR', 'LR', 'SEC', 'GOD', 'GOD+', 'EARTH', 'UNIVERSE', 'ULTIMATE', 'INFINITY'].indexOf(rolled.rarity) !== -1) {
        const rTag = rolled.rarity === 'INFINITY' ? 'INF' : rolled.rarity === 'UNIVERSE' ? 'UNI' : rolled.rarity === 'ULTIMATE' ? 'ULT' : rolled.rarity;
        appendChatMessage_({
          id: 'bls_usk_' + Date.now() + '_' + Utilities.getUuid().slice(0, 5),
          senderName: '祝福の鐘',
          senderHr: 99,
          text: '✨ ' + account.name + ' が [' + rTag + '] 固有スキル「' + rolled.name + '」を覚醒しました！',
          timestamp: Date.now(),
          source: 'CHAT',
          isSystem: true,
          isBlessing: true,
          room: 'BLESSING',
        });
      }

      return ok_({
        ok: true,
        cost: REROLL_COST,
        rolledUniqueSkill: rolled,
        hunterState: state,
      });
    }

    // オートセーブ（ランキング更新は60秒スロットルでロック保持時間を大幅短縮）
    if (m === 'PUT' && cleanPath === '/api/save') {
      const hunterState = payload.hunterState;
      if (!hunterState || typeof hunterState !== 'object') return err_(400, '無効なセーブデータです。');
      const prevState = readHunterState_(account.nameKey) || {};
      const payout = { gold: Number(account.pendingGold) || 0, gems: Number(account.pendingGems) || 0 };
      const nextState = Object.assign({}, hunterState, {
        name: account.name,
        gold: Math.max(0, Number(hunterState.gold) || 0) + payout.gold,
        gems: Math.max(0, Number(hunterState.gems) || 0) + payout.gems,
        releaseBonusClaimed: Boolean(prevState.releaseBonusClaimed || hunterState.releaseBonusClaimed),
        apologyRewardClaimed: Boolean(prevState.apologyRewardClaimed || hunterState.apologyRewardClaimed),
        newYearApology50kClaimed: Boolean(prevState.newYearApology50kClaimed || hunterState.newYearApology50kClaimed),
      });
      account.pendingGold = 0;
      account.pendingGems = 0;
      account.updatedAt = Date.now();
      upsertAccount_(account);
      writeHunterState_(account.nameKey, nextState);
      maybeSyncRankingSheet_(false);
      return ok_({ ok: true, updatedAt: account.updatedAt, payout: payout });
    }

    // 総合ランキング報酬受取（1位は1週間経過後のみ受取可能）
    if (m === 'POST' && cleanPath === '/api/ranking/claim') {
      const state = readHunterState_(account.nameKey);
      if (!state) return err_(400, '先にセーブデータを同期してください。');
      const accountsMap = readAccountsMap_();
      const settled = ensureSeasonsSettled_(accountsMap);
      const sw = settled.rankingSeason.settledWinner;

      if (sw && !sw.claimed && sw.nameKey === account.nameKey) {
        state.gold = (Number(state.gold) || 0) + sw.rewardGold;
        state.gems = (Number(state.gems) || 0) + sw.rewardGems;
        state.claimedRank1WeekKey = sw.seasonId;
        sw.claimed = true;
        saveSeasons_(settled);
        account.updatedAt = Date.now();
        upsertAccount_(account);
        writeHunterState_(account.nameKey, state);
        return ok_({
          ok: true,
          rank: 1,
          claimType: 'WEEKLY',
          rewardGold: sw.rewardGold,
          rewardGems: sw.rewardGems,
          hunterState: state,
          season: getRankingSeasonPayload_(settled.rankingSeason),
        });
      }

      const ranking = buildTop50Ranking_(accountsMap);
      const mine = ranking.find(function (r) { return normalizeName_(r.name) === account.nameKey; });
      if (!mine) return err_(400, '現在ランキング圏外（51位以下）のため受け取れません。');
      if (mine.rank === 1) {
        const rem = Math.max(0, settled.rankingSeason.endsAt - Date.now());
        return err_(400, '第1位報酬は1週間経過後の決算時に受け取れます（' + formatRemainingJa_(rem) + '後に決算）。');
      }
      const todayStr = new Date().toISOString().slice(0, 10);
      if (state.claimedRankKey === todayStr) return err_(400, '本日のランキング報酬はすでに受け取り済みです。');
      state.gold = (Number(state.gold) || 0) + mine.rewardGold;
      state.gems = (Number(state.gems) || 0) + mine.rewardGems;
      state.claimedRankKey = todayStr;
      account.updatedAt = Date.now();
      upsertAccount_(account);
      writeHunterState_(account.nameKey, state);
      return ok_({
        ok: true,
        rank: mine.rank,
        claimType: 'DAILY',
        rewardGold: mine.rewardGold,
        rewardGems: mine.rewardGems,
        hunterState: state,
        season: getRankingSeasonPayload_(settled.rankingSeason),
      });
    }

    // PvP週間報酬受取（1位30,000 / 2位15,000 / 3位10,000 / 4-10位6,000 / 11-50位3,000 竜晶石）
    if (m === 'POST' && cleanPath === '/api/ranking/pvp/claim') {
      const state = readHunterState_(account.nameKey);
      if (!state) return err_(400, '先にセーブデータを同期してください。');
      const accountsMap = readAccountsMap_();
      const settled = ensureSeasonsSettled_(accountsMap);
      const winners = settled.pvpSeason.settledWinners || [];
      const entry = winners.find(function (w) { return w.nameKey === account.nameKey; });
      if (!entry) {
        const rem = Math.max(0, settled.pvpSeason.endsAt - Date.now());
        return err_(400, 'PvP週間報酬は1週間経過後の決算時（1〜50位）のみ受け取れます（' + formatRemainingJa_(rem) + '後に決算）。');
      }
      if (entry.claimed) return err_(400, '前回のPvP週間報酬はすでに受け取り済みです。');

      state.gems = (Number(state.gems) || 0) + entry.rewardGems;
      entry.claimed = true;
      saveSeasons_(settled);
      account.updatedAt = Date.now();
      upsertAccount_(account);
      writeHunterState_(account.nameKey, state);
      return ok_({
        ok: true,
        rank: entry.rank,
        rewardGems: entry.rewardGems,
        hunterState: state,
        pvpSeason: getPvpSeasonPayload_(settled.pvpSeason),
      });
    }

    // ---------- オンラインPvP対戦（非同期真剣勝負） ----------
    if (m === 'POST' && cleanPath === '/api/pvp/challenge') {
      const cState = readHunterState_(account.nameKey);
      if (!cState) return err_(400, '先にセーブデータを同期してください。');
      const rawTarget = typeof payload.targetName === 'string' ? payload.targetName.trim() : '';
      const targetKey = normalizeName_(rawTarget);
      if (!targetKey || targetKey === account.nameKey) return err_(400, '自分自身には挑戦できません。');

      const accountsMap = readAccountsMap_();
      const defender = accountsMap[targetKey];
      const dState = defender ? readHunterState_(targetKey) : null;
      if (!defender || !dState) return err_(404, '対戦相手のプレイヤーが見つかりませんでした。');

      const fA = buildPvpFighter_(account, cState);
      const fB = buildPvpFighter_(defender, dState);
      let hpA = fA.maxHp;
      let hpB = fB.maxHp;
      const rounds = [];

      for (let r = 1; r <= 20 && hpA > 0 && hpB > 0; r++) {
        const order = fA.spd >= fB.spd ? ['A', 'B'] : ['B', 'A'];
        for (let oi = 0; oi < order.length; oi++) {
          if (hpA <= 0 || hpB <= 0) break;
          const side = order[oi];
          const atk = side === 'A' ? fA : fB;
          const def = side === 'A' ? fB : fA;
          const isCrit = Math.random() < 0.2;
          const isDouble = Math.random() < 0.14;
          let dmg = Math.max(8, Math.floor((atk.atk * (0.9 + Math.random() * 0.25)) - def.def * 0.35));
          if (isCrit) dmg = Math.floor(dmg * 1.55);
          if (isDouble) dmg = Math.floor(dmg * 1.4);
          if (side === 'A') {
            hpB = Math.max(0, hpB - dmg);
            rounds.push({ round: r, attackerName: atk.name, defenderName: def.name, damage: dmg, isCrit: isCrit, isDouble: isDouble, attackerHp: hpA, defenderHp: hpB });
          } else {
            hpA = Math.max(0, hpA - dmg);
            rounds.push({ round: r, attackerName: atk.name, defenderName: def.name, damage: dmg, isCrit: isCrit, isDouble: isDouble, attackerHp: hpB, defenderHp: hpA });
          }
        }
      }

      const challengerWon = hpA > hpB || (hpA === hpB && computePowerScore_(cState) >= computePowerScore_(dState));
      const winner = challengerWon ? account : defender;
      const loser = challengerWon ? defender : account;
      const wPts = typeof winner.pvpPoints === 'number' ? winner.pvpPoints : 1000;
      const lPts = typeof loser.pvpPoints === 'number' ? loser.pvpPoints : 1000;
      const rawTransfer = Math.max(15, Math.min(50, 25 + Math.floor((lPts - wPts) / 25)));
      const pts = Math.min(rawTransfer, lPts);

      winner.pvpPoints = wPts + pts;
      loser.pvpPoints = Math.max(0, lPts - pts);
      winner.pvpWins = (Number(winner.pvpWins) || 0) + 1;
      loser.pvpLosses = (Number(loser.pvpLosses) || 0) + 1;
      upsertAccount_(winner);
      upsertAccount_(loser);

      const logEntry = {
        id: 'pvp_' + Date.now() + '_' + Utilities.getUuid().slice(0, 6),
        challengerName: account.name,
        defenderName: defender.name,
        winnerName: winner.name,
        loserName: loser.name,
        pointsTransferred: pts,
        challengerPointsAfter: account.pvpPoints,
        defenderPointsAfter: defender.pvpPoints,
        rounds: rounds.length > 0 ? rounds[rounds.length - 1].round : 1,
        timestamp: Date.now(),
      };
      appendPvpLog_(logEntry);

      return ok_({
        ok: true,
        won: challengerWon,
        winnerName: winner.name,
        loserName: loser.name,
        pointsTransferred: pts,
        myPointsAfter: account.pvpPoints,
        opponentPointsAfter: defender.pvpPoints,
        rounds: rounds,
        log: logEntry,
      });
    }

    // ---------- マーケット出品（固有スキル・素材含む） ----------
    if (m === 'POST' && cleanPath === '/api/market/list') {
      const itemType = payload.itemType;
      const itemId = payload.itemId;
      const currency = payload.currency;
      const numPrice = Math.floor(Number(payload.price));

      if (['WEAPON', 'ARMOR', 'SKILL', 'MONSTER', 'UNIQUE_SKILL', 'MATERIAL', 'FOOD'].indexOf(itemType) === -1) {
        return err_(400, '出品できるのは武器・防具・技・魔物・固有スキル・素材・料理のみです。');
      }
      if (typeof itemId !== 'string' || !itemId) return err_(400, 'アイテムが選択されていません。');
      if (currency !== 'GOLD' && currency !== 'GEMS') return err_(400, '通貨はゴールドまたは竜晶石を選択してください。');
      if (!isFinite(numPrice) || numPrice < 1 || numPrice > 9999999) return err_(400, '価格は1〜9,999,999の整数で指定してください。');

      const state = readHunterState_(account.nameKey);
      if (!state) return err_(400, '先にセーブデータを同期してください。');

      let itemData = null;
      let listingQty = null;

      if (itemType === 'WEAPON') {
        const owned = Array.isArray(state.ownedWeapons) ? state.ownedWeapons : [];
        const idx = owned.findIndex(function (w) { return w.id === itemId; });
        if (idx === -1) return err_(404, '指定された武器を所持していません。');
        if ((state.equippedWeapon && state.equippedWeapon.id === itemId) || (state.subWeapon && state.subWeapon.id === itemId)) {
          return err_(400, '現在装備中の武器は出品できません。');
        }
        itemData = owned[idx];
        state.ownedWeapons = owned.filter(function (_, i) { return i !== idx; });
      } else if (itemType === 'ARMOR') {
        const owned = Array.isArray(state.ownedArmors) ? state.ownedArmors : [];
        const idx = owned.findIndex(function (a) { return a.id === itemId; });
        if (idx === -1) return err_(404, '指定された防具を所持していません。');
        if (state.equippedArmor && state.equippedArmor.id === itemId) {
          return err_(400, '現在装備中の防具は出品できません。');
        }
        itemData = owned[idx];
        state.ownedArmors = owned.filter(function (_, i) { return i !== idx; });
      } else if (itemType === 'SKILL') {
        const owned = Array.isArray(state.ownedSkills) ? state.ownedSkills : [];
        const idx = owned.findIndex(function (s) { return s.id === itemId; });
        if (idx === -1) return err_(404, '指定された技を所持していません。');
        itemData = owned[idx];
        state.ownedSkills = owned.filter(function (_, i) { return i !== idx; });
        state.equippedSkills = (state.equippedSkills || []).filter(function (s) { return s.id !== itemId; });
      } else if (itemType === 'UNIQUE_SKILL') {
        const owned = Array.isArray(state.ownedUniqueSkills) ? state.ownedUniqueSkills : [];
        const idx = owned.findIndex(function (s) { return s.id === itemId; });
        if (idx === -1) return err_(404, '指定された固有スキルを所持していません。');
        itemData = owned[idx];
        state.ownedUniqueSkills = owned.filter(function (_, i) { return i !== idx; });
        if (state.equippedUniqueSkill && state.equippedUniqueSkill.id === itemId) {
          state.equippedUniqueSkill = state.ownedUniqueSkills[0] || null;
        }
      } else if (itemType === 'MATERIAL' || itemType === 'FOOD') {
        const inv = Array.isArray(state.inventory) ? state.inventory : [];
        const idx = inv.findIndex(function (it) { return it.id === itemId; });
        if (idx === -1) return err_(404, itemType === 'FOOD' ? '指定された料理を所持していません。' : '指定された素材を所持していません。');
        const reqQty = Math.floor(Number(payload.quantity) || 1);
        const have = Number(inv[idx].count) || 0;
        if (reqQty < 1 || reqQty > have) return err_(400, '出品個数は所持数以内の1以上で指定してください。');
        itemData = Object.assign({}, inv[idx], { count: reqQty });
        listingQty = reqQty;
        const rem = have - reqQty;
        state.inventory = rem <= 0
          ? inv.filter(function (_, i) { return i !== idx; })
          : inv.map(function (it, i) { return i === idx ? Object.assign({}, it, { count: rem }) : it; });
      } else if (itemType === 'MONSTER') {
        const owned = Array.isArray(state.recruitedMonsters) ? state.recruitedMonsters : [];
        const idx = owned.findIndex(function (mon) { return mon.id === itemId; });
        if (idx === -1) return err_(404, '指定された魔物を所持していません。');
        itemData = owned[idx];
        state.recruitedMonsters = owned.filter(function (_, i) { return i !== idx; });
        state.activePartyIds = (state.activePartyIds || []).filter(function (id) { return id !== itemId; });
      }

      const listing = {
        id: 'mkt_' + Date.now() + '_' + Utilities.getUuid().slice(0, 8),
        sellerName: account.name,
        sellerKey: account.nameKey,
        itemType: itemType,
        itemData: itemData,
        currency: currency,
        price: numPrice,
        quantity: listingQty,
        createdAt: Date.now(),
      };
      const listings = readMarketListings_();
      listings.unshift(listing);
      writeMarketListings_(listings);

      account.updatedAt = Date.now();
      upsertAccount_(account);
      writeHunterState_(account.nameKey, state);

      return okStatus_(201, { listing: publicListing_(listing), hunterState: state });
    }

    // マーケット購入
    const buyMatch = cleanPath.match(/^\/api\/market\/buy\/(.+)$/);
    if (m === 'POST' && buyMatch) {
      const listingId = safeDecode_(buyMatch[1]);
      const listings = readMarketListings_();
      const idx = listings.findIndex(function (l) { return l.id === listingId; });
      if (idx === -1) return err_(404, 'この出品はすでに売却または取り下げられています。');
      const listing = listings[idx];
      if (listing.sellerKey === account.nameKey) return err_(400, '自分の出品は購入できません。');
      const state = readHunterState_(account.nameKey);
      if (!state) return err_(400, 'セーブデータが読み込まれていません。');
      flushPendingPayouts_(account, state);

      if (listing.currency === 'GOLD') {
        if ((Number(state.gold) || 0) < listing.price) return err_(400, 'ゴールドが不足しています。');
        state.gold = Number(state.gold) - listing.price;
      } else {
        if ((Number(state.gems) || 0) < listing.price) return err_(400, '竜晶石が不足しています。');
        state.gems = Number(state.gems) - listing.price;
      }

      const uniqueItem = Object.assign({}, listing.itemData, {
        id: listing.itemData.id + '_t_' + Date.now() + '_' + Utilities.getUuid().slice(0, 4),
      });
      if (listing.itemType === 'WEAPON') state.ownedWeapons = (state.ownedWeapons || []).concat([uniqueItem]);
      else if (listing.itemType === 'ARMOR') state.ownedArmors = (state.ownedArmors || []).concat([uniqueItem]);
      else if (listing.itemType === 'SKILL') state.ownedSkills = (state.ownedSkills || []).concat([uniqueItem]);
      else if (listing.itemType === 'UNIQUE_SKILL') state.ownedUniqueSkills = (state.ownedUniqueSkills || []).concat([uniqueItem]);
      else if (listing.itemType === 'MATERIAL' || listing.itemType === 'FOOD') {
        const inv = Array.isArray(state.inventory) ? state.inventory : [];
        const exist = inv.find(function (i) { return i.name === listing.itemData.name; });
        const addCount = Number(listing.quantity || listing.itemData.count || 1);
        if (exist) exist.count = (Number(exist.count) || 0) + addCount;
        else inv.push(Object.assign({}, uniqueItem, { count: addCount }));
        state.inventory = inv;
      } else if (listing.itemType === 'MONSTER') {
        state.recruitedMonsters = (state.recruitedMonsters || []).concat([uniqueItem]);
      }

      const accountsMap = readAccountsMap_();
      const seller = accountsMap[listing.sellerKey];
      if (seller) {
        if (listing.currency === 'GOLD') seller.pendingGold = (Number(seller.pendingGold) || 0) + listing.price;
        else seller.pendingGems = (Number(seller.pendingGems) || 0) + listing.price;
        seller.updatedAt = Date.now();
        upsertAccount_(seller);
      }
      listings.splice(idx, 1);
      writeMarketListings_(listings);
      account.updatedAt = Date.now();
      upsertAccount_(account);
      writeHunterState_(account.nameKey, state);

      return ok_({ ok: true, boughtItem: uniqueItem, hunterState: state });
    }

    // マーケット取り下げ
    const delMktMatch = cleanPath.match(/^\/api\/market\/(.+)$/);
    if (m === 'DELETE' && delMktMatch) {
      const listingId = safeDecode_(delMktMatch[1]);
      const listings = readMarketListings_();
      const idx = listings.findIndex(function (l) { return l.id === listingId; });
      if (idx === -1) return err_(404, '出品が見つかりません。');
      const listing = listings[idx];
      if (listing.sellerKey !== account.nameKey) return err_(403, '他のプレイヤーの出品は取り下げできません。');
      const state = readHunterState_(account.nameKey);
      if (state) {
        if (listing.itemType === 'WEAPON') state.ownedWeapons = (state.ownedWeapons || []).concat([listing.itemData]);
        else if (listing.itemType === 'ARMOR') state.ownedArmors = (state.ownedArmors || []).concat([listing.itemData]);
        else if (listing.itemType === 'SKILL') state.ownedSkills = (state.ownedSkills || []).concat([listing.itemData]);
        else if (listing.itemType === 'UNIQUE_SKILL') state.ownedUniqueSkills = (state.ownedUniqueSkills || []).concat([listing.itemData]);
        else if (listing.itemType === 'MATERIAL' || listing.itemType === 'FOOD') {
          const inv = Array.isArray(state.inventory) ? state.inventory : [];
          const exist = inv.find(function (i) { return i.name === listing.itemData.name; });
          const qty = Number(listing.quantity || listing.itemData.count || 1);
          if (exist) exist.count = (Number(exist.count) || 0) + qty;
          else inv.push(Object.assign({}, listing.itemData, { count: qty }));
          state.inventory = inv;
        } else if (listing.itemType === 'MONSTER') {
          state.recruitedMonsters = (state.recruitedMonsters || []).concat([listing.itemData]);
        }
        writeHunterState_(account.nameKey, state);
      }
      listings.splice(idx, 1);
      writeMarketListings_(listings);
      return ok_({ ok: true, hunterState: state });
    }

    // ---------- フレンド ----------
    if (m === 'GET' && cleanPath === '/api/friends') return ok_(buildFriendsState_(account.nameKey));

    if (m === 'POST' && cleanPath === '/api/friends/request') {
      const rawTarget = typeof payload.targetName === 'string' ? payload.targetName.trim() : '';
      if (!rawTarget) return err_(400, 'プレイヤー名を入力してください。');
      const targetKey = normalizeName_(rawTarget);
      if (targetKey === account.nameKey) return err_(400, '自分自身には申請できません。');
      const accountsMap = readAccountsMap_();
      const targetAcc = accountsMap[targetKey];
      if (!targetAcc) return err_(404, 'プレイヤーが見つかりません。');
      const reqs = readFriendRequests_();
      const revIdx = reqs.findIndex(function (r) { return r.fromKey === targetKey && r.toKey === account.nameKey; });
      if (revIdx !== -1) {
        reqs.splice(revIdx, 1);
        writeFriendRequests_(reqs);
        addFriendshipBothWays_(account.nameKey, targetKey);
        return ok_(Object.assign({ ok: true, autoAccepted: true, message: targetAcc.name + ' とフレンドになりました！' }, buildFriendsState_(account.nameKey)));
      }
      reqs.push({ id: 'fr_' + Date.now() + '_' + Utilities.getUuid().slice(0, 8), fromKey: account.nameKey, toKey: targetKey, createdAt: Date.now() });
      writeFriendRequests_(reqs);
      return okStatus_(201, Object.assign({ ok: true, autoAccepted: false, message: targetAcc.name + ' に申請を送りました！' }, buildFriendsState_(account.nameKey)));
    }

    const accFrMatch = cleanPath.match(/^\/api\/friends\/accept\/(.+)$/);
    if (m === 'POST' && accFrMatch) {
      const reqId = safeDecode_(accFrMatch[1]);
      const reqs = readFriendRequests_();
      const idx = reqs.findIndex(function (r) { return r.id === reqId; });
      if (idx === -1) return err_(404, '申請が見つかりません。');
      const fReq = reqs[idx];
      if (fReq.toKey !== account.nameKey) return err_(403, '権限がありません。');
      reqs.splice(idx, 1);
      writeFriendRequests_(reqs);
      addFriendshipBothWays_(fReq.fromKey, fReq.toKey);
      return ok_(Object.assign({ ok: true }, buildFriendsState_(account.nameKey)));
    }

    const rejFrMatch = cleanPath.match(/^\/api\/friends\/reject\/(.+)$/);
    if (m === 'POST' && rejFrMatch) {
      const reqId = safeDecode_(rejFrMatch[1]);
      const reqs = readFriendRequests_();
      const idx = reqs.findIndex(function (r) { return r.id === reqId; });
      if (idx === -1) return err_(404, '申請が見つかりません。');
      const fReq = reqs[idx];
      if (fReq.toKey !== account.nameKey && fReq.fromKey !== account.nameKey) return err_(403, '権限がありません。');
      reqs.splice(idx, 1);
      writeFriendRequests_(reqs);
      return ok_(Object.assign({ ok: true }, buildFriendsState_(account.nameKey)));
    }

    const rmFrMatch = cleanPath.match(/^\/api\/friends\/(.+)$/);
    if (m === 'DELETE' && rmFrMatch) {
      const targetKey = normalizeName_(safeDecode_(rmFrMatch[1]));
      if (!targetKey || targetKey === account.nameKey) return err_(400, '無効な指定です。');
      removeFriendshipBothWays_(account.nameKey, targetKey);
      return ok_(Object.assign({ ok: true }, buildFriendsState_(account.nameKey)));
    }

    // ---------- ギルド ----------
    if (m === 'POST' && cleanPath === '/api/guilds/create') {
      const guilds = readGuilds_();
      if (guilds.some(function (g) { return g.members.some(function (mb) { return mb.nameKey === account.nameKey; }); })) {
        return err_(400, 'すでにギルドに所属しています。先に脱退してください。');
      }
      const name = String(payload.name || '').trim().slice(0, 18);
      const tag = String(payload.tag || 'DHC').trim().slice(0, 4).toUpperCase() || 'DHC';
      if (name.length < 2) return err_(400, 'ギルド名は2文字以上で入力してください。');
      const now = Date.now();
      const g = {
        id: 'gld_' + now + '_' + Utilities.getUuid().slice(0, 6),
        name: name,
        tag: tag,
        emblemColor: String(payload.emblemColor || '#c9a44c'),
        description: String(payload.description || '').trim().slice(0, 120),
        leaderName: account.name,
        leaderKey: account.nameKey,
        maxMembers: 20,
        wins: 0,
        losses: 0,
        points: 1000,
        createdAt: now,
        members: [{ nameKey: account.nameKey, role: 'LEADER', joinedAt: now }],
        messages: [{ id: 'gm_' + now, guildId: '', senderName: 'システム', senderHr: 99, text: account.name + ' がギルド「' + name + '」を創設しました！', timestamp: now, isSystem: true }],
      };
      guilds.unshift(g);
      writeGuilds_(guilds);
      return okStatus_(201, buildGuildOverview_(account.nameKey));
    }

    const joinGuildMatch = cleanPath.match(/^\/api\/guilds\/([^/]+)\/join$/);
    if (m === 'POST' && joinGuildMatch) {
      const gId = safeDecode_(joinGuildMatch[1]);
      const guilds = readGuilds_();
      if (guilds.some(function (g) { return g.members.some(function (mb) { return mb.nameKey === account.nameKey; }); })) {
        return err_(400, 'すでにギルドに所属しています。');
      }
      const g = guilds.find(function (x) { return x.id === gId; });
      if (!g) return err_(404, 'ギルドが見つかりません。');
      if (g.members.length >= g.maxMembers) return err_(400, 'ギルドが満員です。');
      const now = Date.now();
      g.members.push({ nameKey: account.nameKey, role: 'MEMBER', joinedAt: now });
      g.messages.push({ id: 'gm_' + now, guildId: g.id, senderName: 'システム', senderHr: 99, text: account.name + ' がギルドに加入しました！', timestamp: now, isSystem: true });
      writeGuilds_(guilds);
      return ok_(buildGuildOverview_(account.nameKey));
    }

    if (m === 'POST' && cleanPath === '/api/guilds/leave') {
      let guilds = readGuilds_();
      const idx = guilds.findIndex(function (g) { return g.members.some(function (mb) { return mb.nameKey === account.nameKey; }); });
      if (idx === -1) return err_(400, 'ギルドに所属していません。');
      const g = guilds[idx];
      g.members = g.members.filter(function (mb) { return mb.nameKey !== account.nameKey; });
      if (g.members.length === 0) guilds.splice(idx, 1);
      else if (g.leaderKey === account.nameKey) {
        g.members[0].role = 'LEADER';
        g.leaderKey = g.members[0].nameKey;
      }
      writeGuilds_(guilds);
      return ok_(buildGuildOverview_(account.nameKey));
    }

    if (m === 'POST' && cleanPath === '/api/guilds/chat') {
      const text = String(payload.text || '').trim().slice(0, 300);
      if (!text) return err_(400, 'メッセージを入力してください。');
      const guilds = readGuilds_();
      const g = guilds.find(function (x) { return x.members.some(function (mb) { return mb.nameKey === account.nameKey; }); });
      if (!g) return err_(400, 'ギルドに所属していません。');
      const state = readHunterState_(account.nameKey) || {};
      g.messages.push({ id: 'gm_' + Date.now() + '_' + Utilities.getUuid().slice(0, 4), guildId: g.id, senderName: account.name, senderHr: Number(state.hr) || 1, text: text, timestamp: Date.now() });
      if (g.messages.length > 80) g.messages = g.messages.slice(-80);
      writeGuilds_(guilds);
      return ok_(buildGuildOverview_(account.nameKey));
    }

    if (m === 'GET' && cleanPath === '/api/guilds/raid-ranking') {
      return ok_({ ranking: [] });
    }

    const facGetMatch = cleanPath.match(/^\/api\/guilds\/([^/]+)\/facilities$/);
    if (m === 'GET' && facGetMatch) {
      const gId = decodeURIComponent(facGetMatch[1]);
      const guilds = readGuilds_();
      if (!guilds.some(function (x) { return x.id === gId; })) return err_(404, 'ギルドが見つかりません。');
      const facSheet = getSheet_('guildFacilities', ['guildId', 'json']);
      let fac = { expLevel: 1, dropLevel: 1, atkLevel: 1, defLevel: 1, bankGold: 0 };
      if (facSheet.getLastRow() > 1) {
        const rows = facSheet.getRange(2, 1, facSheet.getLastRow() - 1, 2).getValues();
        for (let i = 0; i < rows.length; i++) {
          if (String(rows[i][0]) === gId) {
            try { fac = Object.assign(fac, JSON.parse(String(rows[i][1]))); } catch (_) {}
            break;
          }
        }
      }
      return ok_({ facilities: fac });
    }

    if (m === 'POST' && cleanPath === '/api/guild/donate') {
      if (!account) return err_(401, 'ログインが必要です。');
      const guilds = readGuilds_();
      const g = guilds.find(function (x) { return x.members.some(function (mb) { return mb.nameKey === account.nameKey; }); });
      if (!g) return err_(400, 'ギルドに所属していません。');
      const facType = String(payload.facility || 'EXP').toUpperCase();
      const amount = Math.floor(Number(payload.amount) || 0);
      if (['EXP', 'DROP', 'ATK', 'DEF'].indexOf(facType) === -1) return err_(400, '施設タイプが不正です。');
      if (amount < 500 || amount > 500000) return err_(400, '寄付額は500G〜500,000Gで指定してください。');
      const state = readHunterState_(account.nameKey) || {};
      const currentGold = Number(state.gold) || 0;
      if (currentGold < amount) return err_(400, 'ゴールドが不足しています。');
      state.gold = currentGold - amount;
      writeHunterState_(account.nameKey, state);

      const facSheet = getSheet_('guildFacilities', ['guildId', 'json']);
      let rowIdx = -1;
      let fac = { expLevel: 1, dropLevel: 1, atkLevel: 1, defLevel: 1, bankGold: 0 };
      if (facSheet.getLastRow() > 1) {
        const rows = facSheet.getRange(2, 1, facSheet.getLastRow() - 1, 2).getValues();
        for (let i = 0; i < rows.length; i++) {
          if (String(rows[i][0]) === g.id) {
            rowIdx = i + 2;
            try { fac = Object.assign(fac, JSON.parse(String(rows[i][1]))); } catch (_) {}
            break;
          }
        }
      }
      fac.bankGold = (Number(fac.bankGold) || 0) + amount;
      const levelKey = facType === 'EXP' ? 'expLevel' : facType === 'DROP' ? 'dropLevel' : facType === 'ATK' ? 'atkLevel' : 'defLevel';
      let leveledUp = false;
      while ((Number(fac[levelKey]) || 1) < 20 && fac.bankGold >= (Number(fac[levelKey]) || 1) * 10000) {
        fac.bankGold -= (Number(fac[levelKey]) || 1) * 10000;
        fac[levelKey] = (Number(fac[levelKey]) || 1) + 1;
        leveledUp = true;
      }
      if (rowIdx > 0) facSheet.getRange(rowIdx, 2).setValue(JSON.stringify(fac));
      else facSheet.appendRow([g.id, JSON.stringify(fac)]);
      return ok_({ ok: true, facilities: fac, leveledUp: leveledUp, newLevel: fac[levelKey], hunterState: state });
    }

    // ---------- メール・DM・ゴールド/竜晶石譲渡 ----------
    if (m === 'GET' && cleanPath === '/api/mail') {
      if (!account) return err_(401, 'ログインが必要です。');
      const items = readUserMailGas_(account.nameKey);
      const unreadCount = items.filter(function (x) { return !x.read; }).length;
      const unclaimedCount = items.filter(function (x) { return (x.type === 'TRANSFER_GOLD' || x.type === 'TRANSFER_GEMS') && !x.claimed; }).length;
      const badgeCount = items.filter(function (x) { return !x.read || ((x.type === 'TRANSFER_GOLD' || x.type === 'TRANSFER_GEMS') && !x.claimed); }).length;
      return ok_({ mails: items, unreadCount: unreadCount, unclaimedCount: unclaimedCount, badgeCount: badgeCount });
    }
    if (m === 'POST' && cleanPath === '/api/mail/dm') {
      if (!account) return err_(401, 'ログインが必要です。');
      const recName = String(payload.recipientName || '').trim();
      const bodyTxt = String(payload.body || '').trim().slice(0, 500);
      const subj = String(payload.subject || '').trim().slice(0, 60) || (account.name + ' からのDM');
      if (!recName || !bodyTxt) return err_(400, '宛先とメッセージを入力してください。');
      const tKey = normalizeName_(recName);
      if (tKey === account.nameKey) return err_(400, '自分自身には送信できません。');
      const accs = readAccountsMap_();
      const rec = accs[tKey];
      if (!rec) return err_(404, 'アカウント「' + recName + '」が見つかりません。');
      const mail = pushUserMailGas_(tKey, {
        type: 'DM', senderName: account.name, recipientName: rec.name, subject: subj, body: bodyTxt, claimed: true,
      });
      return ok_({ ok: true, mail: mail });
    }
    if (m === 'POST' && cleanPath === '/api/mail/transfer') {
      if (!account) return err_(401, 'ログインが必要です。');
      const recName = String(payload.recipientName || '').trim();
      const currency = payload.currency === 'GEMS' ? 'GEMS' : 'GOLD';
      const amount = Math.floor(Number(payload.amount) || 0);
      const note = String(payload.body || '').trim().slice(0, 300);
      if (!recName || amount <= 0) return err_(400, '宛先と1以上の金額を入力してください。');
      const tKey = normalizeName_(recName);
      if (tKey === account.nameKey) return err_(400, '自分自身には譲渡できません。');
      const accs = readAccountsMap_();
      const rec = accs[tKey];
      if (!rec) return err_(404, 'アカウント「' + recName + '」が見つかりません。');
      const st = readHunterState_(account.nameKey);
      if (!st) return err_(400, 'セーブデータがありません。');
      if (currency === 'GOLD') {
        if ((Number(st.gold) || 0) < amount) return err_(400, 'ゴールドが不足しています。');
        st.gold = (Number(st.gold) || 0) - amount;
      } else {
        if ((Number(st.gems) || 0) < amount) return err_(400, '竜晶石が不足しています。');
        st.gems = (Number(st.gems) || 0) - amount;
      }
      writeHunterState_(account.nameKey, st);
      const unit = currency === 'GOLD' ? 'G' : '竜晶石';
      const mail = pushUserMailGas_(tKey, {
        type: currency === 'GOLD' ? 'TRANSFER_GOLD' : 'TRANSFER_GEMS',
        senderName: account.name, recipientName: rec.name,
        subject: account.name + ' から ' + amount.toLocaleString() + ' ' + unit + ' の譲渡',
        body: note || (account.name + ' さんから ' + amount.toLocaleString() + ' ' + unit + ' が届きました！'),
        amount: amount, claimed: false,
      });
      return ok_({ ok: true, mail: mail, hunterState: st });
    }
    if (m === 'POST' && /^\/api\/mail\/claim\/[^/]+$/.test(cleanPath)) {
      if (!account) return err_(401, 'ログインが必要です。');
      const mailId = safeDecode_(cleanPath.split('/').pop());
      const st = readHunterState_(account.nameKey);
      if (!st) return err_(400, 'セーブデータがありません。');
      const items = readUserMailGas_(account.nameKey);
      const mail = items.find(function (x) { return x.id === mailId; });
      if (!mail) return err_(404, 'メールが見つかりません。');
      if (mail.claimed || (mail.type !== 'TRANSFER_GOLD' && mail.type !== 'TRANSFER_GEMS')) return err_(400, 'すでに受取済か譲渡メールではありません。');
      const amt = Math.max(0, Math.floor(Number(mail.amount) || 0));
      if (mail.type === 'TRANSFER_GOLD') st.gold = (Number(st.gold) || 0) + amt;
      else st.gems = (Number(st.gems) || 0) + amt;
      mail.claimed = true; mail.read = true;
      writeUserMailGas_(account.nameKey, items);
      writeHunterState_(account.nameKey, st);
      return ok_({ ok: true, mail: mail, hunterState: st });
    }
    if (m === 'POST' && cleanPath === '/api/mail/read') {
      if (!account) return err_(401, 'ログインが必要です。');
      const items = readUserMailGas_(account.nameKey);
      items.forEach(function (x) { x.read = true; });
      writeUserMailGas_(account.nameKey, items);
      return ok_({ ok: true });
    }
    if (m === 'DELETE' && /^\/api\/mail\/[^/]+$/.test(cleanPath)) {
      if (!account) return err_(401, 'ログインが必要です。');
      const mailId = safeDecode_(cleanPath.split('/').pop());
      const items = readUserMailGas_(account.nameKey);
      const target = items.find(function (x) { return x.id === mailId; });
      if (!target) return err_(404, 'メールが見つかりません。');
      if ((target.type === 'TRANSFER_GOLD' || target.type === 'TRANSFER_GEMS') && !target.claimed) return err_(400, '未受取の譲渡メールは削除できません。');
      writeUserMailGas_(account.nameKey, items.filter(function (x) { return x.id !== mailId; }));
      return ok_({ ok: true });
    }

    // ---------- 非同期PVP（手動バトル vs 戦略CPU） ----------
    if (m === 'POST' && cleanPath === '/api/pvp/async/start') {
      if (!account) return err_(401, 'ログインが必要です。');
      const tKey = normalizeName_(payload.targetName || '');
      if (!tKey || tKey === account.nameKey) return err_(400, '対戦相手が無効です。');
      const accs = readAccountsMap_();
      const def = accs[tKey];
      if (!def) return err_(404, '相手が見つかりません。');
      const fA = buildPvpFighter_(account, readHunterState_(account.nameKey) || {});
      const fB = buildPvpFighter_(def, readHunterState_(def.nameKey) || {});
      const matchId = 'apvp_' + Date.now() + '_' + Utilities.getUuid().slice(0, 6);
      CacheService.getScriptCache().put('dhc_apvp_' + matchId, JSON.stringify({ c: account.nameKey, d: def.nameKey }), 900);
      return ok_({ ok: true, matchId: matchId, me: fA, opponent: fB });
    }
    if (m === 'POST' && cleanPath === '/api/pvp/async/finish') {
      if (!account) return err_(401, 'ログインが必要です。');
      const matchId = String(payload.matchId || '');
      const cache = CacheService.getScriptCache();
      const raw = cache.get('dhc_apvp_' + matchId);
      if (!raw) return err_(404, '対戦セッションが見つかりません。');
      cache.remove('dhc_apvp_' + matchId);
      const pending = JSON.parse(raw);
      if (pending.c !== account.nameKey) return err_(403, '権限がありません。');
      const accs = readAccountsMap_();
      const def = accs[pending.d];
      if (!def) return err_(404, '相手データが見つかりません。');
      const won = Boolean(payload.won);
      const winner = won ? account : def;
      const loser = won ? def : account;
      const wPts = typeof winner.pvpPoints === 'number' ? winner.pvpPoints : 1000;
      const lPts = typeof loser.pvpPoints === 'number' ? loser.pvpPoints : 1000;
      const transfer = Math.min(lPts, Math.max(15, Math.min(50, 25 + Math.floor((lPts - wPts) / 25))));
      winner.pvpPoints = wPts + transfer; loser.pvpPoints = Math.max(0, lPts - transfer);
      winner.pvpWins = (winner.pvpWins || 0) + 1; loser.pvpLosses = (loser.pvpLosses || 0) + 1;
      upsertAccount_(winner); upsertAccount_(loser);
      return ok_({
        ok: true, won: won, winnerName: winner.name, loserName: loser.name,
        pointsTransferred: transfer, myPointsAfter: account.pvpPoints || 0, opponentPointsAfter: def.pvpPoints || 0,
      });
    }

    return err_(404, 'Not Found: ' + m + ' ' + cleanPath);
  } catch (err) {
    const msg = String((err && err.message) || err || '');
    if (msg.indexOf('ロック') !== -1 || msg.toLowerCase().indexOf('lock') !== -1 || msg.toLowerCase().indexOf('timeout') !== -1) {
      return {
        status: 503,
        body: {
          error: 'サーバーが混み合っています。少し待ってから自動再試行します。',
          retryable: true,
        },
      };
    }
    return err_(500, 'サーバーエラー: ' + msg);
  } finally {
    if (lockAcquired) {
      try { lock.releaseLock(); } catch (_) {}
    }
  }
}

function acquireLockSoft_(lock, maxWaitMs) {
  const deadline = Date.now() + (Number(maxWaitMs) || 8000);
  while (Date.now() < deadline) {
    const remaining = deadline - Date.now();
    const slice = Math.max(250, Math.min(1200, remaining));
    try {
      if (lock.tryLock(slice)) return true;
    } catch (_) {}
    Utilities.sleep(140 + Math.floor(Math.random() * 180));
  }
  return false;
}

function maybeSyncRankingSheet_(force) {
  const cache = CacheService.getScriptCache();
  try {
    if (!force && cache.get('dhc_rank_sync_ts_v1')) return;
    cache.put('dhc_rank_sync_ts_v1', String(Date.now()), 60);
    syncRankingSheet_(readAccountsMap_());
  } catch (_) {}
}

// ==================== 共通ヘルパー ====================

function ok_(data) { return { status: 200, body: data }; }
function okStatus_(status, data) { return { status: status, body: data }; }
function err_(status, message) { return { status: status, body: { error: message } }; }
function safeDecode_(s) { try { return decodeURIComponent(String(s || '')); } catch (_) { return ''; } }
function normalizeName_(n) { return String(n || '').trim().toLowerCase(); }
function sanitizeRoom_(r) { const v = String(r || 'ALL').toUpperCase(); return VALID_CHAT_ROOMS.indexOf(v) !== -1 ? v : 'ALL'; }

function formatRemainingJa_(ms) {
  const sec = Math.max(0, Math.ceil(ms / 1000));
  const d = Math.floor(sec / 86400);
  const h = Math.floor((sec % 86400) / 3600);
  const m = Math.floor((sec % 3600) / 60);
  if (d > 0) return d + '日' + h + '時間';
  if (h > 0) return h + '時間' + m + '分';
  return m + '分';
}

function extractBearerToken_(h) {
  if (!h || typeof h !== 'string') return '';
  const match = h.match(/^Bearer\s+(.+)$/i);
  return match ? match[1].trim() : '';
}

function sanitizeAvatarUrl_(raw) {
  if (!raw) return { ok: true, url: '' };
  const t = String(raw).trim();
  if (t.length > 500 || !/^https?:\/\/[^\s/$.?#].[^\s]*$/i.test(t)) return { ok: false, error: '無効な画像URLです。' };
  return { ok: true, url: t };
}

function hashPassword_(pw, salt) {
  let d = Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, salt + ':' + pw, Utilities.Charset.UTF_8);
  for (let i = 0; i < 32; i++) d = Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, salt + ':' + bytesToHex_(d), Utilities.Charset.UTF_8);
  return bytesToHex_(d);
}

function bytesToHex_(bytes) {
  return bytes.map(function (b) { return ('0' + ((b < 0 ? b + 256 : b).toString(16))).slice(-2); }).join('');
}

function constantTimeEquals_(a, b) {
  if (typeof a !== 'string' || typeof b !== 'string' || a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

function getSheet_(name, headers) {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sheet = ss.getSheetByName(name);
  if (!sheet) { sheet = ss.insertSheet(name); sheet.appendRow(headers); }
  else if (sheet.getLastRow() === 0) sheet.appendRow(headers);
  return sheet;
}

// ==================== アカウント & セーブ ====================

const ACC_HEADERS = ['nameKey', 'name', 'passwordHash', 'salt', 'avatarUrl', 'pendingGold', 'pendingGems', 'createdAt', 'updatedAt', 'pvpPoints', 'pvpWins', 'pvpLosses'];

function readAccountsMap_() {
  const sheet = getSheet_(SHEET_ACCOUNTS, ACC_HEADERS);
  const lastRow = sheet.getLastRow();
  const map = {};
  if (lastRow <= 1) return map;
  const cols = Math.max(9, sheet.getLastColumn());
  const rows = sheet.getRange(2, 1, lastRow - 1, cols).getValues();
  rows.forEach(function (r) {
    const key = String(r[0] || '');
    if (!key) return;
    map[key] = {
      nameKey: key, name: String(r[1] || ''), passwordHash: String(r[2] || ''),
      salt: String(r[3] || ''), avatarUrl: String(r[4] || ''),
      pendingGold: Number(r[5]) || 0, pendingGems: Number(r[6]) || 0,
      createdAt: Number(r[7]) || 0, updatedAt: Number(r[8]) || 0,
      pvpPoints: (r[9] !== '' && r[9] !== undefined && !isNaN(Number(r[9]))) ? Number(r[9]) : 1000,
      pvpWins: Number(r[10]) || 0, pvpLosses: Number(r[11]) || 0,
    };
  });
  return map;
}

function upsertAccount_(acc) {
  const sheet = getSheet_(SHEET_ACCOUNTS, ACC_HEADERS);
  const vals = [
    acc.nameKey, acc.name, acc.passwordHash, acc.salt, acc.avatarUrl || '',
    Number(acc.pendingGold) || 0, Number(acc.pendingGems) || 0,
    Number(acc.createdAt) || Date.now(), Number(acc.updatedAt) || Date.now(),
    typeof acc.pvpPoints === 'number' ? acc.pvpPoints : 1000,
    Number(acc.pvpWins) || 0, Number(acc.pvpLosses) || 0,
  ];
  const lastRow = sheet.getLastRow();
  if (lastRow > 1) {
    const keys = sheet.getRange(2, 1, lastRow - 1, 1).getValues();
    for (let i = 0; i < keys.length; i++) {
      if (String(keys[i][0]) === acc.nameKey) {
        sheet.getRange(i + 2, 1, 1, ACC_HEADERS.length).setValues([vals]);
        return;
      }
    }
  }
  sheet.appendRow(vals);
}

function publicAccount_(a) { return { name: a.name, avatarUrl: a.avatarUrl || '', createdAt: a.createdAt, updatedAt: a.updatedAt }; }

function writeHunterState_(nameKey, state) {
  const sheet = getSheet_(SHEET_SAVES, ['nameKey', 'chunkIndex', 'chunkData']);
  const json = JSON.stringify(state);
  const chunks = [];
  for (let i = 0; i < json.length; i += CHUNK_SIZE) chunks.push(json.slice(i, i + CHUNK_SIZE));
  if (chunks.length === 0) chunks.push('{}');
  const lastRow = sheet.getLastRow();
  if (lastRow <= 1) {
    sheet.getRange(2, 1, chunks.length, 3).setValues(chunks.map(function (c, i) { return [nameKey, i, c]; }));
    return;
  }
  const allRows = sheet.getRange(2, 1, lastRow - 1, 3).getValues();
  const mineIndices = [];
  for (let i = 0; i < allRows.length; i++) {
    if (String(allRows[i][0]) === nameKey) mineIndices.push(i);
  }
  // Fast in-place update when chunk count matches (skips wiping all other players!)
  if (mineIndices.length === chunks.length) {
    let contiguous = true;
    for (let j = 1; j < mineIndices.length; j++) {
      if (mineIndices[j] !== mineIndices[j - 1] + 1) { contiguous = false; break; }
    }
    if (contiguous) {
      sheet.getRange(mineIndices[0] + 2, 1, chunks.length, 3)
        .setValues(chunks.map(function (c, i) { return [nameKey, i, c]; }));
      return;
    }
  }
  // Fallback: compact rewrite (only clear trailing rows if shrunk)
  const keep = [];
  for (let i = 0; i < allRows.length; i++) {
    if (String(allRows[i][0]) !== nameKey) keep.push(allRows[i]);
  }
  chunks.forEach(function (c, i) { keep.push([nameKey, i, c]); });
  if (keep.length > 0) sheet.getRange(2, 1, keep.length, 3).setValues(keep);
  const prevCount = lastRow - 1;
  if (keep.length < prevCount) {
    sheet.getRange(keep.length + 2, 1, prevCount - keep.length, 3).clearContent();
  }
}

function readHunterState_(nameKey) {
  const sheet = getSheet_(SHEET_SAVES, ['nameKey', 'chunkIndex', 'chunkData']);
  const lastRow = sheet.getLastRow();
  if (lastRow <= 1) return null;
  const mine = sheet.getRange(2, 1, lastRow - 1, 3).getValues()
    .filter(function (r) { return String(r[0]) === nameKey; })
    .sort(function (a, b) { return (Number(a[1]) || 0) - (Number(b[1]) || 0); });
  if (mine.length === 0) return null;
  try { return JSON.parse(mine.map(function (r) { return String(r[2] || ''); }).join('')); } catch (_) { return null; }
}

function readAllHunterStatesMap_() {
  const sheet = getSheet_(SHEET_SAVES, ['nameKey', 'chunkIndex', 'chunkData']);
  const lastRow = sheet.getLastRow();
  const grouped = {};
  if (lastRow <= 1) return grouped;
  sheet.getRange(2, 1, lastRow - 1, 3).getValues().forEach(function (r) {
    const k = String(r[0] || '');
    if (!k) return;
    if (!grouped[k]) grouped[k] = [];
    grouped[k].push({ idx: Number(r[1]) || 0, data: String(r[2] || '') });
  });
  const out = {};
  Object.keys(grouped).forEach(function (k) {
    try { out[k] = JSON.parse(grouped[k].sort(function (a, b) { return a.idx - b.idx; }).map(function (x) { return x.data; }).join('')); } catch (_) {}
  });
  return out;
}

function flushPendingPayouts_(acc, state) {
  const g = Number(acc.pendingGold) || 0;
  const m = Number(acc.pendingGems) || 0;
  if (state && (g > 0 || m > 0)) {
    state.gold = (Number(state.gold) || 0) + g;
    state.gems = (Number(state.gems) || 0) + m;
    acc.pendingGold = 0; acc.pendingGems = 0; acc.updatedAt = Date.now();
    upsertAccount_(acc);
    writeHunterState_(acc.nameKey, state);
    return { gold: g, gems: m };
  }
  return { gold: 0, gems: 0 };
}

// ==================== セッション ====================

function createSession_(nameKey) {
  const token = Utilities.getUuid().replace(/-/g, '') + Utilities.getUuid().replace(/-/g, '');
  const now = Date.now();
  getSheet_(SHEET_SESSIONS, ['token', 'nameKey', 'createdAt', 'expiresAt']).appendRow([token, nameKey, now, now + SESSION_TTL_MS]);
  try { CacheService.getScriptCache().put('sess_' + token, nameKey, 21600); } catch (_) {}
  return token;
}

function requireAuth_(token) {
  if (!token) return { ok: false, error: 'ログインが必要です。' };
  const accountsMap = readAccountsMap_();
  let nameKey = '';
  try { nameKey = CacheService.getScriptCache().get('sess_' + token) || ''; } catch (_) {}
  if (!nameKey) {
    const sheet = getSheet_(SHEET_SESSIONS, ['token', 'nameKey', 'createdAt', 'expiresAt']);
    const lastRow = sheet.getLastRow();
    if (lastRow > 1) {
      const rows = sheet.getRange(2, 1, lastRow - 1, 4).getValues();
      const now = Date.now();
      for (let i = rows.length - 1; i >= 0; i--) {
        if (String(rows[i][0]) === token) {
          if ((Number(rows[i][3]) || 0) < now) return { ok: false, error: 'セッションが期限切れです。' };
          nameKey = String(rows[i][1] || '');
          try { CacheService.getScriptCache().put('sess_' + token, nameKey, 21600); } catch (_) {}
          break;
        }
      }
    }
  }
  if (!nameKey || !accountsMap[nameKey]) return { ok: false, error: 'セッションが無効です。' };
  return { ok: true, account: accountsMap[nameKey] };
}

function deleteSession_(token) {
  if (!token) return;
  try { CacheService.getScriptCache().remove('sess_' + token); } catch (_) {}
  const sheet = getSheet_(SHEET_SESSIONS, ['token', 'nameKey', 'createdAt', 'expiresAt']);
  const lastRow = sheet.getLastRow();
  if (lastRow <= 1) return;
  const keep = sheet.getRange(2, 1, lastRow - 1, 4).getValues().filter(function (r) { return String(r[0]) !== token; });
  sheet.getRange(2, 1, lastRow - 1, 4).clearContent();
  if (keep.length > 0) sheet.getRange(2, 1, keep.length, 4).setValues(keep);
}

function countActiveSessions_() {
  const sheet = getSheet_(SHEET_SESSIONS, ['token', 'nameKey', 'createdAt', 'expiresAt']);
  const lastRow = sheet.getLastRow();
  if (lastRow <= 1) return 1;
  const now = Date.now();
  const seen = {};
  sheet.getRange(2, 1, lastRow - 1, 4).getValues().forEach(function (r) {
    if ((Number(r[3]) || 0) >= now && r[1]) seen[String(r[1])] = true;
  });
  return Math.max(1, Object.keys(seen).length);
}

// ==================== ランキング & 1週間シーズン ====================

function getRankReward_(rank) {
  const BG = 50000, BM = 10000;
  if (rank === 1) return { gold: BG, gems: BM };
  if (rank === 2) return { gold: Math.floor(BG / 2), gems: Math.floor(BM / 2) };
  if (rank === 3) return { gold: Math.floor(BG / 3), gems: Math.floor(BM / 3) };
  if (rank <= 10) return { gold: Math.floor(BG / 10), gems: Math.floor(BM / 10) };
  if (rank <= 50) return { gold: Math.floor(BG / 20), gems: Math.floor(BM / 20) };
  return { gold: 0, gems: 0 };
}

function getPvpRankGems_(rank) {
  if (rank === 1) return 30000;
  if (rank === 2) return 15000;
  if (rank === 3) return 10000;
  if (rank <= 10) return 6000;
  if (rank <= 50) return 3000;
  return 0;
}

function readSeasons_() {
  const sheet = getSheet_(SHEET_SEASONS, ['key', 'json']);
  const now = Date.now();
  const ds = new Date(now).toISOString().slice(0, 10);
  const def = {
    rankingSeason: { seasonId: 'S1_' + ds, startedAt: now, endsAt: now + WEEK_MS, settledWinner: null },
    pvpSeason: { seasonId: 'PVP1_' + ds, startedAt: now, endsAt: now + WEEK_MS, settledWinners: [], settledAt: null },
  };
  if (sheet.getLastRow() <= 1) return def;
  try {
    const raw = String(sheet.getRange(2, 2).getValue() || '');
    if (raw) {
      const p = JSON.parse(raw);
      return {
        rankingSeason: p.rankingSeason || def.rankingSeason,
        pvpSeason: p.pvpSeason || def.pvpSeason,
      };
    }
  } catch (_) {}
  return def;
}

function saveSeasons_(data) {
  const sheet = getSheet_(SHEET_SEASONS, ['key', 'json']);
  sheet.getRange(2, 1, 1, 2).setValues([['current', JSON.stringify(data)]]);
}

function ensureSeasonsSettled_(accountsMap) {
  const data = readSeasons_();
  const now = Date.now();
  let dirty = false;
  if (now >= data.rankingSeason.endsAt) {
    const top = buildTop50Ranking_(accountsMap);
    const w = top[0] ? {
      seasonId: data.rankingSeason.seasonId, name: top[0].name, nameKey: normalizeName_(top[0].name),
      powerScore: top[0].powerScore, rewardGold: top[0].rewardGold, rewardGems: top[0].rewardGems,
      claimed: false, settledAt: now,
    } : data.rankingSeason.settledWinner;
    data.rankingSeason = { seasonId: 'S_' + now, startedAt: now, endsAt: now + WEEK_MS, settledWinner: w };
    dirty = true;
  }
  if (now >= data.pvpSeason.endsAt) {
    const pvpTop = buildPvpRanking_(accountsMap);
    const winners = pvpTop.slice(0, 50).map(function (p, i) {
      return { rank: i + 1, name: p.name, nameKey: p.nameKey, pvpPoints: p.pvpPoints, rewardGems: getPvpRankGems_(i + 1), claimed: false };
    });
    data.pvpSeason = { seasonId: 'PVP_' + now, startedAt: now, endsAt: now + WEEK_MS, settledWinners: winners, settledAt: now };
    dirty = true;
  }
  if (dirty) saveSeasons_(data);
  return data;
}

function getRankingSeasonPayload_(rs) {
  return Object.assign({}, rs, { remainingMs: Math.max(0, rs.endsAt - Date.now()) });
}
function getPvpSeasonPayload_(ps) {
  return Object.assign({}, ps, { remainingMs: Math.max(0, ps.endsAt - Date.now()) });
}

function computePowerScore_(state) {
  if (!state || typeof state !== 'object') return 0;
  const clearedCount = Array.isArray(state.clearedQuestIds) ? state.clearedQuestIds.length : 0;
  const totalKills = Math.max(Number(state.totalKills) || 0, clearedCount);
  const hr = Math.max(1, Number(state.hr) || 1);
  return Math.max(0, Math.floor(totalKills * 10 + hr * 100));
}

function buildTop50Ranking_(accountsMap, preloadedStatesMap, includeAll) {
  const statesMap = preloadedStatesMap || readAllHunterStatesMap_();
  const list = Object.keys(accountsMap)
    .map(function (k) {
      const a = accountsMap[k], s = statesMap[k];
      if (!s) return null;
      return {
        name: a.name, nameKey: a.nameKey, avatarUrl: a.avatarUrl || '',
        equippedTitleId: s.equippedTitleId || null,
        powerScore: computePowerScore_(s),
        level: Math.max(1, Number(s.level) || 1), hr: Math.max(1, Number(s.hr) || 1),
        jobName: JOB_LABELS[String(s.currentJobId || 'WARRIOR')] || '戦士',
        clearedQuests: Array.isArray(s.clearedQuestIds) ? s.clearedQuestIds.length : 0, updatedAt: a.updatedAt,
      };
    })
    .filter(Boolean)
    .sort(function (a, b) { return b.powerScore - a.powerScore || b.updatedAt - a.updatedAt; })
    .map(function (e, i) {
      const rw = getRankReward_(i + 1);
      return Object.assign({ rank: i + 1 }, e, { rewardGold: rw.gold, rewardGems: rw.gems });
    });
  return includeAll ? list : list.slice(0, 50);
}

function buildDungeonRanking_(accountsMap, preloadedStatesMap, includeAll) {
  const statesMap = preloadedStatesMap || readAllHunterStatesMap_();
  const list = Object.keys(accountsMap)
    .map(function (k) {
      const a = accountsMap[k], s = statesMap[k];
      if (!s) return null;
      const normalFloor = Math.max(1, Number(s.dungeonFloorReached) || 1);
      const uraFloor = Math.max(1, Number(s.uraDungeonFloorReached) || 1);
      const dangerFloor = Math.max(1, Number(s.dangerDungeonFloorReached) || 1);
      const infiniteFloor = Math.max(1, Number(s.infiniteDungeonFloorReached) || 1);
      const totalFloor = normalFloor + uraFloor + Math.max(0, dangerFloor - 1);
      return {
        name: a.name,
        nameKey: a.nameKey,
        avatarUrl: a.avatarUrl || '',
        equippedTitleId: s.equippedTitleId || null,
        normalFloor: normalFloor,
        uraFloor: uraFloor,
        dangerFloor: dangerFloor,
        infiniteFloor: infiniteFloor,
        totalFloor: totalFloor,
        level: Math.max(1, Number(s.level) || 1),
        hr: Math.max(1, Number(s.hr) || 1),
        jobName: JOB_LABELS[String(s.currentJobId || 'WARRIOR')] || '戦士',
        powerScore: computePowerScore_(s),
        updatedAt: a.updatedAt,
      };
    })
    .filter(Boolean)
    .sort(function (a, b) {
      return (
        b.infiniteFloor - a.infiniteFloor ||
        b.totalFloor - a.totalFloor ||
        b.dangerFloor - a.dangerFloor ||
        b.uraFloor - a.uraFloor ||
        b.normalFloor - a.normalFloor ||
        b.powerScore - a.powerScore ||
        b.updatedAt - a.updatedAt
      );
    })
    .map(function (e, i) {
      return Object.assign({ rank: i + 1 }, e);
    });
  return includeAll ? list : list.slice(0, 50);
}

function buildPvpRanking_(accountsMap, includeAll, preloadedStatesMap) {
  const statesMap = preloadedStatesMap || readAllHunterStatesMap_();
  const list = Object.keys(accountsMap)
    .map(function (k) {
      const a = accountsMap[k], s = statesMap[k];
      if (!s) return null;
      return {
        name: a.name, nameKey: a.nameKey, avatarUrl: a.avatarUrl || '',
        equippedTitleId: s.equippedTitleId || null,
        level: Math.max(1, Number(s.level) || 1), hr: Math.max(1, Number(s.hr) || 1),
        jobName: JOB_LABELS[String(s.currentJobId || 'WARRIOR')] || '戦士',
        powerScore: computePowerScore_(s),
        pvpPoints: typeof a.pvpPoints === 'number' ? a.pvpPoints : 1000,
        pvpWins: Number(a.pvpWins) || 0, pvpLosses: Number(a.pvpLosses) || 0,
        weaponName: String((s.equippedWeapon && s.equippedWeapon.name) || '木の棒'),
        weaponRarity: (s.equippedWeapon && s.equippedWeapon.rarity) || 'N',
        partyCount: Array.isArray(s.activePartyIds) ? s.activePartyIds.length : 0,
      };
    })
    .filter(Boolean)
    .sort(function (a, b) { return b.pvpPoints - a.pvpPoints || b.pvpWins - a.pvpWins || b.powerScore - a.powerScore; });
  return includeAll ? list : list.slice(0, 50);
}

function buildPvpFighter_(acc, s) {
  const subAtk = (s.currentJobId === 'MAJIN' && s.subWeapon) ? Math.floor((Number(s.subWeapon.atk) || 0) * 0.85) : 0;
  const activeIds = Array.isArray(s.activePartyIds) ? s.activePartyIds : [];
  const recruited = Array.isArray(s.recruitedMonsters) ? s.recruitedMonsters : [];
  const partyAtkBonus = activeIds.reduce(function (sum, id) {
    const m = recruited.find(function (x) { return x && x.id === id; });
    return sum + (m ? ((Number(m.atk) || 0) + (Number(m.equippedWeapon && m.equippedWeapon.atk) || 0)) : 0);
  }, 0);
  const eqSkills = Array.isArray(s.equippedSkills) ? s.equippedSkills : [];
  const ownSkills = Array.isArray(s.ownedSkills) ? s.ownedSkills : [];
  const skills = (eqSkills.length > 0 ? eqSkills : ownSkills).slice(0, 4).map(function (sk) {
    return {
      id: String(sk.id || 'sk'),
      name: String(sk.name || '技'),
      rarity: sk.rarity || 'N',
      mpCost: Math.max(0, Number(sk.mpCost) || 0),
      power: Math.max(0, Number(sk.power) || 0),
      type: sk.type || 'ATTACK',
      element: sk.element || 'NONE',
      inflictsStatus: sk.inflictsStatus || undefined,
      debuffAtkPct: Number(sk.debuffAtkPct) || undefined,
      debuffTurns: Number(sk.debuffTurns) || undefined,
      sealEnemySkills: Boolean(sk.sealEnemySkills) || undefined,
      sealTurns: Number(sk.sealTurns) || undefined,
    };
  });
  const maxHp = Math.max(120, Math.floor((Number(s.maxHp) || 45) * 4 + 100));
  const maxMp = Math.max(40, Math.floor((Number(s.maxMp) || 20) * 1.5 + 30));
  return {
    name: acc.name,
    nameKey: acc.nameKey,
    avatarUrl: acc.avatarUrl || '',
    level: Math.max(1, Number(s.level) || 1),
    hr: Math.max(1, Number(s.hr) || 1),
    jobName: JOB_LABELS[String(s.currentJobId || 'WARRIOR')] || '戦士',
    weaponName: String((s.equippedWeapon && s.equippedWeapon.name) || '木の棒'),
    pvpPoints: typeof acc.pvpPoints === 'number' ? acc.pvpPoints : 1000,
    maxHp: maxHp,
    maxMp: maxMp,
    atk: Math.max(10, Math.floor((Number(s.baseAtk) || 5) + (Number(s.equippedWeapon && s.equippedWeapon.atk) || 0) + subAtk)),
    def: Math.max(5, Math.floor((Number(s.baseDef) || 3) + (Number(s.equippedArmor && s.equippedArmor.def) || 0))),
    spd: Math.max(1, Math.floor((Number(s.baseSpd) || 4) + (Number(s.equippedWeapon && s.equippedWeapon.spd) || 0) + (Number(s.equippedArmor && s.equippedArmor.spd) || 0))),
    partyAtkBonus: partyAtkBonus,
    skills: skills,
  };
}

function syncRankingSheet_(accountsMap) {
  const ranking = buildTop50Ranking_(accountsMap);
  const sheet = getSheet_(SHEET_RANKING, ['rank', 'name', 'powerScore', 'level', 'hr', 'jobName', 'clearedQuests', 'updatedAt']);
  if (sheet.getLastRow() > 1) sheet.getRange(2, 1, sheet.getLastRow() - 1, 8).clearContent();
  if (ranking.length > 0) {
    sheet.getRange(2, 1, ranking.length, 8).setValues(ranking.map(function (r) {
      return [r.rank, r.name, r.powerScore, r.level, r.hr, r.jobName, r.clearedQuests, r.updatedAt];
    }));
  }
}

// ==================== PvP戦歴・ギルド ====================

function readPvpLogs_() {
  const sheet = getSheet_(SHEET_PVP_LOGS, ['id', 'json']);
  if (sheet.getLastRow() <= 1) return [];
  const out = [];
  sheet.getRange(2, 2, sheet.getLastRow() - 1, 1).getValues().forEach(function (r) {
    try { if (r[0]) out.push(JSON.parse(String(r[0]))); } catch (_) {}
  });
  return out.reverse();
}

function appendPvpLog_(entry) {
  const sheet = getSheet_(SHEET_PVP_LOGS, ['id', 'json']);
  sheet.appendRow([entry.id, JSON.stringify(entry)]);
  const lastRow = sheet.getLastRow();
  if (lastRow > 60) sheet.deleteRows(2, lastRow - 51);
}

function readGuilds_() {
  const sheet = getSheet_(SHEET_GUILDS, ['id', 'json']);
  if (sheet.getLastRow() <= 1) return [];
  const out = [];
  sheet.getRange(2, 2, sheet.getLastRow() - 1, 1).getValues().forEach(function (r) {
    try { if (r[0]) out.push(JSON.parse(String(r[0]))); } catch (_) {}
  });
  return out;
}

function writeGuilds_(guilds) {
  const sheet = getSheet_(SHEET_GUILDS, ['id', 'json']);
  if (sheet.getLastRow() > 1) sheet.getRange(2, 1, sheet.getLastRow() - 1, 2).clearContent();
  if (guilds.length > 0) {
    sheet.getRange(2, 1, guilds.length, 2).setValues(guilds.map(function (g) { return [g.id, JSON.stringify(g)]; }));
  }
}

function readGuildBattleLogs_() {
  const sheet = getSheet_(SHEET_GUILD_LOGS, ['id', 'json']);
  if (sheet.getLastRow() <= 1) return [];
  const out = [];
  sheet.getRange(2, 2, sheet.getLastRow() - 1, 1).getValues().forEach(function (r) {
    try { if (r[0]) out.push(JSON.parse(String(r[0]))); } catch (_) {}
  });
  return out.reverse();
}

function appendGuildBattleLog_(entry) {
  const sheet = getSheet_(SHEET_GUILD_LOGS, ['id', 'json']);
  sheet.appendRow([entry.id, JSON.stringify(entry)]);
  const lastRow = sheet.getLastRow();
  if (lastRow > 40) sheet.deleteRows(2, lastRow - 31);
}

function computeMemberKills_(s) {
  if (!s || typeof s !== 'object') return 0;
  const rawKills = Number(s.totalKills) || 0;
  const clearedLen = Array.isArray(s.clearedQuestIds) ? s.clearedQuestIds.length : 0;
  return Math.max(0, Math.floor(Math.max(rawKills, clearedLen)));
}

function buildGuildOverview_(meKey) {
  const accountsMap = readAccountsMap_();
  const statesMap = readAllHunterStatesMap_();
  const rawGuilds = readGuilds_();
  function summarize(g) {
    const tp = g.members.reduce(function (s, mb) { return s + computePowerScore_(statesMap[mb.nameKey]); }, 0);
    const tk = g.members.reduce(function (s, mb) { return s + computeMemberKills_(statesMap[mb.nameKey]); }, 0);
    return {
      id: g.id, name: g.name, tag: g.tag, emblemColor: g.emblemColor, description: g.description,
      leaderName: (accountsMap[g.leaderKey] && accountsMap[g.leaderKey].name) || g.leaderName,
      leaderKey: g.leaderKey, memberCount: g.members.length, maxMembers: g.maxMembers,
      totalPower: tp, totalKills: tk, wins: g.wins || 0, losses: g.losses || 0, points: g.points || 1000, createdAt: g.createdAt,
    };
  }
  const myRaw = meKey ? rawGuilds.find(function (g) { return g.members.some(function (mb) { return mb.nameKey === meKey; }); }) : null;
  const myGuild = myRaw ? Object.assign(summarize(myRaw), {
    members: myRaw.members.map(function (mb) {
      const a = accountsMap[mb.nameKey] || { name: mb.nameKey, avatarUrl: '' };
      const s = statesMap[mb.nameKey] || {};
      return { name: a.name, nameKey: mb.nameKey, avatarUrl: a.avatarUrl || '', level: Number(s.level) || 1, hr: Number(s.hr) || 1, jobName: JOB_LABELS[String(s.currentJobId || 'WARRIOR')] || '戦士', powerScore: computePowerScore_(s), totalKills: computeMemberKills_(s), role: mb.role, joinedAt: mb.joinedAt };
    }).sort(function (a, b) { return a.role === 'LEADER' ? -1 : b.role === 'LEADER' ? 1 : b.totalKills - a.totalKills || b.powerScore - a.powerScore; }),
    messages: myRaw.messages || [],
    battleLogs: [],
  }) : null;
  return {
    myGuild: myGuild,
    guilds: rawGuilds.map(summarize).sort(function (a, b) { return b.totalKills - a.totalKills || b.totalPower - a.totalPower; }),
    battleLogs: [],
  };
}

// ==================== マーケット ====================

function readMarketListings_() {
  const sheet = getSheet_(SHEET_MARKET, ['id', 'sellerName', 'sellerKey', 'itemType', 'itemJson', 'currency', 'price', 'createdAt', 'quantity']);
  const lastRow = sheet.getLastRow();
  if (lastRow <= 1) return [];
  const cols = Math.max(8, sheet.getLastColumn());
  const out = [];
  sheet.getRange(2, 1, lastRow - 1, cols).getValues().forEach(function (r) {
    if (!r[0]) return;
    try {
      out.push({
        id: String(r[0]), sellerName: String(r[1] || ''), sellerKey: String(r[2] || ''),
        itemType: String(r[3] || 'WEAPON'), itemData: JSON.parse(String(r[4] || '{}')),
        currency: String(r[5] || 'GOLD'), price: Number(r[6]) || 0, createdAt: Number(r[7]) || 0,
        quantity: r[8] ? Number(r[8]) : undefined,
      });
    } catch (_) {}
  });
  return out;
}

function writeMarketListings_(listings) {
  const sheet = getSheet_(SHEET_MARKET, ['id', 'sellerName', 'sellerKey', 'itemType', 'itemJson', 'currency', 'price', 'createdAt', 'quantity']);
  if (sheet.getLastRow() > 1) sheet.getRange(2, 1, sheet.getLastRow() - 1, Math.max(9, sheet.getLastColumn())).clearContent();
  if (listings.length > 0) {
    sheet.getRange(2, 1, listings.length, 9).setValues(listings.map(function (l) {
      return [l.id, l.sellerName, l.sellerKey, l.itemType, JSON.stringify(l.itemData), l.currency, l.price, l.createdAt, l.quantity || ''];
    }));
  }
}

function publicListing_(l) {
  return { id: l.id, sellerName: l.sellerName, itemType: l.itemType, itemData: l.itemData, currency: l.currency, price: l.price, quantity: l.quantity, createdAt: l.createdAt };
}

// ==================== フレンド ====================

function readFriendsMap_() {
  const sheet = getSheet_(SHEET_FRIENDS, ['keyA', 'keyB']);
  const map = {};
  if (sheet.getLastRow() <= 1) return map;
  sheet.getRange(2, 1, sheet.getLastRow() - 1, 2).getValues().forEach(function (r) {
    const a = String(r[0] || ''), b = String(r[1] || '');
    if (!a || !b) return;
    if (!map[a]) map[a] = []; if (!map[b]) map[b] = [];
    if (map[a].indexOf(b) === -1) map[a].push(b);
    if (map[b].indexOf(a) === -1) map[b].push(a);
  });
  return map;
}
function addFriendshipBothWays_(a, b) {
  const p = [a, b].sort();
  const sheet = getSheet_(SHEET_FRIENDS, ['keyA', 'keyB']);
  if (sheet.getLastRow() > 1 && sheet.getRange(2, 1, sheet.getLastRow() - 1, 2).getValues().some(function (r) { return String(r[0]) === p[0] && String(r[1]) === p[1]; })) return;
  sheet.appendRow(p);
}
function removeFriendshipBothWays_(a, b) {
  const p = [a, b].sort();
  const sheet = getSheet_(SHEET_FRIENDS, ['keyA', 'keyB']);
  if (sheet.getLastRow() <= 1) return;
  const keep = sheet.getRange(2, 1, sheet.getLastRow() - 1, 2).getValues().filter(function (r) { return !(String(r[0]) === p[0] && String(r[1]) === p[1]); });
  sheet.getRange(2, 1, sheet.getLastRow() - 1, 2).clearContent();
  if (keep.length > 0) sheet.getRange(2, 1, keep.length, 2).setValues(keep);
}
function readFriendRequests_() {
  const sheet = getSheet_(SHEET_FRIEND_REQS, ['id', 'fromKey', 'toKey', 'createdAt']);
  if (sheet.getLastRow() <= 1) return [];
  return sheet.getRange(2, 1, sheet.getLastRow() - 1, 4).getValues().filter(function (r) { return Boolean(r[0]); })
    .map(function (r) { return { id: String(r[0]), fromKey: String(r[1] || ''), toKey: String(r[2] || ''), createdAt: Number(r[3]) || 0 }; });
}
function writeFriendRequests_(reqs) {
  const sheet = getSheet_(SHEET_FRIEND_REQS, ['id', 'fromKey', 'toKey', 'createdAt']);
  if (sheet.getLastRow() > 1) sheet.getRange(2, 1, sheet.getLastRow() - 1, 4).clearContent();
  if (reqs.length > 0) sheet.getRange(2, 1, reqs.length, 4).setValues(reqs.map(function (r) { return [r.id, r.fromKey, r.toKey, r.createdAt]; }));
}
function buildFriendsState_(nameKey) {
  const accountsMap = readAccountsMap_(), statesMap = readAllHunterStatesMap_(), friendsMap = readFriendsMap_(), reqs = readFriendRequests_();
  function prof(a) { const s = statesMap[a.nameKey] || {}; return { name: a.name, nameKey: a.nameKey, avatarUrl: a.avatarUrl || '', level: Math.max(1, Number(s.level) || 1), hr: Math.max(1, Number(s.hr) || 1), jobName: JOB_LABELS[String(s.currentJobId || 'WARRIOR')] || '戦士', powerScore: computePowerScore_(s), updatedAt: a.updatedAt }; }
  return {
    friends: (friendsMap[nameKey] || []).map(function (k) { return accountsMap[k]; }).filter(Boolean).map(prof),
    incoming: reqs.filter(function (r) { return r.toKey === nameKey; }).map(function (r) {
      const f = accountsMap[r.fromKey], t = accountsMap[r.toKey]; if (!f || !t) return null;
      const p = prof(f); return { id: r.id, fromName: f.name, fromKey: f.nameKey, fromAvatarUrl: f.avatarUrl || '', toName: t.name, toKey: t.nameKey, toAvatarUrl: t.avatarUrl || '', level: p.level, hr: p.hr, jobName: p.jobName, powerScore: p.powerScore, createdAt: r.createdAt };
    }).filter(Boolean),
    outgoing: reqs.filter(function (r) { return r.fromKey === nameKey; }).map(function (r) {
      const f = accountsMap[r.fromKey], t = accountsMap[r.toKey]; if (!f || !t) return null;
      const p = prof(t); return { id: r.id, fromName: f.name, fromKey: f.nameKey, fromAvatarUrl: f.avatarUrl || '', toName: t.name, toKey: t.nameKey, toAvatarUrl: t.avatarUrl || '', level: p.level, hr: p.hr, jobName: p.jobName, powerScore: p.powerScore, createdAt: r.createdAt };
    }).filter(Boolean),
  };
}

// ==================== チャット（ルーム完全分離対応） ====================

const CHAT_HEADERS = ['id', 'senderName', 'senderHr', 'text', 'timestamp', 'source', 'isSystem', 'room', 'isBlessing'];

function trimChatRoomBuckets_(list, maxNormal, maxBlessing) {
  const normal = [];
  const blessing = [];
  const seen = {};
  (list || []).forEach(function (m) {
    if (!m || !m.id || !String(m.text || '').trim()) return;
    if (seen[m.id]) return;
    seen[m.id] = true;
    if (m.room === 'BLESSING' || m.isBlessing) blessing.push(m);
    else normal.push(m);
  });
  return normal.slice(-(maxNormal || 300)).concat(blessing.slice(-(maxBlessing || 80)))
    .sort(function (a, b) { return (Number(a.timestamp) || 0) - (Number(b.timestamp) || 0); });
}

function readChatMessages_() {
  const sheet = getSheet_(SHEET_CHAT, CHAT_HEADERS);
  if (sheet.getLastColumn() < CHAT_HEADERS.length) {
    try { sheet.getRange(1, 1, 1, CHAT_HEADERS.length).setValues([CHAT_HEADERS]); } catch (_) {}
  }
  const lastRow = sheet.getLastRow();
  if (lastRow <= 1) return DEFAULT_MESSAGES.slice();
  const cols = Math.max(CHAT_HEADERS.length, sheet.getLastColumn());
  const startRow = Math.max(2, lastRow - 5000 + 1);
  const numRows = lastRow - startRow + 1;
  const msgs = sheet.getRange(startRow, 1, numRows, cols).getValues()
    .filter(function (r) { return String(r[3] || '').trim() !== ''; })
    .map(function (r) {
      const isBlessing = Boolean(r[8]) || String(r[7] || '').toUpperCase() === 'BLESSING';
      return {
        id: String(r[0] || ''), senderName: String(r[1] || '名無しの狩人'),
        senderHr: Number(r[2]) || 1, text: String(r[3] || ''),
        timestamp: Number(r[4]) || Date.now(), source: String(r[5] || 'CHAT'),
        isSystem: Boolean(r[6]), room: isBlessing ? 'BLESSING' : sanitizeRoom_(r[7]),
        isBlessing: isBlessing,
      };
    });
  return msgs.length > 0 ? trimChatRoomBuckets_(msgs, 1500, 300) : DEFAULT_MESSAGES.slice();
}

const CHAT_FAST_CACHE_KEY = 'dhc_chat_fast_v3';

function getChatBufferFast_() {
  const cache = CacheService.getScriptCache();
  try {
    const raw = cache.get(CHAT_FAST_CACHE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && Array.isArray(parsed.messages)) return parsed;
    }
  } catch (_) {}
  const msgs = trimChatRoomBuckets_(readChatMessages_(), 320, 80);
  const buf = { ver: Date.now(), messages: msgs };
  saveChatBufferFast_(buf);
  return buf;
}

function saveChatBufferFast_(buf) {
  try {
    const trimmed = {
      ver: Number(buf.ver) || Date.now(),
      messages: trimChatRoomBuckets_(buf.messages || [], 320, 80),
    };
    let json = JSON.stringify(trimmed);
    // Drop oldest BLESSING messages first before ever removing normal player chat!
    while (json.length > 90000 && trimmed.messages.length > 30) {
      const bIdx = trimmed.messages.findIndex(function (m) { return m.room === 'BLESSING' || m.isBlessing; });
      if (bIdx >= 0) trimmed.messages.splice(bIdx, 1);
      else trimmed.messages.shift();
      json = JSON.stringify(trimmed);
    }
    if (json.length < 95000) {
      CacheService.getScriptCache().put(CHAT_FAST_CACHE_KEY, json, 21600);
    }
  } catch (_) {}
}

function appendChatMessage_(msg) {
  const text = String(msg.text || '').trim().slice(0, 500);
  if (!text) return null;
  const isBlessing = Boolean(msg.isBlessing) || sanitizeRoom_(msg.room) === 'BLESSING';
  const entry = {
    id: msg.id ? String(msg.id) : ('gas_' + Date.now() + '_' + Utilities.getUuid().slice(0, 6)),
    senderName: String(msg.senderName || '名無しの狩人').trim().slice(0, 30),
    senderHr: Math.max(1, Math.min(999, Number(msg.senderHr) || 1)),
    text: text, timestamp: Number(msg.timestamp) || Date.now(),
    source: String(msg.source || 'CHAT'), isSystem: Boolean(msg.isSystem),
    room: isBlessing ? 'BLESSING' : sanitizeRoom_(msg.room), isBlessing: isBlessing,
  };
  const buf = getChatBufferFast_();
  for (let i = buf.messages.length - 1; i >= Math.max(0, buf.messages.length - 100); i--) {
    if (buf.messages[i] && buf.messages[i].id === entry.id) return buf.messages[i];
  }
  buf.messages = trimChatRoomBuckets_(buf.messages.concat([entry]), 320, 80);
  buf.ver = Math.max(Date.now(), (Number(buf.ver) || 0) + 1);
  saveChatBufferFast_(buf);

  const sheet = getSheet_(SHEET_CHAT, CHAT_HEADERS);
  sheet.appendRow([entry.id, entry.senderName, entry.senderHr, entry.text, entry.timestamp, entry.source, entry.isSystem, entry.room, entry.isBlessing]);
  // Permanent append-only chat history: never delete rows from SHEET_CHAT!
  invalidateStateCache_();
  return entry;
}

function invalidateStateCache_() {
  try { CacheService.getScriptCache().remove('dhc_state_v2'); } catch (_) {}
}

// ==================== 軽量リアルタイムPvP（CacheServiceベース・低負荷） ====================

const RTPVP_TURN_MS = 25000;
const RTPVP_LOBBY_TTL_MS = 45000;

function rtCacheGet_(key, fallback) {
  try {
    const raw = CacheService.getScriptCache().get(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch (_) {
    return fallback;
  }
}

function rtCachePut_(key, value, ttlSec) {
  try {
    const json = JSON.stringify(value);
    if (json.length < 95000) CacheService.getScriptCache().put(key, json, ttlSec || 600);
  } catch (_) {}
}

function rtCacheRemove_(key) {
  try { CacheService.getScriptCache().remove(key); } catch (_) {}
}

function countRtLobbyOnline_() {
  const lobby = rtCacheGet_('rtpvp_lobby_v1', {});
  const now = Date.now();
  return Object.keys(lobby).filter(function (k) {
    return lobby[k] && (now - (lobby[k].lastSeen || 0)) < RTPVP_LOBBY_TTL_MS;
  }).length;
}

function pruneRtLobby_(lobby) {
  const now = Date.now();
  const out = {};
  Object.keys(lobby || {}).forEach(function (k) {
    if (lobby[k] && (now - (lobby[k].lastSeen || 0)) < RTPVP_LOBBY_TTL_MS) {
      out[k] = lobby[k];
    }
  });
  return out;
}

function buildRtLobbyPayload_() {
  const lobby = pruneRtLobby_(rtCacheGet_('rtpvp_lobby_v1', {}));
  const queue = rtCacheGet_('rtpvp_queue_v1', []);
  const now = Date.now();
  const activeQueue = queue.filter(function (q) { return q && (now - q.joinedAt) < 120000; });
  const list = Object.keys(lobby).map(function (k) {
    const p = lobby[k];
    const rawState = String(p.state || p.status || 'IDLE');
    const normState = rawState === 'QUEUED' ? 'QUEUE' : (['IDLE', 'QUEUE', 'WAITING_ROOM', 'IN_BATTLE'].indexOf(rawState) !== -1 ? rawState : 'IDLE');
    return {
      name: p.name,
      nameKey: p.nameKey,
      avatarUrl: p.avatarUrl || '',
      level: p.level || 1,
      hr: p.hr || 1,
      jobName: p.jobName || '戦士',
      pvpPoints: typeof p.pvpPoints === 'number' ? p.pvpPoints : 1000,
      powerScore: Number(p.powerScore) || 0,
      state: normState,
    };
  });
  return { onlinePlayers: list, queueCount: activeQueue.length };
}

function buildRtFighter_(account, state) {
  const s = state || {};
  const subAtk = (s.currentJobId === 'MAJIN' && s.subWeapon) ? Math.floor((Number(s.subWeapon.atk) || 0) * 0.85) : 0;
  const usk = s.equippedUniqueSkill || {};
  const maxHp = Math.max(120, Math.floor(((Number(s.maxHp) || 45) + (Number(usk.hpBonus) || 0)) * 4 + 100));
  const maxMp = Math.max(40, Math.floor((Number(s.maxMp) || 20) * 1.5 + 30));
  const eqSkills = Array.isArray(s.equippedSkills) ? s.equippedSkills : [];
  const ownSkills = Array.isArray(s.ownedSkills) ? s.ownedSkills : [];
  const skills = (eqSkills.length > 0 ? eqSkills : ownSkills).slice(0, 4).map(function (sk) {
    return {
      id: String(sk.id || 'sk'),
      name: String(sk.name || '技'),
      rarity: sk.rarity || 'N',
      mpCost: Number(sk.mpCost) || 5,
      power: Number(sk.power) || 20,
      type: sk.type || 'ATTACK',
      element: sk.element || 'NONE',
      inflictsStatus: sk.inflictsStatus || undefined,
      statusChance: Number(sk.statusChance) || undefined,
      debuffAtkPct: Number(sk.debuffAtkPct) || undefined,
      debuffTurns: Number(sk.debuffTurns) || undefined,
      sealEnemySkills: Boolean(sk.sealEnemySkills) || undefined,
      sealTurns: Number(sk.sealTurns) || undefined,
    };
  });
  return {
    name: account.name,
    nameKey: account.nameKey,
    avatarUrl: account.avatarUrl || '',
    level: Math.max(1, Number(s.level) || 1),
    hr: Math.max(1, Number(s.hr) || 1),
    jobName: JOB_LABELS[String(s.currentJobId || 'WARRIOR')] || '戦士',
    weaponName: String((s.equippedWeapon && s.equippedWeapon.name) || '木の棒'),
    pvpPoints: typeof account.pvpPoints === 'number' ? account.pvpPoints : 1000,
    hp: maxHp,
    maxHp: maxHp,
    mp: maxMp,
    maxMp: maxMp,
    atk: Math.max(10, Math.floor((Number(s.baseAtk) || 5) + (Number(s.equippedWeapon && s.equippedWeapon.atk) || 0) + subAtk + (Number(usk.atkBonus) || 0))),
    def: Math.max(5, Math.floor((Number(s.baseDef) || 3) + (Number(s.equippedArmor && s.equippedArmor.def) || 0) + (Number(usk.defBonus) || 0))),
    spd: Math.max(1, Math.floor((Number(s.baseSpd) || 4) + (Number(s.equippedWeapon && s.equippedWeapon.spd) || 0) + (Number(s.equippedArmor && s.equippedArmor.spd) || 0) + (Number(usk.spdBonus) || 0))),
    guarding: false,
    atkDebuffPct: 0,
    atkDebuffTurns: 0,
    sealTurns: 0,
    status: null,
    skills: skills,
  };
}

function createRtRoom_(accA, stateA, accB, stateB, roomCode) {
  const fA = buildRtFighter_(accA, stateA);
  const fB = buildRtFighter_(accB, stateB);
  const now = Date.now();
  const roomId = 'rt_' + now + '_' + Utilities.getUuid().slice(0, 6);
  const firstSide = fA.spd >= fB.spd ? 'A' : 'B';
  const room = {
    roomId: roomId,
    roomCode: roomCode || undefined,
    status: 'ACTIVE',
    turn: 1,
    activeSide: firstSide,
    turnDeadline: now + RTPVP_TURN_MS,
    fighterA: fA,
    fighterB: fB,
    logs: [],
    lastEvent: null,
    nextLogId: 1,
  };
  rtCachePut_('rtpvp_room_' + roomId, room, 900);
  rtCachePut_('rtpvp_user_room_' + fA.nameKey, roomId, 900);
  rtCachePut_('rtpvp_user_room_' + fB.nameKey, roomId, 900);
  return room;
}

function finalizeRtRoom_(room, winnerSide, reason) {
  if (room.status === 'FINISHED') return room;
  room.status = 'FINISHED';
  room.winnerSide = winnerSide;
  room.finishReason = reason;
  const winF = winnerSide === 'A' ? room.fighterA : room.fighterB;
  const loseF = winnerSide === 'A' ? room.fighterB : room.fighterA;
  const pts = Math.max(12, Math.min(35, 22 + Math.round((loseF.pvpPoints - winF.pvpPoints) / 40)));
  room.pointsTransferred = pts;

  // Persist result ONCE to Google Sheets when match finishes
  try {
    const accountsMap = readAccountsMap_();
    const wAcc = accountsMap[winF.nameKey];
    const lAcc = accountsMap[loseF.nameKey];
    if (wAcc && lAcc) {
      wAcc.pvpPoints = (typeof wAcc.pvpPoints === 'number' ? wAcc.pvpPoints : 1000) + pts;
      wAcc.pvpWins = (Number(wAcc.pvpWins) || 0) + 1;
      lAcc.pvpPoints = Math.max(0, (typeof lAcc.pvpPoints === 'number' ? lAcc.pvpPoints : 1000) - pts);
      lAcc.pvpLosses = (Number(lAcc.pvpLosses) || 0) + 1;
      wAcc.updatedAt = Date.now();
      lAcc.updatedAt = Date.now();
      upsertAccount_(wAcc);
      upsertAccount_(lAcc);
      winF.pvpPoints = wAcc.pvpPoints;
      loseF.pvpPoints = lAcc.pvpPoints;
      appendPvpLog_({
        id: 'rtpvp_' + Date.now() + '_' + Utilities.getUuid().slice(0, 5),
        challengerName: room.fighterA.name,
        defenderName: room.fighterB.name,
        winnerName: winF.name,
        loserName: loseF.name,
        pointsTransferred: pts,
        challengerPointsAfter: room.fighterA.pvpPoints,
        defenderPointsAfter: room.fighterB.pvpPoints,
        rounds: room.turn,
        timestamp: Date.now(),
      });
    }
  } catch (_) {}
  rtCachePut_('rtpvp_room_' + room.roomId, room, 180);
  return room;
}

function resolveRtTurn_(room, side, actionType, skillId) {
  if (room.status !== 'ACTIVE' || room.activeSide !== side) return room;
  const actor = side === 'A' ? room.fighterA : room.fighterB;
  const target = side === 'A' ? room.fighterB : room.fighterA;
  const targetSide = side === 'A' ? 'B' : 'A';
  const now = Date.now();
  actor.guarding = false;

  // Tick debuffs/seal at start of turn
  let skipAction = false;
  if (actor.status && (actor.status.type === 'PARALYSIS' || actor.status.type === 'FREEZE' || actor.status.type === 'SLEEP' || actor.status.type === 'STUN')) {
    if (actor.status.type !== 'PARALYSIS' || Math.random() < 0.45) {
      skipAction = true;
      const evSkip = {
        id: room.nextLogId++, turn: room.turn, actorSide: side, actorName: actor.name,
        targetSide: side, targetName: actor.name, actionType: 'SKIP', actionName: actor.status.type,
        text: actor.name + ' は状態異常で動けない！', timestamp: now,
      };
      room.logs.push(evSkip); room.lastEvent = evSkip;
    }
  }

  if (!skipAction) {
    const atkMult = actor.atkDebuffTurns > 0 ? Math.max(0.3, 1 - (actor.atkDebuffPct || 0) / 100) : 1;
    const effAtk = Math.max(5, Math.floor(actor.atk * atkMult));

    if (actionType === 'GUARD') {
      actor.guarding = true;
      actor.mp = Math.min(actor.maxMp, actor.mp + Math.max(4, Math.floor(actor.maxMp * 0.12)));
      const ev = {
        id: room.nextLogId++, turn: room.turn, actorSide: side, actorName: actor.name,
        targetSide: side, targetName: actor.name, actionType: 'GUARD', actionName: '防御',
        text: actor.name + ' は身を守り MP を回復した！', timestamp: now,
      };
      room.logs.push(ev); room.lastEvent = ev;
    } else if (actionType === 'SKILL') {
      const sk = (actor.skills || []).find(function (x) { return x.id === skillId; });
      if (!sk || actor.sealTurns > 0 || actor.mp < sk.mpCost) {
        actionType = 'ATTACK';
      } else {
        actor.mp = Math.max(0, actor.mp - sk.mpCost);
        if (sk.type === 'HEAL') {
          const heal = Math.max(25, Math.floor(sk.power * 1.4));
          actor.hp = Math.min(actor.maxHp, actor.hp + heal);
          const evH = {
            id: room.nextLogId++, turn: room.turn, actorSide: side, actorName: actor.name,
            targetSide: side, targetName: actor.name, actionType: 'SKILL', actionName: sk.name,
            amount: heal, isHeal: true, text: actor.name + ' の「' + sk.name + '」！ HPが ' + heal + ' 回復！', timestamp: now,
          };
          room.logs.push(evH); room.lastEvent = evH;
        } else if (sk.type === 'BUFF') {
          actor.status = null; actor.atkDebuffPct = 0; actor.atkDebuffTurns = 0; actor.guarding = true;
          const regen = Math.min(actor.maxHp - actor.hp, Math.max(25, Math.floor(actor.maxHp * 0.12)));
          actor.hp = Math.min(actor.maxHp, actor.hp + regen);
          const evB = {
            id: room.nextLogId++, turn: room.turn, actorSide: side, actorName: actor.name,
            targetSide: side, targetName: actor.name, actionType: 'SKILL', actionName: sk.name,
            amount: regen, isHeal: regen > 0, tag: '強化・浄化',
            text: actor.name + ' の「' + sk.name + '」！ 弱体/異常解除＆防御態勢！' + (regen > 0 ? ' HP+' + regen : ''), timestamp: now,
          };
          room.logs.push(evB); room.lastEvent = evB;
        } else {
          let dmg = 0;
          if (sk.type === 'ATTACK' || sk.power > 0) {
            const raw = Math.max(8, Math.floor(effAtk * (0.8 + sk.power / 100) - target.def * 0.38));
            dmg = target.guarding ? Math.max(4, Math.floor(raw * 0.5)) : raw;
            dmg = Math.floor(dmg * (0.9 + Math.random() * 0.2));
            target.hp = Math.max(0, target.hp - dmg);
          }
          const tags = [];
          if (sk.debuffAtkPct && sk.debuffAtkPct > 0) {
            target.atkDebuffPct = Math.max(target.atkDebuffPct || 0, sk.debuffAtkPct);
            target.atkDebuffTurns = Math.max(target.atkDebuffTurns || 0, sk.debuffTurns || 3);
            tags.push('ATK-' + sk.debuffAtkPct + '%');
          }
          if (sk.sealEnemySkills) {
            target.sealTurns = Math.max(target.sealTurns || 0, sk.sealTurns || 2);
            tags.push('技封印');
          }
          if (sk.inflictsStatus && (!sk.statusChance || Math.random() * 100 < sk.statusChance)) {
            target.status = { type: sk.inflictsStatus, turnsRemaining: 3 };
            tags.push(sk.inflictsStatus);
          }
          const tagText = tags.length > 0 ? ' [' + tags.join('/') + ']' : '';
          const evS = {
            id: room.nextLogId++, turn: room.turn, actorSide: side, actorName: actor.name,
            targetSide: targetSide, targetName: target.name, actionType: 'SKILL', actionName: sk.name,
            amount: dmg, tag: tags.join('/') || undefined,
            text: actor.name + ' の「' + sk.name + '」！ ' + target.name + ' に ' + dmg + ' ダメージ！' + tagText,
            timestamp: now,
          };
          room.logs.push(evS); room.lastEvent = evS;
        }
      }
    }

    if (actionType === 'ATTACK' || actionType === 'TIMEOUT') {
      const isCrit = Math.random() < 0.14;
      const base = Math.max(6, Math.floor(effAtk * (isCrit ? 1.5 : 1.0) - target.def * 0.4));
      const dmg = Math.floor((target.guarding ? Math.max(3, Math.floor(base * 0.5)) : base) * (0.9 + Math.random() * 0.2));
      target.hp = Math.max(0, target.hp - dmg);
      const evA = {
        id: room.nextLogId++, turn: room.turn, actorSide: side, actorName: actor.name,
        targetSide: targetSide, targetName: target.name, actionType: actionType, actionName: actionType === 'TIMEOUT' ? '時間切れ攻撃' : '通常攻撃',
        amount: dmg, isCrit: isCrit,
        text: actor.name + ' の' + (isCrit ? '会心の' : '') + '攻撃！ ' + target.name + ' に ' + dmg + ' ダメージ！',
        timestamp: now,
      };
      room.logs.push(evA); room.lastEvent = evA;
    }
  }

  // Decrement actor's active debuffs/seal/status
  if (actor.atkDebuffTurns > 0) actor.atkDebuffTurns--;
  if (actor.atkDebuffTurns <= 0) actor.atkDebuffPct = 0;
  if (actor.sealTurns > 0) actor.sealTurns--;
  if (actor.status && actor.status.turnsRemaining > 0) {
    actor.status.turnsRemaining--;
    if (actor.status.turnsRemaining <= 0) actor.status = null;
  }

  if (room.logs.length > 40) room.logs = room.logs.slice(-40);

  if (target.hp <= 0) {
    return finalizeRtRoom_(room, side, 'HPが0になりました');
  }
  room.turn++;
  room.activeSide = targetSide;
  room.turnDeadline = now + RTPVP_TURN_MS;
  rtCachePut_('rtpvp_room_' + room.roomId, room, 900);
  return room;
}

function handleRtPvpPoll_(token) {
  const lobbyPayload = buildRtLobbyPayload_();
  if (!token) return { lobby: lobbyPayload, room: null, invite: null, roomCode: null };
  const auth = requireAuth_(token);
  if (!auth.ok) return { lobby: lobbyPayload, room: null, invite: null, roomCode: null };
  const acc = auth.account;
  const now = Date.now();

  // Lightweight heartbeat refresh in cache
  const lobby = pruneRtLobby_(rtCacheGet_('rtpvp_lobby_v1', {}));
  const roomId = rtCacheGet_('rtpvp_user_room_' + acc.nameKey, '');
  let room = roomId ? rtCacheGet_('rtpvp_room_' + roomId, null) : null;
  if (room && room.status === 'ACTIVE' && now >= room.turnDeadline) {
    room = resolveRtTurn_(room, room.activeSide, 'TIMEOUT', '');
  }
  if (lobby[acc.nameKey]) {
    lobby[acc.nameKey].lastSeen = now;
    lobby[acc.nameKey].status = (room && room.status === 'ACTIVE') ? 'IN_BATTLE' : lobby[acc.nameKey].status;
    rtCachePut_('rtpvp_lobby_v1', lobby, 120);
  }

  const invites = rtCacheGet_('rtpvp_invites_v1', []);
  const myInvite = invites.find(function (inv) { return inv && inv.toKey === acc.nameKey && (now - inv.createdAt) < 60000; }) || null;
  const myCode = rtCacheGet_('rtpvp_mycode_' + acc.nameKey, null);

  return {
    lobby: buildRtLobbyPayload_(),
    room: room,
    roomCode: (room && room.status === 'ACTIVE') ? null : myCode,
    invite: myInvite,
  };
}

function handleRtPvpEvent_(token, payload) {
  const type = String(payload.type || '');
  if (type === 'RTPVP_LOBBY_REQUEST' && !token) {
    return { lobby: buildRtLobbyPayload_() };
  }
  if (!token) return { error: 'リアルタイム対戦にはログインが必要です。' };
  const auth = requireAuth_(token);
  if (!auth.ok) return { error: auth.error || 'ログインが必要です。' };
  const acc = auth.account;
  const now = Date.now();
  const state = readHunterState_(acc.nameKey) || {};

  // Update player presence
  const lobby = pruneRtLobby_(rtCacheGet_('rtpvp_lobby_v1', {}));
  lobby[acc.nameKey] = {
    name: acc.name,
    nameKey: acc.nameKey,
    avatarUrl: acc.avatarUrl || '',
    level: Math.max(1, Number(state.level) || 1),
    hr: Math.max(1, Number(state.hr) || 1),
    jobName: JOB_LABELS[String(state.currentJobId || 'WARRIOR')] || '戦士',
    pvpPoints: typeof acc.pvpPoints === 'number' ? acc.pvpPoints : 1000,
    powerScore: computePowerScore_(state),
    state: (lobby[acc.nameKey] && (lobby[acc.nameKey].state || lobby[acc.nameKey].status)) || 'IDLE',
    lastSeen: now,
  };
  rtCachePut_('rtpvp_lobby_v1', lobby, 120);

  if (type === 'RTPVP_AUTH' || type === 'RTPVP_LOBBY_REQUEST') {
    return handleRtPvpPoll_(token);
  }

  if (type === 'RTPVP_QUEUE_JOIN') {
    let queue = rtCacheGet_('rtpvp_queue_v1', []).filter(function (q) { return q && q.nameKey !== acc.nameKey && (now - q.joinedAt) < 120000; });
    if (queue.length > 0) {
      const oppEntry = queue.shift();
      rtCachePut_('rtpvp_queue_v1', queue, 180);
      const accountsMap = readAccountsMap_();
      const oppAcc = accountsMap[oppEntry.nameKey];
      if (oppAcc) {
        const oppState = readHunterState_(oppAcc.nameKey) || {};
        const room = createRtRoom_(oppAcc, oppState, acc, state, null);
        return { room: room, lobby: buildRtLobbyPayload_() };
      }
    }
    queue.push({ nameKey: acc.nameKey, joinedAt: now });
    rtCachePut_('rtpvp_queue_v1', queue, 180);
    lobby[acc.nameKey].state = 'QUEUE';
    rtCachePut_('rtpvp_lobby_v1', lobby, 120);
    return { lobby: buildRtLobbyPayload_(), notice: 'マッチング待機中です…' };
  }

  if (type === 'RTPVP_QUEUE_LEAVE') {
    const queue = rtCacheGet_('rtpvp_queue_v1', []).filter(function (q) { return q && q.nameKey !== acc.nameKey; });
    rtCachePut_('rtpvp_queue_v1', queue, 180);
    lobby[acc.nameKey].state = 'IDLE';
    rtCachePut_('rtpvp_lobby_v1', lobby, 120);
    return { lobby: buildRtLobbyPayload_() };
  }

  if (type === 'RTPVP_CREATE_ROOM') {
    const codes = rtCacheGet_('rtpvp_codes_v1', {});
    const code = String(Math.floor(1000 + Math.random() * 9000));
    codes[code] = { hostKey: acc.nameKey, createdAt: now };
    rtCachePut_('rtpvp_codes_v1', codes, 600);
    rtCachePut_('rtpvp_mycode_' + acc.nameKey, code, 600);
    return { roomCode: code, lobby: buildRtLobbyPayload_() };
  }

  if (type === 'RTPVP_CANCEL_ROOM') {
    const myCode = rtCacheGet_('rtpvp_mycode_' + acc.nameKey, null);
    if (myCode) {
      const codes = rtCacheGet_('rtpvp_codes_v1', {});
      delete codes[myCode];
      rtCachePut_('rtpvp_codes_v1', codes, 600);
      rtCacheRemove_('rtpvp_mycode_' + acc.nameKey);
    }
    return { roomCode: null, lobby: buildRtLobbyPayload_() };
  }

  if (type === 'RTPVP_JOIN_ROOM') {
    const code = String(payload.code || '').trim();
    const codes = rtCacheGet_('rtpvp_codes_v1', {});
    const entry = codes[code];
    if (!entry || entry.hostKey === acc.nameKey) return { error: '有効なルームコードが見つかりません。' };
    delete codes[code];
    rtCachePut_('rtpvp_codes_v1', codes, 600);
    rtCacheRemove_('rtpvp_mycode_' + entry.hostKey);
    const accountsMap = readAccountsMap_();
    const hostAcc = accountsMap[entry.hostKey];
    if (!hostAcc) return { error: 'ホストが見つかりません。' };
    const hostState = readHunterState_(hostAcc.nameKey) || {};
    const room = createRtRoom_(hostAcc, hostState, acc, state, code);
    return { room: room, lobby: buildRtLobbyPayload_() };
  }

  if (type === 'RTPVP_INVITE' || type === 'RTPVP_INVITE_SEND') {
    const targetKey = normalizeName_(payload.targetKey || payload.targetNameKey || payload.targetName || '');
    if (!targetKey || targetKey === acc.nameKey) return { error: '招待先が無効です。' };
    const accountsMap = readAccountsMap_();
    const targetAcc = accountsMap[targetKey];
    if (!targetAcc) return { error: '相手が見つかりません。' };
    const invites = rtCacheGet_('rtpvp_invites_v1', []).filter(function (i) { return i && (now - i.createdAt) < 60000; });
    invites.push({
      inviteId: 'inv_' + now + '_' + Utilities.getUuid().slice(0, 5),
      fromName: acc.name,
      fromKey: acc.nameKey,
      fromPowerScore: computePowerScore_(state),
      toKey: targetKey,
      createdAt: now,
    });
    rtCachePut_('rtpvp_invites_v1', invites, 120);
    return { notice: targetAcc.name + ' に挑戦状を送りました！', lobby: buildRtLobbyPayload_() };
  }

  if (type === 'RTPVP_INVITE_ACCEPT') {
    const invId = String(payload.inviteId || '');
    const invites = rtCacheGet_('rtpvp_invites_v1', []);
    const idx = invites.findIndex(function (i) { return i && i.inviteId === invId && i.toKey === acc.nameKey; });
    if (idx === -1) return { error: '挑戦状の有効期限が切れました。' };
    const inv = invites.splice(idx, 1)[0];
    rtCachePut_('rtpvp_invites_v1', invites, 120);
    const accountsMap = readAccountsMap_();
    const fromAcc = accountsMap[inv.fromKey];
    if (!fromAcc) return { error: '対戦相手が見つかりません。' };
    const fromState = readHunterState_(fromAcc.nameKey) || {};
    const room = createRtRoom_(fromAcc, fromState, acc, state, null);
    return { room: room, invite: null, lobby: buildRtLobbyPayload_() };
  }

  if (type === 'RTPVP_INVITE_DECLINE') {
    const invId = String(payload.inviteId || '');
    const invites = rtCacheGet_('rtpvp_invites_v1', []).filter(function (i) { return i && i.inviteId !== invId; });
    rtCachePut_('rtpvp_invites_v1', invites, 120);
    return { invite: null, lobby: buildRtLobbyPayload_() };
  }

  if (type === 'RTPVP_ACTION') {
    const roomId = rtCacheGet_('rtpvp_user_room_' + acc.nameKey, '');
    let room = roomId ? rtCacheGet_('rtpvp_room_' + roomId, null) : null;
    if (!room || room.status !== 'ACTIVE') return { error: 'アクティブな対戦が見つかりません。' };
    const mySide = room.fighterA.nameKey === acc.nameKey ? 'A' : 'B';
    room = resolveRtTurn_(room, mySide, String(payload.actionType || 'ATTACK'), String(payload.skillId || ''));
    return { room: room, lobby: buildRtLobbyPayload_() };
  }

  if (type === 'RTPVP_SURRENDER') {
    const roomId = rtCacheGet_('rtpvp_user_room_' + acc.nameKey, '');
    let room = roomId ? rtCacheGet_('rtpvp_room_' + roomId, null) : null;
    if (!room || room.status !== 'ACTIVE') return { error: 'アクティブな対戦が見つかりません。' };
    const oppSide = room.fighterA.nameKey === acc.nameKey ? 'B' : 'A';
    room = finalizeRtRoom_(room, oppSide, acc.name + ' が降参しました');
    return { room: room, lobby: buildRtLobbyPayload_() };
  }

  if (type === 'RTPVP_LEAVE_ROOM') {
    rtCacheRemove_('rtpvp_user_room_' + acc.nameKey);
    return { room: null, lobby: buildRtLobbyPayload_() };
  }

  return { lobby: buildRtLobbyPayload_() };
}

// ==================== スプレッドシート初期化（Apps Scriptエディタから実行） ====================

function clearSessionCaches_() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const sSheet = ss.getSheetByName(SHEET_SESSIONS);
  if (!sSheet || sSheet.getLastRow() <= 1) return;
  const tokens = sSheet.getRange(2, 1, sSheet.getLastRow() - 1, 1).getValues()
    .map(function (r) { return String(r[0] || ''); }).filter(Boolean).map(function (t) { return 'sess_' + t; });
  try {
    const cache = CacheService.getScriptCache();
    for (let i = 0; i < tokens.length; i += 100) cache.removeAll(tokens.slice(i, i + 100));
  } catch (_) {}
}

function clearAllAppCaches_() {
  clearSessionCaches_();
  try {
    CacheService.getScriptCache().removeAll([
      'dhc_state_v2',
      'dhc_chat_fast_v1',
      'rtpvp_lobby_v1',
      'rtpvp_queue_v1',
      'rtpvp_codes_v1',
      'rtpvp_invites_v1',
    ]);
  } catch (_) {}
}

/**
 * 登録済みアカウント（accounts & saves）だけを残し、チャット・マーケット・フレンド・PvP戦歴・ギルド・シーズンを全部初期化
 */
function resetExceptAccounts() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  clearAllAppCaches_();
  [SHEET_SESSIONS, SHEET_MARKET, SHEET_FRIENDS, SHEET_FRIEND_REQS, SHEET_CHAT, SHEET_PVP_LOGS, SHEET_GUILDS, SHEET_GUILD_LOGS, SHEET_SEASONS, SHEET_MAIL].forEach(function (name) {
    const sh = ss.getSheetByName(name);
    if (sh && sh.getLastRow() > 1) sh.getRange(2, 1, sh.getLastRow() - 1, Math.max(1, sh.getLastColumn())).clearContent();
  });
  const accSheet = ss.getSheetByName(SHEET_ACCOUNTS);
  if (accSheet && accSheet.getLastRow() > 1) {
    const n = accSheet.getLastRow() - 1;
    accSheet.getRange(2, 6, n, 2).setValues(Array.from({ length: n }, function () { return [0, 0]; }));
    if (accSheet.getLastColumn() >= 12) {
      accSheet.getRange(2, 10, n, 3).setValues(Array.from({ length: n }, function () { return [1000, 0, 0]; }));
    }
  }
  syncRankingSheet_(readAccountsMap_());
  Logger.log('アカウントを残して全データを初期化しました。');
}

/**
 * すべてのシートのデータ行を完全初期化（ヘッダー行のみ保持・不足シートは自動生成）
 */
function resetSpreadsheet() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  clearAllAppCaches_();
  const sheetDefs = [
    [SHEET_ACCOUNTS, ACC_HEADERS],
    [SHEET_SAVES, ['nameKey', 'chunkIndex', 'chunkData']],
    [SHEET_SESSIONS, ['token', 'nameKey', 'createdAt', 'expiresAt']],
    [SHEET_MARKET, ['id', 'sellerName', 'sellerKey', 'itemType', 'itemJson', 'currency', 'price', 'createdAt', 'quantity']],
    [SHEET_FRIENDS, ['keyA', 'keyB']],
    [SHEET_FRIEND_REQS, ['id', 'fromKey', 'toKey', 'createdAt']],
    [SHEET_CHAT, CHAT_HEADERS],
    [SHEET_RANKING, ['rank', 'name', 'powerScore', 'level', 'hr', 'jobName', 'clearedQuests', 'updatedAt']],
    [SHEET_PVP_LOGS, ['id', 'json']],
    [SHEET_GUILDS, ['id', 'json']],
    [SHEET_GUILD_LOGS, ['id', 'json']],
    [SHEET_SEASONS, ['key', 'json']],
    [SHEET_MAIL, ['recipientKey', 'json']],
  ];
  sheetDefs.forEach(function (def) {
    const sh = getSheet_(def[0], def[1]);
    if (sh && sh.getLastRow() > 1) {
      sh.getRange(2, 1, sh.getLastRow() - 1, Math.max(1, sh.getLastColumn())).clearContent();
    }
  });
  Logger.log('スプレッドシートを完全初期化しました（全シートのヘッダー行を保持・キャッシュ消去済み）。');
}

// ==================== メール＆10分闘技場 ヘルパー ====================

function readUserMailGas_(nameKey) {
  const sh = getSheet_(SHEET_MAIL, ['recipientKey', 'json']);
  const rows = sh.getDataRange().getValues();
  for (let i = 1; i < rows.length; i++) {
    if (String(rows[i][0]) === nameKey) {
      try { return JSON.parse(String(rows[i][1] || '[]')); } catch (_) { return []; }
    }
  }
  return [];
}

function writeUserMailGas_(nameKey, list) {
  const sh = getSheet_(SHEET_MAIL, ['recipientKey', 'json']);
  const rows = sh.getDataRange().getValues();
  const payload = JSON.stringify((list || []).slice(0, 60));
  for (let i = 1; i < rows.length; i++) {
    if (String(rows[i][0]) === nameKey) {
      sh.getRange(i + 1, 2).setValue(payload);
      return;
    }
  }
  sh.appendRow([nameKey, payload]);
}

function pushUserMailGas_(recipientKey, mail) {
  const list = readUserMailGas_(recipientKey);
  const entry = {
    id: 'mail_' + Date.now() + '_' + Utilities.getUuid().slice(0, 6),
    type: mail.type,
    senderName: mail.senderName,
    recipientName: mail.recipientName,
    subject: mail.subject,
    body: mail.body,
    amount: mail.amount,
    claimed: Boolean(mail.claimed),
    read: false,
    createdAt: Date.now(),
  };
  list.unshift(entry);
  writeUserMailGas_(recipientKey, list);
  return entry;
}

function readGasArenaBets_(roundId) {
  try {
    const raw = CacheService.getScriptCache().get('dhc_arena_' + roundId);
    if (raw) return JSON.parse(raw);
  } catch (_) {}
  return { roundId: roundId, bets: [] };
}

function writeGasArenaBets_(roundId, data) {
  try {
    CacheService.getScriptCache().put('dhc_arena_' + roundId, JSON.stringify(data), 1200);
  } catch (_) {}
}

function getGasArenaPayload_(bettorName) {
  const now = Date.now();
  const roundId = Math.floor(now / 600000);
  const store = readGasArenaBets_(roundId);
  const goldBySlot = [0, 0, 0, 0];
  const gemsBySlot = [0, 0, 0, 0];
  const names = {};
  (store.bets || []).forEach(function (b) {
    if (b.slot >= 0 && b.slot < 4) {
      if (b.currency === 'GOLD') goldBySlot[b.slot] += b.amount;
      else gemsBySlot[b.slot] += b.amount;
      names[b.bettorName] = true;
    }
  });
  const poolWeights = [0, 1, 2, 3].map(function (i) {
    return 5000 + goldBySlot[i] + gemsBySlot[i] * 40;
  });
  const totalW = poolWeights.reduce(function (a, b) { return a + b; }, 0) || 1;
  const liveOdds = poolWeights.map(function (w) {
    return Number(Math.min(7.5, Math.max(1.25, 0.94 / Math.max(0.1, w / totalW))).toFixed(2));
  });
  return {
    roundId: roundId,
    startsAt: roundId * 600000,
    bettingEndsAt: (roundId + 1) * 600000,
    serverNow: now,
    pools: { goldBySlot: goldBySlot, gemsBySlot: gemsBySlot, totalBettors: Object.keys(names).length },
    liveOdds: liveOdds,
    myBets: bettorName ? (store.bets || []).filter(function (b) { return b.bettorName === bettorName; }) : [],
  };
}

// ==================== ワールドボスレイド ヘルパー（30分出現 / 10分休止） ====================

const GAS_RAID_ACTIVE_MS = 30 * 60 * 1000;
const GAS_RAID_COOLDOWN_MS = 10 * 60 * 1000;
const GAS_RAID_CYCLE_MS = GAS_RAID_ACTIVE_MS + GAS_RAID_COOLDOWN_MS;
const GAS_RAID_BOSS_MAX_HP = 10000000;
const GAS_RAID_BOSS_ATK = 500;
const GAS_RAID_BOSS_DEF = 5000;
const GAS_RAID_PROP_KEY = 'dhc_world_raid_v1';
const GAS_RAID_CACHE_KEY = 'dhc_world_raid_cache_v1';

const GAS_RAID_BOSS_POOL = [
  { name: '終焉覇竜・オメガクロニクル【襲来】', title: '全ハンター協力レイド · 30分限定降臨（ATK 500 / DEF 5,000）', element: 'DRAGON' },
  { name: '星滅古龍・エクリプスゼロ', title: '全ハンター協力レイド · 漆黒の天災（ATK 500 / DEF 5,000）', element: 'DARK' },
  { name: '劫火神竜・インフェルノレギオン', title: '全ハンター協力レイド · 灼熱覇王（ATK 500 / DEF 5,000）', element: 'FIRE' },
  { name: '蒼雷天帝・テンペストゼノ', title: '全ハンター協力レイド · 雷鳴災厄（ATK 500 / DEF 5,000）', element: 'THUNDER' },
];

function readGasWorldRaidRecord_() {
  try {
    const cached = CacheService.getScriptCache().get(GAS_RAID_CACHE_KEY);
    if (cached) return JSON.parse(cached);
  } catch (_) {}
  try {
    const raw = PropertiesService.getScriptProperties().getProperty(GAS_RAID_PROP_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      try { CacheService.getScriptCache().put(GAS_RAID_CACHE_KEY, raw, 20); } catch (_) {}
      return parsed;
    }
  } catch (_) {}
  return null;
}

function saveGasWorldRaidRecord_(record) {
  const json = JSON.stringify(record);
  try { CacheService.getScriptCache().put(GAS_RAID_CACHE_KEY, json, 20); } catch (_) {}
  try { PropertiesService.getScriptProperties().setProperty(GAS_RAID_PROP_KEY, json); } catch (_) {}
  try { CacheService.getScriptCache().remove('dhc_state_v2'); } catch (_) {}
}

function createGasWorldRaidForCycle_(cycleId, lastWinner) {
  const picked = GAS_RAID_BOSS_POOL[Math.abs(cycleId) % GAS_RAID_BOSS_POOL.length];
  return {
    cycleId: cycleId,
    bossName: picked.name,
    bossTitle: picked.title,
    bossElement: picked.element,
    hp: GAS_RAID_BOSS_MAX_HP,
    maxHp: GAS_RAID_BOSS_MAX_HP,
    defeated: false,
    defeatedAt: null,
    contributors: {},
    claimedKeys: [],
    lastRoundWinner: lastWinner || null,
  };
}

function ensureGasWorldRaidCycle_(now) {
  const ts = now || Date.now();
  const cycleId = Math.floor(ts / GAS_RAID_CYCLE_MS);
  const cycleStart = cycleId * GAS_RAID_CYCLE_MS;
  const elapsed = ts - cycleStart;
  const phase = elapsed < GAS_RAID_ACTIVE_MS ? 'ACTIVE' : 'COOLDOWN';
  const phaseStartedAt = phase === 'ACTIVE' ? cycleStart : cycleStart + GAS_RAID_ACTIVE_MS;
  const phaseEndsAt = phase === 'ACTIVE' ? cycleStart + GAS_RAID_ACTIVE_MS : cycleStart + GAS_RAID_CYCLE_MS;

  let record = readGasWorldRaidRecord_();
  if (!record || record.cycleId !== cycleId) {
    let lastWinner = record ? record.lastRoundWinner : null;
    if (record && record.contributors) {
      const sorted = Object.keys(record.contributors)
        .map(function (k) { return record.contributors[k]; })
        .sort(function (a, b) { return b.damage - a.damage; });
      const totalDmg = sorted.reduce(function (s, c) { return s + (Number(c.damage) || 0); }, 0);
      lastWinner = {
        cycleId: record.cycleId,
        bossName: record.bossName,
        defeated: Boolean(record.defeated),
        topContributor: sorted[0] ? sorted[0].name : null,
        topDamage: sorted[0] ? sorted[0].damage : 0,
        totalDamage: totalDmg,
      };
    }
    record = createGasWorldRaidForCycle_(cycleId, lastWinner);
    saveGasWorldRaidRecord_(record);
  }
  return { record: record, phase: phase, phaseStartedAt: phaseStartedAt, phaseEndsAt: phaseEndsAt };
}

function buildGasWorldRaidPayload_(viewerKey) {
  const now = Date.now();
  const cycle = ensureGasWorldRaidCycle_(now);
  const record = cycle.record;
  const map = record.contributors || {};
  const list = Object.keys(map)
    .map(function (k) { return map[k]; })
    .sort(function (a, b) { return (b.damage - a.damage) || (b.hits - a.hits); })
    .slice(0, 50);
  const totalDamage = Object.keys(map).reduce(function (s, k) { return s + (Number(map[k].damage) || 0); }, 0);
  const mine = viewerKey ? map[viewerKey] : null;
  const claimed = Array.isArray(record.claimedKeys) ? record.claimedKeys : [];

  return {
    cycleId: record.cycleId,
    phase: cycle.phase,
    phaseStartedAt: cycle.phaseStartedAt,
    phaseEndsAt: cycle.phaseEndsAt,
    remainingMs: Math.max(0, cycle.phaseEndsAt - now),
    serverNow: now,
    boss: {
      name: record.bossName,
      title: String(record.bossTitle || '').replace(/防御貫通/g, 'ATK '),
      maxHp: record.maxHp,
      hp: Math.max(0, record.hp),
      atk: GAS_RAID_BOSS_ATK,
      def: GAS_RAID_BOSS_DEF,
      element: record.bossElement,
      rarity: 'INFINITY',
    },
    defeated: Boolean(record.defeated),
    defeatedAt: record.defeatedAt || null,
    totalDamage: totalDamage,
    contributors: list,
    myDamage: mine ? mine.damage : 0,
    myHits: mine ? mine.hits : 0,
    myClaimed: Boolean(viewerKey && claimed.indexOf(viewerKey) >= 0),
    lastRoundWinner: record.lastRoundWinner || null,
  };
}

// ==================== リアルタイムオンライン人数計測（CacheService在席ハートビート） ====================

const GAS_PRESENCE_CACHE_KEY = 'dhc_online_presence_v1';
const GAS_PRESENCE_TTL_MS = 15000;

function touchGasOnlinePresence_(clientId, isLeaving) {
  const now = Date.now();
  const cache = CacheService.getScriptCache();
  let map = {};
  try {
    const raw = cache.get(GAS_PRESENCE_CACHE_KEY);
    if (raw) map = JSON.parse(raw) || {};
  } catch (_) {
    map = {};
  }

  const next = {};
  Object.keys(map).forEach(function (k) {
    if (now - (Number(map[k]) || 0) <= GAS_PRESENCE_TTL_MS) {
      next[k] = map[k];
    }
  });

  const cid = String(clientId || '').trim().slice(0, 64);
  if (cid) {
    if (isLeaving) {
      delete next[cid];
    } else {
      next[cid] = now;
    }
  }

  try {
    cache.put(GAS_PRESENCE_CACHE_KEY, JSON.stringify(next), 60);
  } catch (_) {}

  const count = Object.keys(next).length;
  return isLeaving ? count : Math.max(1, count);
}

// ==================== 管理者用: 全アカウントの防具Lv30超過をLv30へ修正 ====================

function clampSingleArmorTo10_(armor) {
  if (!armor || typeof armor !== 'object') return false;
  let changed = false;
  const lv = Math.floor(Number(armor.level) || 1);
  if (lv > 30) {
    let def = Number(armor.def) || 1;
    for (let cur = lv; cur > 30; cur--) {
      def = Math.max(1, Math.min(def - 3, Math.round(def / 1.1)));
    }
    armor.level = 30;
    armor.maxLevel = 30;
    armor.def = def;
    changed = true;
  } else if (Number(armor.maxLevel) !== 30) {
    armor.maxLevel = 30;
    changed = true;
  }
  return changed;
}

/**
 * GASエディタから直接実行可能:
 * 防具レベル上限をLv.30へ統一し、Lv.30を超過している防具（装備中・所持・オトモ装備）のみLv.30へ調整します。
 */
function clampAllArmorLevelsTo10() {
  const accountsMap = readAccountsMap_();
  const keys = Object.keys(accountsMap);
  let updatedAccounts = 0;
  let updatedArmors = 0;

  keys.forEach(function (nameKey) {
    const state = readHunterState_(nameKey);
    if (!state || typeof state !== 'object') return;
    let accountChanged = false;

    if (clampSingleArmorTo10_(state.equippedArmor)) {
      accountChanged = true;
      updatedArmors++;
    }
    if (Array.isArray(state.ownedArmors)) {
      state.ownedArmors.forEach(function (armor) {
        if (clampSingleArmorTo10_(armor)) {
          accountChanged = true;
          updatedArmors++;
        }
      });
    }
    if (Array.isArray(state.recruitedMonsters)) {
      state.recruitedMonsters.forEach(function (mon) {
        if (mon && mon.equippedArmor && clampSingleArmorTo10_(mon.equippedArmor)) {
          accountChanged = true;
          updatedArmors++;
        }
      });
    }

    if (accountChanged) {
      writeHunterState_(nameKey, state);
      updatedAccounts++;
    }
  });

  try { CacheService.getScriptCache().remove('dhc_state_v2'); } catch (_) {}
  const msg = '防具Lv30上限調整完了: 対象アカウント ' + updatedAccounts + '件 / 修正防具 ' + updatedArmors + '個（全' + keys.length + 'アカウント確認）';
  Logger.log(msg);
  return msg;
}


