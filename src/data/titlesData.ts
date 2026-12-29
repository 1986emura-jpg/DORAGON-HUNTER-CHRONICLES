import { HunterState } from '../types/game';
import { MONSTERS_DATABASE } from './monstersData';
import { WEAPONS_DATABASE } from './weaponsData';
import { ARMORS_DATABASE } from './armorsData';
import { ALL_SKILLS } from './skillsData';
import { COOKING_RECIPES_200 } from './cookingData';
import { getArmorMasteryInfo, getWeaponMasteryInfo } from './newFeaturesData';

export type TitleRarity = 'COMMON' | 'RARE' | 'EPIC' | 'LEGEND' | 'MYTHIC';

export interface TitleDefinition {
  id: string;
  name: string;
  conditionLabel: string;
  category: 'COMBAT' | 'COLLECTION' | 'DUNGEON' | 'LEVEL' | 'RANKING' | 'COOKING' | 'BOSS' | 'CASINO';
  rarity: TitleRarity;
  iconSymbol: string;
  checkProgress: (hunter: HunterState) => { current: number; target: number; unlocked: boolean };
}

function getUniqueOwnedNames(items: Array<{ name: string }>): Set<string> {
  return new Set(items.map(i => i.name.replace(/^合成・/, '')));
}

function getTotalCookedCount(hunter: HunterState): number {
  return Object.values(hunter.cookedCountMap || {}).reduce((sum, n) => sum + (Number(n) || 0), 0);
}

function getUniqueCookedCount(hunter: HunterState): number {
  return Object.entries(hunter.cookedCountMap || {}).filter(([, n]) => (Number(n) || 0) > 0).length;
}

function getDefeatedMonsterCount(hunter: HunterState): number {
  const validIds = new Set(MONSTERS_DATABASE.map(m => m.id));
  const set = new Set((hunter.defeatedMonsterIds || []).filter(id => validIds.has(id)));
  return set.size;
}

function getRecruitedSpeciesCount(hunter: HunterState): number {
  const validNames = new Set(MONSTERS_DATABASE.map(m => m.name));
  const set = new Set<string>();
  for (const m of hunter.recruitedMonsters || []) {
    if (validNames.has(m.name)) set.add(m.name);
  }
  return set.size;
}

function getWeaponCollectionCount(hunter: HunterState): number {
  const valid = new Set(WEAPONS_DATABASE.map(w => w.name));
  const owned = getUniqueOwnedNames(hunter.ownedWeapons || []);
  let count = 0;
  for (const name of owned) {
    if (valid.has(name)) count++;
  }
  return count;
}

function getArmorCollectionCount(hunter: HunterState): number {
  const valid = new Set(ARMORS_DATABASE.map(a => a.name));
  const owned = getUniqueOwnedNames(hunter.ownedArmors || []);
  let count = 0;
  for (const name of owned) {
    if (valid.has(name)) count++;
  }
  return count;
}

function getSkillCollectionCount(hunter: HunterState): number {
  const valid = new Set(ALL_SKILLS.map(s => s.name));
  const owned = getUniqueOwnedNames(hunter.ownedSkills || []);
  let count = 0;
  for (const name of owned) {
    if (valid.has(name)) count++;
  }
  return count;
}

const TOTAL_MONSTERS = MONSTERS_DATABASE.length;
const TOTAL_WEAPONS = new Set(WEAPONS_DATABASE.map(w => w.name)).size;
const TOTAL_ARMORS = new Set(ARMORS_DATABASE.map(a => a.name)).size;
const TOTAL_SKILLS = new Set(ALL_SKILLS.map(s => s.name)).size;
const TOTAL_RECIPES = COOKING_RECIPES_200.length;

function makeBattleCountTitle(id: string, name: string, target: number, rarity: TitleRarity, iconSymbol: string): TitleDefinition {
  return {
    id,
    name,
    conditionLabel: `戦闘を ${target.toLocaleString()} 回行う`,
    category: 'COMBAT',
    rarity,
    iconSymbol,
    checkProgress: hunter => {
      const current = Math.max(Number(hunter.totalBattles) || 0, Number(hunter.totalKills) || 0);
      return { current, target, unlocked: current >= target };
    },
  };
}

