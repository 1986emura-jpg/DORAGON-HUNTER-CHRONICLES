import { Weapon, ElementType, Rarity, WeaponType } from '../types/game';

const WEAPON_TYPES: Array<{ type: WeaponType; typeName: string; icon: string }> = [
  { type: 'STICK', typeName: '棒', icon: 'hardware' },
  { type: 'GREATSWORD', typeName: '大剣', icon: 'swords' },
  { type: 'LONGSWORD', typeName: '太刀', icon: 'colorize' },
  { type: 'KATANA', typeName: '刀', icon: 'cut' },
  { type: 'SWORD_SHIELD', typeName: '片手剣', icon: 'shield' },
  { type: 'DUAL_BLADES', typeName: '双剣', icon: 'flash_on' },
  { type: 'MAGIC_SWORD', typeName: '魔剣', icon: 'auto_fix_high' },
  { type: 'DUAL_MAGIC', typeName: '双魔剣', icon: 'double_arrow' },
  { type: 'LANCE', typeName: '槍', icon: 'navigation' },
  { type: 'KUNAI', typeName: 'クナイ', icon: 'near_me' },
  { type: 'AXE', typeName: '斧', icon: 'construction' },
  { type: 'HAMMER', typeName: 'ハンマー', icon: 'hardware' },
  { type: 'HUNTING_HORN', typeName: '狩猟笛', icon: 'music_note' },
  { type: 'BOW', typeName: '弓', icon: 'sports_kabaddi' },
];

export const WEAPON_MAX_LEVEL = 100;

const WEAPON_UPGRADE_RARITY_MULT: Record<Rarity, number> = {
  N: 1.0,
  UC: 1.8,
  R: 3.2,
  SR: 5.5,
  SSR: 9.0,
  UR: 15.0,
  LR: 24.0,
  SEC: 38.0,
  GOD: 60.0,
  'GOD+': 95.0,
  EARTH: 120.0,
  UNIVERSE: 155.0,
  ULTIMATE: 195.0,
  ETR: 215.0,
  GXR: 235.0,
  EX: 250.0,
  INFINITY: 260.0,
  'INF+': 320.0,
  SUSHI: 180.0,
};

/** Rarity & level scaled Gold cost for weapon leveling up to Lv.100 */
export function getWeaponUpgradeGoldCost(rarity: Rarity, currentLevel: number): number {
  const lv = Math.max(1, Math.min(WEAPON_MAX_LEVEL, currentLevel));
  const mult = WEAPON_UPGRADE_RARITY_MULT[rarity] ?? 1;
  const base = 80 + lv * 65 + lv * lv * 4;
  return Math.round(base * mult);
}

export const STARTER_WEAPON: Weapon = {
  id: 'w_starter_stick',
  name: '木の棒',
  type: 'STICK',
  typeName: '棒',
  rarity: 'N',
  level: 1,
  maxLevel: WEAPON_MAX_LEVEL,
  limitBreak: 0,
  atk: 3,
  spd: 1,
  element: 'NONE',
  elementPower: 0,
  requiredMaterials: [],
  cost: 0,
  description: '道端で拾ったただの木の棒。弱小モンスターを叩く程度なら使える。',
  iconSymbol: 'hardware',
  isCraftable: false,
};

