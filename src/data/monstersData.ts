import { Monster, MonsterPart, ElementType, Rarity, Skill } from '../types/game';
import { ALL_SKILLS } from './skillsData';
import { EXPANSION_50_MATERIALS } from './materialsData';
import { FOOD_INGREDIENTS_100 } from './cookingData';

export interface MaterialDropSource {
  monsterId: string;
  monsterName: string;
  monsterRarity: Rarity;
  monsterSpecies: string;
  monsterElement: ElementType;
  sourceType: 'CARVE' | 'PART';
  sourceLabel: string;
  chance: number; // 0..1
  count: number;
}

// Helper to get tailored skills based on monster species and element
export function getMonsterSkills(species: string, element: ElementType, rarity: Rarity): Skill[] {
  const skills: Skill[] = [];

  // Low rank N weak skills
  if (rarity === 'N') {
    if (species.includes('スライム')) {
      const spit = ALL_SKILLS.find(s => s.id === 'sk_n_slime_spit') || ALL_SKILLS[ALL_SKILLS.length - 1];
      const poke = ALL_SKILLS.find(s => s.id === 'sk_n_poke') || ALL_SKILLS[ALL_SKILLS.length - 2];
      return [spit, poke];
    } else if (species.includes('牙獣') || species.includes('獣')) {
      const scratch = ALL_SKILLS.find(s => s.id === 'sk_n_scratch') || ALL_SKILLS[ALL_SKILLS.length - 1];
      const throwStone = ALL_SKILLS.find(s => s.id === 'sk_n_stone_throw') || ALL_SKILLS[ALL_SKILLS.length - 2];
      return [scratch, throwStone];
    } else {
      const throwStone = ALL_SKILLS.find(s => s.id === 'sk_n_stone_throw') || ALL_SKILLS[ALL_SKILLS.length - 2];
      const poke = ALL_SKILLS.find(s => s.id === 'sk_n_poke') || ALL_SKILLS[ALL_SKILLS.length - 1];
      return [throwStone, poke];
    }
  }

  // UC Rank skills
  if (rarity === 'UC') {
    const tackle = ALL_SKILLS.find(s => s.id === 'sk_uc_tackle') || ALL_SKILLS[0];
    const tailWhip = ALL_SKILLS.find(s => s.id === 'sk_uc_tail_whip') || ALL_SKILLS[1];
    if (species.includes('スライム')) {
      const poison = ALL_SKILLS.find(s => s.id === 'sk_status_poison_breath');
      const press = ALL_SKILLS.find(s => s.id === 'sk_uc_puyo_press') || ALL_SKILLS[0];
      return poison ? [press, poison] : [press, tackle];
    }
    if (element === 'THUNDER') {
      const paralyze = ALL_SKILLS.find(s => s.id === 'sk_status_paralysis_needle');
      if (paralyze) return [tackle, paralyze];
    }
    if (element === 'DARK') {
      const confuse = ALL_SKILLS.find(s => s.id === 'sk_status_confuse_ray');
      if (confuse) return [tackle, confuse];
    }
    return [tackle, tailWhip];
  }

  // Slime family (heals, bubble, poison breath)
  if (species.includes('スライム')) {
    const heal = ALL_SKILLS.find(s => s.id === 'sk_sr_slime_behoimi') || ALL_SKILLS.find(s => s.type === 'HEAL')!;
    const bubble = ALL_SKILLS.find(s => s.id === 'sk_r_acid_bubble') || ALL_SKILLS[0];
    const poison = ALL_SKILLS.find(s => s.id === 'sk_status_poison_breath') || ALL_SKILLS.find(s => s.id === 'sk_status_toxic_mist')!;
    skills.push(bubble, heal, poison);
    if (rarity === 'SSR' || rarity === 'UR') {
      const kingSlam = ALL_SKILLS.find(s => s.id === 'sk_ssr_king_slam');
      if (kingSlam) skills.unshift(kingSlam);
    }
    return skills.slice(0, 3);
  }

  // Dragons / Wyverns
  if (species.includes('竜') || species.includes('ドラゴン')) {
    if (element === 'FIRE') {
      const fireSkill = ALL_SKILLS.find(s => s.id === 'sk_ssr_melazoma') || ALL_SKILLS.find(s => s.id === 'sk_sr_kaenzan')!;
      const burnSkill = ALL_SKILLS.find(s => s.id === 'sk_status_fire_burn')!;
      skills.push(fireSkill, burnSkill);
    } else if (element === 'THUNDER') {
      const thSkill = ALL_SKILLS.find(s => s.id === 'sk_ssr_zinogre_thunder') || ALL_SKILLS.find(s => s.id === 'sk_sr_raigekizan')!;
      const stunSkill = ALL_SKILLS.find(s => s.id === 'sk_status_stun_spore')!;
      skills.push(thSkill, stunSkill);
    } else if (element === 'ICE') {
      const iceSkill = ALL_SKILLS.find(s => s.id === 'sk_ur_absolute_zero') || ALL_SKILLS.find(s => s.id === 'sk_sr_hyoketsuzan')!;
      skills.push(iceSkill);
    } else if (element === 'DARK') {
      const toxic = ALL_SKILLS.find(s => s.id === 'sk_status_venom_fang') || ALL_SKILLS.find(s => s.id === 'sk_status_toxic_mist')!;
      skills.push(toxic);
    } else {
      const mela = ALL_SKILLS.find(s => s.id === 'sk_r_mela')!;
      skills.push(mela);
    }

    if (rarity === 'INFINITY' || rarity === 'ULTIMATE' || rarity === 'UNIVERSE' || rarity === 'EARTH' || rarity === 'GOD+' || rarity === 'GOD') {
      const topSkill =
        ALL_SKILLS.find(s => s.rarity === rarity) ||
        ALL_SKILLS.find(s => s.rarity === 'INFINITY' || s.rarity === 'GOD+' || s.rarity === 'GOD')!;
      skills.unshift(topSkill);
    } else if (rarity === 'LR' || rarity === 'SEC') {
      const fatalis = ALL_SKILLS.find(s => s.id === 'sk_lr_fatalis_inferno') || ALL_SKILLS.find(s => s.id === 'sk_lr_dragon_burst')!;
      skills.unshift(fatalis);
    }
  }

  // Beasts / Wolves
  if (species.includes('牙') || species.includes('獣')) {
    const bite = ALL_SKILLS.find(s => s.id === 'sk_r_bite')!;
    const roar = ALL_SKILLS.find(s => s.id === 'sk_sr_beast_roar')!;
    skills.push(bite, roar);
    if (element === 'THUNDER') {
      const stun = ALL_SKILLS.find(s => s.id === 'sk_status_paralysis_needle')!;
      skills.push(stun);
    } else if (element === 'DARK') {
      const poison = ALL_SKILLS.find(s => s.id === 'sk_status_poison_edge')!;
      skills.push(poison);
    }
  }

  // Sea / Aquatic / Insect
  if (species.includes('海') || element === 'WATER') {
    const bubble = ALL_SKILLS.find(s => s.id === 'sk_r_acid_bubble')!;
    const confuse = ALL_SKILLS.find(s => s.id === 'sk_status_confuse_ray');
    skills.push(bubble);
    if (confuse) skills.push(confuse);
  }

  // Fallbacks if fewer than 2 skills
  if (skills.length === 0) {
    const elemMatch = ALL_SKILLS.filter(s => s.element === element);
    if (elemMatch.length > 0) skills.push(elemMatch[0]);
    const basicAtk = ALL_SKILLS.find(s => s.id === 'sk_uc_tackle')!;
    skills.push(basicAtk);
  }

  return skills.slice(0, 3);
}

