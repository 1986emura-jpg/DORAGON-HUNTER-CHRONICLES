import React, { useState, useEffect, useRef } from 'react';
import {
  MessageSquare,
  Send,
  FileSpreadsheet,
  RefreshCw,
  PlusCircle,
  Link2,
  LogOut,
  CheckCircle2,
  AlertTriangle,
  ExternalLink,
} from 'lucide-react';
import { User } from 'firebase/auth';
import { ChatMessage } from '../types/game';
import { sound } from '../utils/audio';
import {
  initSheetsAuth,
  googleSignInForSheets,
  sheetsLogout,
  getSheetsAccessToken,
  createChatSpreadsheet,
  fetchSpreadsheetMeta,
  readChatRowsFromSheet,
  appendChatMessageToSheet,
  appendBatchMessagesToSheet,
  SheetMeta,
} from '../utils/sheetsChat';

interface ChatPanelProps {
  messages: ChatMessage[];
  onlineCount: number;
  connected: boolean;
  senderName: string;
  senderHr: number;
  onSendMessage: (text: string, id?: string) => ChatMessage;
  heightClass?: string;
}

export const ChatPanel: React.FC<ChatPanelProps> = ({
  messages,
  onlineCount,
  connected,
  senderName,
  senderHr,
  onSendMessage,
  heightClass = 'h-[680px]',
}) => {
  const [chatInput, setChatInput] = useState('');
  const [showSheetsPanel, setShowSheetsPanel] = useState(false);

  // Google Sheets OAuth state (token stays in memory only)
  const [sheetsUser, setSheetsUser] = useState<User | null>(null);
  const [sheetsToken, setSheetsToken] = useState<string | null>(null);
  const [isConnecting, setIsConnecting] = useState(false);
  const [sheetMeta, setSheetMeta] = useState<SheetMeta | null>(null);
  const [sheetIdInput, setSheetIdInput] = useState('');
  const [sheetsStatus, setSheetsStatus] = useState<string | null>(null);
  const [sheetsError, setSheetsError] = useState<string | null>(null);
  const [isSyncing, setIsSyncing] = useState(false);
  const [autoAppendSheet, setAutoAppendSheet] = useState(false);

  // Confirmation dialog before mutating Google Sheets data
  const [confirmAction, setConfirmAction] = useState<null | {
    title: string;
    description: string;
    onConfirm: () => Promise<void>;
  }>(null);

  const listEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const unsub = initSheetsAuth(
      (user, token) => {
        setSheetsUser(user);
        setSheetsToken(token);
      },
      () => {
        setSheetsUser(null);
        setSheetsToken(null);
      }
    );
    return unsub;
  }, []);

  useEffect(() => {
    listEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages.length]);

  const handleChatSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const text = chatInput.trim();
    if (!text) return;
    sound.playClick();
    setChatInput('');
    const sent = onSendMessage(text);

    // Only append automatically after the user has explicitly confirmed and enabled auto-append
    const token = getSheetsAccessToken();
    if (autoAppendSheet && token && sheetMeta) {
      try {
        await appendChatMessageToSheet(token, sheetMeta, sent);
      } catch (err: any) {
        if (err?.message === 'AUTH_EXPIRED') {
          setSheetsToken(null);
          setSheetsError('Google認証の有効期限が切れました。再ログインしてください。');
        } else {
          setSheetsError('スプレッドシートへの追記に失敗しました。');
        }
      }
    }
  };

  const handleGoogleSignIn = async () => {
    setIsConnecting(true);
    setSheetsError(null);
    setSheetsStatus(null);
    try {
      const res = await googleSignInForSheets();
      if (res) {
        setSheetsUser(res.user);
        setSheetsToken(res.accessToken);
        setSheetsStatus('Googleスプレッドシートと連携しました！');
      }
    } catch {
      setSheetsError('Googleログインがキャンセルされたか失敗しました。ポップアップを許可してお試しください。');
    } finally {
      setIsConnecting(false);
    }
  };

  const handleGoogleSignOut = async () => {
    await sheetsLogout();
    setSheetsUser(null);
    setSheetsToken(null);
    setSheetMeta(null);
    setAutoAppendSheet(false);
    setSheetsStatus('連携を解除しました。');
  };

  const handleCreateSheet = () => {
    if (!sheetsToken) return;
    setConfirmAction({
      title: 'チャット連携用スプレッドシートを新規作成しますか？',
      description: 'あなたのGoogleアカウントに新しいスプレッドシート「ドラゴンハンター_オンラインチャット」を作成し、見出し行を追加します。',
      onConfirm: async () => {
        setIsSyncing(true);
        setSheetsError(null);
        try {
          const meta = await createChatSpreadsheet(sheetsToken, 'ドラゴンハンター_オンラインチャット');
          setSheetMeta(meta);
          setSheetIdInput(meta.spreadsheetId);
          setAutoAppendSheet(false);
          setSheetsStatus(`作成完了！「${meta.title}」と接続しました。自動追記を使う場合は下のスイッチをONにしてください。`);
        } catch (err: any) {
          setSheetsError(err?.message === 'AUTH_EXPIRED' ? '認証が切れました。再ログインしてください。' : 'スプレッドシートの作成に失敗しました。');
        } finally {
          setIsSyncing(false);
        }
      },
    });
  };

  const handleConnectSheet = async () => {
    if (!sheetsToken || !sheetIdInput.trim()) return;
    setIsSyncing(true);
    setSheetsError(null);
    setSheetsStatus(null);
    try {
      const meta = await fetchSpreadsheetMeta(sheetsToken, sheetIdInput);
      setSheetMeta(meta);
      setSheetsStatus(`「${meta.title}（${meta.firstSheetTitle}）」に接続しました。`);
    } catch (err: any) {
      setSheetsError(err?.message === 'AUTH_EXPIRED' ? '認証が切れました。再ログインしてください。' : 'スプレッドシートが見つかりません。IDまたはURLを確認してください。');
    } finally {
      setIsSyncing(false);
    }
  };

  const handleLoadFromSheet = async () => {
    if (!sheetsToken || !sheetMeta) return;
    setIsSyncing(true);
    setSheetsError(null);
    try {
      const rows = await readChatRowsFromSheet(sheetsToken, sheetMeta);
      if (rows.length === 0) {
        setSheetsStatus('スプレッドシートにチャット履歴がありませんでした。');
        return;
      }
      const res = await fetch('/api/chat/sync-sheets', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ messages: rows }),
      });
      const data = await res.json();
      setSheetsStatus(`シートから ${data.added ?? 0} 件の新規メッセージを取り込みました！`);
    } catch (err: any) {
      setSheetsError(err?.message === 'AUTH_EXPIRED' ? '認証が切れました。再ログインしてください。' : '読み込みに失敗しました。');
    } finally {
      setIsSyncing(false);
    }
  };

  const handleExportAllToSheet = () => {
    if (!sheetsToken || !sheetMeta) return;
    const toExport = messages.filter(m => !m.isSystem);
    setConfirmAction({
      title: '現在のチャット履歴をスプレッドシートへ追記しますか？',
      description: `「${sheetMeta.title}（${sheetMeta.firstSheetTitle}）」に現在表示中の ${toExport.length} 件のメッセージを追記します。`,
      onConfirm: async () => {
        setIsSyncing(true);
        setSheetsError(null);
        try {
          await appendBatchMessagesToSheet(sheetsToken, sheetMeta, toExport);
          setSheetsStatus(`${toExport.length} 件のメッセージをスプレッドシートに追記しました！`);
        } catch (err: any) {
          setSheetsError(err?.message === 'AUTH_EXPIRED' ? '認証が切れました。再ログインしてください。' : '追記に失敗しました。');
        } finally {
          setIsSyncing(false);
        }
      },
    });
  };

  return (
    <div className={`bg-slate-900 border border-slate-800 rounded-2xl shadow-xl flex flex-col overflow-hidden ${heightClass}`}>
      {/* Header */}
      <div className="px-4 py-3 bg-slate-950/80 border-b border-slate-800 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <MessageSquare className="w-4 h-4 text-emerald-400 shrink-0" />
          <h3 className="text-sm font-bold text-slate-100 truncate">集会所オンラインチャット</h3>
          <span
            className={`text-[10px] font-mono px-1.5 py-0.5 rounded border shrink-0 ${
              connected
                ? 'bg-emerald-950/60 border-emerald-600/50 text-emerald-300'
                : 'bg-rose-950/60 border-rose-600/50 text-rose-300'
            }`}
          >
            {connected ? `${onlineCount}人接続` : '再接続中'}
          </span>
        </div>

        <button
          onClick={() => { sound.playClick(); setShowSheetsPanel(v => !v); }}
          className={`flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-bold border transition-colors shrink-0 ${
            sheetMeta
              ? 'bg-emerald-500/20 border-emerald-500/60 text-emerald-300'
              : 'bg-slate-800 border-slate-700 text-slate-300 hover:border-amber-400 hover:text-amber-300'
          }`}
        >
          <FileSpreadsheet className="w-3.5 h-3.5" />
          <span>{sheetMeta ? 'シート連携中' : 'シート連携'}</span>
        </button>
      </div>

      {/* Collapsible Google Sheets Sync Drawer */}
      {showSheetsPanel && (
        <div className="px-4 py-3 bg-slate-950 border-b border-slate-800 space-y-2.5 text-xs">
          <div className="flex items-center justify-between">
            <span className="font-bold text-emerald-300 flex items-center gap-1.5">
              <FileSpreadsheet className="w-3.5 h-3.5" />
              Googleスプレッドシート連携
            </span>
            {sheetsUser && (
              <button
                onClick={handleGoogleSignOut}
                className="text-[11px] text-slate-400 hover:text-rose-300 flex items-center gap-1"
              >
                <LogOut className="w-3 h-3" />
                解除
              </button>
            )}
          </div>

          {!sheetsToken ? (
            <div className="space-y-2">
              <p className="text-[11px] text-slate-400 leading-relaxed">
                Googleアカウントで接続すると、チャット履歴をスプレッドシートへ保存・読み込みできます。
              </p>
              <button
                onClick={handleGoogleSignIn}
                disabled={isConnecting}
                className="w-full py-2 px-3 bg-white hover:bg-slate-100 text-slate-800 font-semibold rounded-lg border border-slate-300 shadow-sm flex items-center justify-center gap-2 transition-colors disabled:opacity-50"
              >
                <svg viewBox="0 0 48 48" className="w-4 h-4 shrink-0">
                  <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z" />
                  <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z" />
                  <path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z" />
                  <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z" />
                </svg>
                <span>{isConnecting ? '接続中…' : 'Sign in with Google'}</span>
              </button>
            </div>
          ) : (
            <div className="space-y-2">
              {sheetMeta ? (
                <div className="p-2 rounded-lg bg-emerald-950/40 border border-emerald-700/50 space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] text-emerald-300 font-bold truncate flex items-center gap-1">
                      <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                      {sheetMeta.title} ({sheetMeta.firstSheetTitle})
                    </span>
                    <a
                      href={`https://docs.google.com/spreadsheets/d/${sheetMeta.spreadsheetId}`}
                      target="_blank"
                      rel="noreferrer"
                      className="text-cyan-300 hover:text-cyan-200 shrink-0"
                      title="スプレッドシートを開く"
                    >
                      <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                  </div>
                  <div className="flex gap-1.5">
                    <button
                      onClick={handleLoadFromSheet}
                      disabled={isSyncing}
                      className="flex-1 py-1.5 px-2 bg-slate-800 hover:bg-slate-700 text-slate-100 rounded font-bold text-[11px] flex items-center justify-center gap-1"
                    >
                      <RefreshCw className={`w-3 h-3 ${isSyncing ? 'animate-spin' : ''}`} />
                      <span>シート読込</span>
                    </button>
                    <button
                      onClick={handleExportAllToSheet}
                      disabled={isSyncing}
                      className="flex-1 py-1.5 px-2 bg-emerald-600 hover:bg-emerald-500 text-slate-950 rounded font-bold text-[11px]"
                    >
                      履歴を一括追記
                    </button>
                  </div>
                  <label className="flex items-center justify-between gap-2 pt-1.5 border-t border-emerald-900/50 cursor-pointer select-none">
                    <span className="text-[11px] text-slate-300">送信時に自動追記する</span>
                    <button
                      type="button"
                      onClick={() => {
                        if (autoAppendSheet) {
                          setAutoAppendSheet(false);
                          setSheetsStatus('自動追記をOFFにしました。');
                        } else {
                          setConfirmAction({
                            title: '自動追記を有効にしますか？',
                            description: `有効にすると、以降あなたがチャットで送信したメッセージが「${sheetMeta.title}（${sheetMeta.firstSheetTitle}）」に自動で追記されます。`,
                            onConfirm: async () => {
                              setAutoAppendSheet(true);
                              setSheetsStatus('自動追記をONにしました。以降の送信がシートに記録されます。');
                            },
                          });
                        }
                      }}
                      className={`px-2 py-0.5 rounded text-[10px] font-bold border transition-colors ${
                        autoAppendSheet
                          ? 'bg-emerald-500 border-emerald-400 text-slate-950'
                          : 'bg-slate-900 border-slate-700 text-slate-400 hover:border-slate-500'
                      }`}
                    >
                      {autoAppendSheet ? 'ON' : 'OFF'}
                    </button>
                  </label>
                </div>
              ) : (
                <div className="space-y-2">
                  <button
                    onClick={handleCreateSheet}
                    disabled={isSyncing}
                    className="w-full py-1.5 px-2.5 bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold rounded-lg flex items-center justify-center gap-1.5"
                  >
                    <PlusCircle className="w-3.5 h-3.5" />
                    <span>新しいチャット用シートを作成</span>
                  </button>
                  <div className="flex gap-1.5">
                    <input
                      type="text"
                      value={sheetIdInput}
                      onChange={e => setSheetIdInput(e.target.value)}
                      placeholder="既存シートのIDまたはURL"
                      className="flex-1 bg-slate-900 border border-slate-700 rounded px-2 py-1 text-[11px] text-slate-200 focus:outline-none focus:border-amber-400"
                    />
                    <button
                      onClick={handleConnectSheet}
                      disabled={isSyncing || !sheetIdInput.trim()}
                      className="px-2.5 py-1 bg-slate-800 hover:bg-slate-700 disabled:opacity-40 text-amber-300 border border-slate-700 rounded font-bold flex items-center gap-1"
                    >
                      <Link2 className="w-3 h-3" />
                      <span>接続</span>
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}

          {sheetsStatus && (
            <div className="text-[11px] text-emerald-300">{sheetsStatus}</div>
          )}
          {sheetsError && (
            <div className="text-[11px] text-rose-300">{sheetsError}</div>
          )}
        </div>
      )}

      {/* Readable Chat Message Timeline */}
      <div className="flex-1 overflow-y-auto px-4 py-3 space-y-3 bg-slate-950/30">
        {messages.length === 0 ? (
          <div className="h-full flex items-center justify-center text-xs text-slate-500">
            まだメッセージがありません。最初の一言を送信してみましょう！
          </div>
        ) : (
          messages.map(msg => {
            const isOwn = !msg.isSystem && msg.senderName === senderName;
            return (
              <div
                key={msg.id}
                className={`flex flex-col ${
                  msg.isSystem ? 'items-center' : isOwn ? 'items-end' : 'items-start'
                }`}
              >
                {msg.isSystem ? (
                  <div className="max-w-[92%] px-3 py-1.5 rounded-lg bg-amber-950/40 border border-amber-700/40 text-amber-200 text-xs leading-relaxed text-center">
                    {msg.text}
                  </div>
                ) : (
                  <div className={`max-w-[85%] space-y-1 ${isOwn ? 'items-end' : 'items-start'} flex flex-col`}>
                    <div className="flex items-center gap-1.5 text-[11px] px-1">
                      <span className="font-bold text-slate-200">{msg.senderName}</span>
                      <span className="text-amber-400 font-mono text-[10px]">HR{msg.senderHr}</span>
                      {msg.source === 'SHEETS' && (
                        <span className="text-[9px] px-1 rounded bg-emerald-950 border border-emerald-700 text-emerald-300">
                          シート
                        </span>
                      )}
                      <span className="text-slate-500 font-mono text-[10px]">
                        {new Date(msg.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                      </span>
                    </div>
                    <div
                      className={`px-3.5 py-2 rounded-2xl text-sm leading-relaxed break-words shadow-sm ${
                        isOwn
                          ? 'bg-amber-400 text-slate-950 font-medium rounded-tr-sm'
                          : 'bg-slate-800 text-slate-100 border border-slate-700 rounded-tl-sm'
                      }`}
                    >
                      {msg.text}
                    </div>
                  </div>
                )}
              </div>
            );
          })
        )}
        <div ref={listEndRef} />
      </div>

      {/* Input Composer */}
      <form onSubmit={handleChatSubmit} className="p-3 bg-slate-950/90 border-t border-slate-800 flex items-center gap-2">
        <input
          type="text"
          maxLength={500}
          placeholder={`${senderName} としてメッセージを入力…`}
          value={chatInput}
          onChange={e => setChatInput(e.target.value)}
          className="flex-1 bg-slate-900 border border-slate-700 rounded-xl px-3.5 py-2.5 text-sm text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-amber-400"
        />
        <button
          type="submit"
          disabled={!chatInput.trim()}
          className="px-4 py-2.5 bg-amber-400 hover:bg-amber-300 disabled:opacity-40 text-slate-950 font-bold text-xs rounded-xl shrink-0 flex items-center gap-1.5 transition-colors shadow"
          title="送信"
        >
          <Send className="w-4 h-4" />
          <span className="hidden sm:inline">送信</span>
        </button>
      </form>

      {/* Confirmation Modal for Google Sheets Write Operations */}
      {confirmAction && (
        <div className="fixed inset-0 z-[120] bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-sm bg-slate-900 border border-amber-500/50 rounded-2xl p-5 shadow-2xl space-y-4">
            <div className="flex items-start gap-3">
              <AlertTriangle className="w-5 h-5 text-amber-400 shrink-0 mt-0.5" />
              <div className="space-y-1">
                <h4 className="text-sm font-bold text-slate-100">{confirmAction.title}</h4>
                <p className="text-xs text-slate-300 leading-relaxed">{confirmAction.description}</p>
              </div>
            </div>
            <div className="flex items-center justify-end gap-2">
              <button
                onClick={() => setConfirmAction(null)}
                className="px-3.5 py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-bold rounded-lg"
              >
                キャンセル
              </button>
              <button
                onClick={async () => {
                  const action = confirmAction;
                  setConfirmAction(null);
                  await action.onConfirm();
                }}
                className="px-4 py-2 bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-black rounded-lg"
              >
                実行する
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
