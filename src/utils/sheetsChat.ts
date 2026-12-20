import { initializeApp, getApps, getApp } from 'firebase/app';
import { getAuth, signInWithPopup, GoogleAuthProvider, onAuthStateChanged, User } from 'firebase/auth';
import firebaseConfig from '../../firebase-applet-config.json';
import { ChatMessage } from '../types/game';

const SHEETS_SCOPE = 'https://www.googleapis.com/auth/spreadsheets';

const app = getApps().length > 0 ? getApp() : initializeApp(firebaseConfig);
const auth = getAuth(app);

const provider = new GoogleAuthProvider();
provider.addScope(SHEETS_SCOPE);

let isSigningIn = false;
// Access token is cached strictly in memory (never stored in localStorage/sessionStorage)
let cachedAccessToken: string | null = null;

export const initSheetsAuth = (
  onAuthSuccess?: (user: User, token: string) => void,
  onAuthFailure?: () => void
) => {
  return onAuthStateChanged(auth, async (user: User | null) => {
    if (user) {
      if (cachedAccessToken) {
        if (onAuthSuccess) onAuthSuccess(user, cachedAccessToken);
      } else if (!isSigningIn) {
        cachedAccessToken = null;
        if (onAuthFailure) onAuthFailure();
      }
    } else {
      cachedAccessToken = null;
      if (onAuthFailure) onAuthFailure();
    }
  });
};

export const googleSignInForSheets = async (): Promise<{ user: User; accessToken: string } | null> => {
  try {
    isSigningIn = true;
    const result = await signInWithPopup(auth, provider);
    const credential = GoogleAuthProvider.credentialFromResult(result);
    if (!credential?.accessToken) {
      throw new Error('Google認証トークンを取得できませんでした。');
    }
    cachedAccessToken = credential.accessToken;
    return { user: result.user, accessToken: cachedAccessToken };
  } finally {
    isSigningIn = false;
  }
};

export const getSheetsAccessToken = (): string | null => cachedAccessToken;

export const sheetsLogout = async () => {
  await auth.signOut();
  cachedAccessToken = null;
};

export interface SheetMeta {
  spreadsheetId: string;
  title: string;
  firstSheetTitle: string;
}

export async function fetchSpreadsheetMeta(accessToken: string, spreadsheetId: string): Promise<SheetMeta> {
  const cleanId = extractSpreadsheetId(spreadsheetId);
  const res = await fetch(
    `https://sheets.googleapis.com/v4/spreadsheets/${encodeURIComponent(cleanId)}?fields=properties.title,sheets.properties.title`,
    {
      headers: { Authorization: `Bearer ${accessToken}` },
    }
  );
  if (!res.ok) {
    const errText = await res.text().catch(() => '');
    throw new Error(res.status === 401 ? 'AUTH_EXPIRED' : `スプレッドシートを取得できません (${res.status}) ${errText}`);
  }
  const data = await res.json();
  const firstSheetTitle = data?.sheets?.[0]?.properties?.title;
  if (!firstSheetTitle) {
    throw new Error('スプレッドシート内にシートが見つかりません。');
  }
  return {
    spreadsheetId: cleanId,
    title: data?.properties?.title || 'Chat Sheet',
    firstSheetTitle,
  };
}

export function extractSpreadsheetId(input: string): string {
  const trimmed = input.trim();
  const urlMatch = trimmed.match(/\/spreadsheets\/d\/([a-zA-Z0-9-_]+)/);
  if (urlMatch) return urlMatch[1];
  return trimmed;
}