// 1. Initial 15 N-Rank "クソ雑魚" Starting Monsters (for beginner progression)
const NOVICE_N_MONSTERS = [
  { name: 'クソ雑魚スライム', title: '路傍の最弱ゲル生物 (Weak Slime)', species: 'スライム系', element: 'WATER' as ElementType, hp: 38, atk: 6, def: 10, spd: 3, icon: 'water_drop' },
  { name: '毛玉ネズミ', title: '草むらに潜む小齧歯 (Furry Mouse)', species: '牙獣種', element: 'NONE' as ElementType, hp: 42, atk: 7, def: 12, spd: 7, icon: 'pets' },
  { name: 'よたよた草トカゲ', title: '足元を這う無害な小蜥蜴 (Grass Lizard)', species: 'ドラゴン系', element: 'NONE' as ElementType, hp: 48, atk: 9, def: 15, spd: 4, icon: 'eco' },
  { name: '弱小バット', title: '昼間にふらつく小蝙蝠 (Tiny Bat)', species: '鳥竜種', element: 'DARK' as ElementType, hp: 36, atk: 8, def: 11, spd: 8, icon: 'flutter_dash' },
  { name: 'ぬめぬめミミズ', title: '土中の鈍足小虫 (Slime Worm)', species: 'スライム系', element: 'WATER' as ElementType, hp: 50, atk: 6, def: 18, spd: 2, icon: 'water_drop' },
  { name: '迷子のひよこ鳥', title: '巣から落ちた小鳥 (Lost Chick)', species: '鳥竜種', element: 'NONE' as ElementType, hp: 38, atk: 7, def: 11, spd: 6, icon: 'flutter_dash' },
  { name: 'モグラ小僧', title: '砂山を掘る小動物 (Mole Kid)', species: '牙獣種', element: 'NONE' as ElementType, hp: 48, atk: 10, def: 17, spd: 4, icon: 'pets' },
  { name: 'ヒョロヒョロきのこ', title: '胞子をまき散らす菌類 (Fungus)', species: '物質系', element: 'WATER' as ElementType, hp: 42, atk: 8, def: 14, spd: 3, icon: 'spa' },
  { name: '錆びた小カニ', title: '水たまりに棲む甲殻小ガニ (Tiny Crab)', species: '海竜種', element: 'WATER' as ElementType, hp: 52, atk: 9, def: 24, spd: 3, icon: 'tsunami' },
  { name: 'プヨプヨくらげ', title: '波打ち際を漂う小クラゲ (Puyo Jelly)', species: 'スライム系', element: 'WATER' as ElementType, hp: 40, atk: 7, def: 12, spd: 5, icon: 'water_drop' },
  { name: 'ノロマなカタツムリ', title: '殻にこもる弱小軟体 (Slow Snail)', species: '物質系', element: 'WATER' as ElementType, hp: 56, atk: 6, def: 28, spd: 1, icon: 'eco' },
  { name: 'ピョンピョン蛙', title: '小川で跳ねる小蛙 (Jumping Frog)', species: '海竜種', element: 'WATER' as ElementType, hp: 42, atk: 8, def: 13, spd: 7, icon: 'tsunami' },
  { name: 'トゲトゲ小ハリネズミ', title: '丸まって威嚇する小獣 (Hedgehog)', species: '牙獣種', element: 'NONE' as ElementType, hp: 46, atk: 10, def: 20, spd: 4, icon: 'pets' },
  { name: 'フニャフニャ毛虫', title: '葉っぱをかじる芋虫 (Caterpillar)', species: 'スライム系', element: 'NONE' as ElementType, hp: 36, atk: 6, def: 10, spd: 2, icon: 'eco' },
  { name: '迷走ダンゴムシ', title: '転がる丸虫 (Pillbug)', species: '物質系', element: 'NONE' as ElementType, hp: 50, atk: 7, def: 30, spd: 2, icon: 'shield' },
];

