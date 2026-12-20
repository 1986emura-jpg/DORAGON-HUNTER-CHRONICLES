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

export const STARTER_WEAPON: Weapon = {
  id: 'w_starter_stick',
  name: '木の棒',
  type: 'STICK',
  typeName: '棒',
  rarity: 'N',
  level: 1,
  maxLevel: 10,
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
    { name: '虚空神刀・無窮', type: 'KATANA', rarity: 'INFINITY', atk: 1888, spd: 260, elem: 'DARK', isGachaExclusive: true, description: '無限の次元を断ち切る極細の神刀。一閃で空間ごと斬り裂き、常時会心が極まる究極の一振り。' },
    { name: '創滅双魔剣・無限回廊', type: 'DUAL_MAGIC', rarity: 'INFINITY', atk: 1777, spd: 320, elem: 'DRAGON', isGachaExclusive: true, description: '創世と終焉の魔力を宿した対の細身魔剣。双剣の魔剣として無限の連撃を叩き込む。' },
    { name: '神界流星槍・インフィニティ', type: 'LANCE', rarity: 'INFINITY', atk: 1690, spd: 240, elem: 'HOLY', isGachaExclusive: true, description: '星の軌道を貫く無限の聖槍。あらゆる防御を無力化する。' },

    // GOD+
    { name: '創世神剣 ジーヴァ・オリハルコン', type: 'SWORD_SHIELD', rarity: 'GOD+', atk: 999, spd: 150, elem: 'HOLY', isGachaExclusive: true, description: '全知全能の創世神が鍛えし至高の神剣。通常攻撃が敵の装甲を無視して大破壊をもたらす。' },
    { name: '終焉破滅大剣 アポカリプス', type: 'GREATSWORD', rarity: 'GOD+', atk: 1050, spd: 80, elem: 'DRAGON', isGachaExclusive: true, description: '星を喰らう終焉古龍の角から削られた最大最強の大剣。一撃で山河を消滅させる。' },
    { name: '神断妖刀・天叢雲', type: 'KATANA', rarity: 'GOD+', atk: 1020, spd: 195, elem: 'THUNDER', isGachaExclusive: true, description: '神話の雷を纏う細身の霊刀。抜き打ちの一閃が光速で敵を貫く。' },
    { name: '深淵双魔剣・エクリプス', type: 'DUAL_MAGIC', rarity: 'GOD+', atk: 960, spd: 230, elem: 'DARK', isGachaExclusive: true, description: '闇と星光を宿す双剣の魔剣。魔力斬撃が絶え間なく敵を削る。' },

    // GOD
    { name: '聖剣 ロトの剣・真打', type: 'SWORD_SHIELD', rarity: 'GOD', atk: 680, spd: 90, elem: 'HOLY', isGachaExclusive: true, description: '天界の光を完全解放した伝説の大勇者の剣。' },
    { name: '天空の神剣', type: 'SWORD_SHIELD', rarity: 'GOD', atk: 660, spd: 95, elem: 'HOLY', isGachaExclusive: true, description: 'マスタードラゴンの神気を宿した至高剣。' },
    { name: '黒龍大剣 ミラアンセス【神威】', type: 'GREATSWORD', rarity: 'GOD', atk: 720, spd: 50, elem: 'DRAGON', isGachaExclusive: true, description: '禁忌の黒龍の邪眼と角を錬成した破壊神の大剣。' },
    { name: '真・王牙双刃【天照雷神・極】', type: 'DUAL_BLADES', rarity: 'GOD', atk: 620, spd: 180, elem: 'THUNDER', isGachaExclusive: true, description: '極限の帯電放電を放つ神速の双剣。' },
    { name: '魔剣・グラム絶', type: 'MAGIC_SWORD', rarity: 'GOD', atk: 710, spd: 120, elem: 'DARK', isGachaExclusive: true, description: '竜殺しの魔力を極限まで圧縮した漆黒の細身魔剣。' },
    { name: '閃影クナイ・月読', type: 'KUNAI', rarity: 'GOD', atk: 590, spd: 240, elem: 'ICE', isGachaExclusive: true, description: '影すら縫う忍者の究極クナイ。' },
    { name: '覇王戦斧・ギガント', type: 'AXE', rarity: 'GOD', atk: 760, spd: 45, elem: 'FIRE', isGachaExclusive: true, description: '一振りで大地を割る灼熱の巨斧。' },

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

  SPECIAL_WEAPONS.forEach((spec, idx) => {
    const wt = WEAPON_TYPES.find(w => w.type === spec.type) || WEAPON_TYPES[1];
    weapons.push({
      id: `w_spec_${idx + 1}`,
      name: spec.name,
      type: spec.type,
      typeName: wt.typeName,
      rarity: spec.rarity,
      level: 1,
      maxLevel: spec.rarity === 'INFINITY' ? 50 : spec.rarity.includes('GOD') ? 30 : 20,
      limitBreak: 0,
      atk: spec.atk,
      spd: spec.spd,
      element: spec.elem,
      elementPower: spec.elem === 'NONE' ? 0 : Math.floor(spec.atk * 0.3),
      cost: spec.isCraftable ? 150 + idx * 50 : 0,
      requiredMaterials: spec.isCraftable ? [{ name: '小さな獣毛', count: 2 }] : [],
      description: spec.description || '',
      iconSymbol: wt.icon,
      isCraftable: spec.isCraftable || false,
      isGachaExclusive: spec.isGachaExclusive || false,
    });
  });

  // Procedurally generate the rest to reach EXACTLY 300 unique weapons (+200 expansion)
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
    const isCraftable = num <= 200;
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

    weapons.push({
      id: `w_gen_${num + 1}`,
      name: candidateName,
      type: wt.type,
      typeName: wt.typeName,
      rarity,
      level: 1,
      maxLevel: rarity === 'INFINITY' ? 50 : rarity.includes('GOD') ? 30 : 20,
      limitBreak: 0,
      atk,
      spd,
      element: elem,
      elementPower: elem === 'NONE' ? 0 : Math.floor(atk * 0.25),
      cost: isCraftable ? 250 + num * 25 : 0,
      requiredMaterials: isCraftable
        ? [
            { name: `${pref}の鱗`, count: 2 + (num % 3) },
            { name: `${pref}の甲殻`, count: 1 + (num % 2) },
          ]
        : [],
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
