import { ElementType, Rarity, UniqueSkill, UniqueSkillCategory, UniqueSkillSpecialEffect } from '../types/game';

/**
 * Pure TypeScript catalog of player-unique skills (固有スキル).
 * Covers ALL 11 rarities: N (30), UC (28), R (26), SR (24), SSR (22), UR (18),
 * LR (15), SEC (13), GOD (10), GOD+ (8), INFINITY (14) = 208 total.
 * Zero asset/React imports so Express (server.ts) can import it directly.
 */

interface SkillSeed {
  name: string;
  element: ElementType;
  category: UniqueSkillCategory;
  desc: string;
  specialEffect?: UniqueSkillSpecialEffect;
}

const SEEDS_N: SkillSeed[] = [
  { name: '見習いの闘志', element: 'NONE', category: 'OFFENSE', desc: '少しだけ攻撃の切れ味が増す。' },
  { name: '早歩きの癖', element: 'NONE', category: 'SPEED', desc: '普段よりわずかに足取りが軽くなる。' },
  { name: '頑健な体つき', element: 'NONE', category: 'DEFENSE', desc: '打たれ強さが少しだけ向上する。' },
  { name: '薬草の見分け', element: 'NONE', category: 'FORTUNE', desc: '採取や戦利品をわずかに見つけやすい。' },
  { name: '朝練の成果', element: 'NONE', category: 'OFFENSE', desc: '基本の素振りで筋力が鍛えられている。' },
  { name: '深呼吸の習慣', element: 'NONE', category: 'SUPPORT', desc: '戦闘中に気持ちを落ち着かせやすい。' },
  { name: '石ころ投げ', element: 'NONE', category: 'OFFENSE', desc: '隙を見て小石で牽制する小技。' },
  { name: '軽装の心得', element: 'NONE', category: 'SPEED', desc: '防具の重みを逃がして動きやすい。' },
  { name: '小銭拾い', element: 'NONE', category: 'FORTUNE', desc: '討伐後の掘り出し物に気づきやすい。' },
  { name: '丈夫な胃腸', element: 'NONE', category: 'DEFENSE', desc: 'わずかに体力上限が底上げされる。' },
  { name: '火起こしの勘', element: 'FIRE', category: 'MAGIC', desc: '炎の扱いにほんの少し慣れている。' },
  { name: '水辺の感覚', element: 'WATER', category: 'SUPPORT', desc: '水場でも足がもつれにくい。' },
  { name: '静電気体質', element: 'THUNDER', category: 'SPEED', desc: 'わずかに反応速度が鋭くなる。' },
  { name: '寒さ慣れ', element: 'ICE', category: 'DEFENSE', desc: '冷気による体のこわばりを軽減。' },
  { name: '夜目の利き', element: 'DARK', category: 'FORTUNE', desc: '暗がりでも落とし物を見逃しにくい。' },
  { name: '祈りの習慣', element: 'HOLY', category: 'SUPPORT', desc: '穏やかな心が守りの意識を高める。' },
  { name: '竜鱗の観察', element: 'DRAGON', category: 'SLAYER', desc: '竜の動きを少しだけ読み取れる。' },
  { name: '素直な成長', element: 'NONE', category: 'FORTUNE', desc: '戦闘から得られる経験が少し増える。' },
  { name: '研ぎ師の真似事', element: 'NONE', category: 'OFFENSE', desc: '刃先を少しだけ鋭く保てる。' },
  { name: '盾構えの基礎', element: 'NONE', category: 'DEFENSE', desc: 'とっさの防御が少し上手い。' },
  { name: '抜け目のなさ', element: 'NONE', category: 'SPEED', desc: '相手の隙をわずかに狙いやすい。' },
  { name: '気まぐれ会心', element: 'NONE', category: 'OFFENSE', desc: 'ごく稀に鋭い一撃が出る。' },
  { name: '頑固一徹', element: 'NONE', category: 'DEFENSE', desc: '簡単には怯まない芯の強さ。' },
  { name: '荷造りの達人', element: 'NONE', category: 'FORTUNE', desc: '戦利品を少し多く持ち帰れる。' },
  { name: '体力温存', element: 'NONE', category: 'SUPPORT', desc: '無駄な動きを減らして体力を保つ。' },
  { name: '風読みの入門', element: 'NONE', category: 'SPEED', desc: '風向きを読んで踏み込みが速くなる。' },
  { name: '木霊のささやき', element: 'HOLY', category: 'FORTUNE', desc: '自然の気配から学びを得る。' },
  { name: '獣道案内', element: 'NONE', category: 'SPEED', desc: '荒れた足場でも素早く駆け抜ける。' },
  { name: '小柄な俊敏', element: 'NONE', category: 'SPEED', desc: '重心を低く保って攻撃をかわしやすい。' },
  { name: '諦めない心', element: 'NONE', category: 'DEFENSE', desc: 'どんな相手にも立ち向かう小さな勇気。' },
];