export function generate200Monsters(): Monster[] {
  const monsters: Monster[] = [];

  // Add the 15 N-rank novice monsters
  NOVICE_N_MONSTERS.forEach((m, idx) => {
    monsters.push({
      id: `m_n_${idx + 1}`,
      name: m.name,
      title: m.title,
      species: m.species,
      element: m.element,
      rarity: 'N',
      level: 1,
      exp: 0,
      maxExp: 25,
      hp: m.hp,
      maxHp: m.hp,
      mp: 15,
      maxMp: 15,
      atk: m.atk,
      def: m.def,
      spd: m.spd,
      friendship: 50,
      iconSymbol: m.icon,
      scoutRate: 75,
      carveRewards: [
        { name: '小さな獣毛', chance: 0.9, count: 1 },
        { name: '薄い皮', chance: 0.7, count: 1 },
      ],
      skills: getMonsterSkills(m.species, m.element, 'N'),
      parts: [
        { id: `p_n_${idx}_1`, name: '頭部', hp: Math.floor(m.hp * 0.4), maxHp: Math.floor(m.hp * 0.4), broken: false, dropReward: { name: '小獣の骨', count: 1 } },
      ],
    });
  });

  // Flagship monsters (UC, R, SR, SSR, UR, LR, SEC, GOD, GOD+)
  const FLAGSHIPS = [
    { name: 'キングスライム', title: '合体スライムの王 (King Slime)', species: 'スライム系', element: 'WATER' as ElementType, rarity: 'SR' as Rarity, hp: 1400, atk: 70, def: 180, spd: 25 },
    { name: 'リオレウス', title: '大空の王者 (King of the Skies)', species: '飛竜種', element: 'FIRE' as ElementType, rarity: 'SSR' as Rarity, hp: 3200, atk: 165, def: 320, spd: 90 },
    { name: 'ジンオウガ', title: '雷狼竜 (Thunder Wolf Wyvern)', species: '牙竜種', element: 'THUNDER' as ElementType, rarity: 'SSR' as Rarity, hp: 3500, atk: 185, def: 340, spd: 110 },
    { name: '黒龍 ミラボレアス', title: '災厄の黒龍 (Fatalis)', species: '古龍種', element: 'DRAGON' as ElementType, rarity: 'LR' as Rarity, hp: 16000, atk: 580, def: 860, spd: 220 },
    { name: '竜王', title: '悪魔を統べる魔竜の覇王 (Dragonlord)', species: 'ドラゴン系', element: 'DARK' as ElementType, rarity: 'SEC' as Rarity, hp: 21000, atk: 680, def: 1050, spd: 250 },
    { name: '滅尽の絶竜 バハムート', title: '世界破滅を司る終焉古龍 (Bahamut)', species: '古龍種', element: 'DRAGON' as ElementType, rarity: 'GOD' as Rarity, hp: 36000, atk: 880, def: 1450, spd: 320 },
    { name: '終焉創世竜 アポカリプス・ゼノ', title: '全宇宙の頂点に君臨する超越原初神竜', species: '古龍種', element: 'HOLY' as ElementType, rarity: 'GOD+' as Rarity, hp: 75000, atk: 1300, def: 2100, spd: 450 },
  ];

  FLAGSHIPS.forEach((f, idx) => {
    monsters.push({
      id: `m_flag_${idx + 1}`,
      name: f.name,
      title: f.title,
      species: f.species,
      element: f.element,
      rarity: f.rarity,
      level: f.rarity === 'GOD+' ? 99 : f.rarity === 'GOD' ? 80 : f.rarity === 'LR' ? 60 : f.rarity === 'SSR' ? 30 : 15,
      exp: 0,
      maxExp: 1000,
      hp: f.hp,
      maxHp: f.hp,
      mp: 200,
      maxMp: 200,
      atk: f.atk,
      def: f.def,
      spd: f.spd,
      friendship: 50,
      iconSymbol: f.species === 'スライム系' ? 'water_drop' : 'local_fire_department',
      scoutRate: f.rarity === 'GOD+' ? 1 : f.rarity === 'GOD' ? 2 : f.rarity === 'LR' ? 5 : 20,
      skills: getMonsterSkills(f.species, f.element, f.rarity),
      parts: [
        { id: `p_flag_${idx}_1`, name: '頭部・大角', hp: Math.floor(f.hp * 0.25), maxHp: Math.floor(f.hp * 0.25), broken: false, dropReward: { name: `${f.name}の大角`, count: 1 } },
        { id: `p_flag_${idx}_2`, name: '尻尾', hp: Math.floor(f.hp * 0.2), maxHp: Math.floor(f.hp * 0.2), broken: false, dropReward: { name: `${f.name}の尻尾`, count: 1 } },
      ],
      carveRewards: [
        { name: `${f.name}の鱗`, chance: 0.85, count: 2 },
        { name: `${f.name}の甲殻`, chance: 0.6, count: 1 },
        { name: `${f.name}の神玉`, chance: 0.15, count: 1 },
      ],
    });
  });

  // Procedural expansion to reach exactly 200 monsters
  const PREFIXES = [
    '森林', '洞窟', '砂漠', '湖畔', '火山', '雪山', '深海', '廃墟', '疾風', '烈火',
    '激流', '紫電', '氷獄', '冥府', '神聖', '金剛', '凶悪', '古代', '歴戦', '真・',
  ];

  const BASES = [
    { base: 'プチスライム', sp: 'スライム系', el: 'WATER' as ElementType, icon: 'water_drop' },
    { base: 'ゴブリン', sp: '悪魔・魔獣系', el: 'NONE' as ElementType, icon: 'pets' },
    { base: 'ドスリザード', sp: 'ドラゴン系', el: 'FIRE' as ElementType, icon: 'eco' },
    { base: 'オークファイター', sp: '悪魔・魔獣系', el: 'NONE' as ElementType, icon: 'fitness_center' },
    { base: 'ストーンゴーレム', sp: '物質・ゴーレム系', el: 'NONE' as ElementType, icon: 'shield' },
    { base: 'フライングワイバーン', sp: '飛竜種', el: 'FIRE' as ElementType, icon: 'flight_takeoff' },
    { base: 'ホワイトウルフ', sp: '牙竜種', el: 'ICE' as ElementType, icon: 'pets' },
    { base: 'タイガーレックス', sp: '飛竜種', el: 'THUNDER' as ElementType, icon: 'flight_takeoff' },
    { base: 'シーサーペント', sp: '海竜種', el: 'WATER' as ElementType, icon: 'tsunami' },
    { base: 'アビスドレイク', sp: 'ドラゴン系', el: 'DARK' as ElementType, icon: 'auto_awesome' },
  ];

  const RARITIES: Rarity[] = ['UC', 'R', 'SR', 'SSR', 'UR', 'LR', 'SEC', 'GOD', 'GOD+'];

  let count = monsters.length;
  while (monsters.length < 200) {
    const pref = PREFIXES[count % PREFIXES.length];
    const bInfo = BASES[count % BASES.length];
    const rIdx = Math.floor((count - 22) / 20) % RARITIES.length;
    const rarity = RARITIES[rIdx >= 0 ? rIdx : 0];

    const level = rarity === 'GOD+' ? 95 : rarity === 'GOD' ? 75 : rarity === 'SEC' ? 65 : rarity === 'LR' ? 50 : rarity === 'UR' ? 40 : rarity === 'SSR' ? 28 : rarity === 'SR' ? 16 : rarity === 'R' ? 8 : 4;
    const hp = level * 150 + 120;
    const atk = level * 10 + 20;
    const def = level * 16 + 45;
    const spd = level * 4 + 10;

    monsters.push({
      id: `m_gen_${count + 1}`,
      name: `${pref}の${bInfo.base}`,
      title: `${rarity}級 · ${bInfo.sp}`,
      species: bInfo.sp,
      element: bInfo.el,
      rarity,
      level,
      exp: 0,
      maxExp: level * 50,
      hp,
      maxHp: hp,
      mp: level * 10 + 20,
      maxMp: level * 10 + 20,
      atk,
      def,
      spd,
      friendship: 50,
      iconSymbol: bInfo.icon,
      scoutRate: rarity === 'GOD+' ? 2 : rarity === 'GOD' ? 5 : rarity === 'LR' ? 10 : rarity === 'UR' ? 20 : 45,
      skills: getMonsterSkills(bInfo.sp, bInfo.el, rarity),
      parts: [
        { id: `p_${count}_1`, name: '頭部', hp: Math.floor(hp * 0.25), maxHp: Math.floor(hp * 0.25), broken: false, dropReward: { name: `${bInfo.base}の角`, count: 1 } },
      ],
      carveRewards: [
        { name: `${bInfo.base}の皮`, chance: 0.8, count: 2 },
        { name: `${bInfo.base}の骨`, chance: 0.5, count: 1 },
      ],
    });

    count++;
  }

  return monsters;
}

