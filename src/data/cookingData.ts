import { HiddenStats, Rarity } from '../types/game';

export type FoodCategory = 'MEAT' | 'SEAFOOD' | 'VEGETABLE' | 'FRUIT' | 'SWEET' | 'SPICE';

export interface FoodIngredient {
  id: string;
  name: string;
  category: FoodCategory;
  categoryLabel: string;
  rarity: Rarity;
  buyPrice: number;
  sellPrice: number;
  icon: string;
  description: string;
}

export type HiddenBoostKey = keyof Omit<HiddenStats, 'ivGrade' | 'ivTotal'>;

export interface CookingRecipe {
  id: string;
  name: string;
  rarity: Rarity;
  category: 'MEAT_DISH' | 'SEAFOOD_DISH' | 'VEG_DISH' | 'SWEET_DISH' | 'SOUP_RICE' | 'LEGEND_FEAST';
  categoryLabel: string;
  icon: string;
  description: string;
  ingredients: Array<{ name: string; count: number }>;
  costGold: number;
  baseBoost: {
    hp?: number;
    mp?: number;
    atk?: number;
    def?: number;
    spd?: number;
  };
  hiddenBoost?: Partial<Record<HiddenBoostKey, number>>;
}

export const FOOD_CATEGORY_META: Record<FoodCategory, { label: string; icon: string }> = {
  MEAT: { label: '肉', icon: 'lunch_dining' },
  SEAFOOD: { label: '魚介', icon: 'set_meal' },
  VEGETABLE: { label: '野菜', icon: 'eco' },
  FRUIT: { label: '果物', icon: 'nutrition' },
  SWEET: { label: '甘いもの', icon: 'cake' },
  SPICE: { label: '穀物・香料', icon: 'spa' },
};

export const HIDDEN_BOOST_LABELS: Record<HiddenBoostKey, string> = {
  critRate: '会心率',
  critDamage: '会心倍率',
  evasion: '回避率',
  spellPower: '呪文威力',
  healPower: '回復魔力',
  statusInflict: '異常付与率',
  statusResist: '異常耐性',
  damageCut: '被ダメ軽減',
  counterRate: '反撃率',
  doubleAction: '2回行動率',
  mpRegen: '毎T MP回復',
  dropLuck: 'ドロップ運',
  gachaLuck: 'ガチャ運',
};

const RARITY_PRICE: Record<Rarity, number> = {
  N: 25,
  UC: 55,
  R: 110,
  SR: 220,
  SSR: 420,
  UR: 800,
  LR: 1500,
  SEC: 2800,
  GOD: 5200,
  'GOD+': 9500,
  EARTH: 12500,
  UNIVERSE: 16500,
  ULTIMATE: 22000,
  ETR: 25000,
  GXR: 28000,
  EX: 30000,
  INFINITY: 32000,
  'INF+': 42000,
  SUSHI: 24000,
};

interface IngSeed {
  name: string;
  category: FoodCategory;
  rarity: Rarity;
  desc: string;
}

