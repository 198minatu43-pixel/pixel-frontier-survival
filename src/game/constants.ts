import type {
  AnimalDef,
  AnimalType,
  BiomeId,
  CraftRecipe,
  CropDef,
  CropId,
  DefenseType,
  GameSettings,
  HudConfig,
  ItemDef,
  ItemId,
  ToolId,
} from './types.ts';

export const TILE_SIZE = 32;
// Vast Open World (120 x 90 tiles = 3840 x 2880 px)
export const WORLD_COLS = 120;
export const WORLD_ROWS = 90;
export const WORLD_WIDTH = WORLD_COLS * TILE_SIZE;
export const WORLD_HEIGHT = WORLD_ROWS * TILE_SIZE;

// Central Planned Village inside the Open World (tx: 40..80, ty: 31..61)
export const VILLAGE_BOUNDS = { minTx: 40, maxTx: 80, minTy: 31, maxTy: 61 };
export const VILLAGE_CENTER = { tx: 60, ty: 42 };

// North Residential Avenue: 4 side-by-side homestead cottages (6 tiles apart)
export const HOME_SLOTS: { tx: number; ty: number; roofMain: string; roofMid: string; roofLight: string }[] = [
  { tx: 47, ty: 35, roofMain: '#991b1b', roofMid: '#b91c1c', roofLight: '#dc2626' },
  { tx: 53, ty: 35, roofMain: '#1e40af', roofMid: '#1d4ed8', roofLight: '#3b82f6' },
  { tx: 59, ty: 35, roofMain: '#065f46', roofMid: '#047857', roofLight: '#10b981' },
  { tx: 65, ty: 35, roofMain: '#92400e', roofMid: '#b45309', roofLight: '#f59e0b' },
];
export const HOUSE_TILE = { tx: HOME_SLOTS[0].tx, ty: HOME_SLOTS[0].ty };

// Village Service Buildings (well-spaced around Central Square & Districts)
export const MARKET_TILE = { tx: 72, ty: 36 }; // General Store (walk-in interior)
export const PRODUCE_STALL_TILE = { tx: 72, ty: 41 }; // Fruit & Vegetable Market Stand
export const WORKSHOP_TILE = { tx: 48, ty: 41 }; // Crafting Workshop & Smithy
export const WAREHOUSE_TILE = { tx: 64, ty: 44 }; // Crop & Supply Storage Warehouse
export const WELL_TILE = { tx: 60, ty: 41 }; // Central Stone Well
export const BARN_TILE = { tx: 46, ty: 48 }; // Dairy Cow & Goat Barn
export const COOP_TILE = { tx: 46, ty: 55 }; // Poultry Chicken Coop
export const FEED_TROUGH_TILE = { tx: 52, ty: 49 }; // Livestock Feeding Trough
export const WATER_TROUGH_TILE = { tx: 52, ty: 52 }; // Livestock Water Trough
export const FARM_TROUGH_TILE = { tx: 67, ty: 51 }; // Farm Irrigation Water Barrel
export const SHRINE_TILE = { tx: 26, ty: 72 }; // Twilight Mire Crystal Shrine

// Village Road & Plaza Tiles
export const VILLAGE_GATE_SOUTH = { minTx: 57, maxTx: 59, ty: 61 };
export const VILLAGE_GATE_WEST = { tx: 40, minTy: 41, maxTy: 43 };
export const VILLAGE_GATE_EAST = { tx: 80, minTy: 41, maxTy: 43 };

// Livestock Sanctuary (Fenced, South-West Village District)
export const PASTURE_BOUNDS = { minTx: 43, maxTx: 56, minTy: 46, maxTy: 58 };
export const CATTLE_PEN_BOUNDS = { minTx: 44, maxTx: 55, minTy: 47, maxTy: 52 };
export const POULTRY_PEN_BOUNDS = { minTx: 44, maxTx: 55, minTy: 54, maxTy: 57 };

// Irrigated Farming District (Fenced, South-East Village District)
export const FARM_BOUNDS = { minTx: 60, maxTx: 76, minTy: 46, maxTy: 58 };

