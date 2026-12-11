import React from 'react';
import {
  Play,
  PlusSquare,
  Users,
  Globe,
  BookOpen,
  Settings,
  Info,
  LogIn,
  LogOut,
  Volume2,
  VolumeX,
  Gift,
  Trophy,
  Power,
} from 'lucide-react';
import { useFirebaseAuth } from '../contexts/FirebaseContext';
import { soundEngine } from '../game/audio';
import { PLAYER_SKINS } from '../game/voxel/blocks';
import { SavedWorldData, VoxelSettings } from '../game/voxel/types3d';
import { useOrientation } from '../hooks/useOrientation';
import { MenuCharacter3D } from './MenuCharacter3D';
import { MenuWorldBackdrop } from './MenuWorldBackdrop';
import { PWAInstallButton } from './PWAInstallButton';

interface MainMenuProps {
  settings: VoxelSettings;
  activeWorld: SavedWorldData;
  dailyRewardReady: boolean;
  onContinue: () => void;
  onNewGame: () => void;
  onOpenMultiplayer: () => void;
  onOpenWorlds: () => void;
  onOpenCharacter: () => void;
  onOpenTutorial: () => void;
  onOpenSettings: () => void;
  onOpenAbout: () => void;
  onOpenRewards: () => void;
  onOpenAchievements: () => void;
  onOpenExit: () => void;
  onToggleMute: () => void;
}

const CottageEmblem = () => (
  <svg viewBox="0 0 40 28" className="w-10 h-7 pixelated shrink-0" aria-hidden="true">
    <rect x="0" y="21" width="40" height="7" fill="#15803d" />
    <rect x="6" y="10" width="16" height="12" fill="#92400e" stroke="#451a03" strokeWidth="1" />
    <polygon points="4,11 14,3 24,11" fill="#b45309" stroke="#451a03" strokeWidth="1" />
    <rect x="11" y="15" width="4" height="7" fill="#451a03" />
    <rect x="17" y="13" width="3" height="3" fill="#fde047" />
    <rect x="29" y="12" width="3" height="10" fill="#78350f" />
    <rect x="24" y="4" width="13" height="10" fill="#4ade80" stroke="#14532d" strokeWidth="1" />
  </svg>
);

const GrassBlockEmblem = () => (
  <svg viewBox="0 0 24 24" className="w-6 h-6 pixelated shrink-0" aria-hidden="true">
    <rect x="3" y="4" width="18" height="16" fill="#78350f" stroke="#1e293b" strokeWidth="1.5" />
    <rect x="3" y="4" width="18" height="6" fill="#4ade80" stroke="#14532d" strokeWidth="1.2" />
    <rect x="6" y="10" width="3" height="2" fill="#22c55e" />
    <rect x="14" y="10" width="4" height="2" fill="#22c55e" />
  </svg>
);

const EarthGlobeEmblem = () => (
  <svg viewBox="0 0 24 24" className="w-6 h-6 shrink-0" aria-hidden="true">
    <circle cx="12" cy="12" r="9.5" fill="#0284c7" stroke="#082f49" strokeWidth="1.5" />
    <path d="M7 7 Q10 6 12 9 Q10 13 7 12 Z" fill="#4ade80" />
    <path d="M13 11 Q17 10 18 14 Q15 18 12 16 Z" fill="#22c55e" />
    <circle cx="9" cy="8" r="2" fill="#e0f2fe" opacity="0.45" />
  </svg>
);

const TreasureMapEmblem = () => (
  <svg viewBox="0 0 24 24" className="w-6 h-6 shrink-0" aria-hidden="true">
    <polygon points="3,6 10,4 15,6 21,4 19,18 13,20 8,18 2,20" fill="#fef3c7" stroke="#451a03" strokeWidth="1.4" />
    <path d="M6 14 Q11 10 16 12" fill="none" stroke="#92400e" strokeWidth="1.3" strokeDasharray="2 1.5" />
    <path d="M14 8 L17 11 M17 8 L14 11" stroke="#dc2626" strokeWidth="1.6" />
  </svg>
);

