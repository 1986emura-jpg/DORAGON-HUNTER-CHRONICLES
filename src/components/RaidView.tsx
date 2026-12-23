import React, { useState, useEffect, useCallback, useRef } from 'react';
import {
  Flame,
  Shield,
  Sword,
  Sparkles,
  Trophy,
  Clock,
  Gift,
  RefreshCw,
  Heart,
  LogIn,
  Package,
} from 'lucide-react';
import { AccountInfo, HunterState, Monster, Skill, WorldRaidStatePayload } from '../types/game';
import { getEffectiveHunterStats } from '../data/jobsData';
import { GoldCoinIcon, DragonGemIcon } from './CurrencyHud';
import { AvatarImage } from './AvatarImage';
import { VisualBadge } from './VisualBadge';
import { BattleView } from './BattleView';
import { sound } from '../utils/audio';

interface RaidViewProps {
  hunter: HunterState;
  account: AccountInfo | null;
  sessionToken: string | null;
  liveRaid: WorldRaidStatePayload | null;
  onUpdateHunter: (updated: Partial<HunterState>) => void;
  onSyncServerState: (serverState: HunterState) => void;
  onOpenAccount: () => void;
}

function formatMs(ms: number): string {
  const totalSec = Math.max(0, Math.floor(ms / 1000));
  const m = Math.floor(totalSec / 60);
  const s = totalSec % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export const RaidView: React.FC<RaidViewProps> = ({
  hunter,
  account,
  sessionToken,
  liveRaid,
  onUpdateHunter,
  onSyncServerState,
  onOpenAccount,
}) => {
  const [raid, setRaid] = useState<WorldRaidStatePayload | null>(liveRaid);
  const [nowMs, setNowMs] = useState<number>(Date.now());
  const [clockOffset, setClockOffset] = useState<number>(0);
  const [busy, setBusy] = useState<boolean>(false);
  const [claiming, setClaiming] = useState<boolean>(false);
  const [guarding, setGuarding] = useState<boolean>(false);
  const [logs, setLogs] = useState<string[]>([
    '全ハンター協力ワールドレイド待機中！ボスは30分間出現し、10分のインターバル後に再降臨します。',
  ]);
  const [notice, setNotice] = useState<{ kind: 'ok' | 'err'; text: string } | null>(null);
  const [lastBossHit, setLastBossHit] = useState<number | null>(null);
  const [lastPlayerHit, setLastPlayerHit] = useState<number | null>(null);
  const [showHealMenu, setShowHealMenu] = useState<boolean>(false);
  const [fullBattleMode, setFullBattleMode] = useState<boolean>(true);
  const lastCycleRef = useRef<number | null>(null);

  const eff = getEffectiveHunterStats(hunter);
  const hidden = eff.hidden;
  const partyBonusAtk = hunter.recruitedMonsters
    .filter(m => hunter.activePartyIds.includes(m.id))
    .reduce((sum, m) => sum + Math.floor((m.atk + (m.equippedWeapon?.atk || 0)) * 0.45), 0);

  const healItems = hunter.inventory.filter(i => i.type === 'HEAL' && i.count > 0);
  const raidSkills = (hunter.equippedSkills && hunter.equippedSkills.length > 0
    ? hunter.equippedSkills
    : hunter.ownedSkills
  ).slice(0, 4);

  const pushLog = (msg: string) => {
    setLogs(prev => [msg, ...prev.slice(0, 14)]);
  };

  const showNotice = (kind: 'ok' | 'err', text: string) => {
    setNotice({ kind, text });
    window.setTimeout(() => setNotice(prev => (prev?.text === text ? null : prev)), 4500);
  };

  const fetchRaid = useCallback(async (notify = false) => {
    try {
      const res = await fetch('/api/raid', {
        headers: sessionToken ? { Authorization: `Bearer ${sessionToken}` } : {},
      });
      if (!res.ok) return;
      const data = await res.json();
      if (data.raid) {
        setRaid(data.raid);
        if (typeof data.raid.serverNow === 'number') {
          setClockOffset(data.raid.serverNow - Date.now());
        }
        if (notify) showNotice('ok', '最新レイド状況を同期しました。');
      }
    } catch {
      if (notify) showNotice('err', 'レイド情報の取得に失敗しました。');
    }
  }, [sessionToken]);

  useEffect(() => {
    fetchRaid(false);
  }, [fetchRaid]);

  useEffect(() => {
    if (!liveRaid) return;
    setRaid(prev => {
      if (!prev || liveRaid.cycleId !== prev.cycleId) {
        return liveRaid;
      }
      // Preserve personal counters if broadcast payload doesn't include viewer key
      return {
        ...liveRaid,
        myDamage: prev.myDamage,
        myHits: prev.myHits,
        myClaimed: prev.myClaimed,
      };
    });
    if (typeof liveRaid.serverNow === 'number') {
      setClockOffset(liveRaid.serverNow - Date.now());
    }
  }, [liveRaid]);

  useEffect(() => {
    const t = window.setInterval(() => {
      const serverNow = Date.now() + clockOffset;
      setNowMs(serverNow);
      if (raid && serverNow >= raid.phaseEndsAt + 1000 && lastCycleRef.current !== raid.cycleId) {
        lastCycleRef.current = raid.cycleId;
        fetchRaid(false);
      }
    }, 500);
    return () => clearInterval(t);
  }, [clockOffset, raid, fetchRaid]);

  const remainingMs = raid ? Math.max(0, raid.phaseEndsAt - nowMs) : 0;
  const isActive = raid?.phase === 'ACTIVE' && !raid.defeated;
  const hpPct = raid ? Math.max(0, Math.min(100, (raid.boss.hp / raid.boss.maxHp) * 100)) : 0;
  const canClaim = Boolean(
    account &&
      raid &&
      raid.myDamage > 0 &&
      !raid.myClaimed &&
      (raid.defeated || raid.phase === 'COOLDOWN')
  );

  const performRaidAction = async (label: string, skill?: Skill, isGuard = false) => {
    if (!account || !sessionToken) {
      onOpenAccount();
      return;
    }
    if (!raid || raid.phase !== 'ACTIVE' || raid.defeated || busy) return;
    if (hunter.hp <= 0) {
      showNotice('err', 'HPが0です！キャンプで回復してから再挑戦してください。');
      return;
    }
    if (skill && hunter.mp < skill.mpCost) {
      showNotice('err', `MPが足りません！（必要MP: ${skill.mpCost}）`);
      return;
    }

    setBusy(true);
    try {
      let damageToDeal = 0;
      let nextMp = Math.min(hunter.maxMp, hunter.mp + hidden.mpRegen);
      let nextHp = hunter.hp;

      if (skill && skill.type === 'HEAL') {
        const heal = Math.max(200, Math.floor((skill.power || 200) * (hidden.healPower / 100)));
        nextHp = Math.min(hunter.maxHp, hunter.hp + heal);
        nextMp = Math.max(0, nextMp - skill.mpCost);
        sound.playMagic('heal');
        pushLog(`【${skill.name}】HPが ${heal.toLocaleString()} 回復した！`);
        onUpdateHunter({ hp: nextHp, mp: nextMp });
      } else if (!isGuard) {
        const isCrit = Math.random() * 100 < hidden.critRate;
        const skillPow = skill ? Math.floor(skill.power * (hidden.spellPower / 100)) : 0;
        const rawAtk = eff.atk + partyBonusAtk + skillPow;
        const boosted = isCrit ? Math.floor(rawAtk * (hidden.critDamage / 100)) : rawAtk;
        // World Boss has DEF 5,000!
        damageToDeal = Math.max(1, Math.floor(boosted - raid.boss.def * 0.4));
        if (skill) {
          nextMp = Math.max(0, nextMp - skill.mpCost);
        }
        sound.playSlash(isCrit);

        const res = await fetch('/api/raid/attack', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${sessionToken}`,
          },
          body: JSON.stringify({ damage: damageToDeal, actionLabel: label }),
        });
        const data = await res.json();
        if (!res.ok) {
          showNotice('err', data.error || 'レイド攻撃に失敗しました。');
          return;
        }
        const applied = Number(data.appliedDamage) || damageToDeal;
        setLastBossHit(applied);
        if (data.raid) setRaid(data.raid);
        pushLog(
          `⚔️ ${hunter.name} の${isGuard ? 'ガード' : `【${label}】`}${isCrit ? '（会心！）' : ''} → DEF 5,000 を越えて ${applied.toLocaleString()} ダメージ！`
        );
        if (data.justDefeated) {
          sound.playFanfare();
          showNotice('ok', '🎉 ワールドレイド討伐達成！！報酬を受け取ってください！');
        }
      } else {
        setGuarding(true);
        sound.playMagic('heal');
        pushLog(`🛡️ ${hunter.name} はガードして身構えた！（次の被ダメージを半減）`);
      }

      // Boss counterattacks using normal Hunter DEF mitigation (no defense-piercing)
      const variance = Math.floor(Math.random() * 41) - 20;
      const baseRaw = Math.max(1, Math.floor(((raid.boss.atk || 500) + variance) * 1.2 - eff.def * 0.4));
      const cutDmg = Math.max(1, Math.floor(baseRaw * (1 - hidden.damageCut / 100)));
      const bossHit = isGuard ? Math.max(1, Math.floor(cutDmg * 0.5)) : cutDmg;
      nextHp = Math.max(0, nextHp - bossHit);
      setLastPlayerHit(bossHit);
      setGuarding(false);

      onUpdateHunter({ hp: nextHp, mp: nextMp });
      pushLog(
        `💥 ${raid.boss.name} の攻撃！ ${hunter.name} は ${bossHit.toLocaleString()} ダメージ！${isGuard ? '（ガード半減）' : ''}`
      );
      if (nextHp <= 0) {
        showNotice('err', '力尽きました！「キャンプ全回復」ボタンで復帰して再戦できます。');
      }
    } catch {
      showNotice('err', '通信エラーが発生しました。');
    } finally {
      setBusy(false);
    }
  };

  const handleUseHealItem = (itemId: string) => {
    const item = hunter.inventory.find(i => i.id === itemId);
    if (!item || item.count <= 0) return;
    const heal = item.effectPower || 300;
    const nextHp = Math.min(hunter.maxHp, hunter.hp + heal);
    const nextMp = item.name.includes('エリクサー') ? hunter.maxMp : hunter.mp;
    const nextInv = hunter.inventory
      .map(i => (i.id === itemId ? { ...i, count: i.count - 1 } : i))
      .filter(i => i.count > 0);
    onUpdateHunter({ hp: nextHp, mp: nextMp, inventory: nextInv });
    sound.playMagic('heal');
    pushLog(`🧪 「${item.name}」を使用！ HPが ${heal.toLocaleString()} 回復した！`);
    setShowHealMenu(false);
  };

  const handleCampRecover = () => {
    sound.playMagic('heal');
    onUpdateHunter({ hp: hunter.maxHp, mp: hunter.maxMp, status: null });
    pushLog('⛺ キャンプへ戻り、HP・MPを全回復しました！');
  };

  const handleClaimReward = async () => {
    if (!account || !sessionToken || !canClaim || claiming) return;
    setClaiming(true);
    try {
      const res = await fetch('/api/raid/claim', {
        method: 'POST',
        headers: { Authorization: `Bearer ${sessionToken}` },
      });
      const data = await res.json();
      if (!res.ok) {
        showNotice('err', data.error || '報酬受取に失敗しました。');
        return;
      }
      sound.playFanfare();
      if (data.hunterState) onSyncServerState(data.hunterState);
      if (data.raid) setRaid(data.raid);
      showNotice(
        'ok',
        `🎁 レイド報酬（貢献第${data.rank}位）受取！ +${Number(data.rewardGold).toLocaleString()}G ＆ 竜晶石+${Number(data.rewardGems).toLocaleString()}個`
      );
    } catch {
      showNotice('err', '通信エラーが発生しました。');
    } finally {
      setClaiming(false);
    }
  };

  const myRankIdx = account && raid
    ? raid.contributors.findIndex(c => c.nameKey === account.name.trim().toLowerCase())
    : -1;

  const handleRaidDamageFromFullBattle = useCallback(async (damage: number, actionLabel: string) => {
    if (!sessionToken || damage <= 0) return;
    try {
      const res = await fetch('/api/raid/attack', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${sessionToken}`,
        },
        body: JSON.stringify({ damage, actionLabel }),
      });
      if (!res.ok) return;
      const data = await res.json();
      if (data.raid) setRaid(data.raid);
      const applied = Number(data.appliedDamage) || damage;
      setLastBossHit(applied);
      pushLog(`⚔️【フルバトル・${actionLabel}】→ ${applied.toLocaleString()} ダメージ！`);
      if (data.justDefeated) {
        sound.playFanfare();
        showNotice('ok', '🎉 ワールドレイド討伐達成！！報酬を受け取ってください！');
      }
    } catch {
      // Keep local battle flowing smoothly; next live WS update syncs HP
    }
  }, [sessionToken]);

  const raidBattleMonster: Monster | null = raid
    ? {
        id: `world_raid_${raid.cycleId}`,
        name: raid.boss.name,
        title: `${raid.boss.title}（共有レイド・DEF ${raid.boss.def.toLocaleString()}）`,
        species: '古龍種',
        element: raid.boss.element,
        rarity: 'INFINITY',
        level: 300,
        exp: 0,
        maxExp: 1,
        hp: raid.boss.hp,
        maxHp: raid.boss.maxHp,
        mp: 9999,
        maxMp: 9999,
        atk: raid.boss.atk || 500,
        def: raid.boss.def || 5000,
        spd: 1200,
        friendship: 0,
        iconSymbol: 'local_fire_department',
        skills: [
          {
            id: 'raid_sk_breath',
            name: '終焉のブレス',
            type: 'ATTACK',
            element: raid.boss.element,
            power: 500,
            mpCost: 0,
            rarity: 'INFINITY',
            target: 'ENEMY',
            limitBreak: 0,
            description: '強大なブレスでハンターに大ダメージを与える。',
          },
        ],
        scoutRate: 0,
        carveRewards: [],
      }
    : null;

  if (fullBattleMode && account && isActive && hunter.hp > 0 && raidBattleMonster && raid) {
    return (
      <BattleView
        key={`raid_full_${raid.cycleId}`}
        monster={raidBattleMonster}
        hunter={hunter}
        isRaidMode={true}
        raidBossLiveHp={raid.boss.hp}
        onRaidDamageDealt={handleRaidDamageFromFullBattle}
        onExitRaid={() => {
          setFullBattleMode(false);
          void fetchRaid(false);
        }}
        onBattleEnd={() => {
          setFullBattleMode(false);
          void fetchRaid(true);
        }}
        onUpdateHunter={onUpdateHunter}
      />
    );
  }

  return (
    <div className="w-full max-w-6xl mx-auto px-4 py-6 space-y-5">
      {/* Banner */}
      <div className="rounded-2xl p-5 sm:p-6 border border-rose-500/60 bg-gradient-to-br from-[#2b0610] via-[#130618] to-[#08070b] shadow-2xl space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-1.5">
            <div className="flex items-center gap-2 flex-wrap">
              <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-black tracking-widest border ${
                isActive
                  ? 'bg-rose-600/30 border-rose-400 text-rose-200'
                  : raid?.defeated
                  ? 'bg-emerald-600/30 border-emerald-400 text-emerald-200'
                  : 'bg-stone-800 border-stone-600 text-stone-300'
              }`}>
                {isActive ? '降臨中・全員協力' : raid?.defeated ? '討伐達成！' : 'インターバル休止中'}
              </span>
              <span className="text-[11px] font-mono text-amber-300 flex items-center gap-1">
                <Clock className="w-3.5 h-3.5" />
                {raid?.phase === 'ACTIVE'
                  ? `出現終了まで ${formatMs(remainingMs)}`
                  : `次回降臨まで ${formatMs(remainingMs)}`}
              </span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-black font-serif text-rose-100 flex items-center gap-2">
              <Flame className="w-7 h-7 text-rose-400" />
              ワールドボスレイド
            </h1>
            <p className="text-xs text-stone-300">
              30分間出現 → 10分間インターバルのサイクルで全員が同じボス（HP 10,000,000 / ATK 500 / DEF 5,000）へ挑む協力戦です。
            </p>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {canClaim && (
              <button
                type="button"
                disabled={claiming}
                onClick={handleClaimReward}
                className="px-4 py-2.5 rounded-xl bg-gradient-to-b from-[#eed489] to-[#b58d34] hover:from-[#f8e3a4] text-stone-950 font-black text-xs flex items-center gap-1.5 shadow-lg disabled:opacity-50"
              >
                <Gift className="w-4 h-4" />
                <span>{claiming ? '受取中…' : 'レイド報酬を受取'}</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => fetchRaid(true)}
              className="p-2.5 rounded-xl bg-black/60 hover:bg-stone-900 border border-[#c9a44c]/40 text-[#dfbc67]"
              title="最新化"
            >
              <RefreshCw className="w-4 h-4" />
            </button>
          </div>
        </div>

        {notice && (
          <div className={`p-3 rounded-xl border text-xs font-bold ${
            notice.kind === 'ok'
              ? 'bg-emerald-950/60 border-emerald-500/50 text-emerald-200'
              : 'bg-rose-950/60 border-rose-500/50 text-rose-200'
          }`}>
            {notice.text}
          </div>
        )}

        {/* Shared Boss Card */}
        {raid && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-center pt-2">
            <div className="lg:col-span-4 flex flex-col items-center text-center space-y-2">
              <VisualBadge
                type="monster"
                name={raid.boss.name}
                element={raid.boss.element}
                rarity="INFINITY"
                iconSymbol="local_fire_department"
                size="lg"
              />
              <div className="text-base font-black text-white">{raid.boss.name}</div>
              <div className="flex flex-wrap items-center justify-center gap-2 text-[11px] font-mono">
                <span className="px-2 py-0.5 rounded bg-rose-950/80 border border-rose-500/50 text-rose-200">
                  ATK {raid.boss.atk.toLocaleString()}
                </span>
                <span className="px-2 py-0.5 rounded bg-sky-950/80 border border-sky-500/50 text-sky-200">
                  DEF {raid.boss.def.toLocaleString()}
                </span>
              </div>
            </div>

            <div className="lg:col-span-8 space-y-3">
              <div className="flex items-center justify-between text-xs font-mono">
                <span className="font-bold text-rose-300">共有ボスHP</span>
                <div className="flex items-center gap-2">
                  {lastBossHit !== null && (
                    <span className="px-2 py-0.5 rounded bg-amber-500/20 border border-amber-400/50 text-amber-200 font-bold">
                      直近 -{lastBossHit.toLocaleString()}
                    </span>
                  )}
                  <span className="font-black text-stone-100 tabular-nums">
                    {raid.boss.hp.toLocaleString()} / {raid.boss.maxHp.toLocaleString()} ({hpPct.toFixed(1)}%)
                  </span>
                </div>
              </div>
              <div className="w-full h-5 rounded-full bg-black/80 border border-rose-500/50 overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-rose-700 via-rose-500 to-amber-400 transition-all duration-300"
                  style={{ width: `${hpPct}%` }}
                />
              </div>

              <div className="grid grid-cols-3 gap-2.5 text-center">
                <div className="p-2.5 rounded-xl bg-black/60 border border-stone-800">
                  <div className="text-[10px] text-stone-400">全員総ダメージ</div>
                  <div className="text-sm font-black font-mono text-amber-300">
                    {raid.totalDamage.toLocaleString()}
                  </div>
                </div>
                <div className="p-2.5 rounded-xl bg-black/60 border border-stone-800">
                  <div className="text-[10px] text-stone-400">あなたの累計貢献</div>
                  <div className="text-sm font-black font-mono text-emerald-300">
                    {raid.myDamage.toLocaleString()}
                  </div>
                </div>
                <div className="p-2.5 rounded-xl bg-black/60 border border-stone-800">
                  <div className="text-[10px] text-stone-400">貢献順位</div>
                  <div className="text-sm font-black font-mono text-sky-300">
                    {myRankIdx >= 0 ? `#${myRankIdx + 1}` : '-'}
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Battle Console + Ranking */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Left: Interactive Battle Panel */}
        <div className="lg:col-span-7 space-y-4">
          <div className="royal-surface rounded-2xl p-4 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-stone-800">
              <div className="flex items-center gap-3 text-xs font-mono">
                <span className="text-emerald-300 font-bold">
                  HP {hunter.hp.toLocaleString()} / {hunter.maxHp.toLocaleString()}
                </span>
                <span className="text-sky-300 font-bold">
                  MP {hunter.mp.toLocaleString()} / {hunter.maxMp.toLocaleString()}
                </span>
                {lastPlayerHit !== null && (
                  <span className="px-2 py-0.5 rounded bg-rose-950/80 border border-rose-500/40 text-rose-200">
                    被ダメ -{lastPlayerHit}
                  </span>
                )}
              </div>
              <button
                type="button"
                onClick={handleCampRecover}
                className="px-2.5 py-1 rounded-lg bg-emerald-950/70 hover:bg-emerald-900/70 border border-emerald-500/50 text-emerald-200 text-[11px] font-bold flex items-center gap-1"
              >
                <Heart className="w-3.5 h-3.5" />
                <span>キャンプ全回復</span>
              </button>
            </div>

            {!account ? (
              <div className="py-8 text-center space-y-3">
                <p className="text-xs text-stone-300">
                  ワールドレイドへの参加・報酬受取にはログインが必要です。
                </p>
                <button
                  type="button"
                  onClick={onOpenAccount}
                  className="px-5 py-2.5 rounded-xl bg-gradient-to-b from-[#eed489] to-[#b58d34] text-stone-950 font-black text-xs inline-flex items-center gap-1.5"
                >
                  <LogIn className="w-4 h-4" />
                  <span>ログインして参戦</span>
                </button>
              </div>
            ) : (
              <div className="space-y-3">
                <button
                  type="button"
                  disabled={!isActive || hunter.hp <= 0}
                  onClick={() => {
                    sound.playClick();
                    setFullBattleMode(true);
                  }}
                  className="w-full py-3.5 px-4 rounded-xl bg-gradient-to-r from-fuchsia-600 via-rose-600 to-amber-500 hover:from-fuchsia-500 hover:to-amber-400 text-white font-black text-sm flex items-center justify-center gap-2 shadow-xl border border-amber-300/60 disabled:opacity-40"
                >
                  <Sparkles className="w-5 h-5" />
                  <span>フルバトルで参戦！（呪文・オトモ共闘・合体奥義・道具対応）</span>
                </button>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                  <button
                    type="button"
                    disabled={!isActive || busy || hunter.hp <= 0}
                    onClick={() => performRaidAction('通常攻撃')}
                    className="p-3 rounded-xl bg-gradient-to-r from-rose-600 to-amber-500 hover:from-rose-500 hover:to-amber-400 text-white font-black text-xs flex items-center justify-center gap-1.5 shadow disabled:opacity-40"
                  >
                    <Sword className="w-4 h-4" />
                    <span>通常攻撃</span>
                  </button>
                  <button
                    type="button"
                    disabled={!isActive || busy || hunter.hp <= 0}
                    onClick={() => performRaidAction('ガード', undefined, true)}
                    className="p-3 rounded-xl bg-slate-800 hover:bg-slate-700 border border-sky-500/50 text-sky-200 font-black text-xs flex items-center justify-center gap-1.5 disabled:opacity-40"
                  >
                    <Shield className="w-4 h-4" />
                    <span>ガード（貫通半減）</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowHealMenu(v => !v)}
                    className="p-3 rounded-xl bg-slate-800 hover:bg-slate-700 border border-emerald-500/50 text-emerald-200 font-black text-xs flex items-center justify-center gap-1.5 col-span-2 sm:col-span-1"
                  >
                    <Package className="w-4 h-4" />
                    <span>回復アイテム</span>
                  </button>
                </div>

                {showHealMenu && (
                  <div className="p-3 rounded-xl bg-black/70 border border-stone-800 grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {healItems.length === 0 ? (
                      <div className="text-[11px] text-stone-400 col-span-full">回復アイテムを持っていません。</div>
                    ) : (
                      healItems.map(item => (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => handleUseHealItem(item.id)}
                          className="p-2 rounded-lg bg-stone-900 hover:bg-stone-800 border border-emerald-600/40 text-left flex items-center justify-between text-[11px]"
                        >
                          <span className="font-bold text-emerald-200 truncate">{item.name}</span>
                          <span className="font-mono text-stone-300 ml-2">×{item.count}</span>
                        </button>
                      ))
                    )}
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {raidSkills.map(sk => (
                    <button
                      key={sk.id}
                      type="button"
                      disabled={!isActive || busy || hunter.hp <= 0 || hunter.mp < sk.mpCost}
                      onClick={() => performRaidAction(sk.name, sk)}
                      className="p-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 border border-[#c9a44c]/40 text-left flex items-center justify-between gap-2 disabled:opacity-40"
                    >
                      <div className="min-w-0">
                        <div className="text-xs font-bold text-[#f3e1ae] flex items-center gap-1 truncate">
                          <Sparkles className="w-3.5 h-3.5 text-amber-300 shrink-0" />
                          <span className="truncate">{sk.name}</span>
                        </div>
                        <div className="text-[10px] font-mono text-stone-400">
                          {sk.type === 'HEAL' ? '回復' : `威力 ${sk.power}`} · MP {sk.mpCost}
                        </div>
                      </div>
                      <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-black/60 text-amber-300 shrink-0">
                        {sk.rarity === 'INFINITY' ? 'INF' : sk.rarity}
                      </span>
                    </button>
                  ))}
                </div>

                <div className="text-[10px] text-stone-400 flex items-center justify-between font-mono">
                  <span>あなたの有効ATK: {eff.atk.toLocaleString()} (+オトモ {partyBonusAtk.toLocaleString()})</span>
                  <span>{guarding ? 'ガード中' : `ボスATK: ${(raid?.boss?.atk || 500).toLocaleString()}（防御で軽減可）`}</span>
                </div>
              </div>
            )}
          </div>

          <div className="royal-surface rounded-2xl p-4 space-y-2">
            <div className="text-xs font-bold text-[#dfbc67]">レイド戦闘ログ</div>
            <div className="max-h-44 overflow-y-auto space-y-1 text-xs font-mono text-stone-200">
              {logs.map((line, i) => (
                <div key={i} className="px-2 py-1 rounded bg-black/45 border border-stone-800/70">
                  {line}
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Right: Contribution Ranking + Rewards */}
        <div className="lg:col-span-5 space-y-4">
          <div className="royal-surface rounded-2xl p-4 space-y-3">
            <div className="flex items-center justify-between">
              <div className="text-sm font-black text-[#f5df9e] flex items-center gap-1.5">
                <Trophy className="w-4 h-4 text-[#dfbc67]" />
                <span>貢献ダメージランキング</span>
              </div>
              <span className="text-[10px] font-mono text-stone-400">
                参加 {raid?.contributors.length || 0}名
              </span>
            </div>

            {!raid || raid.contributors.length === 0 ? (
              <div className="py-6 text-center text-xs text-stone-400">
                まだ攻撃したハンターがいません。一番乗りを目指しましょう！
              </div>
            ) : (
              <div className="space-y-1.5 max-h-80 overflow-y-auto pr-1">
                {raid.contributors.map((c, idx) => (
                  <div
                    key={c.nameKey}
                    className={`p-2 rounded-xl border flex items-center justify-between gap-2 ${
                      idx === 0
                        ? 'bg-[#251b0b] border-[#d4af57]/70'
                        : 'bg-black/45 border-stone-800'
                    }`}
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <span className={`w-6 text-center text-xs font-black font-mono ${
                        idx === 0 ? 'text-amber-300' : idx === 1 ? 'text-slate-200' : idx === 2 ? 'text-orange-300' : 'text-stone-400'
                      }`}>
                        #{idx + 1}
                      </span>
                      <AvatarImage
                        src={c.avatarUrl}
                        alt={c.name}
                        sizeClass="w-7 h-7"
                        iconClass="w-3.5 h-3.5 text-[#c9a44c]"
                        borderClass="border border-[#c9a44c]/40"
                      />
                      <div className="min-w-0">
                        <div className="text-xs font-bold text-stone-100 truncate">{c.name}</div>
                        <div className="text-[10px] font-mono text-stone-400">{c.hits}回攻撃</div>
                      </div>
                    </div>
                    <div className="text-xs font-black font-mono text-amber-300 shrink-0 tabular-nums">
                      {c.damage.toLocaleString()}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="royal-surface rounded-2xl p-4 space-y-2 text-[11px]">
            <div className="font-bold text-[#edd494] flex items-center gap-1.5">
              <Gift className="w-4 h-4 text-[#d4af57]" />
              <span>報酬内訳（討伐後／時間終了後に受取）</span>
            </div>
            <div className="space-y-1 text-stone-300 font-mono">
              <div className="flex justify-between">
                <span>参加賞</span>
                <span className="flex items-center gap-2">
                  <GoldCoinIcon className="w-3 h-3" />15,000G / <DragonGemIcon className="w-3 h-3" />500
                </span>
              </div>
              <div className="flex justify-between text-emerald-300">
                <span>討伐達成ボーナス</span>
                <span>+50,000G / +2,000</span>
              </div>
              <div className="flex justify-between text-amber-300">
                <span>貢献1位 / 2位 / 3位</span>
                <span>+10万 / +6万 / +4万G</span>
              </div>
              <div className="flex justify-between text-sky-300">
                <span>貢献4〜10位</span>
                <span>+20,000G / +1,000</span>
              </div>
            </div>
            {raid?.lastRoundWinner?.topContributor && (
              <div className="pt-2 border-t border-stone-800 text-[10px] text-stone-400">
                前回（{raid.lastRoundWinner.bossName}）最大貢献: <strong className="text-amber-300">{raid.lastRoundWinner.topContributor}</strong> 様（{raid.lastRoundWinner.topDamage.toLocaleString()}）
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