// Designated Rectangular Crop Plots (Vegetables & Grains vs Fruit & Botanical Terrace)
export interface FarmBedRect {
  id: string;
  label: string;
  kind: 'vegetable' | 'orchard';
  minTx: number;
  maxTx: number;
  minTy: number;
  maxTy: number;
}

export const FARM_BEDS: FarmBedRect[] = [
  { id: 'veg_west_north', label: 'Grain Field A', kind: 'vegetable', minTx: 62, maxTx: 65, minTy: 48, maxTy: 50 },
  { id: 'veg_east_north', label: 'Root Field B', kind: 'vegetable', minTx: 69, maxTx: 73, minTy: 48, maxTy: 50 },
  { id: 'orchard_west_south', label: 'Berry Terrace', kind: 'orchard', minTx: 62, maxTx: 65, minTy: 53, maxTy: 56 },
  { id: 'orchard_east_south', label: 'Botanical Plot', kind: 'orchard', minTx: 69, maxTx: 73, minTy: 53, maxTy: 56 },
];

export function getFarmBedAt(tx: number, ty: number): FarmBedRect | null {
  for (const bed of FARM_BEDS) {
    if (tx >= bed.minTx && tx <= bed.maxTx && ty >= bed.minTy && ty <= bed.maxTy) {
      return bed;
    }
  }
  return null;
}

export function isTileInDesignatedFarmPlot(tx: number, ty: number): boolean {
  return getFarmBedAt(tx, ty) !== null;
}

export const HOUSE_INTERIOR_SIZE = { w: 480, h: 340 };
export const SHOP_INTERIOR_SIZE = { w: 544, h: 360 };

export const DAY_CYCLE_SECONDS = 145;

export function getBiomeAt(tx: number, ty: number): BiomeId {
  if (
    tx >= VILLAGE_BOUNDS.minTx &&
    tx <= VILLAGE_BOUNDS.maxTx &&
    ty >= VILLAGE_BOUNDS.minTy &&
    ty <= VILLAGE_BOUNDS.maxTy
  ) {
    return 'village';
  }
  if (ty >= 64) return 'mire';
  if (tx >= 83) return 'quarry';
  if (tx < 38 && ty >= 50) return 'plains';
  return 'forest';
}

export const BIOME_NAMES: Record<BiomeId, string> = {
  village: 'Verdant Village',
  forest: 'Whispering Woods',
  quarry: 'Sunstone Quarry',
  mire: 'Twilight Mire',
  plains: 'Golden Plains',
};

export const DEFAULT_HUD_CONFIG: HudConfig = {
  joystickMode: 'auto',
  joystickSide: 'left',
  joystickSize: 116,
  actionScale: 1.0,
  hudOpacity: 0.92,
  hotbarDock: 'auto',
  joystickOffset: { x: 0, y: 0 },
  actionsOffset: { x: 0, y: 0 },
  hotbarOffset: { x: 0, y: 0 },
  compactHud: false,
};

export const DEFAULT_SETTINGS: GameSettings = {
  playerName: 'Sushil',
  masterVolume: 0.75,
  sfxVolume: 0.85,
  musicVolume: 0.45,
  muted: false,
  difficulty: 'survival',
  showMinimap: true,
  showFloatingText: true,
  showHints: true,
  hud: DEFAULT_HUD_CONFIG,
};