/** EXACTLY 100 cooking ingredients: MEAT(20), SEAFOOD(15), VEGETABLE(25), FRUIT(15), SWEET(15), SPICE(10) = 100 */
const INGREDIENT_SEEDS: IngSeed[] = [
  // === 肉 (20) ===
  { name: '生肉', category: 'MEAT', rarity: 'N', desc: '狩場で手に入る基本の赤身肉。' },
  { name: 'とりもも肉', category: 'MEAT', rarity: 'N', desc: 'ジューシーで料理しやすい鳥肉。' },
  { name: 'イノシシのバラ肉', category: 'MEAT', rarity: 'N', desc: '脂がしっかり乗った野性味あふれる肉。' },
  { name: 'うさぎのささみ', category: 'MEAT', rarity: 'N', desc: '低脂肪でやわらかい白身肉。' },
  { name: 'ベーコンスライス', category: 'MEAT', rarity: 'UC', desc: '薫製にして旨味を閉じ込めた豚肉。' },
  { name: '霜降り牛ロース', category: 'MEAT', rarity: 'UC', desc: 'サシの美しい上質な牛肉。' },
  { name: '仔羊のラムチョップ', category: 'MEAT', rarity: 'UC', desc: '臭みが少なく香り高い骨付き肉。' },
  { name: '熟成生ハム', category: 'MEAT', rarity: 'R', desc: '塩漬けでじっくり熟成させた高級ハム。' },
  { name: '火竜の炙り肉', category: 'MEAT', rarity: 'R', desc: 'ほのかに香ばしくピリ辛な飛竜の肉。' },
  { name: '豪獣のタン', category: 'MEAT', rarity: 'R', desc: '歯ごたえ抜群な大型獣の舌肉。' },
  { name: '極上サーロイン', category: 'MEAT', rarity: 'SR', desc: 'とろける脂身を持つ王侯級の牛肉。' },
  { name: '雷狼のハツ', category: 'MEAT', rarity: 'SR', desc: '食べると活力が湧く稀少な部位。' },
  { name: '角竜の厚切りステーキ肉', category: 'MEAT', rarity: 'SR', desc: '噛むほどに肉汁が溢れる極厚肉。' },
  { name: '氷竜の白身肉', category: 'MEAT', rarity: 'SSR', desc: 'ひんやり澄んだ旨味の幻の竜肉。' },
  { name: '黄金鳥のフィレ', category: 'MEAT', rarity: 'SSR', desc: '光り輝く皮を持つ伝説鳥の胸肉。' },
  { name: '古龍の霜降り肉', category: 'MEAT', rarity: 'UR', desc: '王室晩餐会にのみ並ぶ最高級竜肉。' },
  { name: '星獣のテンダーロイン', category: 'MEAT', rarity: 'LR', desc: '星光を宿す極上のやわらかさ。' },
  { name: '黒龍の極上ロース', category: 'MEAT', rarity: 'SEC', desc: '強大な力を宿す漆黒の稀少肉。' },
  { name: '創世神牛のシャトーブリアン', category: 'MEAT', rarity: 'GOD', desc: '一口で全身に神気が巡る奇跡の肉。' },
  { name: '無限竜の至高肉', category: 'MEAT', rarity: 'INFINITY', desc: 'あらゆる美食の頂点に君臨する無限の肉。' },

  // === 魚介 (15) ===
  { name: '川マス', category: 'SEAFOOD', rarity: 'N', desc: '清流で釣れる新鮮な川魚。' },
  { name: '小エビ', category: 'SEAFOOD', rarity: 'N', desc: '甘みがあり炒め物にも最適なエビ。' },
  { name: 'あさり', category: 'SEAFOOD', rarity: 'N', desc: '出汁がたっぷり出る二枚貝。' },
  { name: 'サーモン切り身', category: 'SEAFOOD', rarity: 'UC', desc: '脂が乗った鮮やかな紅色の切り身。' },
  { name: 'ヤリイカ', category: 'SEAFOOD', rarity: 'UC', desc: '透明感があり歯切れの良いイカ。' },
  { name: 'タコ足', category: 'SEAFOOD', rarity: 'UC', desc: 'ぷりぷり食感で噛みごたえ抜群。' },
  { name: 'ホタテ貝柱', category: 'SEAFOOD', rarity: 'R', desc: '濃厚な甘みを持つ大粒の貝柱。' },
  { name: '真鯛の切身', category: 'SEAFOOD', rarity: 'R', desc: '上品な白身で祝い料理に欠かせない魚。' },
  { name: 'ズワイガニの脚', category: 'SEAFOOD', rarity: 'SR', desc: '繊細な甘みが詰まった高級カニ脚。' },
  { name: '本マグロの大トロ', category: 'SEAFOOD', rarity: 'SR', desc: '口の中で溶ける極上の脂乗り。' },
  { name: '深海伊勢エビ', category: 'SEAFOOD', rarity: 'SSR', desc: '透き通る甘みを持つ大物のエビ。' },
  { name: '黄金キャビア', category: 'SEAFOOD', rarity: 'UR', desc: '輝く粒がはじける超高級珍味。' },
  { name: '星海ウニ', category: 'SEAFOOD', rarity: 'LR', desc: '濃厚な磯の香りと甘さが際立つ。' },
  { name: '海神のマグロ大腹', category: 'SEAFOOD', rarity: 'GOD', desc: '海の恩恵を凝縮した奇跡の切り身。' },
  { name: '無限海の竜鱗魚', category: 'SEAFOOD', rarity: 'INFINITY', desc: '時空の潮を泳ぐ幻の神魚。' },

  // === 野菜 (25) ===
  { name: 'じゃがいも', category: 'VEGETABLE', rarity: 'N', desc: 'ホクホク食感で万能な根菜。' },
  { name: 'にんじん', category: 'VEGETABLE', rarity: 'N', desc: '色鮮やかで甘みのある定番野菜。' },
  { name: 'たまねぎ', category: 'VEGETABLE', rarity: 'N', desc: '炒めると甘くなる料理の要。' },
  { name: 'キャベツ', category: 'VEGETABLE', rarity: 'N', desc: 'シャキシャキ瑞々しい葉物野菜。' },
  { name: 'トマト', category: 'VEGETABLE', rarity: 'N', desc: '爽やかな酸味と旨味が詰まった赤野菜。' },
  { name: 'きゅうり', category: 'VEGETABLE', rarity: 'N', desc: 'パリッと瑞々しい夏野菜。' },
  { name: 'だいこん', category: 'VEGETABLE', rarity: 'N', desc: '出汁をよく吸うやわらかな大根。' },
  { name: 'ながねぎ', category: 'VEGETABLE', rarity: 'N', desc: '香り豊かで臭み消しにも活躍。' },
  { name: 'しいたけ', category: 'VEGETABLE', rarity: 'UC', desc: '濃厚な旨味成分を持つきのこ。' },
  { name: 'ほうれん草', category: 'VEGETABLE', rarity: 'UC', desc: '鉄分たっぷりの元気が出る葉菜。' },
  { name: 'ブロッコリー', category: 'VEGETABLE', rarity: 'UC', desc: '栄養満点で彩りも美しい野菜。' },
  { name: 'なす', category: 'VEGETABLE', rarity: 'UC', desc: '油を吸ってトロトロになる紫野菜。' },
  { name: 'ピーマン', category: 'VEGETABLE', rarity: 'UC', desc: 'ほろ苦さがアクセントの緑野菜。' },
  { name: 'かぼちゃ', category: 'VEGETABLE', rarity: 'UC', desc: 'ねっとり甘い秋の恵み。' },
  { name: 'とうもろこし', category: 'VEGETABLE', rarity: 'UC', desc: 'ぷちぷち弾ける甘さの穀野菜。' },
  { name: 'アスパラガス', category: 'VEGETABLE', rarity: 'R', desc: '爽やかな甘みを持つ春の名産。' },
  { name: 'にんにく', category: 'VEGETABLE', rarity: 'R', desc: 'パンチの効いたスタミナの源。' },
  { name: 'しょうが', category: 'VEGETABLE', rarity: 'R', desc: '体を芯から温める香味根菜。' },
  { name: 'まいたけ', category: 'VEGETABLE', rarity: 'R', desc: '香り高く肉をやわらかくする茸。' },
  { name: '黄金レタス', category: 'VEGETABLE', rarity: 'SR', desc: '朝露を宿した瑞々しい高級葉菜。' },
  { name: '黒トリュフ', category: 'VEGETABLE', rarity: 'SSR', desc: '芳醇な香りを放つ地中の宝石。' },
  { name: '白松茸', category: 'VEGETABLE', rarity: 'UR', desc: '森の王と称される最高級きのこ。' },
  { name: '天界パプリカ', category: 'VEGETABLE', rarity: 'LR', desc: '七色に輝く甘く肉厚な神野菜。' },
  { name: '神樹の高麗人参', category: 'VEGETABLE', rarity: 'GOD', desc: '生命力を爆発的に高める霊薬野菜。' },
  { name: '無限畑の星野菜', category: 'VEGETABLE', rarity: 'INFINITY', desc: '宇宙の養分を吸った究極の野菜。' },

  // === 果物 (15) ===
  { name: 'りんご', category: 'FRUIT', rarity: 'N', desc: 'シャリっと甘酸っぱい王道果実。' },
  { name: 'みかん', category: 'FRUIT', rarity: 'N', desc: 'ジューシーでビタミン豊富な柑橘。' },
  { name: 'バナナ', category: 'FRUIT', rarity: 'N', desc: '素早くエネルギーになる甘い果実。' },
  { name: 'いちご', category: 'FRUIT', rarity: 'UC', desc: '甘酸っぱい香りの人気ベリー。' },
  { name: 'ぶどう', category: 'FRUIT', rarity: 'UC', desc: '芳醇な果汁が弾ける紫の果実。' },
  { name: 'もも', category: 'FRUIT', rarity: 'UC', desc: 'とろける甘さのみずみずしい桃。' },
  { name: 'パイナップル', category: 'FRUIT', rarity: 'R', desc: '南国風の爽やかな酸味と甘み。' },
  { name: 'レモン', category: 'FRUIT', rarity: 'R', desc: '料理をキュッと引き締める柑橘。' },
  { name: 'マンゴー', category: 'FRUIT', rarity: 'R', desc: '濃厚でトロピカルな甘さの果実。' },
  { name: '高級メロン', category: 'FRUIT', rarity: 'SR', desc: '網目の美しい芳醇な王様メロン。' },
  { name: 'ブルーベリー', category: 'FRUIT', rarity: 'SR', desc: '視界と集中力を高める小粒ベリー。' },
  { name: '黄金さくらんぼ', category: 'FRUIT', rarity: 'SSR', desc: 'ひと粒で幸せが弾ける希少果実。' },
  { name: '星降りの桃', category: 'FRUIT', rarity: 'UR', desc: '食べた者の肌が輝く仙界の桃。' },
  { name: '太陽神の柑橘', category: 'FRUIT', rarity: 'GOD', desc: '陽の光をそのまま凝縮した神果。' },
  { name: '無限実の禁断果', category: 'FRUIT', rarity: 'INFINITY', desc: '運気さえも書き換える無限の果実。' },

  // === 甘いもの (15) ===
  { name: '砂糖', category: 'SWEET', rarity: 'N', desc: '料理にも菓子にも使える基本甘味。' },
  { name: 'はちみつ', category: 'SWEET', rarity: 'N', desc: '花の香り豊かな濃厚天然シロップ。' },
  { name: 'ミルクチョコレート', category: 'SWEET', rarity: 'UC', desc: 'まろやかでとろける甘いチョコ。' },
  { name: 'バニラビーンズ', category: 'SWEET', rarity: 'UC', desc: 'スイーツに高級な香りを添える鞘。' },
  { name: '生クリーム', category: 'SWEET', rarity: 'UC', desc: 'ふんわり泡立てて使う濃厚クリーム。' },
  { name: 'キャラメル', category: 'SWEET', rarity: 'R', desc: 'ほろ苦さとコクのある焦がし甘味。' },
  { name: 'メープルシロップ', category: 'SWEET', rarity: 'R', desc: '樹液から煮詰めた深い甘みの蜜。' },
  { name: 'カスタード', category: 'SWEET', rarity: 'R', desc: '卵とミルクの優しい濃厚クリーム。' },
  { name: '抹茶パウダー', category: 'SWEET', rarity: 'SR', desc: '上品な渋みと香りを持つ高級抹茶。' },
  { name: 'ダークカカオ', category: 'SWEET', rarity: 'SR', desc: '濃厚なコクが際立つビターカカオ。' },
  { name: 'ロイヤルゼリー蜜', category: 'SWEET', rarity: 'SSR', desc: '女王蜂が育んだ黄金の秘蜜。' },
  { name: '金平糖の星粒', category: 'SWEET', rarity: 'UR', desc: '食べるだけで運気が舞い込む星菓子。' },
  { name: '月光のシュガー', category: 'SWEET', rarity: 'LR', desc: '月の雫を結晶化させた幻の甘味。' },
  { name: '神話のアンブロシア蜜', category: 'SWEET', rarity: 'GOD', desc: '神々が愛飲した不老の神蜜。' },
  { name: '無限甘のレインボー蜜', category: 'SWEET', rarity: 'INFINITY', desc: '至福の甘さが魂を覚醒させる秘蜜。' },

  // === 穀物・香料 (10) ===
  { name: 'こめ', category: 'SPICE', rarity: 'N', desc: 'ふっくら炊き上がる主食の米。' },
  { name: '小麦粉', category: 'SPICE', rarity: 'N', desc: 'パン・麺・菓子すべてに使える粉。' },
  { name: 'たまご', category: 'SPICE', rarity: 'N', desc: 'どんな料理にも活躍する新鮮卵。' },
  { name: 'バター', category: 'SPICE', rarity: 'UC', desc: '香りとコクを一気に高める乳製品。' },
  { name: 'チーズ', category: 'SPICE', rarity: 'UC', desc: 'とろける濃厚な風味の熟成チーズ。' },
  { name: '醤油', category: 'SPICE', rarity: 'N', desc: '香ばしさと旨味を与える和の調味料。' },
  { name: '味噌', category: 'SPICE', rarity: 'N', desc: '深いコクと温かみを生む発酵調味料。' },
  { name: 'スパイスミックス', category: 'SPICE', rarity: 'R', desc: '刺激と香りを引き立てる調合香辛料。' },
  { name: '黄金サフラン', category: 'SPICE', rarity: 'SSR', desc: '一振りで料理が華やぐ最高級香辛料。' },
  { name: '星屑の岩塩', category: 'SPICE', rarity: 'UR', desc: '素材の旨味を限界まで引き出す塩。' },
];

