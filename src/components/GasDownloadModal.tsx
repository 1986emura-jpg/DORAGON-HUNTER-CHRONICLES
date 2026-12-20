import React, { useState } from 'react';
import {
  X,
  Download,
  FileCode2,
  FileText,
  Globe,
  CheckCircle2,
  AlertCircle,
  Lock,
  ShieldCheck,
} from 'lucide-react';
import { sound } from '../utils/audio';

interface GasDownloadModalProps {
  onClose: () => void;
}

const GAS_FILES = [
  {
    name: 'コード.gs',
    sizeLabel: '約49 KB',
    desc: 'アカウント・自動セーブ・市場・TOP50ランキング・フレンド・チャット用バックエンド',
    icon: <FileCode2 className="w-5 h-5 text-[#dfbc67]" />,
  },
  {
    name: 'index.html',
    sizeLabel: '約2.1 MB',
    desc: 'ゲーム本体（タイトル画像・CSS・全データ・全コンポーネントを1ファイルに同梱）',
    icon: <Globe className="w-5 h-5 text-cyan-300" />,
  },
  {
    name: 'README.md',
    sizeLabel: '約2 KB',
    desc: 'Googleスプレッドシートへの設置・デプロイ手順メモ',
    icon: <FileText className="w-5 h-5 text-stone-300" />,
  },
];