const SEEDS_UC: SkillSeed[] = [
  { name: '熟練の踏み込み', element: 'NONE', category: 'OFFENSE', desc: '間合いを一気に詰めて斬り込む。' },
  { name: '鉄壁の呼吸', element: 'NONE', category: 'DEFENSE', desc: '衝撃を逃がす呼吸法を身につけている。' },
  { name: '疾風の足裁き', element: 'NONE', category: 'SPEED', desc: '連続して位置を入れ替えやすい。' },
  { name: '鋭い観察眼', element: 'NONE', category: 'OFFENSE', desc: '敵の弱点位置を見抜きやすい。' },
  { name: 'トレジャー感覚', element: 'NONE', category: 'FORTUNE', desc: '希少な素材の気配を感じ取る。' },
  { name: '炎撃の心得', element: 'FIRE', category: 'MAGIC', desc: '火を纏った攻撃の威力が上がる。' },
  { name: '水流の心得', element: 'WATER', category: 'SUPPORT', desc: 'しなやかな動きで守りが安定する。' },
  { name: '雷撃の心得', element: 'THUNDER', category: 'SPEED', desc: '閃光のように初撃が速くなる。' },
  { name: '氷結の心得', element: 'ICE', category: 'DEFENSE', desc: '冷静沈着な判断で被弾を減らす。' },
  { name: '闇夜の心得', element: 'DARK', category: 'OFFENSE', desc: '敵の死角を突く一撃が得意。' },
  { name: '聖光の心得', element: 'HOLY', category: 'SUPPORT', desc: '澄んだ精神が身体能力を支える。' },
  { name: '竜狩りの手引き', element: 'DRAGON', category: 'SLAYER', desc: '大型魔物との立ち回りに慣れている。' },
  { name: '鍛冶場の経験', element: 'FIRE', category: 'OFFENSE', desc: '重たい武具を難なく振り回せる。' },
  { name: '堅実な学習', element: 'NONE', category: 'FORTUNE', desc: '討伐から吸収できる経験値が増える。' },
  { name: '受け流しの型', element: 'NONE', category: 'DEFENSE', desc: '刃の角度を変えて威力を殺す。' },
  { name: '見切り発車', element: 'THUNDER', category: 'SPEED', desc: '誰よりも早く行動を起こせる。' },
  { name: '弱点狙撃', element: 'NONE', category: 'OFFENSE', desc: '急所へ会心の一撃を叩き込みやすい。' },
  { name: 'タフガイ', element: 'NONE', category: 'DEFENSE', desc: '鍛え抜かれた肉体で最大HPが増加。' },
  { name: '剥ぎ取り上手', element: 'NONE', category: 'FORTUNE', desc: '魔物から素材を丁寧に採取できる。' },
  { name: '集中維持', element: 'NONE', category: 'MAGIC', desc: '戦闘中ずっと集中力を途切れさせない。' },
  { name: '軽身の術', element: 'NONE', category: 'SPEED', desc: '重装備でも俊敏さを保てる。' },
  { name: '野性の直感', element: 'NONE', category: 'FORTUNE', desc: '危機と好機を本能的に嗅ぎ分ける。' },
  { name: '剛腕の素質', element: 'NONE', category: 'OFFENSE', desc: '生まれつき腕力が強く威力が増す。' },
  { name: '氷の平静', element: 'ICE', category: 'SUPPORT', desc: '動じない心が防御と会心を支える。' },
  { name: '火花の反撃', element: 'FIRE', category: 'OFFENSE', desc: '攻防一体で切り返す戦法。' },
  { name: '潮騒の加護', element: 'WATER', category: 'DEFENSE', desc: '波のように受け流して立ち回る。' },
  { name: '影踏み', element: 'DARK', category: 'SPEED', desc: '相手の背後に素早く回り込む。' },
  { name: '竜脈の勘', element: 'DRAGON', category: 'FORTUNE', desc: '大地の力から経験と運を引き寄せる。' },
];

const SEEDS_R: SkillSeed[] = [
  { name: '狩人の集中', element: 'NONE', category: 'OFFENSE', desc: '一撃ごとに精度と威力が高まる。' },
  { name: '鋼鉄の意志', element: 'NONE', category: 'DEFENSE', desc: '強大な攻撃にも揺るがない守り。' },
  { name: '一閃の才', element: 'THUNDER', category: 'SPEED', desc: '刹那の加速で先制を取りやすい。' },
  { name: '紅蓮の血脈', element: 'FIRE', category: 'OFFENSE', desc: '燃え上がる闘志が攻撃力を底上げ。' },
  { name: '蒼流の型', element: 'WATER', category: 'SUPPORT', desc: '流れを制し攻守の調和を保つ。' },
  { name: '白霜の眼差し', element: 'ICE', category: 'OFFENSE', desc: '冷徹に急所を射抜き会心率が上昇。' },
  { name: '紫電の反射', element: 'THUNDER', category: 'SPEED', desc: '稲妻のごとき反射神経を誇る。' },
  { name: '影渡りの技', element: 'DARK', category: 'SPEED', desc: '気配を絶ち素早く切り込む。' },
  { name: '光明の加護', element: 'HOLY', category: 'DEFENSE', desc: '柔らかな光が身体を守り抜く。' },
  { name: '対竜戦術', element: 'DRAGON', category: 'SLAYER', desc: '竜種のブレスと爪を見切る戦術眼。' },
  { name: '強運の導き', element: 'NONE', category: 'FORTUNE', desc: '希少素材のドロップ率が向上する。' },
  { name: '戦場の学び', element: 'NONE', category: 'FORTUNE', desc: '強敵からより多くの経験を吸収。' },
  { name: '剛剣の極み', element: 'NONE', category: 'OFFENSE', desc: '一太刀に全身の重みを乗せる。' },
  { name: '金剛の皮膚', element: 'NONE', category: 'DEFENSE', desc: '鍛え上げられた堅牢な防御体質。' },
  { name: '先陣の矜持', element: 'FIRE', category: 'SPEED', desc: '常に最前線で先に動く気迫。' },
  { name: '急所看破', element: 'DARK', category: 'OFFENSE', desc: '防御の薄い箇所を確実に斬り裂く。' },
  { name: '生命の泉', element: 'WATER', category: 'SUPPORT', desc: '溢れる生命力で最大HPが大きく上昇。' },
  { name: '風斬りの舞', element: 'NONE', category: 'SPEED', desc: '風の如き連撃のテンポを生む。' },
  { name: '魔力同調', element: 'HOLY', category: 'MAGIC', desc: '属性の力を効率よく刃に宿す。' },
  { name: '狩猟本能', element: 'NONE', category: 'SLAYER', desc: '獲物を追い詰めるほど力を発揮する。' },
  { name: '氷刃の冴え', element: 'ICE', category: 'MAGIC', desc: '冴えわたる冷気が一撃を鋭利にする。' },
  { name: '雷鳴の鼓動', element: 'THUNDER', category: 'OFFENSE', desc: '高ぶる鼓動が斬撃を加速させる。' },
  { name: '闇喰いの刃', element: 'DARK', category: 'SLAYER', desc: '闇の気を纏い強敵を削る。' },
  { name: '聖盾の誓い', element: 'HOLY', category: 'DEFENSE', desc: '仲間を背に揺るがず耐え抜く。' },
  { name: '古き竜の記憶', element: 'DRAGON', category: 'MAGIC', desc: '竜の咆哮に呼応し力が高まる。' },
  { name: '熟練の鑑定眼', element: 'NONE', category: 'FORTUNE', desc: '戦利品の目利きが際立つ。' },
];