export const CROPS: Record<CropId, CropDef> = {
  wheat: {
    id: 'wheat',
    seedId: 'seed_wheat',
    harvestId: 'crop_wheat',
    name: 'Golden Wheat',
    rarity: 'Common',
    growTime: 18,
    seedPrice: 6,
    sellPrice: 18,
    healHp: 8,
    healStamina: 18,
    yieldMin: 1,
    yieldMax: 2,
    description: 'Staple grain crop. Great for bread, feeding cattle, or trade.',
  },
  turnip: {
    id: 'turnip',
    seedId: 'seed_turnip',
    harvestId: 'crop_turnip',
    name: 'Crisp Turnip',
    rarity: 'Common',
    growTime: 22,
    seedPrice: 10,
    sellPrice: 28,
    healHp: 18,
    healStamina: 26,
    yieldMin: 1,
    yieldMax: 2,
    description: 'Sweet root vegetable that restores stamina in the field.',
  },
  moonberry: {
    id: 'moonberry',
    seedId: 'seed_moonberry',
    harvestId: 'crop_moonberry',
    name: 'Moonberry',
    rarity: 'Rare',
    growTime: 34,
    seedPrice: 28,
    sellPrice: 78,
    healHp: 40,
    healStamina: 45,
    yieldMin: 1,
    yieldMax: 2,
    glowColor: '#38bdf8',
    description: 'Luminescent night berry prized by village alchemists.',
  },
  sunblossom: {
    id: 'sunblossom',
    seedId: 'seed_sunblossom',
    harvestId: 'crop_sunblossom',
    name: 'Sunblossom',
    rarity: 'Rare',
    growTime: 38,
    seedPrice: 36,
    sellPrice: 98,
    healHp: 50,
    healStamina: 50,
    yieldMin: 1,
    yieldMax: 2,
    glowColor: '#fbbf24',
    description: 'Radiant golden bloom that holds warmth against encroaching frost.',
  },
  emberchili: {
    id: 'emberchili',
    seedId: 'seed_emberchili',
    harvestId: 'crop_emberchili',
    name: 'Ember Chili',
    rarity: 'Rare',
    growTime: 42,
    seedPrice: 44,
    sellPrice: 122,
    healHp: 25,
    healStamina: 60,
    yieldMin: 1,
    yieldMax: 2,
    glowColor: '#f97316',
    description: 'Fiery rare pepper. Eating one boosts attack power briefly.',
  },
  crystalroot: {
    id: 'crystalroot',
    seedId: 'seed_crystalroot',
    harvestId: 'crop_crystalroot',
    name: 'Crystal Root',
    rarity: 'Mythic',
    growTime: 52,
    seedPrice: 60,
    sellPrice: 175,
    healHp: 85,
    healStamina: 85,
    yieldMin: 1,
    yieldMax: 2,
    glowColor: '#c084fc',
    description: 'Mythic amethyst tuber infused with ancient earth resonance.',
  },
};

export const ANIMALS: Record<AnimalType, AnimalDef> = {
  hen: {
    type: 'hen',
    name: 'Speckled Hen',
    buyPrice: 65,
    produceId: 'prod_egg',
    produceName: 'Farm Egg',
    produceInterval: 26,
    hungerDuration: 70,
  },
  goat: {
    type: 'goat',
    name: 'Alpine Goat',
    buyPrice: 115,
    produceId: 'prod_goatmilk',
    produceName: 'Goat Milk',
    produceInterval: 34,
    hungerDuration: 80,
  },
  cow: {
    type: 'cow',
    name: 'Dairy Cow',
    buyPrice: 165,
    produceId: 'prod_milk',
    produceName: 'Fresh Milk',
    produceInterval: 40,
    hungerDuration: 90,
  },
};

