import { extractSpreadsheetId } from './sheetsChat';

export interface SheetTabMeta {
  sheetId: number;
  title: string;
  rowCount: number;
  columnCount: number;
}

export interface FullSpreadsheetMeta {
  spreadsheetId: string;
  title: string;
  sheets: SheetTabMeta[];
}

export interface GameSheetInfo {
  name: string;
  label: string;
  keepOnPartialReset: boolean;
}

export const GAME_SHEETS: GameSheetInfo[] = [
  { name: 'accounts', label: 'アカウント', keepOnPartialReset: true },
  { name: 'saves', label: 'セーブデータ', keepOnPartialReset: true },
  { name: 'sessions', label: 'セッション', keepOnPartialReset: false },
  { name: 'market', label: 'マーケット', keepOnPartialReset: false },
  { name: 'friends', label: 'フレンド', keepOnPartialReset: false },
  { name: 'friendRequests', label: 'フレンド申請', keepOnPartialReset: false },
  { name: 'chat', label: 'チャット', keepOnPartialReset: false },
  { name: 'ranking', label: 'ランキング', keepOnPartialReset: true },
  { name: 'pvpLogs', label: 'PvP戦歴', keepOnPartialReset: false },
  { name: 'guilds', label: 'ギルド', keepOnPartialReset: false },
  { name: 'guildBattleLogs', label: 'ギルド対決履歴', keepOnPartialReset: false },
  { name: 'seasons', label: 'シーズン管理', keepOnPartialReset: false },
];

export const PARTIAL_RESET_CLEAR_TABS = [
  'sessions',
  'market',
  'friends',
  'friendRequests',
  'chat',
  'pvpLogs',
  'guilds',
  'guildBattleLogs',
  'seasons',
];

export const ALL_GAME_TABS = GAME_SHEETS.map(s => s.name);

function quoteSheetName(name: string): string {
  return `'${name.replace(/'/g, "''")}'`;
}

function columnIndexToA1(col0: number): string {
  let col = col0 + 1;
  let result = '';
  while (col > 0) {
    const rem = (col - 1) % 26;
    result = String.fromCharCode(65 + rem) + result;
    col = Math.floor((col - 1) / 26);
  }
  return result;
}

function parseErrorMessage(status: number, bodyText: string, fallback: string): Error {
  if (status === 401) {
    return new Error('AUTH_EXPIRED');
  }
  if (status === 403) {
    return new Error('このスプレッドシートへの編集権限がありません。Googleアカウントの権限をご確認ください。');
  }
  if (status === 404) {
    return new Error('スプレッドシートが見つかりません。URLまたはIDをご確認ください。');
  }
  try {
    const parsed = JSON.parse(bodyText);
    const msg = parsed?.error?.message;
    if (msg) return new Error(`${fallback} (${status}): ${msg}`);
  } catch {
    // ignore json parse failure
  }
  return new Error(`${fallback} (${status})`);
}

export async function fetchAllSheetsMeta(
  accessToken: string,
  spreadsheetInput: string
): Promise<FullSpreadsheetMeta> {
  const spreadsheetId = extractSpreadsheetId(spreadsheetInput);
  if (!spreadsheetId) {
    throw new Error('スプレッドシートのURLまたはIDを入力してください。');
  }
  const url = `https://sheets.googleapis.com/v4/spreadsheets/${encodeURIComponent(
    spreadsheetId
  )}?fields=properties.title,sheets.properties(sheetId,title,gridProperties)`;
  const res = await fetch(url, {
    headers: { Authorization: `Bearer ${accessToken}` },
  });
  if (!res.ok) {
    const text = await res.text().catch(() => '');
    throw parseErrorMessage(res.status, text, 'スプレッドシート情報の取得に失敗しました');
  }
  const data = await res.json();
  const sheets: SheetTabMeta[] = Array.isArray(data?.sheets)
    ? data.sheets.map((s: any) => ({
        sheetId: Number(s?.properties?.sheetId ?? 0),
        title: String(s?.properties?.title ?? ''),
        rowCount: Number(s?.properties?.gridProperties?.rowCount ?? 0),
        columnCount: Number(s?.properties?.gridProperties?.columnCount ?? 0),
      }))
    : [];
  return {
    spreadsheetId,
    title: String(data?.properties?.title || 'Google スプレッドシート'),
    sheets: sheets.filter(s => s.title),
  };
}