const SEEDS_SR: SkillSeed[] = [
  { name: '烈火の闘気', element: 'FIRE', category: 'OFFENSE', desc: '灼熱の闘気が全攻撃を大きく強化。' },
  { name: '深海の加護', element: 'WATER', category: 'DEFENSE', desc: '重厚な水圧のような守護を得る。' },
  { name: '迅雷の体術', element: 'THUNDER', category: 'SPEED', desc: '電撃的速度で敵を翻弄する。' },
  { name: '絶対零心の構え', element: 'ICE', category: 'DEFENSE', desc: '極限まで研ぎ澄まされた冷静な守り。' },
  { name: '漆黒の刃心', element: 'DARK', category: 'OFFENSE', desc: '闇の集中力で致命打を生み出す。' },
  { name: '黎明の祈祷', element: 'HOLY', category: 'SUPPORT', desc: '朝日の加護で全能力を均衡強化。' },
  { name: '飛竜殺しの勘', element: 'DRAGON', category: 'SLAYER', desc: '空駆ける竜を確実に撃ち落とす。' },
  { name: '黄金の嗅覚', element: 'NONE', category: 'FORTUNE', desc: 'レア素材を引き寄せる卓越した運。' },
  { name: '鬼才の閃き', element: 'NONE', category: 'FORTUNE', desc: '経験値を急速に吸収する天賦の才。' },
  { name: '崩撃の理', element: 'NONE', category: 'OFFENSE', desc: '相手の体勢を崩し大ダメージを与える。' },
  { name: '城壁の守護', element: 'NONE', category: 'DEFENSE', desc: '難攻不落の城塞のごとき防御力。' },
  { name: '神速の抜刀', element: 'THUNDER', category: 'SPEED', desc: '抜き打ちの一閃で勝敗を決する。' },
  { name: '業火纏い', element: 'FIRE', category: 'MAGIC', desc: '燃え盛る火炎を武具に定着させる。' },
  { name: '激流返し', element: 'WATER', category: 'OFFENSE', desc: '敵の勢いを利用して倍返しする。' },
  { name: '銀氷の牙', element: 'ICE', category: 'SLAYER', desc: '硬い甲殻をも砕く氷の鋭撃。' },
  { name: '夜叉の眼', element: 'DARK', category: 'OFFENSE', desc: '修羅の洞察で会心率を大幅向上。' },
  { name: '聖騎士の威風', element: 'HOLY', category: 'DEFENSE', desc: '気高い威厳が敵の威力を減衰する。' },
  { name: '竜脈共振', element: 'DRAGON', category: 'MAGIC', desc: '大地の竜脈から魔力を引き出す。' },
  { name: '獅子奮迅', element: 'NONE', category: 'OFFENSE', desc: '追い込まれるほど猛威を振るう。' },
  { name: '鉄壁不屈', element: 'NONE', category: 'DEFENSE', desc: '致命傷すら耐え凌ぐ強靭な身体。' },
  { name: '疾風怒濤', element: 'THUNDER', category: 'SPEED', desc: '休む間もなく攻め立てる連撃癖。' },
  { name: '幸運の星回り', element: 'HOLY', category: 'FORTUNE', desc: '常に良い巡り合わせを引き寄せる。' },
  { name: '猛獣の威圧', element: 'NONE', category: 'SLAYER', desc: '強敵に気圧されない圧倒的気迫。' },
  { name: '双極の呼吸', element: 'NONE', category: 'SUPPORT', desc: '攻めと守りの切り替えが神業。' },
];

