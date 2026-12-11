import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  X,
  Hammer,
  Package,
  Flame,
  ShoppingBag,
  Coins,
  Shield,
  Utensils,
  Wrench,
  ArrowUpDown,
  Scissors,
  Trash2,
  Search,
  ArrowRight,
  CheckCircle2,
  ArrowRightLeft,
  Grid2x2,
  Grid3x3,
  RotateCcw,
  Sparkles,
  BookOpen,
  Blocks,
} from 'lucide-react';
import { soundEngine } from '../game/audio';
import { ITEMS3D, TIER_NAMES } from '../game/voxel/blocks';
import {
  CRAFTING_RECIPES_3D,
  CraftCategory3D,
  CraftRecipe3D,
  getRecipeCompactPattern,
  getRecipePatternGrid,
  is2x2Recipe,
  matchCraftingGrid,
  REPAIR_COSTS_3D,
  SELLABLE_ITEMS_3D,
  SHOP_CATALOG_3D,
} from '../game/voxel/recipes3d';
import {
  ArmorSlotKind,
  CharacterCustomization,
  ChestData,
  FurnaceData,
  HudSnapshot3D,
  InventorySlot,
  ItemKey,
  PlayerSkinId,
} from '../game/voxel/types3d';
import { ItemSwatch3D } from './ItemSwatch3D';
import { SkinPreview3D } from './SkinPreview3D';

export type WorkstationTab = 'inventory' | 'crafting' | 'chest' | 'furnace' | 'shop';

type ContainerArea = 'hotbar' | 'backpack' | 'chest';

interface CraftGridCell {
  itemId: ItemKey;
  count: number;
}

interface VoxelWorkstationModalProps {
  initialTab: WorkstationTab;
  hud: HudSnapshot3D;
  skinId: PlayerSkinId;
  character?: CharacterCustomization;
  activeChest: ChestData | null;
  activeFurnace: FurnaceData | null;
  getItemCount: (itemId: ItemKey) => number;
  onSwapSlots: (
    fromArea: 'hotbar' | 'backpack',
    fromIdx: number,
    toArea: 'hotbar' | 'backpack',
    toIdx: number
  ) => void;
  onMergeRepairToolSlots: (
    areaA: 'hotbar' | 'backpack',
    idxA: number,
    areaB: 'hotbar' | 'backpack',
    idxB: number
  ) => boolean;
  onRepairToolSlot: (area: 'hotbar' | 'backpack', idx: number) => boolean;
  onEquipArmor: (area: 'hotbar' | 'backpack', idx: number) => void;
  onUnequipArmorSlot: (slotKind: ArmorSlotKind) => void;
  onEquipOffhand: (area: 'hotbar' | 'backpack', idx: number) => void;
  onUnequipOffhand: () => void;
  onDropSlot: (area: 'hotbar' | 'backpack', idx: number) => void;
  onSplitSlot: (area: 'hotbar' | 'backpack', idx: number) => void;
  onSortBackpack: () => void;
  onCraft: (recipe: CraftRecipe3D) => void;
  onTakeOneFromSlot: (area: 'hotbar' | 'backpack', idx: number) => ItemKey | null;
  onConsumeOneForGrid: (itemId: ItemKey) => boolean;
  onReturnCraftItems: (items: { itemId: ItemKey; count: number }[]) => void;
  onClaimGridCraft: (outputItem: ItemKey, outputQty: number, recipeName: string) => void;
  onStoreInChest: (chestKey: string, area: 'hotbar' | 'backpack', idx: number) => void;
  onTakeFromChest: (chestKey: string, chestIdx: number) => void;
  onSwapOrMergeChest?: (
    chestKey: string,
    fromKind: ContainerArea,
    fromIdx: number,
    toKind: ContainerArea,
    toIdx: number
  ) => void;
  onSplitChestSlot?: (chestKey: string, kind: ContainerArea, idx: number) => void;
  onSortChest?: (chestKey: string) => void;
  onLoadFurnace: (
    furnaceKey: string,
    role: 'input' | 'fuel',
    area: 'hotbar' | 'backpack',
    idx: number
  ) => void;
  onCollectFurnace: (furnaceKey: string, role: 'input' | 'fuel' | 'output') => void;
  onRefreshFurnace?: (furnaceKey: string) => FurnaceData | null;
  onBuyItem: (itemId: ItemKey, qty: number) => void;
  onSellItem: (itemId: ItemKey, qty: number) => void;
  onClose: () => void;
}

const ARMOR_SLOTS_UI: { kind: ArmorSlotKind; label: string }[] = [
  { kind: 'helmet', label: 'Head' },
  { kind: 'chest', label: 'Chest' },
  { kind: 'legs', label: 'Legs' },
  { kind: 'boots', label: 'Boots' },
];

function getSlotDurability(slot: InventorySlot | null) {
  if (!slot) return null;
  const def = ITEMS3D[slot.itemId];
  const max = slot.maxDurability ?? def?.maxDurability;
  if (!max) return null;
  const cur = slot.durability ?? max;
  const pct = Math.max(0, Math.min(100, Math.round((cur / max) * 100)));
  const broken = cur <= 0;
  const colorClass = broken
    ? 'bg-rose-600'
    : pct > 55
      ? 'bg-emerald-400'
      : pct > 22
        ? 'bg-amber-400'
        : 'bg-rose-500';
  return { cur, max, pct, broken, colorClass };
}

