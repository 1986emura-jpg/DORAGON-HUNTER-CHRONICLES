import React, { useEffect, useState } from 'react';
import { X, Shield, Sword, Sparkles, PawPrint, Zap, RefreshCw } from 'lucide-react';
import { PlayerPublicProfile, Rarity } from '../types/game';
import { AvatarImage } from './AvatarImage';
import { VisualBadge } from './VisualBadge';
import { getTitleById } from '../data/titlesData';

interface PlayerProfileModalProps {
  playerName: string;
  onClose: () => void;
}

const RARITY_BADGE: Record<Rarity, string> = {
  N: 'bg-slate-700 text-slate-200',
  UC: 'bg-emerald-900/80 text-emerald-200 border border-emerald-500/40',
  R: 'bg-sky-900/80 text-sky-200 border border-sky-500/40',
  SR: 'bg-purple-900/80 text-purple-200 border border-purple-500/40',
  SSR: 'bg-amber-900/80 text-amber-200 border border-amber-400/50',
  UR: 'bg-orange-900/80 text-orange-200 border border-orange-400/60',
  LR: 'bg-rose-900/80 text-rose-200 border border-rose-400/60',
  SEC: 'bg-cyan-900/80 text-cyan-200 border border-cyan-400/70',
  GOD: 'bg-amber-400 text-slate-950 font-black',
  'GOD+': 'bg-gradient-to-r from-rose-500 via-amber-300 to-cyan-400 text-slate-950 font-black',
  EARTH: 'rarity-earth-badge font-black',
  UNIVERSE: 'rarity-universe-badge font-black',
  ULTIMATE: 'rarity-ultimate-badge font-black',
  ETR: 'rarity-etr-badge font-black',
  GXR: 'rarity-gxr-badge font-black',
  EX: 'rarity-ex-badge font-black',
  INFINITY: 'rarity-inf-badge font-black',
  'INF+': 'rarity-infplus-badge font-black',
  SUSHI: 'rarity-sushi-badge font-black',
};

function rarityText(r: Rarity): string {
  return r === 'INFINITY' ? 'INF' : r;
}