export const FOOD_INGREDIENTS_100: FoodIngredient[] = INGREDIENT_SEEDS.map((s, idx) => {
  const buyPrice = RARITY_PRICE[s.rarity];
  return {
    id: `food_${String(idx + 1).padStart(3, '0')}`,
    name: s.name,
    category: s.category,
    categoryLabel: FOOD_CATEGORY_META[s.category].label,
    rarity: s.rarity,
    buyPrice,
    sellPrice: Math.max(5, Math.floor(buyPrice * 0.45)),
    icon: FOOD_CATEGORY_META[s.category].icon,
    description: s.desc,
  };
});

export const FOOD_INGREDIENT_MAP: Map<string, FoodIngredient> = new Map(
  FOOD_INGREDIENTS_100.map(f => [f.name, f])
);

export const FOOD_INGREDIENT_NAMES = new Set<string>(FOOD_INGREDIENTS_100.map(f => f.name));

export function isFoodIngredientName(name: string): boolean {
  return FOOD_INGREDIENT_NAMES.has(name);
}

export const SHOP_BASIC_INGREDIENTS: FoodIngredient[] = FOOD_INGREDIENTS_100.filter(i => i.rarity === 'N');

// ---------------------------------------------------------------------------
// EXACTLY 200 cooking recipes with ranks, balanced base stats, hidden stats & gacha luck
// ---------------------------------------------------------------------------

