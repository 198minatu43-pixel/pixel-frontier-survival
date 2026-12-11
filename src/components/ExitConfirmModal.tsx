import React from 'react';
import { X, LogOut, VolumeX, Volume2, RotateCcw } from 'lucide-react';
import { soundEngine } from '../game/audio';

interface ExitConfirmModalProps {
  hasGoogleUser: boolean;
  googleName?: string | null;
  muted: boolean;
  onReturnToIntro: () => void;
  onSignOutGoogle: () => void;
  onMuteAndStay: () => void;
  onClose: () => void;
}

export const ExitConfirmModal: React.FC<ExitConfirmModalProps> = ({
  hasGoogleUser,
  googleName,
  muted,
  onReturnToIntro,
  onSignOutGoogle,
  onMuteAndStay,
  onClose,
}) => {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/82 p-3 sm:p-5">
      <div className="w-full max-w-md bg-[#151e27] border-2 border-[#c4a46c]/60 shadow-2xl">
        <div className="flex items-center justify-between px-4 sm:px-5 py-3.5 border-b border-white/10 bg-[#10171e]">
          <h2 className="font-pixel text-base text-[#fef3c7]">Leave Village Menu?</h2>
          <button
            type="button"
            onClick={() => {
              soundEngine.playUiClick();
              onClose();
            }}
            aria-label="Close Exit Menu"
            className="p-1.5 text-slate-300 hover:text-white hover:bg-white/10 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-4 sm:p-5 space-y-3">
          <p className="text-xs text-slate-300 leading-relaxed">
            Your saved worlds stay stored safely on this device. Choose an action below:
          </p>

          <button
            type="button"
            onClick={() => {
              soundEngine.playUiClick();
              onReturnToIntro();
            }}
            className="w-full flex items-center justify-center gap-2 py-2.5 bg-[#1e293b] hover:bg-[#2a394f] border border-white/20 text-xs font-semibold text-white cursor-pointer"
          >
            <RotateCcw className="w-4 h-4 text-[#fbbf24]" />
            Return to Title Intro
          </button>

          {!muted && (
            <button
              type="button"
              onClick={() => {
                soundEngine.playUiClick();
                onMuteAndStay();
              }}
              className="w-full flex items-center justify-center gap-2 py-2.5 bg-[#10171d] hover:bg-[#1a2530] border border-white/15 text-xs font-semibold text-slate-200 cursor-pointer"
            >
              {muted ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4 text-amber-300" />}
              Mute Game Audio &amp; Stay
            </button>
          )}

          {hasGoogleUser && (
            <button
              type="button"
              onClick={() => {
                soundEngine.playUiClick();
                onSignOutGoogle();
              }}
              className="w-full flex items-center justify-center gap-2 py-2.5 bg-rose-950/80 hover:bg-rose-900 border border-rose-500/60 text-xs font-semibold text-rose-100 cursor-pointer"
            >
              <LogOut className="w-4 h-4" />
              Sign Out Google Account{googleName ? ` (${googleName})` : ''}
            </button>
          )}

          <button
            type="button"
            onClick={() => {
              soundEngine.playUiClick();
              onClose();
            }}
            className="w-full py-2.5 bg-[#2d6a4f] hover:bg-[#388060] border border-[#52b788] text-xs font-semibold text-white cursor-pointer"
          >
            Keep Playing
          </button>
        </div>
      </div>
    </div>
  );
};
