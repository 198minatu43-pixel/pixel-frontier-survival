import React from 'react';
import { DifficultyMode, GameMode } from '../game/voxel/types3d';

interface WorldThumbnailProps {
  seed: number;
  mode: GameMode;
  difficulty: DifficultyMode;
  className?: string;
}

export const WorldThumbnail: React.FC<WorldThumbnailProps> = ({
  seed,
  mode,
  difficulty,
  className = 'w-24 h-16 sm:w-28 sm:h-[72px]',
}) => {
  const variant =
    mode === 'creative' ? 'castle' : difficulty === 'hardcore' || seed % 3 === 2 ? 'sky' : 'cottage';

  if (variant === 'castle') {
    return (
      <svg
        viewBox="0 0 112 72"
        className={`shrink-0 pixelated border-2 border-[#fbbf24]/70 bg-[#38bdf8] ${className}`}
        aria-hidden="true"
      >
        <defs>
          <linearGradient id={`sky-c-${seed}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#2563eb" />
            <stop offset="100%" stopColor="#93c5fd" />
          </linearGradient>
        </defs>
        <rect width="112" height="72" fill={`url(#sky-c-${seed})`} />
        <rect x="10" y="10" width="22" height="7" fill="#ffffff" opacity="0.9" />
        <rect x="76" y="14" width="24" height="7" fill="#ffffff" opacity="0.85" />
        {/* Castle walls & spires */}
        <rect x="24" y="34" width="64" height="24" fill="#cbd5e1" />
        <rect x="20" y="24" width="14" height="34" fill="#94a3b8" />
        <polygon points="18,24 27,10 36,24" fill="#2563eb" />
        <rect x="46" y="18" width="20" height="40" fill="#e2e8f0" />
        <polygon points="44,18 56,4 68,18" fill="#1d4ed8" />
        <rect x="78" y="24" width="14" height="34" fill="#94a3b8" />
        <polygon points="76,24 85,10 94,24" fill="#2563eb" />
        <rect x="51" y="42" width="10" height="16" fill="#78350f" />
        {/* Courtyard & flowers */}
        <rect x="0" y="54" width="112" height="18" fill="#22c55e" />
        <rect x="44" y="56" width="24" height="16" fill="#c4a47c" />
        <rect x="10" y="59" width="4" height="4" fill="#fb7185" />
        <rect x="94" y="61" width="4" height="4" fill="#fde047" />
      </svg>
    );
  }

  if (variant === 'sky') {
    return (
      <svg
        viewBox="0 0 112 72"
        className={`shrink-0 pixelated border-2 border-[#38bdf8]/70 bg-[#0284c7] ${className}`}
        aria-hidden="true"
      >
        <defs>
          <linearGradient id={`sky-s-${seed}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#1e40af" />
            <stop offset="100%" stopColor="#7dd3fc" />
          </linearGradient>
        </defs>
        <rect width="112" height="72" fill={`url(#sky-s-${seed})`} />
        <rect x="14" y="12" width="24" height="6" fill="#fff" opacity="0.85" />
        <rect x="78" y="8" width="20" height="6" fill="#fff" opacity="0.85" />
        {/* Floating island left */}
        <rect x="10" y="34" width="28" height="6" fill="#4ade80" />
        <polygon points="12,40 36,40 24,56" fill="#78350f" />
        <rect x="20" y="24" width="6" height="10" fill="#5c3a21" />
        <rect x="14" y="16" width="18" height="10" fill="#22c55e" />
        {/* Main center floating castle island */}
        <rect x="38" y="42" width="42" height="8" fill="#22c55e" />
        <polygon points="40,50 78,50 59,68" fill="#64748b" />
        <rect x="52" y="24" width="16" height="18" fill="#cbd5e1" />
        <polygon points="50,24 60,12 70,24" fill="#dc2626" />
        {/* Right crystal island */}
        <rect x="84" y="30" width="22" height="6" fill="#4ade80" />
        <polygon points="86,36 104,36 95,49" fill="#475569" />
        <rect x="92" y="22" width="6" height="8" fill="#22d3ee" />
      </svg>
    );
  }

  // Warm cottage & pond survival scene
  return (
    <svg
      viewBox="0 0 112 72"
      className={`shrink-0 pixelated border-2 border-[#facc15]/80 bg-[#38bdf8] ${className}`}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={`sky-v-${seed}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#0284c7" />
          <stop offset="100%" stopColor="#fef08a" />
        </linearGradient>
      </defs>
      <rect width="112" height="72" fill={`url(#sky-v-${seed})`} />
      {/* Sun & trees */}
      <circle cx="90" cy="16" r="7" fill="#fef08a" />
      <rect x="6" y="24" width="16" height="24" fill="#15803d" />
      <rect x="86" y="26" width="18" height="22" fill="#16a34a" />
      {/* Cozy cabin */}
      <rect x="34" y="32" width="42" height="22" fill="#b45309" />
      <polygon points="28,32 55,14 82,32" fill="#92400e" />
      <rect x="50" y="40" width="10" height="14" fill="#451a03" />
      <rect x="39" y="38" width="8" height="8" fill="#fde047" />
      <rect x="62" y="38" width="8" height="8" fill="#fde047" />
      {/* Meadow + sunlit pond */}
      <rect x="0" y="52" width="112" height="20" fill="#22c55e" />
      <rect x="18" y="58" width="44" height="14" fill="#0ea5e9" />
      <rect x="26" y="61" width="18" height="4" fill="#bae6fd" />
      <rect x="76" y="58" width="4" height="4" fill="#fb7185" />
      <rect x="88" y="62" width="4" height="4" fill="#fde047" />
    </svg>
  );
};