const RARITY_ORDER: Rarity[] = ['N', 'UC', 'R', 'SR', 'SSR', 'UR', 'LR', 'SEC', 'GOD', 'GOD+', 'EARTH', 'UNIVERSE', 'ULTIMATE', 'ETR', 'GXR', 'EX', 'INFINITY', 'INF+'];

// Rebalanced multipliers so high-rank dishes reward effort without inflating base stats excessively
const RARITY_BASE_MULT: Record<Rarity, number> = {
  N: 0.9,
  UC: 1.25,
  R: 1.65,
  SR: 2.1,
  SSR: 2.7,
  UR: 3.4,
  LR: 4.3,
  SEC: 5.4,
  GOD: 6.8,
  'GOD+': 8.5,
  EARTH: 10.0,
  UNIVERSE: 11.8,
  ULTIMATE: 13.8,
  ETR: 15.2,
  GXR: 16.4,
  EX: 17.3,
  INFINITY: 18.0,
  'INF+': 21.5,
  SUSHI: 15.0,
};

const RARITY_GOLD_COST: Record<Rarity, number> = {
  N: 150,
  UC: 400,
  R: 950,
  SR: 2200,
  SSR: 5000,
  UR: 11000,
  LR: 22000,
  SEC: 40000,
  GOD: 68000,
  'GOD+': 105000,
  EARTH: 135000,
  UNIVERSE: 175000,
  ULTIMATE: 230000,
  ETR: 260000,
  GXR: 285000,
  EX: 305000,
  INFINITY: 320000,
  'INF+': 420000,
  SUSHI: 200000,
};

const RARITY_HIDDEN_VAL: Record<Rarity, number> = {
  N: 1,
  UC: 1,
  R: 1,
  SR: 2,
  SSR: 2,
  UR: 3,
  LR: 3,
  SEC: 4,
  GOD: 5,
  'GOD+': 6,
  EARTH: 7,
  UNIVERSE: 8,
  ULTIMATE: 10,
  ETR: 11,
  GXR: 12,
  EX: 13,
  INFINITY: 14,
  'INF+': 17,
  SUSHI: 11,
};

const DISH_CAT_META: Record<CookingRecipe['category'], { label: string; icon: string }> = {
  MEAT_DISH: { label: '肉料理', icon: 'kebab_dining' },
  SEAFOOD_DISH: { label: '魚介料理', icon: 'set_meal' },
  VEG_DISH: { label: '野菜料理', icon: 'psychiatry' },
  SWEET_DISH: { label: 'スイーツ', icon: 'bakery_dining' },
  SOUP_RICE: { label: 'ご飯・スープ', icon: 'soup_kitchen' },
  LEGEND_FEAST: { label: '極上・神話膳', icon: 'crown' },
};

const HIDDEN_KEYS_ROTATION: HiddenBoostKey[] = [
  'critRate',
  'critDamage',
  'evasion',
  'spellPower',
  'healPower',
  'statusInflict',
  'statusResist',
  'damageCut',
  'counterRate',
  'doubleAction',
  'mpRegen',
  'dropLuck',
  'gachaLuck',
];