export const OMEGA_CHRONICLE_BOSS: Monster = {
  id: 'boss_omega_chronicle',
  name: '終焉覇竜・オメガクロニクル',
  title: '万象を終わらせる絶対終極の禁忌覇竜',
  species: '終焉古龍種',
  element: 'DRAGON',
  rarity: 'INFINITY',
  level: 150,
  exp: 0,
  maxExp: 99999,
  hp: 250000,
  maxHp: 250000,
  mp: 9999,
  maxMp: 9999,
  atk: 2600,
  def: 2800,
  spd: 680,
  friendship: 0,
  iconSymbol: 'local_fire_department',
  scoutRate: 1,
  isMegaBoss: true,
  skills: [
    {
      id: 'sk_omega_collapse',
      name: '終焉星壊・エクリプスノヴァ',
      rarity: 'INFINITY',
      mpCost: 0,
      element: 'DRAGON',
      description: '星系ごと吹き飛ばす絶対破滅の黒炎ブレス。',
      power: 1800,
      type: 'ATTACK',
      target: 'ENEMY',
      limitBreak: 5,
      inflictsStatus: 'BURN',
      statusChance: 0.45,
    },
    {
      id: 'sk_omega_miasma',
      name: '深淵瘴気・オメガベノム',
      rarity: 'INFINITY',
      mpCost: 0,
      element: 'DARK',
      description: '魂まで腐食させる禁忌の猛毒波動。',
      power: 900,
      type: 'STATUS',
      target: 'ENEMY',
      limitBreak: 5,
      inflictsStatus: 'TOXIC',
      statusChance: 0.5,
    },
    {
      id: 'sk_omega_roar',
      name: '覇王咆哮・クロノブレイク',
      rarity: 'INFINITY',
      mpCost: 0,
      element: 'THUNDER',
      description: '時空を裂き意識を奪う絶望的な雷鳴咆哮。',
      power: 1200,
      type: 'ATTACK',
      target: 'ENEMY',
      limitBreak: 5,
      inflictsStatus: 'PARALYSIS',
      statusChance: 0.4,
    },
  ],
  parts: [
    { id: 'p_omega_horn', name: '天蓋の双角', hp: 55000, maxHp: 55000, broken: false, dropReward: { name: '終焉覇竜の双角', count: 1 } },
    { id: 'p_omega_wing', name: '蝕日の黒翼', hp: 65000, maxHp: 65000, broken: false, dropReward: { name: '終焉覇竜の黒翼', count: 1 } },
    { id: 'p_omega_core', name: '虚無の竜核', hp: 75000, maxHp: 75000, broken: false, dropReward: { name: 'オメガコアの破片', count: 1 } },
    { id: 'p_omega_tail', name: '破滅の尾刃', hp: 50000, maxHp: 50000, broken: false, dropReward: { name: '終焉覇竜の尾刃', count: 1 } },
  ],
  carveRewards: [
    { name: '終焉覇竜の逆鱗', chance: 0.9, count: 2 },
    { name: '終焉覇竜の黒翼', chance: 0.65, count: 1 },
    { name: '虚無の創世玉', chance: 0.35, count: 1 },
  ],
};

// +100 New Quest Board Expansion Monsters
function generate100BoardMonsters(): Monster[] {
  const EPITHETS = [
    '紅蓮', '蒼氷', '紫電', '幽玄', '鋼鉄', '灼熱', '極寒', '暴風', '黒耀', '白銀',
  ];
  const ARCHETYPES: Array<{ name: string; species: string; element: ElementType; icon: string }> = [
    { name: 'ブレイズドレイク', species: '飛竜種', element: 'FIRE', icon: 'local_fire_department' },
    { name: 'フロストキマイラ', species: '牙獣種', element: 'ICE', icon: 'ac_unit' },
    { name: 'サンダーマンティコア', species: '牙竜種', element: 'THUNDER', icon: 'bolt' },
    { name: 'シャドウリヴァイアサン', species: '海竜種', element: 'DARK', icon: 'tsunami' },
    { name: 'クリスタルゴーレム', species: '物質系', element: 'HOLY', icon: 'diamond' },
    { name: 'ヴェノムワイバーン', species: '飛竜種', element: 'DARK', icon: 'flight_takeoff' },
    { name: 'アクアグリフォン', species: '鳥竜種', element: 'WATER', icon: 'flutter_dash' },
    { name: 'マグマベヒーモス', species: '牙獣種', element: 'FIRE', icon: 'terrain' },
    { name: 'テンペストヒドラ', species: '海竜種', element: 'THUNDER', icon: 'storm' },
    { name: 'アストラルドラゴン', species: '古龍種', element: 'DRAGON', icon: 'auto_awesome' },
  ];
  const TIER_LIST: Rarity[] = ['N', 'UC', 'R', 'SR', 'SSR', 'UR', 'LR', 'SEC', 'GOD', 'GOD+'];

  const list: Monster[] = [];
  for (let i = 0; i < 100; i++) {
    const ep = EPITHETS[Math.floor(i / 10) % EPITHETS.length];
    const arch = ARCHETYPES[i % ARCHETYPES.length];
    const tierIdx = Math.floor(i / 10);
    const rarity = TIER_LIST[tierIdx];
    const level = 3 + i;
    const mult =
      rarity === 'GOD+' ? 12 :
      rarity === 'GOD' ? 8 :
      rarity === 'SEC' ? 5.8 :
      rarity === 'LR' ? 4.4 :
      rarity === 'UR' ? 3.2 :
      rarity === 'SSR' ? 2.3 :
      rarity === 'SR' ? 1.65 :
      rarity === 'R' ? 1.25 :
      rarity === 'UC' ? 0.95 : 0.7;

    const hp = Math.floor((110 + level * 65) * mult);
    const atk = Math.floor((14 + level * 6.5) * mult * 0.65);
    const def = Math.floor((22 + level * 10.5) * mult * 0.85);
    const spd = Math.floor((8 + level * 2.5) * Math.min(3.5, mult));

    list.push({
      id: `m_board_${i + 1}`,
      name: `${ep}の${arch.name}`,
      title: `追加依頼魔物 · ${arch.species}`,
      species: arch.species,
      element: arch.element,
      rarity,
      level,
      exp: 0,
      maxExp: level * 60,
      hp,
      maxHp: hp,
      mp: 40 + level * 8,
      maxMp: 40 + level * 8,
      atk,
      def,
      spd,
      friendship: 50,
      iconSymbol: arch.icon,
      scoutRate: rarity === 'GOD+' ? 2 : rarity === 'GOD' ? 4 : rarity === 'SEC' ? 8 : rarity === 'LR' ? 12 : rarity === 'UR' ? 18 : 35,
      skills: getMonsterSkills(arch.species, arch.element, rarity),
      parts: [
        {
          id: `p_board_${i + 1}_1`,
          name: '頭部・冠角',
          hp: Math.floor(hp * 0.28),
          maxHp: Math.floor(hp * 0.28),
          broken: false,
          dropReward: { name: `${arch.name}の角`, count: 1 },
        },
      ],
      carveRewards: [
        { name: `${arch.name}の鱗`, chance: 0.85, count: 2 },
        { name: `${ep}の魔晶`, chance: 0.55, count: 1 },
      ],
    });
  }
  return list;
}

export const BOARD_EXPANSION_MONSTERS: Monster[] = generate100BoardMonsters();

