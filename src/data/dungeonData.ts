import { Armor, ElementType, Monster, Rarity, Skill, Weapon } from '../types/game';
import { OMEGA_CHRONICLE_BOSS, getMonsterSkills } from './monstersData';
import { WEAPONS_DATABASE } from './weaponsData';
import { ARMORS_DATABASE } from './armorsData';
import { ALL_SKILLS } from './skillsData';
import { FOOD_INGREDIENTS_100 } from './cookingData';

export const DUNGEON_MAX_FLOOR = 100;
export type DungeonMode = 'NORMAL' | 'URA' | 'DANGER' | 'INFINITE';

export const URA_STAT_MULTIPLIER = 5;
export const DANGER_STAT_MULTIPLIER = 12;

export interface DungeonFloorInfo {
  floor: number;
  mode: DungeonMode;
  zoneName: string;
  isBossFloor: boolean;
  isFinalBoss: boolean;
  rewardGold: number;
  rewardGems: number;
  rewardWeaponName?: string;
  enemyName: string;
  enemyRarity: Rarity;
  element: ElementType;
}

const ZONE_NAMES = [
  '試練の石廊',
  '蒼苔の地下水脈',
  '赤熱の熔岩回廊',
  '凍牙の氷晶窟',
  '紫電の嵐塔',
  '朽ちた古龍廟',
  '深淵の黒霧層',
  '星砕きの天界橋',
  '混沌の神魔回廊',
  '終焉蝕日の玉座',
];

const URA_ZONE_NAMES = [
  '裏・漆黒の石廊',
  '裏・絶望の地下水脈',
  '裏・煉獄の熔岩回廊',
  '裏・絶対零度の氷晶窟',
  '裏・天罰の嵐塔',
  '裏・禁忌の古龍廟',
  '裏・虚無の黒霧層',
  '裏・星滅の天界橋',
  '裏・創壊の神魔回廊',
  '裏・終焉極日の玉座',
];

const DANGER_ZONE_NAMES = [
  '危険・煉獄前哨層',
  '危険・絶命の冥水廊',
  '危険・焦熱神殺窟',
  '危険・極寒虚無界',
  '危険・紫電天災塔',
  '危険・破滅古龍墓',
  '危険・混沌終末回廊',
  '危険・星喰らいの橋',
  '危険・神魔絶滅域',
  '危険・終焉覇竜の絶対玉座',
];

const INFINITE_ZONE_NAMES = [
  '無限・境界の星廊',
  '無限・蒼穹の海溝',
  '無限・紅蓮の創星炉',
  '無限・絶対零点の虚空',
  '無限・銀河雷嵐域',
  '無限・万象古龍の墓標',
  '無限・事象の地平線',
  '無限・多次元の神殿橋',
  '無限・終極神魔の渦',
  '無限・永遠輪廻の深淵',
];

const NORMAL_NAMES = [
  '魔塔スライム', '地下ゴブリン兵', '迷宮リザード', '岩窟ゴーレム', '影翼ワイバーン',
  '氷狼フェンリル', '雷角キリン獣', '深海サーペント', '黒鎧ガーディアン', '虚空ドレイク',
];

const BOSS_NAMES: Record<number, { name: string; title: string; species: string; element: ElementType; icon: string }> = {
  10: { name: '階層主・剛岩ゴーレム王', title: '10F守護者', species: '物質系', element: 'NONE', icon: 'shield' },
  20: { name: '階層主・蒼海リヴァイア', title: '20F守護者', species: '海竜種', element: 'WATER', icon: 'tsunami' },
  30: { name: '階層主・紅蓮炎翼レウス', title: '30F守護者', species: '飛竜種', element: 'FIRE', icon: 'local_fire_department' },
  40: { name: '階層主・白銀氷獄ガルルガ', title: '40F守護者', species: '鳥竜種', element: 'ICE', icon: 'ac_unit' },
  50: { name: '階層主・紫電神狼オウガ', title: '50F守護者', species: '牙竜種', element: 'THUNDER', icon: 'bolt' },
  60: { name: '階層主・冥府黒騎士ドラゴン', title: '60F守護者', species: 'ドラゴン系', element: 'DARK', icon: 'auto_awesome' },
  70: { name: '階層主・天聖輝龍セラフ', title: '70F守護者', species: '古龍種', element: 'HOLY', icon: 'wb_sunny' },
  80: { name: '階層主・滅尽覇王バハムート', title: '80F守護者', species: '古龍種', element: 'DRAGON', icon: 'local_fire_department' },
  90: { name: '階層主・創世断罪ゼノ', title: '90F守護者', species: '古龍種', element: 'HOLY', icon: 'brightness_7' },
};

