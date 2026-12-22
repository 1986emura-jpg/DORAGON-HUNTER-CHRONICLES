import React, { useState, useEffect } from 'react';
import {
  User,
  LogIn,
  UserPlus,
  LogOut,
  X,
  Cloud,
  CheckCircle2,
  AlertCircle,
  Image as ImageIcon,
  RotateCcw,
} from 'lucide-react';
import { AccountInfo, HunterState, UniqueSkill } from '../types/game';
import { AvatarImage, isSafeHttpUrl } from './AvatarImage';
import { sound } from '../utils/audio';
import { onAuthStateChanged, User as FirebaseUser } from 'firebase/auth';
import { auth, isFirebaseReady } from '../firebase';
import {
  signInWithGoogleForCloudSave,
  signOutGoogleCloudSave,
  syncHunterToFirestore,
  loadHunterFromFirestore,
} from '../utils/firestoreSaveSync';

interface AccountModalProps {
  account: AccountInfo | null;
  sessionToken: string | null;
  saveStatus: 'IDLE' | 'SAVING' | 'SAVED' | 'ERROR';
  lastSavedAt: number | null;
  hunter: HunterState;
  onClose: () => void;
  onAuthSuccess: (
    token: string,
    account: AccountInfo,
    serverState: HunterState | null,
    payout: { gold: number; gems: number },
    rolledUniqueSkill?: UniqueSkill | null
  ) => void;
  onAccountUpdated: (account: AccountInfo) => void;
  onLogout: () => void;
  onForceSave?: () => Promise<boolean> | void;
  onRestoreCloudState?: (restored: HunterState) => void;
}

