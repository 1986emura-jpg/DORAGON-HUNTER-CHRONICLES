import React, { useEffect, useRef, useState } from 'react';
import { AvatarImage } from './AvatarImage';
import { sound } from '../utils/audio';

export interface AsyncPvpSkill {
  id: string;
  name: string;
  type: 'ATTACK' | 'HEAL' | 'BUFF' | 'DEBUFF' | 'STATUS' | string;
  mpCost: number;
  power: number;
  debuffAtkPct?: number;
  debuffTurns?: number;
  sealEnemySkills?: boolean;
  sealTurns?: number;
  inflictsStatus?: string;
  statusChance?: number;
}

export interface AsyncPvpFighter {
  name: string;
  nameKey?: string;
  avatarUrl?: string;
  jobName: string;
  level: number;
  weaponName: string;
  pvpPoints: number;
  maxHp: number;
  maxMp: number;
  atk: number;
  def: number;
  spd: number;
  partyCount?: number;
  partyAtkBonus?: number;
  uniqueSkillName?: string | null;
  skills: AsyncPvpSkill[];
}

interface AsyncPvpBattleProps {
  matchId: string;
  meInit: AsyncPvpFighter;
  oppInit: AsyncPvpFighter;
  sessionToken: string;
  onFinish: (result: {
    won: boolean;
    pointsTransferred: number;
    myPointsAfter: number;
    opponentPointsAfter: number;
    winnerName: string;
    loserName: string;
    rounds: number;
  }) => void;
  onCancel: () => void;
}

interface CombatState {
  hp: number;
  maxHp: number;
  mp: number;
  maxMp: number;
  guarding: boolean;
  atkDebuffPct: number;
  atkDebuffTurns: number;
  sealTurns: number;
  poisonTurns: number;
  burnTurns: number;
  paraTurns: number;
}

const toCombatState = (f: AsyncPvpFighter): CombatState => ({
  hp: Math.max(100, f.maxHp),
  maxHp: Math.max(100, f.maxHp),
  mp: Math.max(20, f.maxMp),
  maxMp: Math.max(20, f.maxMp),
  guarding: false,
  atkDebuffPct: 0,
  atkDebuffTurns: 0,
  sealTurns: 0,
  poisonTurns: 0,
  burnTurns: 0,
  paraTurns: 0,
});