const LightbulbEmblem = () => (
  <svg viewBox="0 0 24 24" className="w-6 h-6 shrink-0" aria-hidden="true">
    <circle cx="12" cy="10" r="6" fill="#fde047" stroke="#713f12" strokeWidth="1.4" />
    <rect x="9.5" y="16" width="5" height="3.5" rx="1" fill="#94a3b8" stroke="#1e293b" strokeWidth="1.1" />
    <line x1="12" y1="1.5" x2="12" y2="3.2" stroke="#fef08a" strokeWidth="1.6" />
    <line x1="4" y1="6" x2="5.5" y2="7.2" stroke="#fef08a" strokeWidth="1.6" />
    <line x1="20" y1="6" x2="18.5" y2="7.2" stroke="#fef08a" strokeWidth="1.6" />
  </svg>
);

const ToolsEmblem = () => (
  <svg viewBox="0 0 24 24" className="w-6 h-6 shrink-0" aria-hidden="true">
    <line x1="6" y1="18" x2="17" y2="7" stroke="#cbd5e1" strokeWidth="2.6" strokeLinecap="round" />
    <line x1="7" y1="7" x2="18" y2="18" stroke="#94a3b8" strokeWidth="2.4" strokeLinecap="round" />
    <rect x="14" y="4" width="6" height="4" transform="rotate(45 17 6)" fill="#e2e8f0" stroke="#1e293b" strokeWidth="1" />
  </svg>
);

const GoldStarEmblem = () => (
  <svg viewBox="0 0 24 24" className="w-6 h-6 shrink-0" aria-hidden="true">
    <polygon
      points="12,2.5 14.9,8.5 21.5,9.4 16.7,14 17.9,20.5 12,17.3 6.1,20.5 7.3,14 2.5,9.4 9.1,8.5"
      fill="#facc15"
      stroke="#713f12"
      strokeWidth="1.4"
    />
  </svg>
);