export async function readSheetValues(
  accessToken: string,
  spreadsheetId: string,
  sheetTitle: string,
  maxRows = 120
): Promise<string[][]> {
  const range = `${quoteSheetName(sheetTitle)}!A1:Z${maxRows}`;
  const url = `https://sheets.googleapis.com/v4/spreadsheets/${encodeURIComponent(
    spreadsheetId
  )}/values/${encodeURIComponent(range)}`;
  const res = await fetch(url, {
    headers: { Authorization: `Bearer ${accessToken}` },
  });
  if (!res.ok) {
    const text = await res.text().catch(() => '');
    throw parseErrorMessage(res.status, text, `シート「${sheetTitle}」の読み込みに失敗しました`);
  }
  const data = await res.json();
  return Array.isArray(data?.values)
    ? data.values.map((row: unknown[]) => row.map(cell => (cell === null || cell === undefined ? '' : String(cell))))
    : [];
}

export async function clearSheetDataRows(
  accessToken: string,
  spreadsheetId: string,
  sheetTitles: string[]
): Promise<string[]> {
  const uniqueTitles = Array.from(new Set(sheetTitles.filter(Boolean)));
  if (uniqueTitles.length === 0) return [];

  const ranges = uniqueTitles.map(title => `${quoteSheetName(title)}!A2:ZZ`);
  const url = `https://sheets.googleapis.com/v4/spreadsheets/${encodeURIComponent(
    spreadsheetId
  )}/values:batchClear`;
  const res = await fetch(url, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ ranges }),
  });
  if (!res.ok) {
    const text = await res.text().catch(() => '');
    throw parseErrorMessage(res.status, text, 'シートデータの初期化に失敗しました');
  }
  return uniqueTitles;
}

export async function updateSheetCell(
  accessToken: string,
  spreadsheetId: string,
  sheetTitle: string,
  row1Based: number,
  col0Based: number,
  value: string
): Promise<void> {
  const a1 = `${quoteSheetName(sheetTitle)}!${columnIndexToA1(col0Based)}${row1Based}`;
  const url = `https://sheets.googleapis.com/v4/spreadsheets/${encodeURIComponent(
    spreadsheetId
  )}/values/${encodeURIComponent(a1)}?valueInputOption=USER_ENTERED`;
  const res = await fetch(url, {
    method: 'PUT',
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ values: [[value]] }),
  });
  if (!res.ok) {
    const text = await res.text().catch(() => '');
    throw parseErrorMessage(res.status, text, 'セルの更新に失敗しました');
  }
}

export async function resetSpreadsheetKeepAccounts(
  accessToken: string,
  spreadsheetId: string,
  existingSheetTitles: string[]
): Promise<{ clearedSheets: string[]; resetAccountCount: number }> {
  const existingSet = new Set(existingSheetTitles);
  const targetsToClear = PARTIAL_RESET_CLEAR_TABS.filter(name => existingSet.has(name));
  const clearedSheets = await clearSheetDataRows(accessToken, spreadsheetId, targetsToClear);

  let resetAccountCount = 0;
  if (existingSet.has('accounts')) {
    const rows = await readSheetValues(accessToken, spreadsheetId, 'accounts', 5000);
    const dataRowCount = Math.max(0, rows.length - 1);
    if (dataRowCount > 0) {
      resetAccountCount = dataRowCount;
      const lastRow = dataRowCount + 1;
      const batchUrl = `https://sheets.googleapis.com/v4/spreadsheets/${encodeURIComponent(
        spreadsheetId
      )}/values:batchUpdate`;
      const res = await fetch(batchUrl, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${accessToken}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          valueInputOption: 'RAW',
          data: [
            {
              range: `${quoteSheetName('accounts')}!F2:G${lastRow}`,
              values: Array.from({ length: dataRowCount }, () => [0, 0]),
            },
            {
              range: `${quoteSheetName('accounts')}!J2:L${lastRow}`,
              values: Array.from({ length: dataRowCount }, () => [1000, 0, 0]),
            },
          ],
        }),
      });
      if (!res.ok) {
        const text = await res.text().catch(() => '');
        throw parseErrorMessage(res.status, text, 'accountsシートのステータス初期化に失敗しました');
      }
    }
  }

  return { clearedSheets, resetAccountCount };
}

export async function resetSpreadsheetAll(
  accessToken: string,
  spreadsheetId: string,
  existingSheetTitles: string[]
): Promise<{ clearedSheets: string[] }> {
  const existingSet = new Set(existingSheetTitles);
  const matchedGameTabs = ALL_GAME_TABS.filter(name => existingSet.has(name));
  const targets = matchedGameTabs.length > 0 ? matchedGameTabs : existingSheetTitles;
  const clearedSheets = await clearSheetDataRows(accessToken, spreadsheetId, targets);
  return { clearedSheets };
}
