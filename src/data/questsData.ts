import { Quest } from '../types/game';
import { MONSTERS_DATABASE } from './monstersData';

export function generateQuests(): Quest[] {
  const quests: Quest[] = [];

  // 1. Novice Quests (★1 駆け出し・Nランク雑魚狩り - 15 quests)
  const noviceMonsters = MONSTERS_DATABASE.filter(m => m.rarity === 'N');
  noviceMonsters.forEach((monster, i) => {
    quests.push({
      id: `q_novice_${i + 1}`,
      title: `【駆け出し ★1】${monster.name}の退治`,
      rank: 'NOVICE',
      rankLabel: '駆け出し (★1)',
      environment: '始まりの平原 · 草むら',
      targetMonsterId: monster.id,
      targetMonsterName: monster.name,
      targetMonsterRarity: monster.rarity,
      description: `村の近辺でチョロチョロしている「${monster.name}」を退治して、少額のコインとお肉・素材を回収しよう！`,
      rewardGold: 30 + i * 8,
      rewardExp: 20 + i * 5,
      rewardGems: 25,
      difficultyStars: 1,
      recommendedHr: 1,
    });
  });

  // 2. Low Rank Quests (★2 ~ ★3, HR 2~5 - 25 quests)
  const lowMonsters = MONSTERS_DATABASE.filter(m => m.rarity === 'UC' || m.rarity === 'R').slice(0, 25);
  lowMonsters.forEach((monster, i) => {
    const stars = 2 + (i % 2);
    quests.push({
      id: `q_low_${i + 1}`,
      title: `【下位 ★${stars}】${monster.name}の討伐`,
      rank: 'LOW',
      rankLabel: `下位 (★${stars})`,
      environment: i % 2 === 0 ? '古代樹の森 · 迷いの水辺' : '砂塵の荒野 · 岩山',
      targetMonsterId: monster.id,
      targetMonsterName: monster.name,
      targetMonsterRarity: monster.rarity,
      description: `森や荒野で縄張りを主張する「${monster.name}」の討伐依頼。武具の強化素材を集めよう。`,
      rewardGold: 120 + i * 35,
      rewardExp: 80 + i * 20,
      rewardGems: 50,
      difficultyStars: stars,
      recommendedHr: 2 + Math.floor(i / 5),
    });
  });

  // 3. High Rank Quests (★4 ~ ★6, HR 6~15 - 30 quests)
  const highMonsters = MONSTERS_DATABASE.filter(m => m.rarity === 'SR' || m.rarity === 'SSR').slice(0, 30);
  highMonsters.forEach((monster, i) => {
    const stars = 4 + (i % 3);
    quests.push({
      id: `q_high_${i + 1}`,
      title: `【上位 ★${stars}】強襲！凶暴化せし${monster.name}`,
      rank: 'HIGH',
      rankLabel: `上位 (★${stars})`,
      environment: i % 3 === 0 ? '紅蓮の溶岩洞 · 灼熱層' : i % 3 === 1 ? '凍てつく雪山 · 氷穴' : '瘴気の谷 · 最深部',
      targetMonsterId: monster.id,
      targetMonsterName: monster.name,
      targetMonsterRarity: monster.rarity,
      description: `攻撃力が急激に高まった「${monster.name}」の調査と討伐。弱点属性の装備を揃えて挑め！`,
      rewardGold: 600 + i * 90,
      rewardExp: 350 + i * 50,
      rewardGems: 100,
      difficultyStars: stars,
      recommendedHr: 6 + Math.floor(i / 3),
    });
  });

  // 4. Master Rank Quests (★7 ~ ★9, HR 16~30 - 30 quests)
  const masterMonsters = MONSTERS_DATABASE.filter(m => m.rarity === 'UR' || m.rarity === 'LR').slice(0, 30);
  masterMonsters.forEach((monster, i) => {
    const stars = 7 + (i % 3);
    quests.push({
      id: `q_master_${i + 1}`,
      title: `【極限 ★${stars}】歴戦の孤高獣 ${monster.name}`,
      rank: 'MASTER',
      rankLabel: `マスター級 (★${stars})`,
      environment: '龍結晶の地 · 断崖',
      targetMonsterId: monster.id,
      targetMonsterName: monster.name,
      targetMonsterRarity: monster.rarity,
      description: `過酷な生態系の頂点に君臨する歴戦の猛者「${monster.name}」。部位破壊を狙い至高の素材を手に入れよ！`,
      rewardGold: 2400 + i * 250,
      rewardExp: 1500 + i * 180,
      rewardGems: 200,
      difficultyStars: stars,
      recommendedHr: 16 + Math.floor(i / 2),
    });
  });

  // 5. Elder & God Raids (★10 ~ ★12, HR 30+ - 25 quests)
  const godMonsters = MONSTERS_DATABASE.filter(m => m.rarity === 'SEC' || m.rarity === 'GOD' || m.rarity === 'GOD+').slice(0, 25);
  godMonsters.forEach((monster, i) => {
    const isGodPlus = monster.rarity === 'GOD+';
    const stars = isGodPlus ? 12 : 10 + (i % 2);
    quests.push({
      id: `q_god_${i + 1}`,
      title: `【神話討伐 ★${stars}】神格の顕現「${monster.name}」`,
      rank: isGodPlus ? 'GOD_RAID' : 'ELDER_RAID',
      rankLabel: isGodPlus ? '超越神話級 (★12)' : `神話級 (★${stars})`,
      environment: '世界の果て · 創世神殿',
      targetMonsterId: monster.id,
      targetMonsterName: monster.name,
      targetMonsterRarity: monster.rarity,
      description: `天変地異を引き起こす絶対神話の存在「${monster.name}」。オトモ魔物と渾身の連携奥義で討ち滅ぼせ！`,
      rewardGold: 9000 + i * 1200,
      rewardExp: 6000 + i * 800,
      rewardGems: isGodPlus ? 1200 : 600,
      difficultyStars: stars,
      recommendedHr: 30 + i * 2,
    });
  });

  return quests;
}

export const QUESTS_DATABASE: Quest[] = generateQuests();
