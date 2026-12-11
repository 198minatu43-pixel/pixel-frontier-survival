import React, { useState } from 'react';
import { X, Hammer, Flame } from 'lucide-react';
import { soundEngine } from '../game/audio';
import { CRAFT_RECIPES, ITEMS } from '../game/constants';
import { CraftRecipe, HudSummary } from '../game/types';

interface CraftingModalProps {
  hud: HudSummary;
  onCraft: (recipe: CraftRecipe) => void;
  onClose: () => void;
}

type CraftFilter = 'all' | 'cooking' | 'materials' | 'gear';

export const CraftingModal: React.FC<CraftingModalProps> = ({
  hud,
  onCraft,
  onClose,
}) => {
  const [filter, setFilter] = useState<CraftFilter>('all');

  const canCraft = (r: CraftRecipe) => {
    if (r.id === 'recipe_blade_iron' && hud.swordTier >= 3) return false;
    return r.ingredients.every((ing) => (hud.inventory[ing.itemId] || 0) >= ing.qty);
  };

  const recipes = CRAFT_RECIPES.filter((r) => filter === 'all' || r.category === filter);

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/75 backdrop-blur-xs p-3 sm:p-6">
      <div className="w-full max-w-2xl max-h-[88vh] flex flex-col bg-[#161f27] border-2 border-[#c4a46c]/60 shadow-2xl">
        <div className="flex items-center justify-between px-5 py-4 border-b border-white/10 bg-[#121920]">
          <div className="flex items-center gap-2.5">
            <Flame className="w-5 h-5 text-[#f97316]" />
            <div>
              <h2 className="font-pixel text-lg text-[#fef3c7]">
                Crafting Workshop &amp; Hearth
              </h2>
              <p className="text-xs text-slate-400">
                Cook rations, prepare animal feed, and forge stronger blades
              </p>
            </div>
          </div>
          <button
            onClick={() => {
              soundEngine.playUiClick();
              onClose();
            }}
            aria-label="Close Crafting"
            className="p-2 text-slate-300 hover:text-white hover:bg-white/10 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex items-center gap-2 px-5 py-2.5 border-b border-white/10 bg-[#10171d] overflow-x-auto">
          {[
            { id: 'all' as const, label: 'All Recipes' },
            { id: 'cooking' as const, label: 'Kitchen & Cooking' },
            { id: 'materials' as const, label: 'Farm Supplies' },
            { id: 'gear' as const, label: 'Blacksmith Forge' },
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => {
                soundEngine.playUiToggle();
                setFilter(tab.id);
              }}
              className={`px-3 py-1.5 text-xs font-semibold border whitespace-nowrap cursor-pointer ${
                filter === tab.id
                  ? 'bg-[#b45309] border-[#fbbf24] text-white'
                  : 'bg-[#161f27] border-white/10 text-slate-300 hover:border-white/25'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-3">
          {recipes.map((r) => {
            const ok = canCraft(r);
            const maxed = r.id === 'recipe_blade_iron' && hud.swordTier >= 3;
            return (
              <div
                key={r.id}
                className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3.5 bg-[#10171d] border border-white/10"
              >
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-semibold text-white">{r.name}</span>
                    {r.outputQty && r.outputQty > 1 && (
                      <span className="font-mono-num text-xs text-[#4ade80]">
                        x{r.outputQty}
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-slate-400">{r.description}</p>
                  <div className="flex flex-wrap items-center gap-3 pt-1 text-xs font-mono-num">
                    {r.ingredients.map((ing) => {
                      const have = hud.inventory[ing.itemId] || 0;
                      const enough = have >= ing.qty;
                      return (
                        <span
                          key={ing.itemId}
                          className={enough ? 'text-[#4ade80]' : 'text-rose-400'}
                        >
                          {ITEMS[ing.itemId].name}: {have}/{ing.qty}
                        </span>
                      );
                    })}
                  </div>
                </div>

                <button
                  disabled={!ok}
                  onClick={() => onCraft(r)}
                  className="inline-flex items-center justify-center gap-1.5 px-4 py-2 bg-[#b45309] hover:bg-[#d97706] disabled:opacity-40 disabled:cursor-not-allowed border border-[#fbbf24]/70 text-xs font-semibold text-white whitespace-nowrap cursor-pointer shrink-0"
                >
                  <Hammer className="w-3.5 h-3.5" />
                  {maxed ? 'Max Tier' : 'Craft'}
                </button>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
