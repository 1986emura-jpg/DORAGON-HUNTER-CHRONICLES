import { ElementType, Monster, Rarity } from '../types/game';
import { OMEGA_CHRONICLE_BOSS, getMonsterSkills } from './monstersData';

export const DUNGEON_MAX_FLOOR = 100;

export interface DungeonFloorInfo {
  floor: number;
  zoneName: string;
  isBossFloor: boolean;
  isFinalBoss: boolean;
  rewardGold: number;
  rewardGems: number;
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

const ELEMENTS: ElementType[] = ['NONE', 'WATER', 'FIRE', 'ICE', 'THUNDER', 'DARK', 'HOLY', 'DRAGON'];

function floorToRarity(floor: number, isBoss: boolean): Rarity {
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

export function getDungeonFloorInfo(floor: number): DungeonFloorInfo {
  const clamped = Math.max(1, Math.min(DUNGEON_MAX_FLOOR, Math.floor(floor)));
  const zoneIdx = Math.floor((clamped - 1) / 10);
  const isBossFloor = clamped % 10 === 0;
  const isFinalBoss = clamped === 100;
  const rarity = floorToRarity(clamped, isBossFloor);
  const bossMeta = BOSS_NAMES[clamped];

  const rewardGold = isFinalBoss
    ? 200000
    : isBossFloor
    ? 1200 * clamped
    : 120 + clamped * 110;

  const rewardGems = isFinalBoss
    ? 5000
    : isBossFloor
    ? 80 + clamped * 6
    : 20 + Math.floor(clamped / 2) * 3;

  return {
    floor: clamped,
    zoneName: ZONE_NAMES[zoneIdx] || '試練の迷宮',
    isBossFloor,
    isFinalBoss,
    rewardGold,
    rewardGems,
    enemyName: isFinalBoss
      ? OMEGA_CHRONICLE_BOSS.name
      : bossMeta
      ? bossMeta.name
      : `${clamped}層・${NORMAL_NAMES[(clamped - 1) % NORMAL_NAMES.length]}`,
    enemyRarity: rarity,
    element: isFinalBoss ? 'DRAGON' : bossMeta ? bossMeta.element : ELEMENTS[clamped % ELEMENTS.length],
  };
}

export function generateDungeonFloorMonster(floor: number): Monster {
  const clamped = Math.max(1, Math.min(DUNGEON_MAX_FLOOR, Math.floor(floor)));

  // 100F Final Boss: 終焉覇竜・オメガクロニクル (exclusive Mega Boss UI!)
  if (clamped === 100) {
    return {
      ...OMEGA_CHRONICLE_BOSS,
      hp: OMEGA_CHRONICLE_BOSS.maxHp,
      parts: OMEGA_CHRONICLE_BOSS.parts?.map(p => ({ ...p, hp: p.maxHp, broken: false })),
    };
  }

  const info = getDungeonFloorInfo(clamped);
  const bossMeta = BOSS_NAMES[clamped];
  const isBoss = info.isBossFloor;

  // Exponentially escalating stats across floors 1 -> 99
  const scale = Math.pow(1.072, clamped);
  const bossMult = isBoss ? 2.6 : 1.0;

  const hp = Math.max(35, Math.floor((45 + clamped * 68) * (scale * 0.48 + 0.6) * bossMult));
  const atk = Math.max(6, Math.floor((6 + clamped * 7.5) * (Math.pow(1.032, clamped)) * (isBoss ? 1.45 : 1.0)));
  const def = Math.max(2, Math.floor((4 + clamped * 4.8) * (Math.pow(1.028, clamped)) * (isBoss ? 1.35 : 1.0)));
  const spd = Math.max(4, Math.floor((6 + clamped * 4.2) * (isBoss ? 1.2 : 1.0)));

  return {
    id: `dungeon_f${clamped}`,
    name: info.enemyName,
    title: isBoss ? `深淵百層迷宮 ${clamped}F 階層ボス` : `深淵百層迷宮 ${clamped}F · ${info.zoneName}`,
    species: bossMeta ? bossMeta.species : '迷宮魔種',
    element: info.element,
    rarity: info.enemyRarity,
    level: clamped,
    exp: 0,
    maxExp: 100 * clamped,
    hp,
    maxHp: hp,
    mp: 30 + clamped * 12,
    maxMp: 30 + clamped * 12,
    atk,
    def,
    spd,
    friendship: 0,
    iconSymbol: bossMeta ? bossMeta.icon : 'swords',
    scoutRate: isBoss ? 8 : Math.max(5, 45 - Math.floor(clamped / 3)),
    skills: getMonsterSkills(bossMeta ? bossMeta.species : 'ドラゴン系', info.element, info.enemyRarity),
    parts: [
      {
        id: `p_dg_${clamped}_1`,
        name: isBoss ? '階層主の王角' : '魔核',
        hp: Math.floor(hp * 0.3),
        maxHp: Math.floor(hp * 0.3),
        broken: false,
        dropReward: { name: isBoss ? `${clamped}層の覇証` : `迷宮の魔石`, count: 1 },
      },
    ],
    carveRewards: [
      { name: isBoss ? `${clamped}層の神核` : '迷宮の鱗片', chance: 0.85, count: isBoss ? 2 : 1 },
      { name: '竜晶のかけら', chance: 0.55, count: 1 },
    ],
  };
}