const SEEDS_SSR: SkillSeed[] = [
  { name: '紅蓮覇王の闘志', element: 'FIRE', category: 'OFFENSE', desc: '灼熱の覇気が一撃を極限まで高める。' },
  { name: '蒼穹水神の護り', element: 'WATER', category: 'DEFENSE', desc: '大海を統べる水神の鉄壁なる加護。' },
  { name: '雷神の閃光', element: 'THUNDER', category: 'SPEED', desc: '視認不可能な神速の一閃を放つ。' },
  { name: '氷帝の冷徹眼', element: 'ICE', category: 'OFFENSE', desc: '絶対的な見切りで会心を連発する。' },
  { name: '冥界の契約者', element: 'DARK', category: 'SLAYER', desc: '深淵の力を借りて強敵を屠る。' },
  { name: '熾天使の祝福', element: 'HOLY', category: 'SUPPORT', desc: '聖なる翼の加護で全能力が飛躍。' },
  { name: '古龍殺しの宿命', element: 'DRAGON', category: 'SLAYER', desc: '古龍種に対し圧倒的な力を発揮。' },
  { name: '黄金竜の加護', element: 'HOLY', category: 'FORTUNE', desc: '莫大な運と経験をもたらす祝福。' },
  { name: '無双の剛力', element: 'NONE', category: 'OFFENSE', desc: '天地を揺るがす規格外の膂力。' },
  { name: '不沈の要塞', element: 'NONE', category: 'DEFENSE', desc: 'いかなる猛攻も弾き返す究極の守り。' },
  { name: '音速の幻影', element: 'THUNDER', category: 'SPEED', desc: '残像を残すほどの圧倒的俊敏性。' },
  { name: '天眼通', element: 'HOLY', category: 'OFFENSE', desc: 'あらゆる弱点と軌道を先読みする。' },
  { name: '魔炎覚醒', element: 'FIRE', category: 'MAGIC', desc: '内なる炎が限界を超えて燃え上がる。' },
  { name: '極氷結界', element: 'ICE', category: 'DEFENSE', desc: '万物を凍てつかせる防護の壁。' },
  { name: '深淵の覇者', element: 'DARK', category: 'OFFENSE', desc: '闇を従え凄まじい威力を引き出す。' },
  { name: '竜血の覚醒', element: 'DRAGON', category: 'OFFENSE', desc: '古代の竜血が全身に脈打つ。' },
  { name: '戦神の導き', element: 'NONE', category: 'SLAYER', desc: '数多の激戦を制した戦いの才能。' },
  { name: '百発百中の勘', element: 'NONE', category: 'OFFENSE', desc: '急所へ完璧に刃を通す精度。' },
  { name: '大海原の生命力', element: 'WATER', category: 'DEFENSE', desc: '枯れることのない莫大な体力。' },
  { name: '星詠みの智慧', element: 'HOLY', category: 'FORTUNE', desc: '成長速度と獲得運が大幅に上昇。' },
  { name: '雷鳴の極意', element: 'THUNDER', category: 'MAGIC', desc: '稲妻の破壊力を自在に制御する。' },
  { name: '修羅の凱歌', element: 'DARK', category: 'OFFENSE', desc: '強大な敵ほど闘志が沸騰する。' },
];

const SEEDS_UR: SkillSeed[] = [
  { name: '覇竜の威光', element: 'DRAGON', category: 'LEGEND', desc: '竜王すら一目置く圧倒的な存在感。' },
  { name: '太陽神の剛炎', element: 'FIRE', category: 'OFFENSE', desc: '太陽のごとき灼熱の一撃を放つ。' },
  { name: '海王神の激震', element: 'WATER', category: 'SLAYER', desc: '大津波のごとく敵陣を飲み込む。' },
  { name: '天雷の裁き', element: 'THUNDER', category: 'SPEED', desc: '神速の落雷となって弱点を貫く。' },
  { name: '永久凍土の誓い', element: 'ICE', category: 'DEFENSE', desc: '決して融けない絶氷の守護を得る。' },
  { name: '漆黒皇帝の権能', element: 'DARK', category: 'OFFENSE', desc: '暗黒の覇権であらゆる防壁を粉砕。' },
  { name: '聖王の奇跡', element: 'HOLY', category: 'SUPPORT', desc: '全能力を大幅に押し上げる聖加護。' },
  { name: '運命の幸運児', element: 'NONE', category: 'FORTUNE', desc: '稀代の強運が秘宝と成長を招く。' },
  { name: '一騎当千', element: 'NONE', category: 'OFFENSE', desc: '千の軍勢に匹敵する破格の武勇。' },
  { name: '不滅の肉体', element: 'NONE', category: 'DEFENSE', desc: '神話級の耐久力で死線を越える。' },
  { name: '刹那の支配者', element: 'THUNDER', category: 'SPEED', desc: '一瞬の中に無限の攻防を刻む。' },
  { name: '竜魂統合', element: 'DRAGON', category: 'MAGIC', desc: '竜の魂と共振し魔力を極大化。' },
  { name: '獄炎の覇道', element: 'FIRE', category: 'SLAYER', desc: 'あらゆる鱗と鎧を焼き溶かす。' },
  { name: '極星の閃刃', element: 'HOLY', category: 'OFFENSE', desc: '星の光を刃に変え神域の会心を放つ。' },
  { name: '虚影の舞踏', element: 'DARK', category: 'SPEED', desc: '影の如く敵の攻撃をすり抜ける。' },
  { name: '氷神の加護', element: 'ICE', category: 'MAGIC', desc: '絶対零度の冴えが攻撃を倍化する。' },
  { name: '戦帝の覇気', element: 'NONE', category: 'LEGEND', desc: '戦場のすべてを支配する王者の力。' },
  { name: '古神の慧眼', element: 'HOLY', category: 'FORTUNE', desc: '真理を見通し膨大な報酬を得る。' },
];

const SEEDS_LR: SkillSeed[] = [
  { name: '星界竜の王権', element: 'DRAGON', category: 'LEGEND', desc: '星々を統べる古龍の伝説的加護。' },
  { name: '紅蓮神帝の業火', element: 'FIRE', category: 'OFFENSE', desc: '星を焦がす神炎が全攻撃を極限強化。' },
  { name: '蒼天雷帝の迅雷', element: 'THUNDER', category: 'SPEED', desc: '光の速度で敵を断ち切る神の雷撃。' },
  { name: '聖銀白竜の祝福', element: 'HOLY', category: 'SUPPORT', desc: '純白の神気が攻守速すべてを昇華。' },
  { name: '冥王の絶対命令', element: 'DARK', category: 'SLAYER', desc: '死の宣告を宿し強大な敵を崩壊させる。' },
  { name: '絶対零度の支配', element: 'ICE', category: 'DEFENSE', desc: '敵の猛攻すら凍てつかせる神の守護。' },
  { name: '天運招来', element: 'NONE', category: 'FORTUNE', desc: '世界の理すら味方につける奇跡の運。' },
  { name: '神話級の豪腕', element: 'NONE', category: 'OFFENSE', desc: '山脈を両断する伝説の剛力。' },
  { name: '金剛不壊・極', element: 'NONE', category: 'DEFENSE', desc: 'いかなる災害にも屈しない神鋼の体。' },
  { name: '時空跳躍の反射', element: 'THUNDER', category: 'SPEED', desc: '時を越えるような圧倒的機動力。' },
  { name: '深海の覇竜心', element: 'WATER', category: 'DEFENSE', desc: '果てなき生命力と堅牢さを宿す。' },
  { name: '極限開眼', element: 'HOLY', category: 'OFFENSE', desc: '真の弱点を穿つ究極の洞察力。' },
  { name: '黒龍の系譜', element: 'DRAGON', category: 'SLAYER', desc: '災厄の黒龍に匹敵する破壊の血筋。' },
  { name: '星辰の導き', element: 'HOLY', category: 'FORTUNE', desc: '星座の加護で経験値と運が飛躍。' },
  { name: '破滅の鼓動', element: 'DARK', category: 'OFFENSE', desc: '一撃ごとに破滅的な衝撃を刻む。' },
];

