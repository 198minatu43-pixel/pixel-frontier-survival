import React, { useState } from 'react';
import { ChevronLeft, ChevronRight, Sparkles, X } from 'lucide-react';
import { soundEngine } from '../game/audio';

export const TUTORIAL_STORAGE_KEY = 'sushll_tutorial_done_v1';

export function shouldShowTutorial(): boolean {
  try {
    return localStorage.getItem(TUTORIAL_STORAGE_KEY) !== '1';
  } catch {
    return false;
  }
}

export function markTutorialDone() {
  try {
    localStorage.setItem(TUTORIAL_STORAGE_KEY, '1');
  } catch {
    // Ignore storage restriction
  }
}

interface TutorialStep {
  title: string;
  subtitle: string;
  body: string;
  tips: string[];
  diagram: React.ReactNode;
}

const STEPS: TutorialStep[] = [
  {
    title: 'Move & Multi-Touch Controls',
    subtitle: 'Step 1 of 8 · Movement',
    body: 'Walk freely across the village and open world. On mobile touch screens, all controls work simultaneously—you can walk with the joystick while jumping, looking around, or mining.',
    tips: [
      'Desktop: W A S D to move · Shift to Sprint · Space to Jump',
      'Mobile: Hold left Joystick + tap Jump, Mine, or Use at the same time',
    ],
    diagram: (
      <svg viewBox="0 0 180 96" className="w-44 h-24 pixelated">
        <rect x="6" y="8" width="168" height="80" fill="#0f172a" stroke="#475569" strokeWidth="2" />
        <circle cx="48" cy="48" r="24" fill="#1e293b" stroke="#94a3b8" strokeWidth="2" />
        <circle cx="56" cy="40" r="10" fill="#fbbf24" />
        <circle cx="132" cy="36" r="13" fill="#b91c1c" stroke="#fca5a5" strokeWidth="2" />
        <text x="132" y="39" textAnchor="middle" fill="#fff" fontSize="7" fontWeight="bold">MINE</text>
        <rect x="114" y="58" width="38" height="18" rx="9" fill="#0369a1" stroke="#7dd3fc" strokeWidth="1.5" />
        <text x="133" y="70" textAnchor="middle" fill="#fff" fontSize="7" fontWeight="bold">JUMP</text>
      </svg>
    ),
  },
  {
    title: 'Camera & 1st / 3rd Person View',
    subtitle: 'Step 2 of 8 · Looking Around',
    body: 'Aim your crosshair carefully at blocks, doors, workstations, or creatures. Switch between 1st-person immersion and 3rd-person avatar camera anytime.',
    tips: [
      'Desktop: Click inside the scene to lock mouse · V toggles 1st/3rd view',
      'Mobile: Drag anywhere on the right half of the screen to look around',
    ],
    diagram: (
      <svg viewBox="0 0 180 96" className="w-44 h-24 pixelated">
        <rect x="6" y="8" width="168" height="80" fill="#0f172a" stroke="#475569" strokeWidth="2" />
        <line x1="90" y1="36" x2="90" y2="60" stroke="#f8fafc" strokeWidth="2" />
        <line x1="78" y1="48" x2="102" y2="48" stroke="#f8fafc" strokeWidth="2" />
        <rect x="34" y="30" width="24" height="36" fill="#2d6a4f" stroke="#86efac" strokeWidth="1.5" />
        <rect x="38" y="20" width="16" height="12" fill="#eab68b" />
        <path d="M126 30 L150 48 L126 66 Z" fill="#38bdf8" fillOpacity="0.3" stroke="#38bdf8" strokeWidth="1.5" />
      </svg>
    ),
  },
  {
    title: 'Block Hardness & Progressive Cracking',
    subtitle: 'Step 3 of 8 · Mining Mechanics',
    body: 'Every block has realistic health and resistance. Hold Left Click or MINE to fracture a block with deepening surface cracks until it pops into a physical 3D item drop. Using the wrong tool slows mining and forfeits rare ore drops!',
    tips: [
      'Pickaxe -> Stone & Ores · Axe -> Timber · Shovel -> Dirt, Sand & Gravel',
      'Watch the prompt under your crosshair if a higher-tier Pickaxe is needed',
    ],
    diagram: (
      <svg viewBox="0 0 180 96" className="w-44 h-24 pixelated">
        <rect x="6" y="8" width="168" height="80" fill="#0f172a" stroke="#475569" strokeWidth="2" />
        {[0, 1, 2, 3, 4].map((i) => (
          <g key={i} transform={`translate(${18 + i * 31}, 26)`}>
            <rect width="24" height="24" fill="#64748b" stroke="#94a3b8" strokeWidth="1.5" />
            {i >= 1 && <path d="M10 4 L14 14" stroke="#0f172a" strokeWidth="2" />}
            {i >= 2 && <path d="M5 10 L18 13" stroke="#0f172a" strokeWidth="2" />}
            {i >= 3 && <path d="M18 4 L6 20" stroke="#0f172a" strokeWidth="2" />}
            {i >= 4 && <path d="M4 5 L20 20" stroke="#0f172a" strokeWidth="2.5" />}
          </g>
        ))}
        <rect x="28" y="64" width="124" height="8" fill="#1e293b" stroke="#fbbf24" />
        <rect x="28" y="64" width="94" height="8" fill="#fbbf24" />
      </svg>
    ),
  },
  {
    title: '6-Tier Tools, Durability & Repair',
    subtitle: 'Step 4 of 8 · Progression',
    body: 'Upgrade tools through 6 material tiers: Wood -> Stone -> Iron -> Gold -> Diamond -> Crystal. Every strike wears durability; broken tools turn red until repaired.',
    tips: [
      'Diamond Pickaxe (Tier 5) is required to harvest Obsidian deep underground',
      'Open Craft (B) -> Repair tab, or drag two matching worn tools together!',
    ],
    diagram: (
      <svg viewBox="0 0 180 96" className="w-44 h-24 pixelated">
        <rect x="6" y="8" width="168" height="80" fill="#0f172a" stroke="#475569" strokeWidth="2" />
        {['#b47d49', '#94a3b8', '#e2e8f0', '#facc15', '#22d3ee', '#c084fc'].map((col, i) => (
          <g key={col} transform={`translate(${16 + i * 25}, 24)`}>
            <rect x="8" y="10" width="4" height="24" fill="#78350f" />
            <rect x="2" y="4" width="16" height="6" fill={col} />
            <rect x="1" y="46" width="18" height="4" fill="#1e293b" />
            <rect x="1" y="46" width={18 - i * 2} height="4" fill={i > 4 ? '#ef4444' : '#4ade80'} />
          </g>
        ))}
      </svg>
    ),
  },
  {
    title: 'Interactive Village Houses & Ladders',
    subtitle: 'Step 5 of 8 · Buildings & Shelter',
    body: 'Every cottage, smithy, and shop has functioning doors, clear glass windows, beds, chests, furnaces, and rooftop ladders. Open doors with E or USE and walk right inside!',
    tips: [
      'Interact with a Cozy Bed to sleep to dawn and set your respawn home',
      'Walk onto Timber Ladders and push Forward to climb up to lookout roofs',
    ],
    diagram: (
      <svg viewBox="0 0 180 96" className="w-44 h-24 pixelated">
        <rect x="6" y="8" width="168" height="80" fill="#0f172a" stroke="#475569" strokeWidth="2" />
        <polygon points="90,14 38,40 142,40" fill="#9a3b2c" />
        <rect x="46" y="40" width="88" height="40" fill="#b47d49" />
        <rect x="82" y="52" width="16" height="28" fill="#5c3a21" stroke="#fbbf24" />
        <rect x="56" y="48" width="16" height="14" fill="#bae6fd" stroke="#fff" />
        <rect x="110" y="48" width="16" height="14" fill="#bae6fd" stroke="#fff" />
      </svg>
    ),
  },
  {
    title: 'Crafting, Smelting & Village Store',
    subtitle: 'Step 6 of 8 · Economy & Gear',
    body: 'Use Crafting Benches to craft tools, armor (4 slots!), rails, and gear. Smelt raw iron/gold or cook raw meat in Furnaces or Campfires. Visit the Merchant Counter inside the Store to Buy & Sell.',
    tips: [
      'Press B (or Craft button) anytime for Inventory, Armor, Crafting & Store',
      'Tap Chests to stash extra blocks, and Furnaces to smelt ores with Coal',
    ],
    diagram: (
      <svg viewBox="0 0 180 96" className="w-44 h-24 pixelated">
        <rect x="6" y="8" width="168" height="80" fill="#0f172a" stroke="#475569" strokeWidth="2" />
        <rect x="24" y="28" width="32" height="32" fill="#8b5a2b" stroke="#fbbf24" strokeWidth="2" />
        <rect x="74" y="28" width="32" height="32" fill="#64748b" stroke="#f97316" strokeWidth="2" />
        <rect x="82" y="42" width="16" height="12" fill="#f97316" />
        <rect x="124" y="28" width="32" height="32" fill="#b91c1c" stroke="#fde047" strokeWidth="2" />
        <circle cx="140" cy="44" r="6" fill="#fde047" />
      </svg>
    ),
  },
  {
    title: 'Farming, Campfires & Animal Pasture',
    subtitle: 'Step 7 of 8 · Survival Homestead',
    body: 'Prepare irrigated soil plots inside the village farm, fish in rivers with an Angler Rod, roast raw meat or fish on Campfires, and feed Animal Fodder to cows, sheep, pigs & chickens.',
    tips: [
      'Hold Hoe + Use (E) on Grass/Dirt to till soil, then plant Seeds or Carrots',
      'Feed Fodder to two nearby animals of the same kind to breed a baby!',
    ],
    diagram: (
      <svg viewBox="0 0 180 96" className="w-44 h-24 pixelated">
        <rect x="6" y="8" width="168" height="80" fill="#0f172a" stroke="#475569" strokeWidth="2" />
        <rect x="20" y="54" width="60" height="20" fill="#5c3a21" />
        <rect x="26" y="40" width="8" height="14" fill="#facc15" />
        <rect x="42" y="40" width="8" height="14" fill="#4ade80" />
        <rect x="58" y="42" width="8" height="12" fill="#f97316" />
        <rect x="110" y="44" width="32" height="22" fill="#f8fafc" stroke="#1e293b" />
        <rect x="104" y="48" width="10" height="10" fill="#475569" />
      </svg>
    ),
  },
  {
    title: 'Multiplayer Co-Op & Live Mini-Map',
    subtitle: 'Step 8 of 8 · Explore Together',
    body: 'Track your position, friends, animals, and night monsters on the top-right Mini-Map. Click the map to place custom Waypoint pins or host an online room with your 6-character Room Code!',
    tips: [
      'Multiplayer friends join your shared world with side-by-side home plots',
      'You can replay this guide anytime from Pause or Settings!',
    ],
    diagram: (
      <svg viewBox="0 0 180 96" className="w-44 h-24 pixelated">
        <rect x="6" y="8" width="168" height="80" fill="#0f172a" stroke="#475569" strokeWidth="2" />
        <rect x="28" y="20" width="52" height="52" fill="#2d6a4f" stroke="#c4a46c" strokeWidth="2" />
        <polygon points="54,36 48,52 60,52" fill="#4ade80" />
        <circle cx="64" cy="34" r="4" fill="#38bdf8" />
        <polygon points="39,28 43,32 39,36 35,32" fill="#f43f5e" />
        <rect x="96" y="28" width="62" height="20" fill="#17212b" stroke="#38bdf8" />
        <text x="127" y="41" textAnchor="middle" fill="#7dd3fc" fontSize="9" fontWeight="bold">ROOM ID</text>
        <text x="127" y="64" textAnchor="middle" fill="#fde047" fontSize="8">CO-OP READY</text>
      </svg>
    ),
  },
];