const INFINITE_BOSS_NAMES = [
  { name: '無限主・ガイアクロノス', species: '古龍種', element: 'NONE' as ElementType, icon: 'public' },
  { name: '無限主・星海リヴァイアサン', species: '海竜種', element: 'WATER' as ElementType, icon: 'tsunami' },
  { name: '無限主・ノヴァバハムート', species: '古龍種', element: 'FIRE' as ElementType, icon: 'flare' },
  { name: '無限主・零度セラフィム', species: '星霊系', element: 'ICE' as ElementType, icon: 'ac_unit' },
  { name: '無限主・アストラルライジン', species: '牙竜種', element: 'THUNDER' as ElementType, icon: 'bolt' },
  { name: '無限主・黒星ウロボロス', species: '暗黒竜種', element: 'DARK' as ElementType, icon: 'cyclone' },
  { name: '無限主・天極オメガゼウス', species: '星霊系', element: 'HOLY' as ElementType, icon: 'auto_awesome' },
  { name: '無限主・終極竜帝アルティマ', species: '古龍種', element: 'DRAGON' as ElementType, icon: 'whatshot' },
];

const ELEMENTS: ElementType[] = ['NONE', 'WATER', 'FIRE', 'ICE', 'THUNDER', 'DARK', 'HOLY', 'DRAGON'];

function floorToRarity(floor: number, isBoss: boolean, mode: DungeonMode): Rarity {
  if (mode === 'INFINITE') {
    if (floor >= 140) return 'INFINITY';
    if (floor >= 115) return 'ULTIMATE';
    if (floor >= 95) return 'UNIVERSE';
    if (floor >= 78 || (isBoss && floor >= 70)) return 'EARTH';
    if (floor >= 65) return 'GOD+';
    if (floor >= 52) return 'GOD';
    if (floor >= 40) return 'SEC';
    if (floor >= 30) return 'LR';
    if (floor >= 22) return 'UR';
    if (floor >= 15) return 'SSR';
    if (floor >= 9) return 'SR';
    if (floor >= 5) return 'R';
    if (floor >= 3) return 'UC';
    return 'N';
  }
  if (mode === 'DANGER') {
    if (floor >= 85 || (isBoss && floor >= 70)) return 'INFINITY';
    if (floor >= 65) return 'ULTIMATE';
    if (floor >= 45) return 'UNIVERSE';
    if (floor >= 25) return 'EARTH';
    return 'GOD+';
  }
  if (mode === 'URA') {
    if (floor >= 80 || (isBoss && floor >= 60)) return 'INFINITY';
    if (floor >= 60) return 'GOD+';
    if (floor >= 40) return 'GOD';
    if (floor >= 25) return 'SEC';
    if (floor >= 10) return 'LR';
    return 'UR';
  }
  if (floor >= 100) return 'INFINITY';
  if (floor >= 90 || (isBoss && floor >= 80)) return 'GOD+';
  if (floor >= 75 || (isBoss && floor >= 60)) return 'GOD';
  if (floor >= 60) return 'SEC';
  if (floor >= 45) return 'LR';
  if (floor >= 32) return 'UR';
  if (floor >= 22) return 'SSR';
  if (floor >= 13) return 'SR';
  if (floor >= 6) return 'R';
  if (floor >= 3) return 'UC';
  return 'N';
}