export const ITEMS: Record<ItemId, ItemDef> = {
  seed_wheat: {
    id: 'seed_wheat',
    name: 'Wheat Seeds',
    category: 'seed',
    buyPrice: 6,
    sellPrice: 3,
    description: 'Plant in tilled soil to grow Golden Wheat.',
    color: '#eab308',
  },
  seed_turnip: {
    id: 'seed_turnip',
    name: 'Turnip Seeds',
    category: 'seed',
    buyPrice: 10,
    sellPrice: 5,
    description: 'Plant in tilled soil to grow Crisp Turnip.',
    color: '#a855f7',
  },
  seed_moonberry: {
    id: 'seed_moonberry',
    name: 'Moonberry Seeds',
    category: 'seed',
    buyPrice: 28,
    sellPrice: 14,
    description: 'Rare glowing seed that yields Moonberries.',
    color: '#38bdf8',
  },
  seed_sunblossom: {
    id: 'seed_sunblossom',
    name: 'Sunblossom Seeds',
    category: 'seed',
    buyPrice: 36,
    sellPrice: 18,
    description: 'Rare golden seeds for Sunblossoms.',
    color: '#f59e0b',
  },
  seed_emberchili: {
    id: 'seed_emberchili',
    name: 'Ember Chili Seeds',
    category: 'seed',
    buyPrice: 44,
    sellPrice: 22,
    description: 'Fiery rare pepper seeds.',
    color: '#ef4444',
  },
  seed_crystalroot: {
    id: 'seed_crystalroot',
    name: 'Crystal Root Seeds',
    category: 'seed',
    buyPrice: 60,
    sellPrice: 30,
    description: 'Mythic crystalline root seed.',
    color: '#c084fc',
  },
  crop_wheat: {
    id: 'crop_wheat',
    name: 'Golden Wheat',
    category: 'crop',
    sellPrice: 18,
    healHp: 8,
    healStamina: 18,
    description: 'Harvested wheat. Eat, bake bread, sell, or feed cattle.',
    color: '#facc15',
  },
  crop_turnip: {
    id: 'crop_turnip',
    name: 'Crisp Turnip',
    category: 'crop',
    sellPrice: 28,
    healHp: 18,
    healStamina: 26,
    description: 'Fresh turnip. Restores energy and sells well.',
    color: '#c084fc',
  },
  crop_moonberry: {
    id: 'crop_moonberry',
    name: 'Moonberry',
    category: 'crop',
    sellPrice: 78,
    healHp: 40,
    healStamina: 45,
    description: 'Rare glowing berry. High market value.',
    color: '#38bdf8',
  },
  crop_sunblossom: {
    id: 'crop_sunblossom',
    name: 'Sunblossom',
    category: 'crop',
    sellPrice: 98,
    healHp: 50,
    healStamina: 50,
    description: 'Radiant flower sought by collectors.',
    color: '#fbbf24',
  },
  crop_emberchili: {
    id: 'crop_emberchili',
    name: 'Ember Chili',
    category: 'crop',
    sellPrice: 122,
    healHp: 25,
    healStamina: 60,
    buffAttack: 15,
    description: 'Grants +40% attack power for 15s when eaten.',
    color: '#f97316',
  },
  crop_crystalroot: {
    id: 'crop_crystalroot',
    name: 'Crystal Root',
    category: 'crop',
    sellPrice: 175,
    healHp: 85,
    healStamina: 85,
    description: 'Mythic root worth a small fortune.',
    color: '#d8b4fe',
  },
  prod_egg: {
    id: 'prod_egg',
    name: 'Farm Egg',
    category: 'produce',
    sellPrice: 26,
    healHp: 22,
    healStamina: 28,
    description: 'Laid by happy hens. Nutritious and valuable.',
    color: '#fde68a',
  },
  prod_goatmilk: {
    id: 'prod_goatmilk',
    name: 'Goat Milk',
    category: 'produce',
    sellPrice: 54,
    healHp: 42,
    healStamina: 40,
    description: 'Creamy alpine goat milk. Great healing & profit.',
    color: '#f1f5f9',
  },
  prod_milk: {
    id: 'prod_milk',
    name: 'Fresh Milk',
    category: 'produce',
    sellPrice: 68,
    healHp: 55,
    healStamina: 50,
    description: 'Rich dairy cow milk. Restores vitality fast.',
    color: '#ffffff',
  },
  fodder: {
    id: 'fodder',
    name: 'Animal Fodder',
    category: 'resource',
    buyPrice: 8,
    sellPrice: 4,
    description: 'Nutritious hay & grain bundle to feed cows, goats, and hens.',
    color: '#d97706',
  },
  wood: {
    id: 'wood',
    name: 'Timber Log',
    category: 'resource',
    buyPrice: 12,
    sellPrice: 6,
    description: 'Chopped timber for walls, floors, torches, and towers.',
    color: '#92400e',
  },
  stone: {
    id: 'stone',
    name: 'Quarry Stone',
    category: 'resource',
    buyPrice: 15,
    sellPrice: 8,
    description: 'Sturdy stone for stone walls, watchtowers, and upgrades.',
    color: '#94a3b8',
  },
  iron_ore: {
    id: 'iron_ore',
    name: 'Iron Ore',
    category: 'resource',
    buyPrice: 32,
    sellPrice: 22,
    description: 'Mined in Sunstone Quarry. Used for strong gear & crafting.',
    color: '#cbd5e1',
  },
  coal: {
    id: 'coal',
    name: 'Ember Coal',
    category: 'resource',
    buyPrice: 18,
    sellPrice: 12,
    description: 'Fuel for torches, campfires, and smelting.',
    color: '#334155',
  },
  crystal_shard: {
    id: 'crystal_shard',
    name: 'Crystal Shard',
    category: 'resource',
    sellPrice: 65,
    description: 'Rare glowing shard mined in Twilight Mire & Quarry.',
    color: '#c084fc',
  },
  shadow_essence: {
    id: 'shadow_essence',
    name: 'Shadow Essence',
    category: 'monster',
    sellPrice: 45,
    description: 'Mysterious dark core dropped by encroaching monsters.',
    color: '#818cf8',
  },
  monster_fang: {
    id: 'monster_fang',
    name: 'Bramble Fang',
    category: 'monster',
    sellPrice: 32,
    description: 'Sharp trophy fang from beasts of the dark woods.',
    color: '#f43f5e',
  },
  potion: {
    id: 'potion',
    name: 'Vitality Tonic',
    category: 'consumable',
    buyPrice: 35,
    sellPrice: 17,
    healHp: 75,
    healStamina: 75,
    description: 'Herbal brew that rapidly restores health & stamina.',
    color: '#10b981',
  },
  cooked_bread: {
    id: 'cooked_bread',
    name: 'Hearth Bread',
    category: 'consumable',
    sellPrice: 42,
    healHp: 45,
    healStamina: 55,
    description: 'Freshly baked warm loaf. Great field ration.',
    color: '#f59e0b',
  },
  cooked_omelet: {
    id: 'cooked_omelet',
    name: 'Farmer Omelet',
    category: 'consumable',
    sellPrice: 68,
    healHp: 65,
    healStamina: 70,
    description: 'Savory egg & turnip omelet cooked over campfire.',
    color: '#fde047',
  },
  cooked_cheese: {
    id: 'cooked_cheese',
    name: 'Aged Village Cheese',
    category: 'consumable',
    sellPrice: 145,
    healHp: 95,
    healStamina: 95,
    buffAttack: 12,
    description: 'Gourmet cheese wheel. Heals deeply & boosts attack!',
    color: '#fcd34d',
  },
};