export const PlayerProfileModal: React.FC<PlayerProfileModalProps> = ({ playerName, onClose }) => {
  const [profile, setProfile] = useState<PlayerPublicProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError(null);
    fetch(`/api/players/${encodeURIComponent(playerName)}/profile`)
      .then(async res => {
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || '装備情報の取得に失敗しました。');
        return data.profile as PlayerPublicProfile;
      })
      .then(p => {
        if (active) {
          setProfile(p);
          setLoading(false);
        }
      })
      .catch(err => {
        if (active) {
          setError(err instanceof Error ? err.message : '通信エラーが発生しました。');
          setLoading(false);
        }
      });
    return () => {
      active = false;
    };
  }, [playerName]);

  const titleDef = profile?.equippedTitleId ? getTitleById(profile.equippedTitleId) : null;
  const displayTitle = titleDef?.name || profile?.equippedTitleName || null;

  return (
    <div
      className="fixed inset-0 z-[140] bg-black/75 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-3xl max-h-[88vh] royal-surface rounded-2xl overflow-hidden flex flex-col"
        onClick={e => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-5 py-4 border-b border-[#c9a44c]/30 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <AvatarImage
              src={profile?.avatarUrl}
              alt={playerName}
              sizeClass="w-11 h-11"
              borderClass="border border-[#c9a44c]/60"
            />
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <h2 className="text-lg font-black font-serif royal-text-gold truncate">
                  {profile?.name || playerName}
                </h2>
                {displayTitle && (
                  <span className={`text-[10px] px-2 py-0.5 rounded font-bold border ${
                    titleDef?.rarity === 'MYTHIC'
                      ? 'rarity-inf-badge'
                      : 'bg-amber-950/70 border-amber-400/50 text-amber-200'
                  }`}>
                    {displayTitle}
                  </span>
                )}
              </div>
              {profile && (
                <div className="text-[11px] font-mono text-stone-300 flex flex-wrap items-center gap-2">
                  <span>{profile.jobName}</span>
                  <span>·</span>
                  <span>Lv.{profile.level}</span>
                  <span>·</span>
                  <span>HR {profile.hr}</span>
                  <span>·</span>
                  <span className="text-amber-300 font-bold">{profile.powerScore.toLocaleString()} PT</span>
                  <span>·</span>
                  <span>討伐 {profile.totalKills.toLocaleString()}</span>
                </div>
              )}
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-lg text-stone-400 hover:text-stone-100 hover:bg-stone-800/70 shrink-0"
            aria-label="閉じる"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-5 space-y-4">
          {loading ? (
            <div className="py-14 flex flex-col items-center justify-center gap-2 text-xs text-stone-400">
              <RefreshCw className="w-5 h-5 animate-spin text-amber-400" />
              <span>装備情報を読み込み中…</span>
            </div>
          ) : error || !profile ? (
            <div className="py-14 text-center text-xs text-rose-300">
              {error || '装備データが見つかりませんでした。'}
            </div>
          ) : (
            <>
              {/* 1. Weapons & Armor */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="p-3.5 rounded-xl bg-stone-950/90 border border-amber-500/35 space-y-2">
                  <div className="text-[11px] font-bold text-amber-300 flex items-center gap-1.5">
                    <Sword className="w-3.5 h-3.5" />
                    <span>装備武器</span>
                  </div>
                  {profile.equippedWeapon ? (
                    <div className="flex items-center gap-3">
                      <VisualBadge
                        type="weapon"
                        name={profile.equippedWeapon.name}
                        rarity={profile.equippedWeapon.rarity}
                        element={profile.equippedWeapon.element}
                        weaponType={profile.equippedWeapon.type}
                        limitBreak={profile.equippedWeapon.limitBreak}
                        size="md"
                      />
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span className={`text-[9px] px-1.5 py-0.5 rounded font-mono ${RARITY_BADGE[profile.equippedWeapon.rarity]}`}>
                            {rarityText(profile.equippedWeapon.rarity)}
                          </span>
                          <span className="text-[10px] font-mono text-stone-400">
                            Lv.{profile.equippedWeapon.level} · {profile.equippedWeapon.limitBreak}凸
                          </span>
                        </div>
                        <div className="text-sm font-black text-stone-100 truncate">{profile.equippedWeapon.name}</div>
                        <div className="text-[11px] font-mono text-amber-300">
                          ATK +{profile.equippedWeapon.atk.toLocaleString()} · SPD {profile.equippedWeapon.spd >= 0 ? `+${profile.equippedWeapon.spd}` : profile.equippedWeapon.spd}
                        </div>
                      </div>
                    </div>
                  ) : (
                    <div className="text-xs text-stone-500">未装備</div>
                  )}

                  {profile.subWeapon && (
                    <div className="pt-2 border-t border-stone-800 flex items-center gap-2.5">
                      <VisualBadge
                        type="weapon"
                        name={profile.subWeapon.name}
                        rarity={profile.subWeapon.rarity}
                        element={profile.subWeapon.element}
                        weaponType={profile.subWeapon.type}
                        size="sm"
                      />
                      <div className="min-w-0">
                        <div className="text-[10px] text-fuchsia-300 font-bold">二刀流サブ: {profile.subWeapon.name}</div>
                        <div className="text-[10px] font-mono text-stone-400">
                          {rarityText(profile.subWeapon.rarity)} · Lv.{profile.subWeapon.level} · ATK +{profile.subWeapon.atk.toLocaleString()}
                        </div>
                      </div>
                    </div>
                  )}
                </div>

                <div className="p-3.5 rounded-xl bg-stone-950/90 border border-cyan-500/35 space-y-2">
                  <div className="text-[11px] font-bold text-cyan-300 flex items-center gap-1.5">
                    <Shield className="w-3.5 h-3.5" />
                    <span>装備防具</span>
                  </div>
                  {profile.equippedArmor ? (
                    <div className="flex items-center gap-3">
                      <VisualBadge
                        type="armor"
                        name={profile.equippedArmor.name}
                        rarity={profile.equippedArmor.rarity}
                        limitBreak={profile.equippedArmor.limitBreak}
                        size="md"
                      />
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span className={`text-[9px] px-1.5 py-0.5 rounded font-mono ${RARITY_BADGE[profile.equippedArmor.rarity]}`}>
                            {rarityText(profile.equippedArmor.rarity)}
                          </span>
                          <span className="text-[10px] font-mono text-stone-400">
                            Lv.{profile.equippedArmor.level} · {profile.equippedArmor.limitBreak}凸
                          </span>
                        </div>
                        <div className="text-sm font-black text-stone-100 truncate">{profile.equippedArmor.name}</div>
                        <div className="text-[11px] font-mono text-cyan-300">
                          DEF +{profile.equippedArmor.def.toLocaleString()} · SPD {profile.equippedArmor.spd >= 0 ? `+${profile.equippedArmor.spd}` : profile.equippedArmor.spd}
                        </div>
                      </div>
                    </div>
                  ) : (
                    <div className="text-xs text-stone-500">未装備</div>
                  )}
                </div>
              </div>

              {/* 2. Unique Skill */}
              <div className={`p-3.5 rounded-xl border space-y-1.5 ${
                profile.equippedUniqueSkill?.rarity === 'INFINITY'
                  ? 'rarity-inf-card'
                  : 'bg-stone-950/90 border-fuchsia-500/35'
              }`}>
                <div className="text-[11px] font-bold text-fuchsia-300 flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>固有スキル</span>
                </div>
                {profile.equippedUniqueSkill ? (
                  <div className="space-y-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className={`text-[10px] px-1.5 py-0.5 rounded font-mono ${RARITY_BADGE[profile.equippedUniqueSkill.rarity]}`}>
                        {rarityText(profile.equippedUniqueSkill.rarity)}
                      </span>
                      <span className={`text-sm font-black ${
                        profile.equippedUniqueSkill.rarity === 'INFINITY' ? 'rarity-inf-text' : 'text-stone-100'
                      }`}>
                        {profile.equippedUniqueSkill.name}
                      </span>
                    </div>
                    <p className="text-[11px] text-stone-300 leading-snug">{profile.equippedUniqueSkill.description}</p>
                    <div className="text-[10px] font-mono text-stone-400">
                      ATK+{profile.equippedUniqueSkill.atkBonus} · DEF+{profile.equippedUniqueSkill.defBonus} · SPD+{profile.equippedUniqueSkill.spdBonus} · 威力×{profile.equippedUniqueSkill.damageMult}
                    </div>
                  </div>
                ) : (
                  <div className="text-xs text-stone-500">未装備</div>
                )}
              </div>

              {/* 3. Equipped Skills */}
              <div className="p-3.5 rounded-xl bg-stone-950/90 border border-purple-500/35 space-y-2.5">
                <div className="text-[11px] font-bold text-purple-300 flex items-center gap-1.5">
                  <Zap className="w-3.5 h-3.5" />
                  <span>装備スキル ({profile.equippedSkills.length}/4)</span>
                </div>
                {profile.equippedSkills.length === 0 ? (
                  <div className="text-xs text-stone-500">装備されているスキルはありません。</div>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {profile.equippedSkills.map(sk => (
                      <div key={sk.id} className="p-2.5 rounded-lg bg-stone-900 border border-stone-800 flex items-center gap-2.5">
                        <VisualBadge type="skill" name={sk.name} rarity={sk.rarity} element={sk.element} size="sm" />
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-1.5">
                            <span className={`text-[9px] px-1 py-0.5 rounded font-mono ${RARITY_BADGE[sk.rarity]}`}>{rarityText(sk.rarity)}</span>
                            <span className="text-xs font-bold text-stone-100 truncate">{sk.name}</span>
                          </div>
                          <div className="text-[10px] font-mono text-purple-300">
                            威力 {sk.power} · MP {sk.mpCost}{sk.limitBreak > 0 ? ` · ${sk.limitBreak}凸` : ''}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* 4. Companion Monsters */}
              <div className="p-3.5 rounded-xl bg-stone-950/90 border border-emerald-500/35 space-y-2.5">
                <div className="text-[11px] font-bold text-emerald-300 flex items-center gap-1.5">
                  <PawPrint className="w-3.5 h-3.5" />
                  <span>仲間モンスター（出撃編成 {profile.partyMonsters.length}体）</span>
                </div>
                {profile.partyMonsters.length === 0 ? (
                  <div className="text-xs text-stone-500">出撃中の仲間モンスターはいません。</div>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                    {profile.partyMonsters.map(m => (
                      <div key={m.id} className="p-2.5 rounded-lg bg-stone-900 border border-stone-800 space-y-1.5">
                        <div className="flex items-center gap-2">
                          <VisualBadge
                            type="monster"
                            name={m.name}
                            element={m.element}
                            rarity={m.rarity}
                            iconSymbol={m.iconSymbol}
                            size="sm"
                          />
                          <div className="min-w-0">
                            <div className="text-xs font-bold text-stone-100 truncate">{m.name}</div>
                            <div className="text-[10px] font-mono text-emerald-300">
                              {rarityText(m.rarity)} · Lv.{m.level}
                            </div>
                          </div>
                        </div>
                        <div className="text-[10px] font-mono text-stone-400">
                          ATK {m.atk} / DEF {m.def} / SPD {m.spd}
                        </div>
                        {(m.equippedWeapon || m.equippedArmor) && (
                          <div className="text-[10px] text-amber-200/90 truncate">
                            {m.equippedWeapon ? `武器: ${m.equippedWeapon.name}` : ''}
                            {m.equippedWeapon && m.equippedArmor ? ' / ' : ''}
                            {m.equippedArmor ? `防具: ${m.equippedArmor.name}` : ''}
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
};