export function getDungeonFloorInfo(floor: number, mode: DungeonMode = 'NORMAL'): DungeonFloorInfo {
  const isInfinite = mode === 'INFINITE';
  const clamped = isInfinite
    ? Math.max(1, Math.floor(floor))
    : Math.max(1, Math.min(DUNGEON_MAX_FLOOR, Math.floor(floor)));
  const zoneIdx = Math.floor((clamped - 1) / 10) % 10;
  const isBossFloor = clamped % 10 === 0;
  const isFinalBoss = !isInfinite && clamped === 100;
  const rarity = floorToRarity(clamped, isBossFloor, mode);
  const bossMeta = BOSS_NAMES[clamped];
  const isUra = mode === 'URA';
  const isDanger = mode === 'DANGER';
  const rewardMult = isInfinite ? 4 : isDanger ? 6 : isUra ? 3 : 1;

  if (isInfinite) {
    const infBoss = INFINITE_BOSS_NAMES[(Math.floor(clamped / 10) - 1) % INFINITE_BOSS_NAMES.length] || INFINITE_BOSS_NAMES[0];
    const rewardGold = Math.round((isBossFloor ? 6500 * clamped : 800 + clamped * 420) * (1 + clamped * 0.008));
    const rewardGems = Math.round(isBossFloor ? 260 + clamped * 8 : 55 + Math.floor(clamped * 2.5));
    return {
      floor: clamped,
      mode,
      zoneName: `${INFINITE_ZONE_NAMES[zoneIdx]}（深度${Math.floor((clamped - 1) / 100) + 1}）`,
      isBossFloor,
      isFinalBoss: false,
      rewardGold,
      rewardGems,
      enemyName: isBossFloor ? `【無限${clamped}F】${infBoss.name}` : `【無限${clamped}F】${NORMAL_NAMES[(clamped - 1) % NORMAL_NAMES.length]}`,
      enemyRarity: rarity,
      element: isBossFloor ? infBoss.element : ELEMENTS[clamped % ELEMENTS.length],
    };
  }

  const rewardGold = (isFinalBoss
    ? 200000
    : isBossFloor
    ? 1200 * clamped
    : 120 + clamped * 110) * rewardMult;

  const rewardGems = (isFinalBoss
    ? 5000
    : isBossFloor
    ? 80 + clamped * 6
    : 20 + Math.floor(clamped / 2) * 3) * rewardMult;

  const baseName = isFinalBoss
    ? OMEGA_CHRONICLE_BOSS.name
    : bossMeta
    ? bossMeta.name
    : `${clamped}層・${NORMAL_NAMES[(clamped - 1) % NORMAL_NAMES.length]}`;

  return {
    floor: clamped,
    mode,
    zoneName: (isDanger ? DANGER_ZONE_NAMES[zoneIdx] : isUra ? URA_ZONE_NAMES[zoneIdx] : ZONE_NAMES[zoneIdx]) || '試練の迷宮',
    isBossFloor,
    isFinalBoss,
    rewardGold,
    rewardGems,
    rewardWeaponName: isFinalBoss
      ? (isDanger ? undefined : isUra ? '6ちゃんソード' : '魔の双剣・テンペスト')
      : undefined,
    enemyName: isDanger
      ? (isFinalBoss ? `【危険・超強化】${OMEGA_CHRONICLE_BOSS.name}` : `【危険】${baseName}`)
      : isUra
      ? `【裏】${baseName}`
      : baseName,
    enemyRarity: rarity,
    element: isFinalBoss ? 'DRAGON' : bossMeta ? bossMeta.element : ELEMENTS[clamped % ELEMENTS.length],
  };
}