export const AccountModal: React.FC<AccountModalProps> = ({
  account,
  sessionToken,
  saveStatus,
  lastSavedAt,
  hunter,
  onClose,
  onAuthSuccess,
  onAccountUpdated,
  onLogout,
  onForceSave,
  onRestoreCloudState,
}) => {
  const [mode, setMode] = useState<'LOGIN' | 'REGISTER'>('LOGIN');
  const [name, setName] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  // Optional Firestore split-save Google Auth state
  const firebaseAvailable = isFirebaseReady();
  const [fbUser, setFbUser] = useState<FirebaseUser | null>(() => auth?.currentUser || null);
  const [fbBusy, setFbBusy] = useState(false);
  const [fbNotice, setFbNotice] = useState<{ kind: 'ok' | 'err'; text: string } | null>(null);

  useEffect(() => {
    if (!firebaseAvailable || !auth) return;
    return onAuthStateChanged(auth, user => {
      setFbUser(user);
    });
  }, [firebaseAvailable]);

  // Avatar URL editor state
  const [avatarDraft, setAvatarDraft] = useState<string>(account?.avatarUrl || '');
  const [avatarSaving, setAvatarSaving] = useState(false);
  const [avatarNotice, setAvatarNotice] = useState<{ kind: 'ok' | 'err'; text: string } | null>(null);

  useEffect(() => {
    setAvatarDraft(account?.avatarUrl || '');
    setAvatarNotice(null);
  }, [account?.avatarUrl, account?.name]);

  const handleGoogleConnect = async () => {
    setFbBusy(true);
    setFbNotice(null);
    try {
      const user = await signInWithGoogleForCloudSave();
      if (user) {
        sound.playClick();
        const res = await syncHunterToFirestore(hunter, { forceAll: false });
        setFbNotice({
          kind: 'ok',
          text: res.synced
            ? `連携完了（更新パート: ${res.writtenParts.length}件）`
            : 'Googleアカウントと連携しました。',
        });
      }
    } catch {
      setFbNotice({ kind: 'err', text: 'Google連携がキャンセルまたは失敗しました。' });
    } finally {
      setFbBusy(false);
    }
  };

  const handleGoogleSyncNow = async () => {
    setFbBusy(true);
    setFbNotice(null);
    try {
      const res = await syncHunterToFirestore(hunter, { forceAll: false });
      sound.playClick();
      setFbNotice({
        kind: res.synced ? 'ok' : 'err',
        text: res.synced
          ? res.writtenParts.length > 0
            ? `差分クラウド保存完了（${res.writtenParts.length}パート更新）`
            : '変更なし（最新状態と同期済み）'
          : '保存をスキップしました。',
      });
    } catch {
      setFbNotice({ kind: 'err', text: 'Firestore保存に失敗しました。' });
    } finally {
      setFbBusy(false);
    }
  };

  const handleGoogleRestore = async () => {
    if (!onRestoreCloudState) return;
    setFbBusy(true);
    setFbNotice(null);
    try {
      const restored = await loadHunterFromFirestore(hunter);
      if (!restored) {
        setFbNotice({ kind: 'err', text: 'クラウドに分割セーブが見つかりませんでした。' });
      } else {
        sound.playFanfare();
        onRestoreCloudState(restored);
        setFbNotice({ kind: 'ok', text: 'Firestoreの分割セーブを復元しました。' });
      }
    } catch {
      setFbNotice({ kind: 'err', text: '復元に失敗しました。' });
    } finally {
      setFbBusy(false);
    }
  };

  const handleGoogleDisconnect = async () => {
    setFbBusy(true);
    setFbNotice(null);
    try {
      await signOutGoogleCloudSave();
      sound.playClick();
      setFbNotice({ kind: 'ok', text: 'Googleクラウド連携を解除しました。' });
    } catch {
      setFbNotice({ kind: 'err', text: '連携解除に失敗しました。' });
    } finally {
      setFbBusy(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const trimmed = name.trim();
    if (trimmed.length < 2 || trimmed.length > 20) {
      setError('名前は2〜20文字で入力してください。');
      return;
    }
    if (password.length < 4) {
      setError('パスワードは4文字以上で入力してください。');
      return;
    }

    setLoading(true);
    try {
      const endpoint = mode === 'REGISTER' ? '/api/auth/register' : '/api/auth/login';
      const body =
        mode === 'REGISTER'
          ? { name: trimmed, password, hunterState: hunter }
          : { name: trimmed, password };

      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || '認証に失敗しました。');
        return;
      }

      sound.playFanfare();
      onAuthSuccess(
        data.token,
        data.account,
        data.hunterState,
        data.payout || { gold: 0, gems: 0 },
        data.rolledUniqueSkill || null
      );
      onClose();
    } catch {
      setError('サーバーへの接続に失敗しました。');
    } finally {
      setLoading(false);
    }
  };

  const handleSaveAvatar = async (nextUrl: string) => {
    if (!sessionToken || !account) return;
    const trimmed = nextUrl.trim();
    if (trimmed && !isSafeHttpUrl(trimmed)) {
      setAvatarNotice({
        kind: 'err',
        text: 'http:// または https:// で始まる有効な画像URLを入力してください（500文字以内）。',
      });
      return;
    }

    setAvatarSaving(true);
    setAvatarNotice(null);
    try {
      const res = await fetch('/api/account/avatar', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${sessionToken}`,
        },
        body: JSON.stringify({ avatarUrl: trimmed }),
      });
      const data = await res.json();
      if (!res.ok) {
        setAvatarNotice({ kind: 'err', text: data.error || 'アイコン更新に失敗しました。' });
        return;
      }
      sound.playClick();
      if (data.account) {
        onAccountUpdated(data.account);
      }
      setAvatarDraft(trimmed);
      setAvatarNotice({
        kind: 'ok',
        text: trimmed ? 'アイコンを更新しました。' : 'アイコンを初期状態にリセットしました。',
      });
    } catch {
      setAvatarNotice({ kind: 'err', text: 'サーバーへの接続に失敗しました。' });
    } finally {
      setAvatarSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[140] bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="w-full max-w-md royal-surface rounded-2xl shadow-2xl overflow-hidden animate-fadeIn">
        <div className="flex items-center justify-between px-5 py-4 border-b border-[#c9a44c]/25 bg-[#0b0a08]/80">
          <div className="flex items-center gap-2">
            <User className="w-5 h-5 text-[#dfbc67]" />
            <h2 className="text-base font-bold text-[#f4e4b5]">ハンターアカウント</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1 text-stone-400 hover:text-stone-100 rounded hover:bg-stone-800/70"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 space-y-4 max-h-[85vh] overflow-y-auto">
          {account ? (
            <div className="space-y-4">
              {/* Account Profile Card */}
              <div className="p-4 rounded-xl bg-[#0b0a08] border border-[#c9a44c]/35 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs text-emerald-400 font-bold flex items-center gap-1.5">
                    <CheckCircle2 className="w-4 h-4" />
                    ログイン中
                  </span>
                  <span className="text-[11px] font-mono text-stone-400 flex items-center gap-1">
                    <Cloud className="w-3.5 h-3.5 text-[#d4af57]" />
                    {saveStatus === 'SAVING'
                      ? '保存中…'
                      : saveStatus === 'ERROR'
                      ? '保存エラー'
                      : 'オートセーブ有効'}
                  </span>
                </div>

                <div className="flex items-center gap-3.5">
                  <AvatarImage
                    src={account.avatarUrl}
                    alt={account.name}
                    sizeClass="w-14 h-14"
                    iconClass="w-6 h-6 text-[#dfbc67]"
                    borderClass="border-2 border-[#d4af57]/70"
                  />
                  <div className="min-w-0">
                    <div className="text-lg font-black text-stone-100 truncate">{account.name}</div>
                    {lastSavedAt && (
                      <div className="text-[11px] text-stone-400 font-mono">
                        最終自動保存: {new Date(lastSavedAt).toLocaleTimeString()}
                      </div>
                    )}
                  </div>
                </div>

                {onForceSave && (
                  <button
                    type="button"
                    disabled={saveStatus === 'SAVING'}
                    onClick={() => {
                      sound.playClick();
                      onForceSave();
                    }}
                    className="w-full py-2 rounded-lg bg-stone-900 hover:bg-stone-800 border border-[#c9a44c]/45 text-[#f3e1ae] font-bold text-xs flex items-center justify-center gap-1.5 transition-colors disabled:opacity-50"
                  >
                    <Cloud className={`w-3.5 h-3.5 text-[#dfbc67] ${saveStatus === 'SAVING' ? 'animate-pulse' : ''}`} />
                    <span>{saveStatus === 'SAVING' ? 'クラウド保存中…' : saveStatus === 'ERROR' ? '再試行して今すぐ保存' : '今すぐクラウド保存'}</span>
                  </button>
                )}
              </div>

              {/* Avatar Image URL Editor */}
              <div className="p-4 rounded-xl bg-[#110f0c] border border-[#c9a44c]/30 space-y-3">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-bold text-[#edd494] flex items-center gap-1.5">
                    <ImageIcon className="w-4 h-4 text-[#d4af57]" />
                    <span>アカウントアイコン（画像URL）</span>
                  </label>
                  <button
                    type="button"
                    disabled={avatarSaving || (!account.avatarUrl && !avatarDraft)}
                    onClick={() => handleSaveAvatar('')}
                    className="inline-flex items-center gap-1 text-[11px] text-stone-400 hover:text-stone-200 disabled:opacity-40"
                  >
                    <RotateCcw className="w-3 h-3" />
                    <span>リセット</span>
                  </button>
                </div>

                <div className="flex items-center gap-3">
                  <AvatarImage
                    src={avatarDraft}
                    alt="プレビュー"
                    sizeClass="w-12 h-12"
                    iconClass="w-5 h-5 text-[#c9a44c]"
                    borderClass="border border-[#c9a44c]/55"
                  />
                  <input
                    type="url"
                    maxLength={500}
                    value={avatarDraft}
                    onChange={e => setAvatarDraft(e.target.value)}
                    placeholder="https://example.com/icon.png"
                    className="flex-1 min-w-0 bg-[#090806] border border-stone-700 focus:border-[#d4af57] rounded-lg px-3 py-2 text-xs text-stone-100 placeholder:text-stone-500 focus:outline-none"
                  />
                </div>

                {avatarNotice && (
                  <div
                    className={`p-2 rounded-lg border text-[11px] flex items-center gap-1.5 ${
                      avatarNotice.kind === 'ok'
                        ? 'bg-[#121a14] border-emerald-700/60 text-emerald-200'
                        : 'bg-[#1f1214] border-rose-700/60 text-rose-200'
                    }`}
                  >
                    {avatarNotice.kind === 'ok' ? (
                      <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                    ) : (
                      <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                    )}
                    <span>{avatarNotice.text}</span>
                  </div>
                )}

                <button
                  type="button"
                  disabled={avatarSaving}
                  onClick={() => handleSaveAvatar(avatarDraft)}
                  className="w-full py-2 rounded-lg bg-gradient-to-b from-[#e5c874] to-[#b58d34] hover:from-[#f0d88d] hover:to-[#c59b3e] disabled:opacity-50 text-[#161108] font-black text-xs transition-colors"
                >
                  {avatarSaving ? '保存中…' : 'アイコンを保存'}
                </button>
                <p className="text-[10px] text-stone-500 leading-relaxed">
                  ※ http:// または https:// の画像URLを指定してください。ランキングやフレンド一覧にも反映されます。
                </p>
              </div>

              <div className="text-xs text-stone-300 leading-relaxed bg-[#0c0b09] rounded-xl p-3 border border-stone-800">
                ・プレイ内容はこのアカウントに自動で保存されます。<br />
                ・売買マーケットとフレンド機能が利用できます。
              </div>

              <button
                type="button"
                onClick={() => {
                  sound.playClick();
                  onLogout();
                  onClose();
                }}
                className="w-full py-2.5 bg-stone-900 hover:bg-rose-950/60 border border-stone-700 hover:border-rose-700/60 text-stone-200 hover:text-rose-300 font-bold text-xs rounded-xl flex items-center justify-center gap-2 transition-colors"
              >
                <LogOut className="w-4 h-4" />
                <span>ログアウト（ゲストモードへ戻る）</span>
              </button>
            </div>
          ) : (
            <>
              <p className="text-xs text-stone-300 leading-relaxed">
                <strong className="text-[#f3e1ae]">名前とパスワードだけ</strong>
                でアカウントを作成できます。ログインしなくても遊べますが、アカウントを使うと自動セーブ・市場・フレンド・アイコン設定が利用できます。
              </p>

              <div className="grid grid-cols-2 gap-1 p-1 bg-[#0a0907] rounded-lg border border-stone-800 text-xs font-bold">
                <button
                  type="button"
                  onClick={() => {
                    setMode('LOGIN');
                    setError(null);
                  }}
                  className={`py-2 rounded flex items-center justify-center gap-1.5 transition-colors ${
                    mode === 'LOGIN'
                      ? 'bg-[#d4af57] text-[#141008]'
                      : 'text-stone-400 hover:text-stone-200'
                  }`}
                >
                  <LogIn className="w-3.5 h-3.5" />
                  <span>ログイン</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMode('REGISTER');
                    setError(null);
                  }}
                  className={`py-2 rounded flex items-center justify-center gap-1.5 transition-colors ${
                    mode === 'REGISTER'
                      ? 'bg-[#d4af57] text-[#141008]'
                      : 'text-stone-400 hover:text-stone-200'
                  }`}
                >
                  <UserPlus className="w-3.5 h-3.5" />
                  <span>新規登録</span>
                </button>
              </div>

              {error && (
                <div className="p-2.5 rounded-lg bg-[#1f1214] border border-rose-700/60 text-rose-200 text-xs flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0 text-rose-400" />
                  <span>{error}</span>
                </div>
              )}

              <form onSubmit={handleSubmit} className="space-y-3">
                <div>
                  <label className="block text-xs font-bold text-stone-300 mb-1">
                    ハンター名（2〜20文字）
                  </label>
                  <input
                    type="text"
                    required
                    maxLength={20}
                    value={name}
                    onChange={e => setName(e.target.value)}
                    placeholder="例: リュウ"
                    className="w-full bg-[#0a0907] border border-stone-700 rounded-lg px-3 py-2 text-sm text-stone-100 focus:outline-none focus:border-[#d4af57]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-stone-300 mb-1">
                    パスワード（4文字以上）
                  </label>
                  <input
                    type="password"
                    required
                    minLength={4}
                    maxLength={64}
                    value={password}
                    onChange={e => setPassword(e.target.value)}
                    placeholder="••••••"
                    className="w-full bg-[#0a0907] border border-stone-700 rounded-lg px-3 py-2 text-sm text-stone-100 focus:outline-none focus:border-[#d4af57]"
                  />
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full py-2.5 bg-gradient-to-b from-[#e5c874] to-[#b58d34] hover:from-[#f0d88d] hover:to-[#c59b3e] disabled:opacity-50 text-[#141008] font-black text-xs rounded-xl transition-colors shadow"
                >
                  {loading
                    ? '処理中…'
                    : mode === 'REGISTER'
                    ? 'アカウントを作成して現在のデータを引き継ぐ'
                    : 'ログインしてセーブデータを読み込む'}
                </button>
              </form>

              <button
                type="button"
                onClick={onClose}
                className="w-full py-2 text-xs text-stone-400 hover:text-stone-200 transition-colors"
              >
                ログインせずに続ける（ゲスト）
              </button>
            </>
          )}

          {firebaseAvailable && (
            <div className="pt-3 border-t border-stone-800/90 space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-bold text-[#edd494] flex items-center gap-1.5">
                  <Cloud className="w-3.5 h-3.5 text-[#d4af57]" />
                  <span>軽量分割クラウド保存（Firebase）</span>
                </span>
                {fbUser && (
                  <span className="text-[10px] font-mono text-emerald-400">連携中</span>
                )}
              </div>

              {fbUser ? (
                <div className="space-y-2">
                  <div className="text-[10px] text-stone-400 truncate">
                    {fbUser.email || fbUser.displayName || 'Googleアカウント'}
                  </div>
                  <div className="grid grid-cols-3 gap-1.5">
                    <button
                      type="button"
                      disabled={fbBusy}
                      onClick={handleGoogleSyncNow}
                      className="py-1.5 rounded-lg bg-stone-900 hover:bg-stone-800 border border-[#c9a44c]/40 text-[#f3e1ae] font-bold text-[10px] disabled:opacity-50"
                    >
                      差分保存
                    </button>
                    <button
                      type="button"
                      disabled={fbBusy || !onRestoreCloudState}
                      onClick={handleGoogleRestore}
                      className="py-1.5 rounded-lg bg-stone-900 hover:bg-stone-800 border border-stone-700 text-stone-200 font-bold text-[10px] disabled:opacity-50"
                    >
                      復元
                    </button>
                    <button
                      type="button"
                      disabled={fbBusy}
                      onClick={handleGoogleDisconnect}
                      className="py-1.5 rounded-lg bg-stone-900 hover:bg-rose-950/60 border border-stone-700 text-stone-300 hover:text-rose-200 font-bold text-[10px] disabled:opacity-50"
                    >
                      解除
                    </button>
                  </div>
                </div>
              ) : (
                <button
                  type="button"
                  disabled={fbBusy}
                  onClick={handleGoogleConnect}
                  className="w-full py-2 rounded-lg bg-stone-900 hover:bg-stone-800 border border-[#c9a44c]/40 text-[#f3e1ae] font-bold text-[11px] flex items-center justify-center gap-1.5 disabled:opacity-50"
                >
                  <Cloud className="w-3.5 h-3.5 text-[#d4af57]" />
                  <span>{fbBusy ? '接続中…' : 'Googleで軽量分割バックアップを有効化'}</span>
                </button>
              )}

              {fbNotice && (
                <div
                  className={`p-2 rounded-lg border text-[10px] ${
                    fbNotice.kind === 'ok'
                      ? 'bg-[#121a14] border-emerald-700/60 text-emerald-200'
                      : 'bg-[#1f1214] border-rose-700/60 text-rose-200'
                  }`}
                >
                  {fbNotice.text}
                </div>
              )}
              <p className="text-[10px] text-stone-500 leading-relaxed">
                武器・防具・スキル・モンスター等を7分割し、変更された部分のみ保存することでデータを軽量に保ちます。
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
