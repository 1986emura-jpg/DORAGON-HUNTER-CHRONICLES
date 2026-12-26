import { Quest } from '../types/game';
import { MONSTERS_DATABASE, BOARD_EXPANSION_MONSTERS, OMEGA_CHRONICLE_BOSS } from './monstersData';

export function computeRecommendedHr(m: { maxHp: number; atk: number; def: number }): number {
  const hp = Math.max(1, Number(m.maxHp) || 20);
  const atk = Math.max(1, Number(m.atk) || 4);
  const def = Math.max(0, Number(m.def) || 1);

  for (let h = 1; h <= 250; h++) {
    const pHp = 45 + (h - 1) * 20 + Math.floor((h - 1) * (h - 1) * 0.28);
    const pAtk = 10 + (h - 1) * 9 + Math.floor((h - 1) * (h - 1) * 0.24);
    const pDef = 6 + (h - 1) * 6 + Math.floor((h - 1) * (h - 1) * 0.14);

    const enemyDmgPerTurn = Math.max(1, atk - pDef * 0.5);
    const playerDmgPerTurn = Math.max(1, pAtk - def * 0.4);

    if (pHp / enemyDmgPerTurn >= 5 && hp / playerDmgPerTurn <= 12) {
      return h;
    }
  }
  return 250;
}

