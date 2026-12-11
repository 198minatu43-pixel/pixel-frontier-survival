import React, { useState } from 'react';
import { Play, Settings, LogOut, Copy, Check, BookOpen } from 'lucide-react';
import { soundEngine } from '../game/audio';

interface PauseModal3DProps {
  worldName: string;
  roomCode: string | null;
  onResume: () => void;
  onOpenSettings: () => void;
  onReplayTutorial?: () => void;
  onSaveAndQuit: () => void;
}

export const PauseModal3D: React.FC<PauseModal3DProps> = ({
  worldName,
  roomCode,
  onResume,
  onOpenSettings,
  onReplayTutorial,
  onSaveAndQuit,
}) => {
  const [copied, setCopied] = useState(false);

  const handleCopy = () => {
    if (!roomCode) return;
    navigator.clipboard?.writeText(roomCode).catch(() => {});
    setCopied(true);
    soundEngine.playUiClick();
    window.setTimeout(() => setCopied(false), 1600);
  };

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/80 p-2.5 sm:p-4">
      <div className="w-full max-w-sm max-h-[94vh] overflow-y-auto bg-[#151e27] border-2 border-[#c4a46c]/55 p-4 sm:p-6 shadow-2xl space-y-3.5 sm:space-y-5">
        <div className="text-center space-y-1">
          <p className="text-[11px] uppercase tracking-[0.22em] text-[#fbbf24]">Game Paused</p>
          <h2 className="font-pixel text-lg sm:text-xl text-[#fef3c7] truncate">{worldName}</h2>
        </div>

        {roomCode && (
          <div className="flex items-center justify-between px-3.5 py-2 bg-[#0e151c] border border-[#38bdf8]/40 text-xs">
            <div>
              <span className="text-slate-400">Room Code: </span>
              <span className="font-mono-num font-bold text-[#7dd3fc] tracking-widest">
                {roomCode}
              </span>
            </div>
            <button
              onClick={handleCopy}
              className="inline-flex items-center gap-1 px-2 py-1 bg-[#1b2836] hover:bg-[#243648] text-slate-200 cursor-pointer"
            >
              {copied ? <Check className="w-3.5 h-3.5 text-[#4ade80]" /> : <Copy className="w-3.5 h-3.5" />}
              {copied ? 'Copied' : 'Copy'}
            </button>
          </div>
        )}

        <div className="space-y-2">
          <button
            onClick={() => {
              soundEngine.playUiClick();
              onResume();
            }}
            className="flex items-center justify-center gap-2.5 w-full py-3 bg-[#2d6a4f] hover:bg-[#388060] border-2 border-[#52b788] font-pixel text-sm text-white cursor-pointer"
          >
            <Play className="w-4 h-4 fill-current" />
            Resume Game
          </button>

          <button
            onClick={() => {
              soundEngine.playUiClick();
              onOpenSettings();
            }}
            className="flex items-center justify-center gap-2.5 w-full py-3 bg-[#1f2c38] hover:bg-[#2a3b4b] border border-white/20 font-pixel text-sm text-[#fef3c7] cursor-pointer"
          >
            <Settings className="w-4 h-4" />
            Settings
          </button>

          {onReplayTutorial && (
            <button
              onClick={() => {
                soundEngine.playUiClick();
                onReplayTutorial();
              }}
              className="flex items-center justify-center gap-2.5 w-full py-2.5 bg-[#17212b] hover:bg-[#202e3b] border border-[#38bdf8]/35 text-xs font-semibold text-[#bae6fd] cursor-pointer"
            >
              <BookOpen className="w-4 h-4 text-[#38bdf8]" />
              How to Play (Tutorial)
            </button>
          )}

          <button
            onClick={() => {
              soundEngine.playUiClick();
              onSaveAndQuit();
            }}
            className="flex items-center justify-center gap-2.5 w-full py-3 bg-rose-950/90 hover:bg-rose-900 border border-rose-500/60 font-pixel text-sm text-rose-100 cursor-pointer"
          >
            <LogOut className="w-4 h-4" />
            {roomCode ? 'Leave Room & Quit' : 'Save & Quit'}
          </button>
        </div>
      </div>
    </div>
  );
};