function makeCookCountTitle(id: string, name: string, target: number, rarity: TitleRarity, iconSymbol: string): TitleDefinition {
  return {
    id,
    name,
    conditionLabel: `料理を累計 ${target.toLocaleString()} 回作る`,
    category: 'COOKING',
    rarity,
    iconSymbol,
    checkProgress: hunter => {
      const current = getTotalCookedCount(hunter);
      return { current, target, unlocked: current >= target };
    },
  };
}

function makeCasinoWinTitle(id: string, name: string, target: number, rarity: TitleRarity, iconSymbol: string): TitleDefinition {
  return {
    id,
    name,
    conditionLabel: `カジノで累計 ${target.toLocaleString()} 回勝利した`,
    category: 'CASINO',
    rarity,
    iconSymbol,
    checkProgress: hunter => {
      const current = Number(hunter.casinoWins) || 0;
      return { current, target, unlocked: current >= target };
    },
  };
}

/** All titles including combat, dungeon, collection, cooking, boss, ranking, and casino */
export const TITLES_DATABASE: TitleDefinition[] = [
  // Monster & Boss
  {
    id: 'title_all_monsters_defeated',
    name: '万象を断つ覇王',
    conditionLabel: '全てのモンスターを討伐した',
    category: 'COMBAT',
    rarity: 'MYTHIC',
    iconSymbol: 'swords',
    checkProgress: hunter => {
      const current = getDefeatedMonsterCount(hunter);
      return { current, target: TOTAL_MONSTERS, unlocked: current >= TOTAL_MONSTERS };
    },
  },
  {
    id: 'title_all_monsters_recruited',
    name: '百獣を従えし星王',
    conditionLabel: '全てのモンスターを仲間にした',
    category: 'COLLECTION',
    rarity: 'MYTHIC',
    iconSymbol: 'pets',
    checkProgress: hunter => {
      const current = getRecruitedSpeciesCount(hunter);
      return { current, target: TOTAL_MONSTERS, unlocked: current >= TOTAL_MONSTERS };
    },
  },
  {
    id: 'title_omega_slayer',
    name: '終焉を滅ぼせし禁忌殺し',
    conditionLabel: '終焉禁忌のボス「オメガクロニクル」を撃破した',
    category: 'BOSS',
    rarity: 'MYTHIC',
    iconSymbol: 'skull',
    checkProgress: hunter => {
      const cleared =
        (hunter.defeatedMonsterIds || []).includes('boss_omega_chronicle') ||
        (hunter.clearedQuestIds || []).includes('q_omega_chronicle');
      return { current: cleared ? 1 : 0, target: 1, unlocked: cleared };
    },
  },

  // Dungeon
  {
    id: 'title_dungeon_normal_clear',
    name: '深淵を踏破せし勇者',
    conditionLabel: 'ダンジョン（表）100Fをクリアした',
    category: 'DUNGEON',
    rarity: 'EPIC',
    iconSymbol: 'fort',
    checkProgress: hunter => {
      const cleared = Boolean(hunter.dungeonNormalCleared);
      return { current: cleared ? 1 : 0, target: 1, unlocked: cleared };
    },
  },
  {
    id: 'title_dungeon_both_clear',
    name: '表裏を統べし蒼天の覇皇',
    conditionLabel: 'ダンジョン（表・裏）をどちらもクリアした',
    category: 'DUNGEON',
    rarity: 'MYTHIC',
    iconSymbol: 'workspace_premium',
    checkProgress: hunter => {
      const cur = (hunter.dungeonNormalCleared ? 1 : 0) + (hunter.dungeonUraCleared ? 1 : 0);
      return { current: cur, target: 2, unlocked: cur >= 2 };
    },
  },

  // Levels
  {
    id: 'title_level_50',
    name: '覚醒せし疾風の狩人',
    conditionLabel: 'レベルを 50 まで上げた',
    category: 'LEVEL',
    rarity: 'RARE',
    iconSymbol: 'bolt',
    checkProgress: hunter => ({
      current: hunter.level,
      target: 50,
      unlocked: hunter.level >= 50,
    }),
  },
  {
    id: 'title_level_100',
    name: '極致へ至りし伝説の英雄',
    conditionLabel: 'レベルを 100 まで上げた',
    category: 'LEVEL',
    rarity: 'LEGEND',
    iconSymbol: 'military_tech',
    checkProgress: hunter => ({
      current: hunter.level,
      target: 100,
      unlocked: hunter.level >= 100,
    }),
  },

  // Ranking
  {
    id: 'title_rank1_any',
    name: '頂に座せし絶対王者',
    conditionLabel: 'いずれかのランキングで1位になった',
    category: 'RANKING',
    rarity: 'LEGEND',
    iconSymbol: 'crown',
    checkProgress: hunter => {
      const ok = Boolean(
        hunter.achievedRank1Power ||
        hunter.achievedRank1Dungeon ||
        hunter.achievedRank1Pvp ||
        hunter.achievedAllRank1
      );
      return { current: ok ? 1 : 0, target: 1, unlocked: ok };
    },
  },
  {
    id: 'title_rank1_all',
    name: '三冠を制せし神話の支配者',
    conditionLabel: '全てのランキング（総合・PvP・ダンジョン）で1位になった',
    category: 'RANKING',
    rarity: 'MYTHIC',
    iconSymbol: 'diamond',
    checkProgress: hunter => {
      const cur =
        (hunter.achievedRank1Power ? 1 : 0) +
        (hunter.achievedRank1Pvp ? 1 : 0) +
        (hunter.achievedRank1Dungeon ? 1 : 0);
      const ok = Boolean(hunter.achievedAllRank1) || cur >= 3;
      return { current: ok ? 3 : cur, target: 3, unlocked: ok };
    },
  },

  // Collection
  {
    id: 'title_all_recipes',
    name: '森羅万象の美食神',
    conditionLabel: `全ての料理（全${TOTAL_RECIPES}種）を作った`,
    category: 'COOKING',
    rarity: 'MYTHIC',
    iconSymbol: 'restaurant',
    checkProgress: hunter => {
      const current = getUniqueCookedCount(hunter);
      return { current, target: TOTAL_RECIPES, unlocked: current >= TOTAL_RECIPES };
    },
  },
  {
    id: 'title_all_weapons',
    name: '千刃を蒐集せし剣帝',
    conditionLabel: '武器を全種類集めた',
    category: 'COLLECTION',
    rarity: 'LEGEND',
    iconSymbol: 'hardware',
    checkProgress: hunter => {
      const current = getWeaponCollectionCount(hunter);
      return { current, target: TOTAL_WEAPONS, unlocked: current >= TOTAL_WEAPONS };
    },
  },
  {
    id: 'title_all_armors',
    name: '金剛を統べし守護神',
    conditionLabel: '防具を全種類集めた',
    category: 'COLLECTION',
    rarity: 'LEGEND',
    iconSymbol: 'shield',
    checkProgress: hunter => {
      const current = getArmorCollectionCount(hunter);
      return { current, target: TOTAL_ARMORS, unlocked: current >= TOTAL_ARMORS };
    },
  },
  {
    id: 'title_all_skills',
    name: '万技を極めし叡智の賢者',
    conditionLabel: 'スキルを全種類集めた',
    category: 'COLLECTION',
    rarity: 'LEGEND',
    iconSymbol: 'auto_awesome',
    checkProgress: hunter => {
      const current = getSkillCollectionCount(hunter);
      return { current, target: TOTAL_SKILLS, unlocked: current >= TOTAL_SKILLS };
    },
  },
  {
    id: 'title_all_gear_skills',
    name: '神域武装の完全制覇者',
    conditionLabel: '武器・防具・スキルを全種類集めた',
    category: 'COLLECTION',
    rarity: 'MYTHIC',
    iconSymbol: 'stars',
    checkProgress: hunter => {
      const w = getWeaponCollectionCount(hunter);
      const a = getArmorCollectionCount(hunter);
      const s = getSkillCollectionCount(hunter);
      const target = TOTAL_WEAPONS + TOTAL_ARMORS + TOTAL_SKILLS;
      const current = w + a + s;
      return {
        current,
        target,
        unlocked: w >= TOTAL_WEAPONS && a >= TOTAL_ARMORS && s >= TOTAL_SKILLS,
      };
    },
  },

  // Battle counts (7)
  makeBattleCountTitle('title_battle_1', '初陣を刻みし旅人', 1, 'COMMON', 'flag'),
  makeBattleCountTitle('title_battle_10', '戦場に立ちし見習い剣士', 10, 'COMMON', 'swords'),
  makeBattleCountTitle('title_battle_50', '幾多の死線を越えし戦士', 50, 'RARE', 'shield'),
  makeBattleCountTitle('title_battle_100', '百戦錬磨の孤高なる狩人', 100, 'RARE', 'local_fire_department'),
  makeBattleCountTitle('title_battle_500', '歴戦を駆け抜ける紅蓮の覇者', 500, 'EPIC', 'whatshot'),
  makeBattleCountTitle('title_battle_1000', '千軍を屠りし鬼神の化身', 1000, 'LEGEND', 'crisis_alert'),
  makeBattleCountTitle('title_battle_10000', '万戦無双の創世戦神', 10000, 'MYTHIC', 'crown'),

  // Cooking counts (7)
  makeCookCountTitle('title_cook_1', '炎を灯せし見習い料理人', 1, 'COMMON', 'soup_kitchen'),
  makeCookCountTitle('title_cook_10', '竜都に響く陽気な炊事番', 10, 'COMMON', 'lunch_dining'),
  makeCookCountTitle('title_cook_50', '味覚を極めし熟練の料理人', 50, 'RARE', 'restaurant'),
  makeCookCountTitle('title_cook_100', '百皿を振る舞う鉄の料理長', 100, 'RARE', 'skillet'),
  makeCookCountTitle('title_cook_500', '王城を唸らす黄金の美食匠', 500, 'EPIC', 'cake'),
  makeCookCountTitle('title_cook_1000', '千の逸品を紡ぐ天上の料理帝', 1000, 'LEGEND', 'auto_awesome'),
  makeCookCountTitle('title_cook_10000', '万饗を司る終極の美食創世神', 10000, 'MYTHIC', 'diamond'),

  // Casino wins (5)
  makeCasinoWinTitle('title_casino_win_1', '黄金の幸運を掴みし者', 1, 'COMMON', 'casino'),
  makeCasinoWinTitle('title_casino_win_10', '竜都に名を馳せる勝負師', 10, 'RARE', 'stars'),
  makeCasinoWinTitle('title_casino_win_100', '運命を操る百勝の覇賭師', 100, 'EPIC', 'workspace_premium'),
  makeCasinoWinTitle('title_casino_win_1000', '奇跡を従えし千勝の豪傑', 1000, 'LEGEND', 'crown'),
  makeCasinoWinTitle('title_casino_win_10000', '万勝を統べる黄金の賭神', 10000, 'MYTHIC', 'diamond'),

  // Weapon Mastery titles
  {
    id: 'title_wmastery_5',
    name: '愛刃の使い手',
    conditionLabel: 'いずれかの武器の熟練度を Lv.5 に到達させる',
    category: 'COMBAT',
    rarity: 'RARE',
    iconSymbol: 'swords',
    checkProgress: hunter => {
      const maxLv = Math.max(1, ...Object.values(hunter.weaponMastery || {}).map(v => getWeaponMasteryInfo(v).level));
      return { current: maxLv, target: 5, unlocked: maxLv >= 5 };
    },
  },
  {
    id: 'title_wmastery_10',
    name: '剣技を極めし達人',
    conditionLabel: 'いずれかの武器の熟練度を Lv.10 に到達させる',
    category: 'COMBAT',
    rarity: 'EPIC',
    iconSymbol: 'military_tech',
    checkProgress: hunter => {
      const maxLv = Math.max(1, ...Object.values(hunter.weaponMastery || {}).map(v => getWeaponMasteryInfo(v).level));
      return { current: maxLv, target: 10, unlocked: maxLv >= 10 };
    },
  },
  {
    id: 'title_wmastery_15',
    name: '人刃一体の武聖',
    conditionLabel: 'いずれかの武器の熟練度を Lv.15 に到達させる',
    category: 'COMBAT',
    rarity: 'LEGEND',
    iconSymbol: 'local_fire_department',
    checkProgress: hunter => {
      const maxLv = Math.max(1, ...Object.values(hunter.weaponMastery || {}).map(v => getWeaponMasteryInfo(v).level));
      return { current: maxLv, target: 15, unlocked: maxLv >= 15 };
    },
  },
  {
    id: 'title_wmastery_20',
    name: '万物両断の兵器神',
    conditionLabel: 'いずれかの武器の熟練度を Lv.20（MAX）に到達させる',
    category: 'COMBAT',
    rarity: 'MYTHIC',
    iconSymbol: 'workspace_premium',
    checkProgress: hunter => {
      const maxLv = Math.max(1, ...Object.values(hunter.weaponMastery || {}).map(v => getWeaponMasteryInfo(v).level));
      return { current: maxLv, target: 20, unlocked: maxLv >= 20 };
    },
  },

  // Armor Mastery titles
  {
    id: 'title_amastery_5',
    name: '鋼鉄を纏う守護者',
    conditionLabel: 'いずれかの防具の熟練度を Lv.5 に到達させる',
    category: 'COMBAT',
    rarity: 'RARE',
    iconSymbol: 'shield',
    checkProgress: hunter => {
      const maxLv = Math.max(1, ...Object.values(hunter.armorMastery || {}).map(v => getArmorMasteryInfo(v).level));
      return { current: maxLv, target: 5, unlocked: maxLv >= 5 };
    },
  },
  {
    id: 'title_amastery_10',
    name: '不屈の鉄壁匠',
    conditionLabel: 'いずれかの防具の熟練度を Lv.10 に到達させる',
    category: 'COMBAT',
    rarity: 'EPIC',
    iconSymbol: 'verified_user',
    checkProgress: hunter => {
      const maxLv = Math.max(1, ...Object.values(hunter.armorMastery || {}).map(v => getArmorMasteryInfo(v).level));
      return { current: maxLv, target: 10, unlocked: maxLv >= 10 };
    },
  },
  {
    id: 'title_amastery_15',
    name: '金剛不壊の聖鎧王',
    conditionLabel: 'いずれかの防具の熟練度を Lv.15 に到達させる',
    category: 'COMBAT',
    rarity: 'LEGEND',
    iconSymbol: 'security',
    checkProgress: hunter => {
      const maxLv = Math.max(1, ...Object.values(hunter.armorMastery || {}).map(v => getArmorMasteryInfo(v).level));
      return { current: maxLv, target: 15, unlocked: maxLv >= 15 };
    },
  },
  {
    id: 'title_amastery_20',
    name: '絶対防御の盾創世神',
    conditionLabel: 'いずれかの防具の熟練度を Lv.20（MAX）に到達させる',
    category: 'COMBAT',
    rarity: 'MYTHIC',
    iconSymbol: 'diamond',
    checkProgress: hunter => {
      const maxLv = Math.max(1, ...Object.values(hunter.armorMastery || {}).map(v => getArmorMasteryInfo(v).level));
      return { current: maxLv, target: 20, unlocked: maxLv >= 20 };
    },
  },

  // All-titles mastery title (excludes self to prevent recursion)
  {
    id: 'title_all_titles_master',
    name: '全称号制覇・神話を超越せし絶対唯一神',
    conditionLabel: '他のすべての称号をコンプリートした',
    category: 'COLLECTION',
    rarity: 'MYTHIC',
    iconSymbol: 'workspace_premium',
    checkProgress: hunter => {
      const others = TITLES_DATABASE.filter(t => t.id !== 'title_all_titles_master');
      const current = others.filter(t => t.checkProgress(hunter).unlocked).length;
      const target = others.length;
      return {
        current,
        target,
        unlocked: target > 0 && current >= target,
      };
    },
  },
];

export function getTitleById(id?: string | null): TitleDefinition | null {
  if (!id) return null;
  return TITLES_DATABASE.find(t => t.id === id) || null;
}

export function getUnlockedTitleIds(hunter: HunterState): string[] {
  return TITLES_DATABASE.filter(t => t.checkProgress(hunter).unlocked).map(t => t.id);
}