export function generateQuests(): Quest[] {
  const quests: Quest[] = [];

  // 0. Special Ultimate Raid Boss Quest (with exclusive custom UI)
  quests.push({
    id: 'q_omega_chronicle',
    title: '【終焉禁忌 Lv.99】終焉覇竜・オメガクロニクル',
    rank: 'GOD_RAID',
    rankLabel: '終焉覇竜 (INF)',
    environment: '虚空の玉座 · 終焉蝕日',
    targetMonsterId: OMEGA_CHRONICLE_BOSS.id,
    targetMonsterName: OMEGA_CHRONICLE_BOSS.name,
    targetMonsterRarity: OMEGA_CHRONICLE_BOSS.rarity,
    description: '全宇宙の理を喰らい尽くす絶対終極の禁忌覇竜。生半可な装備では一瞬で灰燼と化す。',
    rewardGold: 150000,
    rewardExp: 80000,
    rewardGems: 5000,
    difficultyStars: 99,
    recommendedHr: computeRecommendedHr(OMEGA_CHRONICLE_BOSS),
  });

  // 1. Novice Quests (Lv.1 駆け出し・Nランク雑魚狩り - 15 quests)
  const noviceMonsters = MONSTERS_DATABASE.filter(m => m.rarity === 'N' && !m.id.startsWith('m_board_'));
  noviceMonsters.forEach((monster, i) => {
    quests.push({
      id: `q_novice_${i + 1}`,
      title: `【駆け出し Lv.1】${monster.name}の退治`,
      rank: 'NOVICE',
      rankLabel: '駆け出し (Lv.1)',
      environment: '始まりの平原 · 草むら',
      targetMonsterId: monster.id,
      targetMonsterName: monster.name,
      targetMonsterRarity: monster.rarity,
      description: `村の近辺でチョロチョロしている「${monster.name}」を退治して、少額のコインとお肉・素材を回収しよう！`,
      rewardGold: 30 + i * 8,
      rewardExp: 20 + i * 5,
      rewardGems: 25,
      difficultyStars: 1,
      recommendedHr: computeRecommendedHr(monster),
    });
  });

  // 2. Low Rank Quests (Lv.2 ~ Lv.3, HR 2~5 - 25 quests)
  const lowMonsters = MONSTERS_DATABASE.filter(m => (m.rarity === 'UC' || m.rarity === 'R') && !m.id.startsWith('m_board_')).slice(0, 25);
  lowMonsters.forEach((monster, i) => {
    const stars = 2 + (i % 2);
    quests.push({
      id: `q_low_${i + 1}`,
      title: `【下位 Lv.${stars}】${monster.name}の討伐`,
      rank: 'LOW',
      rankLabel: `下位 (Lv.${stars})`,
      environment: i % 2 === 0 ? '古代樹の森 · 迷いの水辺' : '砂塵の荒野 · 岩山',
      targetMonsterId: monster.id,
      targetMonsterName: monster.name,
      targetMonsterRarity: monster.rarity,
      description: `森や荒野で縄張りを主張する「${monster.name}」の討伐依頼。武具の強化素材を集めよう。`,
      rewardGold: 120 + i * 35,
      rewardExp: 80 + i * 20,
      rewardGems: 50,
      difficultyStars: stars,
      recommendedHr: computeRecommendedHr(monster),
    });
  });

  // 3. High Rank Quests (Lv.4 ~ Lv.6, HR 6~15 - 30 quests)
  const highMonsters = MONSTERS_DATABASE.filter(m => (m.rarity === 'SR' || m.rarity === 'SSR') && !m.id.startsWith('m_board_')).slice(0, 30);
  highMonsters.forEach((monster, i) => {
    const stars = 4 + (i % 3);
    quests.push({
      id: `q_high_${i + 1}`,
      title: `【上位 Lv.${stars}】強襲！凶暴化せし${monster.name}`,
      rank: 'HIGH',
      rankLabel: `上位 (Lv.${stars})`,
      environment: i % 3 === 0 ? '紅蓮の溶岩洞 · 灼熱層' : i % 3 === 1 ? '凍てつく雪山 · 氷穴' : '瘴気の谷 · 最深部',
      targetMonsterId: monster.id,
      targetMonsterName: monster.name,
      targetMonsterRarity: monster.rarity,
      description: `攻撃力が急激に高まった「${monster.name}」の調査と討伐。弱点属性の装備を揃えて挑め！`,
      rewardGold: 600 + i * 90,
      rewardExp: 350 + i * 50,
      rewardGems: 100,
      difficultyStars: stars,
      recommendedHr: computeRecommendedHr(monster),
    });
  });

  // 4. Master Rank Quests (Lv.7 ~ Lv.9, HR 16~30 - 30 quests)
  const masterMonsters = MONSTERS_DATABASE.filter(m => (m.rarity === 'UR' || m.rarity === 'LR') && !m.id.startsWith('m_board_')).slice(0, 30);
  masterMonsters.forEach((monster, i) => {
    const stars = 7 + (i % 3);
    quests.push({
      id: `q_master_${i + 1}`,
      title: `【極限 Lv.${stars}】歴戦の孤高獣 ${monster.name}`,
      rank: 'MASTER',
      rankLabel: `マスター級 (Lv.${stars})`,
      environment: '龍結晶の地 · 断崖',
      targetMonsterId: monster.id,
      targetMonsterName: monster.name,
      targetMonsterRarity: monster.rarity,
      description: `過酷な生態系の頂点に君臨する歴戦の猛者「${monster.name}」。部位破壊を狙い至高の素材を手に入れよ！`,
      rewardGold: 2400 + i * 250,
      rewardExp: 1500 + i * 180,
      rewardGems: 200,
      difficultyStars: stars,
      recommendedHr: computeRecommendedHr(monster),
    });
  });

  // 5. Elder & God Raids (Lv.10 ~ Lv.12, HR 30+ - 25 quests)
  const godMonsters = MONSTERS_DATABASE.filter(m => (m.rarity === 'SEC' || m.rarity === 'GOD' || m.rarity === 'GOD+') && !m.id.startsWith('m_board_')).slice(0, 25);
  godMonsters.forEach((monster, i) => {
    const isGodPlus = monster.rarity === 'GOD+';
    const stars = isGodPlus ? 12 : 10 + (i % 2);
    quests.push({
      id: `q_god_${i + 1}`,
      title: `【神話討伐 Lv.${stars}】神格の顕現「${monster.name}」`,
      rank: isGodPlus ? 'GOD_RAID' : 'ELDER_RAID',
      rankLabel: isGodPlus ? '超越神話級 (Lv.12)' : `神話級 (Lv.${stars})`,
      environment: '世界の果て · 創世神殿',
      targetMonsterId: monster.id,
      targetMonsterName: monster.name,
      targetMonsterRarity: monster.rarity,
      description: `天変地異を引き起こす絶対神話の存在「${monster.name}」。オトモ魔物と渾身の連携奥義で討ち滅ぼせ！`,
      rewardGold: 9000 + i * 1200,
      rewardExp: 6000 + i * 800,
      rewardGems: isGodPlus ? 1200 : 600,
      difficultyStars: stars,
      recommendedHr: computeRecommendedHr(monster),
    });
  });

  // 6. +100 New Quest Board Expansion Quests (all 100 monsters appear on the board!)
  const ENV_LIST = [
    '紅蓮火山・深層火口', '永遠氷河・白銀洞窟', '雷雲峰・紫電頂', '深海溝・忘却の遺跡', '古竜の墓標・蒼冥谷',
  ];
  BOARD_EXPANSION_MONSTERS.forEach((monster, i) => {
    const r = monster.rarity;
    const rank: Quest['rank'] =
      r === 'N' ? 'NOVICE' :
      r === 'UC' || r === 'R' ? 'LOW' :
      r === 'SR' || r === 'SSR' ? 'HIGH' :
      r === 'UR' || r === 'LR' ? 'MASTER' :
      r === 'GOD+' ? 'GOD_RAID' : 'ELDER_RAID';

    const stars =
      r === 'N' ? 1 :
      r === 'UC' ? 2 :
      r === 'R' ? 3 :
      r === 'SR' ? 4 :
      r === 'SSR' ? 6 :
      r === 'UR' ? 7 :
      r === 'LR' ? 9 :
      r === 'SEC' ? 10 :
      r === 'GOD' ? 11 : 12;

    quests.push({
      id: `q_board_${i + 1}`,
      title: `【追加依頼 Lv.${stars}】${monster.name}の討伐`,
      rank,
      rankLabel: `追加依頼 (Lv.${stars})`,
      environment: ENV_LIST[i % ENV_LIST.length],
      targetMonsterId: monster.id,
      targetMonsterName: monster.name,
      targetMonsterRarity: monster.rarity,
      description: `ギルド掲示板に新たに追加された「${monster.name}」の緊急討伐依頼。希少素材と報酬を獲得せよ。`,
      rewardGold: 100 + i * 180,
      rewardExp: 60 + i * 95,
      rewardGems: 35 + Math.floor(i / 5) * 35,
      difficultyStars: stars,
      recommendedHr: computeRecommendedHr(monster),
    });
  });

  return quests;
}

export const QUESTS_DATABASE: Quest[] = generateQuests();

