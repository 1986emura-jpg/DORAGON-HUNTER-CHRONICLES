import { Monster, Weapon, Armor, Quest, InventoryItem, Skill } from '../types/game';
import { MONSTERS_DATABASE } from './monstersData';
import { WEAPONS_DATABASE, STARTER_WEAPON, INF_PLUS_DUNGEON_500_WEAPON_ID } from './weaponsData';
import { ARMORS_DATABASE, STARTER_ARMOR } from './armorsData';
import { QUESTS_DATABASE } from './questsData';
import { ALL_SKILLS } from './skillsData';

export { MONSTERS_DATABASE, WEAPONS_DATABASE, ARMORS_DATABASE, QUESTS_DATABASE, ALL_SKILLS, INF_PLUS_DUNGEON_500_WEAPON_ID };

// Initial Starter Kit:
// 装備は布と木の棒だけ、技の所持は無し、仲間モンスターも無し、初期ステータス極小
export const INITIAL_STARTER_WEAPON = STARTER_WEAPON;
export const INITIAL_STARTER_ARMOR = STARTER_ARMOR;

export const INITIAL_STARTER_PARTY: Monster[] = []; // 最初は仲間なし！野生の雑魚モンスターをスカウトして増やす

export const INITIAL_INVENTORY: InventoryItem[] = [
  { id: 'item_herb', name: 'やくそう', count: 3, type: 'HEAL', effectPower: 50, description: 'HPを50回復する基本の野草。', sellPrice: 5 },
  { id: 'item_scout_orb', name: 'スカウトオーブ', count: 3, type: 'BALL', effectPower: 30, description: 'モンスターを仲間に引き寄せる魔導球。', sellPrice: 20 },
  { id: 'item_steak', name: 'こんがり肉', count: 1, type: 'BUFF', effectPower: 20, description: 'テンションを1段階引き上げる。', sellPrice: 25 },
];
