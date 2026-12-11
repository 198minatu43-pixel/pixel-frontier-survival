import React from 'react';
import { X, Pickaxe, Train, Users, Compass, BookOpen } from 'lucide-react';
import { soundEngine } from '../game/audio';

interface AboutModalProps {
  onReplayTutorial?: () => void;
  onClose: () => void;
}

export const AboutModal: React.FC<AboutModalProps> = ({ onReplayTutorial, onClose }) => {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-3 sm:p-6">
      <div className="w-full max-w-2xl max-h-[90vh] flex flex-col bg-[#151e27] border-2 border-[#c4a46c]/55 shadow-2xl">
        <div className="flex items-center justify-between px-5 py-4 border-b border-white/10 bg-[#10171e]">
          <div>
            <p className="text-[11px] uppercase tracking-[0.22em] text-[#fbbf24]">
              Studio &amp; Field Guide
            </p>
            <h2 className="font-pixel text-lg text-[#fef3c7]">About SUSHLL DEV</h2>
          </div>
          <button
            onClick={() => {
              soundEngine.playUiClick();
              onClose();
            }}
            aria-label="Close About"
            className="p-2 text-slate-300 hover:text-white hover:bg-white/10 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-5 sm:p-6 space-y-5 text-xs sm:text-sm text-slate-300 leading-relaxed">
          <p>
            <strong className="text-[#fef3c7]">Verdant Bastion 3D</strong> is an open-world voxel
            survival sandbox crafted by <strong className="text-[#fbbf24]">SUSHLL DEV</strong>.
            Explore procedural biomes, mine tiered ores with realistic block hardness, smelt ingots,
            enter furnished village homes, ride railways, and play co-op online with friends.
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="p-3.5 bg-[#10171d] border border-white/10 space-y-1.5">
              <div className="flex items-center gap-2 text-[#4ade80] font-semibold">
                <Pickaxe className="w-4 h-4" />
                Tiered Mining &amp; Repair
              </div>
              <p className="text-xs text-slate-400">
                Forge 6 tool tiers from Wood &amp; Stone up to Diamond &amp; Crystal. Watch 5-stage
                cracks and repair worn tools at your Crafting Bench.
              </p>
            </div>

            <div className="p-3.5 bg-[#10171d] border border-white/10 space-y-1.5">
              <div className="flex items-center gap-2 text-[#38bdf8] font-semibold">
                <Train className="w-4 h-4" />
                Minecart Railways
              </div>
              <p className="text-xs text-slate-400">
                Hop into the village minecart loop or craft straight, corner, slope, and powered
                booster rails to connect mines and outposts.
              </p>
            </div>

            <div className="p-3.5 bg-[#10171d] border border-white/10 space-y-1.5">
              <div className="flex items-center gap-2 text-[#fbbf24] font-semibold">
                <Compass className="w-4 h-4" />
                Village, Farming &amp; Homes
              </div>
              <p className="text-xs text-slate-400">
                Open house doors, climb ladders, sleep in Beds, roast meat on Campfires, plant
                Wheat &amp; Carrots, breed pasture animals, and trade at the Merchant Counter.
              </p>
            </div>

            <div className="p-3.5 bg-[#10171d] border border-white/10 space-y-1.5">
              <div className="flex items-center gap-2 text-[#a78bfa] font-semibold">
                <Users className="w-4 h-4" />
                Co-op Multiplayer
              </div>
              <p className="text-xs text-slate-400">
                Sign in with Google to host or join a 6-character Room Code. Friends spawn at
                side-by-side village homes and share block edits and minecarts live.
              </p>
            </div>
          </div>

          <div className="p-4 bg-[#10171d] border border-white/10 space-y-2">
            <h3 className="font-pixel text-xs text-[#fef3c7] uppercase tracking-wider">
              Controls Quick Reference
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-1.5 text-xs">
              <div><span className="text-white font-semibold">Click Canvas:</span> Lock Mouse Look</div>
              <div><span className="text-white font-semibold">WASD / Joystick:</span> Move</div>
              <div><span className="text-white font-semibold">Space:</span> Jump / Swim / Exit Cart</div>
              <div><span className="text-white font-semibold">Left Click / MINE:</span> Mine / Attack</div>
              <div><span className="text-white font-semibold">Right Click / E / USE:</span> Place / Open / Ride</div>
              <div><span className="text-white font-semibold">B / I / Tab:</span> Inventory, Armor &amp; Repair</div>
              <div><span className="text-white font-semibold">1 - 9 / Scroll:</span> Select Hotbar Slot</div>
              <div><span className="text-white font-semibold">V / Esc:</span> 1st/3rd Camera / Pause</div>
            </div>
          </div>

          {onReplayTutorial && (
            <button
              type="button"
              onClick={() => {
                soundEngine.playUiClick();
                onClose();
                onReplayTutorial();
              }}
              className="flex items-center justify-center gap-2 w-full py-2.5 bg-[#2d6a4f] hover:bg-[#388060] border border-[#52b788] text-xs font-semibold text-white cursor-pointer"
            >
              <BookOpen className="w-4 h-4" />
              Open Interactive Tutorial
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