export function generateDungeonFloorMonster(floor: number, mode: DungeonMode = 'NORMAL'): Monster {
  const isInfinite = mode === 'INFINITE';
  const clamped = isInfinite
    ? Math.max(1, Math.floor(floor))
    : Math.max(1, Math.min(DUNGEON_MAX_FLOOR, Math.floor(floor)));
  const isUra = mode === 'URA';
  const isDanger = mode === 'DANGER';
  const mult = isDanger ? DANGER_STAT_MULTIPLIER : isUra ? URA_STAT_MULTIPLIER : 1;

  if (isInfinite) {
    const info = getDungeonFloorInfo(clamped, 'INFINITE');
    const isBoss = info.isBossFloor;
    const infBoss = INFINITE_BOSS_NAMES[(Math.floor(clamped / 10) - 1) % INFINITE_BOSS_NAMES.length] || INFINITE_BOSS_NAMES[0];
    // Start as gentle as Normal Dungeon 1F, ramping smoothly into endgame tiers
    const scale = Math.pow(1.068, clamped);
    const bossMult = isBoss ? 2.4 : 1.0;
    const hp = Math.max(45, Math.floor((52 + clamped * 72) * (scale * 0.48 + 0.62) * bossMult));
    const atk = Math.max(10, Math.floor((10 + clamped * 11.4) * Math.pow(1.031, clamped) * (isBoss ? 1.42 : 1.0)));
    const def = Math.max(10, Math.floor((14 + clamped * 12.2) * Math.pow(1.032, clamped) * (isBoss ? 1.38 : 1.0)));
    const spd = Math.max(4, Math.floor((6 + clamped * 4.0) * (isBoss ? 1.18 : 1.0)));

    return {
      id: `infinite_dungeon_f${clamped}`,
      name: info.enemyName,
      title: `無限ダンジョン ∞${clamped}F · ${info.zoneName}`,
      species: isBoss ? infBoss.species : '無限魔種',
      element: info.element,
      rarity: info.enemyRarity,
      level: clamped,
      exp: 0,
      maxExp: 100 * clamped,
      hp,
      maxHp: hp,
      mp: 300 + clamped * 20,
      maxMp: 300 + clamped * 20,
      atk,
      def,
      spd,
      friendship: 0,
      iconSymbol: isBoss ? infBoss.icon : 'all_inclusive',
      scoutRate: 1,
      skills: getMonsterSkills(isBoss ? infBoss.species : 'ドラゴン系', info.element, info.enemyRarity),
      parts: [
        {
          id: `p_infdg_${clamped}_1`,
          name: isBoss ? '無限の覇核' : '星界核',
          hp: Math.floor(hp * 0.28),
          maxHp: Math.floor(hp * 0.28),
          broken: false,
          dropReward: { name: clamped % 50 === 0 ? '無限の嵐晶' : '創世の結晶', count: isBoss ? 2 : 1 },
        },
      ],
      carveRewards: [
        { name: isBoss ? '無限の嵐晶' : '星海の結晶', chance: 0.72, count: isBoss ? 2 : 1 },
        { name: '虚空の結晶', chance: 0.48, count: 1 },
        { name: '竜晶のかけら', chance: 1, count: Math.min(20, 3 + Math.floor(clamped / 15)) },
      ],
    };
  }

  // 100F Final Boss: 終焉覇竜・オメガクロニクル (裏100Fは5倍、危険100Fは超強化版!)
  if (clamped === 100) {
    if (isDanger) {
      return {
        ...OMEGA_CHRONICLE_BOSS,
        id: 'danger_dungeon_f100_omega_chronicle',
        name: `【危険・超強化】${OMEGA_CHRONICLE_BOSS.name}`,
        title: '危険ダンジョン 100F 絶対終焉・全デバフ降臨（超強化）',
        level: 300,
        maxHp: 5_000_000,
        hp: 5_000_000,
        atk: 17_500,
        def: 5_000,
        spd: 2_100,
        parts: OMEGA_CHRONICLE_BOSS.parts?.map(p => ({
          ...p,
          maxHp: p.maxHp * 18,
          hp: p.maxHp * 18,
          broken: false,
        })),
      };
    }
    return {
      ...OMEGA_CHRONICLE_BOSS,
      id: isUra ? 'ura_dungeon_f100_omega_chronicle' : OMEGA_CHRONICLE_BOSS.id,
      name: isUra ? `【裏】${OMEGA_CHRONICLE_BOSS.name}` : OMEGA_CHRONICLE_BOSS.name,
      title: isUra ? '裏ダンジョン 裏100F 最凶覇竜（通常5倍）' : '深淵百層迷宮 100F 終焉覇竜',
      maxHp: OMEGA_CHRONICLE_BOSS.maxHp * mult,
      hp: OMEGA_CHRONICLE_BOSS.maxHp * mult,
      atk: Math.round(OMEGA_CHRONICLE_BOSS.atk * mult * 1.45),
      def: OMEGA_CHRONICLE_BOSS.def * mult,
      spd: OMEGA_CHRONICLE_BOSS.spd * mult,
      parts: OMEGA_CHRONICLE_BOSS.parts?.map(p => ({
        ...p,
        maxHp: p.maxHp * mult,
        hp: p.maxHp * mult,
        broken: false,
      })),
    };
  }

  const info = getDungeonFloorInfo(clamped, mode);
  const bossMeta = BOSS_NAMES[clamped];
  const isBoss = info.isBossFloor;

  // Exponentially escalating stats across floors 1 -> 99 (strengthened enemy ATK!)
  const scale = Math.pow(1.072, clamped);
  const bossMult = isBoss ? 2.6 : 1.0;

  const hp = isDanger
    ? Math.max(80000, Math.floor((60000 + clamped * 16000) * (1 + clamped * 0.032) * (isBoss ? 2.4 : 1.0)))
    : Math.max(45, Math.floor((55 + clamped * 76) * (scale * 0.52 + 0.65) * bossMult)) * mult;
  const atk = isDanger
    ? Math.max(1400, Math.floor((1400 + clamped * 98) * (isBoss ? 1.48 : 1.0)))
    : Math.max(11, Math.floor((11 + clamped * 12.2) * Math.pow(1.033, clamped) * (isBoss ? 1.48 : 1.0))) * mult;
  const def = isDanger
    ? Math.max(1200, Math.floor((1200 + clamped * 32) * (isBoss ? 1.25 : 1.0)))
    : Math.max(12, Math.floor((16 + clamped * 13.5) * Math.pow(1.034, clamped) * (isBoss ? 1.45 : 1.0))) * mult;
  const spd = Math.max(4, Math.floor((6 + clamped * 4.2) * (isBoss ? 1.2 : 1.0))) * (isDanger ? 4 : mult);

  return {
    id: isDanger ? `danger_dungeon_f${clamped}` : isUra ? `ura_dungeon_f${clamped}` : `dungeon_f${clamped}`,
    name: info.enemyName,
    title: isDanger
      ? `危険ダンジョン 危${clamped}F（1F〜GOD+） · ${info.zoneName}`
      : isUra
      ? `裏ダンジョン 裏${clamped}F（敵5倍） · ${info.zoneName}`
      : (isBoss ? `深淵百層迷宮 ${clamped}F 階層ボス` : `深淵百層迷宮 ${clamped}F · ${info.zoneName}`),
    species: bossMeta ? bossMeta.species : '迷宮魔種',
    element: info.element,
    rarity: info.enemyRarity,
    level: isDanger ? clamped + 200 : isUra ? clamped + 100 : clamped,
    exp: 0,
    maxExp: 100 * clamped * (isDanger ? 6 : isUra ? 3 : 1),
    hp,
    maxHp: hp,
    mp: (30 + clamped * 12) * (isDanger ? 6 : isUra ? 3 : 1),
    maxMp: (30 + clamped * 12) * (isDanger ? 6 : isUra ? 3 : 1),
    atk,
    def,
    spd,
    friendship: 0,
    iconSymbol: bossMeta ? bossMeta.icon : 'swords',
    scoutRate: isDanger ? 1 : isUra ? Math.max(2, 15 - Math.floor(clamped / 10)) : (isBoss ? 8 : Math.max(5, 45 - Math.floor(clamped / 3))),
    skills: getMonsterSkills(bossMeta ? bossMeta.species : 'ドラゴン系', info.element, info.enemyRarity),
    parts: [
      {
        id: `p_${isDanger ? 'ddg' : isUra ? 'udg' : 'dg'}_${clamped}_1`,
        name: isDanger ? '危険領域の絶核' : isUra ? '裏迷宮の覇核' : (isBoss ? '階層主の王角' : '魔核'),
        hp: Math.floor(hp * 0.3),
        maxHp: Math.floor(hp * 0.3),
        broken: false,
        dropReward: { name: isDanger ? `危険${clamped}層の滅証` : isUra ? `裏${clamped}層の禁忌証` : (isBoss ? `${clamped}層の覇証` : '迷宮の魔石'), count: 1 },
      },
    ],
    carveRewards: [
      { name: isDanger ? `危険${clamped}層の神核` : isUra ? `裏${clamped}層の絶核` : (isBoss ? `${clamped}層の神核` : '迷宮の鱗片'), chance: 0.9, count: isBoss ? 3 : 1 },
      { name: '竜晶のかけら', chance: isDanger ? 1 : isUra ? 0.9 : 0.55, count: isDanger ? 5 : isUra ? 3 : 1 },
    ],
  };
}