// +200 Brand-New Expansion Monsters (covering N..GOD+ plus EARTH, UNIVERSE, ULTIMATE & buffed INFINITY!)
function generate200AdditionalMonsters(): Monster[] {
  const PREFIXES = [
    '創世', '星海', '銀河', '地殻', '蒼翠', '天災', '終極', '無限', '光年', '神話',
    '虚空', '紅星', '冥界', '雷嵐', '永劫', '聖域', '覇王', '超新星', '混沌', '原初',
  ];
  const ARCHETYPES: Array<{ name: string; species: string; element: ElementType; icon: string }> = [
    { name: 'ガイアドラゴン', species: '古龍種', element: 'DRAGON', icon: 'public' },
    { name: 'コズミックリヴァイアサン', species: '海竜種', element: 'WATER', icon: 'tsunami' },
    { name: 'アストラルベヒーモス', species: '牙獣種', element: 'DARK', icon: 'auto_awesome' },
    { name: 'ラグナロクワイバーン', species: '飛竜種', element: 'FIRE', icon: 'local_fire_department' },
    { name: 'ネビュラグリフォン', species: '鳥竜種', element: 'THUNDER', icon: 'bolt' },
    { name: 'テクトニックゴーレム', species: '物質系', element: 'NONE', icon: 'terrain' },
    { name: 'インフィニットスライム', species: 'スライム系', element: 'HOLY', icon: 'water_drop' },
    { name: 'エクリプスウルフ', species: '牙竜種', element: 'ICE', icon: 'ac_unit' },
    { name: 'アルティマヒドラ', species: 'ドラゴン系', element: 'DARK', icon: 'storm' },
    { name: 'クロノスフェニックス', species: '鳥竜種', element: 'HOLY', icon: 'wb_sunny' },
  ];
  // Heavy representation of GOD+, EARTH, UNIVERSE, ULTIMATE, INFINITY plus full N..GOD progression
  const TIER_LIST: Rarity[] = [
    'N', 'UC', 'R', 'SR', 'SSR', 'UR', 'LR', 'SEC', 'GOD', 'GOD+',
    'EARTH', 'EARTH', 'EARTH', 'UNIVERSE', 'UNIVERSE', 'UNIVERSE',
    'ULTIMATE', 'ULTIMATE', 'INFINITY', 'INFINITY',
  ];

  const list: Monster[] = [];
  for (let i = 0; i < 200; i++) {
    const ep = PREFIXES[i % PREFIXES.length];
    const arch = ARCHETYPES[Math.floor(i / 20) % ARCHETYPES.length];
    const rarity = TIER_LIST[Math.floor(i / 10) % TIER_LIST.length];
    const variantNum = Math.floor(i / 20) + 1;
    const isHigh = rarity === 'EARTH' || rarity === 'UNIVERSE' || rarity === 'ULTIMATE' || rarity === 'INFINITY';
    const level =
      rarity === 'INFINITY' ? 180 + (i % 40) :
      rarity === 'ULTIMATE' ? 150 + (i % 25) :
      rarity === 'UNIVERSE' ? 130 + (i % 20) :
      rarity === 'EARTH' ? 110 + (i % 18) :
      rarity === 'GOD+' ? 95 :
      rarity === 'GOD' ? 80 :
      rarity === 'SEC' ? 68 :
      rarity === 'LR' ? 54 :
      rarity === 'UR' ? 42 :
      rarity === 'SSR' ? 30 :
      rarity === 'SR' ? 20 :
      rarity === 'R' ? 12 :
      rarity === 'UC' ? 6 : 2;

    const mult =
      rarity === 'INFINITY' ? 42 :
      rarity === 'ULTIMATE' ? 26 :
      rarity === 'UNIVERSE' ? 19 :
      rarity === 'EARTH' ? 15 :
      rarity === 'GOD+' ? 12 :
      rarity === 'GOD' ? 8.5 :
      rarity === 'SEC' ? 6.0 :
      rarity === 'LR' ? 4.5 :
      rarity === 'UR' ? 3.3 :
      rarity === 'SSR' ? 2.4 :
      rarity === 'SR' ? 1.7 :
      rarity === 'R' ? 1.3 :
      rarity === 'UC' ? 1.0 : 0.75;

    const hp = Math.floor((140 + level * 82) * mult);
    const atk = Math.floor((18 + level * 7.8) * mult * 1.05);
    const def = Math.floor((28 + level * 12.5) * mult * 0.9);
    const spd = Math.floor((10 + level * 3.0) * Math.min(4.8, mult));
    const displayRarity = rarity === 'INFINITY' ? 'INF' : rarity;

    list.push({
      id: `m_exp200_${i + 1}`,
      name: `${ep}${arch.name}${variantNum > 1 ? `·${variantNum}式` : ''}`,
      title: `${displayRarity}級 · 新種追加魔物 (${arch.species})`,
      species: arch.species,
      element: arch.element,
      rarity,
      level,
      exp: 0,
      maxExp: level * 75,
      hp,
      maxHp: hp,
      mp: 60 + level * 10,
      maxMp: 60 + level * 10,
      atk,
      def,
      spd,
      friendship: 50,
      iconSymbol: arch.icon,
      scoutRate: isHigh ? (rarity === 'INFINITY' ? 1 : rarity === 'ULTIMATE' ? 1 : 2) : (rarity === 'GOD+' ? 2 : 18),
      skills: getMonsterSkills(arch.species, arch.element, rarity),
      parts: [
        {
          id: `p_exp200_${i + 1}_1`,
          name: isHigh ? '星核の冠' : '外殻・頭部',
          hp: Math.floor(hp * 0.28),
          maxHp: Math.floor(hp * 0.28),
          broken: false,
          dropReward: { name: `${arch.name}の星核`, count: 1 },
        },
      ],
      carveRewards: [
        { name: `${arch.name}の鱗`, chance: 0.85, count: 2 },
        { name: `${ep}の結晶`, chance: 0.5, count: 1 },
      ],
    });
  }
  return list;
}

export const EXPANSION_200_MONSTERS: Monster[] = generate200AdditionalMonsters();

