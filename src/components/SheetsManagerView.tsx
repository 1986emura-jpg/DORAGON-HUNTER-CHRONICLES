import React, { useEffect, useMemo, useState } from 'react';
import {
  FileSpreadsheet,
  RefreshCw,
  LogOut,
  Trash2,
  ShieldAlert,
  UserCheck,
  CheckCircle2,
  AlertTriangle,
  Search,
  Edit3,
  Check,
  X,
  Loader2,
  Plus,
} from 'lucide-react';
import { User } from 'firebase/auth';
import {
  initSheetsAuth,
  googleSignInForSheets,
  getSheetsAccessToken,
  sheetsLogout,
  createChatSpreadsheet,
} from '../utils/sheetsChat';
import {
  FullSpreadsheetMeta,
  GAME_SHEETS,
  fetchAllSheetsMeta,
  readSheetValues,
  clearSheetDataRows,
  resetSpreadsheetKeepAccounts,
  resetSpreadsheetAll,
  updateSheetCell,
} from '../utils/sheetsAdmin';
import { sound } from '../utils/audio';

const SAVED_SHEET_ID_KEY = 'dhc_admin_spreadsheet_id';

type ConfirmAction =
  | null
  | { type: 'CLEAR_CURRENT'; sheetTitle: string }
  | { type: 'KEEP_ACCOUNTS' }
  | { type: 'RESET_ALL' };

