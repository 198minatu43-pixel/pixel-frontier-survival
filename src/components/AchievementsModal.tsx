import React from 'react';
import { X, Trophy, CheckCircle2, Lock } from 'lucide-react';
import { soundEngine } from '../game/audio';
import { AchievementItem } from '../game/voxel/progression';

interface AchievementsModalProps {
  achievements: AchievementItem[];
  onClose: () => void;
}

export const AchievementsModal: React.FC<AchievementsModalProps> = ({
  achievements,
  onClose,
}) => {
  const unlockedCount = achievements.filter((a) => a.unlocked).length;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/82 p-2.5 sm:p-5">
      <div className="w-full max-w-2xl max-h-[92vh] flex flex-col bg-[#151e27] border-2 border-[#fbbf24]/65 shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between px-4 sm:px-5 py-3.5 border-b border-white/10 bg-[#10171e]">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 flex items-center justify-center bg-[#b45309] border-2 border-[#fde047] rounded-lg text-[#fef08a]">
              <Trophy className="w-5 h-5" />
            </div>
            <div>
              <h2 className="font-pixel text-base sm:text-lg text-[#fef3c7]">
                Bastion Achievements
              </h2>
              <p className="text-[11px] text-slate-400">
                Unlocked{' '}
                <strong className="font-mono-num text-[#4ade80]">
                  {unlockedCount} / {achievements.length}
                </strong>{' '}
                village milestones
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => {
              soundEngine.playUiClick();
              onClose();
            }}
            aria-label="Close Achievements"
            className="p-2 text-slate-300 hover:text-white hover:bg-white/10 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-5 grid grid-cols-1 sm:grid-cols-2 gap-3">
          {achievements.map((item) => (
            <div
              key={item.id}
              className={`p-3.5 border-2 flex flex-col justify-between gap-2.5 ${
                item.unlocked
                  ? 'bg-[#123121]/85 border-[#4ade80]/75'
                  : 'bg-[#10171d] border-white/10'
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h3 className="text-sm font-bold text-[#fef3c7]">{item.title}</h3>
                  <p className="text-xs text-slate-300 mt-0.5 leading-snug">{item.description}</p>
                </div>
                {item.unlocked ? (
                  <CheckCircle2 className="w-5 h-5 text-[#4ade80] shrink-0" />
                ) : (
                  <Lock className="w-4 h-4 text-slate-500 shrink-0 mt-0.5" />
                )}
              </div>

              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-[11px]">
                  <span className="font-mono-num text-slate-300">{item.progressLabel}</span>
                  <span className="text-[#fde047] font-semibold">{item.rewardHint}</span>
                </div>
                <div className="w-full h-1.5 bg-black/75 border border-white/10 overflow-hidden">
                  <div
                    className={`h-full transition-all ${
                      item.unlocked ? 'bg-[#4ade80]' : 'bg-[#fbbf24]'
                    }`}
                    style={{ width: `${Math.max(0, Math.min(100, item.progressPct))}%` }}
                  />
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