function ensure100HighTierMonsters(base: Monster[]): Monster[] {
  const out = [...base];
  const usedNames = new Set(out.map(m => m.name));
  const SPECIES_LIST = [
    { species: '古龍種', element: 'DRAGON' as ElementType, icon: 'local_fire_department' },
    { species: '飛竜種', element: 'FIRE' as ElementType, icon: 'local_fire_department' },
    { species: '海竜種', element: 'WATER' as ElementType, icon: 'tsunami' },
    { species: '牙竜種', element: 'THUNDER' as ElementType, icon: 'bolt' },
    { species: '氷竜種', element: 'ICE' as ElementType, icon: 'ac_unit' },
    { species: '聖獣系', element: 'HOLY' as ElementType, icon: 'wb_sunny' },
    { species: '暗黒竜種', element: 'DARK' as ElementType, icon: 'auto_awesome' },
    { species: '星霊系', element: 'HOLY' as ElementType, icon: 'star' },
    { species: '物質系', element: 'NONE' as ElementType, icon: 'shield' },
    { species: 'スライム系', element: 'WATER' as ElementType, icon: 'water_drop' },
  ];

  const TIER_SPECS: Array<{
    rarity: Rarity;
    baseLv: number;
    baseHp: number;
    hpStep: number;
    baseAtk: number;
    baseDef: number;
    baseSpd: number;
    scoutRate: number;
    prefixes: string[];
    bodies: string[];
  }> = [
    {
      rarity: 'EARTH',
      baseLv: 175,
      baseHp: 210000,
      hpStep: 4200,
      baseAtk: 2100,
      baseDef: 1120,
      baseSpd: 480,
      scoutRate: 2,
      prefixes: ['大地', 'ガイア', '翠岩', '地脈', '泰山', '大陸', '玄土', '剛脈', '山嶽', '大樹'],
      bodies: ['ドラゴン', 'ゴーレム', 'ワイバーン', 'レヴァイア', 'ベヒーモス', 'フェンリル', 'キマイラ', 'ティターン', 'ガーディアン', 'スライムキング'],
    },
    {
      rarity: 'UNIVERSE',
      baseLv: 205,
      baseHp: 340000,
      hpStep: 6800,
      baseAtk: 2880,
      baseDef: 1540,
      baseSpd: 640,
      scoutRate: 2,
      prefixes: ['星雲', '銀河', '天体', '蒼穹', '星海', 'コズミック', '超新星', '流星', '天球', '星界'],
      bodies: ['バハムート', 'フェニックス', 'ドラグーン', 'セルベロス', 'セレスティア', 'アストラル獣', '星喰い', 'コズモス', 'メテオロード', 'プラネット'],
    },
    {
      rarity: 'ULTIMATE',
      baseLv: 240,
      baseHp: 560000,
      hpStep: 11000,
      baseAtk: 3850,
      baseDef: 2080,
      baseSpd: 820,
      scoutRate: 1,
      prefixes: ['究極', '絶極', '神極', '創極', '至高', 'アルティマ', '極天', '覇極', '終極', '天極'],
      bodies: ['オーバーロード', 'ジェネシス竜', 'アポカリプス', 'セラフィム', 'クロノス', 'ヴァルハラ', 'ゼニス王', 'エンペラー', 'デミウルゴス', 'エターナル'],
    },
  ];

  for (const spec of TIER_SPECS) {
    let existing = out.filter(m => m.rarity === spec.rarity).length;
    let i = 0;
    while (existing < 100) {
      const p = spec.prefixes[i % spec.prefixes.length];
      const b = spec.bodies[Math.floor(i / spec.prefixes.length) % spec.bodies.length];
      const sp = SPECIES_LIST[(i * 3 + Math.floor(i / 10)) % SPECIES_LIST.length];
      let name = `${p}${b}`;
      if (usedNames.has(name)) name = `${p}${b}・零${i + 1}`;
      usedNames.add(name);

      const level = spec.baseLv + (i % 35);
      const hp = spec.baseHp + (i % 40) * spec.hpStep;
      const atk = spec.baseAtk + (i % 35) * 26;
      const def = spec.baseDef + (i % 35) * 14;
      const spd = spec.baseSpd + (i % 25) * 6;

      out.push({
        id: `m_tr_${spec.rarity.toLowerCase()}_${i + 1}`,
        name,
        title: `${spec.rarity}級 · ${p}の支配者 (${sp.species})`,
        species: sp.species,
        element: sp.element,
        rarity: spec.rarity,
        level,
        exp: 0,
        maxExp: level * 95,
        hp,
        maxHp: hp,
        mp: 120 + level * 12,
        maxMp: 120 + level * 12,
        atk,
        def,
        spd,
        friendship: 50,
        iconSymbol: sp.icon,
        scoutRate: spec.scoutRate,
        skills: getMonsterSkills(sp.species, sp.element, spec.rarity),
        parts: [
          {
            id: `p_tr_${spec.rarity.toLowerCase()}_${i + 1}_1`,
            name: `${p}の核`,
            hp: Math.floor(hp * 0.25),
            maxHp: Math.floor(hp * 0.25),
            broken: false,
            dropReward: { name: `${name}の聖核`, count: 1 },
          },
        ],
        carveRewards: [
          { name: `${name}の鱗`, chance: 0.8, count: 2 },
          { name: `${p}の結晶`, chance: 0.45, count: 1 },
        ],
      });

      existing++;
      i++;
    }
  }
  return out;
}

const _BASE_MONSTERS: Monster[] = ensure100HighTierMonsters([
  ...generate200Monsters(),
  ...BOARD_EXPANSION_MONSTERS,
  ...EXPANSION_200_MONSTERS,
  OMEGA_CHRONICLE_BOSS,
]);

function attach50ExpansionMaterials(monsters: Monster[]): Monster[] {
  const byRarity = new Map<Rarity, typeof EXPANSION_50_MATERIALS>();
  for (const mat of EXPANSION_50_MATERIALS) {
    const arr = byRarity.get(mat.rarity) || [];
    arr.push(mat);
    byRarity.set(mat.rarity, arr);
  }

  return monsters.map((m, idx) => {
    const carveRewards = [...m.carveRewards];
    const pushUnique = (name: string, chance: number, count: number) => {
      if (!carveRewards.some(r => r.name === name)) {
        carveRewards.push({ name, chance, count });
      }
    };

    if (m.id === 'boss_omega_chronicle') {
      pushUnique('無限の嵐晶', 0.55, 2);
      pushUnique('蝕日の灰鱗', 0.75, 2);
      pushUnique('クロノブレイクの欠片', 0.45, 1);
      pushUnique('創滅の竜血', 0.4, 1);
      pushUnique('オメガクロニクルの聖核', 0.28, 1);
      return { ...m, carveRewards };
    }

    const pool = byRarity.get(m.rarity) || [];
    if (pool.length > 0) {
      const mat1 = pool[idx % pool.length];
      const baseChance =
        m.rarity === 'INFINITY' ? 0.42 :
        m.rarity === 'ULTIMATE' ? 0.38 :
        m.rarity === 'UNIVERSE' ? 0.36 :
        m.rarity === 'EARTH' ? 0.34 :
        m.rarity === 'GOD+' ? 0.32 :
        m.rarity === 'GOD' ? 0.38 :
        m.rarity === 'SEC' || m.rarity === 'LR' ? 0.42 :
        m.rarity === 'UR' || m.rarity === 'SSR' ? 0.48 :
        m.rarity === 'SR' || m.rarity === 'R' ? 0.58 : 0.75;
      pushUnique(mat1.name, baseChance, 1);
      if (pool.length > 1 && idx % 2 === 0) {
        const mat2 = pool[(idx + 1) % pool.length];
        pushUnique(mat2.name, Math.max(0.2, Number((baseChance * 0.72).toFixed(2))), 1);
      }
    }

    // Specific iconic drops so players can target-farm cleanly
    if (m.name === 'キングスライム') pushUnique('王冠スライムの結晶', 0.45, 1);
    if (m.name === 'リオレウス') pushUnique('獄炎の紅玉', 0.32, 1);
    if (m.name === 'ジンオウガ') pushUnique('蒼雷の碧玉', 0.32, 1);
    if (m.name === '黒龍 ミラボレアス') pushUnique('黒龍の邪殻', 0.48, 1);
    if (m.name === '竜王') pushUnique('竜王の覇気晶', 0.42, 1);
    if (m.name === '滅尽の絶竜 バハムート') pushUnique('滅尽神の剛角', 0.38, 1);
    if (m.name === '終焉創世竜 アポカリプス・ゼノ') {
      pushUnique('原初神竜の逆鱗', 0.34, 1);
      pushUnique('終焉の星屑鉱', 0.42, 1);
    }

    // Ensure common starter drops stay easy to farm early
    if (m.rarity === 'N' && idx % 3 === 0) pushUnique('鉄鉱石のかけら', 0.85, 2);
    if (m.rarity === 'N' && idx % 3 === 1) pushUnique('粗削りの牙', 0.8, 1);
    if (m.rarity === 'UC' && idx % 2 === 0) pushUnique('青銅の破片', 0.72, 1);

    return { ...m, carveRewards };
  });
}

