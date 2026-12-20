import React, { useState, useEffect, useCallback } from 'react';
import { Swords, Trophy, Shield, RefreshCw, X, AlertCircle, History } from 'lucide-react';
import { AccountInfo, PvpBattleRound, PvpLogEntry, PvpOpponent, PvpOverview } from '../types/game';
import { AvatarImage } from './AvatarImage';
import { sound } from '../utils/audio';

interface PvpViewProps {
  account: AccountInfo | null;
  sessionToken: string | null;
  pvpUpdateTick: number;
  onOpenAccount: () => void;
}

interface MatchResult {
  ok: boolean;
  won: boolean;
  winnerName: string;
  loserName: string;
  pointsTransferred: number;
  myPointsAfter: number;
  opponentPointsAfter: number;
  rounds: PvpBattleRound[];
  log: PvpLogEntry;
  opponentName: string;
}

export const PvpView: React.FC<PvpViewProps> = ({
  account,
  sessionToken,
  pvpUpdateTick,
  onOpenAccount,
}) => {
  const [overview, setOverview] = useState<PvpOverview>({
    me: null,
    opponents: [],
    ranking: [],
    logs: [],
  });
  const [subTab, setSubTab] = useState<'ARENA' | 'RANKING' | 'LOG'>('ARENA');
  const [loading, setLoading] = useState(false);
  const [challengingKey, setChallengingKey] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<MatchResult | null>(null);

  const fetchOverview = useCallback(async () => {
    setLoading(true);
    try {
      const headers: Record<string, string> = {};
      if (sessionToken) headers.Authorization = `Bearer ${sessionToken}`;
      const res = await fetch('/api/pvp/overview', { headers });
      if (!res.ok) return;
      const data = await res.json();
      setOverview({
        me: data.me || null,
        opponents: Array.isArray(data.opponents) ? data.opponents : [],
        ranking: Array.isArray(data.ranking) ? data.ranking : [],
        logs: Array.isArray(data.logs) ? data.logs : [],
      });
    } catch {
      // ignore transient error
    } finally {
      setLoading(false);
    }
  }, [sessionToken]);

  useEffect(() => {
    fetchOverview();
  }, [fetchOverview, pvpUpdateTick]);

  const handleChallenge = async (opponent: PvpOpponent) => {
    if (!account || !sessionToken) {
      onOpenAccount();
      return;
    }
    sound.playTension();
    setError(null);
    setChallengingKey(opponent.nameKey);
    try {
      const res = await fetch('/api/pvp/challenge', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${sessionToken}`,
        },
        body: JSON.stringify({ targetName: opponent.name }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || '対戦を開始できませんでした。');
        return;
      }
      if (data.won) sound.playFanfare();
      else sound.playSlash(true);
      setResult({ ...data, opponentName: opponent.name });
      fetchOverview();
    } catch {
      setError('通信エラーが発生しました。');
    } finally {
      setChallengingKey(null);
    }
  };

  return (
    <div className="w-full max-w-5xl mx-auto px-4 py-6 space-y-5">
      {/* Arena Banner */}
      <div className="royal-surface rounded-2xl p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1.5">
            <div className="flex items-center gap-2 text-xs font-bold tracking-[0.2em] text-[#dfbc67]">
              <Swords className="w-4 h-4" />
              <span>ONLINE PVP ARENA</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-black font-serif royal-text-gold">
              オンライン闘技場（PvP）
            </h1>
            <p className="text-xs text-stone-300 leading-relaxed max-w-xl">
              他の登録プレイヤーと真剣勝負。勝てば相手からポイントを奪い取り、敗れれば自分のポイントを奪われます。
            </p>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {overview.me ? (
              <div className="bg-black/75 border border-[#c9a44c]/50 rounded-xl px-4 py-2.5 text-center">
                <div className="text-[10px] text-[#d4af57] tracking-wider">あなたの PvP PT</div>
                <div className="text-2xl font-black font-mono royal-text-gold tabular-nums">
                  {overview.me.pvpPoints.toLocaleString()}
                </div>
                <div className="text-[10px] font-mono text-stone-400">
                  {overview.me.pvpWins}勝 {overview.me.pvpLosses}敗
                </div>
              </div>
            ) : (
              <button
                type="button"
                onClick={onOpenAccount}
                className="px-4 py-2.5 rounded-xl bg-[#c9a44c] hover:bg-[#dfbc67] text-stone-950 font-black text-xs"
              >
                ログインして参戦
              </button>
            )}
            <button
              type="button"
              onClick={() => {
                sound.playClick();
                fetchOverview();
              }}
              className="p-3 rounded-xl bg-stone-950 border border-[#c9a44c]/40 text-[#dfbc67]"
              title="更新"
            >
              <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
            </button>
          </div>
        </div>
      </div>

      {error && (
        <div className="p-3 rounded-xl bg-rose-950/70 border border-rose-500/60 text-rose-200 text-xs flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Tabs */}
      <div className="flex items-center gap-2">
        {[
          { id: 'ARENA', label: '対戦相手一覧', icon: <Swords className="w-3.5 h-3.5" /> },
          { id: 'RANKING', label: 'PvPランキング', icon: <Trophy className="w-3.5 h-3.5" /> },
          { id: 'LOG', label: '直近の戦歴', icon: <History className="w-3.5 h-3.5" /> },
        ].map(t => (
          <button
            key={t.id}
            type="button"
            onClick={() => {
              sound.playClick();
              setSubTab(t.id as 'ARENA' | 'RANKING' | 'LOG');
            }}
            className={`px-4 py-2 rounded-xl text-xs font-bold border flex items-center gap-1.5 transition-all ${
              subTab === t.id
                ? 'bg-[#c9a44c] text-stone-950 border-[#f5e3b0]'
                : 'bg-slate-900 text-slate-300 border-slate-800 hover:border-[#c9a44c]/40'
            }`}
          >
            {t.icon}
            <span>{t.label}</span>
          </button>
        ))}
      </div>

      {/* Arena Opponents */}
      {subTab === 'ARENA' && (
        <div className="space-y-2.5">
          {overview.opponents.length === 0 ? (
            <div className="p-10 rounded-2xl bg-slate-900 border border-slate-800 text-center text-xs text-slate-400">
              対戦可能な他のプレイヤーがまだ登録されていません。友達にアカウント作成を呼びかけてみましょう！
            </div>
          ) : (
            overview.opponents.map(op => (
              <div
                key={op.nameKey}
                className="royal-rank-row rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <AvatarImage
                    src={op.avatarUrl}
                    alt={op.name}
                    sizeClass="w-11 h-11"
                    borderClass="border border-[#c9a44c]/45"
                    bgClass="bg-stone-950"
                  />
                  <div className="min-w-0 space-y-0.5">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-black text-slate-100 text-sm truncate">{op.name}</span>
                      <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-slate-800 text-amber-300">
                        {op.jobName} · Lv.{op.level}
                      </span>
                    </div>
                    <div className="text-[11px] text-stone-400 font-mono truncate">
                      武器: {op.weaponName} · 戦力 {op.powerScore.toLocaleString()} · {op.pvpWins}勝{op.pvpLosses}敗
                    </div>
                  </div>
                </div>

                <div className="flex items-center justify-between sm:justify-end gap-4 shrink-0">
                  <div className="text-right">
                    <div className="text-lg font-black font-mono text-[#f0dca2] tabular-nums">
                      {op.pvpPoints.toLocaleString()} <span className="text-[10px] text-stone-400">PT</span>
                    </div>
                    <div className="text-[10px] text-stone-500 font-mono">オトモ {op.partyCount}体</div>
                  </div>
                  <button
                    type="button"
                    disabled={challengingKey !== null}
                    onClick={() => handleChallenge(op)}
                    className="px-4 py-2 rounded-lg bg-gradient-to-r from-rose-600 to-amber-500 hover:from-rose-500 hover:to-amber-400 disabled:opacity-45 text-white font-black text-xs flex items-center gap-1.5 shadow"
                  >
                    <Swords className="w-3.5 h-3.5" />
                    <span>{challengingKey === op.nameKey ? '交戦中…' : '対戦を挑む'}</span>
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {/* PvP Ranking */}
      {subTab === 'RANKING' && (
        <div className="space-y-2">
          {overview.ranking.length === 0 ? (
            <div className="p-10 rounded-2xl bg-slate-900 border border-slate-800 text-center text-xs text-slate-400">
              まだランキング対象プレイヤーがいません。
            </div>
          ) : (
            overview.ranking.map((p, idx) => (
              <div
                key={p.nameKey}
                className={`rounded-xl p-3.5 flex items-center justify-between gap-3 ${
                  idx === 0 ? 'royal-rank-1' : idx === 1 ? 'royal-rank-2' : idx === 2 ? 'royal-rank-3' : 'royal-rank-row'
                }`}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <span className="w-8 text-center font-serif font-black text-lg text-[#e5c670]">{idx + 1}</span>
                  <AvatarImage src={p.avatarUrl} alt={p.name} sizeClass="w-9 h-9" />
                  <div className="min-w-0">
                    <div className="font-bold text-sm text-slate-100 truncate">{p.name}</div>
                    <div className="text-[11px] font-mono text-stone-400">{p.pvpWins}勝 {p.pvpLosses}敗</div>
                  </div>
                </div>
                <div className="font-mono font-black text-base text-[#f5df9e] tabular-nums shrink-0">
                  {p.pvpPoints.toLocaleString()} PT
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {/* Match History */}
      {subTab === 'LOG' && (
        <div className="space-y-2">
          {overview.logs.length === 0 ? (
            <div className="p-10 rounded-2xl bg-slate-900 border border-slate-800 text-center text-xs text-slate-400">
              まだ対戦履歴がありません。
            </div>
          ) : (
            overview.logs.map(log => (
              <div key={log.id} className="bg-slate-900 border border-slate-800 rounded-xl p-3.5 flex flex-wrap items-center justify-between gap-2 text-xs">
                <div className="space-y-0.5">
                  <div className="text-slate-200 font-bold">
                    <span className="text-emerald-400">{log.winnerName}</span>
                    <span className="text-slate-500 mx-1.5">が</span>
                    <span className="text-rose-400">{log.loserName}</span>
                    <span className="text-slate-500 mx-1.5">に勝利 ({log.rounds}ターン)</span>
                  </div>
                  <div className="text-[10px] font-mono text-slate-500">
                    {new Date(log.timestamp).toLocaleString('ja-JP')}
                  </div>
                </div>
                <div className="font-mono font-black text-amber-300">
                  PT移動 ±{log.pointsTransferred}
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {/* Match Result Modal */}
      {result && (
        <div
          className="fixed inset-0 z-[130] bg-black/80 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setResult(null)}
        >
          <div
            className={`w-full max-w-lg rounded-2xl border p-6 space-y-4 shadow-2xl max-h-[85vh] flex flex-col ${
              result.won ? 'bg-[#12160f] border-amber-400' : 'bg-[#1a0d11] border-rose-500'
            }`}
            onClick={e => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                {result.won ? <Trophy className="w-5 h-5 text-amber-400" /> : <Shield className="w-5 h-5 text-rose-400" />}
                <h3 className={`text-xl font-black font-serif ${result.won ? 'text-amber-300' : 'text-rose-300'}`}>
                  {result.won ? 'VICTORY · 勝利！' : 'DEFEAT · 敗北……'}
                </h3>
              </div>
              <button onClick={() => setResult(null)} className="text-slate-400 hover:text-white">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-3.5 rounded-xl bg-black/50 border border-white/10 text-center space-y-1">
              <div className="text-xs text-slate-300">
                VS <strong className="text-white">{result.opponentName}</strong>
              </div>
              <div className={`text-2xl font-mono font-black ${result.won ? 'text-emerald-400' : 'text-rose-400'}`}>
                {result.won ? `+${result.pointsTransferred} PT 獲得！` : `-${result.pointsTransferred} PT 奪われた…`}
              </div>
              <div className="text-[11px] font-mono text-slate-400">
                あなたの現在ポイント: {result.myPointsAfter.toLocaleString()} PT
              </div>
            </div>

            <div className="flex-1 overflow-y-auto space-y-1.5 bg-black/40 border border-white/10 rounded-xl p-3 font-mono text-[11px]">
              {result.rounds.map((r, i) => (
                <div key={i} className="text-slate-300">
                  <span className="text-amber-400">T{r.round}</span> {r.attackerName} → {r.defenderName}:{' '}
                  <strong className={r.isCrit ? 'text-rose-400' : 'text-white'}>{r.damage}</strong>
                  {r.isCrit ? ' 会心!' : ''}
                  {r.isDouble ? ' 連撃!' : ''}
                  <span className="text-slate-500 ml-1">(残HP {r.defenderHp})</span>
                </div>
              ))}
            </div>

            <button
              type="button"
              onClick={() => setResult(null)}
              className="w-full py-2.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-black text-xs"
            >
              閉じる
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