const SEEDS_SEC: SkillSeed[] = [
  { name: '禁忌の竜紋章', element: 'DRAGON', category: 'LEGEND', desc: '封印されし古の竜紋が全能力を解放。' },
  { name: '天魔覆滅の刃', element: 'DARK', category: 'OFFENSE', desc: '神も魔も等しく断ち切る禁忌の斬撃。' },
  { name: '暁光の神聖領域', element: 'HOLY', category: 'DEFENSE', desc: '聖なる結界が持ち主を絶対守護。' },
  { name: '雷光神速・絶', element: 'THUNDER', category: 'SPEED', desc: '雷鳴が届く前にすべてを切り伏せる。' },
  { name: '灼熱星核の脈動', element: 'FIRE', category: 'OFFENSE', desc: '恒星の核に匹敵する破壊エネルギー。' },
  { name: '永劫氷河の王冠', element: 'ICE', category: 'DEFENSE', desc: '時を止める極寒の守護を纏う。' },
  { name: '深淵水帝の渦', element: 'WATER', category: 'SLAYER', desc: '万物を飲み込む底知れぬ魔流。' },
  { name: '秘宝共鳴の奇跡', element: 'NONE', category: 'FORTUNE', desc: '超希少な素材と経験を引き寄せる。' },
  { name: '孤高の覇者', element: 'NONE', category: 'LEGEND', desc: 'ただ一人頂に立つ者の圧倒的資質。' },
  { name: '終焉の予知', element: 'DARK', category: 'OFFENSE', desc: '敵の終末を見通し確実に急所を貫く。' },
  { name: '神竜覚醒の誓約', element: 'DRAGON', category: 'LEGEND', desc: '竜神の加護を全身に降臨させる。' },
  { name: '虚無の盾', element: 'DARK', category: 'DEFENSE', desc: '衝撃そのものを虚無へ還す秘儀。' },
  { name: '天界の福音', element: 'HOLY', category: 'SUPPORT', desc: '限りない恩恵が戦局を根底から覆す。' },
];

const SEEDS_GOD: SkillSeed[] = [
  { name: '創世神の恩寵', element: 'HOLY', category: 'LEGEND', desc: '世界を創りし神より授かりし至高の祝福。' },
  { name: '破壊神の覇拳', element: 'FIRE', category: 'OFFENSE', desc: '森羅万象を粉砕する絶対破壊の神力。' },
  { name: '竜神王の冠', element: 'DRAGON', category: 'LEGEND', desc: 'あらゆる竜族を従える頂点の証。' },
  { name: '雷帝神・天叢', element: 'THUNDER', category: 'SPEED', desc: '天界を駆ける神雷の速度と威力。' },
  { name: '絶対守護・神壁', element: 'HOLY', category: 'DEFENSE', desc: '神の城壁があらゆる脅威を拒む。' },
  { name: '終焉黒神の翼', element: 'DARK', category: 'SLAYER', desc: '終末の闇を翼に宿し敵を滅ぼす。' },
  { name: '星海氷神の玉座', element: 'ICE', category: 'DEFENSE', desc: '星海を凍らせる絶対的な冷静と守り。' },
  { name: '黄金神の天恵', element: 'NONE', category: 'FORTUNE', desc: '途方もない幸運と成長をもたらす神恵。' },
  { name: '万象一刀両断', element: 'NONE', category: 'OFFENSE', desc: '概念すら断ち切る神域の剣才。' },
  { name: '不死鳥の再生律', element: 'FIRE', category: 'SUPPORT', desc: '幾度でも蘇り頂点を目指す神の生命。' },
];

const SEEDS_GOD_PLUS: SkillSeed[] = [
  { name: '全知全能の瞳', element: 'HOLY', category: 'LEGEND', desc: '万象の真理を見透かし完全支配する神瞳。' },
  { name: '超神覇竜の心臓', element: 'DRAGON', category: 'LEGEND', desc: '原初の神竜と等しき脈動が力を際限なく引き出す。' },
  { name: '天元突破の剛刃', element: 'FIRE', category: 'OFFENSE', desc: '限界の概念を打ち砕く超絶の攻撃力。' },
  { name: '光陰逆行の神速', element: 'THUNDER', category: 'SPEED', desc: '光の壁を越えあらゆる敵に先んじる。' },
  { name: '聖域不滅の法', element: 'HOLY', category: 'DEFENSE', desc: '宇宙の崩壊にすら耐える絶対の守護。' },
  { name: '奈落王の終焉歌', element: 'DARK', category: 'SLAYER', desc: '強大な存在を確実に終末へ誘う権能。' },
  { name: '創世輪廻の幸運', element: 'NONE', category: 'FORTUNE', desc: '運命そのものを書き換える奇跡の才能。' },
  { name: '真・竜極神威', element: 'DRAGON', category: 'LEGEND', desc: '全能力を超神域へ引き上げる究極奥義。' },
];