function attachFoodDrops(monsters: Monster[]): Monster[] {
  const byRarity = new Map<Rarity, typeof FOOD_INGREDIENTS_100>();
  for (const ing of FOOD_INGREDIENTS_100) {
    const arr = byRarity.get(ing.rarity) || [];
    arr.push(ing);
    byRarity.set(ing.rarity, arr);
  }
  const meats = FOOD_INGREDIENTS_100.filter(f => f.category === 'MEAT');
  const veggies = FOOD_INGREDIENTS_100.filter(f => f.category === 'VEGETABLE');
  const sweets = FOOD_INGREDIENTS_100.filter(f => f.category === 'SWEET');
  const fruits = FOOD_INGREDIENTS_100.filter(f => f.category === 'FRUIT');
  const seafoods = FOOD_INGREDIENTS_100.filter(f => f.category === 'SEAFOOD');

  return monsters.map((m, idx) => {
    const carveRewards = [...m.carveRewards];
    const pushUnique = (name: string, chance: number, count: number) => {
      if (!carveRewards.some(r => r.name === name)) {
        carveRewards.push({ name, chance, count });
      }
    };

    // Always attach 1 rarity-matched food + 1 meat/seafood/veggie/sweet/fruit based on species/element
    const tierFoods = byRarity.get(m.rarity) || FOOD_INGREDIENTS_100;
    const f1 = tierFoods[idx % tierFoods.length];
    pushUnique(f1.name, 0.72, 1);

    if (m.element === 'WATER' || m.element === 'ICE') {
      pushUnique(seafoods[idx % seafoods.length].name, 0.65, 1);
    } else if (m.element === 'HOLY' || m.species.includes('スライム') || m.species.includes('精霊')) {
      pushUnique(sweets[idx % sweets.length].name, 0.62, 1);
    } else if (m.species.includes('植物') || m.species.includes('鳥') || idx % 3 === 1) {
      pushUnique(fruits[idx % fruits.length].name, 0.62, 1);
    } else {
      pushUnique(meats[idx % meats.length].name, 0.68, 1);
    }

    pushUnique(veggies[(idx * 3) % veggies.length].name, 0.58, 1);

    return { ...m, carveRewards };
  });
}

const ICONIC_EXTRA_HIGH_TIER: Monster[] = (
  [
    { name: '創世巨岩・アトラスドラゴン', title: 'EARTH級 · 世界を支える岩嶺の古龍', species: '古龍種', element: 'NONE', rarity: 'EARTH', level: 195, hp: 310000, atk: 2450, def: 1380, spd: 510, iconSymbol: 'public' },
    { name: '翠脈霊帝・ユグドラシル', title: 'EARTH級 · 万象の森を統べる大樹神獣', species: '聖獣系', element: 'WATER', rarity: 'EARTH', level: 198, hp: 295000, atk: 2380, def: 1320, spd: 540, iconSymbol: 'eco' },
    { name: '地殻灼狼・マグマフェンリル', title: 'EARTH級 · 火山脈を駆ける灼熱牙狼', species: '牙竜種', element: 'FIRE', rarity: 'EARTH', level: 200, hp: 280000, atk: 2620, def: 1200, spd: 610, iconSymbol: 'local_fire_department' },
    { name: '黒星喰らい・ヴォイドウロボロス', title: 'UNIVERSE級 · 恒星を呑み込む宇宙蛇竜', species: '暗黒竜種', element: 'DARK', rarity: 'UNIVERSE', level: 228, hp: 460000, atk: 3350, def: 1750, spd: 720, iconSymbol: 'cyclone' },
    { name: '銀河雷皇・アストラルキリン', title: 'UNIVERSE級 · 星雲を奔る光の雷獣', species: '星霊系', element: 'THUNDER', rarity: 'UNIVERSE', level: 232, hp: 420000, atk: 3480, def: 1620, spd: 860, iconSymbol: 'bolt' },
    { name: '超新星鳳・ノヴァフェニックス', title: 'UNIVERSE級 · 恒星爆発から蘇る神鳥', species: '飛竜種', element: 'FIRE', rarity: 'UNIVERSE', level: 235, hp: 490000, atk: 3420, def: 1700, spd: 790, iconSymbol: 'flare' },
    { name: '終極神龍・オメガアルティマ', title: 'ULTIMATE級 · 万物の終端を司る究極龍', species: '古龍種', element: 'DRAGON', rarity: 'ULTIMATE', level: 270, hp: 780000, atk: 4650, def: 2380, spd: 940, iconSymbol: 'whatshot' },
    { name: '絶対零帝・アルティマグラキエス', title: 'ULTIMATE級 · 時空を凍らす究極氷帝', species: '氷竜種', element: 'ICE', rarity: 'ULTIMATE', level: 266, hp: 720000, atk: 4480, def: 2450, spd: 880, iconSymbol: 'ac_unit' },
    { name: '天極聖皇・セレスティアルセラフ', title: 'ULTIMATE級 · 天界の頂に座す究極熾天使', species: '星霊系', element: 'HOLY', rarity: 'ULTIMATE', level: 274, hp: 760000, atk: 4720, def: 2300, spd: 980, iconSymbol: 'auto_awesome' },
  ] as Array<{ name: string; title: string; species: string; element: ElementType; rarity: Rarity; level: number; hp: number; atk: number; def: number; spd: number; iconSymbol: string }>
).map((seed, idx) => ({
  id: `m_iconic_ht_${idx + 1}`,
  name: seed.name,
  title: seed.title,
  species: seed.species,
  element: seed.element,
  rarity: seed.rarity,
  level: seed.level,
  exp: 0,
  maxExp: seed.level * 120,
  hp: seed.hp,
  maxHp: seed.hp,
  mp: 400 + seed.level * 15,
  maxMp: 400 + seed.level * 15,
  atk: seed.atk,
  def: seed.def,
  spd: seed.spd,
  friendship: 50,
  iconSymbol: seed.iconSymbol,
  scoutRate: seed.rarity === 'ULTIMATE' ? 1 : 2,
  skills: getMonsterSkills(seed.species, seed.element, seed.rarity),
  parts: [
    {
      id: `p_iconic_ht_${idx + 1}_1`,
      name: '星核王冠',
      hp: Math.floor(seed.hp * 0.25),
      maxHp: Math.floor(seed.hp * 0.25),
      broken: false,
      dropReward: { name: seed.rarity === 'EARTH' ? '創世の結晶' : seed.rarity === 'UNIVERSE' ? '虚空の結晶' : 'アルティマヒドラの鱗', count: 2 },
    },
  ],
  carveRewards: [
    { name: seed.rarity === 'EARTH' ? 'テクトニックゴーレムの鱗' : seed.rarity === 'UNIVERSE' ? '紅星の結晶' : '創世の結晶', chance: 0.7, count: 2 },
    { name: seed.rarity === 'EARTH' ? '星海の結晶' : seed.rarity === 'UNIVERSE' ? '虚空の結晶' : '無限の嵐晶', chance: 0.45, count: 1 },
  ],
}));

