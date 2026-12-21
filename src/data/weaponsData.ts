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
  INFINITY: 150.0,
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
    // INFINITY (INF) — Supreme pinnacle tier
    { name: '6ちゃんソード', type: 'LONGSWORD', rarity: 'INFINITY', atk: 5000, spd: 666, elem: 'DRAGON', isDungeonExclusive: true, isCraftable: false, description: '裏ダンジョン最深部「裏100F」を制した者のみが手にする究極の覇王剣。紅蓮と蒼雷の竜紋を宿し、一振りで次元ごと両断する絶対の刃（ATK 5000）。' },
    { name: '魔の双剣・テンペスト', type: 'DUAL_MAGIC', rarity: 'INFINITY', atk: 1950, spd: 350, elem: 'THUNDER', isGachaExclusive: true, description: '嵐と魔雷を自在に操る禁忌の双魔剣。通常の双剣とは隔絶した旋風の魔刃が、あらゆる敵を瞬時に斬り刻む。' },
    { name: '虚空神刀・無窮', type: 'KATANA', rarity: 'INFINITY', atk: 1888, spd: 260, elem: 'DARK', isGachaExclusive: true, description: '無限の次元を断ち切る極細の神刀。一閃で空間ごと斬り裂き、常時会心が極まる究極の一振り。' },
    { name: '創滅双魔剣・無限回廊', type: 'DUAL_MAGIC', rarity: 'INFINITY', atk: 1777, spd: 320, elem: 'DRAGON', isGachaExclusive: true, description: '創世と終焉の魔力を宿した対の細身魔剣。双剣の魔剣として無限の連撃を叩き込む。' },
    { name: '神界流星槍・インフィニティ', type: 'LANCE', rarity: 'INFINITY', atk: 1690, spd: 240, elem: 'HOLY', isGachaExclusive: true, description: '星の軌道を貫く無限の聖槍。あらゆる防御を無力化する。' },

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
      id: `w_spec_${idx + 1}`,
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
      isCraftable: Boolean(spec.isCraftable && !spec.isGachaExclusive && !spec.isDungeonExclusive),
      isGachaExclusive: spec.isGachaExclusive || false,
      isDungeonExclusive: spec.isDungeonExclusive || false,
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
  const RARITIES: Rarity[] = ['N', 'UC', 'R', 'SR', 'SSR', 'UR', 'LR', 'SEC', 'GOD', 'GOD+', 'INFINITY'];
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
    INFINITY: { cost: 210000, mats: ['無限の嵐晶', '蝕日の灰鱗', 'クロノブレイクの欠片', '創滅の竜血', 'オメガクロニクルの聖核'], counts: [6, 10] },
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
      rarity === 'INFINITY' ? 1150 :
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

export const WEAPONS_DATABASE: Weapon[] = generate300Weapons();
