import React, { useState } from 'react';
import {
  X,
  Package,
  Warehouse,
  Sprout,
  Heart,
  Egg,
  ArrowRightLeft,
  Coins,
  Utensils,
} from 'lucide-react';
import { soundEngine } from '../game/audio';
import { ANIMALS, CROPS, FARM_BEDS, ITEMS } from '../game/constants';
import { CropId, GameWorld, ItemDef, ItemId } from '../game/types';

export type HomesteadTab = 'inventory' | 'warehouse' | 'crops' | 'livestock';

interface HomesteadModalProps {
  world: GameWorld;
  initialTab?: HomesteadTab;
  onSelectSeed: (seed: CropId) => void;
  onEatFood: (itemId: ItemId) => void;
  onTransferWarehouse: (itemId: ItemId, qty: number, toWarehouse: boolean) => void;
  onDepositAllCrops: () => void;
  onIncubateEgg: () => void;
  onClose: () => void;
}

type InvFilter = 'all' | 'crop' | 'seed' | 'consumable' | 'resource';

const CATEGORY_LABEL: Record<ItemDef['category'], string> = {
  seed: 'Seed',
  crop: 'Harvest Crop',
  produce: 'Farm Produce',
  consumable: 'Ration',
  resource: 'Material',
  monster: 'Monster Drop',
};