export const GasDownloadModal: React.FC<GasDownloadModalProps> = ({ onClose }) => {
  // Admin token stays strictly in memory and is invalidated when closing the modal
  const [adminToken, setAdminToken] = useState<string | null>(null);
  const [password, setPassword] = useState('');
  const [authBusy, setAuthBusy] = useState(false);
  const [downloading, setDownloading] = useState<string | null>(null);
  const [notice, setNotice] = useState<{ kind: 'ok' | 'err'; text: string } | null>(null);

  const handleClose = () => {
    if (adminToken) {
      fetch('/api/gas/logout', {
        method: 'POST',
        headers: { Authorization: `Bearer ${adminToken}` },
      }).catch(() => {});
    }
    onClose();
  };

  const handleUnlock = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!password) {
      setNotice({ kind: 'err', text: '管理者パスワードを入力してください。' });
      return;
    }
    setAuthBusy(true);
    setNotice(null);
    try {
      const res = await fetch('/api/gas/auth', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password }),
      });
      const data = await res.json();
      if (!res.ok || !data.token) {
        setNotice({ kind: 'err', text: data.error || '認証に失敗しました。' });
        return;
      }
      sound.playFanfare();
      setAdminToken(data.token);
      setPassword('');
      setNotice({ kind: 'ok', text: '管理者認証が完了しました。' });
    } catch {
      setNotice({ kind: 'err', text: 'サーバーへの接続に失敗しました。' });
    } finally {
      setAuthBusy(false);
    }
  };

  const handleDownload = async (filename: string) => {
    if (!adminToken) return;
    sound.playClick();
    setDownloading(filename);
    setNotice(null);
    try {
      const res = await fetch(`/api/gas/download/${encodeURIComponent(filename)}`, {
        headers: { Authorization: `Bearer ${adminToken}` },
      });
      if (res.status === 401) {
        setAdminToken(null);
        setNotice({ kind: 'err', text: 'セッションが期限切れです。もう一度パスワードを入力してください。' });
        return;
      }
      if (!res.ok) {
        setNotice({ kind: 'err', text: `${filename} の取得に失敗しました。` });
        return;
      }
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
      setNotice({ kind: 'ok', text: `${filename} のダウンロードを開始しました。` });
    } catch {
      setNotice({ kind: 'err', text: 'ダウンロード通信に失敗しました。' });
    } finally {
      setDownloading(null);
    }
  };

  return (
    <div className="fixed inset-0 z-[150] bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="w-full max-w-lg royal-surface rounded-2xl shadow-2xl overflow-hidden animate-fadeIn">
        <div className="flex items-center justify-between px-5 py-4 border-b border-[#c9a44c]/25 bg-[#0b0a08]/80">
          <div className="flex items-center gap-2">
            {adminToken ? (
              <ShieldCheck className="w-5 h-5 text-emerald-400" />
            ) : (
              <Lock className="w-5 h-5 text-[#dfbc67]" />
            )}
            <h2 className="text-base font-bold text-[#f4e4b5]">
              {adminToken ? 'GASファイル ダウンロード（管理者）' : '管理者認証'}
            </h2>
          </div>
          <button
            type="button"
            onClick={handleClose}
            aria-label="閉じる"
            className="p-1 text-stone-400 hover:text-stone-100 rounded hover:bg-stone-800/70"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 space-y-4">
          {notice && (
            <div
              className={`px-3 py-2.5 rounded-lg border text-xs font-bold flex items-center gap-2 ${
                notice.kind === 'ok'
                  ? 'bg-[#121a14] border-emerald-700/60 text-emerald-200'
                  : 'bg-[#1f1214] border-rose-700/60 text-rose-200'
              }`}
            >
              {notice.kind === 'ok' ? (
                <CheckCircle2 className="w-4 h-4 shrink-0" />
              ) : (
                <AlertCircle className="w-4 h-4 shrink-0" />
              )}
              <span>{notice.text}</span>
            </div>
          )}

          {!adminToken ? (
            <form onSubmit={handleUnlock} className="space-y-4">
              <p className="text-xs text-stone-300 leading-relaxed">
                GASファイルは管理者専用です。閲覧・ダウンロードするには管理者パスワードを入力してください。
              </p>

              <div>
                <label className="block text-xs font-bold text-[#ebd494] mb-1.5">
                  管理者パスワード
                </label>
                <input
                  type="password"
                  autoComplete="off"
                  required
                  value={password}
                  onChange={e => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full bg-[#0a0907] border border-stone-700 focus:border-[#d4af57] rounded-xl px-3.5 py-2.5 text-sm text-stone-100 focus:outline-none"
                />
              </div>

              <button
                type="submit"
                disabled={authBusy}
                className="w-full py-2.5 rounded-xl bg-gradient-to-b from-[#e5c874] to-[#b58d34] hover:from-[#f0d88d] hover:to-[#c59b3e] disabled:opacity-50 text-[#141008] font-black text-xs flex items-center justify-center gap-2"
              >
                <Lock className="w-4 h-4" />
                <span>{authBusy ? '認証中…' : 'ロック解除'}</span>
              </button>
            </form>
          ) : (
            <div className="space-y-3">
              <p className="text-xs text-stone-300 leading-relaxed">
                Google Apps Script（GAS）にそのまま設置してゲームを再現できるファイルです。ボタンをクリックしてダウンロードしてください。
              </p>

              <div className="space-y-2.5">
                {GAS_FILES.map(f => (
                  <div
                    key={f.name}
                    className="royal-rank-row rounded-xl p-3.5 flex items-center justify-between gap-3"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-10 h-10 rounded-lg bg-stone-950 border border-[#c9a44c]/30 flex items-center justify-center shrink-0">
                        {f.icon}
                      </div>
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="text-sm font-black text-stone-100">{f.name}</span>
                          <span className="text-[10px] font-mono text-[#c9a44c]">{f.sizeLabel}</span>
                        </div>
                        <div className="text-[11px] text-stone-400 leading-snug">{f.desc}</div>
                      </div>
                    </div>

                    <button
                      type="button"
                      disabled={downloading === f.name}
                      onClick={() => handleDownload(f.name)}
                      className="px-3.5 py-2 rounded-lg bg-gradient-to-b from-[#e5c874] to-[#b58d34] hover:from-[#f0d88d] hover:to-[#c59b3e] disabled:opacity-50 text-[#141008] font-black text-[11px] flex items-center gap-1.5 shrink-0 whitespace-nowrap"
                    >
                      <Download className="w-3.5 h-3.5" />
                      <span>{downloading === f.name ? '取得中…' : 'DL'}</span>
                    </button>
                  </div>
                ))}
              </div>

              <div className="text-[11px] text-stone-400 bg-[#0b0a08] border border-stone-800 rounded-xl p-3 leading-relaxed">
                スプレッドシートの「拡張機能」→「Apps Script」を開き、<strong className="text-stone-200">コード.gs</strong> を貼り付け、HTMLファイル <strong className="text-stone-200">index</strong> に index.html の中身を入れて「ウェブアプリ」としてデプロイすると遊べます。
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
