export interface ApologyRewardEntry {
  rank: number;
  name: string;
  gems: number;
  gold: number;
}

export const APOLOGY_REWARD_LIST: ApologyRewardEntry[] = [
  { rank: 1, name: '無名の均衡', gems: 15000, gold: 30000 },
  { rank: 2, name: 'Rumuu', gems: 12500, gold: 20000 },
  { rank: 3, name: '変な人', gems: 10000, gold: 15000 },
  { rank: 4, name: 'さくさくパンダ', gems: 7500, gold: 10000 },
  { rank: 5, name: 'あざみ', gems: 5000, gold: 8000 },
  { rank: 6, name: '74ニキ', gems: 3000, gold: 6000 },
  { rank: 7, name: 'サクサクゆう', gems: 3000, gold: 6000 },
  { rank: 8, name: 'KAITO_HOSHINO', gems: 3000, gold: 6000 },
  { rank: 9, name: 'ガブガッキー', gems: 3000, gold: 6000 },
  { rank: 10, name: 'トカゲ', gems: 3000, gold: 6000 },
  { rank: 11, name: 'point_', gems: 1500, gold: 5000 },
  { rank: 12, name: 'すみまる', gems: 1500, gold: 5000 },
  { rank: 13, name: 'sk_87', gems: 1500, gold: 5000 },
  { rank: 14, name: '野獣先輩', gems: 1500, gold: 5000 },
  { rank: 15, name: '！？', gems: 1500, gold: 5000 },
  { rank: 16, name: '終　了', gems: 1500, gold: 5000 },
  { rank: 17, name: 'ソ連', gems: 1500, gold: 5000 },
  { rank: 18, name: 'adgjmptw', gems: 1500, gold: 5000 },
];

export function normalizeApologyName(name: string): string {
  return String(name || '').trim().toLowerCase();
}

const APOLOGY_MAP = new Map<string, ApologyRewardEntry>(
  APOLOGY_REWARD_LIST.map(entry => [normalizeApologyName(entry.name), entry])
);

export function getApologyRewardForName(name: string | null | undefined): ApologyRewardEntry | null {
  if (!name) return null;
  return APOLOGY_MAP.get(normalizeApologyName(name)) || null;
}