export function generate300Weapons(): Weapon[] {
  const weapons: Weapon[] = [STARTER_WEAPON];

  // Flagship, INFINITY (INF), GOD+, GOD, SEC, LR & new weapon types (Pure Japanese names)
  const SPECIAL_WEAPONS: Array<Partial<Weapon> & { name: string; type: WeaponType; rarity: Rarity; atk: number; spd: number; elem: ElementType }> = [
    // Special SUSHI Rank (Year-End Limited Gacha ONLY: 0.001%)
    { id: 'w_sushi_sword', name: '寿司ソード', type: 'KATANA', rarity: 'SUSHI', atk: 10000, spd: 350, elem: 'WATER', isCraftable: false, isGachaExclusive: false, isNewYearExclusive: true, description: '【お正月限定ガチャ専用・0.001%】特殊SUSHIランクの至高の刀（初期ATK 10,000）。相手から攻撃を受けるごとにATKが +5% → +10% → +15%… と段階的に増え続ける伝説の一振り。' },

    // INFINITY (INF) — Supreme pinnacle tier (BUFFED!)
    { name: '6ちゃんソード', type: 'LONGSWORD', rarity: 'INFINITY', atk: 8800, spd: 888, elem: 'DRAGON', isDungeonExclusive: true, isCraftable: false, description: '裏・危険ダンジョン100Fを制した者のみが手にする究極の覇王剣。次元ごと両断する絶対の刃（ATK 8800）。' },
    { name: '魔の双剣・テンペスト', type: 'DUAL_MAGIC', rarity: 'INFINITY', atk: 3600, spd: 480, elem: 'THUNDER', isGachaExclusive: true, description: '嵐と魔雷を自在に操る禁忌の双魔剣。旋風の魔刃が敵を瞬時に斬り刻む。' },
    { name: '虚空神刀・無窮', type: 'KATANA', rarity: 'INFINITY', atk: 3350, spd: 390, elem: 'DARK', isGachaExclusive: true, description: '無限の次元を断ち切る極細の神刀。一閃で空間ごと斬り裂く究極の一振り。' },
    { name: '創滅双魔剣・無限回廊', type: 'DUAL_MAGIC', rarity: 'INFINITY', atk: 3200, spd: 440, elem: 'DRAGON', isGachaExclusive: true, description: '創世と終焉の魔力を宿した対の細身魔剣。無限の連撃を叩き込む。' },
    { name: '神界流星槍・インフィニティ', type: 'LANCE', rarity: 'INFINITY', atk: 3050, spd: 360, elem: 'HOLY', isGachaExclusive: true, description: '星の軌道を貫く無限の聖槍。あらゆる防御を無力化する。' },

    // ULTIMATE (UNIVERSE < ULTIMATE < INFINITY)
    { name: '究極神剣・アルティメットゼロ', type: 'GREATSWORD', rarity: 'ULTIMATE', atk: 2450, spd: 260, elem: 'DRAGON', isGachaExclusive: true, description: '宇宙の理を超えて鍛え上げられた究極の一振。' },
    { name: '終極閃刃・ラグナロク', type: 'KATANA', rarity: 'ULTIMATE', atk: 2300, spd: 310, elem: 'FIRE', isGachaExclusive: true, description: '神々の黄昏を斬り裂く究極炎刀。' },

    // UNIVERSE (EARTH < UNIVERSE < ULTIMATE)
    { name: '星雲魔剣・コズミックノヴァ', type: 'MAGIC_SWORD', rarity: 'UNIVERSE', atk: 1850, spd: 235, elem: 'DARK', isGachaExclusive: true, description: '銀河の重力を刃に封じ込めた星雲の魔剣。' },
    { name: '天球双刃・アンドロメダ', type: 'DUAL_BLADES', rarity: 'UNIVERSE', atk: 1760, spd: 295, elem: 'HOLY', isGachaExclusive: true, description: '星光のごとき速度で敵を連続斬撃する宇宙双剣。' },

    // EARTH (GOD+ < EARTH < UNIVERSE)
    { name: '大地創世槌・ガイアブレイカー', type: 'HAMMER', rarity: 'EARTH', atk: 1420, spd: 120, elem: 'NONE', isGachaExclusive: true, description: '惑星の地殻そのものを叩きつける巨槌。' },
    { name: '翠嵐竜太刀・テラセイバー', type: 'LONGSWORD', rarity: 'EARTH', atk: 1360, spd: 210, elem: 'WATER', isGachaExclusive: true, description: '大地の脈動と翠嵐を宿す神代の太刀。' },

    // GOD+
    { name: '創世神剣 ジーヴァ・オリハルコン', type: 'SWORD_SHIELD', rarity: 'GOD+', atk: 999, spd: 150, elem: 'HOLY', isGachaExclusive: true, description: '全知全能の創世神が鍛えし至高の神剣。通常攻撃が敵の装甲を無視して大破壊をもたらす。' },
    { name: '終焉破滅大剣 アポカリプス', type: 'GREATSWORD', rarity: 'GOD+', atk: 1050, spd: 80, elem: 'DRAGON', isGachaExclusive: true, description: '星を喰らう終焉古龍の角から削られた最大最強の大剣。一撃で山河を消滅させる。' },
    { name: '神断妖刀・天叢雲', type: 'KATANA', rarity: 'GOD+', atk: 1020, spd: 195, elem: 'THUNDER', isGachaExclusive: true, description: '神話の雷を纏う細身の霊刀。抜き打ちの一閃が光速で敵を貫く。' },
    { name: '深淵双魔剣・エクリプス', type: 'DUAL_MAGIC', rarity: 'GOD+', atk: 960, spd: 230, elem: 'DARK', isGachaExclusive: true, description: '闇と星光を宿す双剣の魔剣。魔力斬撃が絶え間なく敵を削る。' },
    { name: 'マスターソード', type: 'LONGSWORD', rarity: 'GOD+', atk: 980, spd: 165, elem: 'HOLY', isGachaExclusive: true, isCraftable: false, description: '退魔の光を宿す伝説の聖剣。邪悪な竜を討つたびに神聖な輝きを増す。' },

    // GOD
    { name: '聖剣 ロトの剣・真打', type: 'SWORD_SHIELD', rarity: 'GOD', atk: 680, spd: 90, elem: 'HOLY', isGachaExclusive: true, description: '天界の光を完全解放した伝説の大勇者の剣。' },
    { name: '天空の神剣', type: 'SWORD_SHIELD', rarity: 'GOD', atk: 660, spd: 95, elem: 'HOLY', isGachaExclusive: true, description: 'マスタードラゴンの神気を宿した至高剣。' },
    { name: '黒龍大剣 ミラアンセス【神威】', type: 'GREATSWORD', rarity: 'GOD', atk: 720, spd: 50, elem: 'DRAGON', isGachaExclusive: true, description: '禁忌の黒龍の邪眼と角を錬成した破壊神の大剣。' },
    { name: '真・王牙双刃【天照雷神・極】', type: 'DUAL_BLADES', rarity: 'GOD', atk: 620, spd: 180, elem: 'THUNDER', isGachaExclusive: true, description: '極限の帯電放電を放つ神速の双剣。' },
    { name: '魔剣・グラム絶', type: 'MAGIC_SWORD', rarity: 'GOD', atk: 710, spd: 120, elem: 'DARK', isGachaExclusive: true, description: '竜殺しの魔力を極限まで圧縮した漆黒の細身魔剣。' },
    { name: '閃影クナイ・月読', type: 'KUNAI', rarity: 'GOD', atk: 590, spd: 240, elem: 'ICE', isGachaExclusive: true, description: '影すら縫う忍者の究極クナイ。' },
    { name: '覇王戦斧・ギガント', type: 'AXE', rarity: 'GOD', atk: 760, spd: 45, elem: 'FIRE', isGachaExclusive: true, description: '一振りで大地を割る灼熱の巨斧。' },
    { name: 'ダークソード', type: 'MAGIC_SWORD', rarity: 'UR', atk: 340, spd: 92, elem: 'DARK', isCraftable: true, description: '深淵の闇を刃に封じた妖剣。斬撃とともに生命力を蝕む。' },
    { name: 'ファイアーソード', type: 'LONGSWORD', rarity: 'SSR', atk: 245, spd: 68, elem: 'FIRE', isCraftable: true, description: '灼熱の業火を纏う炎の長剣。氷属性の魔物に絶大な威力を発揮する。' },
    { name: 'バスターソード', type: 'GREATSWORD', rarity: 'SSR', atk: 290, spd: 28, elem: 'NONE', isCraftable: true, description: '圧倒的な質量と破壊力を誇る剛鉄の巨大剣。一撃で硬殻を叩き割る。' },
    { name: 'トライデント', type: 'LANCE', rarity: 'SR', atk: 165, spd: 58, elem: 'WATER', isCraftable: true, description: '海神の加護を受ける三叉の剛槍。急所を連続で貫く。' },
    { name: 'バトルアックス', type: 'AXE', rarity: 'SR', atk: 185, spd: 22, elem: 'NONE', isCraftable: true, description: '戦場用に鍛え上げられた重厚な戦闘斧。破壊力と耐久性を兼ね備える。' },
    { name: 'パルチザン', type: 'LANCE', rarity: 'R', atk: 98, spd: 42, elem: 'NONE', isCraftable: true, description: '幅広の穂先を備えた精巧な長槍。突きだけでなく斬り払いにも対応する。' },

    // SEC & LR
    { name: '竜王魔覇太刀【天魔崩落】', type: 'LONGSWORD', rarity: 'SEC', atk: 540, spd: 120, elem: 'DARK', isGachaExclusive: true, description: '闇の覇者竜王の魔爪から精錬された妖刀。' },
    { name: '神代古龍弓 アル・カディア', type: 'BOW', rarity: 'LR', atk: 480, spd: 140, elem: 'DRAGON', isGachaExclusive: true, description: '星の光を矢として射出する古代竜の神弓。' },
    { name: '聖槍 ロンギヌス・極', type: 'LANCE', rarity: 'SEC', atk: 515, spd: 95, elem: 'HOLY', isGachaExclusive: true, description: '神の加護を宿す貫通の聖槍。どんな硬殻も容易く穿つ。' },
    { name: '星砕きの神槌 グラビティ', type: 'HAMMER', rarity: 'LR', atk: 505, spd: 40, elem: 'FIRE', isGachaExclusive: true, description: '隕石を鍛造して作られた重力粉砕槌。' },
    { name: '紫電刀・雷切', type: 'KATANA', rarity: 'SEC', atk: 530, spd: 165, elem: 'THUNDER', isGachaExclusive: true, description: '稲妻さえ断ち切ると伝わる名刀。' },
    { name: '蒼氷魔剣・フロストノート', type: 'MAGIC_SWORD', rarity: 'LR', atk: 495, spd: 110, elem: 'ICE', isGachaExclusive: true, description: '永遠の氷を閉じ込めた細身の魔剣。' },

    // Early UC craftable weapons
    { name: 'アイアンソード', type: 'SWORD_SHIELD', rarity: 'UC', atk: 12, spd: 3, elem: 'NONE', isCraftable: true, description: '工房で打たれた基本的な鉄剣。' },
    { name: 'ボーンブレイド', type: 'GREATSWORD', rarity: 'UC', atk: 18, spd: 1, elem: 'NONE', isCraftable: true, description: '小獣の骨を削って作った粗野な大剣。' },
    { name: 'ツインダガー', type: 'DUAL_BLADES', rarity: 'UC', atk: 10, spd: 8, elem: 'NONE', isCraftable: true, description: '素早く2回斬りつける軽量短剣。' },
    { name: 'アイアンハンマー', type: 'HAMMER', rarity: 'UC', atk: 22, spd: 0, elem: 'NONE', isCraftable: true, description: '頭部へ叩きつけることで気絶を狙える重鉄槌。' },
    { name: '鉄のクナイ', type: 'KUNAI', rarity: 'UC', atk: 11, spd: 12, elem: 'NONE', isCraftable: true, description: '扱いやすく素早く投げられる忍びの短刀。' },
    { name: '木こりの戦斧', type: 'AXE', rarity: 'UC', atk: 20, spd: -1, elem: 'NONE', isCraftable: true, description: '重厚な一撃を放つ入門用の斧。' },
    { name: '鋼の槍', type: 'LANCE', rarity: 'UC', atk: 16, spd: 5, elem: 'NONE', isCraftable: true, description: 'リーチと貫通力に優れた細身の槍。' },
    { name: '無銘の打刀', type: 'KATANA', rarity: 'UC', atk: 17, spd: 7, elem: 'NONE', isCraftable: true, description: '鋭利な反りを持つ細身の刀。' },
  ];

  const CRAFT_RECIPES_BY_NAME: Record<string, { cost: number; mats: Array<{ name: string; count: number }> }> = {
    'アイアンソード': { cost: 60, mats: [{ name: '鉄鉱石のかけら', count: 1 }] },
    'ボーンブレイド': { cost: 70, mats: [{ name: '粗削りの牙', count: 1 }] },
    'ツインダガー': { cost: 70, mats: [{ name: '鉄鉱石のかけら', count: 1 }, { name: '小さな獣毛', count: 1 }] },
    'アイアンハンマー': { cost: 90, mats: [{ name: '鉄鉱石のかけら', count: 2 }] },
    '鉄のクナイ': { cost: 80, mats: [{ name: '鉄鉱石のかけら', count: 1 }, { name: '軟質な羽毛', count: 1 }] },
    '木こりの戦斧': { cost: 85, mats: [{ name: '鉄鉱石のかけら', count: 1 }, { name: '粗削りの牙', count: 1 }] },
    '鋼の槍': { cost: 110, mats: [{ name: '鉄鉱石のかけら', count: 2 }, { name: '青銅の破片', count: 1 }] },
    '無銘の打刀': { cost: 110, mats: [{ name: '鉄鉱石のかけら', count: 2 }, { name: '硬質な爪', count: 1 }] },
    'パルチザン': { cost: 480, mats: [{ name: '鋼鉄の甲殻', count: 2 }, { name: '青銅の破片', count: 2 }] },
    'トライデント': { cost: 1150, mats: [{ name: '激流の鱗片', count: 3 }, { name: '清流の真珠', count: 2 }, { name: 'ミスリル鉱塊', count: 1 }] },
    'バトルアックス': { cost: 1200, mats: [{ name: '鋼鉄の甲殻', count: 3 }, { name: 'ミスリル鉱塊', count: 2 }] },
    'バスターソード': { cost: 3800, mats: [{ name: '飛竜の重殻', count: 3 }, { name: 'アダマン鉄塊', count: 2 }, { name: 'ミスリル鉱塊', count: 3 }] },
    'ファイアーソード': { cost: 4200, mats: [{ name: '紅蓮の炎袋', count: 3 }, { name: '獄炎の紅玉', count: 1 }, { name: '飛竜の鋭翼爪', count: 2 }] },
    'ダークソード': { cost: 11500, mats: [{ name: '暗黒竜の邪眼', count: 2 }, { name: '古龍の硬骨', count: 3 }, { name: 'アダマン鉄塊', count: 3 }] },
    'マスターソード': { cost: 95000, mats: [{ name: 'オリハルコン原石', count: 5 }, { name: '聖龍の輝玉', count: 3 }, { name: '原初神竜の逆鱗', count: 2 }, { name: '終焉の星屑鉱', count: 3 }] },
  };

  SPECIAL_WEAPONS.forEach((spec, idx) => {
    const wt = WEAPON_TYPES.find(w => w.type === spec.type) || WEAPON_TYPES[1];
    const recipe = CRAFT_RECIPES_BY_NAME[spec.name];
    weapons.push({
      id: spec.id || `w_spec_${idx + 1}`,
      name: spec.name,
      type: spec.type,
      typeName: wt.typeName,
      rarity: spec.rarity,
      level: 1,
      maxLevel: WEAPON_MAX_LEVEL,
      limitBreak: 0,
      atk: spec.atk,
      spd: spec.spd,
      element: spec.elem,
      elementPower: spec.elem === 'NONE' ? 0 : Math.floor(spec.atk * 0.3),
      cost: spec.isCraftable ? (recipe ? recipe.cost : 200 + idx * 80) : 0,
      requiredMaterials: spec.isCraftable
        ? (recipe ? recipe.mats : [{ name: '小さな獣毛', count: 2 }])
        : [],
      description: spec.description || '',
      iconSymbol: wt.icon,
      isCraftable: Boolean(spec.isCraftable && !spec.isGachaExclusive && !spec.isDungeonExclusive && !spec.isNewYearExclusive),
      isGachaExclusive: spec.isGachaExclusive || false,
      isDungeonExclusive: spec.isDungeonExclusive || false,
      isNewYearExclusive: spec.isNewYearExclusive || false,
    });
  });

  // Procedurally generate the rest to reach EXACTLY 300 unique weapons
  const PREFIXES = [
    'ブロンズ', 'スチール', 'シルバー', 'ゴールド', 'プラチナ', 'ミスリル', 'アダマン',
    'クリスタル', 'オリハルコン', '火竜', '水竜', '雷狼', '氷牙', '迅竜', '轟竜',
    '鋼龍', '炎王', '滅尽', '紅蓮', '天魔', '神聖', '混沌', '覇王', '極限',
    '蒼穹', '黒曜', '白銀', '紫電', '翡翠', '夜桜', '星屑', '月影', '黎明',
    '黄昏', '深淵', '虚空', '白虎', '玄武', '朱雀', '青龍', '麒麟', '幻影',
    '劫火', '氷結', '雷霆', '聖光', '冥府', '竜骨', '天星', '無限',
  ];

  const SUFFIXES = ['', '・改', '・真', '・極', '・絶', '・神'];
  const RARITIES: Rarity[] = ['N', 'UC', 'R', 'SR', 'SSR', 'UR', 'LR', 'SEC', 'GOD', 'GOD+', 'EARTH', 'UNIVERSE', 'ULTIMATE', 'ETR', 'GXR', 'EX', 'INFINITY'];
  const ELEMENTS: ElementType[] = ['FIRE', 'WATER', 'THUNDER', 'ICE', 'DRAGON', 'HOLY', 'DARK', 'NONE'];

  const FORGE_POOL: Record<Rarity, { cost: number; mats: string[]; counts: [number, number] }> = {
    N: { cost: 40, mats: ['鉄鉱石のかけら', '小さな獣毛', '粗削りの牙'], counts: [1, 1] },
    UC: { cost: 120, mats: ['青銅の破片', '硬質な爪', '小さな魔石', '上質な毛皮'], counts: [1, 2] },
    R: { cost: 450, mats: ['鋼鉄の甲殻', '燃えさしの鱗', '清流の真珠', '帯電した針毛', '薄氷の結晶', '影纏いの翼膜'], counts: [2, 2] },
    SR: { cost: 1250, mats: ['ミスリル鉱塊', '紅蓮の炎袋', '激流の鱗片', '紫電の雷角', '霜牙の破片', '猛毒の嚢'], counts: [2, 3] },
    SSR: { cost: 3800, mats: ['飛竜の重殻', '飛竜の鋭翼爪', '獄炎の紅玉', '蒼雷の碧玉', '深海の蒼核', '白銀の聖羽'], counts: [3, 4] },
    UR: { cost: 10500, mats: ['アダマン鉄塊', '雷王の逆鱗', '氷帝の結晶心臓', '暗黒竜の邪眼', '古龍の硬骨', '王冠スライムの結晶'], counts: [3, 5] },
    LR: { cost: 28000, mats: ['オリハルコン原石', '古龍の血晶', '黒龍の邪殻'], counts: [4, 6] },
    SEC: { cost: 52000, mats: ['竜王の覇気晶', '星界の煌鱗', '神話の白金糸', 'オリハルコン原石'], counts: [5, 7] },
    GOD: { cost: 88000, mats: ['滅尽神の剛角', '聖龍の輝玉', '黒龍の邪殻', '竜王の覇気晶'], counts: [5, 8] },
    'GOD+': { cost: 135000, mats: ['終焉の星屑鉱', '原初神竜の逆鱗', '深淵の黒核', '聖龍の輝玉'], counts: [6, 9] },
    EARTH: { cost: 170000, mats: ['終焉の星屑鉱', '原初神竜の逆鱗', '蝕日の灰鱗'], counts: [6, 9] },
    UNIVERSE: { cost: 220000, mats: ['蝕日の灰鱗', '無限の嵐晶', 'クロノブレイクの欠片'], counts: [7, 10] },
    ULTIMATE: { cost: 280000, mats: ['無限の嵐晶', 'クロノブレイクの欠片', '創滅の竜血'], counts: [7, 11] },
    ETR: { cost: 310000, mats: ['無限の嵐晶', '蝕日の灰鱗', '創滅の竜血'], counts: [7, 11] },
    GXR: { cost: 335000, mats: ['無限の嵐晶', 'クロノブレイクの欠片', '星海の結晶'], counts: [8, 12] },
    EX: { cost: 350000, mats: ['無限の嵐晶', '蝕日の灰鱗', '創滅の竜血', 'アルティマヒドラの鱗'], counts: [8, 12] },
    INFINITY: { cost: 360000, mats: ['無限の嵐晶', '蝕日の灰鱗', 'クロノブレイクの欠片', '創滅の竜血', 'オメガクロニクルの聖核'], counts: [8, 12] },
    'INF+': { cost: 550000, mats: ['無限の嵐晶', '蝕日の灰鱗', 'オメガクロニクルの聖核'], counts: [10, 14] },
    SUSHI: { cost: 180000, mats: ['深海の蒼核', '清流の真珠', '王冠スライムの結晶', '無限の嵐晶'], counts: [3, 5] },
  };

  const usedNames = new Set(weapons.map(w => w.name));
  let idx = 0;

  while (weapons.length < 300) {
    const num = weapons.length;
    const wt = WEAPON_TYPES[idx % WEAPON_TYPES.length];
    const pref = PREFIXES[Math.floor(idx / WEAPON_TYPES.length) % PREFIXES.length];
    const suff = SUFFIXES[Math.floor(idx / (WEAPON_TYPES.length * PREFIXES.length)) % SUFFIXES.length];
    let candidateName = `${pref}${wt.typeName}${suff}`;
    if (usedNames.has(candidateName)) {
      candidateName = `${pref}${wt.typeName}・${num + 1}式`;
    }
    usedNames.add(candidateName);

    const rarityIdx = Math.min(RARITIES.length - 1, Math.floor((num / 299) * RARITIES.length));
    const rarity = RARITIES[rarityIdx];
    const isCraftable = num <= 240;
    const elem = ELEMENTS[idx % ELEMENTS.length];

    const tierBonus =
      rarity === 'INF+' ? 4800 :
      rarity === 'INFINITY' ? 2450 :
      rarity === 'EX' ? 2220 :
      rarity === 'GXR' ? 2020 :
      rarity === 'ETR' ? 1850 :
      rarity === 'ULTIMATE' ? 1680 :
      rarity === 'UNIVERSE' ? 1240 :
      rarity === 'EARTH' ? 910 :
      rarity === 'GOD+' ? 650 :
      rarity === 'GOD' ? 420 :
      rarity === 'SEC' ? 310 :
      rarity === 'LR' ? 230 :
      rarity === 'UR' ? 150 :
      rarity === 'SSR' ? 95 :
      rarity === 'SR' ? 55 :
      rarity === 'R' ? 28 :
      rarity === 'UC' ? 12 : 4;

    const atk = Math.floor(num * 2.2) + tierBonus;
    const spdBonus =
      wt.type === 'KUNAI' ? 22 :
      wt.type === 'DUAL_MAGIC' ? 20 :
      wt.type === 'DUAL_BLADES' ? 16 :
      wt.type === 'KATANA' ? 14 :
      wt.type === 'BOW' ? 10 :
      wt.type === 'MAGIC_SWORD' ? 8 :
      wt.type === 'AXE' ? -4 :
      wt.type === 'HAMMER' ? -3 : 3;
    const spd = Math.floor((idx % 16) * 2) + spdBonus;

    const pool = FORGE_POOL[rarity];
    const reqMats: Array<{ name: string; count: number }> = [];
    if (isCraftable) {
      const mCount = rarity === 'N' ? 1 : rarity === 'UC' || rarity === 'R' ? 2 : rarity === 'SR' || rarity === 'SSR' || rarity === 'UR' ? 3 : 4;
      const picked = new Set<string>();
      for (let k = 0; k < mCount && k < pool.mats.length; k++) {
        const matName = pool.mats[(num + k) % pool.mats.length];
        if (!picked.has(matName)) {
          picked.add(matName);
          reqMats.push({ name: matName, count: k === 0 ? pool.counts[1] : pool.counts[0] });
        }
      }
    }

    weapons.push({
      id: `w_gen_${num + 1}`,
      name: candidateName,
      type: wt.type,
      typeName: wt.typeName,
      rarity,
      level: 1,
      maxLevel: WEAPON_MAX_LEVEL,
      limitBreak: 0,
      atk,
      spd,
      element: elem,
      elementPower: elem === 'NONE' ? 0 : Math.floor(atk * 0.25),
      cost: isCraftable ? pool.cost + (num % 5) * Math.floor(pool.cost * 0.08) : 0,
      requiredMaterials: reqMats,
      description: `${pref}の剛材から研ぎ澄まされた細身の${wt.typeName}。`,
      iconSymbol: wt.icon,
      isCraftable,
      isGachaExclusive: !isCraftable,
    });

    idx++;
  }

  return weapons;
}