export const VoxelWorkstationModal: React.FC<VoxelWorkstationModalProps> = ({
  initialTab,
  hud,
  skinId,
  character,
  activeChest,
  activeFurnace,
  getItemCount,
  onSwapSlots,
  onMergeRepairToolSlots,
  onRepairToolSlot,
  onEquipArmor,
  onUnequipArmorSlot,
  onEquipOffhand,
  onUnequipOffhand,
  onDropSlot,
  onSplitSlot,
  onSortBackpack,
  onCraft,
  onTakeOneFromSlot,
  onConsumeOneForGrid,
  onReturnCraftItems,
  onClaimGridCraft,
  onStoreInChest,
  onTakeFromChest,
  onSwapOrMergeChest,
  onSplitChestSlot,
  onSortChest,
  onLoadFurnace,
  onCollectFurnace,
  onRefreshFurnace,
  onBuyItem,
  onSellItem,
  onClose,
}) => {
  const [tab, setTab] = useState<WorkstationTab>(initialTab);
  const [craftCat, setCraftCat] = useState<CraftCategory3D | 'all'>('all');
  const [recipeSearch, setRecipeSearch] = useState('');
  const [craftableOnly, setCraftableOnly] = useState(false);
  const [activeRecipeId, setActiveRecipeId] = useState<string>(CRAFTING_RECIPES_3D[0]?.id || 'planks');

  const gridSize: 2 | 3 = tab === 'crafting' ? 3 : 2;
  const [craftGrid, setCraftGrid] = useState<(CraftGridCell | null)[]>(() =>
    new Array(initialTab === 'crafting' ? 9 : 4).fill(null)
  );
  const craftGridRef = useRef(craftGrid);
  craftGridRef.current = craftGrid;
  const onReturnCraftItemsRef = useRef(onReturnCraftItems);
  onReturnCraftItemsRef.current = onReturnCraftItems;

  const [selectedSlot, setSelectedSlot] = useState<{
    area: ContainerArea;
    idx: number;
  } | null>(null);
  const [dragOrigin, setDragOrigin] = useState<{
    area: ContainerArea;
    idx: number;
  } | null>(null);

  const [furnaceTarget, setFurnaceTarget] = useState<'input' | 'fuel'>('input');
  const [furnaceLive, setFurnaceLive] = useState<FurnaceData | null>(activeFurnace);
  const [shopMode, setShopMode] = useState<'buy' | 'sell'>('buy');

  const flushCraftGrid = useCallback((nextLen?: number) => {
    const cur = craftGridRef.current;
    const toReturn: { itemId: ItemKey; count: number }[] = [];
    for (const c of cur) {
      if (c && c.count > 0) toReturn.push({ itemId: c.itemId, count: c.count });
    }
    if (toReturn.length > 0) {
      onReturnCraftItemsRef.current(toReturn);
    }
    const len = nextLen ?? cur.length;
    setCraftGrid(new Array(len).fill(null));
  }, []);

  useEffect(() => {
    flushCraftGrid(initialTab === 'crafting' ? 9 : 4);
    setTab(initialTab);
    setSelectedSlot(null);
    setDragOrigin(null);
  }, [initialTab, flushCraftGrid]);

  // Lossless return if modal closes via Escape or external state change
  useEffect(() => {
    return () => {
      const cur = craftGridRef.current;
      const toReturn: { itemId: ItemKey; count: number }[] = [];
      for (const c of cur) {
        if (c && c.count > 0) toReturn.push({ itemId: c.itemId, count: c.count });
      }
      if (toReturn.length > 0) {
        onReturnCraftItemsRef.current(toReturn);
      }
    };
  }, []);

  useEffect(() => {
    setFurnaceLive(activeFurnace);
  }, [activeFurnace]);

  useEffect(() => {
    if (tab !== 'furnace' || !activeFurnace || !onRefreshFurnace) return;
    const t = window.setInterval(() => {
      const next = onRefreshFurnace(activeFurnace.key);
      if (next) setFurnaceLive(next);
    }, 250);
    return () => window.clearInterval(t);
  }, [tab, activeFurnace, onRefreshFurnace]);

  const getSlotAt = (area: ContainerArea, idx: number): InventorySlot | null => {
    if (area === 'hotbar') return hud.hotbar[idx] || null;
    if (area === 'backpack') return hud.backpack[idx] || null;
    return activeChest?.slots[idx] || null;
  };

  const transferBetweenAreas = (
    fromArea: ContainerArea,
    fromIdx: number,
    toArea: ContainerArea,
    toIdx: number
  ) => {
    if (fromArea === toArea && fromIdx === toIdx) return;

    if ((fromArea === 'chest' || toArea === 'chest') && activeChest) {
      if (onSwapOrMergeChest) {
        onSwapOrMergeChest(activeChest.key, fromArea, fromIdx, toArea, toIdx);
      } else if (fromArea === 'chest') {
        onTakeFromChest(activeChest.key, fromIdx);
      } else {
        onStoreInChest(activeChest.key, fromArea, fromIdx);
      }
      return;
    }

    if (fromArea !== 'chest' && toArea !== 'chest') {
      const src = getSlotAt(fromArea, fromIdx);
      const dst = getSlotAt(toArea, toIdx);
      if (src && dst && src.itemId === dst.itemId && ITEMS3D[src.itemId].maxDurability) {
        const merged = onMergeRepairToolSlots(toArea, toIdx, fromArea, fromIdx);
        if (merged) return;
      }
      onSwapSlots(fromArea, fromIdx, toArea, toIdx);
    }
  };

  const handleContainerSlotClick = (area: ContainerArea, idx: number) => {
    const slot = getSlotAt(area, idx);

    if (tab === 'furnace' && activeFurnace && area !== 'chest') {
      if (slot) {
        onLoadFurnace(activeFurnace.key, furnaceTarget, area, idx);
        if (onRefreshFurnace) {
          const next = onRefreshFurnace(activeFurnace.key);
          if (next) setFurnaceLive(next);
        }
      }
      return;
    }

    if (!selectedSlot) {
      if (slot) {
        soundEngine.playUiToggle();
        setSelectedSlot({ area, idx });
      }
      return;
    }

    if (selectedSlot.area === area && selectedSlot.idx === idx) {
      if (tab === 'chest' && activeChest) {
        if (area === 'chest') {
          onTakeFromChest(activeChest.key, idx);
        } else {
          onStoreInChest(activeChest.key, area, idx);
        }
      } else if (area !== 'chest' && slot && ITEMS3D[slot.itemId].armorDefense) {
        onEquipArmor(area, idx);
      }
      setSelectedSlot(null);
      return;
    }

    soundEngine.playUiToggle();
    transferBetweenAreas(selectedSlot.area, selectedSlot.idx, area, idx);
    setSelectedSlot(null);
  };

  const renderSlotCell = (
    slot: InventorySlot | null,
    area: ContainerArea,
    idx: number,
    options?: { isHotbar?: boolean; large?: boolean }
  ) => {
    const isHotbar = Boolean(options?.isHotbar);
    const isSel = selectedSlot?.area === area && selectedSlot.idx === idx;
    const def = slot ? ITEMS3D[slot.itemId] : null;
    const dur = getSlotDurability(slot);
    const dndAllowed = tab === 'inventory' || tab === 'crafting' || tab === 'chest';
    const sizeCls = options?.large ? 'w-11 h-11 sm:w-12 sm:h-12' : 'w-10 h-10 sm:w-11 sm:h-11';

    return (
      <button
        key={`${area}_${idx}`}
        type="button"
        draggable={Boolean(slot && dndAllowed)}
        onDragStart={(e) => {
          if (!dndAllowed) return;
          setDragOrigin({ area, idx });
          e.dataTransfer.setData('text/plain', `${area}:${idx}`);
        }}
        onDragOver={(e) => {
          if (dndAllowed) e.preventDefault();
        }}
        onDrop={(e) => {
          if (!dndAllowed || !dragOrigin) return;
          e.preventDefault();
          soundEngine.playUiToggle();
          transferBetweenAreas(dragOrigin.area, dragOrigin.idx, area, idx);
          setDragOrigin(null);
          setSelectedSlot(null);
        }}
        title={
          def
            ? `${def.name}${dur ? ` (${dur.cur}/${dur.max})` : ` x${slot?.count}`}`
            : 'Empty'
        }
        onClick={() => handleContainerSlotClick(area, idx)}
        className={`relative ${sizeCls} flex items-center justify-center border shadow-[inset_1px_1px_0_rgba(0,0,0,0.65),inset_-1px_-1px_0_rgba(255,255,255,0.06)] transition-colors cursor-pointer ${
          isSel
            ? 'bg-[#2d6a4f]/65 border-[#fbbf24] ring-1 ring-[#fbbf24]/70'
            : dur?.broken
              ? 'bg-rose-950/60 border-rose-500/70'
              : isHotbar
                ? 'bg-[#17212b] border-[#c4a46c]/45 hover:border-white/60'
                : area === 'chest'
                  ? 'bg-[#19222c] border-[#c4a46c]/30 hover:border-[#fbbf24]'
                  : 'bg-[#10171e] border-white/15 hover:border-white/45'
        }`}
      >
        {slot ? (
          <>
            <ItemSwatch3D itemId={slot.itemId} size={options?.large ? 28 : 26} />
            {slot.count > 1 && (
              <span className="absolute bottom-0.5 right-1 text-[10px] font-mono-num font-bold text-white drop-shadow-[0_1px_1px_#000]">
                {slot.count}
              </span>
            )}
            {dur && (
              <>
                {dur.broken && (
                  <span className="absolute top-0 right-0.5 text-[9px] font-bold text-rose-400">
                    ✕
                  </span>
                )}
                <div className="absolute bottom-0.5 left-1 right-1 h-1 bg-black/85">
                  <div className={`h-full ${dur.colorClass}`} style={{ width: `${dur.pct}%` }} />
                </div>
              </>
            )}
          </>
        ) : (
          isHotbar && (
            <span className="text-[10px] text-slate-600 font-mono-num">{idx + 1}</span>
          )
        )}
      </button>
    );
  };

  const inspectedSlot = selectedSlot ? getSlotAt(selectedSlot.area, selectedSlot.idx) : null;
  const inspectedDef = inspectedSlot ? ITEMS3D[inspectedSlot.itemId] : null;
  const inspectedDur = getSlotDurability(inspectedSlot);
  const inspectedRepairCost = inspectedSlot ? REPAIR_COSTS_3D[inspectedSlot.itemId] : undefined;

  const heldSlot = hud.hotbar[hud.selectedHotbar] || null;
  const heldDef = heldSlot ? ITEMS3D[heldSlot.itemId] : null;
  const heldAtk = heldDef?.weaponDamage || 5;

  const damagedToolEntries: { area: 'hotbar' | 'backpack'; idx: number; slot: InventorySlot }[] = [];
  if (craftCat === 'repair') {
    hud.hotbar.forEach((s, idx) => {
      const d = getSlotDurability(s);
      if (s && d && d.cur < d.max) damagedToolEntries.push({ area: 'hotbar', idx, slot: s });
    });
    hud.backpack.forEach((s, idx) => {
      const d = getSlotDurability(s);
      if (s && d && d.cur < d.max) damagedToolEntries.push({ area: 'backpack', idx, slot: s });
    });
  }

  const filteredRecipes = useMemo(() => {
    const q = recipeSearch.trim().toLowerCase();
    return CRAFTING_RECIPES_3D.filter((r) => {
      if (craftCat !== 'all' && craftCat !== 'repair' && r.category !== craftCat) return false;
      if (q) {
        const outName = ITEMS3D[r.outputItem]?.name?.toLowerCase() || '';
        if (!r.name.toLowerCase().includes(q) && !outName.includes(q)) return false;
      }
      if (craftableOnly && hud.mode !== 'creative') {
        const ok = r.ingredients.every((ing) => getItemCount(ing.itemId) >= ing.qty);
        if (!ok) return false;
      }
      return true;
    });
  }, [craftCat, recipeSearch, craftableOnly, hud.mode, getItemCount]);

  const activeRecipe = useMemo(() => {
    return (
      CRAFTING_RECIPES_3D.find((r) => r.id === activeRecipeId) ||
      filteredRecipes[0] ||
      CRAFTING_RECIPES_3D[0]
    );
  }, [activeRecipeId, filteredRecipes]);

  const activePattern: (ItemKey | null)[] = useMemo(() => {
    return activeRecipe ? getRecipePatternGrid(activeRecipe) : new Array(9).fill(null);
  }, [activeRecipe]);

  const matchedGridRecipe = useMemo(() => {
    return matchCraftingGrid(
      craftGrid.map((c) => c?.itemId || null),
      gridSize
    );
  }, [craftGrid, gridSize]);

  const handleCraftCellClick = (cellIdx: number) => {
    const existing = craftGrid[cellIdx];

    if (selectedSlot && selectedSlot.area !== 'chest') {
      const srcSlot = getSlotAt(selectedSlot.area, selectedSlot.idx);
      if (srcSlot) {
        if (
          !existing ||
          (existing.itemId === srcSlot.itemId &&
            existing.count < (ITEMS3D[srcSlot.itemId]?.stackSize || 64))
        ) {
          const taken = onTakeOneFromSlot(selectedSlot.area, selectedSlot.idx);
          if (taken) {
            soundEngine.playUiToggle();
            setCraftGrid((prev) => {
              const next = [...prev];
              const cur = next[cellIdx];
              next[cellIdx] = cur
                ? { itemId: taken, count: cur.count + 1 }
                : { itemId: taken, count: 1 };
              return next;
            });
            if (srcSlot.count <= 1) setSelectedSlot(null);
          }
          return;
        } else {
          // Swap existing cell items out, place 1 new item
          const taken = onTakeOneFromSlot(selectedSlot.area, selectedSlot.idx);
          if (taken) {
            onReturnCraftItems([{ itemId: existing.itemId, count: existing.count }]);
            soundEngine.playUiToggle();
            setCraftGrid((prev) => {
              const next = [...prev];
              next[cellIdx] = { itemId: taken, count: 1 };
              return next;
            });
            if (srcSlot.count <= 1) setSelectedSlot(null);
          }
          return;
        }
      }
    }

    if (existing) {
      soundEngine.playUiClick();
      onReturnCraftItems([{ itemId: existing.itemId, count: existing.count }]);
      setCraftGrid((prev) => {
        const next = [...prev];
        next[cellIdx] = null;
        return next;
      });
    }
  };

  const handleClaimGridOutput = () => {
    if (!matchedGridRecipe) return;
    onClaimGridCraft(
      matchedGridRecipe.outputItem,
      matchedGridRecipe.outputQty,
      matchedGridRecipe.name
    );
    setCraftGrid((prev) =>
      prev.map((c) => {
        if (!c) return null;
        return c.count > 1 ? { itemId: c.itemId, count: c.count - 1 } : null;
      })
    );
  };

  const handleAutoFillRecipe = (recipe: CraftRecipe3D) => {
    const pattern =
      gridSize === 2 ? getRecipeCompactPattern(recipe) : getRecipePatternGrid(recipe);
    if (!pattern) return;
    flushCraftGrid(gridSize * gridSize);

    const nextGrid: (CraftGridCell | null)[] = new Array(gridSize * gridSize).fill(null);
    let filledAny = false;
    for (let i = 0; i < pattern.length; i++) {
      const needId = pattern[i];
      if (!needId) continue;
      if (onConsumeOneForGrid(needId)) {
        nextGrid[i] = { itemId: needId, count: 1 };
        filledAny = true;
      }
    }
    if (filledAny) {
      soundEngine.playUiToggle();
      setCraftGrid(nextGrid);
    }
  };

  const activeRecipeAffordable = activeRecipe
    ? hud.mode === 'creative' ||
      activeRecipe.ingredients.every((ing) => getItemCount(ing.itemId) >= ing.qty)
    : false;

  const activeRecipeRequiresBench = activeRecipe
    ? tab === 'inventory' && !is2x2Recipe(activeRecipe)
    : false;

  const activeRecipeCanCraftHere = activeRecipeAffordable && !activeRecipeRequiresBench;

  // Strict modal separation: Shop ONLY appears when interacting with a Shop Counter
  const availableTabs = [
    {
      id: 'inventory' as const,
      label: 'Inventory & 2x2 Craft',
      icon: Grid2x2,
      show: initialTab === 'inventory',
    },
    {
      id: 'crafting' as const,
      label: '3x3 Crafting Table',
      icon: Grid3x3,
      show: initialTab === 'crafting',
    },
    {
      id: 'chest' as const,
      label: 'Storage Chest',
      icon: Package,
      show: initialTab === 'chest' && Boolean(activeChest),
    },
    {
      id: 'furnace' as const,
      label: 'Smelting Furnace',
      icon: Flame,
      show: initialTab === 'furnace' && Boolean(activeFurnace),
    },
    {
      id: 'shop' as const,
      label: 'Village Store',
      icon: ShoppingBag,
      show: initialTab === 'shop',
    },
  ].filter((t) => t.show);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/82 p-1.5 sm:p-4">
      <div className="w-full max-w-5xl max-h-[95vh] flex flex-col bg-[#151e27] border-2 border-[#c4a46c]/60 shadow-2xl">
        {/* Top Bar */}
        <div className="flex flex-wrap items-center justify-between gap-1.5 px-3 sm:px-5 py-2 sm:py-2.5 border-b border-white/10 bg-[#10171e]">
          <div className="flex items-center gap-2 overflow-x-auto">
            {availableTabs.map((t) => {
              const Icon = t.icon;
              return (
                <div
                  key={t.id}
                  className="flex items-center gap-2 px-3 py-1.5 bg-[#2d6a4f] border border-[#4ade80] text-xs sm:text-sm font-semibold text-white whitespace-nowrap"
                >
                  <Icon className="w-4 h-4" />
                  <span>{t.label}</span>
                </div>
              );
            })}
          </div>

          <div className="flex items-center gap-2 sm:gap-3 ml-auto">
            <div className="flex items-center gap-1.5 px-2.5 py-1 bg-[#0e141a] border border-[#fbbf24]/40 text-xs font-mono-num text-[#fde047]">
              <Coins className="w-3.5 h-3.5 text-[#fbbf24]" />
              <span>{hud.coins}c</span>
            </div>
            <button
              onClick={() => {
                soundEngine.playUiClick();
                flushCraftGrid();
                onClose();
              }}
              aria-label="Close Workstation"
              className="p-1.5 sm:p-2 text-slate-300 hover:text-white hover:bg-white/10 cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-3 sm:p-4 space-y-4">
          {(tab === 'inventory' || tab === 'crafting') && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
              {/* Left Column: Avatar + Armor + Stats Inspector + Backpack + Hotbar */}
              <div className="lg:col-span-6 space-y-3">
                <div className="flex flex-col sm:flex-row items-center gap-3 p-3 bg-[#10171d] border border-white/10">
                  <SkinPreview3D skinId={skinId} character={character} className="w-20 h-24 shrink-0" />

                  <div className="flex-1 w-full space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-pixel text-xs text-[#fef3c7]">Equipment</span>
                      <div className="flex items-center gap-2 text-[11px] font-mono-num">
                        <span className="px-1.5 py-0.5 bg-[#0c141d] border border-sky-400/35 text-sky-300">
                          {hud.armor} DEF
                        </span>
                        <span className="px-1.5 py-0.5 bg-[#0c141d] border border-rose-400/35 text-rose-300">
                          {heldAtk} ATK
                        </span>
                      </div>
                    </div>

                    <div className="grid grid-cols-5 gap-1.5">
                      {ARMOR_SLOTS_UI.map((as) => {
                        const eqId = hud.armorSlots?.[as.kind] || null;
                        const eqDef = eqId ? ITEMS3D[eqId] : null;
                        return (
                          <button
                            key={as.kind}
                            type="button"
                            onClick={() => {
                              if (eqId) onUnequipArmorSlot(as.kind);
                            }}
                            title={
                              eqDef
                                ? `${eqDef.name} (+${eqDef.armorDefense} DEF) — Tap to unequip`
                                : `${as.label} Armor`
                            }
                            className={`h-12 flex flex-col items-center justify-center border text-[9px] cursor-pointer ${
                              eqId
                                ? 'bg-[#172533] border-[#38bdf8]/60 hover:border-[#fbbf24]'
                                : 'bg-[#0b1016] border-white/10 text-slate-500'
                            }`}
                          >
                            {eqId ? (
                              <ItemSwatch3D itemId={eqId} size={22} />
                            ) : (
                              <span className="uppercase tracking-wide">{as.label}</span>
                            )}
                          </button>
                        );
                      })}

                      {/* Off-Hand Slot */}
                      {(() => {
                        const offSlot = hud.offhandSlot || null;
                        const offDef = offSlot ? ITEMS3D[offSlot.itemId] : null;
                        const offDur = getSlotDurability(offSlot);
                        return (
                          <button
                            type="button"
                            onClick={() => {
                              if (selectedSlot && selectedSlot.area !== 'chest') {
                                onEquipOffhand(selectedSlot.area, selectedSlot.idx);
                                setSelectedSlot(null);
                              } else if (offSlot) {
                                onUnequipOffhand();
                              }
                            }}
                            title={
                              selectedSlot && selectedSlot.area !== 'chest'
                                ? 'Place selected item in Off-Hand'
                                : offDef
                                  ? `Off-Hand: ${offDef.name} — Tap to unequip`
                                  : 'Off-Hand (Shield / Torch)'
                            }
                            className={`relative h-12 flex flex-col items-center justify-center border text-[9px] cursor-pointer ${
                              selectedSlot && selectedSlot.area !== 'chest'
                                ? 'bg-[#1f3447] border-[#fbbf24] ring-1 ring-[#fbbf24]/60'
                                : offSlot
                                  ? 'bg-[#172533] border-[#4ade80]/60 hover:border-[#fbbf24]'
                                  : 'bg-[#0b1016] border-white/10 text-slate-500'
                            }`}
                          >
                            {offSlot ? (
                              <>
                                <ItemSwatch3D itemId={offSlot.itemId} size={22} />
                                {offSlot.count > 1 && (
                                  <span className="absolute bottom-0.5 right-0.5 text-[9px] font-mono-num font-bold text-white">
                                    {offSlot.count}
                                  </span>
                                )}
                                {offDur && (
                                  <div className="absolute bottom-0.5 left-1 right-1 h-0.5 bg-black/80">
                                    <div
                                      className={`h-full ${offDur.colorClass}`}
                                      style={{ width: `${offDur.pct}%` }}
                                    />
                                  </div>
                                )}
                              </>
                            ) : (
                              <span className="uppercase tracking-tight text-[8px]">Offhand</span>
                            )}
                          </button>
                        );
                      })()}
                    </div>
                  </div>
                </div>

                {/* Concise Stats-Only Inspector */}
                {inspectedSlot && inspectedDef && selectedSlot && selectedSlot.area !== 'chest' && (
                  <div className="p-2.5 bg-[#0e151d] border border-[#fbbf24]/50 space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2 min-w-0">
                        <ItemSwatch3D itemId={inspectedSlot.itemId} size={24} />
                        <div className="min-w-0">
                          <div className="text-xs font-semibold text-[#fef3c7] truncate">
                            {inspectedDef.name}
                            {inspectedDef.toolTier
                              ? ` · T${inspectedDef.toolTier} ${TIER_NAMES[inspectedDef.toolTier]}`
                              : ''}
                          </div>
                          <div className="flex flex-wrap gap-1.5 text-[10px] font-mono-num text-slate-300">
                            {inspectedDef.weaponDamage && (
                              <span className="text-rose-300">+{inspectedDef.weaponDamage} ATK</span>
                            )}
                            {inspectedDef.armorDefense && (
                              <span className="text-sky-300">+{inspectedDef.armorDefense} DEF</span>
                            )}
                            {inspectedDef.toolPower && (
                              <span className="text-amber-300">{inspectedDef.toolPower}x PWR</span>
                            )}
                            {inspectedDef.healHp && (
                              <span className="text-emerald-300">+{inspectedDef.healHp} HP</span>
                            )}
                            {inspectedDef.foodRestore && (
                              <span className="text-orange-300">+{inspectedDef.foodRestore} FOOD</span>
                            )}
                            {inspectedDur && (
                              <span className={inspectedDur.broken ? 'text-rose-400' : 'text-emerald-300'}>
                                {inspectedDur.cur}/{inspectedDur.max} DUR
                              </span>
                            )}
                          </div>
                        </div>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5">
                      {inspectedDef.armorDefense && (
                        <button
                          type="button"
                          onClick={() => {
                            onEquipArmor(selectedSlot.area as 'hotbar' | 'backpack', selectedSlot.idx);
                            setSelectedSlot(null);
                          }}
                          className="inline-flex items-center gap-1 px-2.5 py-1 bg-[#0369a1] hover:bg-[#0284c7] text-[11px] font-semibold text-white cursor-pointer"
                        >
                          <Shield className="w-3 h-3" /> Equip
                        </button>
                      )}

                      <button
                        type="button"
                        onClick={() => {
                          onEquipOffhand(selectedSlot.area as 'hotbar' | 'backpack', selectedSlot.idx);
                          setSelectedSlot(null);
                        }}
                        className="inline-flex items-center gap-1 px-2.5 py-1 bg-[#1b3652] hover:bg-[#23486e] border border-[#38bdf8]/40 text-[11px] font-semibold text-sky-100 cursor-pointer"
                      >
                        <ArrowRightLeft className="w-3 h-3" /> Off-Hand
                      </button>

                      {inspectedDur && inspectedDur.cur < inspectedDur.max && (
                        <button
                          type="button"
                          onClick={() =>
                            onRepairToolSlot(selectedSlot.area as 'hotbar' | 'backpack', selectedSlot.idx)
                          }
                          className="inline-flex items-center gap-1 px-2.5 py-1 bg-[#2d6a4f] hover:bg-[#388060] text-[11px] font-semibold text-white cursor-pointer"
                        >
                          <Wrench className="w-3 h-3" />
                          Repair
                          {inspectedRepairCost
                            ? ` (${inspectedRepairCost.qty} ${ITEMS3D[inspectedRepairCost.material].name})`
                            : ''}
                        </button>
                      )}

                      {inspectedSlot.count > 1 && (
                        <button
                          type="button"
                          onClick={() => {
                            onSplitSlot(selectedSlot.area as 'hotbar' | 'backpack', selectedSlot.idx);
                            setSelectedSlot(null);
                          }}
                          className="inline-flex items-center gap-1 px-2.5 py-1 bg-[#1e293b] hover:bg-[#334155] text-[11px] text-slate-200 cursor-pointer"
                        >
                          <Scissors className="w-3 h-3" /> Split
                        </button>
                      )}

                      <button
                        type="button"
                        onClick={() => {
                          onDropSlot(selectedSlot.area as 'hotbar' | 'backpack', selectedSlot.idx);
                          setSelectedSlot(null);
                        }}
                        className="inline-flex items-center gap-1 px-2.5 py-1 bg-rose-950/90 hover:bg-rose-800 border border-rose-500/40 text-[11px] text-rose-100 cursor-pointer ml-auto"
                      >
                        <Trash2 className="w-3 h-3" /> Drop
                      </button>
                    </div>
                  </div>
                )}

                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <span className="text-[11px] uppercase tracking-wider text-slate-400">
                      Backpack (27)
                    </span>
                    <button
                      type="button"
                      onClick={onSortBackpack}
                      className="inline-flex items-center gap-1 px-2 py-1 bg-[#10171d] hover:bg-[#1a2530] border border-white/15 text-[10px] text-slate-300 cursor-pointer"
                    >
                      <ArrowUpDown className="w-3 h-3 text-[#4ade80]" /> Sort
                    </button>
                  </div>
                  <div className="grid grid-cols-9 gap-1">
                    {hud.backpack.map((slot, idx) => renderSlotCell(slot, 'backpack', idx))}
                  </div>
                </div>

                <div>
                  <div className="text-[11px] uppercase tracking-wider text-[#fbbf24] mb-1.5">
                    Hotbar (1-9)
                  </div>
                  <div className="grid grid-cols-9 gap-1">
                    {hud.hotbar.map((slot, idx) =>
                      renderSlotCell(slot, 'hotbar', idx, { isHotbar: true })
                    )}
                  </div>
                </div>
              </div>

              {/* Right Column: Interactive Crafting Grid (2x2 or 3x3) + Bedrock-Style Recipe Book */}
              <div className="lg:col-span-6 flex gap-2.5 bg-[#10171d] border border-white/15 p-3">
                {/* Vertical Category Rail (Desktop) */}
                <div className="hidden sm:flex flex-col gap-1.5 shrink-0 pr-1 border-r border-white/10">
                  {(
                    [
                      { id: 'all', label: 'All', icon: BookOpen },
                      { id: 'tools', label: 'Tools', icon: Hammer },
                      { id: 'building', label: 'Blocks', icon: Blocks },
                      { id: 'armor', label: 'Armor', icon: Shield },
                      { id: 'repair', label: 'Repair', icon: Wrench },
                    ] as const
                  ).map((item) => {
                    const Icon = item.icon;
                    const active = craftCat === item.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        title={item.label}
                        onClick={() => {
                          soundEngine.playUiToggle();
                          setCraftCat(item.id);
                        }}
                        className={`w-9 h-9 flex items-center justify-center border cursor-pointer transition-colors ${
                          active
                            ? item.id === 'repair'
                              ? 'bg-[#b45309] border-[#fbbf24] text-white'
                              : 'bg-[#2d6a4f] border-[#4ade80] text-white'
                            : 'bg-[#151e27] border-white/10 text-slate-400 hover:text-white'
                        }`}
                      >
                        <Icon className="w-4 h-4" />
                      </button>
                    );
                  })}
                </div>

                <div className="flex-1 min-w-0 flex flex-col space-y-3">
                  {/* Interactive 2x2 / 3x3 Crafting Grid + Output Slot */}
                  {craftCat !== 'repair' && (
                    <div className="p-2.5 bg-[#151e27] border border-[#c4a46c]/45 space-y-2">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[11px] font-pixel text-[#fef3c7]">
                          {gridSize === 3 ? '3x3 Crafting Table' : '2x2 Personal Crafting'}
                        </span>
                        <div className="flex items-center gap-1.5">
                          {craftGrid.some(Boolean) && (
                            <button
                              type="button"
                              onClick={() => {
                                soundEngine.playUiClick();
                                flushCraftGrid(gridSize * gridSize);
                              }}
                              className="inline-flex items-center gap-1 px-2 py-0.5 bg-[#10171d] hover:bg-[#1a2530] border border-white/15 text-[10px] text-slate-300 cursor-pointer"
                            >
                              <RotateCcw className="w-3 h-3" /> Clear
                            </button>
                          )}
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <div className="flex items-center gap-2.5">
                          {/* Interactive Crafting Grid */}
                          <div
                            className={`grid gap-1 p-1.5 bg-[#0c1218] border border-white/15 ${
                              gridSize === 3 ? 'grid-cols-3' : 'grid-cols-2'
                            }`}
                          >
                            {craftGrid.map((cell, i) => {
                              const ghostItem = !cell ? activePattern[gridSize === 2 ? Math.floor(i / 2) * 3 + (i % 2) : i] : null;
                              return (
                                <button
                                  key={i}
                                  type="button"
                                  onClick={() => handleCraftCellClick(i)}
                                  onDragOver={(e) => e.preventDefault()}
                                  onDrop={(e) => {
                                    e.preventDefault();
                                    if (!dragOrigin || dragOrigin.area === 'chest') return;
                                    const taken = onTakeOneFromSlot(dragOrigin.area, dragOrigin.idx);
                                    if (taken) {
                                      setCraftGrid((prev) => {
                                        const next = [...prev];
                                        const cur = next[i];
                                        if (!cur) {
                                          next[i] = { itemId: taken, count: 1 };
                                        } else if (cur.itemId === taken) {
                                          next[i] = { itemId: taken, count: cur.count + 1 };
                                        } else {
                                          onReturnCraftItems([{ itemId: cur.itemId, count: cur.count }]);
                                          next[i] = { itemId: taken, count: 1 };
                                        }
                                        return next;
                                      });
                                    }
                                    setDragOrigin(null);
                                    setSelectedSlot(null);
                                  }}
                                  title={
                                    cell
                                      ? `${ITEMS3D[cell.itemId].name} x${cell.count} — Tap to return`
                                      : selectedSlot
                                        ? 'Tap to place 1 selected item'
                                        : 'Select an item & tap to place'
                                  }
                                  className={`relative w-9 h-9 flex items-center justify-center border cursor-pointer transition-colors ${
                                    cell
                                      ? 'bg-[#1a2836] border-[#fbbf24]/60 hover:border-rose-400'
                                      : selectedSlot && selectedSlot.area !== 'chest'
                                        ? 'bg-[#101c26] border-[#38bdf8]/45 hover:border-[#fbbf24]'
                                        : 'bg-[#0b1016] border-white/10 hover:border-white/30'
                                  }`}
                                >
                                  {cell ? (
                                    <>
                                      <ItemSwatch3D itemId={cell.itemId} size={22} />
                                      {cell.count > 1 && (
                                        <span className="absolute bottom-0 right-0.5 text-[9px] font-mono-num font-bold text-white drop-shadow">
                                          {cell.count}
                                        </span>
                                      )}
                                    </>
                                  ) : (
                                    ghostItem &&
                                    !activeRecipeRequiresBench && (
                                      <div className="opacity-20 pointer-events-none">
                                        <ItemSwatch3D itemId={ghostItem} size={18} />
                                      </div>
                                    )
                                  )}
                                </button>
                              );
                            })}
                          </div>

                          <ArrowRight className="w-4 h-4 text-[#fbbf24] shrink-0" />

                          {/* Live Matched Output Slot */}
                          <button
                            type="button"
                            disabled={!matchedGridRecipe}
                            onClick={handleClaimGridOutput}
                            title={
                              matchedGridRecipe
                                ? `Take ${matchedGridRecipe.outputQty}x ${matchedGridRecipe.name}`
                                : 'Place a matching pattern to craft'
                            }
                            className={`relative w-12 h-12 flex items-center justify-center border-2 cursor-pointer disabled:opacity-45 ${
                              matchedGridRecipe
                                ? 'bg-[#1b3126] border-[#4ade80] hover:border-[#fbbf24] shadow-[0_0_12px_rgba(74,222,128,0.28)]'
                                : 'bg-[#17212b] border-white/20'
                            }`}
                          >
                            {matchedGridRecipe ? (
                              <>
                                <ItemSwatch3D itemId={matchedGridRecipe.outputItem} size={30} />
                                {matchedGridRecipe.outputQty > 1 && (
                                  <span className="absolute bottom-0.5 right-1 text-[10px] font-mono-num font-bold text-white">
                                    {matchedGridRecipe.outputQty}
                                  </span>
                                )}
                              </>
                            ) : (
                              activeRecipe && (
                                <div className="opacity-25 pointer-events-none">
                                  <ItemSwatch3D itemId={activeRecipe.outputItem} size={26} />
                                </div>
                              )
                            )}
                          </button>
                        </div>

                        {activeRecipe && (
                          <div className="flex-1 min-w-[140px] space-y-1.5">
                            <div className="flex items-center justify-between gap-1">
                              <span className="text-xs font-semibold text-[#fef3c7] truncate">
                                {matchedGridRecipe ? matchedGridRecipe.name : activeRecipe.name}
                                {(matchedGridRecipe ? matchedGridRecipe.outputQty : activeRecipe.outputQty) > 1
                                  ? ` x${matchedGridRecipe ? matchedGridRecipe.outputQty : activeRecipe.outputQty}`
                                  : ''}
                              </span>
                              {activeRecipeRequiresBench && (
                                <span className="px-1.5 py-0.5 bg-amber-950/90 border border-amber-500/50 text-[9px] text-amber-300 shrink-0">
                                  3x3 Table
                                </span>
                              )}
                            </div>

                            <div className="flex flex-wrap gap-x-2 gap-y-0.5 text-[10px] font-mono-num">
                              {activeRecipe.ingredients.map((ing) => {
                                const have = getItemCount(ing.itemId);
                                const ok = hud.mode === 'creative' || have >= ing.qty;
                                return (
                                  <span key={ing.itemId} className={ok ? 'text-emerald-300' : 'text-rose-300'}>
                                    {ITEMS3D[ing.itemId].name}: {have}/{ing.qty}
                                  </span>
                                );
                              })}
                            </div>

                            <div className="flex items-center gap-1.5">
                              {matchedGridRecipe ? (
                                <button
                                  type="button"
                                  onClick={handleClaimGridOutput}
                                  className="flex-1 py-1.5 bg-[#2d6a4f] hover:bg-[#388060] border border-[#4ade80] text-xs font-semibold text-white cursor-pointer"
                                >
                                  Take Result
                                </button>
                              ) : (
                                <>
                                  <button
                                    type="button"
                                    disabled={!activeRecipeCanCraftHere}
                                    onClick={() => onCraft(activeRecipe)}
                                    className="flex-1 py-1.5 bg-[#2d6a4f] hover:bg-[#388060] disabled:opacity-35 border border-[#52b788] text-xs font-semibold text-white cursor-pointer"
                                  >
                                    {activeRecipeRequiresBench ? 'Need 3x3 Table' : 'Quick Craft'}
                                  </button>
                                  {!activeRecipeRequiresBench && (
                                    <button
                                      type="button"
                                      disabled={!activeRecipeAffordable}
                                      onClick={() => handleAutoFillRecipe(activeRecipe)}
                                      title="Place ingredients into crafting grid"
                                      className="inline-flex items-center gap-1 px-2 py-1.5 bg-[#1b2836] hover:bg-[#243648] disabled:opacity-35 border border-white/15 text-[11px] text-sky-200 cursor-pointer"
                                    >
                                      <Sparkles className="w-3 h-3" /> Fill
                                    </button>
                                  )}
                                </>
                              )}
                            </div>
                          </div>
                        )}
                      </div>
                    </div>
                  )}

                {/* Search + Craftable Toggle */}
                <div className="flex items-center gap-2">
                  <div className="relative flex-1">
                    <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      type="text"
                      value={recipeSearch}
                      onChange={(e) => setRecipeSearch(e.target.value)}
                      placeholder="Search recipes..."
                      className="w-full pl-8 pr-2.5 py-1.5 bg-[#0d1319] border border-white/15 focus:border-[#fbbf24] text-xs text-white outline-none"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      soundEngine.playUiToggle();
                      setCraftableOnly((v) => !v);
                    }}
                    className={`inline-flex items-center gap-1 px-2.5 py-1.5 border text-[11px] font-semibold cursor-pointer whitespace-nowrap ${
                      craftableOnly
                        ? 'bg-[#2d6a4f] border-[#4ade80] text-white'
                        : 'bg-[#17212b] border-white/15 text-slate-300'
                    }`}
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    Craftable
                  </button>
                </div>

                {/* Category Chips */}
                <div className="flex flex-wrap gap-1">
                  {(
                    [
                      { id: 'all', label: 'All' },
                      { id: 'tools', label: 'Tools' },
                      { id: 'building', label: 'Build' },
                      { id: 'rails', label: 'Rails' },
                      { id: 'farming', label: 'Farm' },
                      { id: 'armor', label: 'Armor' },
                      { id: 'repair', label: 'Repair' },
                    ] as const
                  ).map((cat) => (
                    <button
                      key={cat.id}
                      onClick={() => {
                        soundEngine.playUiToggle();
                        setCraftCat(cat.id);
                      }}
                      className={`px-2 py-1 text-[11px] font-semibold border cursor-pointer ${
                        craftCat === cat.id
                          ? cat.id === 'repair'
                            ? 'bg-[#b45309] border-[#fbbf24] text-white'
                            : 'bg-[#0369a1] border-[#38bdf8] text-white'
                          : 'bg-[#17212b] border-white/10 text-slate-300'
                      }`}
                    >
                      {cat.label}
                    </button>
                  ))}
                </div>

                {/* Recipe Book List / Repair List */}
                {craftCat === 'repair' ? (
                  <div className="space-y-2 max-h-72 overflow-y-auto pr-1">
                    {damagedToolEntries.length === 0 ? (
                      <div className="py-8 text-center text-xs text-slate-400">
                        All tools and armor are at full durability.
                      </div>
                    ) : (
                      damagedToolEntries.map(({ area, idx, slot }) => {
                        const def = ITEMS3D[slot.itemId];
                        const dur = getSlotDurability(slot)!;
                        const cost = REPAIR_COSTS_3D[slot.itemId];
                        const haveMat = cost ? getItemCount(cost.material) : 0;
                        const canRepair =
                          hud.mode === 'creative' || !cost || haveMat >= cost.qty;
                        return (
                          <div
                            key={`${area}_${idx}_${slot.itemId}`}
                            className="flex items-center justify-between gap-2 p-2 bg-[#151e27] border border-white/10"
                          >
                            <div className="flex items-center gap-2.5 min-w-0">
                              <div className="w-9 h-9 bg-[#0d1319] border border-white/15 flex items-center justify-center shrink-0">
                                <ItemSwatch3D itemId={slot.itemId} size={22} />
                              </div>
                              <div className="min-w-0">
                                <div className="text-xs font-semibold text-white truncate">
                                  {def.name}{' '}
                                  <span
                                    className={`text-[10px] font-mono-num ${
                                      dur.broken ? 'text-rose-400' : 'text-amber-300'
                                    }`}
                                  >
                                    ({dur.cur}/{dur.max})
                                  </span>
                                </div>
                                {cost && (
                                  <div
                                    className={`text-[10px] font-mono-num ${
                                      canRepair ? 'text-emerald-300' : 'text-rose-300'
                                    }`}
                                  >
                                    {ITEMS3D[cost.material].name}: {haveMat}/{cost.qty}
                                  </div>
                                )}
                              </div>
                            </div>
                            <button
                              type="button"
                              disabled={!canRepair}
                              onClick={() => onRepairToolSlot(area, idx)}
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 bg-[#b45309] hover:bg-[#d97706] disabled:opacity-35 border border-[#fbbf24] text-xs font-semibold text-white shrink-0 cursor-pointer"
                            >
                              <Wrench className="w-3.5 h-3.5" /> Repair
                            </button>
                          </div>
                        );
                      })
                    )}
                  </div>
                ) : (
                  <div className="space-y-1.5 max-h-72 overflow-y-auto pr-1">
                    {filteredRecipes.length === 0 ? (
                      <div className="py-8 text-center text-xs text-slate-400">
                        No matching recipes.
                      </div>
                    ) : (
                      filteredRecipes.map((recipe) => {
                        const canAfford =
                          hud.mode === 'creative' ||
                          recipe.ingredients.every((ing) => getItemCount(ing.itemId) >= ing.qty);
                        const needsTable = tab === 'inventory' && !is2x2Recipe(recipe);
                        const isFocused = activeRecipe?.id === recipe.id;
                        return (
                          <div
                            key={recipe.id}
                            onClick={() => {
                              soundEngine.playUiToggle();
                              setActiveRecipeId(recipe.id);
                            }}
                            className={`flex items-center justify-between gap-2 p-2 border cursor-pointer ${
                              isFocused
                                ? 'bg-[#1a2836] border-[#fbbf24]/70'
                                : 'bg-[#151e27] border-white/10 hover:border-white/30'
                            }`}
                          >
                            <div className="flex items-center gap-2.5 min-w-0">
                              <div className="w-9 h-9 bg-[#0d1319] border border-white/15 flex items-center justify-center shrink-0">
                                <ItemSwatch3D itemId={recipe.outputItem} size={22} />
                              </div>
                              <div className="min-w-0">
                                <div className="flex items-center gap-1.5 text-xs font-semibold text-white truncate">
                                  <span className="truncate">
                                    {recipe.name}
                                    {recipe.outputQty > 1 ? ` x${recipe.outputQty}` : ''}
                                  </span>
                                  {needsTable && (
                                    <span className="px-1 bg-amber-950/80 border border-amber-500/40 text-[9px] text-amber-300 shrink-0">
                                      3x3
                                    </span>
                                  )}
                                </div>
                                <div className="flex flex-wrap gap-x-2 text-[10px] font-mono-num">
                                  {recipe.ingredients.map((ing) => {
                                    const have = getItemCount(ing.itemId);
                                    const ok = hud.mode === 'creative' || have >= ing.qty;
                                    return (
                                      <span
                                        key={ing.itemId}
                                        className={ok ? 'text-emerald-300' : 'text-rose-300'}
                                      >
                                        {ITEMS3D[ing.itemId].name}: {have}/{ing.qty}
                                      </span>
                                    );
                                  })}
                                </div>
                              </div>
                            </div>

                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                setActiveRecipeId(recipe.id);
                                onCraft(recipe);
                              }}
                              disabled={!canAfford || needsTable}
                              title={needsTable ? 'Use a Crafting Table (3x3)' : `Craft ${recipe.name}`}
                              className="px-3 py-1.5 bg-[#2d6a4f] hover:bg-[#388060] disabled:opacity-35 border border-[#52b788] text-xs font-semibold text-white shrink-0 cursor-pointer"
                            >
                              {needsTable ? 'Table' : 'Craft'}
                            </button>
                          </div>
                        );
                      })
                    )}
                  </div>
                )}
                </div>
              </div>
            </div>
          )}

          {tab === 'chest' && activeChest && (
            <div className="space-y-4">
              {/* Top: Pure Storage Chest (18 slots) */}
              <div className="p-3.5 bg-[#10171d] border border-[#c4a46c]/50 space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="font-pixel text-xs sm:text-sm text-[#fef3c7]">
                    Storage Chest (18 Slots)
                  </h3>
                  <div className="flex items-center gap-2">
                    {onSortChest && (
                      <button
                        type="button"
                        onClick={() => onSortChest(activeChest.key)}
                        className="inline-flex items-center gap-1 px-2.5 py-1 bg-[#17212b] hover:bg-[#212f3d] border border-white/15 text-[11px] text-slate-200 cursor-pointer"
                      >
                        <ArrowUpDown className="w-3 h-3 text-[#4ade80]" /> Sort Chest
                      </button>
                    )}
                  </div>
                </div>
                <div className="grid grid-cols-9 gap-1.5">
                  {activeChest.slots.map((slot, idx) =>
                    renderSlotCell(slot, 'chest', idx, { large: true })
                  )}
                </div>
              </div>

              {/* Quick Transfer / Split Controls for Selected Chest/Bag Slot */}
              {selectedSlot && inspectedSlot && inspectedDef && (
                <div className="flex flex-wrap items-center justify-between gap-2 p-2.5 bg-[#0e151d] border border-[#fbbf24]/50">
                  <div className="flex items-center gap-2">
                    <ItemSwatch3D itemId={inspectedSlot.itemId} size={22} />
                    <span className="text-xs font-semibold text-[#fef3c7]">
                      {inspectedDef.name} x{inspectedSlot.count}
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        if (selectedSlot.area === 'chest') {
                          onTakeFromChest(activeChest.key, selectedSlot.idx);
                        } else {
                          onStoreInChest(activeChest.key, selectedSlot.area, selectedSlot.idx);
                        }
                        setSelectedSlot(null);
                      }}
                      className="inline-flex items-center gap-1 px-2.5 py-1 bg-[#2d6a4f] hover:bg-[#388060] border border-[#52b788] text-[11px] font-semibold text-white cursor-pointer"
                    >
                      <ArrowRightLeft className="w-3 h-3" />
                      {selectedSlot.area === 'chest' ? 'Take to Bag' : 'Store in Chest'}
                    </button>

                    {inspectedSlot.count > 1 && onSplitChestSlot && (
                      <button
                        type="button"
                        onClick={() => {
                          onSplitChestSlot(activeChest.key, selectedSlot.area, selectedSlot.idx);
                          setSelectedSlot(null);
                        }}
                        className="inline-flex items-center gap-1 px-2.5 py-1 bg-[#1e293b] hover:bg-[#334155] border border-white/15 text-[11px] text-slate-200 cursor-pointer"
                      >
                        <Scissors className="w-3 h-3" /> Split Half
                      </button>
                    )}
                  </div>
                </div>
              )}

              {/* Bottom: Player Backpack + Hotbar */}
              <div className="p-3.5 bg-[#10171d] border border-white/15 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] uppercase tracking-wider text-slate-400">
                    Your Inventory (Drag, Tap to Swap, or Double-Tap to Move)
                  </span>
                  <button
                    type="button"
                    onClick={onSortBackpack}
                    className="inline-flex items-center gap-1 px-2 py-1 bg-[#17212b] hover:bg-[#212f3d] border border-white/15 text-[10px] text-slate-300 cursor-pointer"
                  >
                    <ArrowUpDown className="w-3 h-3 text-[#4ade80]" /> Sort Bag
                  </button>
                </div>
                <div className="grid grid-cols-9 gap-1">
                  {hud.backpack.map((s, idx) => renderSlotCell(s, 'backpack', idx))}
                </div>
                <div className="grid grid-cols-9 gap-1 pt-1">
                  {hud.hotbar.map((s, idx) => renderSlotCell(s, 'hotbar', idx, { isHotbar: true }))}
                </div>
              </div>
            </div>
          )}

          {tab === 'furnace' && furnaceLive && (
            <div className="space-y-4">
              <div className="p-5 bg-[#10171d] border border-orange-500/40 flex flex-col sm:flex-row items-center justify-around gap-5">
                <div className="flex flex-col items-center gap-3">
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => setFurnaceTarget('input')}
                      className={`px-2.5 py-1 text-xs font-semibold border cursor-pointer ${
                        furnaceTarget === 'input'
                          ? 'bg-orange-700 border-orange-400 text-white'
                          : 'bg-[#17212b] border-white/15 text-slate-300'
                      }`}
                    >
                      Load Input
                    </button>
                    <button
                      onClick={() => setFurnaceTarget('fuel')}
                      className={`px-2.5 py-1 text-xs font-semibold border cursor-pointer ${
                        furnaceTarget === 'fuel'
                          ? 'bg-amber-700 border-amber-400 text-white'
                          : 'bg-[#17212b] border-white/15 text-slate-300'
                      }`}
                    >
                      Load Fuel
                    </button>
                  </div>

                  <div className="flex items-center gap-4">
                    <button
                      onClick={() => {
                        onCollectFurnace(furnaceLive.key, 'input');
                        if (onRefreshFurnace) setFurnaceLive(onRefreshFurnace(furnaceLive.key));
                      }}
                      className="relative w-14 h-14 bg-[#17212b] border-2 border-orange-400/50 flex flex-col items-center justify-center cursor-pointer"
                    >
                      {furnaceLive.input ? (
                        <>
                          <ItemSwatch3D itemId={furnaceLive.input.itemId} size={30} />
                          <span className="absolute bottom-0.5 right-1 text-[10px] font-bold">
                            {furnaceLive.input.count}
                          </span>
                        </>
                      ) : (
                        <span className="text-[10px] text-slate-400">Ore/Meat</span>
                      )}
                    </button>

                    <button
                      onClick={() => {
                        onCollectFurnace(furnaceLive.key, 'fuel');
                        if (onRefreshFurnace) setFurnaceLive(onRefreshFurnace(furnaceLive.key));
                      }}
                      className="relative w-14 h-14 bg-[#17212b] border-2 border-amber-400/50 flex flex-col items-center justify-center cursor-pointer"
                    >
                      {furnaceLive.fuel ? (
                        <>
                          <ItemSwatch3D itemId={furnaceLive.fuel.itemId} size={30} />
                          <span className="absolute bottom-0.5 right-1 text-[10px] font-bold">
                            {furnaceLive.fuel.count}
                          </span>
                        </>
                      ) : (
                        <span className="text-[10px] text-slate-400">Fuel</span>
                      )}
                    </button>

                    <div className="w-24 space-y-1">
                      <div className="h-2.5 bg-black/60 border border-white/15 overflow-hidden">
                        <div
                          className="h-full bg-orange-500 transition-all"
                          style={{ width: `${Math.round(furnaceLive.smeltProgress * 100)}%` }}
                        />
                      </div>
                      <div className="text-[10px] text-center text-slate-400">
                        {furnaceLive.burnTime > 0 ? 'Smelting...' : 'Needs Fuel'}
                      </div>
                    </div>

                    <button
                      onClick={() => {
                        onCollectFurnace(furnaceLive.key, 'output');
                        if (onRefreshFurnace) setFurnaceLive(onRefreshFurnace(furnaceLive.key));
                      }}
                      className="relative w-16 h-16 bg-[#17212b] border-2 border-[#4ade80]/70 flex flex-col items-center justify-center cursor-pointer"
                    >
                      {furnaceLive.output ? (
                        <>
                          <ItemSwatch3D itemId={furnaceLive.output.itemId} size={34} />
                          <span className="absolute bottom-0.5 right-1 text-xs font-bold text-[#4ade80]">
                            {furnaceLive.output.count}
                          </span>
                        </>
                      ) : (
                        <span className="text-[10px] text-slate-400">Result</span>
                      )}
                    </button>
                  </div>
                </div>
              </div>

              <div className="space-y-2">
                <div className="text-xs text-slate-400">
                  Select &ldquo;Load Input&rdquo; or &ldquo;Load Fuel&rdquo;, then tap an item below:
                </div>
                <div className="grid grid-cols-9 gap-1">
                  {hud.backpack.map((s, idx) => renderSlotCell(s, 'backpack', idx))}
                </div>
                <div className="grid grid-cols-9 gap-1 pt-1">
                  {hud.hotbar.map((s, idx) => renderSlotCell(s, 'hotbar', idx, { isHotbar: true }))}
                </div>
              </div>
            </div>
          )}

          {tab === 'shop' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => {
                      soundEngine.playUiToggle();
                      setShopMode('buy');
                    }}
                    className={`px-4 py-2 text-xs font-semibold border cursor-pointer ${
                      shopMode === 'buy'
                        ? 'bg-[#2d6a4f] border-[#4ade80] text-white'
                        : 'bg-[#10171d] border-white/15 text-slate-300'
                    }`}
                  >
                    Buy Supplies
                  </button>
                  <button
                    onClick={() => {
                      soundEngine.playUiToggle();
                      setShopMode('sell');
                    }}
                    className={`px-4 py-2 text-xs font-semibold border cursor-pointer ${
                      shopMode === 'sell'
                        ? 'bg-[#b45309] border-[#fbbf24] text-white'
                        : 'bg-[#10171d] border-white/15 text-slate-300'
                    }`}
                  >
                    Sell Harvest &amp; Ores
                  </button>
                </div>

                <div className="text-xs text-slate-400">
                  <Utensils className="w-3.5 h-3.5 inline mr-1 text-[#fbbf24]" />
                  Balance: <strong className="text-[#fde047]">{hud.coins}c</strong>
                </div>
              </div>

              {shopMode === 'buy' ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {SHOP_CATALOG_3D.map((itemId) => {
                    const def = ITEMS3D[itemId];
                    const price = def.buyPrice || 10;
                    const canBuy1 = hud.coins >= price;
                    const canBuy5 = hud.coins >= price * 5;
                    return (
                      <div
                        key={itemId}
                        className="flex items-center justify-between gap-3 p-3 bg-[#10171d] border border-white/10"
                      >
                        <div className="flex items-center gap-3">
                          <ItemSwatch3D itemId={itemId} size={30} />
                          <div>
                            <div className="text-sm font-semibold text-white">{def.name}</div>
                            <div className="text-xs font-mono-num text-[#fde047]">{price}c each</div>
                          </div>
                        </div>
                        <div className="flex items-center gap-1.5">
                          <button
                            onClick={() => onBuyItem(itemId, 1)}
                            disabled={!canBuy1}
                            className="px-3 py-1.5 bg-[#2d6a4f] hover:bg-[#388060] disabled:opacity-35 border border-[#52b788] text-xs font-semibold text-white cursor-pointer"
                          >
                            Buy x1
                          </button>
                          <button
                            onClick={() => onBuyItem(itemId, 5)}
                            disabled={!canBuy5}
                            className="px-2.5 py-1.5 bg-[#1b2836] hover:bg-[#243648] disabled:opacity-35 border border-white/15 text-xs text-slate-200 cursor-pointer"
                          >
                            x5
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {SELLABLE_ITEMS_3D.map((itemId) => {
                    const def = ITEMS3D[itemId];
                    const owned = getItemCount(itemId);
                    return (
                      <div
                        key={itemId}
                        className="flex items-center justify-between gap-3 p-3 bg-[#10171d] border border-white/10"
                      >
                        <div className="flex items-center gap-3">
                          <ItemSwatch3D itemId={itemId} size={30} />
                          <div>
                            <div className="text-sm font-semibold text-white">
                              {def.name}{' '}
                              <span className="text-xs text-slate-400 font-mono-num">
                                (Own {owned})
                              </span>
                            </div>
                            <div className="text-xs font-mono-num text-[#4ade80]">
                              +{def.sellPrice}c each
                            </div>
                          </div>
                        </div>
                        <div className="flex items-center gap-1.5">
                          <button
                            onClick={() => onSellItem(itemId, 1)}
                            disabled={owned < 1}
                            className="px-3 py-1.5 bg-[#b45309] hover:bg-[#d97706] disabled:opacity-30 border border-[#fbbf24] text-xs font-semibold text-white cursor-pointer"
                          >
                            Sell 1
                          </button>
                          <button
                            onClick={() => onSellItem(itemId, owned)}
                            disabled={owned < 1}
                            className="px-2.5 py-1.5 bg-[#1b2836] hover:bg-[#243648] disabled:opacity-30 border border-white/15 text-xs text-slate-200 cursor-pointer"
                          >
                            All
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