export const CRAFT_RECIPES: CraftRecipe[] = [
  {
    id: 'recipe_bread',
    name: 'Hearth Bread',
    outputItem: 'cooked_bread',
    outputQty: 1,
    category: 'cooking',
    ingredients: [{ itemId: 'crop_wheat', qty: 2 }],
    description: 'Bake 2 Golden Wheat into Hearth Bread (+45 HP / +55 EN).',
  },
  {
    id: 'recipe_omelet',
    name: 'Farmer Omelet',
    outputItem: 'cooked_omelet',
    outputQty: 1,
    category: 'cooking',
    ingredients: [
      { itemId: 'prod_egg', qty: 2 },
      { itemId: 'crop_turnip', qty: 1 },
    ],
    description: 'Cook a hearty omelet (+65 HP / +70 EN).',
  },
  {
    id: 'recipe_cheese',
    name: 'Aged Village Cheese',
    outputItem: 'cooked_cheese',
    outputQty: 1,
    category: 'cooking',
    ingredients: [
      { itemId: 'prod_milk', qty: 1 },
      { itemId: 'prod_goatmilk', qty: 1 },
    ],
    description: 'Restores 95 HP/EN and boosts attack power!',
  },
  {
    id: 'recipe_tonic',
    name: 'Vitality Tonic',
    outputItem: 'potion',
    outputQty: 1,
    category: 'cooking',
    ingredients: [
      { itemId: 'crop_moonberry', qty: 1 },
      { itemId: 'crystal_shard', qty: 1 },
    ],
    description: 'Brew a glowing healing tonic.',
  },
  {
    id: 'recipe_fodder',
    name: 'Animal Fodder Bundle',
    outputItem: 'fodder',
    outputQty: 4,
    category: 'materials',
    ingredients: [{ itemId: 'crop_wheat', qty: 1 }],
    description: 'Convert 1 Wheat into 4 Animal Fodder for cows, goats & hens.',
  },
  {
    id: 'recipe_blade_iron',
    name: 'Forge Blade Tier +1',
    category: 'gear',
    ingredients: [
      { itemId: 'iron_ore', qty: 5 },
      { itemId: 'coal', qty: 3 },
    ],
    description: 'Smith your sword up a tier using mined Iron Ore & Coal!',
  },
];

