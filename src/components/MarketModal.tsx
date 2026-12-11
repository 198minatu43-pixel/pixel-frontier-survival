import React, { useEffect, useState } from 'react';
import { X, Coins, ShoppingBag, Sparkles, Shield, ArrowUpCircle } from 'lucide-react';
import { soundEngine } from '../game/audio';
import { ANIMALS, CROPS, ITEMS } from '../game/constants';
import { AnimalType, HudSummary, ItemId } from '../game/types';

export type MarketTab = 'buy' | 'sell' | 'cattle' | 'upgrades';

interface MarketModalProps {
  hud: HudSummary;
  initialTab?: MarketTab;
  onBuyItem: (itemId: ItemId, qty: number) => void;
  onSellItem: (itemId: ItemId, qty: number) => void;
  onSellAllProduce: () => void;
  onBuyAnimal: (type: AnimalType) => void;
  onUpgradeGear: (kind: 'sword' | 'water' | 'boots') => void;
  onClose: () => void;
}

type BuyCategory = 'all' | 'seeds' | 'supplies' | 'materials';
type SellCategory = 'all' | 'produce_crops' | 'dairy_eggs' | 'cooked' | 'ores_drops';

const BUYABLE_IDS: ItemId[] = [
  'seed_wheat',
  'seed_turnip',
  'seed_moonberry',
  'seed_sunblossom',
  'seed_emberchili',
  'seed_crystalroot',
  'fodder',
  'potion',
  'wood',
  'stone',
  'iron_ore',
  'coal',
];

const SELLABLE_IDS: ItemId[] = [
  'crop_wheat',
  'crop_turnip',
  'crop_moonberry',
  'crop_sunblossom',
  'crop_emberchili',
  'crop_crystalroot',
  'prod_egg',
  'prod_goatmilk',
  'prod_milk',
  'cooked_bread',
  'cooked_omelet',
  'cooked_cheese',
  'crystal_shard',
  'iron_ore',
  'coal',
  'shadow_essence',
  'monster_fang',
  'wood',
  'stone',
];