export const MainMenu: React.FC<MainMenuProps> = ({
  settings,
  activeWorld,
  dailyRewardReady,
  onContinue,
  onNewGame,
  onOpenMultiplayer,
  onOpenWorlds,
  onOpenCharacter,
  onOpenTutorial,
  onOpenSettings,
  onOpenAbout,
  onOpenRewards,
  onOpenAchievements,
  onOpenExit,
  onToggleMute,
}) => {
  const { user, signingIn, signInWithGoogle, signOutGoogle } = useFirebaseAuth();
  const { isLandscape, isCompactHeight, width } = useOrientation();
  const skin = PLAYER_SKINS.find((s) => s.id === settings.skinId) || PLAYER_SKINS[0];

  const unlockMenuAudio = () => {
    soundEngine.init();
    if (!settings.muted) {
      soundEngine.setMusicMode('menu');
    }
  };

  const level = activeWorld.player.level || 1;
  const xpPct = Math.max(8, Math.min(100, activeWorld.player.xp % 100 || 24));
  const splitStage = isLandscape || width >= 760;

  const menuButtons = [
    {
      id: 'continue',
      label: `CONTINUE (DAY ${activeWorld.meta.day})`,
      sublabel: activeWorld.meta.name,
      icon: Play,
      filledIcon: true,
      rightEmblem: <CottageEmblem />,
      classes:
        'bg-gradient-to-b from-[#34d354] via-[#22b83e] to-[#15803d] border-[#86efac] border-b-[#14532d] text-white shadow-[0_6px_18px_rgba(20,83,45,0.55)]',
      onClick: onContinue,
    },
    {
      id: 'new-game',
      label: 'NEW GAME',
      icon: PlusSquare,
      rightEmblem: <GrassBlockEmblem />,
      classes:
        'bg-gradient-to-b from-[#5b6472] via-[#47505e] to-[#303744] border-[#94a3b8] border-b-[#1e2430] text-white shadow-[0_5px_14px_rgba(15,23,42,0.45)]',
      onClick: onNewGame,
    },
    {
      id: 'multiplayer',
      label: 'MULTIPLAYER',
      icon: Users,
      rightEmblem: <EarthGlobeEmblem />,
      classes:
        'bg-gradient-to-b from-[#38bdf8] via-[#0ea5e9] to-[#0284c7] border-[#bae6fd] border-b-[#075985] text-white shadow-[0_5px_14px_rgba(7,89,133,0.45)]',
      onClick: onOpenMultiplayer,
    },
    {
      id: 'worlds',
      label: 'WORLDS',
      icon: Globe,
      rightEmblem: <TreasureMapEmblem />,
      classes:
        'bg-gradient-to-b from-[#fbbf24] via-[#f59e0b] to-[#d97706] border-[#fef08a] border-b-[#92400e] text-white shadow-[0_5px_14px_rgba(146,64,14,0.45)]',
      onClick: onOpenWorlds,
    },
    {
      id: 'how-to-play',
      label: 'HOW TO PLAY',
      icon: BookOpen,
      rightEmblem: <LightbulbEmblem />,
      classes:
        'bg-gradient-to-b from-[#3b82f6] via-[#2563eb] to-[#1d4ed8] border-[#93c5fd] border-b-[#1e3a8a] text-white shadow-[0_5px_14px_rgba(30,58,138,0.45)]',
      onClick: onOpenTutorial,
    },
    {
      id: 'settings',
      label: 'SETTINGS',
      icon: Settings,
      rightEmblem: <ToolsEmblem />,
      classes:
        'bg-gradient-to-b from-[#9333ea] via-[#7e22ce] to-[#6b21a8] border-[#d8b4fe] border-b-[#4c1d95] text-white shadow-[0_5px_14px_rgba(76,29,149,0.45)]',
      onClick: onOpenSettings,
    },
    {
      id: 'about',
      label: 'ABOUT SUSHLL DEV',
      icon: Info,
      rightEmblem: <GoldStarEmblem />,
      classes:
        'bg-gradient-to-b from-[#2dd4bf] via-[#0d9488] to-[#0f766e] border-[#99f6e4] border-b-[#134e4a] text-white shadow-[0_5px_14px_rgba(19,78,74,0.45)]',
      onClick: onOpenAbout,
    },
  ];

  return (
    <div
      onPointerDown={unlockMenuAudio}
      className="fixed inset-0 z-30 flex flex-col overflow-y-auto overflow-x-hidden select-none"
    >
      {/* Sunset Castle & Floating Portal Sky Island Voxel Backdrop */}
      <MenuWorldBackdrop />

      {/* Top Navigation Bar: Player Profile Frame (Left) + Rewards / Achievements / Settings / Exit (Right) */}
      <header className="relative z-20 flex items-center justify-between gap-2 px-2.5 pt-2.5 sm:px-5 sm:pt-3.5 shrink-0">
        {/* Left: Profile Frame + Google Sign-In */}
        <div className="flex items-center gap-2 min-w-0">
          <button
            type="button"
            onClick={() => {
              unlockMenuAudio();
              soundEngine.playUiClick();
              onOpenCharacter();
            }}
            title="Customize Hero & Profile"
            className="flex items-center gap-2 px-2 py-1.5 bg-[#0f172a]/92 hover:bg-[#16223b] border-2 border-[#94a3b8] rounded-lg shadow-lg cursor-pointer min-w-0"
          >
            {/* Voxel Head Portrait */}
            <div
              className="w-8 h-8 sm:w-9 sm:h-9 border-2 border-[#475569] rounded flex items-center justify-center shrink-0 relative overflow-hidden"
              style={{ backgroundColor: settings.character?.skinTone || skin.skinColor }}
            >
              <span
                className="absolute top-0 left-0 right-0 h-2.5"
                style={{ backgroundColor: settings.character?.hairColor || skin.hairColor }}
              />
              <span className="flex gap-1.5 mt-1">
                <span className="w-1.5 h-1.5 bg-[#0f172a]" />
                <span className="w-1.5 h-1.5 bg-[#0f172a]" />
              </span>
            </div>

            <div className="text-left min-w-0">
              <div className="flex items-center gap-1">
                <span className="font-pixel text-[10px] sm:text-xs text-white truncate max-w-[85px] sm:max-w-[130px]">
                  {settings.playerName}
                </span>
                <span className="text-[#facc15] text-[11px]" aria-hidden="true">
                  ♛
                </span>
              </div>
              <div className="flex items-center gap-1.5 mt-0.5">
                <span className="font-mono-num text-[10px] font-bold text-[#fde047]">
                  Lv.{level}
                </span>
                <div className="w-14 sm:w-20 h-2 bg-[#1e293b] border border-[#475569] rounded-sm overflow-hidden">
                  <div
                    className="h-full bg-gradient-to-r from-[#f59e0b] to-[#fde047]"
                    style={{ width: `${xpPct}%` }}
                  />
                </div>
              </div>
            </div>
          </button>

          {user ? (
            <div className="hidden md:flex items-center gap-1.5 px-2.5 py-1.5 bg-[#0f172a]/90 border border-[#38bdf8]/45 rounded-lg text-[11px] text-[#bae6fd] shadow">
              <span className="truncate max-w-[105px]">{user.displayName || user.email}</span>
              <button
                type="button"
                onClick={() => {
                  soundEngine.playUiClick();
                  void signOutGoogle();
                }}
                title="Sign Out Google"
                aria-label="Sign Out Google"
                className="text-slate-300 hover:text-rose-300 cursor-pointer"
              >
                <LogOut className="w-3.5 h-3.5" />
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => {
                soundEngine.playUiClick();
                void signInWithGoogle();
              }}
              disabled={signingIn}
              className="hidden sm:inline-flex items-center gap-1 px-2.5 py-1.5 bg-[#0284c7]/95 hover:bg-[#0ea5e9] border-2 border-[#bae6fd]/70 rounded-lg text-[11px] font-bold text-white shadow cursor-pointer"
            >
              <LogIn className="w-3.5 h-3.5 shrink-0" />
              <span>{signingIn ? 'Signing...' : 'Google'}</span>
            </button>
          )}
        </div>

        {/* Right: Rewards, Achievements, Settings, Exit + Audio Toggle */}
        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          <button
            type="button"
            onClick={() => {
              unlockMenuAudio();
              soundEngine.playUiClick();
              onOpenRewards();
            }}
            aria-label="Daily Rewards"
            className="relative flex flex-col items-center justify-center w-12 h-11 sm:w-14 sm:h-12 bg-[#0f172a]/92 hover:bg-[#1e293b] border-2 border-[#fbbf24]/75 rounded-lg text-white shadow-md cursor-pointer"
          >
            {dailyRewardReady && (
              <span className="absolute -top-1 -right-1 w-3 h-3 rounded-full bg-[#22c55e] border border-white animate-pulse" />
            )}
            <Gift className="w-4 h-4 sm:w-5 sm:h-5 text-[#f43f5e]" />
            <span className="text-[9px] font-bold tracking-tight text-slate-200 mt-0.5">
              Rewards
            </span>
          </button>

          <button
            type="button"
            onClick={() => {
              unlockMenuAudio();
              soundEngine.playUiClick();
              onOpenAchievements();
            }}
            aria-label="Achievements"
            className="flex flex-col items-center justify-center w-12 h-11 sm:w-16 sm:h-12 bg-[#0f172a]/92 hover:bg-[#1e293b] border-2 border-[#94a3b8]/75 rounded-lg text-white shadow-md cursor-pointer"
          >
            <Trophy className="w-4 h-4 sm:w-5 sm:h-5 text-[#facc15]" />
            <span className="text-[9px] font-bold tracking-tight text-slate-200 mt-0.5 truncate max-w-full px-0.5">
              Achieve
            </span>
          </button>

          <button
            type="button"
            onClick={() => {
              unlockMenuAudio();
              soundEngine.playUiClick();
              onOpenSettings();
            }}
            aria-label="Settings"
            className="flex flex-col items-center justify-center w-12 h-11 sm:w-14 sm:h-12 bg-[#0f172a]/92 hover:bg-[#1e293b] border-2 border-[#94a3b8]/75 rounded-lg text-white shadow-md cursor-pointer"
          >
            <Settings className="w-4 h-4 sm:w-5 sm:h-5 text-[#cbd5e1]" />
            <span className="text-[9px] font-bold tracking-tight text-slate-200 mt-0.5">
              Settings
            </span>
          </button>

          <button
            type="button"
            onClick={() => {
              unlockMenuAudio();
              soundEngine.playUiClick();
              onOpenExit();
            }}
            aria-label="Exit & Session"
            className="flex flex-col items-center justify-center w-11 h-11 sm:w-12 sm:h-12 bg-[#0f172a]/92 hover:bg-rose-950 border-2 border-[#f87171]/80 rounded-lg text-white shadow-md cursor-pointer"
          >
            <Power className="w-4 h-4 sm:w-5 sm:h-5 text-[#ef4444]" />
            <span className="text-[9px] font-bold tracking-tight text-rose-200 mt-0.5">
              Exit
            </span>
          </button>

          <button
            type="button"
            onClick={() => {
              soundEngine.init();
              onToggleMute();
            }}
            aria-label={settings.muted ? 'Unmute Audio' : 'Mute Audio'}
            title={settings.muted ? 'Unmute Audio' : 'Mute Audio'}
            className={`hidden sm:flex items-center justify-center w-10 h-12 border-2 rounded-lg text-white shadow-md cursor-pointer ${
              settings.muted
                ? 'bg-[#334155] border-[#64748b]'
                : 'bg-[#15803d] border-[#4ade80]'
            }`}
          >
            {settings.muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
          </button>
        </div>
      </header>

      {/* Main Content Container */}
      <main className="relative z-10 flex-1 flex flex-col items-center justify-center px-3 py-1.5 sm:py-3">
        {/* Crown + Carved Stone SUSHLL DEV + Wood Sign VERDANT BASTION */}
        <div
          className={`flex flex-col items-center text-center menu-title-float ${
            isCompactHeight ? 'mb-1.5 scale-90 origin-top' : 'mb-2 sm:mb-3'
          }`}
        >
          {/* Golden Crown Emblem */}
          <svg
            viewBox="0 0 64 28"
            className="w-12 h-6 sm:w-16 sm:h-7 -mb-1 drop-shadow-[0_3px_0_rgba(20,10,5,0.8)]"
            aria-hidden="true"
          >
            <polygon points="8,24 6,6 20,15 32,2 44,15 58,6 56,24" fill="#fbbf24" stroke="#78350f" strokeWidth="2.4" />
            <rect x="8" y="21" width="48" height="4" fill="#d97706" stroke="#78350f" strokeWidth="1.5" />
            <circle cx="32" cy="14" r="2.8" fill="#22d3ee" />
            <circle cx="18" cy="18" r="2.2" fill="#4ade80" />
            <circle cx="46" cy="18" r="2.2" fill="#4ade80" />
          </svg>

          {/* 3D Stone-Carved SUSHLL DEV */}
          <div className="font-pixel text-[26px] sm:text-4xl md:text-[46px] leading-none tracking-wider stone-title-3d uppercase">
            SUSHLL DEV
          </div>

          {/* Carved Wood Banner with Leaf Accents: VERDANT BASTION */}
          <div className="relative mt-1 px-4 sm:px-7 py-1 sm:py-1.5 bg-gradient-to-b from-[#9c5a25] via-[#7b4319] to-[#522a0d] border-2 border-[#2a1405] border-b-4 rounded-md shadow-[0_6px_14px_rgba(0,0,0,0.55)]">
            <span className="hidden sm:block absolute -left-3.5 top-1/2 -translate-y-1/2 w-5 h-5 rotate-[-24deg] bg-[#4ade80] border-2 border-[#14532d] rounded-tl-full rounded-br-full" />
            <span className="hidden sm:block absolute -right-3.5 top-1/2 -translate-y-1/2 w-5 h-5 rotate-[24deg] bg-[#4ade80] border-2 border-[#14532d] rounded-tr-full rounded-bl-full" />
            <h1 className="font-pixel text-base sm:text-2xl md:text-[28px] leading-none tracking-wide verdant-banner-text uppercase">
              VERDANT BASTION
            </h1>
          </div>

          {/* Dark Wood Pill Subtitle */}
          <div className="mt-1.5 px-3.5 py-0.5 bg-[#1e1b18]/90 border border-[#c4a46c]/55 rounded-full text-[10px] sm:text-xs font-bold text-[#fef3c7] tracking-wide shadow">
            ◆ Craft • Farm &amp; Survive in 3D Voxel World ◆
          </div>
        </div>

        {/* Hero + Wolf Pedestal & 7 Beveled Buttons */}
        <div
          className={`w-full max-w-4xl flex ${
            splitStage
              ? 'flex-row items-end justify-center gap-5 lg:gap-10'
              : 'flex-col items-center gap-2'
          }`}
        >
          {/* 3D Animated Hero + Wolf Companion Pedestal */}
          <div
            className={
              splitStage
                ? 'flex flex-col items-center shrink-0'
                : 'flex items-center justify-center shrink-0'
            }
          >
            <MenuCharacter3D
              skinId={settings.skinId}
              character={settings.character}
              className={
                splitStage
                  ? isCompactHeight
                    ? 'w-44 h-44'
                    : 'w-56 h-60 md:w-64 md:h-72'
                  : 'w-44 h-36'
              }
            />
          </div>

          {/* 7 Beveled 3D Menu Buttons + Install Button */}
          <nav
            aria-label="Main Menu"
            className={`w-full ${
              isCompactHeight
                ? 'max-w-[330px] grid grid-cols-2 gap-1.5'
                : 'max-w-[335px] sm:max-w-[375px] flex flex-col gap-1.5 sm:gap-2'
            }`}
          >
            {menuButtons.map((btn, idx) => {
              const Icon = btn.icon;
              return (
                <button
                  key={btn.id}
                  type="button"
                  onClick={() => {
                    unlockMenuAudio();
                    soundEngine.playUiClick();
                    btn.onClick();
                  }}
                  className={`group relative w-full ${
                    isCompactHeight ? 'min-h-[40px] px-2.5 py-1' : 'min-h-[45px] sm:min-h-[49px] px-3.5 py-1.5'
                  } ${
                    isCompactHeight && idx === 0 ? 'col-span-2' : ''
                  } flex items-center justify-between gap-2 border-2 border-b-[4px] rounded-xl font-pixel text-[11px] sm:text-sm tracking-wide transition-all duration-150 hover:-translate-y-0.5 hover:brightness-105 active:translate-y-0.5 active:border-b-2 cursor-pointer ${btn.classes}`}
                >
                  <Icon
                    className={`w-4 h-4 sm:w-5 sm:h-5 shrink-0 transition-transform duration-150 group-hover:scale-110 ${
                      btn.filledIcon ? 'fill-current' : ''
                    }`}
                  />
                  <div className="flex-1 flex flex-col items-center leading-tight min-w-0">
                    <span className="pixel-btn-shadow truncate max-w-full">{btn.label}</span>
                    {btn.sublabel && (
                      <span className="font-sans text-[10px] font-semibold text-emerald-50/95 truncate max-w-[200px]">
                        {btn.sublabel}
                      </span>
                    )}
                  </div>
                  <div className="shrink-0 flex items-center justify-center">
                    {btn.rightEmblem}
                  </div>
                </button>
              );
            })}

            <div
              className={`pt-0.5 flex justify-center ${
                isCompactHeight ? 'col-span-2' : ''
              }`}
            >
              <PWAInstallButton compact />
            </div>
          </nav>
        </div>
      </main>

      {/* Bottom Wooden Sign Planks (Desktop / Tablet / Tall Screens) */}
      <footer className="relative z-10 flex items-end justify-between gap-2 px-3 pb-2.5 sm:px-6 sm:pb-3.5 shrink-0 pointer-events-none">
        <div className="hidden sm:block px-3 py-1.5 bg-gradient-to-b from-[#8f5222] to-[#5a3011] border-2 border-[#2a1405] rounded shadow-md text-[11px] font-pixel text-[#fef3c7] leading-tight">
          Explore... Build... Survive...
        </div>

        <div className="mx-auto sm:mx-0 px-3 py-1.5 bg-gradient-to-b from-[#8f5222] to-[#5a3011] border-2 border-[#2a1405] rounded shadow-md text-[10px] sm:text-[11px] font-bold text-[#fef3c7] text-center">
          A 3D voxel survival sandbox by SUSHLL DEV
        </div>
      </footer>
    </div>
  );
};