function build200Recipes(): CookingRecipe[] {
  const meat = FOOD_INGREDIENTS_100.filter(i => i.category === 'MEAT');
  const sea = FOOD_INGREDIENTS_100.filter(i => i.category === 'SEAFOOD');
  const veg = FOOD_INGREDIENTS_100.filter(i => i.category === 'VEGETABLE');
  const fruit = FOOD_INGREDIENTS_100.filter(i => i.category === 'FRUIT');
  const sweet = FOOD_INGREDIENTS_100.filter(i => i.category === 'SWEET');
  const spice = FOOD_INGREDIENTS_100.filter(i => i.category === 'SPICE');

  const pickByIdx = (arr: FoodIngredient[], idx: number) => arr[idx % arr.length];

  // Exact dish names: 40 MEAT + 35 SEAFOOD + 40 VEG + 35 SWEET + 30 SOUP_RICE + 20 LEGEND_FEAST = 200
  const meatNames = [
    'こんがり焼肉', 'てりやきチキン', '豚バラ生姜焼き', 'ささみチーズ焼き', 'カリカリベーコンエッグ',
    '牛肉スタミナ炒め', 'ラムチョップグリル', '生ハムサラダプレート', '火竜のピリ辛焼き鳥', '牛タン塩ねぎ焼き',
    '王道サーロインステーキ', '雷狼ハツのガーリックソテー', '厚切りステーキ丼', '氷竜の冷製カルパッチョ', '黄金鳥のロースト',
    '古龍ステーキ・デミ仕立て', '星獣のレアグリル', '黒龍肉の炭火ロースト', '創世神牛の極上鉄板焼', '肉汁バーグプレート',
    'ビーフシチュー煮込み', 'スパイシー唐揚げ', 'ミートボールトマト煮', 'チキン南蛮タルタル', 'ローストビーフ重ね丼',
    '角煮トロトロ煮', 'ジンギスカン風炒め', 'ペッパーステーキ', 'ハンバーグドリア', 'ポークカツレツ',
    '竜肉すき焼き', '熟成肉ボルシチ', 'ハーブグリルチキン', 'ベーコン巻きアスパラ', 'ねぎ塩カルビ重',
    '極厚トンテキ', 'ミートパイ焼き', 'チーズタッカルビ', '炙りユッケ風', '特選焼肉フルコース',
  ];

  const seaNames = [
    '川マスの塩焼き', 'ガーリックシュリンプ', 'あさりの酒蒸し', 'サーモンムニエル', 'イカ焼き屋台風',
    'たこ焼き特製ソース', 'ホタテバター醤油', '真鯛のお刺身盛り', 'ズワイガニの茹で脚', '本マグロ鉄火丼',
    '伊勢エビのテルミドール', 'キャビアカナッペ', '星海ウニの軍艦巻き', '海神の極上寿司', 'エビチリソース炒め',
    'シーフードグラタン', 'サーモンいくら風丼', 'イカとトマトの煮込み', 'タコのカルパッチョ', 'ホタテクリームシチュー',
    '鯛めし土鍋炊き', 'カニクリームコロッケ', 'マグロの漬け丼', '海鮮チヂミ', '海老天重',
    '魚介パエリア', 'クラムチャウダー', '海鮮焼きそば', '白身魚の香草焼き', '炙りサーモンロール',
    '大漁刺身舟盛り', '極上ブイヤベース', '蟹玉あんかけ', '海老フライ定食', '海の恵み宝石丼',
  ];

  const vegNames = [
    'ホクホク肉じゃが風', 'キャロットラペ', 'オニオンスープ炒め', 'シャキシャキコールスロー', '完熟トマトサラダ',
    'やみつききゅうり', 'ふろふき大根', '焼きねぎ味噌田楽', 'しいたけのチーズ焼き', 'ほうれん草おひたし',
    '温野菜ブロッコリー', '揚げなすびたし', '無限ピーマン炒め', 'ほっこりかぼちゃ煮', '焼きとうもろこし',
    'アスパラバター炒め', 'にんにくホイル焼き', '生姜たっぷり温野菜', 'まいたけ天ぷら', '黄金レタスのシーザー',
    '黒トリュフリゾット', '白松茸の土瓶蒸し', '七色パプリカのグリル', '神樹野菜の薬膳鍋', 'ポテトガレット',
    '野菜たっぷりミネストローネ', 'ラタトゥイユ', 'かぼちゃポタージュ', 'トマトカプレーゼ', 'コーンバター炒め',
    '野菜かき揚げ', 'キノコとほうれん草ソテー', 'ナスとピーマンの味噌炒め', '大根サラダ', '焼き芋バター',
    'トリュフポテトフライ', '松茸ご飯', '彩りバーニャカウダ', 'ハーブ野菜テリーヌ', '大地の恵みフルサラダ',
  ];

  const sweetNames = [
    '焼きりんごシナモン', 'みかんゼリー', 'チョコバナナクレープ', 'いちごショートケーキ', 'ぶどうのタルト',
    '白桃コンポート', 'パインアップルケーキ', 'ハニーレモネード', '濃厚マンゴープリン', '特選メロンパフェ',
    'ブルーベリーマフィン', '黄金さくらんぼジュレ', '星降りの桃大福', '太陽神の柑橘ソルベ', 'ハニーパンケーキ',
    'ガトーショコラ', 'バニラアイスパフェ', '焦がしキャラメルプリン', 'メープルワッフル', 'カスタードシュークリーム',
    '宇治抹茶ティラミス', 'ビター生チョコトリュフ', 'ロイヤルハニーケーキ', '星粒フルーツポンチ', '月光のミルフィーユ',
    '神蜜のチーズケーキ', 'いちごパフェ', 'フルーツサンド', '焼きプリンアラモード', '抹茶アイスクリーム',
    'チョコフォンデュ', 'マカロンアソート', 'モンブラン風かぼちゃ', 'クレームブリュレ', '王妃の贅沢アフタヌーン',
  ];

  const soupRiceNames = [
    'おにぎりセット', 'たまごかけご飯', 'シンプル味噌汁', 'オムライス', 'きのこピラフ',
    'シーフードチャーハン', 'カレーライス', 'チーズリゾット', 'うどん温玉のせ', 'ラーメン味噌味',
    'クリームパスタ', 'トマトパスタ', '和風ペペロンチーノ', 'ドリア焼きチーズ', '中華丼あんかけ',
    '親子丼トロトロ卵', 'カツ丼ボリューム満点', '牛丼特盛', '石焼きビビンバ風', 'コーンスープ',
    'たまごスープ', '豚汁具だくさん', 'シチュー＆バゲット', 'サフランライス', '薬膳おかゆ',
    '特製ハンバーガー', 'クラブサンドイッチ', 'ナポリタン鉄板', 'お好み焼き関西風', '炊き込みご飯御膳',
  ];

  const legendNames = [
    '王城の祝宴フルコース', '竜王の覇気ステーキ膳', '海神と大地の饗宴', '星降る夜のトリュフ饗宴', '不死鳥の黄金スープ',
    '天界パプリカの神聖鍋', '創世神牛と松茸の極膳', '幸運の黄金フルーツタルト', '運命を変える星屑ケーキ', 'ガチャ祈願のレインボー膳',
    '秘宝呼び込む黄金パフェ', '会心極まる雷光ステーキ', '不屈の鉄壁シチュー', '疾風の神速サンド', '魔力覚醒のサフラン饗宴',
    '異常無効の聖水フルーツ', '連撃開花のカカオタルト', '反撃覚醒のスパイス鍋', '深淵制覇の黒龍フルコース', '無限領域・至高の晩餐会',
  ];

  const recipes: CookingRecipe[] = [];

  const pushGroup = (
    names: string[],
    cat: CookingRecipe['category'],
    primary: FoodIngredient[],
    secondary: FoodIngredient[],
    tertiary: FoodIngredient[],
    startIdx: number,
  ) => {
    names.forEach((name, i) => {
      const globalIdx = startIdx + i;
      // Distribute rarities naturally across N..INFINITY, with legendNames leaning higher
      let rarityIdx: number;
      if (cat === 'LEGEND_FEAST') {
        rarityIdx = Math.min(RARITY_ORDER.length - 1, 4 + Math.floor((i / names.length) * 7));
        if (i === names.length - 1) rarityIdx = RARITY_ORDER.length - 1; // INFINITY finale
      } else {
        rarityIdx = Math.min(RARITY_ORDER.length - 1, Math.floor((i / names.length) * 10));
      }
      const rarity = RARITY_ORDER[rarityIdx];
      const m = RARITY_BASE_MULT[rarity];
      const hv = RARITY_HIDDEN_VAL[rarity];

      const ing1 = pickByIdx(primary, i);
      const ing2 = pickByIdx(secondary, i * 2 + 1);
      const ing3 = pickByIdx(tertiary, i * 3 + 2);

      const ingMap = new Map<string, number>();
      const addIng = (n: string, c: number) => ingMap.set(n, (ingMap.get(n) || 0) + c);

      // Harder recipe requirements: more ingredients & rarer monster-drop requirements at higher ranks
      const poolByRarity = FOOD_INGREDIENTS_100.filter(item => RARITY_ORDER.indexOf(item.rarity) === rarityIdx);
      const rarePool = poolByRarity.length > 0 ? poolByRarity : FOOD_INGREDIENTS_100.filter(item => RARITY_ORDER.indexOf(item.rarity) >= Math.max(0, rarityIdx - 1));
      const rareIng = rarePool[(globalIdx + i) % rarePool.length];
      const primaryCount = rarityIdx >= 9 ? 5 : rarityIdx >= 7 ? 4 : rarityIdx >= 4 ? 3 : 2;
      const secondaryCount = rarityIdx >= 8 ? 4 : rarityIdx >= 5 ? 3 : 2;
      const thirdCount = rarityIdx >= 6 ? 3 : rarityIdx >= 3 ? 2 : 1;

      addIng(ing1.name, primaryCount);
      addIng(ing2.name, secondaryCount);
      addIng(ing3.name, thirdCount);
      if (rarityIdx >= 2) {
        addIng(rareIng.name, rarityIdx >= 8 ? 3 : rarityIdx >= 5 ? 2 : 1);
      }
      if (rarityIdx >= 6 || cat === 'LEGEND_FEAST') {
        const extraRarePool = FOOD_INGREDIENTS_100.filter(item => RARITY_ORDER.indexOf(item.rarity) >= Math.max(2, rarityIdx - 2));
        const extraIng = extraRarePool[(globalIdx * 3 + 5) % extraRarePool.length];
        addIng(extraIng.name, rarityIdx >= 9 ? 3 : 2);
      }

      const baseBoost: CookingRecipe['baseBoost'] = {};
      if (cat === 'MEAT_DISH') {
        baseBoost.atk = Math.max(1, Math.round(2.5 * m));
        baseBoost.hp = Math.max(5, Math.round(7 * m));
      } else if (cat === 'SEAFOOD_DISH') {
        baseBoost.spd = Math.max(1, Math.round(2 * m));
        baseBoost.def = Math.max(1, Math.round(2 * m));
      } else if (cat === 'VEG_DISH') {
        baseBoost.def = Math.max(1, Math.round(2.5 * m));
        baseBoost.hp = Math.max(6, Math.round(9 * m));
      } else if (cat === 'SWEET_DISH') {
        baseBoost.mp = Math.max(3, Math.round(5 * m));
        baseBoost.spd = Math.max(1, Math.round(1.6 * m));
      } else if (cat === 'SOUP_RICE') {
        baseBoost.hp = Math.max(5, Math.round(8 * m));
        baseBoost.mp = Math.max(2, Math.round(3.5 * m));
        baseBoost.atk = Math.max(1, Math.round(1.2 * m));
        baseBoost.def = Math.max(1, Math.round(1.2 * m));
      } else {
        baseBoost.hp = Math.max(10, Math.round(12 * m));
        baseBoost.mp = Math.max(5, Math.round(7 * m));
        baseBoost.atk = Math.max(2, Math.round(3.5 * m));
        baseBoost.def = Math.max(2, Math.round(3.5 * m));
        baseBoost.spd = Math.max(2, Math.round(2.5 * m));
      }

      // Hidden stats / Gacha luck!
      const hiddenBoost: Partial<Record<HiddenBoostKey, number>> = {};
      if (cat === 'LEGEND_FEAST') {
        if (name.includes('ガチャ') || name.includes('運命') || name.includes('幸運') || name.includes('秘宝') || name.includes('無限')) {
          hiddenBoost.gachaLuck = Math.max(1, Math.round(hv * 1.1));
          hiddenBoost.dropLuck = Math.max(1, hv);
        } else if (name.includes('会心')) {
          hiddenBoost.critRate = Math.max(1, hv);
          hiddenBoost.critDamage = Math.max(2, Math.round(hv * 1.5));
        } else if (name.includes('鉄壁')) {
          hiddenBoost.damageCut = Math.max(1, Math.ceil(hv * 0.5));
          hiddenBoost.statusResist = Math.max(1, hv);
        } else if (name.includes('疾風')) {
          hiddenBoost.evasion = Math.max(1, Math.ceil(hv * 0.6));
          hiddenBoost.doubleAction = Math.max(1, Math.ceil(hv * 0.4));
        } else if (name.includes('異常無効')) {
          hiddenBoost.statusResist = Math.max(2, hv);
          hiddenBoost.healPower = Math.max(2, hv);
        } else {
          const hk = HIDDEN_KEYS_ROTATION[i % HIDDEN_KEYS_ROTATION.length];
          hiddenBoost[hk] = Math.max(1, hv);
          hiddenBoost.dropLuck = Math.max(1, Math.ceil(hv * 0.5));
        }
      } else if (i % 2 === 1 || rarityIdx >= 5) {
        const hk = cat === 'SWEET_DISH' && i % 4 === 1
          ? 'gachaLuck'
          : HIDDEN_KEYS_ROTATION[globalIdx % HIDDEN_KEYS_ROTATION.length];
        hiddenBoost[hk] = Math.max(1, Math.ceil(hv * (hk === 'critDamage' || hk === 'spellPower' || hk === 'healPower' ? 1.1 : 0.6)));
      }

      const hiddenDesc = Object.keys(hiddenBoost).length > 0
        ? ` さらに裏ステ（${Object.entries(hiddenBoost).map(([k, v]) => `${HIDDEN_BOOST_LABELS[k as HiddenBoostKey]}+${v}`).join('・')}）も上昇！`
        : '';

      const goldCost = Math.round(RARITY_GOLD_COST[rarity] * (cat === 'LEGEND_FEAST' ? 1.35 : 1) + (i % 5) * Math.round(RARITY_GOLD_COST[rarity] * 0.08));

      recipes.push({
        id: `dish_${String(globalIdx + 1).padStart(3, '0')}`,
        name,
        rarity,
        category: cat,
        categoryLabel: DISH_CAT_META[cat].label,
        icon: DISH_CAT_META[cat].icon,
        description: `ランク${rarity === 'INFINITY' ? 'INF' : rarity}の${DISH_CAT_META[cat].label}。食べて基礎ステータスを恒久強化！${hiddenDesc}`,
        ingredients: Array.from(ingMap.entries()).map(([n, count]) => ({ name: n, count })),
        costGold: goldCost,
        baseBoost,
        ...(Object.keys(hiddenBoost).length > 0 ? { hiddenBoost } : {}),
      });
    });
  };

  pushGroup(meatNames, 'MEAT_DISH', meat, veg, spice, 0);
  pushGroup(seaNames, 'SEAFOOD_DISH', sea, veg, spice, 40);
  pushGroup(vegNames, 'VEG_DISH', veg, spice, fruit, 75);
  pushGroup(sweetNames, 'SWEET_DISH', sweet, fruit, spice, 115);
  pushGroup(soupRiceNames, 'SOUP_RICE', spice, meat, veg, 150);
  pushGroup(legendNames, 'LEGEND_FEAST', meat, sea, sweet, 180);

  // Additional 100 expansion recipes (dish_201 ~ dish_300) covering all rarities up to ETR/GXR/EX/INFINITY/INF+
  const extraMeat20 = [
    '炎竜カルビの黒胡椒焼き', '蒼氷牛のレアたたき', '雷獣ローストの柚子仕立て', '星砂ポークのハーブソテー', '天界チキンの照り焼き重',
    '大地牛の赤ワイン煮込み', '銀河ラムの香草グリル', '深淵バーグの溶岩チーズ', '究極シャトーブリアン鉄板', '永遠鴨のコンフィ極み',
    '星雲ベーコンのカルボナーラ', '竜骨スペアリブ蜂蜜焼き', '神域タンシチュー濃厚仕立て', '虚空ホルモンの辛味噌炒め', '月光和牛のしゃぶしゃぶ膳',
    '覇王鳥のスパイシーロースト', '無限焼肉・創世カルビ盛り', '星神牛の極上すき焼き鍋', '永遠竜の燻製ハムプレート', '絶極肉塊・オメガステーキ',
  ];
  const extraSea20 = [
    '星海サーモンの炙り握り', '深淵マグロの赤身漬け重', '銀河エビのガーリックソテー', '永遠鯛の潮汁仕立て', '天界ホタテのウニバター焼',
    '雷海イカの墨パスタ', '竜宮カニの濃厚味噌甲羅焼', '蒼空ウニの軍艦トリオ', '極上フグの薄造り御膳', '星降るアワビの踊り焼き',
    '炎海タコのピリ辛マリネ', '神域ハモの湯引き梅肉添え', '無限マグロの大トロ丼', '銀河イセエビの黄金蒸し', '創世魚の刺身九点盛り',
    '星屑アサリの酒蒸し土鍋', '永遠シラスの釜揚げ丼', '虚空クジラの竜田揚げ', '極光ブリの照り焼き定食', '無限海の至高鮨フルコース',
  ];
  const extraVeg15 = [
    '星樹トリュフの濃厚スープ', '銀河アスパラの生ハム巻', '永遠松茸の炙り焼き', '大地カボチャのグラタン', '天界トマトのカプレーゼ',
    '蒼氷キュウリの浅漬け膳', '神森シイタケの肉詰め焼き', '星光パプリカのピクルス', '雷根ニンジンのバターグラッセ', '月影キャベツのミルフィーユ鍋',
    '虚空タマネギの丸ごとロースト', '無限ネギの香ばしチヂミ', '極彩レタスのチョレギサラダ', '創世ゴボウのきんぴら膳', '永遠畑の神話サラダボウル',
  ];
  const extraSweet15 = [
    '星屑ベリーのレアチーズ', '銀河メロンの宝石パフェ', '永遠バニラの濃厚ジェラート', '天界イチゴのタルトレット', '月光マカロンの煌めき箱',
    '神蜜プリンのカラメル仕立て', '星降りモモのジュレドーム', '蒼氷レモンのシャーベット', '雷光マンゴーのクレープ包み', '黄金カカオのオペラケーキ',
    '虚空チョコレートのフォンダン', '無限抹茶のモンブラン', '極光ブドウのコンポート', '創世ハニーのワッフルタワー', '至高スイーツ・星の晩餐プレート',
  ];
  const extraSoup15 = [
    '星海だし茶漬け御膳', '銀河スパイス黒カレー', '永遠豚骨の濃厚ラーメン', '天界トマトのリゾット', '大地根菜の特製ポトフ',
    '雷狼チャーハン大盛り', '神域うどんの黄金出汁', '蒼氷そばの鴨南蛮仕立て', '月光きのこのクリーミーシチュー', '虚空ビーフのハヤシライス',
    '極上フカヒレの姿煮スープ', '星雲オムライスのデミソース', '無限雑炊・回復の極み', '創世リゾットのトリュフがけ', '永遠膳の炊き込み土鍋飯',
  ];
  const extraLegend15 = [
    'エターナル覇者の祝杯膳', '永遠時空の黄金フルコース', 'ギャラクシー星宴プレート', '銀河連撃の雷光ステーキ', '星雲覚醒の魔導スープ',
    'エクストラ極限の会心御膳', 'EX神域の鉄壁ロースト', '無限超越の幸運スイーツ', '創世神話の七星フルコース', '超次元ガチャ祈願の黄金膳',
    '無限+の初撃覚醒ステーキ', '無限+の護り薬膳フルコース', 'オメガインフィニティ晩餐会', '全宇宙制覇の覇王御膳', '無限超越+・至高神の饗宴',
  ];

  const pushExtraGroup = (
    names: string[],
    cat: CookingRecipe['category'],
    primary: FoodIngredient[],
    secondary: FoodIngredient[],
    tertiary: FoodIngredient[],
    startIdx: number,
  ) => {
    names.forEach((name, i) => {
      const globalIdx = startIdx + i;
      const rarityIdx = cat === 'LEGEND_FEAST'
        ? Math.min(RARITY_ORDER.length - 1, 10 + Math.floor((i / names.length) * (RARITY_ORDER.length - 10)))
        : Math.min(RARITY_ORDER.length - 1, 4 + Math.floor((i / names.length) * (RARITY_ORDER.length - 4)));
      const rarity = RARITY_ORDER[rarityIdx];
      const m = RARITY_BASE_MULT[rarity];
      const hv = RARITY_HIDDEN_VAL[rarity];

      const ing1 = pickByIdx(primary, i + 3);
      const ing2 = pickByIdx(secondary, i * 2 + 5);
      const ing3 = pickByIdx(tertiary, i * 3 + 7);
      const ingMap = new Map<string, number>();
      const addIng = (n: string, c: number) => ingMap.set(n, (ingMap.get(n) || 0) + c);
      addIng(ing1.name, rarityIdx >= 13 ? 4 : rarityIdx >= 9 ? 3 : 2);
      addIng(ing2.name, rarityIdx >= 12 ? 3 : 2);
      addIng(ing3.name, rarityIdx >= 10 ? 2 : 1);

      const rarePool = FOOD_INGREDIENTS_100.filter(item => RARITY_ORDER.indexOf(item.rarity) >= Math.min(13, Math.max(3, rarityIdx - 3)));
      if (rarePool.length > 0) {
        addIng(rarePool[(globalIdx * 5) % rarePool.length].name, rarityIdx >= 13 ? 3 : 2);
      }

      const baseBoost: CookingRecipe['baseBoost'] = {};
      if (cat === 'MEAT_DISH') {
        baseBoost.atk = Math.max(2, Math.round(2.8 * m));
        baseBoost.hp = Math.max(8, Math.round(8 * m));
      } else if (cat === 'SEAFOOD_DISH') {
        baseBoost.spd = Math.max(2, Math.round(2.2 * m));
        baseBoost.def = Math.max(2, Math.round(2.2 * m));
      } else if (cat === 'VEG_DISH') {
        baseBoost.def = Math.max(2, Math.round(2.8 * m));
        baseBoost.hp = Math.max(10, Math.round(10 * m));
      } else if (cat === 'SWEET_DISH') {
        baseBoost.mp = Math.max(5, Math.round(5.5 * m));
        baseBoost.spd = Math.max(2, Math.round(1.9 * m));
      } else if (cat === 'SOUP_RICE') {
        baseBoost.hp = Math.max(8, Math.round(9 * m));
        baseBoost.mp = Math.max(4, Math.round(4 * m));
        baseBoost.atk = Math.max(2, Math.round(1.5 * m));
        baseBoost.def = Math.max(2, Math.round(1.5 * m));
      } else {
        baseBoost.hp = Math.max(15, Math.round(13.5 * m));
        baseBoost.mp = Math.max(8, Math.round(8 * m));
        baseBoost.atk = Math.max(4, Math.round(4.2 * m));
        baseBoost.def = Math.max(4, Math.round(4.2 * m));
        baseBoost.spd = Math.max(3, Math.round(3.0 * m));
      }

      const hiddenBoost: Partial<Record<HiddenBoostKey, number>> = {};
      const hk1 = HIDDEN_KEYS_ROTATION[globalIdx % HIDDEN_KEYS_ROTATION.length];
      hiddenBoost[hk1] = Math.max(1, Math.ceil(hv * (cat === 'LEGEND_FEAST' ? 1.15 : 0.75)));
      if (cat === 'LEGEND_FEAST' || rarityIdx >= 13) {
        const hk2 = HIDDEN_KEYS_ROTATION[(globalIdx + 3) % HIDDEN_KEYS_ROTATION.length];
        hiddenBoost[hk2] = Math.max(1, Math.ceil(hv * 0.65));
      }
      if (name.includes('ガチャ') || name.includes('幸運')) hiddenBoost.gachaLuck = Math.max(2, hv);
      if (name.includes('会心')) { hiddenBoost.critRate = Math.max(2, hv); hiddenBoost.critDamage = Math.max(4, hv * 2); }
      if (name.includes('連撃')) hiddenBoost.doubleAction = Math.max(1, Math.ceil(hv * 0.6));
      if (name.includes('鉄壁')) { hiddenBoost.damageCut = Math.max(1, Math.ceil(hv * 0.6)); hiddenBoost.statusResist = Math.max(2, hv); }

      const hiddenDesc = ` さらに裏ステ（${Object.entries(hiddenBoost).map(([k, v]) => `${HIDDEN_BOOST_LABELS[k as HiddenBoostKey]}+${v}`).join('・')}）も上昇！`;
      const goldCost = Math.round(RARITY_GOLD_COST[rarity] * (cat === 'LEGEND_FEAST' ? 1.3 : 1));
      const rLabel = rarity === 'INFINITY' ? 'INF' : rarity;

      recipes.push({
        id: `dish_${String(globalIdx + 1).padStart(3, '0')}`,
        name,
        rarity,
        category: cat,
        categoryLabel: DISH_CAT_META[cat].label,
        icon: DISH_CAT_META[cat].icon,
        description: `ランク${rLabel}の${DISH_CAT_META[cat].label}。食べて基礎ステータスを恒久強化！${hiddenDesc}`,
        ingredients: Array.from(ingMap.entries()).map(([n, count]) => ({ name: n, count })),
        costGold: goldCost,
        baseBoost,
        hiddenBoost,
      });
    });
  };

  pushExtraGroup(extraMeat20, 'MEAT_DISH', meat, veg, spice, 200);
  pushExtraGroup(extraSea20, 'SEAFOOD_DISH', sea, veg, spice, 220);
  pushExtraGroup(extraVeg15, 'VEG_DISH', veg, spice, fruit, 240);
  pushExtraGroup(extraSweet15, 'SWEET_DISH', sweet, fruit, spice, 255);
  pushExtraGroup(extraSoup15, 'SOUP_RICE', spice, meat, veg, 270);
  pushExtraGroup(extraLegend15, 'LEGEND_FEAST', meat, sea, sweet, 285);

  return recipes;
}

export const COOKING_RECIPES_200: CookingRecipe[] = build200Recipes();