function ensure100HighTierWeapons(base: Weapon[]): Weapon[] {
  const out = [...base];
  const usedNames = new Set(out.map(w => w.name));
  const ELEMENTS: ElementType[] = ['FIRE', 'WATER', 'THUNDER', 'ICE', 'DRAGON', 'HOLY', 'DARK'];

  const TIER_SPECS: Array<{
    rarity: Rarity;
    baseAtk: number;
    atkStep: number;
    baseSpd: number;
    cost: number;
    mats: Array<{ name: string; count: number }>;
    prefixes: string[];
    cores: string[];
    titleLabel: string;
  }> = [
    {
      rarity: 'EARTH',
      baseAtk: 1320,
      atkStep: 6,
      baseSpd: 68,
      cost: 165000,
      mats: [{ name: '終焉の星屑鉱', count: 6 }, { name: '原初神竜の逆鱗', count: 5 }],
      prefixes: ['大地', 'ガイア', '翠岩', '地脈', '泰山', '大陸', '玄土', '星核', '剛脈', '山嶽'],
      cores: ['覇断', '創裂', '震壊', '霊峰', '崩山', '剛嶺', '磐石', '地轟', '翠牙', '太古'],
      titleLabel: 'EARTH',
    },
    {
      rarity: 'UNIVERSE',
      baseAtk: 1780,
      atkStep: 7,
      baseSpd: 108,
      cost: 215000,
      mats: [{ name: '蝕日の灰鱗', count: 7 }, { name: '無限の嵐晶', count: 6 }],
      prefixes: ['星雲', '銀河', '天体', '蒼穹', '星海', 'コズミック', '超新星', '流星', '天球', '星界'],
      cores: ['アストラル', 'ノヴァ', 'オリオン', 'ギャラクシー', 'パルサー', 'セレスティア', 'メテオ', 'ネビュラ', 'ソーラー', 'ルナ'],
      titleLabel: 'UNI',
    },
    {
      rarity: 'ULTIMATE',
      baseAtk: 2320,
      atkStep: 8,
      baseSpd: 158,
      cost: 275000,
      mats: [{ name: '無限の嵐晶', count: 8 }, { name: '創滅の竜血', count: 6 }],
      prefixes: ['究極', '絶極', '神極', '創極', '至高', 'アルティマ', '極天', '覇極', '終極', '天極'],
      cores: ['ジェネシス', 'アポカリプス', 'エターナル', 'オメガ', 'クロノス', 'ヴァルハラ', 'ゼニス', 'ゼウス', 'セラフィム', 'インペリアル'],
      titleLabel: 'ULT',
    },
  ];

  for (const spec of TIER_SPECS) {
    let existing = out.filter(w => w.rarity === spec.rarity).length;
    let i = 0;
    while (existing < 100) {
      const p = spec.prefixes[i % spec.prefixes.length];
      const c = spec.cores[Math.floor(i / spec.prefixes.length) % spec.cores.length];
      const wt = WEAPON_TYPES[(i * 3 + Math.floor(i / 10)) % WEAPON_TYPES.length];
      const elem = ELEMENTS[(i + spec.baseAtk) % ELEMENTS.length];
      let name = `${p}${c}の${wt.typeName}`;
      if (usedNames.has(name)) name = `${p}${c}・${wt.typeName}改${i + 1}`;
      usedNames.add(name);

      const atk = spec.baseAtk + (i % 45) * spec.atkStep;
      const spd = spec.baseSpd + (i % 25) * 2;
      const isCraftable = existing % 3 === 0;

      out.push({
        id: `w_tr_${spec.rarity.toLowerCase()}_${i + 1}`,
        name,
        type: wt.type,
        typeName: wt.typeName,
        rarity: spec.rarity,
        level: 1,
        maxLevel: WEAPON_MAX_LEVEL,
        limitBreak: 0,
        atk,
        spd,
        element: elem,
        elementPower: Math.floor(atk * 0.28),
        cost: isCraftable ? spec.cost + (i % 8) * 3500 : 0,
        requiredMaterials: isCraftable ? spec.mats : [],
        description: `【${spec.titleLabel}】${p}と${c}の力を宿した${wt.typeName}。`,
        iconSymbol: wt.icon,
        isCraftable,
        isGachaExclusive: !isCraftable,
      });

      existing++;
      i++;
    }
  }
  return out;
}

