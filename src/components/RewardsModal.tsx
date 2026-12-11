import React, { useState } from 'react';
import { X, Gift, Check, Coins, Sparkles } from 'lucide-react';
import { soundEngine } from '../game/audio';
import { ITEMS3D } from '../game/voxel/blocks';
import {
  canClaimDailyReward,
  DAILY_REWARD_SCHEDULE,
  DailyRewardState,
  getNextDailyRewardIndex,
  loadDailyRewardState,
} from '../game/voxel/progression';

interface RewardsModalProps {
  activeWorldName: string;
  activeWorldCoins: number;
  onClaimReward: () => { coins: number; title: string } | null;
  onClose: () => void;
}

export const RewardsModal: React.FC<RewardsModalProps> = ({
  activeWorldName,
  activeWorldCoins,
  onClaimReward,
  onClose,
}) => {
  const [state, setState] = useState<DailyRewardState>(() => loadDailyRewardState());
  const [claimedBanner, setClaimedBanner] = useState<string | null>(null);

  const claimReady = canClaimDailyReward(state);
  const nextIdx = getNextDailyRewardIndex(state);

  const handleClaim = () => {
    const res = onClaimReward();
    if (!res) return;
    soundEngine.playCoin();
    setState(loadDailyRewardState());
    setClaimedBanner(`Claimed "${res.title}" (+${res.coins}c & supplies) into ${activeWorldName}!`);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/82 p-2.5 sm:p-5">
      <div className="w-full max-w-2xl max-h-[94vh] flex flex-col bg-[#151e27] border-2 border-[#fbbf24]/65 shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between px-4 sm:px-5 py-3.5 border-b border-white/10 bg-[#10171e]">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 flex items-center justify-center bg-[#b45309] border-2 border-[#fde047] rounded-lg text-[#fef08a]">
              <Gift className="w-5 h-5" />
            </div>
            <div>
              <h2 className="font-pixel text-base sm:text-lg text-[#fef3c7]">
                Daily Bastion Rewards
              </h2>
              <p className="text-[11px] text-slate-400">
                Delivered to <strong className="text-[#fde047]">{activeWorldName}</strong> · Balance:{' '}
                <span className="font-mono-num text-[#4ade80]">{activeWorldCoins}c</span>
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => {
              soundEngine.playUiClick();
              onClose();
            }}
            aria-label="Close Rewards"
            className="p-2 text-slate-300 hover:text-white hover:bg-white/10 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-4">
          {claimedBanner && (
            <div className="flex items-center gap-2 p-3 bg-emerald-950/90 border border-[#4ade80] text-xs font-semibold text-emerald-100">
              <Sparkles className="w-4 h-4 text-[#fde047] shrink-0" />
              <span>{claimedBanner}</span>
            </div>
          )}

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
            {DAILY_REWARD_SCHEDULE.map((tier, idx) => {
              const isNext = idx === nextIdx;
              const isPast = idx < nextIdx && state.totalClaims > 0;
              return (
                <div
                  key={tier.day}
                  className={`p-3 border-2 flex flex-col justify-between gap-2 ${
                    isNext && claimReady
                      ? 'bg-[#143d27] border-[#4ade80] shadow-[0_0_16px_rgba(74,222,128,0.28)]'
                      : isPast
                        ? 'bg-[#10171d]/80 border-[#fbbf24]/45 opacity-80'
                        : 'bg-[#10171d] border-white/10'
                  } ${tier.day === 7 ? 'col-span-2 sm:col-span-2' : ''}`}
                >
                  <div className="flex items-center justify-between gap-1">
                    <span className="font-pixel text-[11px] text-[#fde047]">DAY {tier.day}</span>
                    {isPast ? (
                      <span className="inline-flex items-center gap-0.5 text-[10px] font-bold text-[#4ade80]">
                        <Check className="w-3.5 h-3.5" /> Claimed
                      </span>
                    ) : isNext && claimReady ? (
                      <span className="px-1.5 py-0.5 bg-[#22c55e] text-[9px] font-bold text-white uppercase">
                        Ready
                      </span>
                    ) : null}
                  </div>

                  <div className="space-y-1">
                    <div className="text-xs font-bold text-white truncate">{tier.title}</div>
                    <div className="flex items-center gap-1 text-xs font-mono-num text-[#fde047]">
                      <Coins className="w-3.5 h-3.5 text-[#fbbf24]" />
                      <span>+{tier.coins}c</span>
                    </div>
                    <div className="text-[11px] text-slate-300 leading-snug">
                      {tier.items
                        .map((it) => `${it.count}x ${ITEMS3D[it.itemId]?.name || it.itemId}`)
                        .join(' · ')}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          <div className="flex flex-col sm:flex-row items-center justify-between gap-3 p-3.5 bg-[#10171d] border border-white/10">
            <div className="text-xs text-slate-300">
              {claimReady ? (
                <>
                  Today&apos;s crate (<strong className="text-[#4ade80]">Day {nextIdx + 1}</strong>) is
                  ready to claim into your active world inventory!
                </>
              ) : (
                <>
                  Today&apos;s reward has been claimed! Come back tomorrow for{' '}
                  <strong className="text-[#fde047]">Day {(nextIdx % 7) + 1}</strong>.
                </>
              )}
            </div>
            <button
              type="button"
              disabled={!claimReady}
              onClick={handleClaim}
              className="w-full sm:w-auto px-5 py-2.5 bg-gradient-to-b from-[#22c55e] to-[#15803d] hover:brightness-110 disabled:opacity-40 border-2 border-[#86efac] font-pixel text-xs text-white cursor-pointer whitespace-nowrap"
            >
              {claimReady ? `Claim Day ${nextIdx + 1} Crate` : 'Claimed Today'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