const SEEDS_INFINITY: SkillSeed[] = [
  { name: '無限境界・オメガ', element: 'DRAGON', category: 'LEGEND', desc: 'すべての限界を無限の彼方へ押し上げる至極の固有スキル。' },
  { name: '虚空創滅の理', element: 'DARK', category: 'LEGEND', desc: '創世と終焉を同時に操り、あらゆる敵を無力化する絶対権能。' },
  { name: '永遠不滅の神冠', element: 'HOLY', category: 'DEFENSE', desc: '不滅の輝きが持ち主を守り、全能力を無限領域へ昇華させる。' },
  { name: '無窮嵐刃の覚醒', element: 'THUNDER', category: 'SPEED', desc: '嵐の極致と神速の刃が融合した伝説の異能。' },
  { name: '星辰無限の祝福', element: 'HOLY', category: 'FORTUNE', desc: '全宇宙の幸運・経験・戦利品を無限に引き寄せる奇跡の力。' },
  { name: '絶対零劫・インフィニティ', element: 'ICE', category: 'LEGEND', desc: '時空すら凍結させ絶対的勝利を刻む究極の固有異能。' },
  { name: '無限再生・エターナルライフ', element: 'HOLY', category: 'SUPPORT', desc: '【INF固有】毎ターン終了時に最大HPの15%を自動回復する。', specialEffect: 'REGEN_HP_15' },
  { name: '無限闘気・エンドレスロア', element: 'FIRE', category: 'OFFENSE', desc: '【INF固有】毎ターン攻撃力が15%上昇する（戦闘中累積）。', specialEffect: 'STACK_ATK_15' },
  { name: '無限神壁・インフィニットイージス', element: 'ICE', category: 'DEFENSE', desc: '【INF固有】毎ターン防御力が15%上昇する（戦闘中累積）。', specialEffect: 'STACK_DEF_15' },
  { name: '無限腐蝕・ヴェノムファング', element: 'DARK', category: 'SLAYER', desc: '【INF固有】攻撃でダメージを与えると相手を確実に毒状態にする。', specialEffect: 'INFLICT_POISON_ON_HIT' },
  { name: '無限竜殺・オメガバスター', element: 'DRAGON', category: 'SLAYER', desc: '【INF固有】ボスに対するダメージを100%上昇（2倍）させる。', specialEffect: 'BOSS_DMG_100' },
  { name: '無限聖域・アブソリュートクリア', element: 'HOLY', category: 'DEFENSE', desc: '【INF固有】あらゆる状態異常（毒・麻痺・やけど・猛毒・混乱）を無効化する。', specialEffect: 'STATUS_IMMUNE' },
  { name: '無限幸運・ミリオンラック', element: 'HOLY', category: 'FORTUNE', desc: '【INF固有】ガチャの当たり枠（SSR以上）の排出確率が5倍にアップする。', specialEffect: 'GACHA_RATE_5X' },
  { name: '無限閃光・クリティカルアーク', element: 'THUNDER', category: 'OFFENSE', desc: '【INF固有】会心の一撃が格段に出やすくなる（会心率大幅上昇）。', specialEffect: 'CRIT_BOOST' },
];

const SEEDS_EARTH: SkillSeed[] = [
  { name: '大地の脈動・ガイア', element: 'NONE', category: 'DEFENSE', desc: '星の大地と一体化し、揺るがぬ剛健と守りを宿す。' },
  { name: '翠嵐の竜巻・テラ', element: 'DRAGON', category: 'OFFENSE', desc: '大陸を揺るがす竜の気迫で全攻撃を大幅強化。' },
  { name: '豊穣なる恵み・アース', element: 'HOLY', category: 'FORTUNE', desc: '大地の豊穣により経験・ドロップ・運気が飛躍する。' },
  { name: '岩盤砕きの覇撃', element: 'FIRE', category: 'SLAYER', desc: '強固な装甲を粉砕する地殻変動の一撃。' },
  { name: '母なる星の加護', element: 'WATER', category: 'SUPPORT', desc: '全能力を均衡よく超神域へ押し上げる。' },
  { name: '地磁気の閃速', element: 'THUNDER', category: 'SPEED', desc: '惑星の磁力線を駆ける極速の反応神経。' },
  { name: '大地再生・フォレストブレス', element: 'WATER', category: 'SUPPORT', desc: '【EARTH固有】毎ターン終了時に最大HPの15%を自動回復する。', specialEffect: 'REGEN_HP_15' },
  { name: '剛岩闘気・テラクラッシュ', element: 'FIRE', category: 'OFFENSE', desc: '【EARTH固有】毎ターン攻撃力が15%ずつ累積上昇する。', specialEffect: 'STACK_ATK_15' },
  { name: '玄土神壁・アースイージス', element: 'NONE', category: 'DEFENSE', desc: '【EARTH固有】毎ターン防御力が15%ずつ累積上昇する。', specialEffect: 'STACK_DEF_15' },
  { name: '翠毒の大地・ガイアベノム', element: 'DARK', category: 'SLAYER', desc: '【EARTH固有】攻撃ヒット時に相手を確実に毒状態にする。', specialEffect: 'INFLICT_POISON_ON_HIT' },
  { name: '泰山竜殺の印', element: 'DRAGON', category: 'SLAYER', desc: '【EARTH固有】ボスへの与ダメージが2倍（+100%）になる。', specialEffect: 'BOSS_DMG_100' },
  { name: '地母神の浄化結界', element: 'HOLY', category: 'DEFENSE', desc: '【EARTH固有】全ての状態異常を完全に無効化する。', specialEffect: 'STATUS_IMMUNE' },
];