export const HomesteadModal: React.FC<HomesteadModalProps> = ({
  world,
  initialTab = 'inventory',
  onSelectSeed,
  onEatFood,
  onTransferWarehouse,
  onDepositAllCrops,
  onIncubateEgg,
  onClose,
}) => {
  const [tab, setTab] = useState<HomesteadTab>(initialTab);
  const [invFilter, setInvFilter] = useState<InvFilter>('all');

  const allItemIds = Object.keys(ITEMS) as ItemId[];
  const ownedItems = allItemIds.filter((id) => (world.inventory[id] || 0) > 0);
  const filteredOwned = ownedItems.filter((id) => {
    const cat = ITEMS[id].category;
    if (invFilter === 'all') return true;
    if (invFilter === 'crop') return cat === 'crop' || cat === 'produce';
    if (invFilter === 'seed') return cat === 'seed';
    if (invFilter === 'consumable') return cat === 'consumable';
    return cat === 'resource' || cat === 'monster';
  });

  const warehouseActiveItems = allItemIds.filter(
    (id) => (world.inventory[id] || 0) > 0 || (world.warehouse[id] || 0) > 0
  );

  const totalStoredCount = allItemIds.reduce((sum, id) => sum + (world.warehouse[id] || 0), 0);
  const readyProduceCount = world.animals.filter((a) => a.hasProduce).length;
  const youngCount = world.animals.filter((a) => a.stage === 'young').length;

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/75 backdrop-blur-xs p-3 sm:p-6">
      <div className="w-full max-w-4xl max-h-[90vh] flex flex-col bg-[#161f27] border-2 border-[#c4a46c]/60 shadow-2xl">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-4 border-b border-white/10 bg-[#121920]">
          <div>
            <h2 className="font-pixel text-lg sm:text-xl text-[#fef3c7]">
              Homestead Ledger &amp; Storage
            </h2>
            <p className="text-xs text-slate-300 mt-0.5 font-mono-num">
              Day {world.day} · {ownedItems.length} Item Types in Pack · {totalStoredCount} Stored in Warehouse
            </p>
          </div>
          <div className="flex items-center gap-3">
            <div className="flex items-center gap-2 px-3 py-1.5 bg-[#0e141a] border border-[#fbbf24]/40">
              <Coins className="w-4 h-4 text-[#fbbf24]" />
              <span className="font-mono-num text-sm font-bold text-[#fde047]">
                {world.player.gold}g
              </span>
            </div>
            <button
              onClick={() => {
                soundEngine.playUiClick();
                onClose();
              }}
              aria-label="Close Homestead Ledger"
              className="p-2 text-slate-300 hover:text-white hover:bg-white/10 cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Navigation Tabs */}
        <div className="flex items-center gap-2 px-5 pt-2.5 border-b border-white/10 bg-[#10171d] overflow-x-auto">
          {[
            { id: 'inventory' as const, label: 'Pack & Inventory', icon: Package },
            { id: 'warehouse' as const, label: 'Storage Warehouse', icon: Warehouse },
            { id: 'crops' as const, label: 'Farm Beds', icon: Sprout },
            { id: 'livestock' as const, label: 'Livestock & Hatchery', icon: Egg },
          ].map((t) => {
            const Icon = t.icon;
            return (
              <button
                key={t.id}
                onClick={() => {
                  soundEngine.playUiToggle();
                  setTab(t.id);
                }}
                className={`flex items-center gap-2 px-3.5 py-2.5 text-xs sm:text-sm font-semibold border-b-2 whitespace-nowrap shrink-0 cursor-pointer ${
                  tab === t.id
                    ? 'border-[#fbbf24] text-[#fef3c7]'
                    : 'border-transparent text-slate-400 hover:text-slate-200'
                }`}
              >
                <Icon className="w-4 h-4" />
                {t.label}
              </button>
            );
          })}
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6">
          {tab === 'inventory' && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center gap-2">
                {[
                  { id: 'all' as const, label: 'All Items' },
                  { id: 'crop' as const, label: 'Harvest & Produce' },
                  { id: 'seed' as const, label: 'Seeds' },
                  { id: 'consumable' as const, label: 'Rations & Tonics' },
                  { id: 'resource' as const, label: 'Timber, Ores & Drops' },
                ].map((f) => (
                  <button
                    key={f.id}
                    onClick={() => {
                      soundEngine.playUiToggle();
                      setInvFilter(f.id);
                    }}
                    className={`px-3 py-1.5 text-xs font-semibold border whitespace-nowrap cursor-pointer ${
                      invFilter === f.id
                        ? 'bg-[#2d6a4f] border-[#52b788] text-white'
                        : 'bg-[#10171d] border-white/10 text-slate-300 hover:border-white/25'
                    }`}
                  >
                    {f.label}
                  </button>
                ))}
              </div>

              {filteredOwned.length === 0 ? (
                <div className="p-8 text-center bg-[#10171d] border border-white/10 text-sm text-slate-400">
                  No items in this category right now. Farm crops, tend livestock, or explore the wilds!
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {filteredOwned.map((id) => {
                    const def = ITEMS[id];
                    const qty = world.inventory[id] || 0;
                    const linkedCrop = (Object.values(CROPS) as (typeof CROPS)[CropId][]).find(
                      (c) => c.seedId === id
                    );
                    const canEat = Boolean(def.healHp || def.healStamina);

                    return (
                      <div
                        key={id}
                        className="flex items-center justify-between gap-3 p-3.5 bg-[#10171d] border border-white/10"
                      >
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <span
                              className="w-3 h-3 shrink-0 inline-block border border-black/40"
                              style={{ backgroundColor: def.color }}
                            />
                            <span className="text-sm font-semibold text-white truncate">
                              {def.name}
                            </span>
                            <span className="font-mono-num text-xs font-bold text-[#fde047]">
                              x{qty}
                            </span>
                          </div>
                          <p className="text-xs text-slate-400 mt-1 line-clamp-1">
                            {CATEGORY_LABEL[def.category]} · Sells {def.sellPrice}g
                            {def.healHp ? ` · +${def.healHp} HP` : ''}
                          </p>
                        </div>

                        <div className="flex items-center gap-1.5 shrink-0">
                          {linkedCrop && (
                            <button
                              onClick={() => {
                                soundEngine.playUiClick();
                                onSelectSeed(linkedCrop.id);
                                onClose();
                              }}
                              className="px-2.5 py-1.5 bg-[#2d6a4f] hover:bg-[#388060] border border-[#52b788]/60 text-xs font-semibold text-white whitespace-nowrap cursor-pointer"
                            >
                              Equip Seed
                            </button>
                          )}
                          {canEat && (
                            <button
                              onClick={() => onEatFood(id)}
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 bg-[#1e3a2f] hover:bg-[#274b3d] border border-[#52b788]/50 text-xs font-semibold text-[#d1fae5] whitespace-nowrap cursor-pointer"
                            >
                              <Utensils className="w-3 h-3" />
                              Use
                            </button>
                          )}
                          <button
                            onClick={() => onTransferWarehouse(id, qty, true)}
                            title="Move all to Storage Warehouse"
                            className="px-2.5 py-1.5 bg-[#24323f] hover:bg-[#314454] border border-white/15 text-xs font-semibold text-slate-200 whitespace-nowrap cursor-pointer"
                          >
                            Store
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {tab === 'warehouse' && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3 p-3.5 bg-[#10171d] border border-[#c4a46c]/35">
                <div>
                  <p className="text-sm font-semibold text-[#fef3c7]">
                    Village Storage Warehouse
                  </p>
                  <p className="text-xs text-slate-400">
                    Keep harvested crops, timber, ores, and reserve supplies safely organized between harvests.
                  </p>
                </div>
                <button
                  onClick={onDepositAllCrops}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-[#2d6a4f] hover:bg-[#388060] border border-[#52b788] text-xs font-semibold text-white whitespace-nowrap cursor-pointer"
                >
                  <ArrowRightLeft className="w-3.5 h-3.5" />
                  Store All Crops &amp; Produce
                </button>
              </div>

              {warehouseActiveItems.length === 0 ? (
                <div className="p-8 text-center bg-[#10171d] border border-white/10 text-sm text-slate-400">
                  Both your pack and the warehouse are empty.
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {warehouseActiveItems.map((id) => {
                    const def = ITEMS[id];
                    const inPack = world.inventory[id] || 0;
                    const inStore = world.warehouse[id] || 0;
                    return (
                      <div
                        key={id}
                        className="flex items-center justify-between gap-3 p-3 bg-[#10171d] border border-white/10"
                      >
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <span
                              className="w-3 h-3 shrink-0 inline-block border border-black/40"
                              style={{ backgroundColor: def.color }}
                            />
                            <span className="text-sm font-semibold text-white truncate">
                              {def.name}
                            </span>
                          </div>
                          <div className="text-xs text-slate-400 mt-1 font-mono-num">
                            Pack: <span className="text-white">{inPack}</span> · Warehouse:{' '}
                            <span className="text-[#fde047]">{inStore}</span>
                          </div>
                        </div>

                        <div className="flex items-center gap-1.5 shrink-0">
                          <button
                            disabled={inPack <= 0}
                            onClick={() => onTransferWarehouse(id, inPack, true)}
                            className="px-2.5 py-1.5 bg-[#24323f] hover:bg-[#314454] disabled:opacity-35 disabled:cursor-not-allowed border border-white/15 text-xs font-semibold text-white whitespace-nowrap cursor-pointer"
                          >
                            Store All
                          </button>
                          <button
                            disabled={inStore <= 0}
                            onClick={() => onTransferWarehouse(id, inStore, false)}
                            className="px-2.5 py-1.5 bg-[#b45309]/85 hover:bg-[#d97706] disabled:opacity-35 disabled:cursor-not-allowed border border-[#fbbf24]/50 text-xs font-semibold text-white whitespace-nowrap cursor-pointer"
                          >
                            Take All
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {tab === 'crops' && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2 p-3.5 bg-[#10171d] border border-[#52b788]/35">
                <div>
                  <p className="text-sm font-semibold text-[#fef3c7]">
                    Irrigated Farm Plots (South-East District)
                  </p>
                  <p className="text-xs text-slate-400">
                    Crops grow in 4 stages inside fenced rectangular plots. Water daily at the center Irrigation Barrel.
                  </p>
                </div>
                <span className="font-mono-num text-xs text-[#4ade80] font-semibold">
                  Active Seed: {CROPS[world.selectedSeed].name} ({world.inventory[CROPS[world.selectedSeed].seedId] || 0})
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {FARM_BEDS.map((bed) => {
                  const totalTiles = (bed.maxTx - bed.minTx + 1) * (bed.maxTy - bed.minTy + 1);
                  let tilled = 0;
                  let watered = 0;
                  let planted = 0;
                  let ready = 0;
                  const cropSummary: Record<string, number> = {};

                  for (let ty = bed.minTy; ty <= bed.maxTy; ty++) {
                    for (let tx = bed.minTx; tx <= bed.maxTx; tx++) {
                      const pl = world.plots[`${tx},${ty}`];
                      if (!pl) continue;
                      if (pl.tilled) tilled += 1;
                      if (pl.watered) watered += 1;
                      if (pl.cropId) {
                        planted += 1;
                        if (pl.growth >= 1) ready += 1;
                        cropSummary[CROPS[pl.cropId].name] = (cropSummary[CROPS[pl.cropId].name] || 0) + 1;
                      }
                    }
                  }

                  return (
                    <div
                      key={bed.id}
                      className="p-4 bg-[#10171d] border border-white/15 space-y-3"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <h3 className="font-pixel text-sm text-[#fef3c7]">{bed.label}</h3>
                        <span className="text-xs text-[#86efac] font-semibold">
                          {bed.kind === 'orchard' ? 'Fruit & Botanical' : 'Grain & Roots'}
                        </span>
                      </div>

                      <div className="grid grid-cols-3 gap-2 py-2 border-y border-white/10 text-xs font-mono-num">
                        <div>
                          <div className="text-slate-400">Tilled</div>
                          <div className="text-white font-semibold mt-0.5">
                            {tilled}/{totalTiles}
                          </div>
                        </div>
                        <div>
                          <div className="text-slate-400">Watered</div>
                          <div className="text-[#38bdf8] font-semibold mt-0.5">
                            {watered}/{tilled || totalTiles}
                          </div>
                        </div>
                        <div>
                          <div className="text-slate-400">Ready</div>
                          <div className="text-[#fde047] font-semibold mt-0.5">
                            {ready}/{planted}
                          </div>
                        </div>
                      </div>

                      <div className="text-xs text-slate-300">
                        {Object.keys(cropSummary).length === 0
                          ? 'Open tilled beds ready for planting.'
                          : Object.entries(cropSummary)
                              .map(([name, cnt]) => `${cnt}x ${name}`)
                              .join(' · ')}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {tab === 'livestock' && (
            <div className="space-y-5">
              {/* Egg Incubator Section */}
              <div className="p-4 bg-[#10171d] border border-[#fbbf24]/35 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h3 className="font-pixel text-sm text-[#fef3c7]">
                      Chicken Coop Egg Hatchery
                    </h3>
                    <p className="text-xs text-slate-400 mt-0.5">
                      Incubate Farm Eggs to hatch young pullets that mature in the fenced Coop Yard ({world.incubatingEggs.length}/4 slots).
                    </p>
                  </div>
                  <button
                    disabled={
                      world.incubatingEggs.length >= 4 ||
                      (world.inventory.prod_egg || 0) < 1 ||
                      world.animals.length >= 16
                    }
                    onClick={onIncubateEgg}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-[#b45309] hover:bg-[#d97706] disabled:opacity-40 disabled:cursor-not-allowed border border-[#fbbf24] text-xs font-semibold text-white whitespace-nowrap cursor-pointer font-mono-num"
                  >
                    <Egg className="w-3.5 h-3.5" />
                    Incubate Egg ({world.inventory.prod_egg || 0} owned)
                  </button>
                </div>

                {world.incubatingEggs.length > 0 && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
                    {world.incubatingEggs.map((egg, idx) => {
                      const pct = Math.min(100, Math.round(egg.progress * 100));
                      const secLeft = Math.max(1, Math.ceil((1 - egg.progress) * egg.duration));
                      return (
                        <div
                          key={egg.id}
                          className="p-2.5 bg-[#0b1015] border border-white/10 space-y-1.5"
                        >
                          <div className="flex items-center justify-between text-xs font-mono-num">
                            <span className="text-[#fde68a] font-semibold">
                              Nest #{idx + 1} · Incubating
                            </span>
                            <span className="text-slate-300">
                              {pct}% · {secLeft}s
                            </span>
                          </div>
                          <div className="w-full h-2 bg-[#161f27] overflow-hidden">
                            <div
                              className="h-full bg-[#fbbf24] transition-all duration-200"
                              style={{ width: `${pct}%` }}
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Herd & Coop Directory */}
              <div className="space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-300 font-mono-num">
                  <span>
                    Total Livestock: {world.animals.length}/16 · Ready to Collect: {readyProduceCount} · Growing Young: {youngCount}
                  </span>
                  <span>Fodder in Pack: {world.inventory.fodder || 0}</span>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {world.animals.map((a) => {
                    const def = ANIMALS[a.type];
                    const isYoung = a.stage === 'young';
                    const agePct = Math.min(100, Math.round((a.ageProgress || 0) * 100));
                    const prodPct = Math.min(100, Math.round(a.produceProgress * 100));
                    return (
                      <div
                        key={a.id}
                        className="p-3.5 bg-[#10171d] border border-white/10 space-y-2"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <div>
                            <span className="text-sm font-semibold text-white">{a.name}</span>
                            <span className="text-xs text-slate-400 ml-2">
                              {def.name} · {isYoung ? 'Young' : 'Adult'}
                            </span>
                          </div>
                          <span
                            className={`text-xs font-semibold font-mono-num ${
                              a.hasProduce
                                ? 'text-[#fde047]'
                                : isYoung
                                  ? 'text-[#38bdf8]'
                                  : 'text-slate-300'
                            }`}
                          >
                            {a.hasProduce
                              ? `${def.produceName} Ready`
                              : isYoung
                                ? `Growing ${agePct}%`
                                : `${def.produceName} ${prodPct}%`}
                          </span>
                        </div>

                        <div className="flex items-center gap-2 text-xs font-mono-num text-slate-400">
                          <Heart className="w-3.5 h-3.5 text-rose-400 shrink-0" />
                          <span>Hunger {Math.round(a.hunger)}%</span>
                          <div className="flex-1 h-2 bg-[#090d12] border border-white/10 overflow-hidden">
                            <div
                              className={`h-full ${a.hunger < 30 ? 'bg-rose-500' : 'bg-[#4ade80]'}`}
                              style={{ width: `${Math.max(0, Math.min(100, a.hunger))}%` }}
                            />
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
