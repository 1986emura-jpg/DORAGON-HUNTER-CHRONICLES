import { Accessory, AccessoryEffect, ElementType, Rarity } from '../types/game';

interface AccessorySeed {
  name: string;
  rarity: Rarity;
  element: ElementType;
  iconSymbol: string;
  cost: number;
  mats: Array<{ name: string; count: number }>;
  effects: AccessoryEffect;
  description: string;
}

const SEEDS: AccessorySeed[] = [
  // ==================== N (8) ====================
  { name: '革の腕輪', rarity: 'N', element: 'NONE', iconSymbol: 'adjust', cost: 400, mats: [{ name: '薄い皮', count: 2 }], effects: { atkPct: 3 }, description: '攻撃力を3%上昇させる旅人の腕輪。' },
  { name: '木の護符', rarity: 'N', element: 'NONE', iconSymbol: 'shield', cost: 400, mats: [{ name: '小さな獣毛', count: 2 }], effects: { defPct: 4 }, description: '防御力を4%上昇させる素朴な護符。' },
  { name: '羽根のブローチ', rarity: 'N', element: 'NONE', iconSymbol: 'air', cost: 450, mats: [{ name: '小さな獣毛', count: 2 }, { name: '薄い皮', count: 1 }], effects: { spdPct: 5 }, description: '素早さを5%上昇させる軽やかな飾り。' },
  { name: '鉄の指輪', rarity: 'N', element: 'NONE', iconSymbol: 'radio_button_unchecked', cost: 500, mats: [{ name: '鉄鉱石のかけら', count: 2 }], effects: { atkPct: 4, hpPct: 3 }, description: '攻撃力+4%・最大HP+3%の頑丈な指輪。' },
  { name: '牙の首飾り', rarity: 'N', element: 'NONE', iconSymbol: 'bolt', cost: 550, mats: [{ name: '粗削りの牙', count: 2 }], effects: { critRate: 3 }, description: '会心率を3%高める獣牙の首飾り。' },
  { name: '旅人の活力玉', rarity: 'N', element: 'WATER', iconSymbol: 'water_drop', cost: 500, mats: [{ name: '薄い皮', count: 2 }, { name: '鉄鉱石のかけら', count: 1 }], effects: { hpPct: 5, regenHpPct: 2 }, description: '最大HP+5%、毎ターンHP2%回復。' },
  { name: '青銅の耳飾り', rarity: 'N', element: 'THUNDER', iconSymbol: 'hearing', cost: 550, mats: [{ name: '鉄鉱石のかけら', count: 2 }], effects: { mpPct: 6, regenMp: 2 }, description: '最大MP+6%、毎ターンMP+2回復。' },
  { name: '見習いの幸運鈴', rarity: 'N', element: 'HOLY', iconSymbol: 'notifications', cost: 600, mats: [{ name: '小さな獣毛', count: 3 }], effects: { dropLuck: 8, evasion: 2 }, description: 'ドロップ運+8%・回避率+2%。' },

  // ==================== UC (8) ====================
  { name: '青銅の力帯', rarity: 'UC', element: 'NONE', iconSymbol: 'fitness_center', cost: 1200, mats: [{ name: '青銅の破片', count: 3 }], effects: { atkPct: 5 }, description: '攻撃力を5%上昇させる青銅製の帯。' },
  { name: '毛皮の守護マント', rarity: 'UC', element: 'ICE', iconSymbol: 'security', cost: 1200, mats: [{ name: '上質な毛皮', count: 3 }], effects: { defPct: 6, damageCut: 3 }, description: '防御力+6%・被ダメ軽減+3%。' },
  { name: '蜥蜴皮のアンクレット', rarity: 'UC', element: 'FIRE', iconSymbol: 'sprint', cost: 1400, mats: [{ name: 'ドスリザードの皮', count: 2 }], effects: { spdPct: 8, evasion: 3 }, description: '素早さ+8%・回避率+3%。' },
  { name: '骨彫りの闘牙', rarity: 'UC', element: 'NONE', iconSymbol: 'sports_mma', cost: 1500, mats: [{ name: 'ドスリザードの骨', count: 2 }], effects: { atkPct: 5, critRate: 4 }, description: '攻撃力+5%・会心率+4%。' },
  { name: '解毒の翡翠輪', rarity: 'UC', element: 'WATER', iconSymbol: 'health_and_safety', cost: 1800, mats: [{ name: '青銅の破片', count: 2 }, { name: 'ドスリザードの皮', count: 2 }], effects: { statusImmune: true, defPct: 3 }, description: '状態異常・デバフを完全無効化する翡翠の指輪。' },
  { name: '知恵の魔石ブローチ', rarity: 'UC', element: 'THUNDER', iconSymbol: 'diamond', cost: 1400, mats: [{ name: '青銅の破片', count: 2 }, { name: '上質な毛皮', count: 1 }], effects: { mpPct: 10, regenMp: 4 }, description: '最大MP+10%・毎ターンMP+4回復。' },
  { name: '狩人の探知鏡', rarity: 'UC', element: 'NONE', iconSymbol: 'search', cost: 1500, mats: [{ name: 'ドスリザードの骨', count: 2 }, { name: '青銅の破片', count: 1 }], effects: { dropLuck: 14, critRate: 3 }, description: 'ドロップ運+14%・会心率+3%。' },
  { name: '活泉のペンダント', rarity: 'UC', element: 'WATER', iconSymbol: 'favorite', cost: 1600, mats: [{ name: '上質な毛皮', count: 2 }, { name: 'ドスリザードの皮', count: 1 }], effects: { hpPct: 8, regenHpPct: 3 }, description: '最大HP+8%・毎ターンHP3%回復。' },

  // ==================== R (8) ====================
  { name: '炎鱗の腕輪', rarity: 'R', element: 'FIRE', iconSymbol: 'local_fire_department', cost: 3200, mats: [{ name: '燃えさしの鱗', count: 3 }], effects: { atkPct: 8, critDamage: 10 }, description: '攻撃力+8%・会心倍率+10%。' },
  { name: '清流の真珠環', rarity: 'R', element: 'WATER', iconSymbol: 'water_drop', cost: 3200, mats: [{ name: '清流の真珠', count: 3 }], effects: { statusImmune: true, hpPct: 6, regenHpPct: 3 }, description: 'デバフ無効化・HP+6%・毎ターンHP3%回復。' },
  { name: '灼熱の牙チャーム', rarity: 'R', element: 'FIRE', iconSymbol: 'whatshot', cost: 3500, mats: [{ name: '燃えさしの鱗', count: 2 }, { name: 'ドスリザードの骨', count: 2 }], effects: { atkPct: 9, statusInflict: 8 }, description: '攻撃力+9%・異常付与率+8%。' },
  { name: '水鏡の守護印', rarity: 'R', element: 'WATER', iconSymbol: 'verified_user', cost: 3500, mats: [{ name: '清流の真珠', count: 2 }, { name: 'ドスリザードの皮', count: 2 }], effects: { defPct: 10, damageCut: 5 }, description: '防御力+10%・被ダメ軽減+5%。' },
  { name: '疾風の翼飾り', rarity: 'R', element: 'THUNDER', iconSymbol: 'air', cost: 3600, mats: [{ name: '燃えさしの鱗', count: 2 }, { name: '清流の真珠', count: 2 }], effects: { spdPct: 12, evasion: 5 }, description: '素早さ+12%・回避率+5%。' },
  { name: '闘志の紅指輪', rarity: 'R', element: 'FIRE', iconSymbol: 'flare', cost: 3800, mats: [{ name: '燃えさしの鱗', count: 3 }, { name: 'ドスリザードの皮', count: 2 }], effects: { critRate: 8, critDamage: 12 }, description: '会心率+8%・会心倍率+12%。' },
  { name: '魔導士の泉耳飾り', rarity: 'R', element: 'WATER', iconSymbol: 'auto_awesome', cost: 3400, mats: [{ name: '清流の真珠', count: 3 }], effects: { mpPct: 14, regenMp: 6 }, description: '最大MP+14%・毎ターンMP+6回復。' },
  { name: '秘宝探しの羅針盤', rarity: 'R', element: 'NONE', iconSymbol: 'explore', cost: 3900, mats: [{ name: '清流の真珠', count: 2 }, { name: '燃えさしの鱗', count: 2 }], effects: { dropLuck: 22, bossDmgPct: 8 }, description: 'ドロップ運+22%・ボス特攻+8%。' },

  // ==================== SR (8) ====================
  { name: '王冠スライムの結晶環', rarity: 'SR', element: 'HOLY', iconSymbol: 'workspace_premium', cost: 7500, mats: [{ name: '王冠スライムの結晶', count: 2 }], effects: { statusImmune: true, hpPct: 10, mpPct: 10 }, description: 'デバフ完全無効・最大HP/MP+10%。' },
  { name: '紫電の雷角ピアス', rarity: 'SR', element: 'THUNDER', iconSymbol: 'electric_bolt', cost: 7800, mats: [{ name: '紫電の雷角', count: 2 }], effects: { atkPct: 11, spdPct: 10 }, description: '攻撃力+11%・素早さ+10%。' },
  { name: '王者甲殻の護符', rarity: 'SR', element: 'NONE', iconSymbol: 'shield', cost: 7600, mats: [{ name: 'キングスライムの甲殻', count: 3 }], effects: { defPct: 14, damageCut: 8 }, description: '防御力+14%・被ダメ軽減+8%。' },
  { name: '雷鳴の会心印', rarity: 'SR', element: 'THUNDER', iconSymbol: 'bolt', cost: 8200, mats: [{ name: '紫電の雷角', count: 2 }, { name: 'キングスライムの鱗', count: 2 }], effects: { critRate: 12, critDamage: 18 }, description: '会心率+12%・会心倍率+18%。' },
  { name: '王冠の再生首飾り', rarity: 'SR', element: 'WATER', iconSymbol: 'healing', cost: 8500, mats: [{ name: 'キングスライムの神玉', count: 2 }], effects: { hpPct: 12, regenHpPct: 5, regenMp: 5 }, description: 'HP+12%・毎ターンHP5% / MP+5回復。' },
  { name: '幻影の閃避足輪', rarity: 'SR', element: 'DARK', iconSymbol: 'visibility_off', cost: 7900, mats: [{ name: 'キングスライムの鱗', count: 3 }], effects: { evasion: 10, spdPct: 12 }, description: '回避率+10%・素早さ+12%。' },
  { name: '紫毒の呪針', rarity: 'SR', element: 'DARK', iconSymbol: 'science', cost: 8100, mats: [{ name: '紫電の雷角', count: 2 }, { name: '王冠スライムの結晶', count: 1 }], effects: { statusInflict: 16, atkPct: 8 }, description: '異常付与率+16%・攻撃力+8%。' },
  { name: '竜討の証・SR', rarity: 'SR', element: 'DRAGON', iconSymbol: 'military_tech', cost: 8800, mats: [{ name: 'キングスライムの神玉', count: 1 }, { name: '紫電の雷角', count: 2 }], effects: { bossDmgPct: 15, atkPct: 9 }, description: 'ボス特攻+15%・攻撃力+9%。' },

  // ==================== SSR (8) ====================
  { name: '獄炎の紅玉リング', rarity: 'SSR', element: 'FIRE', iconSymbol: 'local_fire_department', cost: 16000, mats: [{ name: '獄炎の紅玉', count: 2 }], effects: { atkPct: 15, critRate: 10 }, description: '攻撃力+15%・会心率+10%。' },
  { name: '深海の蒼核ペンダント', rarity: 'SSR', element: 'WATER', iconSymbol: 'water_drop', cost: 16000, mats: [{ name: '深海の蒼核', count: 2 }], effects: { defPct: 16, hpPct: 14, regenHpPct: 5 }, description: '防御力+16%・HP+14%・毎T HP5%回復。' },
  { name: '白銀聖羽の護符', rarity: 'SSR', element: 'HOLY', iconSymbol: 'verified_user', cost: 18000, mats: [{ name: '白銀の聖羽', count: 2 }], effects: { statusImmune: true, damageCut: 10, defPct: 10 }, description: '全デバフ無効・被ダメ軽減+10%・防御+10%。' },
  { name: '火竜鱗の覇腕輪', rarity: 'SSR', element: 'FIRE', iconSymbol: 'whatshot', cost: 17000, mats: [{ name: 'リオレウスの鱗', count: 3 }, { name: '獄炎の紅玉', count: 1 }], effects: { atkPct: 16, bossDmgPct: 18 }, description: '攻撃力+16%・ボス特攻+18%。' },
  { name: '天空の会心翼', rarity: 'SSR', element: 'THUNDER', iconSymbol: 'flare', cost: 17500, mats: [{ name: '白銀の聖羽', count: 2 }, { name: 'リオレウスの甲殻', count: 2 }], effects: { critRate: 14, critDamage: 24, spdPct: 10 }, description: '会心率+14%・倍率+24%・素早さ+10%。' },
  { name: '蒼核の魔力環', rarity: 'SSR', element: 'WATER', iconSymbol: 'diamond', cost: 16500, mats: [{ name: '深海の蒼核', count: 2 }, { name: 'リオレウスの神玉', count: 1 }], effects: { mpPct: 22, regenMp: 10, statusInflict: 12 }, description: 'MP+22%・毎T MP+10・異常付与+12%。' },
  { name: '紅竜の幸運玉', rarity: 'SSR', element: 'DRAGON', iconSymbol: 'star', cost: 17800, mats: [{ name: 'リオレウスの神玉', count: 2 }], effects: { dropLuck: 35, atkPct: 10, evasion: 7 }, description: 'ドロップ運+35%・攻撃+10%・回避+7%。' },
  { name: '白銀の鉄壁印', rarity: 'SSR', element: 'HOLY', iconSymbol: 'security', cost: 18200, mats: [{ name: '白銀の聖羽', count: 1 }, { name: 'リオレウスの甲殻', count: 3 }], effects: { defPct: 18, damageCut: 12, statusImmune: true }, description: '防御+18%・軽減+12%・デバフ完全無効。' },

  // ==================== UR (8) ====================
  { name: '雷王の逆鱗首飾り', rarity: 'UR', element: 'THUNDER', iconSymbol: 'electric_bolt', cost: 32000, mats: [{ name: '雷王の逆鱗', count: 2 }], effects: { atkPct: 20, spdPct: 16, critRate: 10 }, description: '攻撃+20%・素早さ+16%・会心率+10%。' },
  { name: 'アダマン鉄塊の盾印', rarity: 'UR', element: 'NONE', iconSymbol: 'shield', cost: 32000, mats: [{ name: 'アダマン鉄塊', count: 3 }], effects: { defPct: 24, damageCut: 14 }, description: '防御+24%・被ダメ軽減+14%。' },
  { name: '雷王の清浄聖輪', rarity: 'UR', element: 'HOLY', iconSymbol: 'health_and_safety', cost: 35000, mats: [{ name: '雷王の逆鱗', count: 1 }, { name: 'アダマン鉄塊', count: 2 }], effects: { statusImmune: true, atkPct: 12, defPct: 12, regenHpPct: 6 }, description: '全デバフ無効・攻防+12%・毎T HP6%回復。' },
  { name: '超加速の雷翼', rarity: 'UR', element: 'THUNDER', iconSymbol: 'speed', cost: 34000, mats: [{ name: '雷王の逆鱗', count: 2 }, { name: 'ドスリザードの皮', count: 3 }], effects: { spdPct: 24, evasion: 12 }, description: '素早さ+24%・回避率+12%。' },
  { name: '破壊者の会心環', rarity: 'UR', element: 'FIRE', iconSymbol: 'bolt', cost: 36000, mats: [{ name: 'アダマン鉄塊', count: 2 }, { name: '雷王の逆鱗', count: 1 }], effects: { critRate: 16, critDamage: 32 }, description: '会心率+16%・会心倍率+32%。' },
  { name: '古龍血の活力杯', rarity: 'UR', element: 'DRAGON', iconSymbol: 'favorite', cost: 35000, mats: [{ name: 'アダマン鉄塊', count: 3 }, { name: 'ドスリザードの骨', count: 3 }], effects: { hpPct: 24, regenHpPct: 7, regenMp: 12 }, description: 'HP+24%・毎T HP7% / MP+12回復。' },
  { name: '竜王狩りの勲章・UR', rarity: 'UR', element: 'DRAGON', iconSymbol: 'military_tech', cost: 38000, mats: [{ name: '雷王の逆鱗', count: 2 }, { name: 'アダマン鉄塊', count: 2 }], effects: { bossDmgPct: 28, atkPct: 14 }, description: 'ボス特攻+28%・攻撃力+14%。' },
  { name: '黄金鑑定の宝玉', rarity: 'UR', element: 'HOLY', iconSymbol: 'diamond', cost: 36000, mats: [{ name: 'アダマン鉄塊', count: 2 }, { name: '雷王の逆鱗', count: 1 }], effects: { dropLuck: 50, statusInflict: 18, mpPct: 18 }, description: 'ドロップ運+50%・異常付与+18%・MP+18%。' },

  // ==================== LR (7) ====================
  { name: '黒龍邪殻の覇指輪', rarity: 'LR', element: 'DARK', iconSymbol: 'dark_mode', cost: 65000, mats: [{ name: '黒龍の邪殻', count: 2 }, { name: 'オリハルコン原石', count: 2 }], effects: { atkPct: 26, critDamage: 36 }, description: '攻撃+26%・会心倍率+36%。' },
  { name: 'オリハルコンの聖盾', rarity: 'LR', element: 'HOLY', iconSymbol: 'verified_user', cost: 68000, mats: [{ name: 'オリハルコン原石', count: 3 }], effects: { statusImmune: true, defPct: 26, damageCut: 16 }, description: '全デバフ無効・防御+26%・被ダメ軽減+16%。' },
  { name: '古龍血晶の再生核', rarity: 'LR', element: 'DRAGON', iconSymbol: 'healing', cost: 70000, mats: [{ name: '古龍の血晶', count: 2 }], effects: { hpPct: 28, regenHpPct: 8, regenMp: 16 }, description: 'HP+28%・毎T HP8% / MP+16回復。' },
  { name: '黒龍神玉の滅印', rarity: 'LR', element: 'DRAGON', iconSymbol: 'whatshot', cost: 72000, mats: [{ name: '黒龍 ミラボレアスの神玉', count: 2 }], effects: { bossDmgPct: 38, atkPct: 20, critRate: 14 }, description: 'ボス特攻+38%・攻撃+20%・会心率+14%。' },
  { name: '影龍の幻歩輪', rarity: 'LR', element: 'DARK', iconSymbol: 'visibility_off', cost: 66000, mats: [{ name: '黒龍 ミラボレアスの鱗', count: 3 }, { name: '黒龍の邪殻', count: 1 }], effects: { spdPct: 28, evasion: 16, statusInflict: 20 }, description: '素早さ+28%・回避+16%・異常付与+20%。' },
  { name: '血晶の魔導冠', rarity: 'LR', element: 'FIRE', iconSymbol: 'auto_awesome', cost: 69000, mats: [{ name: '古龍の血晶', count: 2 }, { name: '黒龍 ミラボレアスの甲殻', count: 2 }], effects: { mpPct: 32, regenMp: 22, atkPct: 16 }, description: 'MP+32%・毎T MP+22・攻撃+16%。' },
  { name: '秘宝龍の幸運環', rarity: 'LR', element: 'HOLY', iconSymbol: 'stars', cost: 70000, mats: [{ name: 'オリハルコン原石', count: 2 }, { name: '古龍の血晶', count: 1 }], effects: { dropLuck: 70, atkPct: 15, defPct: 15 }, description: 'ドロップ運+70%・攻防+15%。' },

  // ==================== SEC (7) ====================
  { name: '星界煌鱗の王冠', rarity: 'SEC', element: 'HOLY', iconSymbol: 'crown', cost: 120000, mats: [{ name: '星界の煌鱗', count: 2 }], effects: { atkPct: 30, defPct: 22, statusImmune: true }, description: '全デバフ無効・攻撃+30%・防御+22%。' },
  { name: '竜王覇気晶の腕輪', rarity: 'SEC', element: 'DRAGON', iconSymbol: 'local_fire_department', cost: 125000, mats: [{ name: '竜王の覇気晶', count: 2 }], effects: { atkPct: 34, bossDmgPct: 45 }, description: '攻撃+34%・ボス特攻+45%。' },
  { name: '竜王神玉の守護印', rarity: 'SEC', element: 'DRAGON', iconSymbol: 'security', cost: 122000, mats: [{ name: '竜王の神玉', count: 2 }], effects: { defPct: 34, damageCut: 20, hpPct: 24 }, description: '防御+34%・軽減+20%・HP+24%。' },
  { name: '星界閃光の指輪', rarity: 'SEC', element: 'THUNDER', iconSymbol: 'electric_bolt', cost: 128000, mats: [{ name: '星界の煌鱗', count: 2 }, { name: '竜王の鱗', count: 2 }], effects: { critRate: 20, critDamage: 45, spdPct: 22 }, description: '会心率+20%・倍率+45%・素早さ+22%。' },
  { name: '覇気再生の聖杯', rarity: 'SEC', element: 'WATER', iconSymbol: 'favorite', cost: 124000, mats: [{ name: '竜王の覇気晶', count: 1 }, { name: '竜王の甲殻', count: 3 }], effects: { hpPct: 34, regenHpPct: 10, regenMp: 24 }, description: 'HP+34%・毎T HP10% / MP+24回復。' },
  { name: '禁忌の星毒針', rarity: 'SEC', element: 'DARK', iconSymbol: 'science', cost: 126000, mats: [{ name: '竜王の覇気晶', count: 2 }, { name: '星界の煌鱗', count: 1 }], effects: { statusInflict: 30, atkPct: 24, evasion: 14 }, description: '異常付与+30%・攻撃+24%・回避+14%。' },
  { name: '星界宝庫の導印', rarity: 'SEC', element: 'HOLY', iconSymbol: 'explore', cost: 120000, mats: [{ name: '星界の煌鱗', count: 2 }, { name: '竜王の神玉', count: 1 }], effects: { dropLuck: 95, critRate: 14, mpPct: 26 }, description: 'ドロップ運+95%・会心率+14%・MP+26%。' },

  // ==================== GOD (7) ====================
  { name: '滅尽神の剛角指輪', rarity: 'GOD', element: 'DRAGON', iconSymbol: 'whatshot', cost: 220000, mats: [{ name: '滅尽神の剛角', count: 2 }], effects: { atkPct: 40, critDamage: 50 }, description: '攻撃+40%・会心倍率+50%。' },
  { name: '聖龍輝玉の絶対護符', rarity: 'GOD', element: 'HOLY', iconSymbol: 'verified_user', cost: 230000, mats: [{ name: '聖龍の輝玉', count: 2 }], effects: { statusImmune: true, defPct: 38, damageCut: 24, regenHpPct: 10 }, description: '全デバフ無効・防御+38%・軽減+24%・毎T HP10%回復。' },
  { name: 'バハムート滅竜章', rarity: 'GOD', element: 'DRAGON', iconSymbol: 'military_tech', cost: 240000, mats: [{ name: '滅尽の絶竜 バハムートの神玉', count: 2 }], effects: { bossDmgPct: 60, atkPct: 32, critRate: 18 }, description: 'ボス特攻+60%・攻撃+32%・会心率+18%。' },
  { name: '神速の天輝翼', rarity: 'GOD', element: 'THUNDER', iconSymbol: 'air', cost: 225000, mats: [{ name: '聖龍の輝玉', count: 1 }, { name: '滅尽の絶竜 バハムートの鱗', count: 3 }], effects: { spdPct: 38, evasion: 20, atkPct: 20 }, description: '素早さ+38%・回避+20%・攻撃+20%。' },
  { name: '絶竜甲殻の神壁印', rarity: 'GOD', element: 'ICE', iconSymbol: 'shield', cost: 228000, mats: [{ name: '滅尽の絶竜 バハムートの甲殻', count: 3 }], effects: { defPct: 44, hpPct: 36, damageCut: 22 }, description: '防御+44%・HP+36%・被ダメ軽減+22%。' },
  { name: '輝玉の無限魔源', rarity: 'GOD', element: 'HOLY', iconSymbol: 'auto_awesome', cost: 235000, mats: [{ name: '聖龍の輝玉', count: 2 }, { name: '滅尽神の剛角', count: 1 }], effects: { mpPct: 45, regenMp: 35, statusInflict: 26 }, description: 'MP+45%・毎T MP+35・異常付与+26%。' },
  { name: '神龍降福の天秤', rarity: 'GOD', element: 'HOLY', iconSymbol: 'stars', cost: 230000, mats: [{ name: '聖龍の輝玉', count: 2 }], effects: { dropLuck: 120, atkPct: 24, defPct: 24 }, description: 'ドロップ運+120%・攻防+24%。' },

  // ==================== GOD+ (7) ====================
  { name: '終焉星屑の覇戒', rarity: 'GOD+', element: 'DARK', iconSymbol: 'flare', cost: 420000, mats: [{ name: '終焉の星屑鉱', count: 2 }], effects: { atkPct: 48, critRate: 22, critDamage: 55 }, description: '攻撃+48%・会心率+22%・倍率+55%。' },
  { name: '原初逆鱗の神聖輪', rarity: 'GOD+', element: 'HOLY', iconSymbol: 'health_and_safety', cost: 440000, mats: [{ name: '原初神竜の逆鱗', count: 2 }], effects: { statusImmune: true, atkPct: 32, defPct: 32, hpPct: 35 }, description: '全デバフ無効・攻防+32%・HP+35%。' },
  { name: '創世終焉の竜殺印', rarity: 'GOD+', element: 'DRAGON', iconSymbol: 'military_tech', cost: 460000, mats: [{ name: '終焉創世竜 アポカリプス・ゼノの神玉', count: 2 }], effects: { bossDmgPct: 75, atkPct: 38 }, description: 'ボス特攻+75%・攻撃+38%。' },
  { name: '星屑疾走のアミュレット', rarity: 'GOD+', element: 'THUNDER', iconSymbol: 'electric_bolt', cost: 430000, mats: [{ name: '終焉の星屑鉱', count: 2 }, { name: '終焉創世竜 アポカリプス・ゼノの鱗', count: 2 }], effects: { spdPct: 46, evasion: 22, critRate: 16 }, description: '素早さ+46%・回避+22%・会心率+16%。' },
  { name: 'アポカリプス再生核', rarity: 'GOD+', element: 'WATER', iconSymbol: 'healing', cost: 445000, mats: [{ name: '原初神竜の逆鱗', count: 2 }, { name: '終焉創世竜 アポカリプス・ゼノの甲殻', count: 2 }], effects: { hpPct: 44, regenHpPct: 12, regenMp: 42 }, description: 'HP+44%・毎T HP12% / MP+42回復。' },
  { name: '終焉甲殻の絶対障壁', rarity: 'GOD+', element: 'ICE', iconSymbol: 'security', cost: 438000, mats: [{ name: '終焉創世竜 アポカリプス・ゼノの甲殻', count: 3 }], effects: { defPct: 52, damageCut: 28, statusImmune: true }, description: '防御+52%・軽減+28%・全デバフ無効。' },
  { name: '創世幸運の極星環', rarity: 'GOD+', element: 'HOLY', iconSymbol: 'diamond', cost: 450000, mats: [{ name: '終焉の星屑鉱', count: 2 }, { name: '原初神竜の逆鱗', count: 1 }], effects: { dropLuck: 150, statusInflict: 35, bossDmgPct: 30 }, description: 'ドロップ運+150%・異常付与+35%・ボス特攻+30%。' },

  // ==================== EARTH (7) ====================
  { name: '大地核の覇力輪', rarity: 'EARTH', element: 'DRAGON', iconSymbol: 'public', cost: 720000, mats: [{ name: '星海の結晶', count: 2 }, { name: 'テクトニックゴーレムの鱗', count: 2 }], effects: { atkPct: 56, defPct: 30 }, description: '攻撃+56%・防御+30%。' },
  { name: '星海結晶の守護環', rarity: 'EARTH', element: 'WATER', iconSymbol: 'shield', cost: 730000, mats: [{ name: '星海の結晶', count: 3 }], effects: { statusImmune: true, defPct: 56, damageCut: 30 }, description: '全デバフ無効・防御+56%・軽減+30%。' },
  { name: '地殻変動の会心印', rarity: 'EARTH', element: 'FIRE', iconSymbol: 'bolt', cost: 750000, mats: [{ name: '創世の結晶', count: 2 }, { name: 'テクトニックゴーレムの鱗', count: 2 }], effects: { critRate: 26, critDamage: 65, atkPct: 35 }, description: '会心率+26%・倍率+65%・攻撃+35%。' },
  { name: '大地母神の生命球', rarity: 'EARTH', element: 'HOLY', iconSymbol: 'favorite', cost: 740000, mats: [{ name: '創世の結晶', count: 2 }, { name: '星海の結晶', count: 2 }], effects: { hpPct: 52, regenHpPct: 14, regenMp: 48 }, description: 'HP+52%・毎T HP14% / MP+48回復。' },
  { name: '嵐脈の迅雷足輪', rarity: 'EARTH', element: 'THUNDER', iconSymbol: 'speed', cost: 725000, mats: [{ name: 'テクトニックゴーレムの鱗', count: 3 }], effects: { spdPct: 55, evasion: 25 }, description: '素早さ+55%・回避+25%。' },
  { name: 'ガイア討伐の紋章', rarity: 'EARTH', element: 'DRAGON', iconSymbol: 'military_tech', cost: 760000, mats: [{ name: '創世の結晶', count: 3 }], effects: { bossDmgPct: 85, atkPct: 42 }, description: 'ボス特攻+85%・攻撃+42%。' },
  { name: '地底秘宝の羅針環', rarity: 'EARTH', element: 'NONE', iconSymbol: 'explore', cost: 730000, mats: [{ name: '星海の結晶', count: 2 }, { name: '創世の結晶', count: 1 }], effects: { dropLuck: 180, statusInflict: 40, atkPct: 28 }, description: 'ドロップ運+180%・異常付与+40%・攻撃+28%。' },
  { name: '翠脈竜牙の覇角輪', rarity: 'EARTH', element: 'DRAGON', iconSymbol: 'pets', cost: 780000, mats: [{ name: 'テクトニックゴーレムの鱗', count: 3 }, { name: '創世の結晶', count: 1 }], effects: { atkPct: 58, critRate: 24, bossDmgPct: 60 }, description: '攻撃+58%・会心率+24%・ボス特攻+60%。' },
  { name: '玄武岩壁の不壊環', rarity: 'EARTH', element: 'ICE', iconSymbol: 'shield', cost: 750000, mats: [{ name: 'テクトニックゴーレムの鱗', count: 4 }], effects: { defPct: 60, damageCut: 32, statusImmune: true }, description: '全デバフ無効・防御+60%・被ダメ軽減+32%。' },
  { name: '地殻炎脈の灼熱章', rarity: 'EARTH', element: 'FIRE', iconSymbol: 'local_fire_department', cost: 765000, mats: [{ name: '創世の結晶', count: 2 }, { name: 'テクトニックゴーレムの鱗', count: 2 }], effects: { atkPct: 50, critDamage: 65, statusInflict: 45 }, description: '攻撃+50%・会心倍率+65%・異常付与+45%。' },
  { name: '大樹賢者の霊脈珠', rarity: 'EARTH', element: 'WATER', iconSymbol: 'eco', cost: 745000, mats: [{ name: '星海の結晶', count: 3 }], effects: { mpPct: 60, regenMp: 65, regenHpPct: 14, hpPct: 40 }, description: 'MP+60%・HP+40%・毎T HP14% / MP+65。' },

  // ==================== UNIVERSE (11) ====================
  { name: '紅星結晶の銀河輪', rarity: 'UNIVERSE', element: 'FIRE', iconSymbol: 'stars', cost: 1200000, mats: [{ name: '紅星の結晶', count: 2 }, { name: '虚空の結晶', count: 2 }], effects: { atkPct: 68, critRate: 28, critDamage: 72 }, description: '攻撃+68%・会心率+28%・倍率+72%。' },
  { name: '虚空結晶の絶障環', rarity: 'UNIVERSE', element: 'DARK', iconSymbol: 'verified_user', cost: 1220000, mats: [{ name: '虚空の結晶', count: 3 }], effects: { statusImmune: true, defPct: 64, damageCut: 34, hpPct: 45 }, description: '全デバフ無効・防御+64%・軽減+34%・HP+45%。' },
  { name: '星雲跳躍の神速翼', rarity: 'UNIVERSE', element: 'THUNDER', iconSymbol: 'air', cost: 1240000, mats: [{ name: 'インフィニットスライムの鱗', count: 3 }, { name: '紅星の結晶', count: 1 }], effects: { spdPct: 68, evasion: 28, atkPct: 38 }, description: '素早さ+68%・回避+28%・攻撃+38%。' },
  { name: '銀河生命の星核杯', rarity: 'UNIVERSE', element: 'WATER', iconSymbol: 'healing', cost: 1250000, mats: [{ name: '虚空の結晶', count: 2 }, { name: 'インフィニットスライムの鱗', count: 2 }], effects: { hpPct: 64, mpPct: 60, regenHpPct: 16, regenMp: 60 }, description: 'HP+64%・MP+60%・毎T HP16% / MP+60。' },
  { name: '星海支配の竜殺印', rarity: 'UNIVERSE', element: 'DRAGON', iconSymbol: 'military_tech', cost: 1280000, mats: [{ name: '紅星の結晶', count: 3 }], effects: { bossDmgPct: 100, atkPct: 50 }, description: 'ボス特攻+100%（2倍）・攻撃+50%。' },
  { name: '宇宙毒素の黒星針', rarity: 'UNIVERSE', element: 'DARK', iconSymbol: 'science', cost: 1230000, mats: [{ name: '虚空の結晶', count: 2 }, { name: '紅星の結晶', count: 1 }], effects: { statusInflict: 55, atkPct: 45, critRate: 20 }, description: '異常付与+55%・攻撃+45%・会心率+20%。' },
  { name: 'ユニバース幸運冠', rarity: 'UNIVERSE', element: 'HOLY', iconSymbol: 'workspace_premium', cost: 1250000, mats: [{ name: '紅星の結晶', count: 2 }, { name: '虚空の結晶', count: 2 }], effects: { dropLuck: 220, atkPct: 36, defPct: 36, statusImmune: true }, description: '運+220%・攻防+36%・全デバフ無効。' },
  { name: '流星軌道の蒼輝環', rarity: 'UNIVERSE', element: 'ICE', iconSymbol: 'auto_awesome', cost: 1290000, mats: [{ name: '星海の結晶', count: 3 }, { name: '紅星の結晶', count: 2 }], effects: { atkPct: 72, spdPct: 52, critDamage: 80 }, description: '攻撃+72%・素早さ+52%・会心倍率+80%。' },
  { name: '事象境界の黒洞壁', rarity: 'UNIVERSE', element: 'DARK', iconSymbol: 'security', cost: 1310000, mats: [{ name: '虚空の結晶', count: 4 }], effects: { defPct: 76, damageCut: 38, hpPct: 58, statusImmune: true }, description: '全デバフ無効・防御+76%・軽減+38%・HP+58%。' },
  { name: '超新星脈の燃星印', rarity: 'UNIVERSE', element: 'FIRE', iconSymbol: 'flare', cost: 1330000, mats: [{ name: '紅星の結晶', count: 3 }, { name: 'インフィニットスライムの鱗', count: 2 }], effects: { atkPct: 78, bossDmgPct: 90, critRate: 26 }, description: '攻撃+78%・ボス特攻+90%・会心率+26%。' },
  { name: '天体調律の星輪珠', rarity: 'UNIVERSE', element: 'HOLY', iconSymbol: 'public', cost: 1270000, mats: [{ name: '虚空の結晶', count: 2 }, { name: '星海の結晶', count: 2 }], effects: { regenHpPct: 18, regenMp: 75, atkPct: 48, defPct: 48 }, description: '毎T HP18% / MP+75・攻防+48%。' },

  // ==================== ULTIMATE (11) ====================
  { name: 'アルティマ覇王の腕輪', rarity: 'ULTIMATE', element: 'DRAGON', iconSymbol: 'whatshot', cost: 2200000, mats: [{ name: 'アルティマヒドラの鱗', count: 3 }, { name: '創世の結晶', count: 2 }], effects: { atkPct: 84, critDamage: 85, bossDmgPct: 50 }, description: '攻撃+84%・会心倍率+85%・ボス特攻+50%。' },
  { name: '究極聖域のイージス環', rarity: 'ULTIMATE', element: 'HOLY', iconSymbol: 'security', cost: 2250000, mats: [{ name: '星海の結晶', count: 3 }, { name: '創世の結晶', count: 3 }], effects: { statusImmune: true, defPct: 78, damageCut: 40, regenHpPct: 18 }, description: '全デバフ無効・防御+78%・軽減+40%・毎T HP18%。' },
  { name: '究極神速の光陰翼', rarity: 'ULTIMATE', element: 'THUNDER', iconSymbol: 'electric_bolt', cost: 2280000, mats: [{ name: 'アルティマヒドラの鱗', count: 2 }, { name: '星海の結晶', count: 2 }], effects: { spdPct: 82, evasion: 32, critRate: 30 }, description: '素早さ+82%・回避+32%・会心率+30%。' },
  { name: '多頭竜の再生心臓', rarity: 'ULTIMATE', element: 'WATER', iconSymbol: 'favorite', cost: 2300000, mats: [{ name: 'アルティマヒドラの鱗', count: 3 }, { name: '創世の結晶', count: 2 }], effects: { hpPct: 80, mpPct: 75, regenHpPct: 20, regenMp: 75 }, description: 'HP+80%・MP+75%・毎T HP20% / MP+75。' },
  { name: '終極覇竜の滅殺章', rarity: 'ULTIMATE', element: 'DRAGON', iconSymbol: 'military_tech', cost: 2400000, mats: [{ name: '創世の結晶', count: 4 }, { name: 'アルティマヒドラの鱗', count: 2 }], effects: { bossDmgPct: 120, atkPct: 62, critRate: 24 }, description: 'ボス特攻+120%・攻撃+62%・会心率+24%。' },
  { name: '究極呪蝕の魔眼環', rarity: 'ULTIMATE', element: 'DARK', iconSymbol: 'visibility_off', cost: 2260000, mats: [{ name: '星海の結晶', count: 3 }, { name: 'アルティマヒドラの鱗', count: 2 }], effects: { statusInflict: 70, atkPct: 58, spdPct: 35 }, description: '異常付与+70%・攻撃+58%・素早さ+35%。' },
  { name: 'アルティメット宝冠', rarity: 'ULTIMATE', element: 'HOLY', iconSymbol: 'diamond', cost: 2350000, mats: [{ name: '創世の結晶', count: 3 }, { name: '星海の結晶', count: 3 }], effects: { dropLuck: 280, atkPct: 48, defPct: 48, statusImmune: true }, description: '運+280%・攻防+48%・全デバフ無効。' },
  { name: '絶極創滅の竜爪環', rarity: 'ULTIMATE', element: 'FIRE', iconSymbol: 'local_fire_department', cost: 2420000, mats: [{ name: 'アルティマヒドラの鱗', count: 3 }, { name: '創世の結晶', count: 3 }], effects: { atkPct: 96, critRate: 34, critDamage: 110 }, description: '攻撃+96%・会心率+34%・会心倍率+110%。' },
  { name: '神極守護のダイヤモンド壁', rarity: 'ULTIMATE', element: 'ICE', iconSymbol: 'verified_user', cost: 2380000, mats: [{ name: '星海の結晶', count: 4 }, { name: '創世の結晶', count: 2 }], effects: { defPct: 98, damageCut: 46, hpPct: 86, statusImmune: true }, description: '全デバフ無効・防御+98%・軽減+46%・HP+86%。' },
  { name: '極天瞬雷の神足章', rarity: 'ULTIMATE', element: 'THUNDER', iconSymbol: 'bolt', cost: 2340000, mats: [{ name: 'アルティマヒドラの鱗', count: 2 }, { name: '星海の結晶', count: 3 }], effects: { spdPct: 95, evasion: 36, atkPct: 68 }, description: '素早さ+95%・回避+36%・攻撃+68%。' },
  { name: '至高輪廻の星界珠', rarity: 'ULTIMATE', element: 'HOLY', iconSymbol: 'all_inclusive', cost: 2480000, mats: [{ name: '創世の結晶', count: 3 }, { name: '星海の結晶', count: 3 }, { name: 'アルティマヒドラの鱗', count: 2 }], effects: { atkPct: 72, defPct: 72, hpPct: 72, regenHpPct: 22, statusImmune: true }, description: '全デバフ無効・攻防HP+72%・毎T HP22%回復。' },

  // ==================== INFINITY (11) ====================
  { name: '無限嵐晶のオメガリング', rarity: 'INFINITY', element: 'THUNDER', iconSymbol: 'all_inclusive', cost: 4500000, mats: [{ name: '無限の嵐晶', count: 3 }], effects: { atkPct: 110, spdPct: 70, critRate: 35, critDamage: 100 }, description: '【INF】攻撃+110%・素早さ+70%・会心率+35%・倍率+100%。' },
  { name: '蝕日灰鱗の絶対護輪', rarity: 'INFINITY', element: 'HOLY', iconSymbol: 'verified_user', cost: 4600000, mats: [{ name: '蝕日の灰鱗', count: 3 }], effects: { statusImmune: true, defPct: 100, damageCut: 48, hpPct: 80, regenHpPct: 20 }, description: '【INF】全デバフ無効・防御+100%・軽減+48%・HP+80%・毎T HP20%回復。' },
  { name: 'クロノス不死鳥の聖冠', rarity: 'INFINITY', element: 'FIRE', iconSymbol: 'local_fire_department', cost: 4800000, mats: [{ name: 'クロノスフェニックスの鱗', count: 3 }, { name: '無限の嵐晶', count: 2 }], effects: { atkPct: 95, hpPct: 90, regenHpPct: 25, regenMp: 100, statusImmune: true }, description: '【INF】全デバフ無効・攻撃+95%・HP+90%・毎T HP25% / MP+100回復。' },
  { name: '創世無限の竜殺覇章', rarity: 'INFINITY', element: 'DRAGON', iconSymbol: 'military_tech', cost: 5000000, mats: [{ name: '創世の結晶', count: 4 }, { name: '蝕日の灰鱗', count: 2 }], effects: { bossDmgPct: 150, atkPct: 85, critRate: 30 }, description: '【INF】ボス特攻+150%・攻撃+85%・会心率+30%。' },
  { name: '無限幸運・アルカディア', rarity: 'INFINITY', element: 'HOLY', iconSymbol: 'stars', cost: 4700000, mats: [{ name: '無限の嵐晶', count: 2 }, { name: '創世の結晶', count: 3 }], effects: { dropLuck: 350, atkPct: 65, defPct: 65, statusImmune: true }, description: '【INF】運+350%・攻防+65%・全デバフ無効。' },
  { name: '虚空無窮の疾風輪', rarity: 'INFINITY', element: 'THUNDER', iconSymbol: 'speed', cost: 4650000, mats: [{ name: '無限の嵐晶', count: 2 }, { name: 'クロノスフェニックスの鱗', count: 2 }], effects: { spdPct: 110, evasion: 40, atkPct: 70 }, description: '【INF】素早さ+110%・回避+40%・攻撃+70%。' },
  { name: '終焉毒蝕のインフィニット針', rarity: 'INFINITY', element: 'DARK', iconSymbol: 'science', cost: 4750000, mats: [{ name: '蝕日の灰鱗', count: 2 }, { name: '無限の嵐晶', count: 2 }], effects: { statusInflict: 95, atkPct: 88, critDamage: 90 }, description: '【INF】異常付与+95%・攻撃+88%・会心倍率+90%。' },
  { name: '無限魔源の星界環', rarity: 'INFINITY', element: 'WATER', iconSymbol: 'auto_awesome', cost: 4650000, mats: [{ name: 'クロノスフェニックスの鱗', count: 2 }, { name: '創世の結晶', count: 3 }], effects: { mpPct: 120, regenMp: 140, atkPct: 75, defPct: 55 }, description: '【INF】MP+120%・毎T MP+140・攻撃+75%・防御+55%。' },
  { name: '全能神域・ゼロクラウン', rarity: 'INFINITY', element: 'HOLY', iconSymbol: 'crown', cost: 5500000, mats: [{ name: '無限の嵐晶', count: 2 }, { name: '蝕日の灰鱗', count: 2 }, { name: 'クロノスフェニックスの鱗', count: 2 }], effects: { atkPct: 80, defPct: 80, spdPct: 60, hpPct: 80, mpPct: 80, statusImmune: true, bossDmgPct: 80 }, description: '【INF】全デバフ無効・攻防HPMP+80%・素早さ+60%・ボス特攻+80%。' },
  { name: '永遠不壊・ジェネシス壁', rarity: 'INFINITY', element: 'ICE', iconSymbol: 'shield', cost: 4900000, mats: [{ name: '蝕日の灰鱗', count: 3 }, { name: '創世の結晶', count: 2 }], effects: { defPct: 125, damageCut: 55, hpPct: 100, statusImmune: true }, description: '【INF】防御+125%・軽減+55%・HP+100%・全デバフ無効。' },
  { name: '無窮天破・オメガクリティカル', rarity: 'INFINITY', element: 'FIRE', iconSymbol: 'flare', cost: 5200000, mats: [{ name: '無限の嵐晶', count: 3 }, { name: '蝕日の灰鱗', count: 2 }], effects: { atkPct: 120, critRate: 50, critDamage: 140, bossDmgPct: 100 }, description: '【INF】攻撃+120%・会心率+50%・倍率+140%・ボス特攻+100%。' },
];