const SEEDS_UNIVERSE: SkillSeed[] = [
  { name: '星雲支配・コズミック', element: 'DARK', category: 'LEGEND', desc: '数億の星雲を統べる宇宙規模の絶対権能。' },
  { name: '銀河裂き・アストラル', element: 'DRAGON', category: 'OFFENSE', desc: '銀河を両断する光年の斬撃威力を宿す。' },
  { name: '超新星の閃光・ノヴァ', element: 'FIRE', category: 'MAGIC', desc: '恒星爆発の膨大なエネルギーを自在に放つ。' },
  { name: '光年跳躍の速度', element: 'THUNDER', category: 'SPEED', desc: '光の壁を遥かに超える銀河級の俊敏。' },
  { name: '事象の地平線・盾', element: 'ICE', category: 'DEFENSE', desc: 'あらゆる衝撃を宇宙の彼方へ吸収する絶対防壁。' },
  { name: '星海幸運・ギャラクシー', element: 'HOLY', category: 'FORTUNE', desc: '宇宙中の秘宝と成長を引き寄せる奇跡。' },
  { name: '星間再生・ネビュラライフ', element: 'WATER', category: 'SUPPORT', desc: '【UNI固有】毎ターン最大HPの15%を自動回復する。', specialEffect: 'REGEN_HP_15' },
  { name: '銀河闘気・スターバースト', element: 'FIRE', category: 'OFFENSE', desc: '【UNI固有】毎ターン攻撃力が15%ずつ累積上昇する。', specialEffect: 'STACK_ATK_15' },
  { name: '暗黒星壁・イベントホライゾン', element: 'DARK', category: 'DEFENSE', desc: '【UNI固有】毎ターン防御力が15%ずつ累積上昇する。', specialEffect: 'STACK_DEF_15' },
  { name: '彗星会心・コメットアーク', element: 'THUNDER', category: 'OFFENSE', desc: '【UNI固有】会心の一撃の発生確率が大幅に上昇する。', specialEffect: 'CRIT_BOOST' },
  { name: '星海竜殺・コズモスバスター', element: 'DRAGON', category: 'SLAYER', desc: '【UNI固有】ボスに対するダメージを2倍（+100%）にする。', specialEffect: 'BOSS_DMG_100' },
  { name: '銀河強運・アストラルラック', element: 'HOLY', category: 'FORTUNE', desc: '【UNI固有】ガチャのSSR以上排出確率が5倍になる。', specialEffect: 'GACHA_RATE_5X' },
];

const SEEDS_ULTIMATE: SkillSeed[] = [
  { name: '究極覚醒・アルティメット', element: 'HOLY', category: 'LEGEND', desc: '全次元を凌駕する究極の覚醒力。' },
  { name: '覇王絶滅・エンドレス', element: 'DRAGON', category: 'OFFENSE', desc: '万象の頂点を穿つ究極破壊の権能。' },
  { name: '神話超越の絶対壁', element: 'ICE', category: 'DEFENSE', desc: '崩壊すら許さぬ究極の不動守護。' },
  { name: '次元超越の疾電', element: 'THUNDER', category: 'SPEED', desc: '時間の概念を置き去りにする究極神速。' },
  { name: '終極災禍・カタストロフ', element: 'DARK', category: 'SLAYER', desc: 'いかなる神獣・古龍も瞬時に屠る究極異能。' },
  { name: '運命統治・アルティマ', element: 'HOLY', category: 'FORTUNE', desc: '運命の確率そのものを従える究極の強運。' },
  { name: '究極闘気・アルティマロア', element: 'FIRE', category: 'OFFENSE', desc: '【ULT固有】毎ターン攻撃力が15%ずつ累積上昇する。', specialEffect: 'STACK_ATK_15' },
  { name: '究極再生・ゼニスライフ', element: 'HOLY', category: 'SUPPORT', desc: '【ULT固有】毎ターン最大HPの15%を自動回復する。', specialEffect: 'REGEN_HP_15' },
  { name: '究極神域・クリアシールド', element: 'ICE', category: 'DEFENSE', desc: '【ULT固有】あらゆる状態異常を完全に無効化する。', specialEffect: 'STATUS_IMMUNE' },
  { name: '究極竜滅・オメガブレイカー', element: 'DRAGON', category: 'SLAYER', desc: '【ULT固有】ボスに対するダメージを2倍（+100%）にする。', specialEffect: 'BOSS_DMG_100' },
  { name: '究極閃光・クリティカルゼロ', element: 'THUNDER', category: 'OFFENSE', desc: '【ULT固有】会心率を大幅に上昇させる究極閃撃。', specialEffect: 'CRIT_BOOST' },
  { name: '究極強運・ミリオンゼニス', element: 'HOLY', category: 'FORTUNE', desc: '【ULT固有】ガチャのSSR以上排出確率が5倍になる。', specialEffect: 'GACHA_RATE_5X' },
];