export interface DungeonMilestoneReward {
  mode: DungeonMode;
  startFloor: number;
  endFloor: number;
  bonusGold: number;
  bonusGems: number;
  bonusItems: Array<{ id: string; name: string; count: number; description: string; type: 'TICKET' | 'HEAL' | 'MATERIAL' }>;
  bonusWeapon?: Weapon;
  bonusArmor?: Armor;
  bonusSkill?: Skill;
  summaryLabel: string;
}

function getMilestoneRarityPool(endFloor: number, mode: DungeonMode): Rarity[] {
  if (mode === 'INFINITE') {
    return ['EARTH', 'UNIVERSE', 'ULTIMATE', 'INFINITY'];
  }
  if (mode === 'DANGER') {
    return ['GOD', 'GOD+', 'EARTH', 'UNIVERSE', 'ULTIMATE', 'INFINITY'];
  }
  if (mode === 'URA') {
    if (endFloor >= 80) return ['SEC', 'GOD', 'GOD+', 'INFINITY'];
    if (endFloor >= 50) return ['LR', 'SEC', 'GOD', 'GOD+'];
    if (endFloor >= 30) return ['UR', 'LR', 'SEC', 'GOD'];
    return ['SSR', 'UR', 'LR', 'SEC'];
  }
  if (endFloor >= 90) return ['LR', 'SEC', 'GOD', 'GOD+'];
  if (endFloor >= 70) return ['UR', 'LR', 'SEC', 'GOD'];
  if (endFloor >= 50) return ['SSR', 'UR', 'LR', 'SEC'];
  if (endFloor >= 30) return ['SR', 'SSR', 'UR', 'LR'];
  if (endFloor >= 20) return ['R', 'SR', 'SSR', 'UR'];
  return ['UC', 'R', 'SR', 'SSR'];
}

