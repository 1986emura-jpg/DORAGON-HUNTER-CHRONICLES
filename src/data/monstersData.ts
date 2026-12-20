import { Monster, MonsterPart, ElementType, Rarity, Skill } from '../types/game';
import { ALL_SKILLS } from './skillsData';

// Helper to get tailored skills based on monster species and element
function getMonsterSkills(species: string, element: ElementType, rarity: Rarity): Skill[] {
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

    if (rarity === 'GOD+' || rarity === 'GOD') {
      const godSkill = ALL_SKILLS.find(s => s.rarity === 'GOD+' || s.rarity === 'GOD')!;
      skills.unshift(godSkill);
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
  { name: 'クソ雑魚スライム', title: '路傍の最弱ゲル生物 (Weak Slime)', species: 'スライム系', element: 'WATER' as ElementType, hp: 28, atk: 5, def: 2, spd: 3, icon: 'water_drop' },
  { name: '毛玉ネズミ', title: '草むらに潜む小齧歯 (Furry Mouse)', species: '牙獣種', element: 'NONE' as ElementType, hp: 32, atk: 6, def: 3, spd: 7, icon: 'pets' },
  { name: 'よたよた草トカゲ', title: '足元を這う無害な小蜥蜴 (Grass Lizard)', species: 'ドラゴン系', element: 'NONE' as ElementType, hp: 36, atk: 7, def: 4, spd: 4, icon: 'eco' },
  { name: '弱小バット', title: '昼間にふらつく小蝙蝠 (Tiny Bat)', species: '鳥竜種', element: 'DARK' as ElementType, hp: 26, atk: 6, def: 2, spd: 8, icon: 'flutter_dash' },
  { name: 'ぬめぬめミミズ', title: '土中の鈍足小虫 (Slime Worm)', species: 'スライム系', element: 'WATER' as ElementType, hp: 40, atk: 4, def: 5, spd: 2, icon: 'water_drop' },
  { name: '迷子のひよこ鳥', title: '巣から落ちた小鳥 (Lost Chick)', species: '鳥竜種', element: 'NONE' as ElementType, hp: 30, atk: 5, def: 3, spd: 6, icon: 'flutter_dash' },
  { name: 'モグラ小僧', title: '砂山を掘る小動物 (Mole Kid)', species: '牙獣種', element: 'NONE' as ElementType, hp: 38, atk: 8, def: 5, spd: 4, icon: 'pets' },
  { name: 'ヒョロヒョロきのこ', title: '胞子をまき散らす菌類 (Fungus)', species: '物質系', element: 'WATER' as ElementType, hp: 34, atk: 6, def: 4, spd: 3, icon: 'spa' },
  { name: '錆びた小カニ', title: '水たまりに棲む甲殻小ガニ (Tiny Crab)', species: '海竜種', element: 'WATER' as ElementType, hp: 40, atk: 7, def: 7, spd: 3, icon: 'tsunami' },
  { name: 'プヨプヨくらげ', title: '波打ち際を漂う小クラゲ (Puyo Jelly)', species: 'スライム系', element: 'WATER' as ElementType, hp: 32, atk: 5, def: 3, spd: 5, icon: 'water_drop' },
  { name: 'ノロマなカタツムリ', title: '殻にこもる弱小軟体 (Slow Snail)', species: '物質系', element: 'WATER' as ElementType, hp: 42, atk: 4, def: 8, spd: 1, icon: 'eco' },
  { name: 'ピョンピョン蛙', title: '小川で跳ねる小蛙 (Jumping Frog)', species: '海竜種', element: 'WATER' as ElementType, hp: 33, atk: 6, def: 3, spd: 7, icon: 'tsunami' },
  { name: 'トゲトゲ小ハリネズミ', title: '丸まって威嚇する小獣 (Hedgehog)', species: '牙獣種', element: 'NONE' as ElementType, hp: 35, atk: 8, def: 6, spd: 4, icon: 'pets' },
  { name: 'フニャフニャ毛虫', title: '葉っぱをかじる芋虫 (Caterpillar)', species: 'スライム系', element: 'NONE' as ElementType, hp: 28, atk: 5, def: 2, spd: 2, icon: 'eco' },
  { name: '迷走ダンゴムシ', title: '転がる丸虫 (Pillbug)', species: '物質系', element: 'NONE' as ElementType, hp: 38, atk: 5, def: 9, spd: 2, icon: 'shield' },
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
    { name: 'キングスライム', title: '合体スライムの王 (King Slime)', species: 'スライム系', element: 'WATER' as ElementType, rarity: 'SR' as Rarity, hp: 950, atk: 45, def: 55, spd: 25 },
    { name: 'リオレウス', title: '大空の王者 (King of the Skies)', species: '飛竜種', element: 'FIRE' as ElementType, rarity: 'SSR' as Rarity, hp: 2200, atk: 120, def: 85, spd: 90 },
    { name: 'ジンオウガ', title: '雷狼竜 (Thunder Wolf Wyvern)', species: '牙竜種', element: 'THUNDER' as ElementType, rarity: 'SSR' as Rarity, hp: 2400, atk: 135, def: 90, spd: 110 },
    { name: '黒龍 ミラボレアス', title: '災厄の黒龍 (Fatalis)', species: '古龍種', element: 'DRAGON' as ElementType, rarity: 'LR' as Rarity, hp: 12000, atk: 450, def: 320, spd: 220 },
    { name: '竜王', title: '悪魔を統べる魔竜の覇王 (Dragonlord)', species: 'ドラゴン系', element: 'DARK' as ElementType, rarity: 'SEC' as Rarity, hp: 15000, atk: 520, def: 380, spd: 250 },
    { name: '滅尽の絶竜 バハムート', title: '世界破滅を司る終焉古龍 (Bahamut)', species: '古龍種', element: 'DRAGON' as ElementType, rarity: 'GOD' as Rarity, hp: 25000, atk: 680, def: 500, spd: 320 },
    { name: '終焉創世竜 アポカリプス・ゼノ', title: '全宇宙の頂点に君臨する超越原初神竜', species: '古龍種', element: 'HOLY' as ElementType, rarity: 'GOD+' as Rarity, hp: 50000, atk: 990, def: 750, spd: 450 },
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
    const hp = level * 120 + 80;
    const atk = level * 8 + 15;
    const def = level * 6 + 10;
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

export const MONSTERS_DATABASE: Monster[] = generate200Monsters();