const TIER_CONFIG: Array<{ rarity: Rarity; seeds: SkillSeed[]; mult: number; statScale: number; crit: number; drop: number; exp: number }> = [
  { rarity: 'N', seeds: SEEDS_N, mult: 1.03, statScale: 5, crit: 1, drop: 2, exp: 3 },
  { rarity: 'UC', seeds: SEEDS_UC, mult: 1.06, statScale: 10, crit: 2, drop: 4, exp: 5 },
  { rarity: 'R', seeds: SEEDS_R, mult: 1.1, statScale: 18, crit: 4, drop: 6, exp: 8 },
  { rarity: 'SR', seeds: SEEDS_SR, mult: 1.15, statScale: 30, crit: 6, drop: 9, exp: 12 },
  { rarity: 'SSR', seeds: SEEDS_SSR, mult: 1.22, statScale: 50, crit: 9, drop: 13, exp: 18 },
  { rarity: 'UR', seeds: SEEDS_UR, mult: 1.32, statScale: 80, crit: 13, drop: 18, exp: 25 },
  { rarity: 'LR', seeds: SEEDS_LR, mult: 1.44, statScale: 125, crit: 17, drop: 24, exp: 35 },
  { rarity: 'SEC', seeds: SEEDS_SEC, mult: 1.58, statScale: 180, crit: 22, drop: 30, exp: 48 },
  { rarity: 'GOD', seeds: SEEDS_GOD, mult: 1.75, statScale: 260, crit: 28, drop: 40, exp: 65 },
  { rarity: 'GOD+', seeds: SEEDS_GOD_PLUS, mult: 1.98, statScale: 380, crit: 35, drop: 55, exp: 85 },
  { rarity: 'EARTH', seeds: SEEDS_EARTH, mult: 2.2, statScale: 510, crit: 42, drop: 68, exp: 105 },
  { rarity: 'UNIVERSE', seeds: SEEDS_UNIVERSE, mult: 2.48, statScale: 680, crit: 50, drop: 82, exp: 125 },
  { rarity: 'ULTIMATE', seeds: SEEDS_ULTIMATE, mult: 2.8, statScale: 890, crit: 58, drop: 98, exp: 150 },
  { rarity: 'INFINITY', seeds: SEEDS_INFINITY, mult: 3.45, statScale: 1320, crit: 70, drop: 125, exp: 210 },
];

/** Exclusive reward for clearing Danger Dungeon 100F */
export const DRAGON_ONI_AURA: UniqueSkill = {
  id: 'usk_dragon_oni_aura',
  name: '竜鬼神のオーラ',
  rarity: 'INFINITY',
  element: 'DRAGON',
  category: 'LEGEND',
  atkBonus: 1850,
  defBonus: 1200,
  spdBonus: 780,
  hpBonus: 6500,
  critBonus: 65,
  dropBonus: 110,
  expBonus: 160,
  damageMult: 3.25,
  description: '【危険ダンジョン制覇報酬】竜鬼神の闘気を纏い、毎ターン攻撃力が15%ずつ上昇する（戦闘中累積）。',
  isUniqueSkill: true,
  specialEffect: 'STACK_ATK_15',
};

function buildUniqueSkills200(): UniqueSkill[] {
  const result: UniqueSkill[] = [];
  let seq = 1;

  for (const cfg of TIER_CONFIG) {
    cfg.seeds.forEach((seed, idx) => {
      const atkRatio = seed.category === 'OFFENSE' ? 1.5 : seed.category === 'SLAYER' ? 1.35 : seed.category === 'LEGEND' ? 1.4 : seed.category === 'MAGIC' ? 1.25 : 0.7;
      const defRatio = seed.category === 'DEFENSE' ? 1.55 : seed.category === 'SUPPORT' ? 1.2 : seed.category === 'LEGEND' ? 1.2 : 0.6;
      const spdRatio = seed.category === 'SPEED' ? 1.5 : seed.category === 'LEGEND' ? 1.15 : 0.55;
      const hpRatio = seed.category === 'DEFENSE' ? 6.5 : seed.category === 'SUPPORT' ? 5.2 : seed.category === 'LEGEND' ? 5.0 : 2.8;
      const critRatio = seed.category === 'OFFENSE' || seed.category === 'LEGEND' ? 1.35 : seed.category === 'SLAYER' ? 1.2 : 0.75;
      const dropRatio = seed.category === 'FORTUNE' ? 1.9 : seed.category === 'LEGEND' ? 1.3 : 0.6;
      const expRatio = seed.category === 'FORTUNE' ? 1.8 : seed.category === 'LEGEND' ? 1.3 : 0.6;

      const jitter = 0.92 + ((idx * 7) % 17) * 0.01;

      result.push({
        id: `usk_${String(seq).padStart(3, '0')}`,
        name: seed.name,
        rarity: cfg.rarity,
        element: seed.element,
        category: seed.category,
        atkBonus: Math.max(1, Math.round(cfg.statScale * atkRatio * jitter)),
        defBonus: Math.max(1, Math.round(cfg.statScale * defRatio * jitter)),
        spdBonus: Math.max(1, Math.round(cfg.statScale * 0.75 * spdRatio * jitter)),
        hpBonus: Math.max(5, Math.round(cfg.statScale * hpRatio * jitter)),
        critBonus: Math.max(1, Math.round(cfg.crit * critRatio)),
        dropBonus: Math.max(1, Math.round(cfg.drop * dropRatio)),
        expBonus: Math.max(1, Math.round(cfg.exp * expRatio)),
        damageMult: Number((1 + (cfg.mult - 1) * (seed.category === 'OFFENSE' || seed.category === 'SLAYER' || seed.category === 'LEGEND' ? 1.1 : 0.8)).toFixed(2)),
        description: seed.desc,
        isUniqueSkill: true,
        ...(seed.specialEffect ? { specialEffect: seed.specialEffect } : {}),
      });
      seq++;
    });
  }

  return result;
}

export const UNIQUE_SKILLS_200: UniqueSkill[] = buildUniqueSkills200();

/** Pure luck draw across all unique skills (N to INF). Dragon Oni Aura is Danger Dungeon exclusive. */
export function rollRandomUniqueSkill(): UniqueSkill {
  const idx = Math.floor(Math.random() * UNIQUE_SKILLS_200.length);
  return { ...UNIQUE_SKILLS_200[idx] };
}

export function getUniqueSkillById(id: string): UniqueSkill | undefined {
  if (id === DRAGON_ONI_AURA.id) return DRAGON_ONI_AURA;
  return UNIQUE_SKILLS_200.find(s => s.id === id);
}