export const DEFENSE_COSTS: Record<
  DefenseType,
  { name: string; wood: number; stone: number; gold: number; coal?: number; maxHp: number; solid: boolean; desc: string }
> = {
  wood_floor: {
    name: 'Wood Deck',
    wood: 2,
    stone: 0,
    gold: 0,
    maxHp: 120,
    solid: false,
    desc: 'Walkable timber floor to build roads, camps, and bases anywhere.',
  },
  wood_wall: {
    name: 'Wood Wall',
    wood: 3,
    stone: 0,
    gold: 0,
    maxHp: 180,
    solid: true,
    desc: 'Sturdy timber cabin wall to enclose your own open-world fort.',
  },
  stone_wall: {
    name: 'Stone Wall',
    wood: 0,
    stone: 4,
    gold: 0,
    maxHp: 320,
    solid: true,
    desc: 'Heavy stone fortress wall that holds back armored beasts.',
  },
  torch: {
    name: 'Camp Torch',
    wood: 1,
    stone: 0,
    coal: 1,
    gold: 0,
    maxHp: 80,
    solid: false,
    desc: 'Bright portable torch to light up mines, forests, and night camps.',
  },
  fence: {
    name: 'Oak Barricade',
    wood: 4,
    stone: 0,
    gold: 10,
    maxHp: 160,
    solid: true,
    desc: 'Blocks encroaching monsters from trampling crops.',
  },
  lantern: {
    name: 'Lantern Post',
    wood: 3,
    stone: 2,
    gold: 20,
    maxHp: 120,
    solid: false,
    desc: 'Pushes back darkness at night and weakens nearby wisps.',
  },
  tower: {
    name: 'Arrow Watchtower',
    wood: 8,
    stone: 6,
    gold: 65,
    maxHp: 240,
    solid: true,
    desc: 'Automatically fires bolts at encroaching monsters.',
  },
};

export const TOOL_LIST: { id: ToolId; label: string; key: string; hint: string }[] = [
  { id: 'sword', label: 'Blade', key: '1', hint: 'Slash encroaching monsters' },
  { id: 'hoe', label: 'Hoe', key: '2', hint: 'Till fertile meadow soil' },
  { id: 'water', label: 'Water', key: '3', hint: 'Water crops (refill at Well)' },
  { id: 'scythe', label: 'Scythe', key: '4', hint: 'Harvest crops & cut wild grass' },
  { id: 'axe', label: 'Pick/Axe', key: '5', hint: 'Chop trees, mine ores, break blocks' },
  { id: 'seeds', label: 'Seeds', key: '6', hint: 'Plant selected crop seed' },
  { id: 'feed', label: 'Feed', key: '7', hint: 'Feed & harvest Cow, Goat, Hen' },
  { id: 'build', label: 'Build', key: '8', hint: 'Place Walls, Floors, Torches, Towers' },
];

export const SELL_BONUS_CANDIDATES: ItemId[] = [
  'crop_moonberry',
  'crop_sunblossom',
  'crop_emberchili',
  'crop_crystalroot',
  'prod_milk',
  'prod_goatmilk',
  'prod_egg',
  'shadow_essence',
  'crystal_shard',
];

export const SCARF_PALETTE = [
  '#dc2626',
  '#2563eb',
  '#9333ea',
  '#ea580c',
  '#0891b2',
  '#db2777',
];

export const STORAGE_SETTINGS_KEY = 'vb_sushil_settings_v2';
export const STORAGE_SAVE_KEY = 'vb_sushil_save_v2';
