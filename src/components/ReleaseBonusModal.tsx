import React, { useState } from 'react';
import { X, Gift, Sparkles, CheckCircle2 } from 'lucide-react';
import { GoldCoinIcon } from './CurrencyHud';
import dragonGemArt from '../assets/images/dragon_gem_crystal_1797742805467.jpg';

interface ReleaseBonusModalProps {
  onClose: () => void;
  onClaim: () => Promise<void>;
  claiming: boolean;
}

export const ReleaseBonusModal: React.FC<ReleaseBonusModalProps> = ({
  onClose,
  onClaim,
  claiming,
}) => {
  const [gemErr, setGemErr] = useState(false);

  return (
    <div className="fixed inset-0 z-[150] bg-black/85 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="w-full max-w-md royal-surface rounded-2xl shadow-2xl overflow-hidden animate-fadeIn">
        <div className="flex items-center justify-between px-5 py-4 border-b border-[#c9a44c]/30 bg-[#0b0a08]/90">
          <div className="flex items-center gap-2">
            <Gift className="w-5 h-5 text-[#dfbc67]" />
            <h2 className="text-base font-black text-[#f4e4b5] font-serif">リリース特典</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1 text-stone-400 hover:text-stone-100 rounded hover:bg-stone-800/70"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 space-y-5 text-center">
          <p className="text-xs text-stone-200 leading-relaxed">
            アカウント登録ありがとうございます！<br />
            記念として下記のリリース特典をお受け取りいただけます。
          </p>

          <div className="grid grid-cols-2 gap-3">
            <div className="p-4 rounded-xl bg-[#0e0c09] border border-[#c9a44c]/45 flex flex-col items-center gap-2">
              <div className="w-14 h-14 rounded-xl bg-amber-500/15 border border-amber-400/40 flex items-center justify-center">
                <GoldCoinIcon className="w-8 h-8" />
              </div>
              <div className="text-[11px] text-stone-400">コイン</div>
              <div className="text-lg font-black font-mono text-amber-300">10,000 G</div>
            </div>

            <div className="p-4 rounded-xl bg-[#0b1016] border border-sky-400/45 flex flex-col items-center gap-2">
              <div className="w-14 h-14 rounded-xl overflow-hidden border border-[#d4af57]/60 bg-[#0d1016]">
                {!gemErr ? (
                  <img
                    src={dragonGemArt}
                    alt="竜晶石"
                    referrerPolicy="no-referrer"
                    onError={() => setGemErr(true)}
                    className="w-full h-full object-cover scale-110"
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center text-sky-300 font-black">石</div>
                )}
              </div>
              <div className="text-[11px] text-stone-400">竜晶石（10連1回分）</div>
              <div className="text-lg font-black font-mono text-sky-300">1,500</div>
            </div>
          </div>

          <button
            type="button"
            disabled={claiming}
            onClick={onClaim}
            className="w-full py-3 rounded-xl bg-gradient-to-b from-[#e5c874] to-[#b58d34] hover:from-[#f0d88d] hover:to-[#c59b3e] disabled:opacity-50 text-[#141008] font-black text-sm flex items-center justify-center gap-2 shadow-lg transition-all"
          >
            {claiming ? (
              <span>受け取り中…</span>
            ) : (
              <>
                <Sparkles className="w-4 h-4" />
                <span>リリース特典を受け取る</span>
              </>
            )}
          </button>

          <div className="text-[10px] text-stone-500 flex items-center justify-center gap-1">
            <CheckCircle2 className="w-3 h-3 text-emerald-500" />
            <span>1アカウントにつき1回お受け取りいただけます</span>
          </div>
        </div>
      </div>
    </div>
  );
};