interface TutorialOverlay3DProps {
  onClose: () => void;
}

export const TutorialOverlay3D: React.FC<TutorialOverlay3DProps> = ({ onClose }) => {
  const [stepIndex, setStepIndex] = useState(0);
  const step = STEPS[stepIndex];
  const isLast = stepIndex === STEPS.length - 1;

  const finish = () => {
    markTutorialDone();
    soundEngine.playTapStart();
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/82 p-3 sm:p-6">
      <div className="w-full max-w-xl bg-[#151e27] border-2 border-[#c4a46c]/65 shadow-2xl flex flex-col">
        {/* Top Bar */}
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-white/10 bg-[#10171e]">
          <div className="flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-[#fbbf24]" />
            <span className="text-[11px] uppercase tracking-[0.18em] text-[#fbbf24] font-semibold">
              {step.subtitle}
            </span>
          </div>
          <button
            type="button"
            onClick={() => {
              markTutorialDone();
              soundEngine.playUiClick();
              onClose();
            }}
            className="inline-flex items-center gap-1 px-2.5 py-1 text-xs text-slate-300 hover:text-white hover:bg-white/10 cursor-pointer"
          >
            <span>Skip Tutorial</span>
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="p-5 sm:p-6 space-y-4">
          <div className="flex flex-col sm:flex-row items-center gap-4">
            <div className="shrink-0 p-2 bg-[#0b1016] border border-white/15">
              {step.diagram}
            </div>
            <div className="space-y-2 text-center sm:text-left">
              <h2 className="font-pixel text-lg sm:text-xl text-[#fef3c7]">{step.title}</h2>
              <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">{step.body}</p>
            </div>
          </div>

          <div className="p-3 bg-[#10171d] border border-[#4ade80]/25 space-y-1.5">
            {step.tips.map((tip) => (
              <div key={tip} className="text-xs text-[#bbf7d0] flex items-start gap-2">
                <span className="text-[#fbbf24] font-bold">▸</span>
                <span>{tip}</span>
              </div>
            ))}
          </div>

          {/* Step Dots */}
          <div className="flex items-center justify-center gap-1.5 pt-1">
            {STEPS.map((s, idx) => (
              <button
                key={s.title}
                type="button"
                onClick={() => {
                  soundEngine.playUiToggle();
                  setStepIndex(idx);
                }}
                aria-label={`Jump to step ${idx + 1}`}
                className={`h-2 transition-all cursor-pointer ${
                  idx === stepIndex ? 'w-6 bg-[#fbbf24]' : 'w-2 bg-white/25 hover:bg-white/45'
                }`}
              />
            ))}
          </div>
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between px-5 py-3.5 border-t border-white/10 bg-[#10171e]">
          <button
            type="button"
            disabled={stepIndex === 0}
            onClick={() => {
              soundEngine.playUiToggle();
              setStepIndex((i) => Math.max(0, i - 1));
            }}
            className="inline-flex items-center gap-1 px-3.5 py-2 bg-[#1a2530] hover:bg-[#243442] disabled:opacity-35 border border-white/15 text-xs font-semibold text-slate-200 cursor-pointer"
          >
            <ChevronLeft className="w-4 h-4" /> Back
          </button>

          <button
            type="button"
            onClick={() => {
              if (isLast) {
                finish();
              } else {
                soundEngine.playUiToggle();
                setStepIndex((i) => i + 1);
              }
            }}
            className="inline-flex items-center gap-1.5 px-5 py-2 bg-[#2d6a4f] hover:bg-[#388060] border border-[#52b788] text-xs sm:text-sm font-semibold text-white cursor-pointer"
          >
            <span>{isLast ? 'Start Exploring!' : 'Next Tip'}</span>
            {!isLast && <ChevronRight className="w-4 h-4" />}
          </button>
        </div>
      </div>
    </div>
  );
};