export function rollDungeonMilestoneReward(
  startFloor: number,
  endFloor: number,
  mode: DungeonMode
): DungeonMilestoneReward {
  const isUra = mode === 'URA';
  const isDanger = mode === 'DANGER';
  const isInfinite = mode === 'INFINITE';
  const mult = isInfinite ? 4 + Math.floor(endFloor / 40) : isDanger ? 5 : isUra ? 3 : 1;
  const tier = Math.max(1, Math.ceil(endFloor / 10));

  const goldRoll = 0.9 + Math.random() * 0.25;
  const gemRoll = 0.85 + Math.random() * 0.6;
  const bonusGold = Math.round(15000 * goldRoll * (isInfinite ? 2.2 + endFloor * 0.015 : isDanger ? 2.5 : isUra ? 1.5 : 1));
  const bonusGems = Math.round((120 + tier * 95) * gemRoll * mult);

  const bonusItems: DungeonMilestoneReward['bonusItems'] = [];
  const rollTicket = Math.random() < (isUra || isInfinite ? 0.82 : 0.55);
  if (rollTicket) {
    bonusItems.push({
      id: 'ticket_gacha',
      name: '召喚チケット',
      count: isInfinite ? 3 : isUra ? 2 : 1,
      type: 'TICKET',
      description: '秘宝召喚（ガチャ）を1回引ける特別なチケット。',
    });
  } else {
    bonusItems.push({
      id: 'item_elixir',
      name: '秘薬エリクサー',
      count: isInfinite ? 4 : isUra ? 3 : 2,
      type: 'HEAL',
      description: 'HP・MPを大きく回復する希少な秘薬。',
    });
  }

  const ingPool = FOOD_INGREDIENTS_100.filter(f =>
    isUra || isInfinite
      ? ['R', 'SR', 'SSR', 'UR', 'LR', 'SEC', 'GOD', 'GOD+', 'EARTH', 'UNIVERSE', 'ULTIMATE', 'INFINITY'].includes(f.rarity)
      : tier >= 5
      ? ['UC', 'R', 'SR', 'SSR', 'UR', 'LR'].includes(f.rarity)
      : ['N', 'UC', 'R', 'SR'].includes(f.rarity)
  );
  if (ingPool.length > 0) {
    const ing = ingPool[Math.floor(Math.random() * ingPool.length)];
    bonusItems.push({
      id: `food_${ing.id}`,
      name: ing.name,
      count: isUra || isInfinite ? 3 : 2,
      type: 'MATERIAL',
      description: `${ing.description}（迷宮10階層突破ランダム報酬）`,
    });
  }

  const rarityPool = getMilestoneRarityPool(endFloor, mode);
  const targetRarity = rarityPool[Math.floor(Math.random() * rarityPool.length)];
  const gearRoll = Math.random();
  let bonusWeapon: Weapon | undefined;
  let bonusArmor: Armor | undefined;
  let bonusSkill: Skill | undefined;
  let summaryLabel = '黄金＆竜晶石宝箱';

  // NOTE: 寿司ソード is strictly exclusive to the limited Year-End Gacha (0.001%).
  if (gearRoll < 0.36) {
    const pool = WEAPONS_DATABASE.filter(
      w => !w.isDungeonExclusive && !w.isNewYearExclusive && w.id !== 'w_sushi_sword' && w.rarity === targetRarity
    );
    const chosen =
      pool.length > 0
        ? pool[Math.floor(Math.random() * pool.length)]
        : WEAPONS_DATABASE.find(w => !w.isDungeonExclusive && !w.isNewYearExclusive && w.id !== 'w_sushi_sword' && w.rarity === 'SR');
    if (chosen) {
      bonusWeapon = { ...chosen, id: `${chosen.id}_ms_${Date.now()}_${Math.random().toString(36).slice(2, 6)}` };
      summaryLabel = `武器「${chosen.name}」`;
    }
  } else if (gearRoll < 0.68) {
    const pool = ARMORS_DATABASE.filter(a => a.rarity === targetRarity);
    const chosen = pool.length > 0 ? pool[Math.floor(Math.random() * pool.length)] : ARMORS_DATABASE.find(a => a.rarity === 'SR');
    if (chosen) {
      bonusArmor = { ...chosen, id: `${chosen.id}_ms_${Date.now()}_${Math.random().toString(36).slice(2, 6)}` };
      summaryLabel = `防具「${chosen.name}」`;
    }
  } else if (gearRoll < 0.92) {
    const pool = ALL_SKILLS.filter(s => s.rarity === targetRarity);
    const chosen = pool.length > 0 ? pool[Math.floor(Math.random() * pool.length)] : ALL_SKILLS[0];
    if (chosen) {
      bonusSkill = { ...chosen, id: `${chosen.id}_ms_${Date.now()}_${Math.random().toString(36).slice(2, 6)}` };
      summaryLabel = `スキル「${chosen.name}」`;
    }
  }

  return {
    mode,
    startFloor,
    endFloor,
    bonusGold,
    bonusGems,
    bonusItems,
    bonusWeapon,
    bonusArmor,
    bonusSkill,
    summaryLabel,
  };
}

