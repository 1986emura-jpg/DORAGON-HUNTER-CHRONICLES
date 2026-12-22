import { Weapon, Armor, Skill, Rarity } from '../types/game';

const RARITY_ORDER: Rarity[] = ['N', 'UC', 'R', 'SR', 'SSR', 'UR', 'LR', 'SEC', 'GOD', 'GOD+', 'EARTH', 'UNIVERSE', 'ULTIMATE', 'INFINITY'];

function pickHigherRarity(a: Rarity, b: Rarity): Rarity {
  return RARITY_ORDER.indexOf(a) >= RARITY_ORDER.indexOf(b) ? a : b;
}

/** (a + b) × 1.5 with decimal part truncated */
export function synthValue(a: number, b: number): number {
  return Math.trunc((a + b) * 1.5);
}

export function synthesizeWeapons(base: Weapon, material: Weapon): Weapon {
  const newAtk = Math.max(1, synthValue(base.atk, material.atk));
  const newSpd = synthValue(base.spd, material.spd);
  const newElemPower = synthValue(base.elementPower, material.elementPower);
  const higherRarity = pickHigherRarity(base.rarity, material.rarity);
  const cleanName = base.name.replace(/^合成・/, '');

  return {
    ...base,
    id: `w_syn_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    name: `合成・${cleanName}`,
    rarity: higherRarity,
    level: Math.max(base.level, material.level),
    maxLevel: Math.max(base.maxLevel, material.maxLevel),
    limitBreak: Math.max(base.limitBreak, material.limitBreak),
    atk: newAtk,
    spd: newSpd,
    elementPower: base.element === 'NONE' ? 0 : Math.max(0, newElemPower),
    description: `「${base.name}」と「${material.name}」の同種合成武器（各性能×1.5倍・小数点切り捨て）。`,
    isSynthesized: true,
    isCraftable: false,
  };
}

export function synthesizeArmors(base: Armor, material: Armor): Armor {
  const newDef = Math.max(1, synthValue(base.def, material.def));
  const newSpd = synthValue(base.spd, material.spd);
  const higherRarity = pickHigherRarity(base.rarity, material.rarity);
  const cleanName = base.name.replace(/^合成・/, '');

  const resistances: Armor['resistances'] = { ...base.resistances };
  for (const [k, v] of Object.entries(material.resistances || {})) {
    const key = k as keyof Armor['resistances'];
    const baseVal = resistances[key] || 0;
    resistances[key] = synthValue(baseVal, v || 0);
  }

  return {
    ...base,
    id: `a_syn_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    name: `合成・${cleanName}`,
    rarity: higherRarity,
    level: Math.max(base.level, material.level),
    maxLevel: Math.max(base.maxLevel, material.maxLevel),
    limitBreak: Math.max(base.limitBreak, material.limitBreak),
    def: newDef,
    spd: newSpd,
    resistances,
    description: `「${base.name}」と「${material.name}」の同種合成防具（各性能×1.5倍・小数点切り捨て）。`,
    isSynthesized: true,
    isCraftable: false,
  };
}

export function synthesizeSkills(base: Skill, material: Skill): Skill {
  const newPower = Math.max(1, synthValue(base.power, material.power));
  const higherRarity = pickHigherRarity(base.rarity, material.rarity);
  const cleanName = base.name.replace(/^合成・/, '');

  return {
    ...base,
    id: `sk_syn_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    name: `合成・${cleanName}`,
    rarity: higherRarity,
    power: newPower,
    mpCost: Math.max(1, Math.min(base.mpCost, material.mpCost)),
    limitBreak: Math.max(base.limitBreak, material.limitBreak),
    description: `「${base.name}」と「${material.name}」の同種合成技（威力×1.5倍・小数点切り捨て）。`,
    isSynthesized: true,
  };
}