// Apply a gentle global ATK buff (+25% for R+, keeping early N/UC fair)
function applyGlobalEnemyAtkBuff(monsters: Monster[]): Monster[] {
  const skip = new Set<Rarity>(['N', 'UC']);
  return monsters.map(m => {
    if (skip.has(m.rarity) || m.id.startsWith('m_tr_') || m.id.startsWith('m_exp200_') || m.id.startsWith('m_iconic_ht_')) {
      return m;
    }
    return { ...m, atk: Math.max(m.atk + 4, Math.round(m.atk * 1.32)) };
  });
}

function applyGlobalDropRateBoost(monsters: Monster[]): Monster[] {
  return monsters.map(m => ({
    ...m,
    carveRewards: m.carveRewards.map(r => {
      const rawChance = r.chance > 1 ? r.chance / 100 : r.chance;
      const boosted = Math.min(1, Number(Math.max(rawChance + 0.3, rawChance * 1.65, 0.58).toFixed(2)));
      const nextCount = r.count >= 2 ? r.count : boosted >= 0.9 ? 2 : 1;
      return { ...r, chance: boosted, count: nextCount };
    }),
  }));
}

// Additional 100 expansion monsters (m_exp100_001 ~ m_exp100_100) including ETR, GXR, EX, INFINITY, INF+
const EXP_100_PREFIXES = [
  '蒼炎', '氷獄', '雷帝', '聖輝', '漆黒', '星海', '大地', '銀河', '永遠', '超絶',
  '深淵', '虚空', '天界', '極光', '龍脈', '創世', '超新星', '時空', '幻影', '終極',
];
const EXP_100_SPECIES = [
  { name: 'ドラゴン', species: '古龍種', icon: 'whatshot' },
  { name: 'フェンリル', species: '牙竜種', icon: 'pets' },
  { name: 'フェニックス', species: '飛竜種', icon: 'flare' },
  { name: 'ベヒーモス', species: '獣竜種', icon: 'shield' },
  { name: 'セラフ', species: '星霊系', icon: 'auto_awesome' },
];
const EXP_100_RARITIES: Rarity[] = [
  'SR', 'SSR', 'UR', 'LR', 'SEC', 'GOD', 'GOD+', 'EARTH', 'UNIVERSE', 'ULTIMATE',
  'ETR', 'GXR', 'EX', 'INFINITY', 'INF+',
];
const EXP_100_ELEMS: ElementType[] = ['FIRE', 'ICE', 'THUNDER', 'HOLY', 'DARK', 'DRAGON', 'WATER', 'NONE'];

const EXPANSION_MONSTERS_100: Monster[] = Array.from({ length: 100 }, (_, i) => {
  const pref = EXP_100_PREFIXES[i % EXP_100_PREFIXES.length];
  const sp = EXP_100_SPECIES[Math.floor(i / EXP_100_PREFIXES.length) % EXP_100_SPECIES.length];
  const rarityIdx = Math.min(EXP_100_RARITIES.length - 1, Math.floor((i / 100) * EXP_100_RARITIES.length));
  const rarity = EXP_100_RARITIES[rarityIdx];
  const elem = EXP_100_ELEMS[i % EXP_100_ELEMS.length];
  const tierScale = rarityIdx + 1; // 1..15
  const level = 45 + rarityIdx * 22 + (i % 12);
  const hp = Math.round(Math.pow(tierScale, 2.95) * 480 + (i % 7) * 6500);
  const atk = Math.round(Math.pow(tierScale, 2.1) * 32 + rarityIdx * 220);
  const def = Math.round(Math.pow(tierScale, 1.95) * 18 + rarityIdx * 115);
  const spd = Math.round(65 + rarityIdx * 78 + (i % 10) * 12);
  const rLabel = rarity === 'INFINITY' ? 'INF' : rarity;
  const mat1 = rarityIdx >= 12 ? '無限の嵐晶' : rarityIdx >= 9 ? '創世の結晶' : rarityIdx >= 6 ? '星海の結晶' : '飛竜の重殻';
  const mat2 = rarityIdx >= 13 ? '蝕日の灰鱗' : rarityIdx >= 10 ? 'アルティマヒドラの鱗' : rarityIdx >= 7 ? '虚空の結晶' : '古龍の血晶';

  return {
    id: `m_exp100_${String(i + 1).padStart(3, '0')}`,
    name: `${pref}・${sp.name}【${rLabel}】`,
    title: `${rLabel}級 · 新域より現れし百獣の覇者`,
    species: sp.species,
    element: elem,
    rarity,
    level,
    exp: 0,
    maxExp: level * 110,
    hp,
    maxHp: hp,
    mp: 180 + level * 12,
    maxMp: 180 + level * 12,
    atk,
    def,
    spd,
    friendship: 50,
    iconSymbol: sp.icon,
    scoutRate: rarityIdx >= 12 ? 1 : rarityIdx >= 8 ? 2 : rarityIdx >= 4 ? 6 : 14,
    skills: getMonsterSkills(sp.species, elem, rarity),
    parts: [
      {
        id: `p_exp100_${i + 1}_1`,
        name: rarityIdx >= 11 ? '星核王冠' : '堅硬なる角',
        hp: Math.max(500, Math.floor(hp * 0.25)),
        maxHp: Math.max(500, Math.floor(hp * 0.25)),
        broken: false,
        dropReward: { name: mat2, count: rarityIdx >= 11 ? 2 : 1 },
      },
    ],
    carveRewards: [
      { name: mat1, chance: 0.72, count: rarityIdx >= 11 ? 2 : 1 },
      { name: mat2, chance: 0.5, count: 1 },
    ],
  };
});

export const MONSTERS_DATABASE: Monster[] = applyGlobalDropRateBoost(
  attachFoodDrops(
    attach50ExpansionMaterials([...applyGlobalEnemyAtkBuff(_BASE_MONSTERS), ...ICONIC_EXTRA_HIGH_TIER, ...EXPANSION_MONSTERS_100])
  )
);

let _cachedDropMap: Map<string, MaterialDropSource[]> | null = null;

export function getMaterialDropMap(): Map<string, MaterialDropSource[]> {
  if (_cachedDropMap) return _cachedDropMap;
  const map = new Map<string, MaterialDropSource[]>();

  const add = (materialName: string, src: MaterialDropSource) => {
    const arr = map.get(materialName) || [];
    arr.push(src);
    map.set(materialName, arr);
  };

  for (const m of MONSTERS_DATABASE) {
    for (const r of m.carveRewards) {
      add(r.name, {
        monsterId: m.id,
        monsterName: m.name,
        monsterRarity: m.rarity,
        monsterSpecies: m.species,
        monsterElement: m.element,
        sourceType: 'CARVE',
        sourceLabel: '剥ぎ取り',
        chance: r.chance,
        count: r.count,
      });
    }
    if (m.parts) {
      for (const p of m.parts) {
        add(p.dropReward.name, {
          monsterId: m.id,
          monsterName: m.name,
          monsterRarity: m.rarity,
          monsterSpecies: m.species,
          monsterElement: m.element,
          sourceType: 'PART',
          sourceLabel: `部位破壊: ${p.name}`,
          chance: 1,
          count: p.dropReward.count,
        });
      }
    }
  }

  _cachedDropMap = map;
  return map;
}

export function getMonstersDroppingMaterial(materialName: string): MaterialDropSource[] {
  return getMaterialDropMap().get(materialName) || [];
}