// Additional 100 expansion accessories (acc_ext_001 ~ acc_ext_100) including ETR, GXR, EX, INF+
const EXP_ACC_ELEMENTS: ElementType[] = ['FIRE', 'WATER', 'THUNDER', 'ICE', 'DRAGON', 'HOLY', 'DARK', 'NONE'];
const EXP_ACC_PREFIXES = [
  '蒼炎', '氷晶', '雷鳴', '聖光', '漆黒', '星海', '蒼穹', '大地', '銀河', '永遠',
  '虚空', '天界', '深淵', '極光', '龍脈', '創世', '超新星', '時空', '幻想', '絶極',
  '神域', '無限', '終焉', '輪廻', '覇王',
];
const EXP_ACC_FORMS = ['の指輪', 'の首飾り', 'の護符', 'の紋章'];
const EXP_ACC_ICONS = ['diamond', 'shield', 'auto_awesome', 'military_tech', 'stars', 'bolt', 'all_inclusive', 'verified_user'];
const EXP_ACC_RARITIES: Rarity[] = [
  'SR', 'SSR', 'UR', 'LR', 'SEC', 'GOD', 'GOD+', 'EARTH', 'UNIVERSE', 'ULTIMATE',
  'ETR', 'GXR', 'EX', 'INFINITY', 'INF+',
];
const EXP_ACC_MATS: Record<string, string> = {
  low: '火竜の鱗',
  mid: '古龍の血',
  high: '創世の結晶',
  top: '星海の結晶',
  inf: '無限の嵐晶',
};