export const SheetsManagerView: React.FC = () => {
  const [user, setUser] = useState<User | null>(null);
  const [accessToken, setAccessToken] = useState<string | null>(() => getSheetsAccessToken());
  const [authLoading, setAuthLoading] = useState(false);

  const [sheetInput, setSheetInput] = useState(() => {
    try {
      return localStorage.getItem(SAVED_SHEET_ID_KEY) || '';
    } catch {
      return '';
    }
  });
  const [meta, setMeta] = useState<FullSpreadsheetMeta | null>(null);
  const [selectedTab, setSelectedTab] = useState<string>('');
  const [rows, setRows] = useState<string[][]>([]);
  const [loadingMeta, setLoadingMeta] = useState(false);
  const [loadingRows, setLoadingRows] = useState(false);
  const [runningAction, setRunningAction] = useState(false);

  const [searchQuery, setSearchQuery] = useState('');
  const [confirmAction, setConfirmAction] = useState<ConfirmAction>(null);
  const [editingCell, setEditingCell] = useState<{ rowIdx: number; colIdx: number; value: string } | null>(null);
  const [savingCell, setSavingCell] = useState(false);

  const [statusMessage, setStatusMessage] = useState<{ type: 'success' | 'error' | 'auth'; text: string } | null>(null);

  useEffect(() => {
    const unsub = initSheetsAuth(
      (authedUser, token) => {
        setUser(authedUser);
        setAccessToken(token);
      },
      () => {
        setUser(null);
        setAccessToken(null);
      }
    );
    return () => unsub();
  }, []);

  const handleApiError = (err: unknown) => {
    const message = err instanceof Error ? err.message : '操作に失敗しました。';
    if (message === 'AUTH_EXPIRED') {
      setAccessToken(null);
      setStatusMessage({
        type: 'auth',
        text: 'Google認証の有効期限が切れました。もう一度サインインしてください。',
      });
      return;
    }
    setStatusMessage({ type: 'error', text: message });
  };

  const handleSignIn = async () => {
    sound.playClick();
    setAuthLoading(true);
    setStatusMessage(null);
    try {
      const result = await googleSignInForSheets();
      if (result) {
        setUser(result.user);
        setAccessToken(result.accessToken);
        setStatusMessage({
          type: 'success',
          text: `${result.user.email || 'Googleアカウント'} で接続しました。スプレッドシートURLを入力して読み込めます。`,
        });
      }
    } catch (err) {
      handleApiError(err);
    } finally {
      setAuthLoading(false);
    }
  };

  const handleSignOut = async () => {
    sound.playClick();
    await sheetsLogout();
    setUser(null);
    setAccessToken(null);
    setMeta(null);
    setSelectedTab('');
    setRows([]);
    setConfirmAction(null);
    setStatusMessage(null);
  };

  const loadTabRows = async (token: string, spreadsheetId: string, tabTitle: string) => {
    setLoadingRows(true);
    setEditingCell(null);
    try {
      const data = await readSheetValues(token, spreadsheetId, tabTitle, 120);
      setRows(data);
    } catch (err) {
      handleApiError(err);
      setRows([]);
    } finally {
      setLoadingRows(false);
    }
  };

  const handleLoadSpreadsheet = async (inputOverride?: string, tokenOverride?: string) => {
    const token = tokenOverride || accessToken;
    const rawInput = (inputOverride ?? sheetInput).trim();
    if (!token) return;
    if (!rawInput) {
      setStatusMessage({ type: 'error', text: 'スプレッドシートのURLまたはIDを入力してください。' });
      return;
    }

    sound.playClick();
    setLoadingMeta(true);
    setStatusMessage(null);
    setConfirmAction(null);
    try {
      const loadedMeta = await fetchAllSheetsMeta(token, rawInput);
      setMeta(loadedMeta);
      try {
        localStorage.setItem(SAVED_SHEET_ID_KEY, loadedMeta.spreadsheetId);
      } catch {
        // ignore storage errors
      }
      const preferred =
        loadedMeta.sheets.find(s => s.title === 'accounts')?.title ||
        loadedMeta.sheets[0]?.title ||
        '';
      setSelectedTab(preferred);
      if (preferred) {
        await loadTabRows(token, loadedMeta.spreadsheetId, preferred);
      } else {
        setRows([]);
      }
      setStatusMessage({
        type: 'success',
        text: `「${loadedMeta.title}」（全${loadedMeta.sheets.length}シート）を読み込みました。`,
      });
    } catch (err) {
      handleApiError(err);
      setMeta(null);
      setRows([]);
    } finally {
      setLoadingMeta(false);
    }
  };

  const handleCreateNewSheet = async () => {
    if (!accessToken) return;
    sound.playClick();
    setLoadingMeta(true);
    setStatusMessage(null);
    try {
      const created = await createChatSpreadsheet(accessToken, 'DORAGON HUNTER チャットログ');
      setSheetInput(created.spreadsheetId);
      await handleLoadSpreadsheet(created.spreadsheetId, accessToken);
    } catch (err) {
      handleApiError(err);
    } finally {
      setLoadingMeta(false);
    }
  };

  const handleSelectTab = async (tabTitle: string) => {
    sound.playClick();
    setSelectedTab(tabTitle);
    setSearchQuery('');
    setConfirmAction(null);
    if (accessToken && meta) {
      await loadTabRows(accessToken, meta.spreadsheetId, tabTitle);
    }
  };

  const handleExecuteAction = async () => {
    if (!accessToken || !meta || !confirmAction) return;
    sound.playClick();
    setRunningAction(true);
    setStatusMessage(null);
    try {
      const existingTitles = meta.sheets.map(s => s.title);
      if (confirmAction.type === 'CLEAR_CURRENT') {
        await clearSheetDataRows(accessToken, meta.spreadsheetId, [confirmAction.sheetTitle]);
        setStatusMessage({
          type: 'success',
          text: `シート「${confirmAction.sheetTitle}」のデータ行を初期化しました（1行目のヘッダーは保持）。`,
        });
      } else if (confirmAction.type === 'KEEP_ACCOUNTS') {
        const res = await resetSpreadsheetKeepAccounts(accessToken, meta.spreadsheetId, existingTitles);
        setStatusMessage({
          type: 'success',
          text: `アカウント（${res.resetAccountCount}件）とセーブデータを保持して初期化しました（クリア: ${res.clearedSheets.join(', ') || '対象なし'}／PvPポイントを1000にリセット）。`,
        });
      } else if (confirmAction.type === 'RESET_ALL') {
        const res = await resetSpreadsheetAll(accessToken, meta.spreadsheetId, existingTitles);
        setStatusMessage({
          type: 'success',
          text: `全${res.clearedSheets.length}シートのデータ行を完全初期化しました（1行目のヘッダーは保持）。`,
        });
      }
      setConfirmAction(null);
      if (selectedTab) {
        await loadTabRows(accessToken, meta.spreadsheetId, selectedTab);
      }
    } catch (err) {
      handleApiError(err);
    } finally {
      setRunningAction(false);
    }
  };

  const handleSaveCell = async () => {
    if (!accessToken || !meta || !selectedTab || !editingCell) return;
    setSavingCell(true);
    setStatusMessage(null);
    try {
      const row1Based = editingCell.rowIdx + 1;
      await updateSheetCell(
        accessToken,
        meta.spreadsheetId,
        selectedTab,
        row1Based,
        editingCell.colIdx,
        editingCell.value
      );
      setRows(prev => {
        const next = prev.map(r => [...r]);
        while (next[editingCell.rowIdx].length <= editingCell.colIdx) {
          next[editingCell.rowIdx].push('');
        }
        next[editingCell.rowIdx][editingCell.colIdx] = editingCell.value;
        return next;
      });
      setEditingCell(null);
      setStatusMessage({
        type: 'success',
        text: `セルを更新しました（${selectedTab} ${row1Based}行目）。`,
      });
    } catch (err) {
      handleApiError(err);
    } finally {
      setSavingCell(false);
    }
  };

  const gameSheetMap = useMemo(
    () => new Map(GAME_SHEETS.map(info => [info.name, info])),
    []
  );

  const maxColumns = useMemo(() => {
    const widest = rows.reduce((max, row) => Math.max(max, row.length), 0);
    return Math.max(1, widest);
  }, [rows]);

  const headerRow = rows[0] || [];
  const bodyRowsWithIndex = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return rows
      .slice(1)
      .map((cells, i) => ({ cells, rowIdx: i + 1 }))
      .filter(({ cells }) => {
        if (!q) return true;
        return cells.some(c => c.toLowerCase().includes(q));
      });
  }, [rows, searchQuery]);

  if (!accessToken) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-10">
        <div className="bg-[#0e0c09] border border-[#c9a44c]/40 rounded-2xl p-6 sm:p-8 shadow-2xl space-y-6">
          <div className="flex items-start gap-4">
            <div className="w-12 h-12 rounded-xl bg-emerald-950/70 border border-emerald-500/40 flex items-center justify-center shrink-0">
              <FileSpreadsheet className="w-6 h-6 text-emerald-300" />
            </div>
            <div>
              <h1 className="text-xl sm:text-2xl font-serif font-black royal-text-gold">
                Googleスプレッドシート管理
              </h1>
              <p className="text-sm text-stone-300 mt-1 leading-relaxed">
                Googleアカウントでサインインすると、ゲームのGASスプレッドシートをこの画面から直接確認・編集・初期化できます。
              </p>
            </div>
          </div>

          <div className="grid sm:grid-cols-3 gap-3 text-xs">
            <div className="rounded-xl bg-stone-950/80 border border-stone-800 p-3.5">
              <div className="font-bold text-[#ebd494] mb-1">シート閲覧・セル編集</div>
              <div className="text-stone-400">accounts / chat / ranking などの内容を検索し、その場で直接書き換え可能</div>
            </div>
            <div className="rounded-xl bg-stone-950/80 border border-stone-800 p-3.5">
              <div className="font-bold text-amber-300 mb-1">アカウント残して初期化</div>
              <div className="text-stone-400">登録アカウントとセーブを残し、他データとPvP戦績を一括リセット</div>
            </div>
            <div className="rounded-xl bg-stone-950/80 border border-stone-800 p-3.5">
              <div className="font-bold text-rose-300 mb-1">全シート完全初期化</div>
              <div className="text-stone-400">1行目のヘッダーだけを残して全ゲームシートをワンクリックでクリア</div>
            </div>
          </div>

          {statusMessage && (
            <div className="flex items-start gap-2.5 p-3.5 rounded-xl bg-rose-950/40 border border-rose-500/40 text-xs text-rose-200">
              <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-rose-400" />
              <span>{statusMessage.text}</span>
            </div>
          )}

          <div className="pt-2 flex flex-col sm:flex-row sm:items-center gap-3">
            <button
              type="button"
              onClick={handleSignIn}
              disabled={authLoading}
              className="inline-flex items-center justify-center gap-2.5 px-6 py-3 rounded-xl font-black text-sm bg-gradient-to-b from-[#ebd282] to-[#b99036] hover:from-[#f3df9b] hover:to-[#caa044] text-stone-950 border border-[#f5e4b2] shadow-lg transition-all disabled:opacity-60"
            >
              {authLoading ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <FileSpreadsheet className="w-4 h-4" />
              )}
              <span>Googleでサインインして接続</span>
            </button>
            <span className="text-[11px] text-stone-400">
              認証トークンはメモリ内のみに保持され、外部サーバーへ保存されません。
            </span>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-3 sm:px-5 py-6 space-y-5">
      {/* Header & Account Bar */}
      <div className="bg-[#0e0c09] border border-[#c9a44c]/35 rounded-2xl p-4 sm:p-5 flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-emerald-950/70 border border-emerald-500/40 flex items-center justify-center shrink-0">
            <FileSpreadsheet className="w-5 h-5 text-emerald-300" />
          </div>
          <div>
            <h1 className="text-lg font-serif font-black royal-text-gold">
              Googleスプレッドシート管理
            </h1>
            <div className="text-xs text-stone-400 flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-emerald-400 inline-block" />
              <span className="truncate max-w-[260px] sm:max-w-md">
                {user?.email || user?.displayName || 'Googleアカウント接続中'}
              </span>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleCreateNewSheet}
            disabled={loadingMeta}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-bold bg-stone-900 hover:bg-stone-800 border border-stone-700 text-stone-200 transition-colors disabled:opacity-50"
          >
            <Plus className="w-3.5 h-3.5 text-emerald-400" />
            <span>新規ログシート作成</span>
          </button>
          <button
            type="button"
            onClick={handleSignOut}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-bold bg-stone-950 hover:bg-stone-900 border border-stone-800 text-stone-400 hover:text-stone-100 transition-colors"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>サインアウト</span>
          </button>
        </div>
      </div>

      {/* Spreadsheet URL Loader */}
      <div className="bg-[#0e0c09] border border-stone-800 rounded-2xl p-4 space-y-3">
        <label className="block text-xs font-bold text-[#ebd494]">
          操作するスプレッドシートのURL または ID
        </label>
        <div className="flex flex-col sm:flex-row gap-2">
          <input
            type="text"
            value={sheetInput}
            onChange={e => setSheetInput(e.target.value)}
            onKeyDown={e => {
              if (e.key === 'Enter') handleLoadSpreadsheet();
            }}
            placeholder="https://docs.google.com/spreadsheets/d/..."
            className="flex-1 px-3.5 py-2.5 rounded-xl bg-stone-950 border border-stone-700 focus:border-[#c9a44c] focus:outline-none text-xs sm:text-sm text-stone-100 placeholder:text-stone-600"
          />
          <button
            type="button"
            onClick={() => handleLoadSpreadsheet()}
            disabled={loadingMeta}
            className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl text-xs sm:text-sm font-black bg-gradient-to-b from-[#e4c46f] to-[#b8913a] hover:from-[#eed489] hover:to-[#c9a145] text-stone-950 border border-[#f4dfb0] transition-all shrink-0 disabled:opacity-60"
          >
            {loadingMeta ? <Loader2 className="w-4 h-4 animate-spin" /> : <RefreshCw className="w-4 h-4" />}
            <span>読み込む</span>
          </button>
        </div>
        {meta && (
          <div className="text-xs text-stone-400">
            接続中: <span className="text-stone-100 font-bold">{meta.title}</span>
            <span className="ml-2 text-stone-500">({meta.sheets.length} シート)</span>
          </div>
        )}
      </div>

      {/* Status Banner */}
      {statusMessage && (
        <div
          className={`flex flex-wrap items-center justify-between gap-2 p-3.5 rounded-xl border text-xs ${
            statusMessage.type === 'success'
              ? 'bg-emerald-950/40 border-emerald-500/40 text-emerald-200'
              : 'bg-rose-950/40 border-rose-500/40 text-rose-200'
          }`}
        >
          <div className="flex items-center gap-2">
            {statusMessage.type === 'success' ? (
              <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-400" />
            ) : (
              <AlertTriangle className="w-4 h-4 shrink-0 text-rose-400" />
            )}
            <span>{statusMessage.text}</span>
          </div>
          {statusMessage.type === 'auth' && (
            <button
              type="button"
              onClick={handleSignIn}
              className="px-3 py-1 rounded-lg bg-amber-400 text-stone-950 font-black text-[11px]"
            >
              再サインイン
            </button>
          )}
        </div>
      )}

      {/* Loaded Spreadsheet Controls & Data Viewer */}
      {meta && (
        <>
          {/* Quick Reset Actions */}
          <div className="grid md:grid-cols-3 gap-3">
            <button
              type="button"
              disabled={runningAction}
              onClick={() => {
                sound.playClick();
                setConfirmAction({ type: 'KEEP_ACCOUNTS' });
              }}
              className="text-left p-4 rounded-2xl bg-amber-950/25 hover:bg-amber-950/40 border border-amber-500/35 transition-colors disabled:opacity-50"
            >
              <div className="flex items-center gap-2 text-amber-300 font-black text-sm">
                <UserCheck className="w-4 h-4" />
                <span>アカウントだけ残して初期化</span>
              </div>
              <p className="text-[11px] text-stone-300 mt-1.5 leading-relaxed">
                accounts・savesを残し、チャット・マーケット・PvP戦歴・ギルド・シーズンを削除。PvPを1000 PTにリセット。
              </p>
            </button>

            <button
              type="button"
              disabled={runningAction || !selectedTab}
              onClick={() => {
                sound.playClick();
                setConfirmAction({ type: 'CLEAR_CURRENT', sheetTitle: selectedTab });
              }}
              className="text-left p-4 rounded-2xl bg-stone-900/70 hover:bg-stone-800/80 border border-stone-700 transition-colors disabled:opacity-50"
            >
              <div className="flex items-center gap-2 text-stone-100 font-black text-sm">
                <Trash2 className="w-4 h-4 text-cyan-300" />
                <span>選択シートを初期化</span>
              </div>
              <p className="text-[11px] text-stone-400 mt-1.5 leading-relaxed">
                現在開いている「{selectedTab || '-'}」の2行目以降を削除します（ヘッダーは保持）。
              </p>
            </button>

            <button
              type="button"
              disabled={runningAction}
              onClick={() => {
                sound.playClick();
                setConfirmAction({ type: 'RESET_ALL' });
              }}
              className="text-left p-4 rounded-2xl bg-rose-950/25 hover:bg-rose-950/40 border border-rose-500/35 transition-colors disabled:opacity-50"
            >
              <div className="flex items-center gap-2 text-rose-300 font-black text-sm">
                <ShieldAlert className="w-4 h-4" />
                <span>全シート完全初期化</span>
              </div>
              <p className="text-[11px] text-stone-300 mt-1.5 leading-relaxed">
                1行目のヘッダーだけを残し、すべてのゲームシートのデータ行を消去します。
              </p>
            </button>
          </div>

          {/* Inline Confirmation Bar */}
          {confirmAction && (
            <div className="p-4 rounded-2xl bg-rose-950/50 border border-rose-400/60 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-start gap-2.5 text-xs text-rose-100">
                <AlertTriangle className="w-4 h-4 text-rose-300 shrink-0 mt-0.5" />
                <div>
                  {confirmAction.type === 'KEEP_ACCOUNTS' && (
                    <span>
                      <strong>アカウントとセーブデータ以外</strong>をすべて初期化し、PvPポイントを1000 PTにリセットします。よろしいですか？
                    </span>
                  )}
                  {confirmAction.type === 'CLEAR_CURRENT' && (
                    <span>
                      シート「<strong>{confirmAction.sheetTitle}</strong>」のデータ行（2行目以降）を削除します。元に戻せません。
                    </span>
                  )}
                  {confirmAction.type === 'RESET_ALL' && (
                    <span>
                      <strong>アカウントを含む全シートのデータ行</strong>を完全初期化します（ヘッダーのみ残ります）。本当によろしいですか？
                    </span>
                  )}
                </div>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  disabled={runningAction}
                  onClick={handleExecuteAction}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-black bg-rose-500 hover:bg-rose-400 text-white disabled:opacity-60"
                >
                  {runningAction && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  <span>実行する</span>
                </button>
                <button
                  type="button"
                  disabled={runningAction}
                  onClick={() => setConfirmAction(null)}
                  className="px-3 py-2 rounded-lg text-xs font-bold bg-stone-900 hover:bg-stone-800 text-stone-300 border border-stone-700"
                >
                  キャンセル
                </button>
              </div>
            </div>
          )}

          {/* Sheet Tabs Selector */}
          <div className="flex items-center gap-2 overflow-x-auto pb-1">
            {meta.sheets.map(sheet => {
              const info = gameSheetMap.get(sheet.title);
              const active = sheet.title === selectedTab;
              return (
                <button
                  key={sheet.sheetId}
                  type="button"
                  onClick={() => handleSelectTab(sheet.title)}
                  className={`px-3.5 py-2 rounded-xl border text-xs font-bold whitespace-nowrap transition-all shrink-0 ${
                    active
                      ? 'bg-[#c9a44c]/20 border-[#d4af57] text-[#f5e3b0]'
                      : 'bg-stone-950 border-stone-800 text-stone-400 hover:text-stone-200 hover:border-stone-700'
                  }`}
                >
                  <span>{sheet.title}</span>
                  {info && <span className="ml-1.5 text-[10px] opacity-75">({info.label})</span>}
                </button>
              );
            })}
          </div>

          {/* Data Table Viewer */}
          <div className="bg-[#0e0c09] border border-stone-800 rounded-2xl overflow-hidden">
            <div className="px-4 py-3 border-b border-stone-800 flex flex-col sm:flex-row sm:items-center justify-between gap-2 bg-stone-950/70">
              <div className="flex items-center gap-2 text-xs">
                <span className="font-black text-[#ebd494]">{selectedTab}</span>
                <span className="text-stone-500">
                  {Math.max(0, rows.length - 1)} 行（最大120行表示）
                </span>
                <span className="text-[10px] text-stone-500 hidden sm:inline">
                  ・セルをクリックすると直接編集できます
                </span>
              </div>
              <div className="flex items-center gap-2">
                <div className="relative">
                  <Search className="w-3.5 h-3.5 text-stone-500 absolute left-2.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={e => setSearchQuery(e.target.value)}
                    placeholder="絞り込み検索..."
                    className="pl-8 pr-3 py-1.5 rounded-lg bg-stone-900 border border-stone-700 focus:border-[#c9a44c] focus:outline-none text-xs text-stone-100 w-44"
                  />
                </div>
                <button
                  type="button"
                  disabled={loadingRows}
                  onClick={() => meta && selectedTab && loadTabRows(accessToken, meta.spreadsheetId, selectedTab)}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-stone-900 hover:bg-stone-800 border border-stone-700 text-xs text-stone-200 disabled:opacity-50"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${loadingRows ? 'animate-spin' : ''}`} />
                  <span>更新</span>
                </button>
              </div>
            </div>

            {loadingRows ? (
              <div className="p-10 flex items-center justify-center gap-2 text-sm text-stone-400">
                <Loader2 className="w-4 h-4 animate-spin text-[#dfbc67]" />
                <span>読み込み中...</span>
              </div>
            ) : rows.length === 0 ? (
              <div className="p-10 text-center text-sm text-stone-500">
                このシートにはデータがありません。
              </div>
            ) : (
              <div className="overflow-x-auto max-h-[520px]">
                <table className="w-full text-xs text-left border-collapse">
                  <thead className="sticky top-0 z-10 bg-stone-950 border-b border-[#c9a44c]/30">
                    <tr>
                      <th className="px-2.5 py-2 text-stone-500 font-mono border-r border-stone-800 w-10 text-center">#</th>
                      {Array.from({ length: maxColumns }).map((_, colIdx) => (
                        <th
                          key={colIdx}
                          className="px-3 py-2 font-bold text-[#ebd494] border-r border-stone-800 whitespace-nowrap"
                        >
                          {headerRow[colIdx] || `列${colIdx + 1}`}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {bodyRowsWithIndex.length === 0 ? (
                      <tr>
                        <td
                          colSpan={maxColumns + 1}
                          className="px-4 py-8 text-center text-stone-500"
                        >
                          {searchQuery ? '条件に一致する行が見つかりません。' : 'ヘッダー行のみです（データ行は0件）。'}
                        </td>
                      </tr>
                    ) : (
                      bodyRowsWithIndex.map(({ cells, rowIdx }) => (
                        <tr
                          key={rowIdx}
                          className="border-b border-stone-900 hover:bg-stone-900/50 transition-colors"
                        >
                          <td className="px-2.5 py-2 text-stone-600 font-mono border-r border-stone-900 text-center">
                            {rowIdx + 1}
                          </td>
                          {Array.from({ length: maxColumns }).map((_, colIdx) => {
                            const val = cells[colIdx] ?? '';
                            const isEditing =
                              editingCell &&
                              editingCell.rowIdx === rowIdx &&
                              editingCell.colIdx === colIdx;
                            return (
                              <td
                                key={colIdx}
                                className="px-2 py-1.5 border-r border-stone-900 max-w-[260px] align-top"
                              >
                                {isEditing ? (
                                  <div className="flex items-center gap-1 min-w-[160px]">
                                    <input
                                      type="text"
                                      autoFocus
                                      value={editingCell.value}
                                      onChange={e =>
                                        setEditingCell({ ...editingCell, value: e.target.value })
                                      }
                                      onKeyDown={e => {
                                        if (e.key === 'Enter') handleSaveCell();
                                        if (e.key === 'Escape') setEditingCell(null);
                                      }}
                                      className="flex-1 px-2 py-1 rounded bg-stone-950 border border-[#d4af57] text-stone-100 text-xs focus:outline-none"
                                    />
                                    <button
                                      type="button"
                                      disabled={savingCell}
                                      onClick={handleSaveCell}
                                      className="p-1 rounded bg-emerald-600 hover:bg-emerald-500 text-white"
                                      title="保存"
                                    >
                                      {savingCell ? (
                                        <Loader2 className="w-3 h-3 animate-spin" />
                                      ) : (
                                        <Check className="w-3 h-3" />
                                      )}
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => setEditingCell(null)}
                                      className="p-1 rounded bg-stone-800 hover:bg-stone-700 text-stone-300"
                                      title="キャンセル"
                                    >
                                      <X className="w-3 h-3" />
                                    </button>
                                  </div>
                                ) : (
                                  <button
                                    type="button"
                                    onClick={() =>
                                      setEditingCell({ rowIdx, colIdx, value: val })
                                    }
                                    className="w-full text-left group flex items-center justify-between gap-1 text-stone-200 hover:text-white"
                                    title={val || 'クリックして編集'}
                                  >
                                    <span className="truncate block max-w-[220px]">
                                      {val || <span className="text-stone-700">-</span>}
                                    </span>
                                    <Edit3 className="w-3 h-3 text-stone-600 opacity-0 group-hover:opacity-100 shrink-0" />
                                  </button>
                                )}
                              </td>
                            );
                          })}
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
};