export const MarketModal: React.FC<MarketModalProps> = ({
  hud,
  initialTab = 'buy',
  onBuyItem,
  onSellItem,
  onSellAllProduce,
  onBuyAnimal,
  onUpgradeGear,
  onClose,
}) => {
  const [tab, setTab] = useState<MarketTab>(initialTab);
  const [buyCat, setBuyCat] = useState<BuyCategory>('all');
  const [sellCat, setSellCat] = useState<SellCategory>('all');

  useEffect(() => {
    setTab(initialTab);
  }, [initialTab]);

  const getSellPrice = (id: ItemId) => {
    const base = ITEMS[id].sellPrice;
    return hud.dailyHotItem === id ? Math.round(base * 1.35) : base;
  };

  const hotDef = ITEMS[hud.dailyHotItem];

  const totalSellableValue = SELLABLE_IDS.reduce((acc, id) => {
    const qty = hud.inventory[id] || 0;
    if (id === 'wood' || id === 'stone') return acc;
    return acc + qty * getSellPrice(id);
  }, 0);

  const filteredBuyIds = BUYABLE_IDS.filter((id) => {
    const cat = ITEMS[id].category;
    if (buyCat === 'all') return true;
    if (buyCat === 'seeds') return cat === 'seed';
    if (buyCat === 'supplies') return id === 'fodder' || cat === 'consumable';
    return cat === 'resource' && id !== 'fodder';
  });

  const filteredSellIds = SELLABLE_IDS.filter((id) => {
    const cat = ITEMS[id].category;
    if (sellCat === 'all') return true;
    if (sellCat === 'produce_crops') return cat === 'crop';
    if (sellCat === 'dairy_eggs') return cat === 'produce';
    if (sellCat === 'cooked') return cat === 'consumable';
    return cat === 'resource' || cat === 'monster';
  });

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/75 backdrop-blur-xs p-3 sm:p-6">
      <div className="w-full max-w-4xl max-h-[90vh] flex flex-col bg-[#161f27] border-2 border-[#c4a46c]/60 shadow-2xl">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-4 border-b border-white/10 bg-[#121920]">
          <div>
            <h2 className="font-pixel text-lg sm:text-xl text-[#fef3c7]">
              Village Store &amp; Produce Market
            </h2>
            <p className="text-xs text-slate-300 mt-0.5">
              Daily High Demand: <span className="text-[#fbbf24] font-semibold">{hotDef.name}</span> (+35% sell value)
            </p>
          </div>
          <div className="flex items-center gap-4">
            <div className="flex items-center gap-2 px-3 py-1.5 bg-[#0e141a] border border-[#fbbf24]/40">
              <Coins className="w-4 h-4 text-[#fbbf24]" />
              <span className="font-mono-num text-sm font-bold text-[#fde047]">
                {hud.gold}g
              </span>
            </div>
            <button
              onClick={() => {
                soundEngine.playUiClick();
                onClose();
              }}
              aria-label="Close Market"
              className="p-2 text-slate-300 hover:text-white hover:bg-white/10 cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Navigation Tabs */}
        <div className="flex items-center gap-2 px-5 pt-2.5 border-b border-white/10 bg-[#10171d] overflow-x-auto">
          {[
            { id: 'buy' as const, label: 'General Store', icon: ShoppingBag },
            { id: 'sell' as const, label: 'Fruit & Veg Market', icon: Coins },
            { id: 'cattle' as const, label: 'Livestock Barn', icon: Sparkles },
            { id: 'upgrades' as const, label: 'Gear Upgrades', icon: Shield },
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
          {tab === 'buy' && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center gap-2">
                {[
                  { id: 'all' as const, label: 'All Goods' },
                  { id: 'seeds' as const, label: 'Crop Seeds' },
                  { id: 'supplies' as const, label: 'Fodder & Tonics' },
                  { id: 'materials' as const, label: 'Timber & Ores' },
                ].map((c) => (
                  <button
                    key={c.id}
                    onClick={() => {
                      soundEngine.playUiToggle();
                      setBuyCat(c.id);
                    }}
                    className={`px-3 py-1.5 text-xs font-semibold border whitespace-nowrap cursor-pointer ${
                      buyCat === c.id
                        ? 'bg-[#2d6a4f] border-[#52b788] text-white'
                        : 'bg-[#10171d] border-white/10 text-slate-300 hover:border-white/25'
                    }`}
                  >
                    {c.label}
                  </button>
                ))}
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {filteredBuyIds.map((id) => {
                  const def = ITEMS[id];
                  const price = def.buyPrice || 10;
                  const owned = hud.inventory[id] || 0;
                  const cropInfo = Object.values(CROPS).find((c) => c.seedId === id);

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
                          {cropInfo && (
                            <span className="text-[11px] text-slate-400">
                              · {cropInfo.rarity}
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-slate-400 mt-1 line-clamp-2">
                          {def.description}
                        </p>
                        <div className="text-[11px] text-slate-300 mt-1.5 font-mono-num">
                          In Pack: {owned} {cropInfo ? `· Sells for ${cropInfo.sellPrice}g` : ''}
                        </div>
                      </div>

                      <div className="flex flex-col gap-1.5 shrink-0">
                        <button
                          disabled={hud.gold < price}
                          onClick={() => onBuyItem(id, 1)}
                          className="px-3 py-1.5 bg-[#2d6a4f] hover:bg-[#388060] disabled:opacity-40 disabled:cursor-not-allowed border border-[#52b788]/60 text-xs font-semibold text-white whitespace-nowrap cursor-pointer font-mono-num"
                        >
                          Buy 1 · {price}g
                        </button>
                        <button
                          disabled={hud.gold < price * 5}
                          onClick={() => onBuyItem(id, 5)}
                          className="px-3 py-1 bg-[#1e3a2f] hover:bg-[#274b3d] disabled:opacity-40 disabled:cursor-not-allowed border border-[#52b788]/40 text-[11px] font-semibold text-[#d1fae5] whitespace-nowrap cursor-pointer font-mono-num"
                        >
                          Buy 5 · {price * 5}g
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {tab === 'sell' && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3 p-3.5 bg-[#10171d] border border-[#fbbf24]/30">
                <div>
                  <p className="text-sm font-semibold text-[#fef3c7]">
                    Quick Market Wholesale
                  </p>
                  <p className="text-xs text-slate-400">
                    Sell all harvested fruits, vegetables, milk, eggs, and monster drops (keeps timber &amp; stone).
                  </p>
                </div>
                <button
                  disabled={totalSellableValue <= 0}
                  onClick={onSellAllProduce}
                  className="px-4 py-2 bg-[#b45309] hover:bg-[#d97706] disabled:opacity-40 disabled:cursor-not-allowed border border-[#fbbf24] text-xs sm:text-sm font-semibold text-white whitespace-nowrap cursor-pointer font-mono-num"
                >
                  Sell All Harvest · +{totalSellableValue}g
                </button>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {[
                  { id: 'all' as const, label: 'All Sellables' },
                  { id: 'produce_crops' as const, label: 'Fruits & Vegetables' },
                  { id: 'dairy_eggs' as const, label: 'Milk & Eggs' },
                  { id: 'cooked' as const, label: 'Baked Goods' },
                  { id: 'ores_drops' as const, label: 'Ores & Drops' },
                ].map((c) => (
                  <button
                    key={c.id}
                    onClick={() => {
                      soundEngine.playUiToggle();
                      setSellCat(c.id);
                    }}
                    className={`px-3 py-1.5 text-xs font-semibold border whitespace-nowrap cursor-pointer ${
                      sellCat === c.id
                        ? 'bg-[#b45309] border-[#fbbf24] text-white'
                        : 'bg-[#10171d] border-white/10 text-slate-300 hover:border-white/25'
                    }`}
                  >
                    {c.label}
                  </button>
                ))}
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {filteredSellIds.map((id) => {
                  const def = ITEMS[id];
                  const owned = hud.inventory[id] || 0;
                  const price = getSellPrice(id);
                  const isHot = hud.dailyHotItem === id;

                  return (
                    <div
                      key={id}
                      className={`flex items-center justify-between gap-3 p-3.5 border ${
                        isHot
                          ? 'bg-[#1c1a12] border-[#fbbf24]/50'
                          : 'bg-[#10171d] border-white/10'
                      }`}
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
                          {isHot && (
                            <span className="text-[11px] font-semibold text-[#fbbf24]">
                              +35% Hot
                            </span>
                          )}
                        </div>
                        <div className="text-xs text-slate-400 mt-1 font-mono-num">
                          Owned: {owned} · Unit: {price}g
                        </div>
                      </div>

                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          disabled={owned < 1}
                          onClick={() => onSellItem(id, 1)}
                          className="px-3 py-1.5 bg-[#24323f] hover:bg-[#2e4050] disabled:opacity-35 disabled:cursor-not-allowed border border-white/15 text-xs font-semibold text-white cursor-pointer font-mono-num"
                        >
                          Sell 1
                        </button>
                        <button
                          disabled={owned < 1}
                          onClick={() => onSellItem(id, owned)}
                          className="px-3 py-1.5 bg-[#b45309]/80 hover:bg-[#d97706] disabled:opacity-35 disabled:cursor-not-allowed border border-[#fbbf24]/50 text-xs font-semibold text-white cursor-pointer font-mono-num"
                        >
                          All (+{owned * price}g)
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {tab === 'cattle' && (
            <div className="space-y-4">
              <p className="text-xs sm:text-sm text-slate-300">
                Purchased cows and goats arrive inside the fenced Grazing Pen; hens arrive inside the Chicken Coop Yard. Raising{' '}
                <span className="font-mono-num text-[#4ade80] font-semibold">{hud.animalCount}</span>/16 livestock.
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                {(['hen', 'goat', 'cow'] as AnimalType[]).map((type) => {
                  const def = ANIMALS[type];
                  const prod = ITEMS[def.produceId];
                  const canAfford = hud.gold >= def.buyPrice && hud.animalCount < 16;
                  return (
                    <div
                      key={type}
                      className="flex flex-col justify-between p-4 bg-[#10171d] border border-white/15 space-y-4"
                    >
                      <div>
                        <h3 className="font-pixel text-base text-[#fef3c7]">{def.name}</h3>
                        <p className="text-xs text-slate-400 mt-1.5">
                          Produces <span className="text-white font-medium">{def.produceName}</span> (sells for {prod.sellPrice}g or restores {prod.healHp} HP).
                        </p>
                      </div>
                      <button
                        disabled={!canAfford}
                        onClick={() => onBuyAnimal(type)}
                        className="w-full py-2.5 bg-[#2d6a4f] hover:bg-[#388060] disabled:opacity-40 disabled:cursor-not-allowed border border-[#52b788] text-xs sm:text-sm font-semibold text-white cursor-pointer font-mono-num"
                      >
                        Buy {def.name} · {def.buyPrice}g
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {tab === 'upgrades' && (
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              {/* Sword */}
              {(() => {
                const cost = hud.swordTier === 1 ? 140 : hud.swordTier === 2 ? 320 : 0;
                const label =
                  hud.swordTier === 1
                    ? 'Silver Guardian Blade'
                    : hud.swordTier === 2
                      ? 'Runic Starlight Blade'
                      : 'Max Tier Reached';
                return (
                  <div className="flex flex-col justify-between p-4 bg-[#10171d] border border-white/15 space-y-4">
                    <div>
                      <div className="flex items-center justify-between">
                        <h3 className="font-pixel text-sm text-[#fef3c7]">Combat Blade</h3>
                        <span className="font-mono-num text-xs text-[#38bdf8]">
                          Tier {hud.swordTier}/3
                        </span>
                      </div>
                      <p className="text-xs text-slate-400 mt-2">
                        Increases melee damage against encroaching monsters (+14 ATK per tier).
                      </p>
                    </div>
                    <button
                      disabled={hud.swordTier >= 3 || hud.gold < cost}
                      onClick={() => onUpgradeGear('sword')}
                      className="flex items-center justify-center gap-1.5 w-full py-2.5 bg-[#1d4ed8] hover:bg-[#2563eb] disabled:opacity-40 disabled:cursor-not-allowed border border-[#60a5fa] text-xs font-semibold text-white cursor-pointer font-mono-num"
                    >
                      <ArrowUpCircle className="w-4 h-4" />
                      {hud.swordTier >= 3 ? 'Maxed' : `${label} · ${cost}g`}
                    </button>
                  </div>
                );
              })()}

              {/* Watering Can */}
              {(() => {
                const cost = hud.waterCanTier === 1 ? 110 : hud.waterCanTier === 2 ? 260 : 0;
                const label =
                  hud.waterCanTier === 1
                    ? 'Copper 5-Tile Can'
                    : hud.waterCanTier === 2
                      ? 'Runic 3x3 Sprinkler Can'
                      : 'Max Tier Reached';
                return (
                  <div className="flex flex-col justify-between p-4 bg-[#10171d] border border-white/15 space-y-4">
                    <div>
                      <div className="flex items-center justify-between">
                        <h3 className="font-pixel text-sm text-[#fef3c7]">Watering Can</h3>
                        <span className="font-mono-num text-xs text-[#38bdf8]">
                          Tier {hud.waterCanTier}/3
                        </span>
                      </div>
                      <p className="text-xs text-slate-400 mt-2">
                        Waters multiple adjacent plots at once and doubles water capacity.
                      </p>
                    </div>
                    <button
                      disabled={hud.waterCanTier >= 3 || hud.gold < cost}
                      onClick={() => onUpgradeGear('water')}
                      className="flex items-center justify-center gap-1.5 w-full py-2.5 bg-[#0284c7] hover:bg-[#0ea5e9] disabled:opacity-40 disabled:cursor-not-allowed border border-[#7dd3fc] text-xs font-semibold text-white cursor-pointer font-mono-num"
                    >
                      <ArrowUpCircle className="w-4 h-4" />
                      {hud.waterCanTier >= 3 ? 'Maxed' : `${label} · ${cost}g`}
                    </button>
                  </div>
                );
              })()}

              {/* Boots */}
              {(() => {
                const cost = hud.bootsTier === 1 ? 100 : hud.bootsTier === 2 ? 240 : 0;
                const label =
                  hud.bootsTier === 1
                    ? 'Scout Leather Boots'
                    : hud.bootsTier === 2
                      ? 'Windrunner Boots'
                      : 'Max Tier Reached';
                return (
                  <div className="flex flex-col justify-between p-4 bg-[#10171d] border border-white/15 space-y-4">
                    <div>
                      <div className="flex items-center justify-between">
                        <h3 className="font-pixel text-sm text-[#fef3c7]">Traveler Boots</h3>
                        <span className="font-mono-num text-xs text-[#38bdf8]">
                          Tier {hud.bootsTier}/3
                        </span>
                      </div>
                      <p className="text-xs text-slate-400 mt-2">
                        Boosts village movement speed for faster farming and monster kiting.
                      </p>
                    </div>
                    <button
                      disabled={hud.bootsTier >= 3 || hud.gold < cost}
                      onClick={() => onUpgradeGear('boots')}
                      className="flex items-center justify-center gap-1.5 w-full py-2.5 bg-[#2d6a4f] hover:bg-[#388060] disabled:opacity-40 disabled:cursor-not-allowed border border-[#52b788] text-xs font-semibold text-white cursor-pointer font-mono-num"
                    >
                      <ArrowUpCircle className="w-4 h-4" />
                      {hud.bootsTier >= 3 ? 'Maxed' : `${label} · ${cost}g`}
                    </button>
                  </div>
                );
              })()}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