const EXPANSION_ACCESSORIES_100: AccessorySeed[] = Array.from({ length: 100 }, (_, i) => {
  const prefix = EXP_ACC_PREFIXES[i % EXP_ACC_PREFIXES.length];
  const form = EXP_ACC_FORMS[Math.floor(i / EXP_ACC_PREFIXES.length) % EXP_ACC_FORMS.length];
  const rarityIdx = Math.min(EXP_ACC_RARITIES.length - 1, Math.floor((i / 100) * EXP_ACC_RARITIES.length));
  const rarity = EXP_ACC_RARITIES[rarityIdx];
  const element = EXP_ACC_ELEMENTS[i % EXP_ACC_ELEMENTS.length];
  const iconSymbol = EXP_ACC_ICONS[i % EXP_ACC_ICONS.length];
  const tier = rarityIdx + 4; // 4..18
  const isInfPlus = rarity === 'INF+';
  const matName =
    tier >= 16 ? EXP_ACC_MATS.inf :
    tier >= 13 ? EXP_ACC_MATS.top :
    tier >= 10 ? EXP_ACC_MATS.high :
    tier >= 7 ? EXP_ACC_MATS.mid : EXP_ACC_MATS.low;
  const secondaryMat = tier >= 14 ? '蝕日の灰鱗' : tier >= 11 ? 'アルティマヒドラの鱗' : '星海の結晶';

  const archetype = i % 5;
  const effects: AccessoryEffect = {};
  const descParts: string[] = [];
  if (archetype === 0) {
    effects.atkPct = Math.round(tier * 7.5);
    effects.critRate = Math.min(60, Math.round(tier * 2.5));
    effects.critDamage = Math.round(tier * 8.5);
    descParts.push(`攻撃+${effects.atkPct}%`, `会心率+${effects.critRate}%`, `会心倍率+${effects.critDamage}%`);
  } else if (archetype === 1) {
    effects.defPct = Math.round(tier * 7.5);
    effects.hpPct = Math.round(tier * 6.5);
    effects.damageCut = Math.min(65, Math.round(tier * 3.2));
    if (tier >= 11) effects.statusImmune = true;
    descParts.push(`防御+${effects.defPct}%`, `HP+${effects.hpPct}%`, `被ダメ軽減+${effects.damageCut}%`);
  } else if (archetype === 2) {
    effects.spdPct = Math.round(tier * 6.8);
    effects.evasion = Math.min(50, Math.round(tier * 2.4));
    effects.atkPct = Math.round(tier * 4.5);
    descParts.push(`素早さ+${effects.spdPct}%`, `回避+${effects.evasion}%`, `攻撃+${effects.atkPct}%`);
  } else if (archetype === 3) {
    effects.mpPct = Math.round(tier * 7.0);
    effects.regenMp = Math.round(tier * 7);
    effects.regenHpPct = Math.min(30, Math.round(tier * 1.4));
    descParts.push(`MP+${effects.mpPct}%`, `毎T MP+${effects.regenMp}`, `毎T HP+${effects.regenHpPct}%`);
  } else {
    effects.bossDmgPct = Math.round(tier * 9.0);
    effects.dropLuck = Math.round(tier * 20);
    effects.statusInflict = Math.min(110, Math.round(tier * 5.2));
    descParts.push(`ボス特攻+${effects.bossDmgPct}%`, `運+${effects.dropLuck}%`, `異常付与+${effects.statusInflict}%`);
  }
  if (isInfPlus) {
    effects.statusImmune = true;
    effects.atkPct = Math.max(effects.atkPct || 0, 125);
    descParts.unshift('【INF+】全デバフ無効');
  }

  return {
    name: `${prefix}${form}・第${['I', 'II', 'III', 'IV'][Math.floor(i / 25)]}式`,
    rarity,
    element,
    iconSymbol,
    cost: Math.round(Math.pow(tier, 3.6) * 200),
    mats: tier >= 11
      ? [{ name: matName, count: 2 + (i % 2) }, { name: secondaryMat, count: 1 + (i % 2) }]
      : [{ name: matName, count: 3 + (i % 3) }],
    effects,
    description: descParts.join('・') + '。',
  };
});

