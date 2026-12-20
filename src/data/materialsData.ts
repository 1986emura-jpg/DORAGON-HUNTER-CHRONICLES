import { Rarity } from '../types/game';

export interface MaterialCatalogEntry {
  id: string;
  name: string;
  rarity: Rarity;
  category: 'COMMON' | 'ELEMENTAL' | 'BEAST' | 'DRAGON' | 'ELDER' | 'ABYSS';
  sellPrice: number;
  description: string;
}

/**
 * +50 New Monster Materials (added across N -> INFINITY tiers)
 * Every entry is wired into monster carveRewards / part breaks in monstersData.ts
 * and scaled into weapon/armor Forge recipes.
 */
export const EXPANSION_50_MATERIALS: MaterialCatalogEntry[] = [
  // Common / Novice (10)
  { id: 'mat50_01', name: '鉄鉱石のかけら', rarity: 'N', category: 'COMMON', sellPrice: 12, description: '低ランク武具の鍛造に広く使われる扱いやすい鉄片。' },
  { id: 'mat50_02', name: '粗削りの牙', rarity: 'N', category: 'COMMON', sellPrice: 14, description: '小獣から採れるありふれた牙。' },
  { id: 'mat50_03', name: '粘着液の滴', rarity: 'N', category: 'COMMON', sellPrice: 12, description: 'スライム系が分泌する糊状の体液。' },
  { id: 'mat50_04', name: '軟質な羽毛', rarity: 'N', category: 'COMMON', sellPrice: 15, description: '小鳥竜の軽やかな羽毛。防具の裏地に最適。' },
  { id: 'mat50_05', name: '苔むした殻', rarity: 'N', category: 'COMMON', sellPrice: 16, description: '水辺の甲殻類から採れる硬めの殻。' },
  { id: 'mat50_06', name: '小さな魔石', rarity: 'UC', category: 'COMMON', sellPrice: 28, description: '淡い魔力を帯びた小さな鉱石。' },
  { id: 'mat50_07', name: '硬質な爪', rarity: 'UC', category: 'BEAST', sellPrice: 32, description: '研げば鋭利な刃になる獣の爪。' },
  { id: 'mat50_08', name: '上質な毛皮', rarity: 'UC', category: 'BEAST', sellPrice: 35, description: '防寒と衝撃吸収に優れた滑らかな毛皮。' },
  { id: 'mat50_09', name: '青銅の破片', rarity: 'UC', category: 'COMMON', sellPrice: 30, description: '遺跡の物質系から剥がれる青銅片。' },
  { id: 'mat50_10', name: '強靭な筋繊維', rarity: 'UC', category: 'BEAST', sellPrice: 38, description: '弓や双剣の束ねに重宝される頑丈な筋。' },

  // Mid / Elemental (12)
  { id: 'mat50_11', name: '燃えさしの鱗', rarity: 'R', category: 'ELEMENTAL', sellPrice: 80, description: '微熱を帯び続ける炎属性モンスターの鱗。' },
  { id: 'mat50_12', name: '清流の真珠', rarity: 'R', category: 'ELEMENTAL', sellPrice: 85, description: '澄んだ水気を秘めた丸い真珠。' },
  { id: 'mat50_13', name: '帯電した針毛', rarity: 'R', category: 'ELEMENTAL', sellPrice: 88, description: '触れると微電流が走る雷属性の毛。' },
  { id: 'mat50_14', name: '薄氷の結晶', rarity: 'R', category: 'ELEMENTAL', sellPrice: 84, description: '溶けにくい冷気の結晶。' },
  { id: 'mat50_15', name: '影纏いの翼膜', rarity: 'R', category: 'ELEMENTAL', sellPrice: 92, description: '光を通さない暗い翼膜。' },
  { id: 'mat50_16', name: '鋼鉄の甲殻', rarity: 'R', category: 'BEAST', sellPrice: 95, description: '鉄に匹敵する強度を誇る外殻。' },
  { id: 'mat50_17', name: '猛毒の嚢', rarity: 'SR', category: 'BEAST', sellPrice: 165, description: '扱いには注意を要する高濃度毒袋。' },
  { id: 'mat50_18', name: '紅蓮の炎袋', rarity: 'SR', category: 'ELEMENTAL', sellPrice: 180, description: '激しく燃える業火を封じた袋器官。' },
  { id: 'mat50_19', name: '激流の鱗片', rarity: 'SR', category: 'ELEMENTAL', sellPrice: 175, description: '水流を切り裂く海竜の上質な鱗。' },
  { id: 'mat50_20', name: '紫電の雷角', rarity: 'SR', category: 'ELEMENTAL', sellPrice: 195, description: '稲妻を集束させる鋭利な角。' },
  { id: 'mat50_21', name: '霜牙の破片', rarity: 'SR', category: 'ELEMENTAL', sellPrice: 185, description: '獲物を凍らせる極寒の大牙。' },
  { id: 'mat50_22', name: 'ミスリル鉱塊', rarity: 'SR', category: 'COMMON', sellPrice: 210, description: '軽量かつ驚異的な強度を持つ銀鉱。' },

  // High / Wyvern & Rare (12)
  { id: 'mat50_23', name: '飛竜の重殻', rarity: 'SSR', category: 'DRAGON', sellPrice: 420, description: '歴戦の飛竜から得られる厚手の重殻。' },
  { id: 'mat50_24', name: '飛竜の鋭翼爪', rarity: 'SSR', category: 'DRAGON', sellPrice: 450, description: '獲物を引き裂く巨大な翼の鉤爪。' },
  { id: 'mat50_25', name: '獄炎の紅玉', rarity: 'SSR', category: 'ELEMENTAL', sellPrice: 520, description: '火竜の体内で結晶化した燃える宝玉。' },
  { id: 'mat50_26', name: '蒼雷の碧玉', rarity: 'SSR', category: 'ELEMENTAL', sellPrice: 540, description: '雷狼竜の雷力を凝縮した青い玉。' },
  { id: 'mat50_27', name: '深海の蒼核', rarity: 'SSR', category: 'ELEMENTAL', sellPrice: 490, description: '深淵の海竜が持つ高水圧の核。' },
  { id: 'mat50_28', name: '白銀の聖羽', rarity: 'SSR', category: 'ELEMENTAL', sellPrice: 510, description: '聖なる光を放つ純白の剛羽。' },
  { id: 'mat50_29', name: 'アダマン鉄塊', rarity: 'UR', category: 'COMMON', sellPrice: 820, description: '通常の炉では溶かせない超硬金属。' },
  { id: 'mat50_30', name: '雷王の逆鱗', rarity: 'UR', category: 'DRAGON', sellPrice: 950, description: '上位の雷竜がごく稀に落とす逆鱗。' },
  { id: 'mat50_31', name: '氷帝の結晶心臓', rarity: 'UR', category: 'ELEMENTAL', sellPrice: 920, description: '永遠の零度を宿す凍てついた核。' },
  { id: 'mat50_32', name: '暗黒竜の邪眼', rarity: 'UR', category: 'DRAGON', sellPrice: 980, description: '闇の魔力を放つ恐るべき竜眼。' },
  { id: 'mat50_33', name: '古龍の硬骨', rarity: 'UR', category: 'ELDER', sellPrice: 880, description: '鋼よりも硬質な古龍種の重骨。' },
  { id: 'mat50_34', name: '王冠スライムの結晶', rarity: 'UR', category: 'COMMON', sellPrice: 860, description: '巨大スライムの王が宿す高純度核。' },

  // Master / Elder / God (10)
  { id: 'mat50_35', name: 'オリハルコン原石', rarity: 'LR', category: 'ELDER', sellPrice: 1850, description: '神話に語られる伝説の神金属。' },
  { id: 'mat50_36', name: '古龍の血晶', rarity: 'LR', category: 'ELDER', sellPrice: 2100, description: '古龍の脈動が凝縮した紅い結晶。' },
  { id: 'mat50_37', name: '黒龍の邪殻', rarity: 'LR', category: 'ELDER', sellPrice: 2400, description: '災厄の黒龍を覆う漆黒の剛殻。' },
  { id: 'mat50_38', name: '竜王の覇気晶', rarity: 'SEC', category: 'ELDER', sellPrice: 3600, description: '闇の覇者が纏う濃密な覇気の塊。' },
  { id: 'mat50_39', name: '星界の煌鱗', rarity: 'SEC', category: 'ELDER', sellPrice: 3400, description: '星光を反射する幻想的な古龍の鱗。' },
  { id: 'mat50_40', name: '神話の白金糸', rarity: 'SEC', category: 'ELDER', sellPrice: 3200, description: '神衣を紡ぐために不可欠な聖糸。' },
  { id: 'mat50_41', name: '滅尽神の剛角', rarity: 'GOD', category: 'ABYSS', sellPrice: 5800, description: '滅尽の絶竜が誇る破滅の大角。' },
  { id: 'mat50_42', name: '聖龍の輝玉', rarity: 'GOD', category: 'ABYSS', sellPrice: 6200, description: '天界の光を完全に封じた奇跡の玉。' },
  { id: 'mat50_43', name: '終焉の星屑鉱', rarity: 'GOD+', category: 'ABYSS', sellPrice: 9500, description: '砕け散った星々から採れる神域鉱石。' },
  { id: 'mat50_44', name: '原初神竜の逆鱗', rarity: 'GOD+', category: 'ABYSS', sellPrice: 12000, description: '創世神竜の喉元に宿る至高の逆鱗。' },

  // Abyss / Omega Endgame (6)
  { id: 'mat50_45', name: '深淵の黒核', rarity: 'GOD+', category: 'ABYSS', sellPrice: 11500, description: '深層ダンジョンの主が抱く闇の核。' },
  { id: 'mat50_46', name: '無限の嵐晶', rarity: 'INFINITY', category: 'ABYSS', sellPrice: 18500, description: '双魔剣テンペスト鍛造の鍵となる嵐結晶。' },
  { id: 'mat50_47', name: '蝕日の灰鱗', rarity: 'INFINITY', category: 'ABYSS', sellPrice: 19500, description: '日蝕の空を舞う覇竜から剥ぎ取る灰鱗。' },
  { id: 'mat50_48', name: 'クロノブレイクの欠片', rarity: 'INFINITY', category: 'ABYSS', sellPrice: 22000, description: '時空を裂く咆哮が生んだ希少結晶。' },
  { id: 'mat50_49', name: '創滅の竜血', rarity: 'INFINITY', category: 'ABYSS', sellPrice: 24000, description: '神域武具を鍛える際に注ぐ禁忌の竜血。' },
  { id: 'mat50_50', name: 'オメガクロニクルの聖核', rarity: 'INFINITY', category: 'ABYSS', sellPrice: 35000, description: '終焉覇竜の胸奥で脈打つ絶対終極の竜核。' },
];

export const EXPANSION_50_MATERIAL_MAP: Record<string, MaterialCatalogEntry> = Object.fromEntries(
  EXPANSION_50_MATERIALS.map(m => [m.name, m])
);