export async function createChatSpreadsheet(accessToken: string, title: string): Promise<SheetMeta> {
  const res = await fetch('https://sheets.googleapis.com/v4/spreadsheets', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      properties: { title },
      sheets: [
        {
          properties: {
            title: 'チャットログ',
          },
        },
      ],
    }),
  });
  if (!res.ok) {
    throw new Error(res.status === 401 ? 'AUTH_EXPIRED' : `スプレッドシート作成に失敗しました (${res.status})`);
  }
  const data = await res.json();
  const spreadsheetId = data.spreadsheetId as string;
  const firstSheetTitle = data?.sheets?.[0]?.properties?.title || 'チャットログ';

  // Write header row
  await fetch(
    `https://sheets.googleapis.com/v4/spreadsheets/${encodeURIComponent(spreadsheetId)}/values/${encodeURIComponent(`${firstSheetTitle}!A1:E1`)}?valueInputOption=RAW`,
    {
      method: 'PUT',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        values: [['ID', '日時', '送信者', 'HR', 'メッセージ']],
      }),
    }
  );

  return {
    spreadsheetId,
    title: data?.properties?.title || title,
    firstSheetTitle,
  };
}

export async function readChatRowsFromSheet(accessToken: string, meta: SheetMeta): Promise<ChatMessage[]> {
  const range = `${meta.firstSheetTitle}!A2:E500`;
  const res = await fetch(
    `https://sheets.googleapis.com/v4/spreadsheets/${encodeURIComponent(meta.spreadsheetId)}/values/${encodeURIComponent(range)}`,
    {
      headers: { Authorization: `Bearer ${accessToken}` },
    }
  );
  if (!res.ok) {
    throw new Error(res.status === 401 ? 'AUTH_EXPIRED' : `チャット履歴の読み込みに失敗しました (${res.status})`);
  }
  const data = await res.json();
  const rows: string[][] = Array.isArray(data.values) ? data.values : [];
  return rows
    .filter(r => r && r.length >= 5 && String(r[4] || '').trim())
    .map((r, i) => {
      const parsedTime = Date.parse(r[1]);
      return {
        id: r[0] || `sheet_row_${i}_${r[1] || ''}`,
        timestamp: Number.isNaN(parsedTime) ? Date.now() : parsedTime,
        senderName: String(r[2] || '名無しの狩人'),
        senderHr: Math.max(1, parseInt(String(r[3] || '1'), 10) || 1),
        text: String(r[4] || ''),
        source: 'SHEETS' as const,
      };
    });
}

export async function appendChatMessageToSheet(
  accessToken: string,
  meta: SheetMeta,
  msg: ChatMessage
): Promise<void> {
  const range = `${meta.firstSheetTitle}!A:E`;
  const res = await fetch(
    `https://sheets.googleapis.com/v4/spreadsheets/${encodeURIComponent(meta.spreadsheetId)}/values/${encodeURIComponent(range)}:append?valueInputOption=RAW&insertDataOption=INSERT_ROWS`,
    {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        values: [[
          msg.id,
          new Date(msg.timestamp).toISOString(),
          msg.senderName,
          msg.senderHr,
          msg.text,
        ]],
      }),
    }
  );
  if (!res.ok) {
    throw new Error(res.status === 401 ? 'AUTH_EXPIRED' : `スプレッドシートへの書き込みに失敗しました (${res.status})`);
  }
}

export async function appendBatchMessagesToSheet(
  accessToken: string,
  meta: SheetMeta,
  messages: ChatMessage[]
): Promise<void> {
  if (messages.length === 0) return;
  const range = `${meta.firstSheetTitle}!A:E`;
  const res = await fetch(
    `https://sheets.googleapis.com/v4/spreadsheets/${encodeURIComponent(meta.spreadsheetId)}/values/${encodeURIComponent(range)}:append?valueInputOption=RAW&insertDataOption=INSERT_ROWS`,
    {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        values: messages.map(msg => [
          msg.id,
          new Date(msg.timestamp).toISOString(),
          msg.senderName,
          msg.senderHr,
          msg.text,
        ]),
      }),
    }
  );
  if (!res.ok) {
    throw new Error(res.status === 401 ? 'AUTH_EXPIRED' : `一括同期に失敗しました (${res.status})`);
  }
}