export const INF_PLUS_DUNGEON_500_WEAPON_ID = 'w_inf_plus_500f_omega';

const NEW_RARITY_WEAPONS: Weapon[] = [
  // Flagship INF+ weapon strictly obtainable at Infinite Dungeon Floor 500
  {
    id: INF_PLUS_DUNGEON_500_WEAPON_ID,
    name: '無限超越・オメガインフィニティ+',
    type: 'KATANA',
    typeName: '太刀',
    rarity: 'INF+',
    level: 1,
    maxLevel: WEAPON_MAX_LEVEL,
    limitBreak: 0,
    atk: 6800,
    spd: 260,
    element: 'DRAGON',
    elementPower: 1850,
    requiredMaterials: [],
    cost: 0,
    description: '【INF+ / 無限ダンジョン500階層制覇限定】特殊効果：最初のターンに自身のATKを2倍、相手の異常状態付与を10ターン無効化する。',
    iconSymbol: 'all_inclusive',
    isCraftable: false,
    isDungeonExclusive: true,
    isGachaExclusive: false,
  },
  // Additional ETR / GXR / EX weapons (craftable & gacha)
  ...Array.from({ length: 18 }, (_, i) => {
    const rarities: Rarity[] = ['ETR', 'GXR', 'EX'];
    const rarity = rarities[Math.floor(i / 6)];
    const wt = WEAPON_TYPES[(i * 2) % WEAPON_TYPES.length];
    const elems: ElementType[] = ['FIRE', 'WATER', 'THUNDER', 'ICE', 'DRAGON', 'HOLY', 'DARK'];
    const elem = elems[i % elems.length];
    const namesByTier: Record<string, string[]> = {
      ETR: ['永遠煌刃・エターナル', '時空断絶・クロノス', '不滅蒼牙・イモータル', '永劫覇剣・エオン', '恒久神槍・アイオーン', '無限回廊・インペラトル'],
      GXR: ['銀河星砕・ギャラクシア', '星雲滅光・ネビュラ', '超新星斬・スーパーノヴァ', '天の川龍・ミルキーウェイ', '星団雷戟・パルサー', '宇宙終焉・コズモブレイド'],
      EX: ['極外神剣・エクストラ', '次元超越・EXリミット', '限界突破・EXオメガ', '神域絶閃・EXゼニス', '創滅断界・EXアポカリプス', '覇道天穿・EXインフィニット'],
    };
    const baseAtk = rarity === 'EX' ? 3900 : rarity === 'GXR' ? 3350 : 2850;
    const baseSpd = rarity === 'EX' ? 210 : rarity === 'GXR' ? 185 : 165;
    const isCraftable = i % 2 === 0;
    return {
      id: `w_new_${rarity.toLowerCase()}_${(i % 6) + 1}`,
      name: `${namesByTier[rarity][i % 6]}・${wt.typeName}`,
      type: wt.type,
      typeName: wt.typeName,
      rarity,
      level: 1,
      maxLevel: WEAPON_MAX_LEVEL,
      limitBreak: 0,
      atk: baseAtk + (i % 6) * 140,
      spd: baseSpd + (i % 6) * 8,
      element: elem,
      elementPower: Math.floor((baseAtk + (i % 6) * 140) * 0.3),
      cost: isCraftable ? (rarity === 'EX' ? 360000 : rarity === 'GXR' ? 320000 : 285000) : 0,
      requiredMaterials: isCraftable
        ? [{ name: '無限の嵐晶', count: rarity === 'EX' ? 8 : 6 }, { name: '創滅の竜血', count: rarity === 'EX' ? 6 : 4 }]
        : [],
      description: `【${rarity}】${rarity === 'EX' ? 'INF直下のエクストラレア' : rarity === 'GXR' ? '銀河の輝きを宿すギャラクシーレア' : '永遠の力を秘めたエターナルレア'}の${wt.typeName}。`,
      iconSymbol: wt.icon,
      isCraftable,
      isGachaExclusive: !isCraftable,
    } as Weapon;
  }),
];

export const WEAPONS_DATABASE: Weapon[] = [...ensure100HighTierWeapons(generate300Weapons()), ...NEW_RARITY_WEAPONS];