export const ACCESSORIES_DATABASE: Accessory[] = [...SEEDS, ...EXPANSION_ACCESSORIES_100].map((s, idx) => ({
  id: `acc_${String(idx + 1).padStart(3, '0')}`,
  name: s.name,
  rarity: s.rarity,
  element: s.element,
  iconSymbol: s.iconSymbol,
  effects: s.effects,
  requiredMaterials: s.mats,
  cost: s.cost,
  description: s.description,
  isCraftable: true,
}));

export function getAccessoryById(id: string): Accessory | undefined {
  return ACCESSORIES_DATABASE.find(a => a.id === id);
}

export function formatAccessoryEffects(effects?: AccessoryEffect | null): string[] {
  if (!effects) return [];
  const tags: string[] = [];
  if (effects.statusImmune) tags.push('デバフ無効');
  if (effects.atkPct) tags.push(`ATK+${effects.atkPct}%`);
  if (effects.defPct) tags.push(`DEF+${effects.defPct}%`);
  if (effects.spdPct) tags.push(`SPD+${effects.spdPct}%`);
  if (effects.hpPct) tags.push(`HP+${effects.hpPct}%`);
  if (effects.mpPct) tags.push(`MP+${effects.mpPct}%`);
  if (effects.critRate) tags.push(`会心+${effects.critRate}%`);
  if (effects.critDamage) tags.push(`会心倍率+${effects.critDamage}%`);
  if (effects.damageCut) tags.push(`被ダメ軽減+${effects.damageCut}%`);
  if (effects.evasion) tags.push(`回避+${effects.evasion}%`);
  if (effects.regenHpPct) tags.push(`毎T HP+${effects.regenHpPct}%`);
  if (effects.regenMp) tags.push(`毎T MP+${effects.regenMp}`);
  if (effects.dropLuck) tags.push(`運+${effects.dropLuck}%`);
  if (effects.statusInflict) tags.push(`異常付与+${effects.statusInflict}%`);
  if (effects.bossDmgPct) tags.push(`ボス特攻+${effects.bossDmgPct}%`);
  return tags;
}
