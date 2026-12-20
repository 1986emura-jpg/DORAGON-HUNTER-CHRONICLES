import { Armor, ElementType, Rarity } from '../types/game';

export const STARTER_ARMOR: Armor = {
  id: 'a_starter_cloth',
  name: 'ボロの布服',
  rarity: 'N',
  level: 1,
  maxLevel: 10,
  limitBreak: 0,
  def: 2,
  spd: 0,
  resistances: {},
  setSkill: 'なし（初期装備）',
  requiredMaterials: [],
  cost: 0,
  description: '着古した破れかけの布服。防御力は微々たるものだが、裸よりはマシ。',
  isCraftable: false,
};

export function generate300Armors(): Armor[] {
  const armors: Armor[] = [STARTER_ARMOR];

  const SPECIAL_ARMORS: Array<Partial<Armor> & { name: string; rarity: Rarity; def: number; spd: number; skill: string }> = [
    // INFINITY (INF)
    { name: '虚空神衣・インフィニティゼロ', rarity: 'INFINITY', def: 1550, spd: 210, skill: '無限障壁（全被ダメージ90%軽減・毎ターンHP500回復）' },
    { name: '創滅竜甲・無窮の覇衣', rarity: 'INFINITY', def: 1620, spd: 185, skill: '無限覚醒（攻撃力+400・会心率+40%・状態異常完全無効）' },

    // GOD+
    { name: '創世神衣 エターナル・オリハルコン', rarity: 'GOD+', def: 850, spd: 120, skill: '全知全能の福音（全被ダメージ80%軽減・毎ターンHP200回復）' },
    { name: '終焉黒龍神甲 アポカリプス', rarity: 'GOD+', def: 880, spd: 70, skill: '超越神力（攻撃力+200・会心率+60%・根性発動）' },

    // GOD
    { name: 'ロトの神鎧・真打', rarity: 'GOD', def: 520, spd: 50, skill: '大勇者の神加護（全属性耐性+40・毎ターンHP120回復）' },
    { name: '天空の神鎧', rarity: 'GOD', def: 500, spd: 55, skill: '天空の福音（受ける全ダメージ半減・テンション上昇速度2倍）' },
    { name: '黒龍重甲 ミラアンセス【神威】', rarity: 'GOD', def: 540, spd: 30, skill: '真・超越（全スキル上限解放・攻撃力+120）' },
    { name: 'メタルキングの神聖鎧', rarity: 'GOD', def: 600, spd: 80, skill: '真・メタルボディ（全属性ダメージを70%軽減・すばやさ+50）' },

    // SEC & LR
    { name: '竜王の漆黒覇衣', rarity: 'SEC', def: 430, spd: 65, skill: '闇の覇気（闇耐性+50・攻撃力+80）' },
    { name: '星界古龍の聖甲', rarity: 'LR', def: 380, spd: 45, skill: '古龍の護り（全属性耐性+25・防御強化極）' },

    // Early craftable UC armors
    { name: 'ハンターレザー', rarity: 'UC', def: 8, spd: 2, skill: '剥ぎ取り小名人（素材ドロップ率+10%）', isCraftable: true },
    { name: 'アイアンアーマー', rarity: 'UC', def: 14, spd: -1, skill: '防御強化 Lv1（しゅび力+5）', isCraftable: true },
    { name: 'ボーンメイル', rarity: 'UC', def: 12, spd: 1, skill: '体力増強 Lv1（最大HP+20）', isCraftable: true },
  ];

  SPECIAL_ARMORS.forEach((spec, idx) => {
    const easyRecipe =
      spec.name === 'ハンターレザー'
        ? { cost: 70, mats: [{ name: '小さな獣毛', count: 1 }, { name: '薄い皮', count: 1 }] }
        : spec.name === 'アイアンアーマー'
        ? { cost: 110, mats: [{ name: '鉄鉱石のかけら', count: 2 }] }
        : spec.name === 'ボーンメイル'
        ? { cost: 95, mats: [{ name: '粗削りの牙', count: 2 }] }
        : { cost: 200, mats: [{ name: '小さな獣毛', count: 2 }] };

    armors.push({
      id: `a_spec_${idx + 1}`,
      name: spec.name,
      rarity: spec.rarity,
      level: 1,
      maxLevel: spec.rarity === 'INFINITY' ? 50 : spec.rarity.includes('GOD') ? 30 : 20,
      limitBreak: 0,
      def: spec.def,
      spd: spec.spd,
      resistances: { FIRE: 15, WATER: 15, THUNDER: 15, DRAGON: 15, HOLY: 30 },
      setSkill: spec.skill,
      cost: spec.isCraftable ? easyRecipe.cost : 0,
      requiredMaterials: spec.isCraftable ? easyRecipe.mats : [],
      description: `至高の防具。${spec.skill}`,
      isCraftable: spec.isCraftable || false,
      isGachaExclusive: !spec.isCraftable,
    });
  });

  const THEMES = [
    'チェイン', 'アロイ', '火竜', '水竜', '雷狼', '氷牙', '迅竜', '轟竜',
    '鋼龍', '炎王', '滅尽', 'スライム', 'ミスリル', 'アダマン', 'オリハルコン',
    '神聖騎士', '冥府守護', '黒曜石', '白銀竜', '天魔', '紅蓮帝', '蒼雷神',
    '翡翠竜', '暁光', '黄昏', '星屑', '月影', '夜桜', '虚空', '白虎',
    '玄武', '朱雀', '青龍', '麒麟', '劫火', '氷結', '雷霆', '聖光',
    '幻影', '無限',
  ];

  const STYLES = ['メイル', 'プレート', 'ローブ', 'グリーブ', 'クローク', 'マント', 'アーマー', 'キュイラス'];
  const RARITIES: Rarity[] = ['N', 'UC', 'R', 'SR', 'SSR', 'UR', 'LR', 'SEC', 'GOD', 'GOD+', 'INFINITY'];
  const ELEMENTS: ElementType[] = ['FIRE', 'WATER', 'THUNDER', 'ICE', 'DRAGON', 'HOLY', 'DARK'];

  const ARMOR_FORGE_POOL: Record<Rarity, { cost: number; mats: string[]; counts: [number, number] }> = {
    N: { cost: 40, mats: ['薄い皮', '苔むした殻', '軟質な羽毛'], counts: [1, 1] },
    UC: { cost: 110, mats: ['上質な毛皮', '青銅の破片', '強靭な筋繊維', '小さな魔石'], counts: [1, 2] },
    R: { cost: 420, mats: ['鋼鉄の甲殻', '清流の真珠', '薄氷の結晶', '影纏いの翼膜'], counts: [2, 2] },
    SR: { cost: 1200, mats: ['ミスリル鉱塊', '激流の鱗片', '紅蓮の炎袋', '紫電の雷角', '霜牙の破片'], counts: [2, 3] },
    SSR: { cost: 3600, mats: ['飛竜の重殻', '深海の蒼核', '白銀の聖羽', '獄炎の紅玉', '蒼雷の碧玉'], counts: [3, 4] },
    UR: { cost: 9800, mats: ['アダマン鉄塊', '古龍の硬骨', '氷帝の結晶心臓', '暗黒竜の邪眼', '王冠スライムの結晶'], counts: [3, 5] },
    LR: { cost: 26000, mats: ['オリハルコン原石', '黒龍の邪殻', '古龍の血晶'], counts: [4, 6] },
    SEC: { cost: 49000, mats: ['神話の白金糸', '星界の煌鱗', '竜王の覇気晶'], counts: [5, 7] },
    GOD: { cost: 82000, mats: ['滅尽神の剛角', '聖龍の輝玉', '神話の白金糸', '黒龍の邪殻'], counts: [5, 8] },
    'GOD+': { cost: 128000, mats: ['終焉の星屑鉱', '原初神竜の逆鱗', '深淵の黒核', '聖龍の輝玉'], counts: [6, 9] },
    INFINITY: { cost: 195000, mats: ['無限の嵐晶', '蝕日の灰鱗', '創滅の竜血', 'オメガクロニクルの聖核'], counts: [6, 10] },
  };

  const usedNames = new Set(armors.map(a => a.name));
  let idx = 0;

  while (armors.length < 300) {
    const num = armors.length;
    const theme = THEMES[idx % THEMES.length];
    const style = STYLES[Math.floor(idx / THEMES.length) % STYLES.length];
    let candidateName = `${theme}${style}`;
    if (usedNames.has(candidateName)) {
      candidateName = `${theme}${style}・${num + 1}型`;
    }
    usedNames.add(candidateName);

    const rarityIdx = Math.min(RARITIES.length - 1, Math.floor((num / 299) * RARITIES.length));
    const rarity = RARITIES[rarityIdx];
    const isCraftable = num <= 240;

    const tierBonus =
      rarity === 'INFINITY' ? 920 :
      rarity === 'GOD+' ? 520 :
      rarity === 'GOD' ? 350 :
      rarity === 'SEC' ? 260 :
      rarity === 'LR' ? 195 :
      rarity === 'UR' ? 130 :
      rarity === 'SSR' ? 85 :
      rarity === 'SR' ? 48 :
      rarity === 'R' ? 24 :
      rarity === 'UC' ? 10 : 3;

    const def = Math.floor(num * 1.9) + tierBonus;
    const spd = (idx % 10) - 2 + (style === 'ローブ' || style === 'クローク' ? 6 : style === 'プレート' ? -2 : 2);
    const e1 = ELEMENTS[idx % ELEMENTS.length];
    const e2 = ELEMENTS[(idx + 2) % ELEMENTS.length];

    const pool = ARMOR_FORGE_POOL[rarity];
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

    armors.push({
      id: `a_gen_${num + 1}`,
      name: candidateName,
      rarity,
      level: 1,
      maxLevel: rarity === 'INFINITY' ? 50 : rarity.includes('GOD') ? 30 : 20,
      limitBreak: 0,
      def,
      spd,
      resistances: {
        [e1]: 10 + (idx * 3) % 20,
        [e2]: 5 + (idx * 2) % 15,
      },
      setSkill: `守護強化 Lv${(num % 5) + 1}（防御力+${Math.floor(def / 5)}）`,
      cost: isCraftable ? pool.cost + (num % 5) * Math.floor(pool.cost * 0.08) : 0,
      requiredMaterials: reqMats,
      description: `${theme}の硬質素材で仕立てられた${style}。`,
      isCraftable,
      isGachaExclusive: !isCraftable,
    });

    idx++;
  }

  return armors;
}

export const ARMORS_DATABASE: Armor[] = generate300Armors();