export const AsyncPvpBattle: React.FC<AsyncPvpBattleProps> = ({
  matchId,
  meInit,
  oppInit,
  sessionToken,
  onFinish,
  onCancel,
}) => {
  const [me, setMe] = useState<CombatState>(() => toCombatState(meInit));
  const [opp, setOpp] = useState<CombatState>(() => toCombatState(oppInit));
  const [turn, setTurn] = useState<number>(1);
  const [busy, setBusy] = useState<boolean>(false);
  const [subMenu, setSubMenu] = useState<'MAIN' | 'SKILLS'>('MAIN');
  const [logs, setLogs] = useState<string[]>([
    `非同期真剣勝負 開幕！ ${oppInit.name}（戦略AI）が立ちはだかった！`,
  ]);
  const [popup, setPopup] = useState<{ side: 'ME' | 'OPP'; text: string; color: string } | null>(null);
  const [finished, setFinished] = useState<boolean>(false);

  const meRef = useRef(me);
  meRef.current = me;
  const oppRef = useRef(opp);
  oppRef.current = opp;
  const turnRef = useRef(turn);
  turnRef.current = turn;
  const finishedRef = useRef(finished);
  finishedRef.current = finished;
  const logRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (logRef.current) logRef.current.scrollTop = logRef.current.scrollHeight;
  }, [logs]);

  const addLog = (text: string) => {
    setLogs(prev => [...prev.slice(-40), `[T${turnRef.current}] ${text}`]);
  };

  const flashPopup = (side: 'ME' | 'OPP', text: string, color: string) => {
    setPopup({ side, text, color });
    window.setTimeout(() => setPopup(null), 950);
  };

  const conclude = async (won: boolean) => {
    if (finishedRef.current) return;
    finishedRef.current = true;
    setFinished(true);
    setBusy(true);
    if (won) sound.playFanfare();
    else sound.playSlash(true);
    addLog(won ? `勝利！ ${oppInit.name} を撃破しました！` : `敗北…… ${oppInit.name} に敗れました。`);

    try {
      const res = await fetch('/api/pvp/async/finish', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${sessionToken}`,
        },
        body: JSON.stringify({ matchId, won, rounds: turnRef.current }),
      });
      const data = await res.json();
      window.setTimeout(() => {
        onFinish({
          won,
          pointsTransferred: Number(data?.pointsTransferred) || 0,
          myPointsAfter: Number(data?.myPointsAfter) || meInit.pvpPoints,
          opponentPointsAfter: Number(data?.opponentPointsAfter) || oppInit.pvpPoints,
          winnerName: data?.winnerName || (won ? meInit.name : oppInit.name),
          loserName: data?.loserName || (won ? oppInit.name : meInit.name),
          rounds: turnRef.current,
        });
      }, 900);
    } catch {
      onFinish({
        won,
        pointsTransferred: 0,
        myPointsAfter: meInit.pvpPoints,
        opponentPointsAfter: oppInit.pvpPoints,
        winnerName: won ? meInit.name : oppInit.name,
        loserName: won ? oppInit.name : meInit.name,
        rounds: turnRef.current,
      });
    }
  };

  const applyDotTick = (target: CombatState, name: string, side: 'ME' | 'OPP'): CombatState => {
    const next = { ...target };
    if (next.poisonTurns > 0) {
      const dmg = Math.max(15, Math.floor(next.maxHp * 0.06));
      next.hp = Math.max(0, next.hp - dmg);
      next.poisonTurns -= 1;
      flashPopup(side, `毒 -${dmg}`, 'text-purple-300');
      addLog(`${name} は毒のダメージで ${dmg} 受けた！`);
    }
    if (next.burnTurns > 0 && next.hp > 0) {
      const dmg = Math.max(12, Math.floor(next.maxHp * 0.04));
      next.hp = Math.max(0, next.hp - dmg);
      next.burnTurns -= 1;
      addLog(`${name} は火傷で ${dmg} ダメージ！`);
    }
    if (next.atkDebuffTurns > 0) {
      next.atkDebuffTurns -= 1;
      if (next.atkDebuffTurns === 0) next.atkDebuffPct = 0;
    }
    if (next.sealTurns > 0) next.sealTurns -= 1;
    if (next.paraTurns > 0) next.paraTurns -= 1;
    return next;
  };

  /**
   * Smart Strategic CPU AI (NO stat inflation — exact real opponent stats only!):
   * - Evaluates HP%, player MP/threat, debuffs, skill seal, lethal finisher opportunities,
   *   smart healing threshold, and tactical guarding when low MP or anticipating burst.
   */
  const runCpuTurn = (currMe: CombatState, currOpp: CombatState) => {
    if (finishedRef.current) return;
    let nextMe = { ...currMe };
    let nextOpp = { ...currOpp, guarding: false };

    nextOpp = applyDotTick(nextOpp, oppInit.name, 'OPP');
    if (nextOpp.hp <= 0) {
      setOpp(nextOpp);
      conclude(true);
      return;
    }

    const oppHpPct = nextOpp.hp / nextOpp.maxHp;
    const meHpPct = nextMe.hp / nextMe.maxHp;
    const effAtk = Math.floor(
      oppInit.atk * (1 - nextOpp.atkDebuffPct) * (nextOpp.burnTurns > 0 ? 0.8 : 1)
    );
    const estNormalDmg = Math.max(14, Math.floor((effAtk * 1.0 - meInit.def * 0.34) * (nextMe.guarding ? 0.5 : 1)));

    const usableSkills =
      nextOpp.sealTurns > 0
        ? []
        : (oppInit.skills || []).filter(s => nextOpp.mp >= s.mpCost);

    const healSkills = usableSkills.filter(s => s.type === 'HEAL');
    const controlSkills = usableSkills.filter(
      s => s.sealEnemySkills || s.debuffAtkPct || s.inflictsStatus
    );
    const attackSkills = usableSkills
      .filter(s => s.type === 'ATTACK' || s.power > 0)
      .sort((a, b) => b.power - a.power);

    const bestAtkSkill = attackSkills[0] || null;
    const estSkillDmg = bestAtkSkill
      ? Math.max(
          16,
          Math.floor(((effAtk + bestAtkSkill.power * 0.92) - meInit.def * 0.3) * (nextMe.guarding ? 0.5 : 1))
        )
      : 0;

    // Decision tree — strictly tactical
    if (nextOpp.paraTurns > 0 && Math.random() < 0.3) {
      addLog(`${oppInit.name} は麻痺で体勢が崩れて動けない！`);
    } else if (bestAtkSkill && estSkillDmg >= nextMe.hp) {
      // 1. Lethal finisher with strongest attack skill
      nextOpp.mp -= bestAtkSkill.mpCost;
      const isCrit = Math.random() < 0.22;
      const dmg = Math.floor(estSkillDmg * (isCrit ? 1.45 : 1) * (0.95 + Math.random() * 0.14));
      nextMe.hp = Math.max(0, nextMe.hp - dmg);
      sound.playSlash(true);
      flashPopup('ME', `${isCrit ? '会心! ' : ''}-${dmg}`, 'text-rose-400');
      addLog(`${oppInit.name} はとどめの【${bestAtkSkill.name}】を選択！ ${dmg.toLocaleString()} ダメージ！`);
    } else if (estNormalDmg >= nextMe.hp) {
      // 2. Lethal normal attack (conserves MP)
      nextMe.hp = Math.max(0, nextMe.hp - estNormalDmg);
      sound.playSlash(false);
      flashPopup('ME', `-${estNormalDmg}`, 'text-rose-400');
      addLog(`${oppInit.name} の鋭い一撃！ ${estNormalDmg.toLocaleString()} ダメージ！`);
    } else if (healSkills.length > 0 && (oppHpPct < 0.42 || (oppHpPct < 0.6 && nextMe.mp >= 20))) {
      // 3. Smart heal before player can burst
      const sk = [...healSkills].sort((a, b) => b.power - a.power)[0];
      nextOpp.mp -= sk.mpCost;
      const heal = Math.min(nextOpp.maxHp - nextOpp.hp, Math.max(55, Math.floor(sk.power * 1.15)));
      nextOpp.hp = Math.min(nextOpp.maxHp, nextOpp.hp + heal);
      sound.playMagic('heal');
      flashPopup('OPP', `+${heal}`, 'text-emerald-300');
      addLog(`${oppInit.name} は的確に【${sk.name}】で HPを ${heal.toLocaleString()} 回復！`);
    } else if (
      controlSkills.length > 0 &&
      ((nextMe.sealTurns === 0 && nextMe.mp >= 15 && controlSkills.some(s => s.sealEnemySkills)) ||
        (nextMe.atkDebuffTurns === 0 && controlSkills.some(s => s.debuffAtkPct)) ||
        (nextMe.poisonTurns === 0 && controlSkills.some(s => s.inflictsStatus)))
    ) {
      // 4. Prioritize sealing skills / ATK debuff / status denial
      const sk =
        controlSkills.find(s => s.sealEnemySkills && nextMe.sealTurns === 0) ||
        controlSkills.find(s => s.debuffAtkPct && nextMe.atkDebuffTurns === 0) ||
        controlSkills[0];
      nextOpp.mp -= sk.mpCost;
      const notes: string[] = [];
      if (sk.sealEnemySkills) {
        nextMe.sealTurns = sk.sealTurns ?? 2;
        notes.push('スキル封印');
      }
      if (sk.debuffAtkPct) {
        nextMe.atkDebuffPct = Math.max(nextMe.atkDebuffPct, sk.debuffAtkPct);
        nextMe.atkDebuffTurns = sk.debuffTurns ?? 3;
        notes.push(`ATK-${Math.round(sk.debuffAtkPct * 100)}%`);
      }
      if (sk.inflictsStatus) {
        if (sk.inflictsStatus === 'BURN') nextMe.burnTurns = 3;
        else if (sk.inflictsStatus === 'PARALYSIS') nextMe.paraTurns = 2;
        else nextMe.poisonTurns = 3;
        notes.push('状態異常');
      }
      if (sk.power > 0) {
        const dmg = Math.max(
          12,
          Math.floor(((effAtk + sk.power * 0.85) - meInit.def * 0.32) * (nextMe.guarding ? 0.5 : 1))
        );
        nextMe.hp = Math.max(0, nextMe.hp - dmg);
        flashPopup('ME', `-${dmg}`, 'text-amber-300');
        sound.playSlash(false);
        addLog(`${oppInit.name} の策謀【${sk.name}】！ ${dmg}ダメージ [${notes.join('・')}]`);
      } else {
        sound.playMagic('thunder');
        flashPopup('ME', notes.join('・') || '弱体', 'text-purple-300');
        addLog(`${oppInit.name} の策謀【${sk.name}】！ [${notes.join('・')}] を付与！`);
      }
    } else if (nextOpp.mp < 12 && oppHpPct < 0.72) {
      // 5. Recover MP safely with tactical Guard
      nextOpp.guarding = true;
      nextOpp.mp = Math.min(nextOpp.maxMp, nextOpp.mp + 14);
      sound.playClick();
      flashPopup('OPP', '防御 / MP+14', 'text-sky-300');
      addLog(`${oppInit.name} は防御体勢を取り、MPを14回復した！`);
    } else if (bestAtkSkill && !nextMe.guarding && (meHpPct < 0.65 || nextOpp.mp >= bestAtkSkill.mpCost * 1.4)) {
      // 6. Capitalize when player is NOT guarding
      nextOpp.mp -= bestAtkSkill.mpCost;
      const isCrit = Math.random() < 0.2;
      const dmg = Math.max(
        14,
        Math.floor(((effAtk + bestAtkSkill.power * 0.9) * (isCrit ? 1.45 : 1) * (0.94 + Math.random() * 0.16)) - meInit.def * 0.32)
      );
      nextMe.hp = Math.max(0, nextMe.hp - dmg);
      sound.playSlash(isCrit);
      flashPopup('ME', `${isCrit ? '会心! ' : ''}-${dmg}`, isCrit ? 'text-amber-300' : 'text-rose-300');
      addLog(`${oppInit.name} の【${bestAtkSkill.name}】！${isCrit ? ' 会心!' : ''} ${dmg.toLocaleString()} ダメージ！`);
    } else if (nextMe.guarding && bestAtkSkill) {
      // 7. Read player's guard -> save MP and chip
      const dmg = Math.max(10, Math.floor((effAtk * 0.95 - meInit.def * 0.34) * 0.5));
      nextMe.hp = Math.max(0, nextMe.hp - dmg);
      nextOpp.mp = Math.min(nextOpp.maxMp, nextOpp.mp + 6);
      sound.playClick();
      flashPopup('ME', `-${dmg} (防御)`, 'text-stone-300');
      addLog(`${oppInit.name} はこちらの防御を読んで通常攻撃で様子見！ ${dmg} ダメージ。`);
    } else {
      // 8. Standard attack + slight MP regen
      const isCrit = Math.random() < 0.18;
      const dmg = Math.max(
        12,
        Math.floor((effAtk * (0.92 + Math.random() * 0.2) * (isCrit ? 1.45 : 1) - meInit.def * 0.34) * (nextMe.guarding ? 0.5 : 1))
      );
      nextMe.hp = Math.max(0, nextMe.hp - dmg);
      sound.playSlash(isCrit);
      flashPopup('ME', `${isCrit ? '会心! ' : ''}-${dmg}`, 'text-rose-300');
      addLog(`${oppInit.name} の攻撃！${isCrit ? ' 会心!' : ''} ${dmg.toLocaleString()} ダメージ！`);
    }

    // Clear player guard at end of round
    nextMe.guarding = false;
    setMe(nextMe);
    setOpp(nextOpp);

    if (nextMe.hp <= 0) {
      conclude(false);
      return;
    }

    setTurn(t => t + 1);
    setBusy(false);
  };

  const executePlayerAction = (
    type: 'ATTACK' | 'GUARD' | 'SKILL' | 'UNISON',
    skill?: AsyncPvpSkill
  ) => {
    if (busy || finishedRef.current) return;
    setBusy(true);
    setSubMenu('MAIN');

    let nextMe = { ...meRef.current, guarding: false };
    let nextOpp = { ...oppRef.current };

    nextMe = applyDotTick(nextMe, meInit.name, 'ME');
    if (nextMe.hp <= 0) {
      setMe(nextMe);
      conclude(false);
      return;
    }

    const effAtk = Math.floor(
      meInit.atk * (1 - nextMe.atkDebuffPct) * (nextMe.burnTurns > 0 ? 0.8 : 1)
    );

    if (type === 'GUARD') {
      nextMe.guarding = true;
      nextMe.mp = Math.min(nextMe.maxMp, nextMe.mp + 14);
      sound.playClick();
      flashPopup('ME', '防御 / MP+14', 'text-sky-300');
      addLog(`${meInit.name} は身を守り、MPを14回復した！`);
    } else if (type === 'UNISON') {
      if (nextMe.mp < 20) {
        setBusy(false);
        return;
      }
      nextMe.mp -= 20;
      const partyBonus = meInit.partyAtkBonus || 120;
      const dmg = Math.max(
        40,
        Math.floor((effAtk * 1.45 + partyBonus * 1.6) * (0.95 + Math.random() * 0.2) * (nextOpp.guarding ? 0.55 : 1) - oppInit.def * 0.25)
      );
      nextOpp.hp = Math.max(0, nextOpp.hp - dmg);
      sound.playFanfare();
      flashPopup('OPP', `共闘! -${dmg}`, 'text-amber-300');
      addLog(`オトモとの共闘奥義が炸裂！ ${oppInit.name} に ${dmg.toLocaleString()} の大ダメージ！`);
    } else if (type === 'SKILL' && skill) {
      if (nextMe.sealTurns > 0 || nextMe.mp < skill.mpCost) {
        setBusy(false);
        return;
      }
      nextMe.mp -= skill.mpCost;
      if (skill.type === 'HEAL') {
        const heal = Math.min(nextMe.maxHp - nextMe.hp, Math.max(55, Math.floor(skill.power * 1.15)));
        nextMe.hp = Math.min(nextMe.maxHp, nextMe.hp + heal);
        sound.playMagic('heal');
        flashPopup('ME', `+${heal}`, 'text-emerald-300');
        addLog(`${meInit.name} の【${skill.name}】！ HPを ${heal.toLocaleString()} 回復！`);
      } else {
        const notes: string[] = [];
        if (skill.debuffAtkPct) {
          nextOpp.atkDebuffPct = Math.max(nextOpp.atkDebuffPct, skill.debuffAtkPct);
          nextOpp.atkDebuffTurns = skill.debuffTurns ?? 3;
          notes.push(`ATK-${Math.round(skill.debuffAtkPct * 100)}%`);
        }
        if (skill.sealEnemySkills) {
          nextOpp.sealTurns = skill.sealTurns ?? 2;
          notes.push('スキル封印');
        }
        if (skill.inflictsStatus) {
          if (skill.inflictsStatus === 'BURN') nextOpp.burnTurns = 3;
          else if (skill.inflictsStatus === 'PARALYSIS') nextOpp.paraTurns = 2;
          else nextOpp.poisonTurns = 3;
          notes.push('状態異常');
        }
        if (skill.power > 0) {
          const isCrit = Math.random() < 0.22;
          const dmg = Math.max(
            16,
            Math.floor(((effAtk + skill.power * 0.92) * (isCrit ? 1.45 : 1) * (0.94 + Math.random() * 0.16) - oppInit.def * 0.3) * (nextOpp.guarding ? 0.5 : 1))
          );
          nextOpp.hp = Math.max(0, nextOpp.hp - dmg);
          sound.playSlash(isCrit);
          flashPopup('OPP', `${isCrit ? '会心! ' : ''}-${dmg}`, isCrit ? 'text-amber-300' : 'text-cyan-300');
          addLog(`${meInit.name} の【${skill.name}】！${isCrit ? ' 会心!' : ''} ${dmg.toLocaleString()} ダメージ！${notes.length ? ` [${notes.join('・')}]` : ''}`);
        } else {
          sound.playMagic('thunder');
          addLog(`${meInit.name} の【${skill.name}】！ [${notes.join('・') || '補助'}]`);
        }
      }
    } else {
      const isCrit = Math.random() < 0.2;
      const dmg = Math.max(
        14,
        Math.floor((effAtk * (0.92 + Math.random() * 0.22) * (isCrit ? 1.5 : 1) - oppInit.def * 0.34) * (nextOpp.guarding ? 0.5 : 1))
      );
      nextOpp.hp = Math.max(0, nextOpp.hp - dmg);
      sound.playSlash(isCrit);
      flashPopup('OPP', `${isCrit ? '会心! ' : ''}-${dmg}`, isCrit ? 'text-amber-300' : 'text-white');
      addLog(`${meInit.name} の通常攻撃！${isCrit ? ' 会心!' : ''} ${dmg.toLocaleString()} ダメージ！`);
    }

    setMe(nextMe);
    setOpp(nextOpp);

    if (nextOpp.hp <= 0) {
      conclude(true);
      return;
    }

    window.setTimeout(() => {
      runCpuTurn(nextMe, nextOpp);
    }, 520);
  };

  const renderCard = (init: AsyncPvpFighter, st: CombatState, isMe: boolean) => {
    const hpPct = Math.max(0, Math.min(100, (st.hp / Math.max(1, st.maxHp)) * 100));
    const mpPct = Math.max(0, Math.min(100, (st.mp / Math.max(1, st.maxMp)) * 100));
    const myPop = popup && ((isMe && popup.side === 'ME') || (!isMe && popup.side === 'OPP'));

    return (
      <div className={`relative rounded-2xl border p-4 space-y-2.5 ${isMe ? 'bg-slate-900 border-amber-400/60' : 'bg-slate-900/95 border-rose-500/60'}`}>
        {myPop && (
          <div className={`pointer-events-none absolute -top-2 inset-x-0 text-center font-mono font-black text-2xl animate-damage-float drop-shadow-[0_2px_6px_rgba(0,0,0,0.9)] ${popup.color}`}>
            {popup.text}
          </div>
        )}
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <AvatarImage
              src={init.avatarUrl}
              alt={init.name}
              sizeClass="w-12 h-12"
              borderClass={`border-2 ${isMe ? 'border-amber-400/80' : 'border-rose-400/80'}`}
            />
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="text-[10px] font-black px-1.5 py-0.5 rounded bg-black/60 text-stone-200 border border-white/15">
                  {isMe ? 'あなた' : '戦略CPU'}
                </span>
                <span className="text-base font-black text-white truncate">{init.name}</span>
              </div>
              <div className="text-[11px] font-mono text-stone-400 truncate">
                {init.jobName} · Lv.{init.level} · {init.weaponName}
              </div>
            </div>
          </div>
          <div className="hidden sm:block text-right font-mono text-[10px] text-stone-400 shrink-0">
            <div>ATK {init.atk} / DEF {init.def}</div>
            <div>SPD {init.spd} · {init.pvpPoints.toLocaleString()} PT</div>
          </div>
        </div>

        <div className="space-y-1.5">
          <div>
            <div className="flex justify-between text-[11px] font-mono">
              <span className="text-rose-300 font-bold">HP</span>
              <span className="text-white font-bold tabular-nums">{st.hp.toLocaleString()} / {st.maxHp.toLocaleString()}</span>
            </div>
            <div className="h-3 rounded-full bg-black border border-slate-700 overflow-hidden">
              <div
                className={`h-full transition-all duration-300 ${hpPct > 50 ? 'bg-emerald-500' : hpPct > 25 ? 'bg-amber-500' : 'bg-rose-500'}`}
                style={{ width: `${hpPct}%` }}
              />
            </div>
          </div>
          <div>
            <div className="flex justify-between text-[11px] font-mono">
              <span className="text-sky-300 font-bold">MP</span>
              <span className="text-sky-100 tabular-nums">{st.mp.toLocaleString()} / {st.maxMp.toLocaleString()}</span>
            </div>
            <div className="h-2 rounded-full bg-black border border-slate-700 overflow-hidden">
              <div className="h-full bg-sky-400 transition-all duration-300" style={{ width: `${mpPct}%` }} />
            </div>
          </div>
        </div>

        {(st.guarding || st.sealTurns > 0 || st.atkDebuffTurns > 0 || st.poisonTurns > 0 || st.burnTurns > 0 || st.paraTurns > 0) && (
          <div className="flex flex-wrap gap-1.5 text-[10px] font-bold">
            {st.guarding && <span className="px-2 py-0.5 rounded bg-sky-500/20 border border-sky-400/40 text-sky-200">防御中</span>}
            {st.sealTurns > 0 && <span className="px-2 py-0.5 rounded bg-purple-500/20 border border-purple-400/40 text-purple-200">スキル封印 ({st.sealTurns}T)</span>}
            {st.atkDebuffTurns > 0 && <span className="px-2 py-0.5 rounded bg-amber-500/20 border border-amber-400/40 text-amber-200">ATK弱体 ({st.atkDebuffTurns}T)</span>}
            {st.poisonTurns > 0 && <span className="px-2 py-0.5 rounded bg-fuchsia-500/20 border border-fuchsia-400/40 text-fuchsia-200">毒 ({st.poisonTurns}T)</span>}
            {st.burnTurns > 0 && <span className="px-2 py-0.5 rounded bg-orange-500/20 border border-orange-400/40 text-orange-200">火傷 ({st.burnTurns}T)</span>}
            {st.paraTurns > 0 && <span className="px-2 py-0.5 rounded bg-yellow-500/20 border border-yellow-400/40 text-yellow-200">麻痺 ({st.paraTurns}T)</span>}
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="rounded-2xl bg-slate-900 border border-[#c9a44c]/50 p-3.5 flex items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <span className="material-symbols-outlined text-rose-400">swords</span>
          <span className="text-sm font-black text-[#f5df9e]">非同期真剣勝負（手動操作 vs 戦略CPU）· Turn {turn}</span>
        </div>
        <button
          type="button"
          disabled={finished}
          onClick={onCancel}
          className="px-3 py-1 rounded-lg bg-slate-950 border border-slate-700 hover:border-rose-500/60 text-xs text-slate-300"
        >
          撤退
        </button>
      </div>

      {/* Fighters */}
      <div className="space-y-3">
        {renderCard(oppInit, opp, false)}
        <div className="text-center text-xs font-black tracking-[0.35em] text-[#dfbc67]">VS</div>
        {renderCard(meInit, me, true)}
      </div>

      {/* Command Panel */}
      {!finished && (
        <div className="rounded-2xl bg-slate-900 border border-slate-700 p-4 space-y-3">
          {subMenu === 'MAIN' ? (
            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                disabled={busy}
                onClick={() => executePlayerAction('ATTACK')}
                className="py-3 px-4 rounded-xl bg-gradient-to-r from-rose-700 to-orange-600 hover:from-rose-600 hover:to-orange-500 disabled:opacity-40 text-white font-black text-xs flex items-center justify-center gap-2"
              >
                <span className="material-symbols-outlined text-[18px]">swords</span>
                <span>たたかう</span>
              </button>
              <button
                type="button"
                disabled={busy || me.sealTurns > 0}
                onClick={() => setSubMenu('SKILLS')}
                className="py-3 px-4 rounded-xl bg-gradient-to-r from-indigo-700 to-cyan-600 hover:from-indigo-600 hover:to-cyan-500 disabled:opacity-40 text-white font-black text-xs flex items-center justify-center gap-2"
              >
                <span className="material-symbols-outlined text-[18px]">auto_awesome</span>
                <span>{me.sealTurns > 0 ? 'スキル封印中' : 'とくぎ・じゅもん'}</span>
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={() => executePlayerAction('GUARD')}
                className="py-3 px-4 rounded-xl bg-gradient-to-r from-sky-700 to-teal-600 hover:from-sky-600 hover:to-teal-500 disabled:opacity-40 text-white font-black text-xs flex items-center justify-center gap-2"
              >
                <span className="material-symbols-outlined text-[18px]">shield</span>
                <span>ぼうぎょ (MP+14)</span>
              </button>
              <button
                type="button"
                disabled={busy || me.mp < 20}
                onClick={() => executePlayerAction('UNISON')}
                className="py-3 px-4 rounded-xl bg-gradient-to-r from-amber-500 to-rose-500 hover:from-amber-400 hover:to-rose-400 disabled:opacity-40 text-stone-950 font-black text-xs flex items-center justify-center gap-2"
              >
                <span className="material-symbols-outlined text-[18px]">bolt</span>
                <span>共闘技 (MP20)</span>
              </button>
            </div>
          ) : (
            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs text-slate-300">
                <span className="font-bold">使用するスキルを選択</span>
                <button
                  type="button"
                  onClick={() => setSubMenu('MAIN')}
                  className="text-amber-300 hover:underline font-bold"
                >
                  戻る
                </button>
              </div>
              {(!meInit.skills || meInit.skills.length === 0) ? (
                <div className="text-xs text-slate-500 py-3 text-center">使用可能なスキルがありません。</div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {meInit.skills.map(sk => {
                    const lowMp = me.mp < sk.mpCost;
                    return (
                      <button
                        key={sk.id}
                        type="button"
                        disabled={busy || lowMp}
                        onClick={() => executePlayerAction('SKILL', sk)}
                        className="p-2.5 rounded-xl bg-slate-950 border border-slate-700 hover:border-[#c9a44c]/70 disabled:opacity-35 text-left"
                      >
                        <div className="flex justify-between items-center gap-2">
                          <span className="text-xs font-bold text-white truncate">{sk.name}</span>
                          <span className="text-[10px] font-mono text-sky-300 shrink-0">MP {sk.mpCost}</span>
                        </div>
                        <div className="text-[10px] text-stone-400 mt-0.5">
                          {sk.type === 'HEAL' ? `回復 (威力 ${sk.power})` : `威力 ${sk.power}`}
                          {lowMp ? ' · MP不足' : ''}
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* Battle Log */}
      <div
        ref={logRef}
        className="rounded-xl bg-black/65 border border-slate-800 p-3 max-h-40 overflow-y-auto space-y-1 font-mono text-[11px]"
      >
        {logs.map((l, i) => (
          <div key={i} className={i === logs.length - 1 ? 'text-amber-300 font-bold' : 'text-stone-300'}>
            › {l}
          </div>
        ))}
      </div>
    </div>
  );
};
