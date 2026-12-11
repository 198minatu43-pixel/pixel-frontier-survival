import * as THREE from 'three';
import {
  ArmorSlotKind,
  BlockId,
  BlockMaterialSound,
  InventorySlot,
  ItemCategory,
  ItemKey,
  PlayerSkinDef,
  PlayerSkinId,
  PotionEffectId,
  ToolCategory,
  ToolTier,
} from './types3d';

export interface BlockDef {
  id: BlockId;
  name: string;
  solid: boolean;
  transparent: boolean;
  liquid?: boolean;
  rail?: boolean;
  crop?: boolean;
  torch?: boolean;
  fence?: boolean;
  door?: boolean;
  climbable?: boolean;
  gate?: boolean;
  sapling?: boolean;
  cactus?: boolean;
  lilyPad?: boolean;
  redstone?: boolean;
  workstation?: boolean;
  hardness: number; // baseline mining resistance (seconds at power 1.0)
  preferredTool: 'pickaxe' | 'axe' | 'shovel' | 'hoe' | 'shears' | 'any';
  minTier: ToolTier;
  requireToolForDrop: boolean;
  materialSound: BlockMaterialSound;
  dropItem: ItemKey | null;
  emissive?: number;
  uvTop: number;
  uvSide: number;
  uvBottom: number;
}

export interface ItemDef3D {
  id: ItemKey;
  name: string;
  category: ItemCategory;
  description: string;
  stackSize: number;
  color: string;
  accent: string;
  placeBlock?: BlockId;
  toolKind?: Exclude<ToolCategory, 'hand'>;
  toolTier?: ToolTier;
  toolPower?: number;
  maxDurability?: number;
  weaponDamage?: number;
  attackSpeedSec?: number;
  attackReach?: number;
  knockback?: number;
  armorSlot?: ArmorSlotKind;
  armorDefense?: number;
  foodRestore?: number;
  healHp?: number;
  potionEffect?: PotionEffectId;
  smeltOutput?: ItemKey;
  fuelSeconds?: number;
  buyPrice?: number;
  sellPrice: number;
  uvTile?: number;
}

export const TIER_NAMES: Record<ToolTier, string> = {
  0: 'Bare Hand',
  1: 'Wooden',
  2: 'Stone',
  3: 'Iron',
  4: 'Gold',
  5: 'Diamond',
  6: 'Crystal',
};

export const PLAYER_SKINS: PlayerSkinDef[] = [
  {
    id: 'ranger',
    name: 'Ranger Sushil',
    title: 'Village Guardian',
    skinColor: '#eab68b',
    hairColor: '#2c1d12',
    shirtColor: '#2d6a4f',
    pantsColor: '#334155',
    accentColor: '#fbbf24',
  },
  {
    id: 'farmer',
    name: 'Amber Harvester',
    title: 'Master Grower',
    skinColor: '#f1c29b',
    hairColor: '#9a3412',
    shirtColor: '#d97706',
    pantsColor: '#1e3a8a',
    accentColor: '#fde047',
  },
  {
    id: 'explorer',
    name: 'Crystal Delver',
    title: 'Cavern Scout',
    skinColor: '#d89d72',
    hairColor: '#1e293b',
    shirtColor: '#0284c7',
    pantsColor: '#1f2937',
    accentColor: '#38bdf8',
  },
  {
    id: 'knight',
    name: 'Iron Sentinel',
    title: 'Bastion Shield',
    skinColor: '#e5b28a',
    hairColor: '#475569',
    shirtColor: '#94a3b8',
    pantsColor: '#475569',
    accentColor: '#ef4444',
  },
  {
    id: 'druid',
    name: 'Forest Weaver',
    title: 'Wilds Keeper',
    skinColor: '#c98b63',
    hairColor: '#064e3b',
    shirtColor: '#15803d',
    pantsColor: '#451a03',
    accentColor: '#a855f7',
  },
  {
    id: 'engineer',
    name: 'Rail Pioneer',
    title: 'Minecart Builder',
    skinColor: '#ecc098',
    hairColor: '#78350f',
    shirtColor: '#b91c1c',
    pantsColor: '#1e293b',
    accentColor: '#f59e0b',
  },
];

export function getSkinById(id: PlayerSkinId): PlayerSkinDef {
  return PLAYER_SKINS.find((s) => s.id === id) || PLAYER_SKINS[0];
}

export const HAIR_STYLES: { id: 'swept' | 'spiky' | 'bob' | 'crownCut' | 'long' | 'short'; label: string }[] = [
  { id: 'swept', label: 'Swept Fringe' },
  { id: 'spiky', label: 'Spiky Hero' },
  { id: 'bob', label: 'Ranger Bob' },
  { id: 'crownCut', label: 'Royal Trim' },
  { id: 'long', label: 'Long Mane' },
  { id: 'short', label: 'Buzz Cut' },
];

export const HAIR_COLORS: { id: string; label: string; color: string }[] = [
  { id: 'chestnut', label: 'Chestnut', color: '#5c2d16' },
  { id: 'midnight', label: 'Midnight', color: '#1e293b' },
  { id: 'copper', label: 'Copper', color: '#9a3412' },
  { id: 'golden', label: 'Golden', color: '#d97706' },
  { id: 'emerald', label: 'Forest', color: '#065f46' },
  { id: 'silver', label: 'Silver', color: '#64748b' },
];

export const SKIN_TONES: { id: string; label: string; color: string }[] = [
  { id: 'fair', label: 'Light Peach', color: '#f5cba7' },
  { id: 'warm', label: 'Warm Sand', color: '#eab68b' },
  { id: 'tan', label: 'Sunlit Tan', color: '#d89d72' },
  { id: 'caramel', label: 'Caramel', color: '#c98b63' },
  { id: 'chestnut', label: 'Chestnut', color: '#a66c48' },
  { id: 'espresso', label: 'Deep Umber', color: '#7c492d' },
];

export const OUTFIT_STYLES: {
  id: 'hoodie' | 'tunic' | 'overalls' | 'jacket' | 'armor' | 'cloak';
  label: string;
  skinId: PlayerSkinId;
}[] = [
  { id: 'hoodie', label: 'S-Hero Hoodie', skinId: 'ranger' },
  { id: 'tunic', label: 'Ranger Tunic', skinId: 'ranger' },
  { id: 'overalls', label: 'Harvester Set', skinId: 'farmer' },
  { id: 'jacket', label: 'Scout Jacket', skinId: 'explorer' },
  { id: 'armor', label: 'Bastion Plate', skinId: 'knight' },
  { id: 'cloak', label: 'Wilds Mantle', skinId: 'druid' },
];

export const OUTFIT_PALETTES: {
  id: string;
  label: string;
  primary: string;
  pants: string;
  accent: string;
}[] = [
  { id: 'cyber', label: 'Cyber Cyan', primary: '#0f172a', pants: '#111827', accent: '#06b6d4' },
  { id: 'emerald', label: 'Verdant Guard', primary: '#2d6a4f', pants: '#334155', accent: '#fbbf24' },
  { id: 'cobalt', label: 'Sky Delver', primary: '#0284c7', pants: '#1e293b', accent: '#38bdf8' },
  { id: 'amber', label: 'Solar Harvest', primary: '#d97706', pants: '#1e3a8a', accent: '#fde047' },
  { id: 'crimson', label: 'Ruby Knight', primary: '#b91c1c', pants: '#1e293b', accent: '#f59e0b' },
  { id: 'amethyst', label: 'Arcane Violet', primary: '#5b21b6', pants: '#1e1b4b', accent: '#c084fc' },
];

export const ACCESSORIES: {
  id: 'none' | 'shades' | 'crown' | 'scarf' | 'headband' | 'backpack';
  label: string;
}[] = [
  { id: 'none', label: 'No Accessory' },
  { id: 'shades', label: 'Hero Shades' },
  { id: 'crown', label: 'Gold Crown' },
  { id: 'scarf', label: 'Traveler Scarf' },
  { id: 'headband', label: 'Explorer Band' },
  { id: 'backpack', label: 'Timber Pack' },
];

export function resolveCharacterCustomization(
  skinId: PlayerSkinId,
  custom?: import('./types3d').CharacterCustomization
): import('./types3d').CharacterCustomization {
  if (custom) return custom;
  const base = getSkinById(skinId);
  return {
    hairStyle: 'swept',
    hairColor: base.hairColor,
    skinTone: base.skinColor,
    outfitStyle: skinId === 'knight' ? 'armor' : skinId === 'farmer' ? 'overalls' : skinId === 'druid' ? 'cloak' : skinId === 'explorer' ? 'jacket' : 'hoodie',
    primaryColor: skinId === 'ranger' ? '#0f172a' : base.shirtColor,
    pantsColor: skinId === 'ranger' ? '#111827' : base.pantsColor,
    accentColor: skinId === 'ranger' ? '#06b6d4' : base.accentColor,
    accessory: 'none',
  };
}

// Tile indices inside the 16x16 procedural atlas (256 tiles of 16x16 pixels = 256x256 texture)
export const ATLAS_GRID = 16;
export const TILE_PX = 16;

export const TILES = {
  GRASS_TOP: 0,
  GRASS_SIDE: 1,
  DIRT: 2,
  STONE: 3,
  COBBLESTONE: 4,
  SAND: 5,
  SNOW: 6,
  ICE: 7,
  WATER: 8,
  OAK_LOG_TOP: 9,
  OAK_LOG_SIDE: 10,
  OAK_LEAVES: 11,
  PINE_LOG_SIDE: 12,
  PINE_LEAVES: 13,
  OAK_PLANKS: 14,
  BRICKS: 15,
  GLASS: 16,
  COAL_ORE: 17,
  IRON_ORE: 18,
  GOLD_ORE: 19,
  DIAMOND_ORE: 20,
  CRYSTAL_ORE: 21,
  CRAFT_TOP: 22,
  CRAFT_SIDE: 23,
  FURNACE_FRONT: 24,
  FURNACE_SIDE: 25,
  CHEST_FRONT: 26,
  CHEST_SIDE: 27,
  TORCH: 28,
  FARMLAND: 29,
  WHEAT: 30,
  BERRY: 31,
  FENCE: 32,
  DOOR: 33,
  RAIL_STRAIGHT: 34,
  RAIL_CORNER: 35,
  RAIL_POWERED: 36,
  CRYSTAL_BLOCK: 37,
  BEDROCK: 38,
  BED_TOP: 39,
  BED_SIDE: 40,
  LADDER: 41,
  CAMPFIRE: 42,
  STAIRS: 43,
  FENCE_GATE: 44,
  SIGN: 45,
  FOOD_CRATE: 46,
  CARROT: 47,
  WHEAT_YOUNG: 48,
  CARROT_YOUNG: 49,
  SHOP_COUNTER: 50,
  GRAVEL: 51,
  OBSIDIAN: 52,
  DEEPSLATE: 53,
  COBBLED_DEEPSLATE: 54,
  COPPER_ORE: 55,
  TIN_ORE: 56,
  REDSTONE_ORE: 57,
  LAPIS_ORE: 58,
  EMERALD_ORE: 59,
  DEEPSLATE_IRON_ORE: 60,
  DEEPSLATE_GOLD_ORE: 61,
  DEEPSLATE_DIAMOND_ORE: 62,
  DEEPSLATE_REDSTONE_ORE: 63,
  DEEPSLATE_EMERALD_ORE: 64,
  COPPER_BLOCK: 65,
  LAVA: 66,
  BIRCH_LOG_TOP: 67,
  BIRCH_LOG_SIDE: 68,
  BIRCH_LEAVES: 69,
  BIRCH_PLANKS: 70,
  JUNGLE_LOG_SIDE: 71,
  JUNGLE_LEAVES: 72,
  JUNGLE_PLANKS: 73,
  ACACIA_LOG_SIDE: 74,
  ACACIA_LEAVES: 75,
  ACACIA_PLANKS: 76,
  CHERRY_LOG_SIDE: 77,
  CHERRY_LEAVES: 78,
  CHERRY_PLANKS: 79,
  OAK_SAPLING: 80,
  PINE_SAPLING: 81,
  BIRCH_SAPLING: 82,
  CHERRY_SAPLING: 83,
  TERRACOTTA: 84,
  RED_SAND: 85,
  MOSSY_COBBLESTONE: 86,
  SANDSTONE_TOP: 87,
  SANDSTONE_SIDE: 88,
  CLAY: 89,
  CACTUS_TOP: 90,
  CACTUS_SIDE: 91,
  LILY_PAD: 92,
  BLAST_FURNACE_FRONT: 93,
  BLAST_FURNACE_SIDE: 94,
  SMOKER_FRONT: 95,
  SMOKER_SIDE: 96,
  ANVIL: 97,
  ENCHANTING_TOP: 98,
  ENCHANTING_SIDE: 99,
  BREWING_STAND: 100,
  CAULDRON_TOP: 101,
  CAULDRON_SIDE: 102,
  BARREL_TOP: 103,
  BARREL_SIDE: 104,
  GRINDSTONE: 105,
  SMITHING_TOP: 106,
  SMITHING_SIDE: 107,
  LOOM_FRONT: 108,
  LOOM_SIDE: 109,
  CARTOGRAPHY_TOP: 110,
  CARTOGRAPHY_SIDE: 111,
  STONECUTTER_TOP: 112,
  STONECUTTER_SIDE: 113,
  SUGAR_CANE: 114,
  PUMPKIN_TOP: 115,
  PUMPKIN_SIDE: 116,
  MELON_TOP: 117,
  MELON_SIDE: 118,
  BEETROOT: 119,
  BEETROOT_YOUNG: 120,
  POTATO: 121,
  POTATO_YOUNG: 122,
  COCOA: 123,
  REDSTONE_WIRE: 124,
  REDSTONE_TORCH: 125,
  LEVER: 126,
  STONE_BUTTON: 127,
  PRESSURE_PLATE: 128,
  REDSTONE_LAMP_OFF: 129,
  REDSTONE_LAMP_ON: 130,
  PISTON_TOP: 131,
  PISTON_SIDE: 132,
  TNT_TOP: 133,
  TNT_SIDE: 134,
} as const;

export const BLOCKS: Record<BlockId, BlockDef> = {
  [BlockId.AIR]: {
    id: BlockId.AIR,
    name: 'Air',
    solid: false,
    transparent: true,
    hardness: 0,
    preferredTool: 'any',
    minTier: 0,
    requireToolForDrop: false,
    materialSound: 'grass',
    dropItem: null,
    uvTop: 0,
    uvSide: 0,
    uvBottom: 0,
  },
  [BlockId.GRASS]: {
    id: BlockId.GRASS,
    name: 'Grass Block',
    solid: true,
    transparent: false,
    hardness: 0.53,
    preferredTool: 'shovel',
    minTier: 0,
    requireToolForDrop: false,
    materialSound: 'grass',
    dropItem: 'dirt',
    uvTop: TILES.GRASS_TOP,
    uvSide: TILES.GRASS_SIDE,
    uvBottom: TILES.DIRT,
  },
  [BlockId.DIRT]: {
    id: BlockId.DIRT,
    name: 'Soil Dirt',
    solid: true,
    transparent: false,
    hardness: 0.46,
    preferredTool: 'shovel',
    minTier: 0,
    requireToolForDrop: false,
    materialSound: 'dirt',
    dropItem: 'dirt',
    uvTop: TILES.DIRT,
    uvSide: TILES.DIRT,
    uvBottom: TILES.DIRT,
  },
  [BlockId.STONE]: {
    id: BlockId.STONE,
    name: 'Stone',
    solid: true,
    transparent: false,
    hardness: 2.38,
    preferredTool: 'pickaxe',
    minTier: 1,
    requireToolForDrop: true,
    materialSound: 'stone',
    dropItem: 'cobblestone',
    uvTop: TILES.STONE,
    uvSide: TILES.STONE,
    uvBottom: TILES.STONE,
  },
  [BlockId.COBBLESTONE]: {
    id: BlockId.COBBLESTONE,
    name: 'Cobblestone',
    solid: true,
    transparent: false,
    hardness: 2.66,
    preferredTool: 'pickaxe',
    minTier: 1,
    requireToolForDrop: true,
    materialSound: 'stone',
    dropItem: 'cobblestone',
    uvTop: TILES.COBBLESTONE,
    uvSide: TILES.COBBLESTONE,
    uvBottom: TILES.COBBLESTONE,
  },
  [BlockId.SAND]: {
    id: BlockId.SAND,
    name: 'Desert Sand',
    solid: true,
    transparent: false,
    hardness: 0.42,
    preferredTool: 'shovel',
    minTier: 0,
    requireToolForDrop: false,
    materialSound: 'dirt',
    dropItem: 'sand',
    uvTop: TILES.SAND,
    uvSide: TILES.SAND,
    uvBottom: TILES.SAND,
  },
  [BlockId.SNOW]: {
    id: BlockId.SNOW,
    name: 'Snow Block',
    solid: true,
    transparent: false,
    hardness: 0.32,
    preferredTool: 'shovel',
    minTier: 0,
    requireToolForDrop: false,
    materialSound: 'grass',
    dropItem: 'snow',
    uvTop: TILES.SNOW,
    uvSide: TILES.SNOW,
    uvBottom: TILES.SNOW,
  },
  [BlockId.ICE]: {
    id: BlockId.ICE,
    name: 'Glacier Ice',
    solid: true,
    transparent: false,
    hardness: 0.98,
    preferredTool: 'pickaxe',
    minTier: 1,
    requireToolForDrop: true,
    materialSound: 'glass',
    dropItem: 'ice',
    uvTop: TILES.ICE,
    uvSide: TILES.ICE,
    uvBottom: TILES.ICE,
  },
  [BlockId.WATER]: {
    id: BlockId.WATER,
    name: 'Water',
    solid: false,
    transparent: true,
    liquid: true,
    hardness: 999,
    preferredTool: 'any',
    minTier: 0,
    requireToolForDrop: false,
    materialSound: 'grass',
    dropItem: null,
    uvTop: TILES.WATER,
    uvSide: TILES.WATER,
    uvBottom: TILES.WATER,
  },
  [BlockId.OAK_LOG]: {
    id: BlockId.OAK_LOG,
    name: 'Oak Timber',
    solid: true,
    transparent: false,
    hardness: 1.54,
    preferredTool: 'axe',
    minTier: 0,
    requireToolForDrop: false,
    materialSound: 'wood',
    dropItem: 'oak_log',
    uvTop: TILES.OAK_LOG_TOP,
    uvSide: TILES.OAK_LOG_SIDE,
    uvBottom: TILES.OAK_LOG_TOP,
  },
  [BlockId.OAK_LEAVES]: {
    id: BlockId.OAK_LEAVES,
    name: 'Oak Leaves',
    solid: true,
    transparent: true,
    hardness: 0.25,
    preferredTool: 'any',
    minTier: 0,
    requireToolForDrop: false,
    materialSound: 'leaves',
    dropItem: 'apple',
    uvTop: TILES.OAK_LEAVES,
    uvSide: TILES.OAK_LEAVES,
    uvBottom: TILES.OAK_LEAVES,
  },
  [BlockId.PINE_LOG]: {
    id: BlockId.PINE_LOG,
    name: 'Pine Timber',
    solid: true,
    transparent: false,
    hardness: 1.54,
    preferredTool: 'axe',
    minTier: 0,
    requireToolForDrop: false,
    materialSound: 'wood',
    dropItem: 'pine_log',
    uvTop: TILES.OAK_LOG_TOP,
    uvSide: TILES.PINE_LOG_SIDE,
    uvBottom: TILES.OAK_LOG_TOP,
  },
  [BlockId.PINE_LEAVES]: {
    id: BlockId.PINE_LEAVES,
    name: 'Pine Needles',
    solid: true,
    transparent: true,
    hardness: 0.25,
    preferredTool: 'any',
    minTier: 0,
    requireToolForDrop: false,
    materialSound: 'leaves',
    dropItem: 'oak_leaves',
    uvTop: TILES.PINE_LEAVES,
    uvSide: TILES.PINE_LEAVES,
    uvBottom: TILES.PINE_LEAVES,
  },
  [BlockId.OAK_PLANKS]: {
    id: BlockId.OAK_PLANKS,
    name: 'Timber Planks',
    solid: true,
    transparent: false,
    hardness: 1.33,
    preferredTool: 'axe',
    minTier: 0,
    requireToolForDrop: false,
    materialSound: 'wood',
    dropItem: 'oak_planks',
    uvTop: TILES.OAK_PLANKS,
    uvSide: TILES.OAK_PLANKS,
    uvBottom: TILES.OAK_PLANKS,
  },
  [BlockId.BRICKS]: {
    id: BlockId.BRICKS,
    name: 'Stone Bricks',
    solid: true,
    transparent: false,
    hardness: 2.8,
    preferredTool: 'pickaxe',
    minTier: 1,
    requireToolForDrop: true,
    materialSound: 'stone',
    dropItem: 'bricks',
    uvTop: TILES.BRICKS,
    uvSide: TILES.BRICKS,
    uvBottom: TILES.BRICKS,
  },
  [BlockId.GLASS]: {
    id: BlockId.GLASS,
    name: 'Clear Glass',
    solid: true,
    transparent: true,
    hardness: 0.39,
    preferredTool: 'any',
    minTier: 0,
    requireToolForDrop: false,
    materialSound: 'glass',
    dropItem: 'glass',
    uvTop: TILES.GLASS,
    uvSide: TILES.GLASS,
    uvBottom: TILES.GLASS,
  },
  [BlockId.COAL_ORE]: {
    id: BlockId.COAL_ORE,
    name: 'Coal Ore',
    solid: true,
    transparent: false,
    hardness: 2.94,
    preferredTool: 'pickaxe',
    minTier: 1,
    requireToolForDrop: true,
    materialSound: 'stone',
    dropItem: 'coal',
    uvTop: TILES.COAL_ORE,
    uvSide: TILES.COAL_ORE,
    uvBottom: TILES.COAL_ORE,
  },
  [BlockId.IRON_ORE]: {
    id: BlockId.IRON_ORE,
    name: 'Iron Ore',
    solid: true,
    transparent: false,
    hardness: 4.06,
    preferredTool: 'pickaxe',
    minTier: 2,
    requireToolForDrop: true,
    materialSound: 'metal',
    dropItem: 'raw_iron',
    uvTop: TILES.IRON_ORE,
    uvSide: TILES.IRON_ORE,
    uvBottom: TILES.IRON_ORE,
  },
  [BlockId.GOLD_ORE]: {
    id: BlockId.GOLD_ORE,
    name: 'Gold Ore',
    solid: true,
    transparent: false,
    hardness: 4.76,
    preferredTool: 'pickaxe',
    minTier: 3,
    requireToolForDrop: true,
    materialSound: 'metal',
    dropItem: 'raw_gold',
    uvTop: TILES.GOLD_ORE,
    uvSide: TILES.GOLD_ORE,
    uvBottom: TILES.GOLD_ORE,
  },
  [BlockId.DIAMOND_ORE]: {
    id: BlockId.DIAMOND_ORE,
    name: 'Diamond Ore',
    solid: true,
    transparent: false,
    hardness: 6.02,
    preferredTool: 'pickaxe',
    minTier: 3,
    requireToolForDrop: true,
    materialSound: 'crystal',
    dropItem: 'diamond',
    uvTop: TILES.DIAMOND_ORE,
    uvSide: TILES.DIAMOND_ORE,
    uvBottom: TILES.DIAMOND_ORE,
  },
  [BlockId.CRYSTAL_ORE]: {
    id: BlockId.CRYSTAL_ORE,
    name: 'Crystal Vein',
    solid: true,
    transparent: false,
    hardness: 6.58,
    preferredTool: 'pickaxe',
    minTier: 4,
    requireToolForDrop: true,
    materialSound: 'crystal',
    dropItem: 'crystal_shard',
    emissive: 0x38bdf8,
    uvTop: TILES.CRYSTAL_ORE,
    uvSide: TILES.CRYSTAL_ORE,
    uvBottom: TILES.CRYSTAL_ORE,
  },
  [BlockId.CRAFTING_TABLE]: {
    id: BlockId.CRAFTING_TABLE,
    name: 'Crafting Bench',
    solid: true,
    transparent: false,
    hardness: 1.4,
    preferredTool: 'axe',
    minTier: 0,
    requireToolForDrop: false,
    materialSound: 'wood',
    dropItem: 'crafting_table',
    uvTop: TILES.CRAFT_TOP,
    uvSide: TILES.CRAFT_SIDE,
    uvBottom: TILES.OAK_PLANKS,
  },
  [BlockId.FURNACE]: {
    id: BlockId.FURNACE,
    name: 'Smelting Furnace',
    solid: true,
    transparent: false,
    hardness: 2.94,
    preferredTool: 'pickaxe',
    minTier: 1,
    requireToolForDrop: true,
    materialSound: 'stone',
    dropItem: 'furnace',
    uvTop: TILES.FURNACE_SIDE,
    uvSide: TILES.FURNACE_FRONT,
    uvBottom: TILES.STONE,
  },
  [BlockId.CHEST]: {
    id: BlockId.CHEST,
    name: 'Storage Chest',
    solid: true,
    transparent: false,
    hardness: 1.4,
    preferredTool: 'axe',
    minTier: 0,
    requireToolForDrop: false,
    materialSound: 'wood',
    dropItem: 'chest',
    uvTop: TILES.CHEST_SIDE,
    uvSide: TILES.CHEST_FRONT,
    uvBottom: TILES.CHEST_SIDE,
  },
  [BlockId.TORCH]: {
    id: BlockId.TORCH,
    name: 'Lantern Torch',
    solid: false,
    transparent: true,
    torch: true,
    hardness: 0.11,
    preferredTool: 'any',
    minTier: 0,
    requireToolForDrop: false,
    materialSound: 'wood',
    dropItem: 'torch',
    emissive: 0xffb703,
    uvTop: TILES.TORCH,
    uvSide: TILES.TORCH,
    uvBottom: TILES.TORCH,
  },
  [BlockId.FARMLAND]: {
    id: BlockId.FARMLAND,
    name: 'Tilled Soil',
    solid: true,
    transparent: false,
    hardness: 0.46,
    preferredTool: 'shovel',
    minTier: 0,
    requireToolForDrop: false,
    materialSound: 'dirt',
    dropItem: 'dirt',
    uvTop: TILES.FARMLAND,
    uvSide: TILES.DIRT,
    uvBottom: TILES.DIRT,
  },
  [BlockId.WHEAT_CROP]: {
    id: BlockId.WHEAT_CROP,
    name: 'Golden Wheat',
    solid: false,
    transparent: true,
    crop: true,
    hardness: 0.14,
    preferredTool: 'any',
    minTier: 0,
    requireToolForDrop: false,
    materialSound: 'leaves',
    dropItem: 'wheat',
    uvTop: TILES.WHEAT,
    uvSide: TILES.WHEAT,
    uvBottom: TILES.WHEAT,
  },
  [BlockId.BERRY_CROP]: {
    id: BlockId.BERRY_CROP,
    name: 'Moonberry Bush',
    solid: false,
    transparent: true,
    crop: true,
    hardness: 0.14,
    preferredTool: 'any',
    minTier: 0,
    requireToolForDrop: false,
    materialSound: 'leaves',
    dropItem: 'moonberry',
    uvTop: TILES.BERRY,
    uvSide: TILES.BERRY,
    uvBottom: TILES.BERRY,
  },
  [BlockId.FENCE]: {
    id: BlockId.FENCE,
    name: 'Oak Fence',
    solid: true,
    transparent: true,
    fence: true,
    hardness: 1.26,
    preferredTool: 'axe',
    minTier: 0,
    requireToolForDrop: false,
    materialSound: 'wood',
    dropItem: 'fence',
    uvTop: TILES.FENCE,
    uvSide: TILES.FENCE,
    uvBottom: TILES.FENCE,
  },
  [BlockId.DOOR_CLOSED]: {
    id: BlockId.DOOR_CLOSED,
    name: 'Timber Door',
    solid: true,
    transparent: true,
    door: true,
    hardness: 1.4,
    preferredTool: 'axe',
    minTier: 0,
    requireToolForDrop: false,
    materialSound: 'wood',
    dropItem: 'door',
    uvTop: TILES.DOOR,
    uvSide: TILES.DOOR,
    uvBottom: TILES.DOOR,
  },
  [BlockId.DOOR_OPEN]: {
    id: BlockId.DOOR_OPEN,
    name: 'Timber Door (Open)',
    solid: false,
    transparent: true,
    door: true,
    hardness: 1.4,
    preferredTool: 'axe',
    minTier: 0,
    requireToolForDrop: false,
    materialSound: 'wood',
    dropItem: 'door',
    uvTop: TILES.DOOR,
    uvSide: TILES.DOOR,
    uvBottom: TILES.DOOR,
  },
  [BlockId.RAIL_STRAIGHT_NS]: {
    id: BlockId.RAIL_STRAIGHT_NS,
    name: 'Railway Track',
    solid: false,
    transparent: true,
    rail: true,
    hardness: 0.84,
    preferredTool: 'pickaxe',
    minTier: 1,
    requireToolForDrop: false,
    materialSound: 'metal',
    dropItem: 'rail_straight',
    uvTop: TILES.RAIL_STRAIGHT,
    uvSide: TILES.RAIL_STRAIGHT,
    uvBottom: TILES.RAIL_STRAIGHT,
  },
  [BlockId.RAIL_STRAIGHT_EW]: {
    id: BlockId.RAIL_STRAIGHT_EW,
    name: 'Railway Track',
    solid: false,
    transparent: true,
    rail: true,
    hardness: 0.84,
    preferredTool: 'pickaxe',
    minTier: 1,
    requireToolForDrop: false,
    materialSound: 'metal',
    dropItem: 'rail_straight',
    uvTop: TILES.RAIL_STRAIGHT,
    uvSide: TILES.RAIL_STRAIGHT,
    uvBottom: TILES.RAIL_STRAIGHT,
  },
  [BlockId.RAIL_CORNER_NE]: {
    id: BlockId.RAIL_CORNER_NE,
    name: 'Curved Rail',
    solid: false,
    transparent: true,
    rail: true,
    hardness: 0.84,
    preferredTool: 'pickaxe',
    minTier: 1,
    requireToolForDrop: false,
    materialSound: 'metal',
    dropItem: 'rail_corner',
    uvTop: TILES.RAIL_CORNER,
    uvSide: TILES.RAIL_CORNER,
    uvBottom: TILES.RAIL_CORNER,
  },
  [BlockId.RAIL_CORNER_NW]: {
    id: BlockId.RAIL_CORNER_NW,
    name: 'Curved Rail',
    solid: false,
    transparent: true,
    rail: true,
    hardness: 0.84,
    preferredTool: 'pickaxe',
    minTier: 1,
    requireToolForDrop: false,
    materialSound: 'metal',
    dropItem: 'rail_corner',
    uvTop: TILES.RAIL_CORNER,
    uvSide: TILES.RAIL_CORNER,
    uvBottom: TILES.RAIL_CORNER,
  },
  [BlockId.RAIL_CORNER_SE]: {
    id: BlockId.RAIL_CORNER_SE,
    name: 'Curved Rail',
    solid: false,
    transparent: true,
    rail: true,
    hardness: 0.84,
    preferredTool: 'pickaxe',
    minTier: 1,
    requireToolForDrop: false,
    materialSound: 'metal',
    dropItem: 'rail_corner',
    uvTop: TILES.RAIL_CORNER,
    uvSide: TILES.RAIL_CORNER,
    uvBottom: TILES.RAIL_CORNER,
  },
  [BlockId.RAIL_CORNER_SW]: {
    id: BlockId.RAIL_CORNER_SW,
    name: 'Curved Rail',
    solid: false,
    transparent: true,
    rail: true,
    hardness: 0.84,
    preferredTool: 'pickaxe',
    minTier: 1,
    requireToolForDrop: false,
    materialSound: 'metal',
    dropItem: 'rail_corner',
    uvTop: TILES.RAIL_CORNER,
    uvSide: TILES.RAIL_CORNER,
    uvBottom: TILES.RAIL_CORNER,
  },
  [BlockId.RAIL_SLOPE_N]: {
    id: BlockId.RAIL_SLOPE_N,
    name: 'Sloped Rail',
    solid: false,
    transparent: true,
    rail: true,
    hardness: 0.84,
    preferredTool: 'pickaxe',
    minTier: 1,
    requireToolForDrop: false,
    materialSound: 'metal',
    dropItem: 'rail_slope',
    uvTop: TILES.RAIL_STRAIGHT,
    uvSide: TILES.RAIL_STRAIGHT,
    uvBottom: TILES.RAIL_STRAIGHT,
  },
  [BlockId.RAIL_SLOPE_S]: {
    id: BlockId.RAIL_SLOPE_S,
    name: 'Sloped Rail',
    solid: false,
    transparent: true,
    rail: true,
    hardness: 0.84,
    preferredTool: 'pickaxe',
    minTier: 1,
    requireToolForDrop: false,
    materialSound: 'metal',
    dropItem: 'rail_slope',
    uvTop: TILES.RAIL_STRAIGHT,
    uvSide: TILES.RAIL_STRAIGHT,
    uvBottom: TILES.RAIL_STRAIGHT,
  },
  [BlockId.RAIL_POWERED_NS]: {
    id: BlockId.RAIL_POWERED_NS,
    name: 'Powered Rail',
    solid: false,
    transparent: true,
    rail: true,
    hardness: 0.98,
    preferredTool: 'pickaxe',
    minTier: 1,
    requireToolForDrop: false,
    materialSound: 'metal',
    dropItem: 'rail_powered',
    emissive: 0xff595e,
    uvTop: TILES.RAIL_POWERED,
    uvSide: TILES.RAIL_POWERED,
    uvBottom: TILES.RAIL_POWERED,
  },
  [BlockId.RAIL_POWERED_EW]: {
    id: BlockId.RAIL_POWERED_EW,
    name: 'Powered Rail',
    solid: false,
    transparent: true,
    rail: true,
    hardness: 0.98,
    preferredTool: 'pickaxe',
    minTier: 1,
    requireToolForDrop: false,
    materialSound: 'metal',
    dropItem: 'rail_powered',
    emissive: 0xff595e,
    uvTop: TILES.RAIL_POWERED,
    uvSide: TILES.RAIL_POWERED,
    uvBottom: TILES.RAIL_POWERED,
  },
  [BlockId.CRYSTAL_BLOCK]: {
    id: BlockId.CRYSTAL_BLOCK,
    name: 'Luminous Crystal',
    solid: true,
    transparent: false,
    hardness: 3.15,
    preferredTool: 'pickaxe',
    minTier: 2,
    requireToolForDrop: true,
    materialSound: 'crystal',
    dropItem: 'crystal_block',
    emissive: 0x67e8f9,
    uvTop: TILES.CRYSTAL_BLOCK,
    uvSide: TILES.CRYSTAL_BLOCK,
    uvBottom: TILES.CRYSTAL_BLOCK,
  },
  [BlockId.BEDROCK]: {
    id: BlockId.BEDROCK,
    name: 'Deep Bedrock',
    solid: true,
    transparent: false,
    hardness: 9999,
    preferredTool: 'pickaxe',
    minTier: 6,
    requireToolForDrop: true,
    materialSound: 'stone',
    dropItem: null,
    uvTop: TILES.BEDROCK,
    uvSide: TILES.BEDROCK,
    uvBottom: TILES.BEDROCK,
  },
  [BlockId.BED]: {
    id: BlockId.BED,
    name: 'Cozy Bed',
    solid: true,
    transparent: true,
    hardness: 0.7,
    preferredTool: 'axe',
    minTier: 0,
    requireToolForDrop: false,
    materialSound: 'wood',
    dropItem: 'bed',
    uvTop: TILES.BED_TOP,
    uvSide: TILES.BED_SIDE,
    uvBottom: TILES.OAK_PLANKS,
  },
  [BlockId.LADDER]: {
    id: BlockId.LADDER,
    name: 'Timber Ladder',
    solid: false,
    transparent: true,
    climbable: true,
    hardness: 0.63,
    preferredTool: 'axe',
    minTier: 0,
    requireToolForDrop: false,
    materialSound: 'wood',
    dropItem: 'ladder',
    uvTop: TILES.LADDER,
    uvSide: TILES.LADDER,
    uvBottom: TILES.LADDER,
  },
  [BlockId.CAMPFIRE]: {
    id: BlockId.CAMPFIRE,
    name: 'Hearth Campfire',
    solid: false,
    transparent: true,
    hardness: 0.84,
    preferredTool: 'axe',
    minTier: 0,
    requireToolForDrop: false,
    materialSound: 'wood',
    dropItem: 'campfire',
    emissive: 0xf97316,
    uvTop: TILES.CAMPFIRE,
    uvSide: TILES.CAMPFIRE,
    uvBottom: TILES.OAK_LOG_TOP,
  },
  [BlockId.STAIRS]: {
    id: BlockId.STAIRS,
    name: 'Timber Stairs',
    solid: true,
    transparent: true,
    hardness: 1.33,
    preferredTool: 'axe',
    minTier: 0,
    requireToolForDrop: false,
    materialSound: 'wood',
    dropItem: 'stairs',
    uvTop: TILES.STAIRS,
    uvSide: TILES.STAIRS,
    uvBottom: TILES.OAK_PLANKS,
  },
  [BlockId.FENCE_GATE_CLOSED]: {
    id: BlockId.FENCE_GATE_CLOSED,
    name: 'Pasture Gate',
    solid: true,
    transparent: true,
    gate: true,
    hardness: 1.26,
    preferredTool: 'axe',
    minTier: 0,
    requireToolForDrop: false,
    materialSound: 'wood',
    dropItem: 'fence_gate',
    uvTop: TILES.FENCE_GATE,
    uvSide: TILES.FENCE_GATE,
    uvBottom: TILES.FENCE_GATE,
  },
  [BlockId.FENCE_GATE_OPEN]: {
    id: BlockId.FENCE_GATE_OPEN,
    name: 'Pasture Gate (Open)',
    solid: false,
    transparent: true,
    gate: true,
    hardness: 1.26,
    preferredTool: 'axe',
    minTier: 0,
    requireToolForDrop: false,
    materialSound: 'wood',
    dropItem: 'fence_gate',
    uvTop: TILES.FENCE_GATE,
    uvSide: TILES.FENCE_GATE,
    uvBottom: TILES.FENCE_GATE,
  },
  [BlockId.SIGN]: {
    id: BlockId.SIGN,
    name: 'Village Sign',
    solid: false,
    transparent: true,
    hardness: 0.7,
    preferredTool: 'axe',
    minTier: 0,
    requireToolForDrop: false,
    materialSound: 'wood',
    dropItem: 'sign',
    uvTop: TILES.SIGN,
    uvSide: TILES.SIGN,
    uvBottom: TILES.SIGN,
  },
  [BlockId.FOOD_CRATE]: {
    id: BlockId.FOOD_CRATE,
    name: 'Harvest Crate',
    solid: true,
    transparent: false,
    hardness: 1.19,
    preferredTool: 'axe',
    minTier: 0,
    requireToolForDrop: false,
    materialSound: 'wood',
    dropItem: 'food_crate',
    uvTop: TILES.FOOD_CRATE,
    uvSide: TILES.FOOD_CRATE,
    uvBottom: TILES.OAK_PLANKS,
  },
  [BlockId.CARROT_CROP]: {
    id: BlockId.CARROT_CROP,
    name: 'Ripe Carrots',
    solid: false,
    transparent: true,
    crop: true,
    hardness: 0.14,
    preferredTool: 'any',
    minTier: 0,
    requireToolForDrop: false,
    materialSound: 'leaves',
    dropItem: 'carrot',
    uvTop: TILES.CARROT,
    uvSide: TILES.CARROT,
    uvBottom: TILES.CARROT,
  },
  [BlockId.WHEAT_CROP_YOUNG]: {
    id: BlockId.WHEAT_CROP_YOUNG,
    name: 'Sprouting Wheat',
    solid: false,
    transparent: true,
    crop: true,
    hardness: 0.14,
    preferredTool: 'any',
    minTier: 0,
    requireToolForDrop: false,
    materialSound: 'leaves',
    dropItem: 'wheat_seeds',
    uvTop: TILES.WHEAT_YOUNG,
    uvSide: TILES.WHEAT_YOUNG,
    uvBottom: TILES.WHEAT_YOUNG,
  },
  [BlockId.CARROT_CROP_YOUNG]: {
    id: BlockId.CARROT_CROP_YOUNG,
    name: 'Sprouting Carrots',
    solid: false,
    transparent: true,
    crop: true,
    hardness: 0.14,
    preferredTool: 'any',
    minTier: 0,
    requireToolForDrop: false,
    materialSound: 'leaves',
    dropItem: 'carrot_seeds',
    uvTop: TILES.CARROT_YOUNG,
    uvSide: TILES.CARROT_YOUNG,
    uvBottom: TILES.CARROT_YOUNG,
  },
  [BlockId.SHOP_COUNTER]: {
    id: BlockId.SHOP_COUNTER,
    name: 'Merchant Counter',
    solid: true,
    transparent: false,
    hardness: 1.54,
    preferredTool: 'axe',
    minTier: 0,
    requireToolForDrop: false,
    materialSound: 'wood',
    dropItem: 'shop_counter',
    uvTop: TILES.SHOP_COUNTER,
    uvSide: TILES.CRAFT_SIDE,
    uvBottom: TILES.OAK_PLANKS,
  },
  [BlockId.GRAVEL]: {
    id: BlockId.GRAVEL,
    name: 'River Gravel',
    solid: true,
    transparent: false,
    hardness: 0.6,
    preferredTool: 'shovel',
    minTier: 0,
    requireToolForDrop: false,
    materialSound: 'dirt',
    dropItem: 'gravel',
    uvTop: TILES.GRAVEL,
    uvSide: TILES.GRAVEL,
    uvBottom: TILES.GRAVEL,
  },
  [BlockId.OBSIDIAN]: {
    id: BlockId.OBSIDIAN,
    name: 'Obsidian',
    solid: true,
    transparent: false,
    hardness: 18.2,
    preferredTool: 'pickaxe',
    minTier: 5,
    requireToolForDrop: true,
    materialSound: 'crystal',
    dropItem: 'obsidian',
    emissive: 0x3b0764,
    uvTop: TILES.OBSIDIAN,
    uvSide: TILES.OBSIDIAN,
    uvBottom: TILES.OBSIDIAN,
  },
  [BlockId.DEEPSLATE]: {
    id: BlockId.DEEPSLATE,
    name: 'Deepslate',
    solid: true,
    transparent: false,
    hardness: 2.35,
    preferredTool: 'pickaxe',
    minTier: 1,
    requireToolForDrop: true,
    materialSound: 'stone',
    dropItem: 'cobbled_deepslate',
    uvTop: TILES.DEEPSLATE,
    uvSide: TILES.DEEPSLATE,
    uvBottom: TILES.DEEPSLATE,
  },
  [BlockId.COBBLED_DEEPSLATE]: {
    id: BlockId.COBBLED_DEEPSLATE,
    name: 'Cobbled Deepslate',
    solid: true,
    transparent: false,
    hardness: 2.0,
    preferredTool: 'pickaxe',
    minTier: 1,
    requireToolForDrop: true,
    materialSound: 'stone',
    dropItem: 'cobbled_deepslate',
    uvTop: TILES.COBBLED_DEEPSLATE,
    uvSide: TILES.COBBLED_DEEPSLATE,
    uvBottom: TILES.COBBLED_DEEPSLATE,
  },
  [BlockId.COPPER_ORE]: {
    id: BlockId.COPPER_ORE,
    name: 'Copper Ore',
    solid: true,
    transparent: false,
    hardness: 3.1,
    preferredTool: 'pickaxe',
    minTier: 1,
    requireToolForDrop: true,
    materialSound: 'metal',
    dropItem: 'raw_copper',
    uvTop: TILES.COPPER_ORE,
    uvSide: TILES.COPPER_ORE,
    uvBottom: TILES.COPPER_ORE,
  },
  [BlockId.TIN_ORE]: {
    id: BlockId.TIN_ORE,
    name: 'Tin Ore',
    solid: true,
    transparent: false,
    hardness: 3.1,
    preferredTool: 'pickaxe',
    minTier: 1,
    requireToolForDrop: true,
    materialSound: 'metal',
    dropItem: 'raw_tin',
    uvTop: TILES.TIN_ORE,
    uvSide: TILES.TIN_ORE,
    uvBottom: TILES.TIN_ORE,
  },
  [BlockId.REDSTONE_ORE]: {
    id: BlockId.REDSTONE_ORE,
    name: 'Redstone Ore',
    solid: true,
    transparent: false,
    hardness: 4.3,
    preferredTool: 'pickaxe',
    minTier: 3,
    requireToolForDrop: true,
    materialSound: 'stone',
    dropItem: 'redstone',
    emissive: 0x7f1d1d,
    uvTop: TILES.REDSTONE_ORE,
    uvSide: TILES.REDSTONE_ORE,
    uvBottom: TILES.REDSTONE_ORE,
  },
  [BlockId.LAPIS_ORE]: {
    id: BlockId.LAPIS_ORE,
    name: 'Lapis Lazuli Ore',
    solid: true,
    transparent: false,
    hardness: 4.1,
    preferredTool: 'pickaxe',
    minTier: 2,
    requireToolForDrop: true,
    materialSound: 'stone',
    dropItem: 'lapis',
    uvTop: TILES.LAPIS_ORE,
    uvSide: TILES.LAPIS_ORE,
    uvBottom: TILES.LAPIS_ORE,
  },
  [BlockId.EMERALD_ORE]: {
    id: BlockId.EMERALD_ORE,
    name: 'Emerald Ore',
    solid: true,
    transparent: false,
    hardness: 5.2,
    preferredTool: 'pickaxe',
    minTier: 3,
    requireToolForDrop: true,
    materialSound: 'crystal',
    dropItem: 'emerald',
    uvTop: TILES.EMERALD_ORE,
    uvSide: TILES.EMERALD_ORE,
    uvBottom: TILES.EMERALD_ORE,
  },
  [BlockId.DEEPSLATE_IRON_ORE]: {
    id: BlockId.DEEPSLATE_IRON_ORE,
    name: 'Deepslate Iron Ore',
    solid: true,
    transparent: false,
    hardness: 4.6,
    preferredTool: 'pickaxe',
    minTier: 2,
    requireToolForDrop: true,
    materialSound: 'metal',
    dropItem: 'raw_iron',
    uvTop: TILES.DEEPSLATE_IRON_ORE,
    uvSide: TILES.DEEPSLATE_IRON_ORE,
    uvBottom: TILES.DEEPSLATE_IRON_ORE,
  },
  [BlockId.DEEPSLATE_GOLD_ORE]: {
    id: BlockId.DEEPSLATE_GOLD_ORE,
    name: 'Deepslate Gold Ore',
    solid: true,
    transparent: false,
    hardness: 5.2,
    preferredTool: 'pickaxe',
    minTier: 3,
    requireToolForDrop: true,
    materialSound: 'metal',
    dropItem: 'raw_gold',
    uvTop: TILES.DEEPSLATE_GOLD_ORE,
    uvSide: TILES.DEEPSLATE_GOLD_ORE,
    uvBottom: TILES.DEEPSLATE_GOLD_ORE,
  },
  [BlockId.DEEPSLATE_DIAMOND_ORE]: {
    id: BlockId.DEEPSLATE_DIAMOND_ORE,
    name: 'Deepslate Diamond Ore',
    solid: true,
    transparent: false,
    hardness: 6.4,
    preferredTool: 'pickaxe',
    minTier: 3,
    requireToolForDrop: true,
    materialSound: 'crystal',
    dropItem: 'diamond',
    uvTop: TILES.DEEPSLATE_DIAMOND_ORE,
    uvSide: TILES.DEEPSLATE_DIAMOND_ORE,
    uvBottom: TILES.DEEPSLATE_DIAMOND_ORE,
  },
  [BlockId.DEEPSLATE_REDSTONE_ORE]: {
    id: BlockId.DEEPSLATE_REDSTONE_ORE,
    name: 'Deepslate Redstone Ore',
    solid: true,
    transparent: false,
    hardness: 4.9,
    preferredTool: 'pickaxe',
    minTier: 3,
    requireToolForDrop: true,
    materialSound: 'stone',
    dropItem: 'redstone',
    emissive: 0x7f1d1d,
    uvTop: TILES.DEEPSLATE_REDSTONE_ORE,
    uvSide: TILES.DEEPSLATE_REDSTONE_ORE,
    uvBottom: TILES.DEEPSLATE_REDSTONE_ORE,
  },
  [BlockId.DEEPSLATE_EMERALD_ORE]: {
    id: BlockId.DEEPSLATE_EMERALD_ORE,
    name: 'Deepslate Emerald Ore',
    solid: true,
    transparent: false,
    hardness: 5.8,
    preferredTool: 'pickaxe',
    minTier: 3,
    requireToolForDrop: true,
    materialSound: 'crystal',
    dropItem: 'emerald',
    uvTop: TILES.DEEPSLATE_EMERALD_ORE,
    uvSide: TILES.DEEPSLATE_EMERALD_ORE,
    uvBottom: TILES.DEEPSLATE_EMERALD_ORE,
  },
  [BlockId.COPPER_BLOCK]: {
    id: BlockId.COPPER_BLOCK,
    name: 'Block of Copper',
    solid: true,
    transparent: false,
    hardness: 3.4,
    preferredTool: 'pickaxe',
    minTier: 2,
    requireToolForDrop: true,
    materialSound: 'metal',
    dropItem: 'copper_block',
    uvTop: TILES.COPPER_BLOCK,
    uvSide: TILES.COPPER_BLOCK,
    uvBottom: TILES.COPPER_BLOCK,
  },
  [BlockId.LAVA]: {
    id: BlockId.LAVA,
    name: 'Molten Lava',
    solid: false,
    transparent: false,
    liquid: true,
    hardness: 999,
    preferredTool: 'any',
    minTier: 0,
    requireToolForDrop: false,
    materialSound: 'stone',
    dropItem: null,
    emissive: 0xff4500,
    uvTop: TILES.LAVA,
    uvSide: TILES.LAVA,
    uvBottom: TILES.LAVA,
  },
  [BlockId.BIRCH_LOG]: {
    id: BlockId.BIRCH_LOG,
    name: 'Birch Timber',
    solid: true,
    transparent: false,
    hardness: 1.5,
    preferredTool: 'axe',
    minTier: 0,
    requireToolForDrop: false,
    materialSound: 'wood',
    dropItem: 'birch_log',
    uvTop: TILES.BIRCH_LOG_TOP,
    uvSide: TILES.BIRCH_LOG_SIDE,
    uvBottom: TILES.BIRCH_LOG_TOP,
  },
  [BlockId.BIRCH_LEAVES]: {
    id: BlockId.BIRCH_LEAVES,
    name: 'Birch Leaves',
    solid: true,
    transparent: true,
    hardness: 0.25,
    preferredTool: 'shears',
    minTier: 0,
    requireToolForDrop: false,
    materialSound: 'leaves',
    dropItem: 'birch_sapling',
    uvTop: TILES.BIRCH_LEAVES,
    uvSide: TILES.BIRCH_LEAVES,
    uvBottom: TILES.BIRCH_LEAVES,
  },
  [BlockId.BIRCH_PLANKS]: {
    id: BlockId.BIRCH_PLANKS,
    name: 'Birch Planks',
    solid: true,
    transparent: false,
    hardness: 1.33,
    preferredTool: 'axe',
    minTier: 0,
    requireToolForDrop: false,
    materialSound: 'wood',
    dropItem: 'birch_planks',
    uvTop: TILES.BIRCH_PLANKS,
    uvSide: TILES.BIRCH_PLANKS,
    uvBottom: TILES.BIRCH_PLANKS,
  },
  [BlockId.JUNGLE_LOG]: {
    id: BlockId.JUNGLE_LOG,
    name: 'Jungle Timber',
    solid: true,
    transparent: false,
    hardness: 1.55,
    preferredTool: 'axe',
    minTier: 0,
    requireToolForDrop: false,
    materialSound: 'wood',
    dropItem: 'jungle_log',
    uvTop: TILES.OAK_LOG_TOP,
    uvSide: TILES.JUNGLE_LOG_SIDE,
    uvBottom: TILES.OAK_LOG_TOP,
  },
  [BlockId.JUNGLE_LEAVES]: {
    id: BlockId.JUNGLE_LEAVES,
    name: 'Jungle Canopy',
    solid: true,
    transparent: true,
    hardness: 0.25,
    preferredTool: 'shears',
    minTier: 0,
    requireToolForDrop: false,
    materialSound: 'leaves',
    dropItem: 'jungle_leaves',
    uvTop: TILES.JUNGLE_LEAVES,
    uvSide: TILES.JUNGLE_LEAVES,
    uvBottom: TILES.JUNGLE_LEAVES,
  },
  [BlockId.JUNGLE_PLANKS]: {
    id: BlockId.JUNGLE_PLANKS,
    name: 'Jungle Planks',
    solid: true,
    transparent: false,
    hardness: 1.33,
    preferredTool: 'axe',
    minTier: 0,
    requireToolForDrop: false,
    materialSound: 'wood',
    dropItem: 'jungle_planks',
    uvTop: TILES.JUNGLE_PLANKS,
    uvSide: TILES.JUNGLE_PLANKS,
    uvBottom: TILES.JUNGLE_PLANKS,
  },
  [BlockId.ACACIA_LOG]: {
    id: BlockId.ACACIA_LOG,
    name: 'Acacia Timber',
    solid: true,
    transparent: false,
    hardness: 1.55,
    preferredTool: 'axe',
    minTier: 0,
    requireToolForDrop: false,
    materialSound: 'wood',
    dropItem: 'acacia_log',
    uvTop: TILES.OAK_LOG_TOP,
    uvSide: TILES.ACACIA_LOG_SIDE,
    uvBottom: TILES.OAK_LOG_TOP,
  },
  [BlockId.ACACIA_LEAVES]: {
    id: BlockId.ACACIA_LEAVES,
    name: 'Acacia Foliage',
    solid: true,
    transparent: true,
    hardness: 0.25,
    preferredTool: 'shears',
    minTier: 0,
    requireToolForDrop: false,
    materialSound: 'leaves',
    dropItem: 'acacia_leaves',
    uvTop: TILES.ACACIA_LEAVES,
    uvSide: TILES.ACACIA_LEAVES,
    uvBottom: TILES.ACACIA_LEAVES,
  },
  [BlockId.ACACIA_PLANKS]: {
    id: BlockId.ACACIA_PLANKS,
    name: 'Acacia Planks',
    solid: true,
    transparent: false,
    hardness: 1.33,
    preferredTool: 'axe',
    minTier: 0,
    requireToolForDrop: false,
    materialSound: 'wood',
    dropItem: 'acacia_planks',
    uvTop: TILES.ACACIA_PLANKS,
    uvSide: TILES.ACACIA_PLANKS,
    uvBottom: TILES.ACACIA_PLANKS,
  },
  [BlockId.CHERRY_LOG]: {
    id: BlockId.CHERRY_LOG,
    name: 'Cherry Timber',
    solid: true,
    transparent: false,
    hardness: 1.52,
    preferredTool: 'axe',
    minTier: 0,
    requireToolForDrop: false,
    materialSound: 'wood',
    dropItem: 'cherry_log',
    uvTop: TILES.OAK_LOG_TOP,
    uvSide: TILES.CHERRY_LOG_SIDE,
    uvBottom: TILES.OAK_LOG_TOP,
  },
  [BlockId.CHERRY_LEAVES]: {
    id: BlockId.CHERRY_LEAVES,
    name: 'Cherry Blossoms',
    solid: true,
    transparent: true,
    hardness: 0.24,
    preferredTool: 'shears',
    minTier: 0,
    requireToolForDrop: false,
    materialSound: 'leaves',
    dropItem: 'cherry_sapling',
    uvTop: TILES.CHERRY_LEAVES,
    uvSide: TILES.CHERRY_LEAVES,
    uvBottom: TILES.CHERRY_LEAVES,
  },
  [BlockId.CHERRY_PLANKS]: {
    id: BlockId.CHERRY_PLANKS,
    name: 'Cherry Planks',
    solid: true,
    transparent: false,
    hardness: 1.33,
    preferredTool: 'axe',
    minTier: 0,
    requireToolForDrop: false,
    materialSound: 'wood',
    dropItem: 'cherry_planks',
    uvTop: TILES.CHERRY_PLANKS,
    uvSide: TILES.CHERRY_PLANKS,
    uvBottom: TILES.CHERRY_PLANKS,
  },
  [BlockId.OAK_SAPLING]: {
    id: BlockId.OAK_SAPLING,
    name: 'Oak Sapling',
    solid: false,
    transparent: true,
    sapling: true,
    hardness: 0.1,
    preferredTool: 'any',
    minTier: 0,
    requireToolForDrop: false,
    materialSound: 'leaves',
    dropItem: 'oak_sapling',
    uvTop: TILES.OAK_SAPLING,
    uvSide: TILES.OAK_SAPLING,
    uvBottom: TILES.OAK_SAPLING,
  },
  [BlockId.PINE_SAPLING]: {
    id: BlockId.PINE_SAPLING,
    name: 'Pine Sapling',
    solid: false,
    transparent: true,
    sapling: true,
    hardness: 0.1,
    preferredTool: 'any',
    minTier: 0,
    requireToolForDrop: false,
    materialSound: 'leaves',
    dropItem: 'pine_sapling',
    uvTop: TILES.PINE_SAPLING,
    uvSide: TILES.PINE_SAPLING,
    uvBottom: TILES.PINE_SAPLING,
  },
  [BlockId.BIRCH_SAPLING]: {
    id: BlockId.BIRCH_SAPLING,
    name: 'Birch Sapling',
    solid: false,
    transparent: true,
    sapling: true,
    hardness: 0.1,
    preferredTool: 'any',
    minTier: 0,
    requireToolForDrop: false,
    materialSound: 'leaves',
    dropItem: 'birch_sapling',
    uvTop: TILES.BIRCH_SAPLING,
    uvSide: TILES.BIRCH_SAPLING,
    uvBottom: TILES.BIRCH_SAPLING,
  },
  [BlockId.CHERRY_SAPLING]: {
    id: BlockId.CHERRY_SAPLING,
    name: 'Cherry Sapling',
    solid: false,
    transparent: true,
    sapling: true,
    hardness: 0.1,
    preferredTool: 'any',
    minTier: 0,
    requireToolForDrop: false,
    materialSound: 'leaves',
    dropItem: 'cherry_sapling',
    uvTop: TILES.CHERRY_SAPLING,
    uvSide: TILES.CHERRY_SAPLING,
    uvBottom: TILES.CHERRY_SAPLING,
  },
  [BlockId.TERRACOTTA]: {
    id: BlockId.TERRACOTTA,
    name: 'Terracotta',
    solid: true,
    transparent: false,
    hardness: 1.65,
    preferredTool: 'pickaxe',
    minTier: 1,
    requireToolForDrop: true,
    materialSound: 'stone',
    dropItem: 'terracotta',
    uvTop: TILES.TERRACOTTA,
    uvSide: TILES.TERRACOTTA,
    uvBottom: TILES.TERRACOTTA,
  },
  [BlockId.RED_SAND]: {
    id: BlockId.RED_SAND,
    name: 'Red Sand',
    solid: true,
    transparent: false,
    hardness: 0.45,
    preferredTool: 'shovel',
    minTier: 0,
    requireToolForDrop: false,
    materialSound: 'dirt',
    dropItem: 'red_sand',
    uvTop: TILES.RED_SAND,
    uvSide: TILES.RED_SAND,
    uvBottom: TILES.RED_SAND,
  },
  [BlockId.MOSSY_COBBLESTONE]: {
    id: BlockId.MOSSY_COBBLESTONE,
    name: 'Mossy Cobblestone',
    solid: true,
    transparent: false,
    hardness: 2.6,
    preferredTool: 'pickaxe',
    minTier: 1,
    requireToolForDrop: true,
    materialSound: 'stone',
    dropItem: 'mossy_cobblestone',
    uvTop: TILES.MOSSY_COBBLESTONE,
    uvSide: TILES.MOSSY_COBBLESTONE,
    uvBottom: TILES.MOSSY_COBBLESTONE,
  },
  [BlockId.SANDSTONE]: {
    id: BlockId.SANDSTONE,
    name: 'Sandstone',
    solid: true,
    transparent: false,
    hardness: 1.45,
    preferredTool: 'pickaxe',
    minTier: 1,
    requireToolForDrop: true,
    materialSound: 'stone',
    dropItem: 'sandstone',
    uvTop: TILES.SANDSTONE_TOP,
    uvSide: TILES.SANDSTONE_SIDE,
    uvBottom: TILES.SANDSTONE_TOP,
  },
  [BlockId.CLAY]: {
    id: BlockId.CLAY,
    name: 'River Clay',
    solid: true,
    transparent: false,
    hardness: 0.55,
    preferredTool: 'shovel',
    minTier: 0,
    requireToolForDrop: false,
    materialSound: 'dirt',
    dropItem: 'clay_ball',
    uvTop: TILES.CLAY,
    uvSide: TILES.CLAY,
    uvBottom: TILES.CLAY,
  },
  [BlockId.CACTUS]: {
    id: BlockId.CACTUS,
    name: 'Desert Cactus',
    solid: true,
    transparent: true,
    cactus: true,
    hardness: 0.4,
    preferredTool: 'any',
    minTier: 0,
    requireToolForDrop: false,
    materialSound: 'leaves',
    dropItem: 'cactus',
    uvTop: TILES.CACTUS_TOP,
    uvSide: TILES.CACTUS_SIDE,
    uvBottom: TILES.CACTUS_TOP,
  },
  [BlockId.LILY_PAD]: {
    id: BlockId.LILY_PAD,
    name: 'Swamp Lily Pad',
    solid: false,
    transparent: true,
    lilyPad: true,
    hardness: 0.12,
    preferredTool: 'any',
    minTier: 0,
    requireToolForDrop: false,
    materialSound: 'leaves',
    dropItem: 'lily_pad',
    uvTop: TILES.LILY_PAD,
    uvSide: TILES.LILY_PAD,
    uvBottom: TILES.LILY_PAD,
  },
  [BlockId.BLAST_FURNACE]: {
    id: BlockId.BLAST_FURNACE,
    name: 'Blast Furnace',
    solid: true,
    transparent: false,
    workstation: true,
    hardness: 2.2,
    preferredTool: 'pickaxe',
    minTier: 1,
    requireToolForDrop: true,
    materialSound: 'stone',
    dropItem: 'blast_furnace',
    uvTop: TILES.BLAST_FURNACE_SIDE,
    uvSide: TILES.BLAST_FURNACE_FRONT,
    uvBottom: TILES.BLAST_FURNACE_SIDE,
  },
  [BlockId.SMOKER]: {
    id: BlockId.SMOKER,
    name: 'Smoker',
    solid: true,
    transparent: false,
    workstation: true,
    hardness: 2.0,
    preferredTool: 'pickaxe',
    minTier: 1,
    requireToolForDrop: true,
    materialSound: 'stone',
    dropItem: 'smoker',
    uvTop: TILES.SMOKER_SIDE,
    uvSide: TILES.SMOKER_FRONT,
    uvBottom: TILES.SMOKER_SIDE,
  },
  [BlockId.ANVIL]: {
    id: BlockId.ANVIL,
    name: 'Anvil',
    solid: true,
    transparent: true,
    workstation: true,
    hardness: 3.0,
    preferredTool: 'pickaxe',
    minTier: 1,
    requireToolForDrop: true,
    materialSound: 'metal',
    dropItem: 'anvil',
    uvTop: TILES.ANVIL,
    uvSide: TILES.ANVIL,
    uvBottom: TILES.ANVIL,
  },
  [BlockId.ENCHANTING_TABLE]: {
    id: BlockId.ENCHANTING_TABLE,
    name: 'Enchanting Table',
    solid: true,
    transparent: false,
    workstation: true,
    hardness: 3.2,
    preferredTool: 'pickaxe',
    minTier: 1,
    requireToolForDrop: true,
    materialSound: 'crystal',
    dropItem: 'enchanting_table',
    emissive: 0x38bdf8,
    uvTop: TILES.ENCHANTING_TOP,
    uvSide: TILES.ENCHANTING_SIDE,
    uvBottom: TILES.OBSIDIAN,
  },
  [BlockId.BREWING_STAND]: {
    id: BlockId.BREWING_STAND,
    name: 'Brewing Stand',
    solid: true,
    transparent: true,
    workstation: true,
    hardness: 0.7,
    preferredTool: 'pickaxe',
    minTier: 0,
    requireToolForDrop: false,
    materialSound: 'stone',
    dropItem: 'brewing_stand',
    uvTop: TILES.BREWING_STAND,
    uvSide: TILES.BREWING_STAND,
    uvBottom: TILES.COBBLESTONE,
  },
  [BlockId.CAULDRON]: {
    id: BlockId.CAULDRON,
    name: 'Cauldron',
    solid: true,
    transparent: true,
    workstation: true,
    hardness: 1.8,
    preferredTool: 'pickaxe',
    minTier: 1,
    requireToolForDrop: true,
    materialSound: 'metal',
    dropItem: 'cauldron',
    uvTop: TILES.CAULDRON_TOP,
    uvSide: TILES.CAULDRON_SIDE,
    uvBottom: TILES.CAULDRON_SIDE,
  },
  [BlockId.BARREL]: {
    id: BlockId.BARREL,
    name: 'Storage Barrel',
    solid: true,
    transparent: false,
    workstation: true,
    hardness: 1.5,
    preferredTool: 'axe',
    minTier: 0,
    requireToolForDrop: false,
    materialSound: 'wood',
    dropItem: 'barrel',
    uvTop: TILES.BARREL_TOP,
    uvSide: TILES.BARREL_SIDE,
    uvBottom: TILES.BARREL_TOP,
  },
  [BlockId.GRINDSTONE]: {
    id: BlockId.GRINDSTONE,
    name: 'Grindstone',
    solid: true,
    transparent: true,
    workstation: true,
    hardness: 1.6,
    preferredTool: 'pickaxe',
    minTier: 0,
    requireToolForDrop: false,
    materialSound: 'stone',
    dropItem: 'grindstone',
    uvTop: TILES.GRINDSTONE,
    uvSide: TILES.GRINDSTONE,
    uvBottom: TILES.OAK_PLANKS,
  },
  [BlockId.SMITHING_TABLE]: {
    id: BlockId.SMITHING_TABLE,
    name: 'Smithing Table',
    solid: true,
    transparent: false,
    workstation: true,
    hardness: 1.8,
    preferredTool: 'axe',
    minTier: 0,
    requireToolForDrop: false,
    materialSound: 'wood',
    dropItem: 'smithing_table',
    uvTop: TILES.SMITHING_TOP,
    uvSide: TILES.SMITHING_SIDE,
    uvBottom: TILES.OAK_PLANKS,
  },
  [BlockId.LOOM]: {
    id: BlockId.LOOM,
    name: 'Loom',
    solid: true,
    transparent: false,
    workstation: true,
    hardness: 1.4,
    preferredTool: 'axe',
    minTier: 0,
    requireToolForDrop: false,
    materialSound: 'wood',
    dropItem: 'loom',
    uvTop: TILES.OAK_PLANKS,
    uvSide: TILES.LOOM_FRONT,
    uvBottom: TILES.LOOM_SIDE,
  },
  [BlockId.CARTOGRAPHY_TABLE]: {
    id: BlockId.CARTOGRAPHY_TABLE,
    name: 'Cartography Table',
    solid: true,
    transparent: false,
    workstation: true,
    hardness: 1.4,
    preferredTool: 'axe',
    minTier: 0,
    requireToolForDrop: false,
    materialSound: 'wood',
    dropItem: 'cartography_table',
    uvTop: TILES.CARTOGRAPHY_TOP,
    uvSide: TILES.CARTOGRAPHY_SIDE,
    uvBottom: TILES.OAK_PLANKS,
  },
  [BlockId.STONECUTTER]: {
    id: BlockId.STONECUTTER,
    name: 'Stonecutter',
    solid: true,
    transparent: true,
    workstation: true,
    hardness: 2.0,
    preferredTool: 'pickaxe',
    minTier: 1,
    requireToolForDrop: true,
    materialSound: 'stone',
    dropItem: 'stonecutter',
    uvTop: TILES.STONECUTTER_TOP,
    uvSide: TILES.STONECUTTER_SIDE,
    uvBottom: TILES.STONE,
  },
  [BlockId.SUGAR_CANE]: {
    id: BlockId.SUGAR_CANE,
    name: 'Sugar Cane',
    solid: false,
    transparent: true,
    crop: true,
    hardness: 0.14,
    preferredTool: 'any',
    minTier: 0,
    requireToolForDrop: false,
    materialSound: 'leaves',
    dropItem: 'sugar_cane',
    uvTop: TILES.SUGAR_CANE,
    uvSide: TILES.SUGAR_CANE,
    uvBottom: TILES.SUGAR_CANE,
  },
  [BlockId.PUMPKIN_CROP_YOUNG]: {
    id: BlockId.PUMPKIN_CROP_YOUNG,
    name: 'Pumpkin Vine',
    solid: false,
    transparent: true,
    crop: true,
    hardness: 0.16,
    preferredTool: 'any',
    minTier: 0,
    requireToolForDrop: false,
    materialSound: 'leaves',
    dropItem: 'pumpkin_seeds',
    uvTop: TILES.WHEAT_YOUNG,
    uvSide: TILES.WHEAT_YOUNG,
    uvBottom: TILES.WHEAT_YOUNG,
  },
  [BlockId.PUMPKIN]: {
    id: BlockId.PUMPKIN,
    name: 'Harvest Pumpkin',
    solid: true,
    transparent: false,
    hardness: 0.75,
    preferredTool: 'axe',
    minTier: 0,
    requireToolForDrop: false,
    materialSound: 'wood',
    dropItem: 'pumpkin',
    uvTop: TILES.PUMPKIN_TOP,
    uvSide: TILES.PUMPKIN_SIDE,
    uvBottom: TILES.PUMPKIN_TOP,
  },
  [BlockId.MELON_CROP_YOUNG]: {
    id: BlockId.MELON_CROP_YOUNG,
    name: 'Melon Vine',
    solid: false,
    transparent: true,
    crop: true,
    hardness: 0.16,
    preferredTool: 'any',
    minTier: 0,
    requireToolForDrop: false,
    materialSound: 'leaves',
    dropItem: 'melon_seeds',
    uvTop: TILES.CARROT_YOUNG,
    uvSide: TILES.CARROT_YOUNG,
    uvBottom: TILES.CARROT_YOUNG,
  },
  [BlockId.MELON_BLOCK]: {
    id: BlockId.MELON_BLOCK,
    name: 'Watermelon',
    solid: true,
    transparent: false,
    hardness: 0.75,
    preferredTool: 'axe',
    minTier: 0,
    requireToolForDrop: false,
    materialSound: 'wood',
    dropItem: 'melon_slice',
    uvTop: TILES.MELON_TOP,
    uvSide: TILES.MELON_SIDE,
    uvBottom: TILES.MELON_TOP,
  },
  [BlockId.BEETROOT_CROP_YOUNG]: {
    id: BlockId.BEETROOT_CROP_YOUNG,
    name: 'Young Beetroots',
    solid: false,
    transparent: true,
    crop: true,
    hardness: 0.14,
    preferredTool: 'any',
    minTier: 0,
    requireToolForDrop: false,
    materialSound: 'grass',
    dropItem: 'beetroot_seeds',
    uvTop: TILES.BEETROOT_YOUNG,
    uvSide: TILES.BEETROOT_YOUNG,
    uvBottom: TILES.BEETROOT_YOUNG,
  },
  [BlockId.BEETROOT_CROP]: {
    id: BlockId.BEETROOT_CROP,
    name: 'Ripe Beetroots',
    solid: false,
    transparent: true,
    crop: true,
    hardness: 0.18,
    preferredTool: 'any',
    minTier: 0,
    requireToolForDrop: false,
    materialSound: 'grass',
    dropItem: 'beetroot',
    uvTop: TILES.BEETROOT,
    uvSide: TILES.BEETROOT,
    uvBottom: TILES.BEETROOT,
  },
  [BlockId.POTATO_CROP_YOUNG]: {
    id: BlockId.POTATO_CROP_YOUNG,
    name: 'Young Potatoes',
    solid: false,
    transparent: true,
    crop: true,
    hardness: 0.14,
    preferredTool: 'any',
    minTier: 0,
    requireToolForDrop: false,
    materialSound: 'grass',
    dropItem: 'potato',
    uvTop: TILES.POTATO_YOUNG,
    uvSide: TILES.POTATO_YOUNG,
    uvBottom: TILES.POTATO_YOUNG,
  },
  [BlockId.POTATO_CROP]: {
    id: BlockId.POTATO_CROP,
    name: 'Ripe Potatoes',
    solid: false,
    transparent: true,
    crop: true,
    hardness: 0.18,
    preferredTool: 'any',
    minTier: 0,
    requireToolForDrop: false,
    materialSound: 'grass',
    dropItem: 'potato',
    uvTop: TILES.POTATO,
    uvSide: TILES.POTATO,
    uvBottom: TILES.POTATO,
  },
  [BlockId.COCOA_YOUNG]: {
    id: BlockId.COCOA_YOUNG,
    name: 'Young Cocoa Pod',
    solid: false,
    transparent: true,
    crop: true,
    hardness: 0.2,
    preferredTool: 'axe',
    minTier: 0,
    requireToolForDrop: false,
    materialSound: 'wood',
    dropItem: 'cocoa_beans',
    uvTop: TILES.COCOA,
    uvSide: TILES.COCOA,
    uvBottom: TILES.COCOA,
  },
  [BlockId.COCOA_POD]: {
    id: BlockId.COCOA_POD,
    name: 'Ripe Cocoa Pod',
    solid: false,
    transparent: true,
    crop: true,
    hardness: 0.22,
    preferredTool: 'axe',
    minTier: 0,
    requireToolForDrop: false,
    materialSound: 'wood',
    dropItem: 'cocoa_beans',
    uvTop: TILES.COCOA,
    uvSide: TILES.COCOA,
    uvBottom: TILES.COCOA,
  },
  [BlockId.REDSTONE_WIRE]: {
    id: BlockId.REDSTONE_WIRE,
    name: 'Redstone Dust',
    solid: false,
    transparent: true,
    redstone: true,
    hardness: 0.08,
    preferredTool: 'any',
    minTier: 0,
    requireToolForDrop: false,
    materialSound: 'stone',
    dropItem: 'redstone',
    uvTop: TILES.REDSTONE_WIRE,
    uvSide: TILES.REDSTONE_WIRE,
    uvBottom: TILES.REDSTONE_WIRE,
  },
  [BlockId.REDSTONE_TORCH]: {
    id: BlockId.REDSTONE_TORCH,
    name: 'Redstone Torch',
    solid: false,
    transparent: true,
    torch: true,
    redstone: true,
    hardness: 0.08,
    preferredTool: 'any',
    minTier: 0,
    requireToolForDrop: false,
    materialSound: 'wood',
    dropItem: 'redstone_torch',
    emissive: 0xef4444,
    uvTop: TILES.REDSTONE_TORCH,
    uvSide: TILES.REDSTONE_TORCH,
    uvBottom: TILES.REDSTONE_TORCH,
  },
  [BlockId.LEVER_OFF]: {
    id: BlockId.LEVER_OFF,
    name: 'Lever (Off)',
    solid: false,
    transparent: true,
    redstone: true,
    hardness: 0.35,
    preferredTool: 'any',
    minTier: 0,
    requireToolForDrop: false,
    materialSound: 'stone',
    dropItem: 'lever',
    uvTop: TILES.LEVER,
    uvSide: TILES.LEVER,
    uvBottom: TILES.COBBLESTONE,
  },
  [BlockId.LEVER_ON]: {
    id: BlockId.LEVER_ON,
    name: 'Lever (On)',
    solid: false,
    transparent: true,
    redstone: true,
    hardness: 0.35,
    preferredTool: 'any',
    minTier: 0,
    requireToolForDrop: false,
    materialSound: 'stone',
    dropItem: 'lever',
    emissive: 0xef4444,
    uvTop: TILES.LEVER,
    uvSide: TILES.LEVER,
    uvBottom: TILES.COBBLESTONE,
  },
  [BlockId.STONE_BUTTON]: {
    id: BlockId.STONE_BUTTON,
    name: 'Stone Button',
    solid: false,
    transparent: true,
    redstone: true,
    hardness: 0.35,
    preferredTool: 'any',
    minTier: 0,
    requireToolForDrop: false,
    materialSound: 'stone',
    dropItem: 'stone_button',
    uvTop: TILES.STONE_BUTTON,
    uvSide: TILES.STONE_BUTTON,
    uvBottom: TILES.STONE_BUTTON,
  },
  [BlockId.PRESSURE_PLATE]: {
    id: BlockId.PRESSURE_PLATE,
    name: 'Stone Pressure Plate',
    solid: false,
    transparent: true,
    redstone: true,
    hardness: 0.4,
    preferredTool: 'pickaxe',
    minTier: 1,
    requireToolForDrop: true,
    materialSound: 'stone',
    dropItem: 'pressure_plate',
    uvTop: TILES.PRESSURE_PLATE,
    uvSide: TILES.PRESSURE_PLATE,
    uvBottom: TILES.PRESSURE_PLATE,
  },
  [BlockId.REDSTONE_LAMP_OFF]: {
    id: BlockId.REDSTONE_LAMP_OFF,
    name: 'Redstone Lamp',
    solid: true,
    transparent: false,
    redstone: true,
    hardness: 0.6,
    preferredTool: 'any',
    minTier: 0,
    requireToolForDrop: false,
    materialSound: 'glass',
    dropItem: 'redstone_lamp',
    uvTop: TILES.REDSTONE_LAMP_OFF,
    uvSide: TILES.REDSTONE_LAMP_OFF,
    uvBottom: TILES.REDSTONE_LAMP_OFF,
  },
  [BlockId.REDSTONE_LAMP_ON]: {
    id: BlockId.REDSTONE_LAMP_ON,
    name: 'Lit Redstone Lamp',
    solid: true,
    transparent: false,
    redstone: true,
    hardness: 0.6,
    preferredTool: 'any',
    minTier: 0,
    requireToolForDrop: false,
    materialSound: 'glass',
    dropItem: 'redstone_lamp',
    emissive: 0xfef08a,
    uvTop: TILES.REDSTONE_LAMP_ON,
    uvSide: TILES.REDSTONE_LAMP_ON,
    uvBottom: TILES.REDSTONE_LAMP_ON,
  },
  [BlockId.PISTON]: {
    id: BlockId.PISTON,
    name: 'Redstone Piston',
    solid: true,
    transparent: false,
    redstone: true,
    hardness: 1.5,
    preferredTool: 'pickaxe',
    minTier: 0,
    requireToolForDrop: false,
    materialSound: 'stone',
    dropItem: 'piston',
    uvTop: TILES.PISTON_TOP,
    uvSide: TILES.PISTON_SIDE,
    uvBottom: TILES.COBBLESTONE,
  },
  [BlockId.TNT]: {
    id: BlockId.TNT,
    name: 'TNT Charge',
    solid: true,
    transparent: false,
    redstone: true,
    hardness: 0.25,
    preferredTool: 'any',
    minTier: 0,
    requireToolForDrop: false,
    materialSound: 'dirt',
    dropItem: 'tnt',
    uvTop: TILES.TNT_TOP,
    uvSide: TILES.TNT_SIDE,
    uvBottom: TILES.TNT_TOP,
  },
};

export const ITEMS3D: Record<ItemKey, ItemDef3D> = {
  grass: { id: 'grass', name: 'Grass Block', category: 'blocks', description: 'Lush meadow turf block.', stackSize: 64, color: '#4d9b3b', accent: '#76c459', placeBlock: BlockId.GRASS, buyPrice: 4, sellPrice: 1, uvTile: TILES.GRASS_SIDE },
  dirt: { id: 'dirt', name: 'Soil Dirt', category: 'blocks', description: 'Rich earth for landscaping or farming.', stackSize: 64, color: '#7b5233', accent: '#9b6a46', placeBlock: BlockId.DIRT, buyPrice: 2, sellPrice: 1, uvTile: TILES.DIRT },
  stone: { id: 'stone', name: 'Smooth Stone', category: 'blocks', description: 'Solid mountain rock.', stackSize: 64, color: '#7d8590', accent: '#9ca3af', placeBlock: BlockId.STONE, buyPrice: 5, sellPrice: 2, uvTile: TILES.STONE },
  cobblestone: { id: 'cobblestone', name: 'Cobblestone', category: 'blocks', description: 'Quarried stone for sturdy foundations, tools & furnaces.', stackSize: 64, color: '#6b7280', accent: '#9ca3af', placeBlock: BlockId.COBBLESTONE, smeltOutput: 'stone', buyPrice: 4, sellPrice: 2, uvTile: TILES.COBBLESTONE },
  sand: { id: 'sand', name: 'Desert Sand', category: 'blocks', description: 'Smelt in a furnace to craft Clear Glass.', stackSize: 64, color: '#e5c983', accent: '#f3dd9e', placeBlock: BlockId.SAND, smeltOutput: 'glass', buyPrice: 4, sellPrice: 2, uvTile: TILES.SAND },
  gravel: { id: 'gravel', name: 'River Gravel', category: 'blocks', description: 'Coarse quarry gravel; sometimes yields Flint.', stackSize: 64, color: '#78716c', accent: '#a8a29e', placeBlock: BlockId.GRAVEL, buyPrice: 4, sellPrice: 2, uvTile: TILES.GRAVEL },
  obsidian: { id: 'obsidian', name: 'Obsidian', category: 'blocks', description: 'Ultra-dense volcanic glass forged deep underground. Requires Diamond+ Pickaxe.', stackSize: 64, color: '#1e102e', accent: '#7e22ce', placeBlock: BlockId.OBSIDIAN, buyPrice: 120, sellPrice: 65, uvTile: TILES.OBSIDIAN },
  deepslate: { id: 'deepslate', name: 'Deepslate', category: 'blocks', description: 'Dense dark metamorphic rock layered deep beneath the surface.', stackSize: 64, color: '#333a44', accent: '#525b68', placeBlock: BlockId.DEEPSLATE, buyPrice: 8, sellPrice: 3, uvTile: TILES.DEEPSLATE },
  cobbled_deepslate: { id: 'cobbled_deepslate', name: 'Cobbled Deepslate', category: 'blocks', description: 'Heavy dark masonry cut from deep bedrock strata.', stackSize: 64, color: '#2b313a', accent: '#4b5563', placeBlock: BlockId.COBBLED_DEEPSLATE, smeltOutput: 'deepslate', buyPrice: 7, sellPrice: 3, uvTile: TILES.COBBLED_DEEPSLATE },
  snow: { id: 'snow', name: 'Snow Block', category: 'blocks', description: 'Packed alpine snow.', stackSize: 64, color: '#e2e8f0', accent: '#ffffff', placeBlock: BlockId.SNOW, buyPrice: 5, sellPrice: 2, uvTile: TILES.SNOW },
  ice: { id: 'ice', name: 'Glacier Ice', category: 'blocks', description: 'Smooth frosted ice block.', stackSize: 64, color: '#93c5fd', accent: '#dbeafe', placeBlock: BlockId.ICE, buyPrice: 8, sellPrice: 3, uvTile: TILES.ICE },
  oak_log: { id: 'oak_log', name: 'Oak Timber', category: 'blocks', description: 'Raw oak log. Craft into planks or burn as fuel.', stackSize: 64, color: '#6b4226', accent: '#8c5a37', placeBlock: BlockId.OAK_LOG, fuelSeconds: 15, buyPrice: 6, sellPrice: 3, uvTile: TILES.OAK_LOG_SIDE },
  oak_leaves: { id: 'oak_leaves', name: 'Oak Foliage', category: 'blocks', description: 'Decorative forest canopy leaves.', stackSize: 64, color: '#2d7a36', accent: '#48a852', placeBlock: BlockId.OAK_LEAVES, sellPrice: 1, uvTile: TILES.OAK_LEAVES },
  pine_log: { id: 'pine_log', name: 'Pine Timber', category: 'blocks', description: 'Dark mountain pine log.', stackSize: 64, color: '#4a2e1d', accent: '#6d4730', placeBlock: BlockId.PINE_LOG, fuelSeconds: 15, sellPrice: 3, uvTile: TILES.PINE_LOG_SIDE },
  pine_leaves: { id: 'pine_leaves', name: 'Pine Foliage', category: 'blocks', description: 'Evergreen needles.', stackSize: 64, color: '#1e4d32', accent: '#2c6e49', placeBlock: BlockId.PINE_LEAVES, sellPrice: 1, uvTile: TILES.PINE_LEAVES },
  oak_planks: { id: 'oak_planks', name: 'Timber Planks', category: 'blocks', description: 'Essential wood building planks for houses & tools.', stackSize: 64, color: '#b47d49', accent: '#d49d64', placeBlock: BlockId.OAK_PLANKS, fuelSeconds: 10, buyPrice: 4, sellPrice: 2, uvTile: TILES.OAK_PLANKS },
  bricks: { id: 'bricks', name: 'Stone Bricks', category: 'blocks', description: 'Refined masonry blocks for village walls.', stackSize: 64, color: '#9a3b2c', accent: '#c05645', placeBlock: BlockId.BRICKS, buyPrice: 10, sellPrice: 5, uvTile: TILES.BRICKS },
  glass: { id: 'glass', name: 'Clear Glass', category: 'blocks', description: 'Transparent window pane block.', stackSize: 64, color: '#bae6fd', accent: '#ffffff', placeBlock: BlockId.GLASS, buyPrice: 8, sellPrice: 4, uvTile: TILES.GLASS },
  coal_ore: { id: 'coal_ore', name: 'Coal Vein', category: 'materials', description: 'Raw coal stone.', stackSize: 64, color: '#4b5563', accent: '#111827', placeBlock: BlockId.COAL_ORE, sellPrice: 6, uvTile: TILES.COAL_ORE },
  copper_ore: { id: 'copper_ore', name: 'Copper Ore', category: 'materials', description: 'Mined copper ore block. Smelts to Copper Ingot.', stackSize: 64, color: '#c26d43', accent: '#34d399', placeBlock: BlockId.COPPER_ORE, smeltOutput: 'copper_ingot', buyPrice: 12, sellPrice: 7, uvTile: TILES.COPPER_ORE },
  tin_ore: { id: 'tin_ore', name: 'Tin Ore', category: 'materials', description: 'Silver-white tin ore block. Smelts to Tin Ingot.', stackSize: 64, color: '#94a3b8', accent: '#e2e8f0', placeBlock: BlockId.TIN_ORE, smeltOutput: 'tin_ingot', buyPrice: 12, sellPrice: 7, uvTile: TILES.TIN_ORE },
  iron_ore: { id: 'iron_ore', name: 'Iron Ore Block', category: 'materials', description: 'Unprocessed iron vein block. Smelts to Iron Ingot.', stackSize: 64, color: '#94a3b8', accent: '#d97706', placeBlock: BlockId.IRON_ORE, smeltOutput: 'iron_ingot', buyPrice: 18, sellPrice: 10, uvTile: TILES.IRON_ORE },
  gold_ore: { id: 'gold_ore', name: 'Gold Ore Block', category: 'materials', description: 'Unprocessed gold vein block. Smelts to Gold Ingot.', stackSize: 64, color: '#94a3b8', accent: '#facc15', placeBlock: BlockId.GOLD_ORE, smeltOutput: 'gold_ingot', buyPrice: 28, sellPrice: 16, uvTile: TILES.GOLD_ORE },
  redstone_ore: { id: 'redstone_ore', name: 'Redstone Ore', category: 'materials', description: 'Energized redstone vein.', stackSize: 64, color: '#64748b', accent: '#ef4444', placeBlock: BlockId.REDSTONE_ORE, sellPrice: 18, uvTile: TILES.REDSTONE_ORE },
  lapis_ore: { id: 'lapis_ore', name: 'Lapis Lazuli Ore', category: 'materials', description: 'Deep cobalt mineral ore.', stackSize: 64, color: '#64748b', accent: '#2563eb', placeBlock: BlockId.LAPIS_ORE, sellPrice: 20, uvTile: TILES.LAPIS_ORE },
  emerald_ore: { id: 'emerald_ore', name: 'Emerald Ore', category: 'materials', description: 'Rare mountain emerald vein.', stackSize: 64, color: '#64748b', accent: '#10b981', placeBlock: BlockId.EMERALD_ORE, sellPrice: 42, uvTile: TILES.EMERALD_ORE },
  diamond_ore: { id: 'diamond_ore', name: 'Diamond Ore', category: 'materials', description: 'Rare deep subterranean ore.', stackSize: 64, color: '#64748b', accent: '#22d3ee', placeBlock: BlockId.DIAMOND_ORE, sellPrice: 45, uvTile: TILES.DIAMOND_ORE },
  crystal_ore: { id: 'crystal_ore', name: 'Crystal Vein', category: 'materials', description: 'Glowing cavern crystal ore.', stackSize: 64, color: '#475569', accent: '#c084fc', placeBlock: BlockId.CRYSTAL_ORE, sellPrice: 35, uvTile: TILES.CRYSTAL_ORE },
  copper_block: { id: 'copper_block', name: 'Block of Copper', category: 'blocks', description: 'Forged warm metallic copper building block.', stackSize: 64, color: '#c86a3c', accent: '#e08b5c', placeBlock: BlockId.COPPER_BLOCK, buyPrice: 32, sellPrice: 18, uvTile: TILES.COPPER_BLOCK },
  crystal_block: { id: 'crystal_block', name: 'Luminous Crystal', category: 'blocks', description: 'Bright glowing decorative crystal block.', stackSize: 64, color: '#38bdf8', accent: '#e0f2fe', placeBlock: BlockId.CRYSTAL_BLOCK, buyPrice: 48, sellPrice: 25, uvTile: TILES.CRYSTAL_BLOCK },
  crafting_table: { id: 'crafting_table', name: 'Crafting Bench', category: 'blocks', description: 'Place and interact to open full Crafting Workshop.', stackSize: 16, color: '#8b5a2b', accent: '#eab308', placeBlock: BlockId.CRAFTING_TABLE, buyPrice: 15, sellPrice: 6, uvTile: TILES.CRAFT_TOP },
  furnace: { id: 'furnace', name: 'Smelting Furnace', category: 'blocks', description: 'Smelt raw iron/gold ores, sand into glass, and cook food.', stackSize: 16, color: '#64748b', accent: '#f97316', placeBlock: BlockId.FURNACE, buyPrice: 22, sellPrice: 10, uvTile: TILES.FURNACE_FRONT },
  chest: { id: 'chest', name: 'Storage Chest', category: 'blocks', description: 'Store extra blocks, ores, and supplies safely.', stackSize: 16, color: '#92400e', accent: '#fbbf24', placeBlock: BlockId.CHEST, buyPrice: 18, sellPrice: 8, uvTile: TILES.CHEST_FRONT },
  torch: { id: 'torch', name: 'Lantern Torch', category: 'blocks', description: 'Illuminates dark underground caves and night bases.', stackSize: 64, color: '#fbbf24', accent: '#fef08a', placeBlock: BlockId.TORCH, buyPrice: 5, sellPrice: 2, uvTile: TILES.TORCH },
  farmland: { id: 'farmland', name: 'Tilled Plot', category: 'farming', description: 'Prepared soil for crops.', stackSize: 64, color: '#5c3a21', accent: '#3f2614', placeBlock: BlockId.FARMLAND, sellPrice: 1, uvTile: TILES.FARMLAND },
  fence: { id: 'fence', name: 'Oak Fence', category: 'blocks', description: 'Enclose gardens and livestock yards.', stackSize: 64, color: '#9a683a', accent: '#c08752', placeBlock: BlockId.FENCE, buyPrice: 6, sellPrice: 2, uvTile: TILES.FENCE },
  fence_gate: { id: 'fence_gate', name: 'Pasture Gate', category: 'blocks', description: 'Interactive wooden pasture gate (press Use/E to swing open).', stackSize: 16, color: '#a8733f', accent: '#fbbf24', placeBlock: BlockId.FENCE_GATE_CLOSED, buyPrice: 10, sellPrice: 4, uvTile: TILES.FENCE_GATE },
  door: { id: 'door', name: 'Timber Door', category: 'blocks', description: 'Place on builds and tap E/Interact to open or close.', stackSize: 16, color: '#7c4a21', accent: '#fbbf24', placeBlock: BlockId.DOOR_CLOSED, buyPrice: 14, sellPrice: 5, uvTile: TILES.DOOR },
  bed: { id: 'bed', name: 'Cozy Bed', category: 'blocks', description: 'Sleep through the night and save your village respawn point.', stackSize: 4, color: '#dc2626', accent: '#f8fafc', placeBlock: BlockId.BED, buyPrice: 24, sellPrice: 12, uvTile: TILES.BED_TOP },
  ladder: { id: 'ladder', name: 'Timber Ladder', category: 'blocks', description: 'Climb vertically up towers, mineshafts, and attics.', stackSize: 32, color: '#b47d49', accent: '#78350f', placeBlock: BlockId.LADDER, buyPrice: 6, sellPrice: 3, uvTile: TILES.LADDER },
  campfire: { id: 'campfire', name: 'Hearth Campfire', category: 'blocks', description: 'Warm glowing camp hearth; tap Use/E to roast raw meat or fish.', stackSize: 8, color: '#ea580c', accent: '#fde047', placeBlock: BlockId.CAMPFIRE, buyPrice: 14, sellPrice: 6, uvTile: TILES.CAMPFIRE },
  stairs: { id: 'stairs', name: 'Timber Stairs', category: 'blocks', description: 'Stepped wooden stairs for smooth indoor climbing.', stackSize: 32, color: '#b47d49', accent: '#d49d64', placeBlock: BlockId.STAIRS, buyPrice: 8, sellPrice: 3, uvTile: TILES.STAIRS },
  sign: { id: 'sign', name: 'Village Sign', category: 'blocks', description: 'Readable wooden signpost for naming farms and districts.', stackSize: 16, color: '#c68f56', accent: '#5c3a21', placeBlock: BlockId.SIGN, buyPrice: 8, sellPrice: 3, uvTile: TILES.SIGN },
  food_crate: { id: 'food_crate', name: 'Harvest Crate', category: 'blocks', description: 'Sturdy pantry storage crate.', stackSize: 16, color: '#b47d49', accent: '#22c55e', placeBlock: BlockId.FOOD_CRATE, buyPrice: 16, sellPrice: 7, uvTile: TILES.FOOD_CRATE },
  shop_counter: { id: 'shop_counter', name: 'Merchant Counter', category: 'blocks', description: 'Village trading desk. Press E / Use to open the Store.', stackSize: 4, color: '#92400e', accent: '#fbbf24', placeBlock: BlockId.SHOP_COUNTER, buyPrice: 35, sellPrice: 16, uvTile: TILES.SHOP_COUNTER },
  rail_straight: { id: 'rail_straight', name: 'Railway Track', category: 'rails', description: 'Straight iron rail for minecart transit lines.', stackSize: 64, color: '#94a3b8', accent: '#78350f', placeBlock: BlockId.RAIL_STRAIGHT_NS, buyPrice: 8, sellPrice: 4, uvTile: TILES.RAIL_STRAIGHT },
  rail_corner: { id: 'rail_corner', name: 'Curved Rail', category: 'rails', description: '90-degree turn rail to build sweeping loops.', stackSize: 64, color: '#94a3b8', accent: '#b45309', placeBlock: BlockId.RAIL_CORNER_NE, buyPrice: 8, sellPrice: 4, uvTile: TILES.RAIL_CORNER },
  rail_slope: { id: 'rail_slope', name: 'Sloped Rail', category: 'rails', description: 'Inclined ramp track to climb or descend hills.', stackSize: 64, color: '#cbd5e1', accent: '#d97706', placeBlock: BlockId.RAIL_SLOPE_N, buyPrice: 10, sellPrice: 5, uvTile: TILES.RAIL_STRAIGHT },
  rail_powered: { id: 'rail_powered', name: 'Powered Rail', category: 'rails', description: 'High-speed gold booster rail that launches minecarts.', stackSize: 64, color: '#f59e0b', accent: '#ef4444', placeBlock: BlockId.RAIL_POWERED_NS, buyPrice: 18, sellPrice: 9, uvTile: TILES.RAIL_POWERED },
  minecart: { id: 'minecart', name: 'Iron Minecart', category: 'rails', description: 'Place onto any railway track and press E / Interact to ride!', stackSize: 4, color: '#94a3b8', accent: '#e2e8f0', buyPrice: 45, sellPrice: 20 },
  stick: { id: 'stick', name: 'Wood Stick', category: 'materials', description: 'Used for crafting tools, torches, and rails.', stackSize: 64, color: '#8b5a2b', accent: '#b47d49', fuelSeconds: 5, buyPrice: 2, sellPrice: 1 },
  coal: { id: 'coal', name: 'Ember Coal', category: 'materials', description: 'Long-burning furnace fuel & torch material.', stackSize: 64, color: '#1f2937', accent: '#4b5563', fuelSeconds: 40, buyPrice: 8, sellPrice: 5 },
  flint: { id: 'flint', name: 'Sharp Flint', category: 'materials', description: 'Chipped stone shard found in river gravel.', stackSize: 64, color: '#374151', accent: '#9ca3af', buyPrice: 6, sellPrice: 3 },
  raw_copper: { id: 'raw_copper', name: 'Raw Copper', category: 'materials', description: 'Unrefined copper cluster. Smelt into Copper Ingots.', stackSize: 64, color: '#c86a3c', accent: '#34d399', smeltOutput: 'copper_ingot', buyPrice: 12, sellPrice: 6 },
  raw_tin: { id: 'raw_tin', name: 'Raw Tin', category: 'materials', description: 'Unrefined tin cluster. Smelt into Tin Ingots.', stackSize: 64, color: '#94a3b8', accent: '#f1f5f9', smeltOutput: 'tin_ingot', buyPrice: 12, sellPrice: 6 },
  raw_iron: { id: 'raw_iron', name: 'Raw Iron', category: 'materials', description: 'Mined iron nugget chunk. Smelt in a Furnace into Iron Ingots.', stackSize: 64, color: '#b48a6a', accent: '#e2a572', smeltOutput: 'iron_ingot', buyPrice: 16, sellPrice: 9 },
  raw_gold: { id: 'raw_gold', name: 'Raw Gold', category: 'materials', description: 'Mined gold nugget chunk. Smelt in a Furnace into Gold Ingots.', stackSize: 64, color: '#ca8a04', accent: '#fde047', smeltOutput: 'gold_ingot', buyPrice: 26, sellPrice: 15 },
  copper_ingot: { id: 'copper_ingot', name: 'Copper Ingot', category: 'materials', description: 'Smelted copper bar for early tools, armor, and bronze alloys.', stackSize: 64, color: '#d97742', accent: '#fca572', buyPrice: 16, sellPrice: 9 },
  tin_ingot: { id: 'tin_ingot', name: 'Tin Ingot', category: 'materials', description: 'Light silvery metal combined with Copper to forge Bronze.', stackSize: 64, color: '#cbd5e1', accent: '#f1f5f9', buyPrice: 16, sellPrice: 9 },
  bronze_ingot: { id: 'bronze_ingot', name: 'Bronze Ingot', category: 'materials', description: 'Sturdy Copper-Tin alloy bar for reinforced gear.', stackSize: 64, color: '#b4692e', accent: '#fbbf24', buyPrice: 22, sellPrice: 13 },
  iron_ingot: { id: 'iron_ingot', name: 'Iron Ingot', category: 'materials', description: 'Refined iron bar for tools, armor, rails, and repairs.', stackSize: 64, color: '#cbd5e1', accent: '#f8fafc', buyPrice: 24, sellPrice: 14 },
  gold_ingot: { id: 'gold_ingot', name: 'Gold Ingot', category: 'materials', description: 'Precious gold bar for swift Gold tools & Powered Rails.', stackSize: 64, color: '#facc15', accent: '#fef08a', buyPrice: 38, sellPrice: 24 },
  redstone: { id: 'redstone', name: 'Redstone Dust', category: 'materials', description: 'Place conductive dust lines to connect switches, torches, lamps & pistons.', stackSize: 64, color: '#ef4444', accent: '#fca5a5', placeBlock: BlockId.REDSTONE_WIRE, buyPrice: 22, sellPrice: 12 },
  lapis: { id: 'lapis', name: 'Lapis Lazuli', category: 'materials', description: 'Azure gem used for enchanting and cobalt pigment.', stackSize: 64, color: '#2563eb', accent: '#93c5fd', buyPrice: 24, sellPrice: 14 },
  emerald: { id: 'emerald', name: 'Emerald', category: 'materials', description: 'Brilliant mountain jewel prized by village traders.', stackSize: 64, color: '#10b981', accent: '#6ee7b7', buyPrice: 75, sellPrice: 48 },
  diamond: { id: 'diamond', name: 'Star Diamond', category: 'materials', description: 'Ultra-hard gem needed to mine Obsidian and forge Diamond gear.', stackSize: 64, color: '#22d3ee', accent: '#a5f3fc', buyPrice: 90, sellPrice: 55 },
  crystal_shard: { id: 'crystal_shard', name: 'Crystal Shard', category: 'materials', description: 'Luminescent cavern shard used for Tier-6 Crystal-Obsidianite tools.', stackSize: 64, color: '#c084fc', accent: '#e9d5ff', buyPrice: 40, sellPrice: 25 },

  // Pickaxes (Tier 1..6 + Copper)
  wood_pickaxe: { id: 'wood_pickaxe', name: 'Wood Pickaxe', category: 'tools', description: 'Tier 1 Pickaxe: harvests Stone & Coal Ore cleanly.', stackSize: 1, color: '#b47d49', accent: '#78350f', toolKind: 'pickaxe', toolTier: 1, toolPower: 2.3, maxDurability: 60, weaponDamage: 4, sellPrice: 6 },
  stone_pickaxe: { id: 'stone_pickaxe', name: 'Stone Pickaxe', category: 'tools', description: 'Tier 2 Pickaxe: unlocks Iron Ore harvesting.', stackSize: 1, color: '#94a3b8', accent: '#78350f', toolKind: 'pickaxe', toolTier: 2, toolPower: 3.6, maxDurability: 132, weaponDamage: 6, sellPrice: 12 },
  copper_pickaxe: { id: 'copper_pickaxe', name: 'Copper Pickaxe', category: 'tools', description: 'Tier 2 Copper Pickaxe: faster & longer-lasting than stone.', stackSize: 1, color: '#d97742', accent: '#78350f', toolKind: 'pickaxe', toolTier: 2, toolPower: 4.3, maxDurability: 190, weaponDamage: 7, buyPrice: 28, sellPrice: 16 },
  iron_pickaxe: { id: 'iron_pickaxe', name: 'Iron Pickaxe', category: 'tools', description: 'Tier 3 Pickaxe: unlocks Gold & Diamond Ore harvesting.', stackSize: 1, color: '#e2e8f0', accent: '#78350f', toolKind: 'pickaxe', toolTier: 3, toolPower: 5.2, maxDurability: 250, weaponDamage: 8, buyPrice: 45, sellPrice: 24 },
  gold_pickaxe: { id: 'gold_pickaxe', name: 'Gold Pickaxe', category: 'tools', description: 'Tier 4 Pickaxe: blazing mining speed & Crystal veins, low durability.', stackSize: 1, color: '#facc15', accent: '#78350f', toolKind: 'pickaxe', toolTier: 4, toolPower: 7.4, maxDurability: 52, weaponDamage: 7, buyPrice: 55, sellPrice: 28 },
  diamond_pickaxe: { id: 'diamond_pickaxe', name: 'Diamond Pickaxe', category: 'tools', description: 'Tier 5 Pickaxe: pierces Obsidian & deep cavern veins.', stackSize: 1, color: '#22d3ee', accent: '#78350f', toolKind: 'pickaxe', toolTier: 5, toolPower: 8.6, maxDurability: 780, weaponDamage: 10, sellPrice: 80 },
  crystal_pickaxe: { id: 'crystal_pickaxe', name: 'Crystal Pickaxe', category: 'tools', description: 'Tier 6 Obsidianite Pickaxe: supreme mining speed & 1250 durability.', stackSize: 1, color: '#c084fc', accent: '#38bdf8', toolKind: 'pickaxe', toolTier: 6, toolPower: 11.5, maxDurability: 1250, weaponDamage: 12, sellPrice: 145 },

  // Axes (Tier 1..6 + Copper) — Heavy Cleave Weapons
  wood_axe: { id: 'wood_axe', name: 'Wood Axe', category: 'tools', description: 'Tier 1 Axe: chops timber and cleaves enemies (+9 ATK).', stackSize: 1, color: '#b47d49', accent: '#78350f', toolKind: 'axe', toolTier: 1, toolPower: 2.3, maxDurability: 60, weaponDamage: 9, attackSpeedSec: 0.62, attackReach: 3.6, knockback: 6.4, sellPrice: 6 },
  stone_axe: { id: 'stone_axe', name: 'Stone Axe', category: 'tools', description: 'Tier 2 Axe: heavy chopping & stagger cleave (+13 ATK).', stackSize: 1, color: '#94a3b8', accent: '#78350f', toolKind: 'axe', toolTier: 2, toolPower: 3.5, maxDurability: 132, weaponDamage: 13, attackSpeedSec: 0.62, attackReach: 3.6, knockback: 6.8, sellPrice: 12 },
  copper_axe: { id: 'copper_axe', name: 'Copper Axe', category: 'tools', description: 'Tier 2 Copper Axe: swift woodland chopper (+15 ATK).', stackSize: 1, color: '#d97742', accent: '#78350f', toolKind: 'axe', toolTier: 2, toolPower: 4.2, maxDurability: 190, weaponDamage: 15, attackSpeedSec: 0.6, attackReach: 3.6, knockback: 7.0, buyPrice: 26, sellPrice: 15 },
  iron_axe: { id: 'iron_axe', name: 'Iron Axe', category: 'tools', description: 'Tier 3 Axe: heavy forestry & battle axe (+18 ATK).', stackSize: 1, color: '#cbd5e1', accent: '#78350f', toolKind: 'axe', toolTier: 3, toolPower: 5.0, maxDurability: 250, weaponDamage: 18, attackSpeedSec: 0.58, attackReach: 3.7, knockback: 7.2, buyPrice: 40, sellPrice: 22 },
  gold_axe: { id: 'gold_axe', name: 'Gold Axe', category: 'tools', description: 'Tier 4 Axe: swift gilded woodcutter & cleaver (+16 ATK).', stackSize: 1, color: '#facc15', accent: '#78350f', toolKind: 'axe', toolTier: 4, toolPower: 7.0, maxDurability: 52, weaponDamage: 16, attackSpeedSec: 0.48, attackReach: 3.6, knockback: 6.6, sellPrice: 26 },
  diamond_axe: { id: 'diamond_axe', name: 'Diamond Axe', category: 'tools', description: 'Tier 5 Axe: brutal cleave & instant logging (+28 ATK).', stackSize: 1, color: '#22d3ee', accent: '#78350f', toolKind: 'axe', toolTier: 5, toolPower: 8.4, maxDurability: 780, weaponDamage: 28, attackSpeedSec: 0.54, attackReach: 3.8, knockback: 7.6, sellPrice: 75 },
  crystal_axe: { id: 'crystal_axe', name: 'Crystal Axe', category: 'tools', description: 'Tier 6 Obsidianite Axe: apex cleave (+36 ATK).', stackSize: 1, color: '#c084fc', accent: '#38bdf8', toolKind: 'axe', toolTier: 6, toolPower: 10.8, maxDurability: 1250, weaponDamage: 36, attackSpeedSec: 0.5, attackReach: 3.9, knockback: 8.0, sellPrice: 135 },

  // Shovels (Tier 1..6 + Copper)
  wood_shovel: { id: 'wood_shovel', name: 'Wood Shovel', category: 'tools', description: 'Tier 1 Shovel: digs soil, sand, gravel, and snow quickly.', stackSize: 1, color: '#b47d49', accent: '#78350f', toolKind: 'shovel', toolTier: 1, toolPower: 2.5, maxDurability: 60, weaponDamage: 4, attackSpeedSec: 0.44, attackReach: 3.4, knockback: 4.5, sellPrice: 5 },
  stone_shovel: { id: 'stone_shovel', name: 'Stone Shovel', category: 'tools', description: 'Tier 2 Shovel: sturdy excavation spade.', stackSize: 1, color: '#94a3b8', accent: '#78350f', toolKind: 'shovel', toolTier: 2, toolPower: 3.8, maxDurability: 132, weaponDamage: 5, attackSpeedSec: 0.44, attackReach: 3.4, knockback: 4.6, sellPrice: 10 },
  copper_shovel: { id: 'copper_shovel', name: 'Copper Shovel', category: 'tools', description: 'Tier 2 Copper Shovel: durable earth excavator.', stackSize: 1, color: '#d97742', accent: '#78350f', toolKind: 'shovel', toolTier: 2, toolPower: 4.6, maxDurability: 190, weaponDamage: 5, attackSpeedSec: 0.43, attackReach: 3.4, knockback: 4.7, buyPrice: 22, sellPrice: 13 },
  iron_shovel: { id: 'iron_shovel', name: 'Iron Shovel', category: 'tools', description: 'Tier 3 Shovel: clears paths and earthworks smoothly.', stackSize: 1, color: '#e2e8f0', accent: '#78350f', toolKind: 'shovel', toolTier: 3, toolPower: 5.5, maxDurability: 250, weaponDamage: 6, attackSpeedSec: 0.42, attackReach: 3.4, knockback: 4.8, buyPrice: 32, sellPrice: 18 },
  gold_shovel: { id: 'gold_shovel', name: 'Gold Shovel', category: 'tools', description: 'Tier 4 Shovel: rapid earth clearing with light frame.', stackSize: 1, color: '#facc15', accent: '#78350f', toolKind: 'shovel', toolTier: 4, toolPower: 7.8, maxDurability: 52, weaponDamage: 5, attackSpeedSec: 0.36, attackReach: 3.4, knockback: 4.6, sellPrice: 22 },
  diamond_shovel: { id: 'diamond_shovel', name: 'Diamond Shovel', category: 'tools', description: 'Tier 5 Shovel: effortless terraforming spade.', stackSize: 1, color: '#22d3ee', accent: '#78350f', toolKind: 'shovel', toolTier: 5, toolPower: 9.0, maxDurability: 780, weaponDamage: 8, attackSpeedSec: 0.4, attackReach: 3.5, knockback: 5.0, sellPrice: 70 },
  crystal_shovel: { id: 'crystal_shovel', name: 'Crystal Shovel', category: 'tools', description: 'Tier 6 Obsidianite Shovel: instant terrain carving.', stackSize: 1, color: '#c084fc', accent: '#38bdf8', toolKind: 'shovel', toolTier: 6, toolPower: 11.5, maxDurability: 1250, weaponDamage: 9, attackSpeedSec: 0.38, attackReach: 3.5, knockback: 5.2, sellPrice: 125 },

  // Swords (Tier 1..6 + Copper) & Ranged Bow + Arrows + Shield
  wood_sword: { id: 'wood_sword', name: 'Wooden Sword', category: 'weapons', description: 'Tier 1 Sword: crisp starter melee blade (+12 ATK).', stackSize: 1, color: '#b47d49', accent: '#fef3c7', toolKind: 'sword', toolTier: 1, toolPower: 1.5, maxDurability: 64, weaponDamage: 12, attackSpeedSec: 0.38, attackReach: 4.1, knockback: 5.4, sellPrice: 8 },
  stone_sword: { id: 'stone_sword', name: 'Stone Sword', category: 'weapons', description: 'Tier 2 Sword: chipped rock combat blade (+16 ATK).', stackSize: 1, color: '#94a3b8', accent: '#e2e8f0', toolKind: 'sword', toolTier: 2, toolPower: 1.6, maxDurability: 132, weaponDamage: 16, attackSpeedSec: 0.4, attackReach: 4.2, knockback: 5.8, sellPrice: 14 },
  copper_sword: { id: 'copper_sword', name: 'Copper Sword', category: 'weapons', description: 'Tier 2 Copper Sword: crisp bronze-trimmed blade (+19 ATK).', stackSize: 1, color: '#d97742', accent: '#fde68a', toolKind: 'sword', toolTier: 2, toolPower: 1.7, maxDurability: 190, weaponDamage: 19, attackSpeedSec: 0.37, attackReach: 4.2, knockback: 6.0, buyPrice: 34, sellPrice: 18 },
  iron_sword: { id: 'iron_sword', name: 'Iron Sword', category: 'weapons', description: 'Tier 3 Sword: reliable forged steel blade (+22 ATK).', stackSize: 1, color: '#e2e8f0', accent: '#38bdf8', toolKind: 'sword', toolTier: 3, toolPower: 1.8, maxDurability: 250, weaponDamage: 22, attackSpeedSec: 0.36, attackReach: 4.3, knockback: 6.2, buyPrice: 52, sellPrice: 28 },
  gold_sword: { id: 'gold_sword', name: 'Gold Sword', category: 'weapons', description: 'Tier 4 Sword: light gilded speed blade (+20 ATK).', stackSize: 1, color: '#facc15', accent: '#fef9c3', toolKind: 'sword', toolTier: 4, toolPower: 2.0, maxDurability: 52, weaponDamage: 20, attackSpeedSec: 0.28, attackReach: 4.2, knockback: 5.6, sellPrice: 30 },
  diamond_sword: { id: 'diamond_sword', name: 'Diamond Sword', category: 'weapons', description: 'Tier 5 Sword: radiant crystal-honed greatsword (+36 ATK).', stackSize: 1, color: '#22d3ee', accent: '#ffffff', toolKind: 'sword', toolTier: 5, toolPower: 2.0, maxDurability: 780, weaponDamage: 36, attackSpeedSec: 0.34, attackReach: 4.5, knockback: 6.8, sellPrice: 95 },
  crystal_sword: { id: 'crystal_sword', name: 'Crystal Edge', category: 'weapons', description: 'Tier 6 Obsidianite Sword: mythic void-forged blade (+48 ATK).', stackSize: 1, color: '#c084fc', accent: '#38bdf8', toolKind: 'sword', toolTier: 6, toolPower: 2.2, maxDurability: 1250, weaponDamage: 48, attackSpeedSec: 0.31, attackReach: 4.6, knockback: 7.2, sellPrice: 160 },
  bow: { id: 'bow', name: 'Hunter Bow', category: 'weapons', description: 'Ranged bow! Hold Attack to draw & launch Arrows (up to +26 Crit DMG).', stackSize: 1, color: '#9a683a', accent: '#e2e8f0', toolKind: 'bow', toolTier: 1, toolPower: 1.0, maxDurability: 384, weaponDamage: 16, attackSpeedSec: 0.42, attackReach: 36, knockback: 5.5, buyPrice: 36, sellPrice: 18 },
  arrow: { id: 'arrow', name: 'Hunting Arrow', category: 'weapons', description: 'Ammo fired by Hunter Bow.', stackSize: 64, color: '#cbd5e1', accent: '#9a683a', buyPrice: 4, sellPrice: 2 },
  shield: { id: 'shield', name: 'Bastion Shield', category: 'weapons', description: 'Equip in Off-Hand to block incoming monster & arrow damage.', stackSize: 1, color: '#92400e', accent: '#cbd5e1', toolKind: 'shield', toolTier: 3, maxDurability: 336, armorDefense: 4, buyPrice: 42, sellPrice: 22 },

  // Hoes & Utility
  hoe: { id: 'hoe', name: 'Farmer Hoe', category: 'tools', description: 'Till grass or dirt into irrigated farmland.', stackSize: 1, color: '#94a3b8', accent: '#78350f', toolKind: 'hoe', toolTier: 2, toolPower: 2.2, maxDurability: 140, buyPrice: 18, sellPrice: 9 },
  copper_hoe: { id: 'copper_hoe', name: 'Copper Hoe', category: 'tools', description: 'Sturdy copper hoe for orchard and grain plots.', stackSize: 1, color: '#d97742', accent: '#78350f', toolKind: 'hoe', toolTier: 2, toolPower: 2.6, maxDurability: 190, buyPrice: 24, sellPrice: 12 },
  iron_hoe: { id: 'iron_hoe', name: 'Iron Hoe', category: 'tools', description: 'Durable steel hoe for wide farm fields.', stackSize: 1, color: '#e2e8f0', accent: '#78350f', toolKind: 'hoe', toolTier: 3, toolPower: 3.0, maxDurability: 260, buyPrice: 34, sellPrice: 18 },
  diamond_hoe: { id: 'diamond_hoe', name: 'Diamond Hoe', category: 'tools', description: 'Master agricultural hoe built to last.', stackSize: 1, color: '#22d3ee', accent: '#78350f', toolKind: 'hoe', toolTier: 5, toolPower: 4.5, maxDurability: 780, sellPrice: 60 },
  water_bucket: { id: 'water_bucket', name: 'Water Bucket', category: 'farming', description: 'Hydrate dry farmland plots or scoop water from rivers.', stackSize: 1, color: '#38bdf8', accent: '#cbd5e1', toolKind: 'bucket', toolTier: 1, maxDurability: 64, buyPrice: 24, sellPrice: 12 },
  fishing_rod: { id: 'fishing_rod', name: 'Angler Rod', category: 'farming', description: 'Use while facing water to catch Fresh Fish!', stackSize: 1, color: '#b47d49', accent: '#38bdf8', toolKind: 'fishing_rod', toolTier: 1, maxDurability: 96, buyPrice: 22, sellPrice: 10 },

  // Armor (4-slot + legacy aliases)
  leather_armor: { id: 'leather_armor', name: 'Leather Tunic', category: 'armor', description: 'Chestplate armor (+6 Armor).', stackSize: 1, color: '#92400e', accent: '#d97706', armorSlot: 'chest', armorDefense: 6, maxDurability: 120, buyPrice: 38, sellPrice: 18 },
  iron_armor: { id: 'iron_armor', name: 'Iron Chestplate', category: 'armor', description: 'Chestplate armor (+12 Armor).', stackSize: 1, color: '#cbd5e1', accent: '#64748b', armorSlot: 'chest', armorDefense: 12, maxDurability: 260, buyPrice: 85, sellPrice: 44 },
  diamond_armor: { id: 'diamond_armor', name: 'Diamond Plate', category: 'armor', description: 'Chestplate armor (+18 Armor).', stackSize: 1, color: '#22d3ee', accent: '#0284c7', armorSlot: 'chest', armorDefense: 18, maxDurability: 720, sellPrice: 140 },

  leather_helmet: { id: 'leather_helmet', name: 'Leather Cap', category: 'armor', description: 'Light head protection (+3 Armor).', stackSize: 1, color: '#92400e', accent: '#d97706', armorSlot: 'helmet', armorDefense: 3, maxDurability: 110, buyPrice: 22, sellPrice: 10 },
  leather_chestplate: { id: 'leather_chestplate', name: 'Leather Jerkin', category: 'armor', description: 'Light chest armor (+5 Armor).', stackSize: 1, color: '#92400e', accent: '#d97706', armorSlot: 'chest', armorDefense: 5, maxDurability: 130, buyPrice: 36, sellPrice: 16 },
  leather_leggings: { id: 'leather_leggings', name: 'Leather Greaves', category: 'armor', description: 'Light leg protection (+4 Armor).', stackSize: 1, color: '#92400e', accent: '#d97706', armorSlot: 'legs', armorDefense: 4, maxDurability: 120, buyPrice: 28, sellPrice: 14 },
  leather_boots: { id: 'leather_boots', name: 'Leather Boots', category: 'armor', description: 'Light trail boots (+2 Armor).', stackSize: 1, color: '#92400e', accent: '#d97706', armorSlot: 'boots', armorDefense: 2, maxDurability: 110, buyPrice: 20, sellPrice: 10 },

  copper_helmet: { id: 'copper_helmet', name: 'Copper Helm', category: 'armor', description: 'Forged copper helm (+4 Armor).', stackSize: 1, color: '#d97742', accent: '#fca572', armorSlot: 'helmet', armorDefense: 4, maxDurability: 185, buyPrice: 32, sellPrice: 16 },
  copper_chestplate: { id: 'copper_chestplate', name: 'Copper Cuirass', category: 'armor', description: 'Forged copper chestplate (+7 Armor).', stackSize: 1, color: '#d97742', accent: '#fca572', armorSlot: 'chest', armorDefense: 7, maxDurability: 215, buyPrice: 54, sellPrice: 28 },
  copper_leggings: { id: 'copper_leggings', name: 'Copper Greaves', category: 'armor', description: 'Forged copper leg armor (+5 Armor).', stackSize: 1, color: '#d97742', accent: '#fca572', armorSlot: 'legs', armorDefense: 5, maxDurability: 200, buyPrice: 44, sellPrice: 22 },
  copper_boots: { id: 'copper_boots', name: 'Copper Boots', category: 'armor', description: 'Reinforced copper boots (+3 Armor).', stackSize: 1, color: '#d97742', accent: '#fca572', armorSlot: 'boots', armorDefense: 3, maxDurability: 185, buyPrice: 28, sellPrice: 14 },

  iron_helmet: { id: 'iron_helmet', name: 'Iron Helm', category: 'armor', description: 'Forged iron helm (+5 Armor).', stackSize: 1, color: '#cbd5e1', accent: '#64748b', armorSlot: 'helmet', armorDefense: 5, maxDurability: 240, buyPrice: 45, sellPrice: 24 },
  iron_chestplate: { id: 'iron_chestplate', name: 'Iron Cuirass', category: 'armor', description: 'Heavy steel chest armor (+8 Armor).', stackSize: 1, color: '#cbd5e1', accent: '#64748b', armorSlot: 'chest', armorDefense: 8, maxDurability: 280, buyPrice: 78, sellPrice: 40 },
  iron_leggings: { id: 'iron_leggings', name: 'Iron Leggings', category: 'armor', description: 'Steel leg plates (+6 Armor).', stackSize: 1, color: '#cbd5e1', accent: '#64748b', armorSlot: 'legs', armorDefense: 6, maxDurability: 260, buyPrice: 60, sellPrice: 32 },
  iron_boots: { id: 'iron_boots', name: 'Iron Sabatons', category: 'armor', description: 'Reinforced iron boots (+4 Armor).', stackSize: 1, color: '#cbd5e1', accent: '#64748b', armorSlot: 'boots', armorDefense: 4, maxDurability: 240, buyPrice: 40, sellPrice: 20 },

  diamond_helmet: { id: 'diamond_helmet', name: 'Diamond Crown', category: 'armor', description: 'Gemstone helm (+7 Armor).', stackSize: 1, color: '#22d3ee', accent: '#0284c7', armorSlot: 'helmet', armorDefense: 7, maxDurability: 680, sellPrice: 85 },
  diamond_chestplate: { id: 'diamond_chestplate', name: 'Diamond Cuirass', category: 'armor', description: 'Supreme chestplate (+12 Armor).', stackSize: 1, color: '#22d3ee', accent: '#0284c7', armorSlot: 'chest', armorDefense: 12, maxDurability: 760, sellPrice: 135 },
  diamond_leggings: { id: 'diamond_leggings', name: 'Diamond Greaves', category: 'armor', description: 'Crystal-forged leggings (+9 Armor).', stackSize: 1, color: '#22d3ee', accent: '#0284c7', armorSlot: 'legs', armorDefense: 9, maxDurability: 720, sellPrice: 110 },
  diamond_boots: { id: 'diamond_boots', name: 'Diamond Boots', category: 'armor', description: 'Unbreakable-grade boots (+6 Armor).', stackSize: 1, color: '#22d3ee', accent: '#0284c7', armorSlot: 'boots', armorDefense: 6, maxDurability: 680, sellPrice: 75 },

  // Farming & Food & Mob drops
  wheat_seeds: { id: 'wheat_seeds', name: 'Wheat Seeds', category: 'farming', description: 'Plant on tilled soil to grow Golden Wheat.', stackSize: 64, color: '#eab308', accent: '#4ade80', placeBlock: BlockId.WHEAT_CROP_YOUNG, buyPrice: 4, sellPrice: 2 },
  carrot_seeds: { id: 'carrot_seeds', name: 'Carrot Tops', category: 'farming', description: 'Plant on tilled soil to grow sweet Carrots.', stackSize: 64, color: '#f97316', accent: '#22c55e', placeBlock: BlockId.CARROT_CROP_YOUNG, buyPrice: 5, sellPrice: 2 },
  berry_seeds: { id: 'berry_seeds', name: 'Moonberry Seeds', category: 'farming', description: 'Plant on tilled soil to grow glowing Moonberries.', stackSize: 64, color: '#38bdf8', accent: '#c084fc', placeBlock: BlockId.BERRY_CROP, buyPrice: 12, sellPrice: 5 },
  wheat: { id: 'wheat', name: 'Golden Wheat', category: 'farming', description: 'Craft into Bread or feed & breed cows and sheep.', stackSize: 64, color: '#facc15', accent: '#ca8a04', sellPrice: 8 },
  carrot: { id: 'carrot', name: 'Garden Carrot', category: 'food', description: 'Crunchy harvest vegetable (+4 Hunger, +2 Health).', stackSize: 32, color: '#f97316', accent: '#4ade80', foodRestore: 4, healHp: 2, buyPrice: 10, sellPrice: 6 },
  bread: { id: 'bread', name: 'Hearth Bread', category: 'food', description: 'Restores +6 Hunger and +4 Health.', stackSize: 16, color: '#d97706', accent: '#fde68a', foodRestore: 6, healHp: 4, buyPrice: 14, sellPrice: 8 },
  apple: { id: 'apple', name: 'Forest Apple', category: 'food', description: 'Crisp orchard fruit (+4 Hunger, +2 Health).', stackSize: 16, color: '#ef4444', accent: '#4ade80', foodRestore: 4, healHp: 2, buyPrice: 8, sellPrice: 4 },
  moonberry: { id: 'moonberry', name: 'Moonberry', category: 'food', description: 'Sweet glowing berry (+5 Hunger, +6 Health).', stackSize: 16, color: '#38bdf8', accent: '#e0f2fe', foodRestore: 5, healHp: 6, buyPrice: 20, sellPrice: 12 },
  raw_beef: { id: 'raw_beef', name: 'Raw Steak', category: 'food', description: 'Cook in a Furnace or Campfire for maximum nutrition.', stackSize: 16, color: '#b91c1c', accent: '#fca5a5', foodRestore: 3, healHp: 1, smeltOutput: 'cooked_beef', sellPrice: 6 },
  cooked_beef: { id: 'cooked_beef', name: 'Roast Steak', category: 'food', description: 'Hearty seared steak (+8 Hunger, +8 Health).', stackSize: 16, color: '#78350f', accent: '#f59e0b', foodRestore: 8, healHp: 8, buyPrice: 22, sellPrice: 14 },
  raw_fish: { id: 'raw_fish', name: 'River Trout', category: 'food', description: 'Fresh catch. Roast on a Campfire or Furnace!', stackSize: 16, color: '#60a5fa', accent: '#e2e8f0', foodRestore: 2, healHp: 1, smeltOutput: 'cooked_fish', sellPrice: 7 },
  cooked_fish: { id: 'cooked_fish', name: 'Grilled Trout', category: 'food', description: 'Savory grilled fish (+6 Hunger, +6 Health).', stackSize: 16, color: '#d97706', accent: '#fde68a', foodRestore: 6, healHp: 6, buyPrice: 18, sellPrice: 12 },
  egg: { id: 'egg', name: 'Farm Egg', category: 'farming', description: 'Laid by village hens.', stackSize: 16, color: '#fef3c7', accent: '#fde68a', foodRestore: 2, healHp: 2, sellPrice: 6 },
  milk_bucket: { id: 'milk_bucket', name: 'Fresh Milk', category: 'food', description: 'Refreshing dairy milk (+4 Hunger, +6 Health).', stackSize: 8, color: '#f8fafc', accent: '#94a3b8', foodRestore: 4, healHp: 6, buyPrice: 18, sellPrice: 10 },
  fodder: { id: 'fodder', name: 'Animal Fodder', category: 'farming', description: 'Feed two nearby animals to breed a baby animal!', stackSize: 64, color: '#ca8a04', accent: '#eab308', buyPrice: 5, sellPrice: 2 },
  bone: { id: 'bone', name: 'Ancient Bone', category: 'materials', description: 'Dropped by skeletons at night; tame wild Wolves with Bones!', stackSize: 64, color: '#f1f5f9', accent: '#cbd5e1', sellPrice: 5 },
  spider_silk: { id: 'spider_silk', name: 'Spider Silk', category: 'materials', description: 'Strong woven silk used for fishing rods and bows.', stackSize: 64, color: '#e2e8f0', accent: '#94a3b8', buyPrice: 10, sellPrice: 6 },
  empty_bucket: { id: 'empty_bucket', name: 'Empty Bucket', category: 'tools', description: 'Scoop Water or Molten Lava sources cleanly.', stackSize: 8, color: '#94a3b8', accent: '#cbd5e1', toolKind: 'bucket', toolTier: 2, maxDurability: 64, buyPrice: 18, sellPrice: 9 },
  lava_bucket: { id: 'lava_bucket', name: 'Lava Bucket', category: 'tools', description: 'Pour glowing magma or use as long-lasting furnace fuel (120s).', stackSize: 1, color: '#f97316', accent: '#fde047', toolKind: 'bucket', toolTier: 2, maxDurability: 64, fuelSeconds: 120, buyPrice: 46, sellPrice: 22 },
  shears: { id: 'shears', name: 'Iron Shears', category: 'tools', description: 'Shear Wool cleanly from sheep or harvest intact tree leaves.', stackSize: 1, color: '#cbd5e1', accent: '#dc2626', toolKind: 'shears', toolTier: 3, toolPower: 5.5, maxDurability: 238, buyPrice: 26, sellPrice: 12 },
  wool: { id: 'wool', name: 'Fluffy Wool', category: 'materials', description: 'Sheared from sheep. Craft cozy Beds!', stackSize: 64, color: '#f8fafc', accent: '#cbd5e1', buyPrice: 10, sellPrice: 5 },
  gunpowder: { id: 'gunpowder', name: 'Gunpowder', category: 'materials', description: 'Volatile powder dropped by Creepers.', stackSize: 64, color: '#475569', accent: '#94a3b8', sellPrice: 12 },
  ender_pearl: { id: 'ender_pearl', name: 'Ender Pearl', category: 'materials', description: 'Throw or trade rare teleporting Enderman pearls!', stackSize: 16, color: '#0f766e', accent: '#2dd4bf', sellPrice: 38 },
  slimeball: { id: 'slimeball', name: 'Slimeball', category: 'materials', description: 'Bouncy green gel dropped by Swamp Slimes.', stackSize: 64, color: '#22c55e', accent: '#86efac', sellPrice: 11 },
  clay_ball: { id: 'clay_ball', name: 'Clay Ball', category: 'materials', description: 'Mold 4 into River Clay or smelt into Bricks!', stackSize: 64, color: '#94a3b8', accent: '#cbd5e1', smeltOutput: 'bricks', sellPrice: 4 },
  cactus: { id: 'cactus', name: 'Desert Cactus', category: 'blocks', description: 'Spiny desert succulent.', stackSize: 64, color: '#15803d', accent: '#4ade80', placeBlock: BlockId.CACTUS, sellPrice: 3 },
  birch_log: { id: 'birch_log', name: 'Birch Timber', category: 'blocks', description: 'Crisp pale bark timber. Craft into Birch Planks.', stackSize: 64, color: '#e2e8f0', accent: '#334155', placeBlock: BlockId.BIRCH_LOG, fuelSeconds: 15, buyPrice: 7, sellPrice: 3, uvTile: TILES.BIRCH_LOG_SIDE },
  birch_leaves: { id: 'birch_leaves', name: 'Birch Foliage', category: 'blocks', description: 'Golden-green birch canopy leaves.', stackSize: 64, color: '#65a30d', accent: '#a3e635', placeBlock: BlockId.BIRCH_LEAVES, sellPrice: 1, uvTile: TILES.BIRCH_LEAVES },
  birch_planks: { id: 'birch_planks', name: 'Birch Planks', category: 'blocks', description: 'Bright pale wood planks.', stackSize: 64, color: '#e7d5a8', accent: '#f3e5c0', placeBlock: BlockId.BIRCH_PLANKS, fuelSeconds: 10, buyPrice: 5, sellPrice: 2, uvTile: TILES.BIRCH_PLANKS },
  jungle_log: { id: 'jungle_log', name: 'Jungle Timber', category: 'blocks', description: 'Dense tropical timber. Craft into Jungle Planks.', stackSize: 64, color: '#5c4028', accent: '#4d7c0f', placeBlock: BlockId.JUNGLE_LOG, fuelSeconds: 15, sellPrice: 3, uvTile: TILES.JUNGLE_LOG_SIDE },
  jungle_leaves: { id: 'jungle_leaves', name: 'Jungle Canopy', category: 'blocks', description: 'Vibrant rainforest canopy foliage.', stackSize: 64, color: '#15803d', accent: '#22c55e', placeBlock: BlockId.JUNGLE_LEAVES, sellPrice: 1, uvTile: TILES.JUNGLE_LEAVES },
  jungle_planks: { id: 'jungle_planks', name: 'Jungle Planks', category: 'blocks', description: 'Warm reddish tropical planks.', stackSize: 64, color: '#a86e4c', accent: '#c58964', placeBlock: BlockId.JUNGLE_PLANKS, fuelSeconds: 10, sellPrice: 2, uvTile: TILES.JUNGLE_PLANKS },
  acacia_log: { id: 'acacia_log', name: 'Acacia Timber', category: 'blocks', description: 'Savanna grey-bark timber with vibrant orange heartwood.', stackSize: 64, color: '#78716c', accent: '#ea580c', placeBlock: BlockId.ACACIA_LOG, fuelSeconds: 15, sellPrice: 3, uvTile: TILES.ACACIA_LOG_SIDE },
  acacia_leaves: { id: 'acacia_leaves', name: 'Acacia Foliage', category: 'blocks', description: 'Sun-baked savanna canopy.', stackSize: 64, color: '#65a30d', accent: '#84cc16', placeBlock: BlockId.ACACIA_LEAVES, sellPrice: 1, uvTile: TILES.ACACIA_LEAVES },
  acacia_planks: { id: 'acacia_planks', name: 'Acacia Planks', category: 'blocks', description: 'Rich sunset-orange planks.', stackSize: 64, color: '#c26334', accent: '#df7e4d', placeBlock: BlockId.ACACIA_PLANKS, fuelSeconds: 10, sellPrice: 2, uvTile: TILES.ACACIA_PLANKS },
  cherry_log: { id: 'cherry_log', name: 'Cherry Timber', category: 'blocks', description: 'Dark blossom timber. Craft into Cherry Planks.', stackSize: 64, color: '#4c1d2e', accent: '#f472b6', placeBlock: BlockId.CHERRY_LOG, fuelSeconds: 15, sellPrice: 4, uvTile: TILES.CHERRY_LOG_SIDE },
  cherry_leaves: { id: 'cherry_leaves', name: 'Cherry Blossoms', category: 'blocks', description: 'Delicate pink sakura petals.', stackSize: 64, color: '#f472b6', accent: '#fbcfe8', placeBlock: BlockId.CHERRY_LEAVES, sellPrice: 2, uvTile: TILES.CHERRY_LEAVES },
  cherry_planks: { id: 'cherry_planks', name: 'Cherry Planks', category: 'blocks', description: 'Soft rosewood building planks.', stackSize: 64, color: '#e5a3b3', accent: '#f4c6d1', placeBlock: BlockId.CHERRY_PLANKS, fuelSeconds: 10, buyPrice: 6, sellPrice: 3, uvTile: TILES.CHERRY_PLANKS },
  oak_sapling: { id: 'oak_sapling', name: 'Oak Sapling', category: 'farming', description: 'Plant on grass or dirt to grow a full Oak tree!', stackSize: 64, color: '#4d9b3b', accent: '#78350f', placeBlock: BlockId.OAK_SAPLING, buyPrice: 6, sellPrice: 2, uvTile: TILES.OAK_SAPLING },
  pine_sapling: { id: 'pine_sapling', name: 'Pine Sapling', category: 'farming', description: 'Plant on grass or dirt to grow a tall Pine tree!', stackSize: 64, color: '#1e4d32', accent: '#78350f', placeBlock: BlockId.PINE_SAPLING, buyPrice: 6, sellPrice: 2, uvTile: TILES.PINE_SAPLING },
  birch_sapling: { id: 'birch_sapling', name: 'Birch Sapling', category: 'farming', description: 'Plant on grass or dirt to grow a Birch tree!', stackSize: 64, color: '#84cc16', accent: '#e2e8f0', placeBlock: BlockId.BIRCH_SAPLING, buyPrice: 7, sellPrice: 2, uvTile: TILES.BIRCH_SAPLING },
  cherry_sapling: { id: 'cherry_sapling', name: 'Cherry Sapling', category: 'farming', description: 'Plant on grass or dirt to grow a Cherry Blossom tree!', stackSize: 64, color: '#f472b6', accent: '#78350f', buyPrice: 12, sellPrice: 4, uvTile: TILES.CHERRY_SAPLING },
  terracotta: { id: 'terracotta', name: 'Terracotta', category: 'blocks', description: 'Hardened desert canyon clay.', stackSize: 64, color: '#9a4e37', accent: '#b8684f', placeBlock: BlockId.TERRACOTTA, buyPrice: 6, sellPrice: 3, uvTile: TILES.TERRACOTTA },
  red_sand: { id: 'red_sand', name: 'Red Sand', category: 'blocks', description: 'Iron-rich crimson badlands sand.', stackSize: 64, color: '#c85a32', accent: '#de764d', placeBlock: BlockId.RED_SAND, buyPrice: 5, sellPrice: 2, uvTile: TILES.RED_SAND },
  mossy_cobblestone: { id: 'mossy_cobblestone', name: 'Mossy Cobblestone', category: 'blocks', description: 'Ancient weathered ruin masonry.', stackSize: 64, color: '#5c6b58', accent: '#4ade80', placeBlock: BlockId.MOSSY_COBBLESTONE, buyPrice: 8, sellPrice: 4, uvTile: TILES.MOSSY_COBBLESTONE },
  sandstone: { id: 'sandstone', name: 'Sandstone', category: 'blocks', description: 'Carved desert temple stone.', stackSize: 64, color: '#dfd09c', accent: '#efe4bc', placeBlock: BlockId.SANDSTONE, buyPrice: 7, sellPrice: 3, uvTile: TILES.SANDSTONE_SIDE },
  clay: { id: 'clay', name: 'River Clay', category: 'blocks', description: 'Wet riverbank clay block.', stackSize: 64, color: '#94a3b8', accent: '#cbd5e1', placeBlock: BlockId.CLAY, sellPrice: 6, uvTile: TILES.CLAY },
  lily_pad: { id: 'lily_pad', name: 'Swamp Lily Pad', category: 'blocks', description: 'Placeable floating marsh leaf.', stackSize: 64, color: '#15803d', accent: '#4ade80', placeBlock: BlockId.LILY_PAD, sellPrice: 2, uvTile: TILES.LILY_PAD },

  // Phase 4: Workstations
  blast_furnace: { id: 'blast_furnace', name: 'Blast Furnace', category: 'blocks', description: 'Smelts all mineral ores 2x faster than a standard Furnace.', stackSize: 16, color: '#475569', accent: '#f97316', placeBlock: BlockId.BLAST_FURNACE, buyPrice: 44, sellPrice: 20, uvTile: TILES.BLAST_FURNACE_FRONT },
  smoker: { id: 'smoker', name: 'Smoker', category: 'blocks', description: 'Cooks all meats, fish, and potatoes 2x faster.', stackSize: 16, color: '#78350f', accent: '#fb923c', placeBlock: BlockId.SMOKER, buyPrice: 36, sellPrice: 16, uvTile: TILES.SMOKER_FRONT },
  anvil: { id: 'anvil', name: 'Iron Anvil', category: 'blocks', description: 'Repair, rename, and empower gear using metal ingots and XP.', stackSize: 8, color: '#334155', accent: '#94a3b8', placeBlock: BlockId.ANVIL, buyPrice: 75, sellPrice: 36, uvTile: TILES.ANVIL },
  enchanting_table: { id: 'enchanting_table', name: 'Enchanting Table', category: 'blocks', description: 'Imbue tools, weapons & armor with Sharpness, Efficiency, Protection, Unbreaking & Fortune using Lapis + XP.', stackSize: 4, color: '#1e102e', accent: '#38bdf8', placeBlock: BlockId.ENCHANTING_TABLE, buyPrice: 120, sellPrice: 55, uvTile: TILES.ENCHANTING_TOP },
  brewing_stand: { id: 'brewing_stand', name: 'Brewing Stand', category: 'blocks', description: 'Brew Healing, Swiftness, Strength, Fire Resist & Regeneration Potions.', stackSize: 8, color: '#ca8a04', accent: '#f97316', placeBlock: BlockId.BREWING_STAND, buyPrice: 52, sellPrice: 24, uvTile: TILES.BREWING_STAND },
  cauldron: { id: 'cauldron', name: 'Iron Cauldron', category: 'blocks', description: 'Holds water to fill Glass Bottles or wash dyes.', stackSize: 8, color: '#334155', accent: '#64748b', placeBlock: BlockId.CAULDRON, buyPrice: 42, sellPrice: 18, uvTile: TILES.CAULDRON_SIDE },
  barrel: { id: 'barrel', name: 'Storage Barrel', category: 'blocks', description: 'Compact 18-slot wooden storage barrel.', stackSize: 16, color: '#8b5a2b', accent: '#475569', placeBlock: BlockId.BARREL, buyPrice: 18, sellPrice: 8, uvTile: TILES.BARREL_TOP },
  grindstone: { id: 'grindstone', name: 'Grindstone', category: 'blocks', description: 'Combine & repair tools or disenchant gear for bonus XP.', stackSize: 8, color: '#94a3b8', accent: '#78350f', placeBlock: BlockId.GRINDSTONE, buyPrice: 28, sellPrice: 14, uvTile: TILES.GRINDSTONE },
  smithing_table: { id: 'smithing_table', name: 'Smithing Table', category: 'blocks', description: 'Reinforce gear with higher-tier ingots & forge Netherite armor/tools.', stackSize: 8, color: '#334155', accent: '#78350f', placeBlock: BlockId.SMITHING_TABLE, buyPrice: 48, sellPrice: 22, uvTile: TILES.SMITHING_TOP },
  loom: { id: 'loom', name: 'Weaver Loom', category: 'blocks', description: 'Weave wool into cozy rugs, beds, and trader banners.', stackSize: 8, color: '#b47d49', accent: '#f8fafc', placeBlock: BlockId.LOOM, buyPrice: 24, sellPrice: 11, uvTile: TILES.LOOM_FRONT },
  cartography_table: { id: 'cartography_table', name: 'Cartography Table', category: 'blocks', description: 'Craft compass waypoints and manage expedition map markers.', stackSize: 8, color: '#9a683a', accent: '#e2e8f0', placeBlock: BlockId.CARTOGRAPHY_TABLE, buyPrice: 30, sellPrice: 14, uvTile: TILES.CARTOGRAPHY_TOP },
  stonecutter: { id: 'stonecutter', name: 'Stonecutter', category: 'blocks', description: 'Precision-cut stone, cobblestone & sandstone directly into bricks and stairs.', stackSize: 8, color: '#64748b', accent: '#cbd5e1', placeBlock: BlockId.STONECUTTER, buyPrice: 30, sellPrice: 14, uvTile: TILES.STONECUTTER_TOP },

  // Phase 4: Expanded Crops, Foods & Potions
  sugar_cane: { id: 'sugar_cane', name: 'Sugar Cane', category: 'farming', description: 'Plant near water; craft into Sugar or Paper.', stackSize: 64, color: '#4ade80', accent: '#86efac', placeBlock: BlockId.SUGAR_CANE, buyPrice: 6, sellPrice: 3, uvTile: TILES.SUGAR_CANE },
  sugar: { id: 'sugar', name: 'Refined Sugar', category: 'materials', description: 'Sweet baking & Swiftness brewing ingredient.', stackSize: 64, color: '#f8fafc', accent: '#e2e8f0', buyPrice: 5, sellPrice: 2 },
  paper: { id: 'paper', name: 'Parchment Paper', category: 'materials', description: 'Pressed from Sugar Cane for Books, Maps & Cartography.', stackSize: 64, color: '#fefce8', accent: '#cbd5e1', buyPrice: 6, sellPrice: 3 },
  pumpkin_seeds: { id: 'pumpkin_seeds', name: 'Pumpkin Seeds', category: 'farming', description: 'Plant on farmland to grow Harvest Pumpkins.', stackSize: 64, color: '#fde68a', accent: '#f97316', placeBlock: BlockId.PUMPKIN_CROP_YOUNG, buyPrice: 8, sellPrice: 3 },
  pumpkin: { id: 'pumpkin', name: 'Harvest Pumpkin', category: 'blocks', description: 'Carve into seeds or bake into Pumpkin Pie.', stackSize: 64, color: '#ea580c', accent: '#f97316', placeBlock: BlockId.PUMPKIN, buyPrice: 14, sellPrice: 7, uvTile: TILES.PUMPKIN_SIDE },
  pumpkin_pie: { id: 'pumpkin_pie', name: 'Spiced Pumpkin Pie', category: 'food', description: 'Rich autumn pie (+8 Hunger, +7 Health).', stackSize: 16, color: '#d97706', accent: '#fef3c7', foodRestore: 8, healHp: 7, buyPrice: 24, sellPrice: 14 },
  melon_seeds: { id: 'melon_seeds', name: 'Melon Seeds', category: 'farming', description: 'Plant on farmland to grow sweet Watermelons.', stackSize: 64, color: '#334155', accent: '#22c55e', placeBlock: BlockId.MELON_CROP_YOUNG, buyPrice: 8, sellPrice: 3 },
  melon_slice: { id: 'melon_slice', name: 'Melon Slice', category: 'food', description: 'Crisp juicy slice (+3 Hunger, +3 Health). Also brews Healing.', stackSize: 64, color: '#ef4444', accent: '#22c55e', foodRestore: 3, healHp: 3, buyPrice: 6, sellPrice: 3 },
  beetroot_seeds: { id: 'beetroot_seeds', name: 'Beetroot Seeds', category: 'farming', description: 'Plant on farmland for hearty Beetroots.', stackSize: 64, color: '#991b1b', accent: '#4ade80', placeBlock: BlockId.BEETROOT_CROP_YOUNG, buyPrice: 6, sellPrice: 2 },
  beetroot: { id: 'beetroot', name: 'Garden Beetroot', category: 'food', description: 'Crisp root crop (+2 Hunger, +2 Health).', stackSize: 64, color: '#991b1b', accent: '#16a34a', foodRestore: 2, healHp: 2, buyPrice: 8, sellPrice: 4 },
  beetroot_soup: { id: 'beetroot_soup', name: 'Warm Beetroot Soup', category: 'food', description: 'Savory broth (+7 Hunger, +8 Health).', stackSize: 8, color: '#b91c1c', accent: '#d97706', foodRestore: 7, healHp: 8, buyPrice: 22, sellPrice: 12 },
  potato: { id: 'potato', name: 'Fresh Potato', category: 'food', description: 'Plant on farmland or bake in a Furnace/Smoker!', stackSize: 64, color: '#d97706', accent: '#fde68a', placeBlock: BlockId.POTATO_CROP_YOUNG, foodRestore: 2, healHp: 1, smeltOutput: 'baked_potato', buyPrice: 6, sellPrice: 3 },
  baked_potato: { id: 'baked_potato', name: 'Baked Potato', category: 'food', description: 'Fluffy hot baked potato (+6 Hunger, +5 Health).', stackSize: 32, color: '#b45309', accent: '#fef08a', foodRestore: 6, healHp: 5, buyPrice: 14, sellPrice: 8 },
  cocoa_beans: { id: 'cocoa_beans', name: 'Cocoa Beans', category: 'farming', description: 'Tropical beans for Cookies or replanting.', stackSize: 64, color: '#78350f', accent: '#92400e', placeBlock: BlockId.COCOA_YOUNG, buyPrice: 8, sellPrice: 4 },
  cookie: { id: 'cookie', name: 'Choco Cookie', category: 'food', description: 'Sweet crunchy snack (+3 Hunger, +2 Health).', stackSize: 64, color: '#b47d49', accent: '#451a03', foodRestore: 3, healHp: 2, buyPrice: 8, sellPrice: 4 },
  glass_bottle: { id: 'glass_bottle', name: 'Glass Bottle', category: 'materials', description: 'Fill at Water or Cauldron for Potion Brewing.', stackSize: 16, color: '#bae6fd', accent: '#ffffff', buyPrice: 8, sellPrice: 4 },
  water_bottle: { id: 'water_bottle', name: 'Water Bottle', category: 'materials', description: 'Base flask for Brewing Stand potions.', stackSize: 16, color: '#38bdf8', accent: '#bae6fd', buyPrice: 10, sellPrice: 5 },
  healing_potion: { id: 'healing_potion', name: 'Potion of Healing', category: 'food', description: 'Instantly restores +14 Health & +2 Hunger!', stackSize: 8, color: '#f43f5e', accent: '#fda4af', foodRestore: 2, healHp: 14, potionEffect: 'healing', buyPrice: 38, sellPrice: 18 },
  swiftness_potion: { id: 'swiftness_potion', name: 'Potion of Swiftness', category: 'food', description: 'Boosts movement speed +35% for 45 seconds!', stackSize: 8, color: '#38bdf8', accent: '#bae6fd', foodRestore: 1, healHp: 2, potionEffect: 'swiftness', buyPrice: 42, sellPrice: 20 },
  strength_potion: { id: 'strength_potion', name: 'Potion of Strength', category: 'food', description: 'Increases melee weapon damage +45% for 45 seconds!', stackSize: 8, color: '#dc2626', accent: '#fbbf24', foodRestore: 1, healHp: 2, potionEffect: 'strength', buyPrice: 48, sellPrice: 24 },
  fire_resist_potion: { id: 'fire_resist_potion', name: 'Potion of Fire Resist', category: 'food', description: 'Grants complete lava & burn immunity for 60 seconds!', stackSize: 8, color: '#f97316', accent: '#fde047', foodRestore: 1, healHp: 2, potionEffect: 'fire_resist', buyPrice: 52, sellPrice: 26 },
  regen_potion: { id: 'regen_potion', name: 'Potion of Regeneration', category: 'food', description: 'Continuously heals Health over 35 seconds!', stackSize: 8, color: '#ec4899', accent: '#fbcfe8', foodRestore: 1, healHp: 4, potionEffect: 'regeneration', buyPrice: 54, sellPrice: 28 },

  // Phase 4: Redstone Components
  redstone_torch: { id: 'redstone_torch', name: 'Redstone Torch', category: 'rails', description: 'Constant Redstone power source (signal 15).', stackSize: 64, color: '#ef4444', accent: '#fca5a5', placeBlock: BlockId.REDSTONE_TORCH, buyPrice: 16, sellPrice: 8, uvTile: TILES.REDSTONE_TORCH },
  lever: { id: 'lever', name: 'Control Lever', category: 'rails', description: 'Toggleable Redstone power switch (press Use/E).', stackSize: 64, color: '#94a3b8', accent: '#78350f', placeBlock: BlockId.LEVER_OFF, buyPrice: 14, sellPrice: 7, uvTile: TILES.LEVER },
  stone_button: { id: 'stone_button', name: 'Stone Button', category: 'rails', description: 'Emits a brief Redstone pulse when pressed.', stackSize: 64, color: '#7b828c', accent: '#cbd5e1', placeBlock: BlockId.STONE_BUTTON, buyPrice: 10, sellPrice: 5, uvTile: TILES.STONE_BUTTON },
  pressure_plate: { id: 'pressure_plate', name: 'Pressure Plate', category: 'rails', description: 'Activates Redstone circuits when stepped on.', stackSize: 64, color: '#7b828c', accent: '#94a3b8', placeBlock: BlockId.PRESSURE_PLATE, buyPrice: 16, sellPrice: 8, uvTile: TILES.PRESSURE_PLATE },
  redstone_lamp: { id: 'redstone_lamp', name: 'Redstone Lamp', category: 'rails', description: 'Brightly illuminates whenever powered by Redstone.', stackSize: 64, color: '#9a3412', accent: '#fef08a', placeBlock: BlockId.REDSTONE_LAMP_OFF, buyPrice: 28, sellPrice: 14, uvTile: TILES.REDSTONE_LAMP_OFF },
  piston: { id: 'piston', name: 'Redstone Piston', category: 'rails', description: 'Pushes adjacent blocks when powered by Redstone.', stackSize: 32, color: '#94a3b8', accent: '#b47d49', placeBlock: BlockId.PISTON, buyPrice: 36, sellPrice: 18, uvTile: TILES.PISTON_TOP },
  tnt: { id: 'tnt', name: 'TNT Explosive', category: 'rails', description: 'Ignite by hand (Use/E) or Redstone signal!', stackSize: 32, color: '#dc2626', accent: '#f8fafc', placeBlock: BlockId.TNT, buyPrice: 44, sellPrice: 20, uvTile: TILES.TNT_SIDE },
};

export interface HarvestEvaluation {
  canHarvest: boolean;
  isPreferredTool: boolean;
  isBrokenTool: boolean;
  effectiveSeconds: number;
  heldTier: ToolTier;
  requiredTier: ToolTier;
  reason: string | null;
}

export function getInitialDurability(itemId: ItemKey): number | undefined {
  return ITEMS3D[itemId]?.maxDurability;
}

export function getBlockMiningXp(blockId: BlockId, canHarvest: boolean): number {
  if (!canHarvest) return 0;
  switch (blockId) {
    case BlockId.OBSIDIAN:
      return 18;
    case BlockId.CRYSTAL_ORE:
    case BlockId.CRYSTAL_BLOCK:
      return 14;
    case BlockId.DIAMOND_ORE:
    case BlockId.DEEPSLATE_DIAMOND_ORE:
      return 12;
    case BlockId.EMERALD_ORE:
    case BlockId.DEEPSLATE_EMERALD_ORE:
      return 11;
    case BlockId.REDSTONE_ORE:
    case BlockId.DEEPSLATE_REDSTONE_ORE:
    case BlockId.LAPIS_ORE:
      return 8;
    case BlockId.GOLD_ORE:
    case BlockId.DEEPSLATE_GOLD_ORE:
      return 7;
    case BlockId.IRON_ORE:
    case BlockId.DEEPSLATE_IRON_ORE:
      return 5;
    case BlockId.COPPER_ORE:
    case BlockId.TIN_ORE:
    case BlockId.COAL_ORE:
      return 3;
    case BlockId.WHEAT_CROP:
    case BlockId.CARROT_CROP:
    case BlockId.BERRY_CROP:
    case BlockId.BEETROOT_CROP:
    case BlockId.POTATO_CROP:
    case BlockId.PUMPKIN:
    case BlockId.MELON_BLOCK:
    case BlockId.SUGAR_CANE:
    case BlockId.COCOA_POD:
      return 2;
    case BlockId.STONE:
    case BlockId.COBBLESTONE:
    case BlockId.BRICKS:
    case BlockId.MOSSY_COBBLESTONE:
    case BlockId.SANDSTONE:
    case BlockId.TERRACOTTA:
    case BlockId.OAK_LOG:
    case BlockId.PINE_LOG:
    case BlockId.BIRCH_LOG:
    case BlockId.JUNGLE_LOG:
    case BlockId.ACACIA_LOG:
    case BlockId.CHERRY_LOG:
      return 1;
    case BlockId.DEEPSLATE:
    case BlockId.COBBLED_DEEPSLATE:
      return 2;
    default:
      return 0;
  }
}

export function evaluateBlockHarvest(
  block: BlockDef,
  heldSlot: InventorySlot | null,
  creativeMode: boolean
): HarvestEvaluation {
  if (creativeMode) {
    return {
      canHarvest: true,
      isPreferredTool: true,
      isBrokenTool: false,
      effectiveSeconds: 0.14,
      heldTier: 6,
      requiredTier: block.minTier,
      reason: null,
    };
  }

  const heldDef = heldSlot ? ITEMS3D[heldSlot.itemId] : undefined;
  const maxDur = heldDef?.maxDurability;
  const isBrokenTool = Boolean(
    heldSlot &&
      maxDur &&
      typeof heldSlot.durability === 'number' &&
      heldSlot.durability <= 0
  );

  // Broken tools behave like bare hands (power 1.0, tier 0)
  const effectiveToolKind: ToolCategory =
    !isBrokenTool && heldDef?.toolKind ? heldDef.toolKind : 'hand';
  const heldTier: ToolTier =
    !isBrokenTool && typeof heldDef?.toolTier === 'number' ? heldDef.toolTier : 0;
  const effLevel = !isBrokenTool ? heldSlot?.enchants?.efficiency ?? 0 : 0;
  const basePower = !isBrokenTool && heldDef?.toolPower ? heldDef.toolPower : 1.0;
  const toolPower = basePower * (1 + effLevel * 0.35);

  const isPreferredTool =
    block.preferredTool === 'any' ||
    effectiveToolKind === block.preferredTool ||
    (block.preferredTool === 'shears' && effectiveToolKind === 'shears');
  const meetsTier = heldTier >= block.minTier;
  const canHarvest =
    !block.requireToolForDrop ||
    ((block.preferredTool === 'any' || effectiveToolKind === block.preferredTool) &&
      meetsTier);

  let effectiveSeconds = block.hardness;
  if (block.hardness >= 900) {
    effectiveSeconds = 9999;
  } else if (block.preferredTool === 'any') {
    effectiveSeconds = block.hardness / Math.max(1.0, toolPower * 0.55);
  } else if (block.preferredTool === 'shears') {
    effectiveSeconds = effectiveToolKind === 'shears' ? 0.08 : block.hardness;
  } else if (isPreferredTool && meetsTier) {
    effectiveSeconds = Math.max(0.13, block.hardness / toolPower);
  } else if (isPreferredTool && !meetsTier) {
    // Same tool class but tier too low (e.g. Wood Pickaxe on Diamond Ore)
    effectiveSeconds = Math.max(0.56, (block.hardness * 2.4) / Math.max(1.0, toolPower * 0.65));
  } else {
    // Wrong tool or bare hand
    effectiveSeconds = block.hardness * 3.4;
  }

  let reason: string | null = null;
  if (isBrokenTool && heldDef) {
    reason = `${heldDef.name} is broken! Repair it first`;
  } else if (!canHarvest) {
    const toolLabel =
      block.preferredTool === 'pickaxe'
        ? 'Pickaxe'
        : block.preferredTool === 'axe'
          ? 'Axe'
          : block.preferredTool === 'shovel'
            ? 'Shovel'
            : 'Tool';
    const minTierLabel = block.minTier > 0 ? `${TIER_NAMES[block.minTier]} ` : '';
    reason = `Needs ${minTierLabel}${toolLabel}`;
  }

  return {
    canHarvest,
    isPreferredTool,
    isBrokenTool,
    effectiveSeconds,
    heldTier,
    requiredTier: block.minTier,
    reason,
  };
}

// --- Procedural Pixel-Art Texture Atlas (zero external 404 files) ---
let cachedAtlas: { texture: THREE.CanvasTexture; dataUrls: Record<number, string> } | null = null;
let cachedCrackTexture: THREE.CanvasTexture | null = null;

function seededRand(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function paintTile(
  ctx: CanvasRenderingContext2D,
  tileIndex: number,
  drawer: (
    px: (x: number, y: number, color: string) => void,
    rand: () => number,
    clearPx: (x: number, y: number) => void
  ) => void
) {
  const col = tileIndex % ATLAS_GRID;
  const row = Math.floor(tileIndex / ATLAS_GRID);
  const ox = col * TILE_PX;
  const oy = row * TILE_PX;
  const rand = seededRand(tileIndex * 9173 + 1337);
  const px = (x: number, y: number, color: string) => {
    ctx.fillStyle = color;
    ctx.fillRect(ox + x, oy + y, 1, 1);
  };
  const clearPx = (x: number, y: number) => {
    ctx.clearRect(ox + x, oy + y, 1, 1);
  };
  drawer(px, rand, clearPx);
}

export function getBlockAtlas(): { texture: THREE.CanvasTexture; dataUrls: Record<number, string> } {
  if (cachedAtlas) return cachedAtlas;

  const size = ATLAS_GRID * TILE_PX; // 128x128
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  const fillNoise = (
    tile: number,
    palette: string[],
    accentChance = 0,
    accentColor = '#ffffff'
  ) => {
    paintTile(ctx, tile, (px, rand) => {
      for (let y = 0; y < 16; y++) {
        for (let x = 0; x < 16; x++) {
          if (accentChance > 0 && rand() < accentChance) {
            px(x, y, accentColor);
          } else {
            px(x, y, palette[Math.floor(rand() * palette.length)]);
          }
        }
      }
    });
  };

  // Grass Top & Side
  fillNoise(TILES.GRASS_TOP, ['#489635', '#52a73d', '#3e842c', '#5cb446']);
  paintTile(ctx, TILES.GRASS_SIDE, (px, rand) => {
    const dirt = ['#734b2e', '#654025', '#825636'];
    const grass = ['#489635', '#55aa40', '#3d822c'];
    for (let y = 0; y < 16; y++) {
      for (let x = 0; x < 16; x++) {
        const edge = 3 + ((x * 7 + (x % 3)) % 3);
        px(x, y, y < edge ? grass[Math.floor(rand() * grass.length)] : dirt[Math.floor(rand() * dirt.length)]);
      }
    }
  });
  // Dirt, Stone, Cobble, Sand, Snow, Ice, Water, Gravel, Obsidian
  fillNoise(TILES.DIRT, ['#734b2e', '#654025', '#825636', '#583720']);
  fillNoise(TILES.STONE, ['#7b828c', '#707780', '#878e98', '#666d76']);
  paintTile(ctx, TILES.COBBLESTONE, (px, rand) => {
    const stones = ['#6b7280', '#7e8591', '#5a606b', '#8d95a3'];
    for (let y = 0; y < 16; y++) {
      for (let x = 0; x < 16; x++) {
        const border = y % 4 === 0 || (x + Math.floor(y / 4) * 3) % 6 === 0;
        px(x, y, border ? '#444952' : stones[Math.floor(rand() * stones.length)]);
      }
    }
  });
  fillNoise(TILES.SAND, ['#e4c983', '#ecd596', '#d8bc74', '#f1dc9f']);
  fillNoise(TILES.GRAVEL, ['#78716c', '#8a827d', '#57534e', '#a8a29e']);
  fillNoise(TILES.SNOW, ['#eef4fa', '#e2ebf4', '#ffffff', '#d7e3ef']);
  fillNoise(TILES.ICE, ['#7dd3fc', '#93c5fd', '#bae6fd', '#60a5fa'], 0.08, '#ffffff');
  fillNoise(TILES.WATER, ['#2563eb', '#1d4ed8', '#3b82f6', '#2870ed'], 0.1, '#93c5fd');

  // Obsidian: deep indigo-black mosaic with subtle purple veins
  paintTile(ctx, TILES.OBSIDIAN, (px, rand) => {
    const dark = ['#0c0714', '#130b20', '#180d29', '#090510'];
    const violet = ['#3b1d5e', '#4c2473', '#2a1345'];
    for (let y = 0; y < 16; y++) {
      for (let x = 0; x < 16; x++) {
        const cluster = ((x * 5 + y * 3) % 11 === 0) || rand() < 0.24;
        px(x, y, cluster ? violet[Math.floor(rand() * violet.length)] : dark[Math.floor(rand() * dark.length)]);
      }
    }
  });

  // Deepslate & Cobbled Deepslate: layered metamorphic deep slate
  paintTile(ctx, TILES.DEEPSLATE, (px, rand) => {
    const slate = ['#333a44', '#2a3039', '#3d4551', '#232830'];
    for (let y = 0; y < 16; y++) {
      for (let x = 0; x < 16; x++) {
        const band = y % 3 === 0 && (x + y) % 5 === 0;
        px(x, y, band ? '#1d2229' : slate[Math.floor(rand() * slate.length)]);
      }
    }
  });
  paintTile(ctx, TILES.COBBLED_DEEPSLATE, (px, rand) => {
    const slate = ['#2e343d', '#3a424d', '#242930', '#454e5b'];
    for (let y = 0; y < 16; y++) {
      for (let x = 0; x < 16; x++) {
        const border = y % 4 === 0 || (x + Math.floor(y / 4) * 3) % 5 === 0;
        px(x, y, border ? '#181c22' : slate[Math.floor(rand() * slate.length)]);
      }
    }
  });

  // Oak Log Top & Side & Leaves & Pine
  paintTile(ctx, TILES.OAK_LOG_TOP, (px) => {
    for (let y = 0; y < 16; y++) {
      for (let x = 0; x < 16; x++) {
        const d = Math.max(Math.abs(x - 7.5), Math.abs(y - 7.5));
        px(x, y, d > 6.4 ? '#59371d' : d > 4.2 ? '#c59562' : d > 2.2 ? '#a67646' : '#c59562');
      }
    }
  });
  paintTile(ctx, TILES.OAK_LOG_SIDE, (px, rand) => {
    const bark = ['#684022', '#57341a', '#764927'];
    for (let y = 0; y < 16; y++) {
      for (let x = 0; x < 16; x++) {
        px(x, y, x % 4 === 0 && rand() > 0.25 ? '#482913' : bark[Math.floor(rand() * bark.length)]);
      }
    }
  });
  fillNoise(TILES.OAK_LEAVES, ['#2f7d32', '#388e3c', '#256628', '#43a047']);
  paintTile(ctx, TILES.PINE_LOG_SIDE, (px, rand) => {
    const bark = ['#4a2d1b', '#3b2213', '#593722'];
    for (let y = 0; y < 16; y++) {
      for (let x = 0; x < 16; x++) {
        px(x, y, x % 3 === 0 && rand() > 0.3 ? '#2c180c' : bark[Math.floor(rand() * bark.length)]);
      }
    }
  });
  fillNoise(TILES.PINE_LEAVES, ['#1b4d32', '#225e3d', '#143c26', '#2b6f4a']);

  // Planks & Bricks & genuinely transparent Clear Glass!
  paintTile(ctx, TILES.OAK_PLANKS, (px, rand) => {
    const w = ['#b8814a', '#c68f56', '#a8733f'];
    for (let y = 0; y < 16; y++) {
      for (let x = 0; x < 16; x++) {
        const seam = y % 4 === 0 || (x === 8 && Math.floor(y / 4) % 2 === 0);
        px(x, y, seam ? '#7a5029' : w[Math.floor(rand() * w.length)]);
      }
    }
  });
  paintTile(ctx, TILES.BRICKS, (px, rand) => {
    const b = ['#9e3d2e', '#ad4737', '#8a3224'];
    for (let y = 0; y < 16; y++) {
      for (let x = 0; x < 16; x++) {
        const row = Math.floor(y / 4);
        const seam = y % 4 === 0 || (x + row * 4) % 8 === 0;
        px(x, y, seam ? '#cbd5e1' : b[Math.floor(rand() * b.length)]);
      }
    }
  });
  paintTile(ctx, TILES.GLASS, (px) => {
    for (let y = 0; y < 16; y++) {
      for (let x = 0; x < 16; x++) {
        const outer = x === 0 || x === 15 || y === 0 || y === 15;
        const innerFrame = x === 1 || x === 14 || y === 1 || y === 14;
        const shine = (x === 3 && y === 4) || (x === 4 && y === 3) || (x === 11 && y === 12);
        if (outer) {
          px(x, y, '#7dd3fc');
        } else if (innerFrame) {
          px(x, y, '#bae6fd');
        } else if (shine) {
          px(x, y, 'rgba(255, 255, 255, 0.9)');
        } else {
          px(x, y, 'rgba(186, 230, 253, 0.24)');
        }
      }
    }
  });

  // Ores
  const paintOre = (tile: number, specks: string[], base = ['#727983', '#686f79', '#7f8691']) => {
    paintTile(ctx, tile, (px, rand) => {
      for (let y = 0; y < 16; y++) {
        for (let x = 0; x < 16; x++) {
          px(x, y, base[Math.floor(rand() * base.length)]);
        }
      }
      const spots = [
        [3, 4], [4, 4], [4, 5],
        [10, 3], [11, 3], [11, 4],
        [6, 10], [7, 10], [6, 11],
        [12, 11], [11, 12],
      ];
      for (const [sx, sy] of spots) {
        px(sx, sy, specks[Math.floor(rand() * specks.length)]);
      }
    });
  };
  paintOre(TILES.COAL_ORE, ['#111827', '#1f2937']);
  paintOre(TILES.COPPER_ORE, ['#d97742', '#34d399', '#e08b5c']);
  paintOre(TILES.TIN_ORE, ['#cbd5e1', '#f8fafc', '#94a3b8']);
  paintOre(TILES.IRON_ORE, ['#e2a572', '#f1c79c']);
  paintOre(TILES.GOLD_ORE, ['#facc15', '#fef08a']);
  paintOre(TILES.REDSTONE_ORE, ['#ef4444', '#fca5a5', '#b91c1c']);
  paintOre(TILES.LAPIS_ORE, ['#2563eb', '#60a5fa', '#1d4ed8']);
  paintOre(TILES.EMERALD_ORE, ['#10b981', '#6ee7b7', '#059669']);
  paintOre(TILES.DIAMOND_ORE, ['#22d3ee', '#a5f3fc']);
  paintOre(TILES.CRYSTAL_ORE, ['#c084fc', '#38bdf8', '#f0abfc'], ['#334155', '#475569']);
  const deepslateBase = ['#2b313a', '#333a44', '#232830'];
  paintOre(TILES.DEEPSLATE_IRON_ORE, ['#e2a572', '#f1c79c'], deepslateBase);
  paintOre(TILES.DEEPSLATE_GOLD_ORE, ['#facc15', '#fef08a'], deepslateBase);
  paintOre(TILES.DEEPSLATE_DIAMOND_ORE, ['#22d3ee', '#a5f3fc'], deepslateBase);
  paintOre(TILES.DEEPSLATE_REDSTONE_ORE, ['#ef4444', '#fca5a5'], deepslateBase);
  paintOre(TILES.DEEPSLATE_EMERALD_ORE, ['#10b981', '#6ee7b7'], deepslateBase);
  paintTile(ctx, TILES.COPPER_BLOCK, (px, rand) => {
    const c = ['#c86a3c', '#d97742', '#b35b30', '#e08b5c'];
    for (let y = 0; y < 16; y++) {
      for (let x = 0; x < 16; x++) {
        const edge = x === 0 || y === 0 || x === 15 || y === 15;
        const inner = x === 1 || y === 1 || x === 14 || y === 14;
        px(x, y, edge ? '#8f4421' : inner ? '#e59a70' : c[Math.floor(rand() * c.length)]);
      }
    }
  });

  // Crafting Table & Furnace & Chest
  paintTile(ctx, TILES.CRAFT_TOP, (px) => {
    for (let y = 0; y < 16; y++) {
      for (let x = 0; x < 16; x++) {
        const edge = x === 0 || y === 0 || x === 15 || y === 15;
        const grid = x % 5 === 0 || y % 5 === 0;
        px(x, y, edge ? '#5c3a21' : grid ? '#6d4425' : '#c68f56');
      }
    }
  });
  paintTile(ctx, TILES.CRAFT_SIDE, (px) => {
    for (let y = 0; y < 16; y++) {
      for (let x = 0; x < 16; x++) {
        const top = y < 3;
        const tool = (x >= 4 && x <= 6 && y >= 5 && y <= 11) || (x >= 9 && x <= 11 && y >= 5 && y <= 11);
        px(x, y, top ? '#a8733f' : tool ? '#94a3b8' : '#7a5029');
      }
    }
  });
  paintTile(ctx, TILES.FURNACE_SIDE, (px, rand) => {
    const s = ['#64748b', '#717a86', '#525b66'];
    for (let y = 0; y < 16; y++) {
      for (let x = 0; x < 16; x++) {
        px(x, y, y === 0 || y === 15 ? '#475569' : s[Math.floor(rand() * s.length)]);
      }
    }
  });
  paintTile(ctx, TILES.FURNACE_FRONT, (px) => {
    for (let y = 0; y < 16; y++) {
      for (let x = 0; x < 16; x++) {
        const fire = x >= 4 && x <= 11 && y >= 9 && y <= 13;
        const slot = x >= 4 && x <= 11 && y >= 3 && y <= 5;
        px(x, y, fire ? (y >= 11 ? '#f97316' : '#fbbf24') : slot ? '#1e293b' : '#64748b');
      }
    }
  });
  paintTile(ctx, TILES.CHEST_SIDE, (px) => {
    for (let y = 0; y < 16; y++) {
      for (let x = 0; x < 16; x++) {
        const trim = x === 0 || y === 0 || x === 15 || y === 15 || y === 5;
        px(x, y, trim ? '#59371d' : '#9c6635');
      }
    }
  });
  paintTile(ctx, TILES.CHEST_FRONT, (px) => {
    for (let y = 0; y < 16; y++) {
      for (let x = 0; x < 16; x++) {
        const latch = x >= 6 && x <= 9 && y >= 4 && y <= 7;
        const trim = x === 0 || y === 0 || x === 15 || y === 15 || y === 5;
        px(x, y, latch ? '#fbbf24' : trim ? '#4a2c15' : '#9c6635');
      }
    }
  });

  // Torch, Farmland, Wheat, Berry, Fence, Door
  fillNoise(TILES.TORCH, ['#f59e0b', '#fbbf24', '#fef08a']);
  fillNoise(TILES.FARMLAND, ['#4a2e19', '#3b2413', '#593820']);
  fillNoise(TILES.WHEAT, ['#eab308', '#ca8a04', '#fde047']);
  fillNoise(TILES.BERRY, ['#166534', '#15803d', '#38bdf8']);
  paintTile(ctx, TILES.FENCE, (px) => {
    for (let y = 0; y < 16; y++) {
      for (let x = 0; x < 16; x++) {
        px(x, y, (x + y) % 4 === 0 ? '#7a5029' : '#b47d49');
      }
    }
  });
  paintTile(ctx, TILES.DOOR, (px) => {
    for (let y = 0; y < 16; y++) {
      for (let x = 0; x < 16; x++) {
        const win = x >= 4 && x <= 11 && y >= 2 && y <= 6;
        const knob = x >= 11 && x <= 12 && y === 9;
        px(x, y, knob ? '#fbbf24' : win ? '#bae6fd' : x === 0 || x === 15 ? '#59371d' : '#8b5a2b');
      }
    }
  });

  // Rails
  paintTile(ctx, TILES.RAIL_STRAIGHT, (px) => {
    for (let y = 0; y < 16; y++) {
      for (let x = 0; x < 16; x++) {
        const rail = x === 3 || x === 4 || x === 11 || x === 12;
        const tie = y % 4 === 1 || y % 4 === 2;
        px(x, y, rail ? '#cbd5e1' : tie && x >= 2 && x <= 13 ? '#78350f' : '#334155');
      }
    }
  });
  paintTile(ctx, TILES.RAIL_CORNER, (px) => {
    for (let y = 0; y < 16; y++) {
      for (let x = 0; x < 16; x++) {
        const curve = Math.abs(x - y) <= 2 || Math.abs(x - y - 7) <= 1;
        px(x, y, curve ? '#cbd5e1' : (x + y) % 4 === 0 ? '#78350f' : '#334155');
      }
    }
  });
  paintTile(ctx, TILES.RAIL_POWERED, (px) => {
    for (let y = 0; y < 16; y++) {
      for (let x = 0; x < 16; x++) {
        const rail = x === 3 || x === 4 || x === 11 || x === 12;
        const core = (x === 7 || x === 8) && y % 2 === 0;
        const tie = y % 4 === 1 || y % 4 === 2;
        px(x, y, core ? '#ef4444' : rail ? '#fbbf24' : tie && x >= 2 && x <= 13 ? '#78350f' : '#334155');
      }
    }
  });

  fillNoise(TILES.CRYSTAL_BLOCK, ['#38bdf8', '#7dd3fc', '#c084fc', '#e0f2fe']);
  fillNoise(TILES.BEDROCK, ['#1e293b', '#0f172a', '#334155']);

  // New Tiles (39..50): Bed, Ladder, Campfire, Stairs, Gate, Sign, Crate, Crops, Shop Counter
  paintTile(ctx, TILES.BED_TOP, (px) => {
    for (let y = 0; y < 16; y++) {
      for (let x = 0; x < 16; x++) {
        const pillow = y <= 4 && x >= 2 && x <= 13;
        const frame = x === 0 || x === 15 || y === 0 || y === 15;
        px(x, y, frame ? '#5c3a21' : pillow ? '#f8fafc' : y % 3 === 0 ? '#b91c1c' : '#dc2626');
      }
    }
  });
  paintTile(ctx, TILES.BED_SIDE, (px) => {
    for (let y = 0; y < 16; y++) {
      for (let x = 0; x < 16; x++) {
        px(x, y, y < 8 ? '#dc2626' : '#7a5029');
      }
    }
  });
  paintTile(ctx, TILES.LADDER, (px, _r, clearPx) => {
    for (let y = 0; y < 16; y++) {
      for (let x = 0; x < 16; x++) {
        const rail = x === 2 || x === 3 || x === 12 || x === 13;
        const rung = (y === 3 || y === 7 || y === 11 || y === 15) && x >= 2 && x <= 13;
        if (rail || rung) {
          px(x, y, rail ? '#8b5a2b' : '#c68f56');
        } else {
          clearPx(x, y);
        }
      }
    }
  });
  paintTile(ctx, TILES.CAMPFIRE, (px, rand, clearPx) => {
    for (let y = 0; y < 16; y++) {
      for (let x = 0; x < 16; x++) {
        if (y >= 11 && x >= 2 && x <= 13) {
          px(x, y, (x + y) % 3 === 0 ? '#451a03' : '#78350f');
        } else if (y >= 4 && x >= 5 && x <= 10 && rand() > 0.25) {
          px(x, y, y < 7 ? '#fef08a' : '#f97316');
        } else {
          clearPx(x, y);
        }
      }
    }
  });
  paintTile(ctx, TILES.STAIRS, (px) => {
    for (let y = 0; y < 16; y++) {
      for (let x = 0; x < 16; x++) {
        const step = y % 4 === 0;
        px(x, y, step ? '#6d4425' : '#b8814a');
      }
    }
  });
  paintTile(ctx, TILES.FENCE_GATE, (px) => {
    for (let y = 0; y < 16; y++) {
      for (let x = 0; x < 16; x++) {
        const latch = x >= 7 && x <= 8 && y >= 6 && y <= 9;
        px(x, y, latch ? '#fbbf24' : y % 5 === 0 ? '#6d4425' : '#a8733f');
      }
    }
  });
  paintTile(ctx, TILES.SIGN, (px) => {
    for (let y = 0; y < 16; y++) {
      for (let x = 0; x < 16; x++) {
        const border = x === 0 || y === 0 || x === 15 || y === 15;
        const textLine = (y === 5 || y === 8 || y === 11) && x >= 3 && x <= 12 && x % 2 === 1;
        px(x, y, border ? '#5c3a21' : textLine ? '#3b2413' : '#d49d64');
      }
    }
  });
  paintTile(ctx, TILES.FOOD_CRATE, (px) => {
    for (let y = 0; y < 16; y++) {
      for (let x = 0; x < 16; x++) {
        const trim = x <= 1 || x >= 14 || y <= 1 || y >= 14;
        const band = x === 7 || y === 7;
        px(x, y, trim ? '#5c3a21' : band ? '#22c55e' : '#b8814a');
      }
    }
  });
  fillNoise(TILES.CARROT, ['#22c55e', '#f97316', '#ea580c', '#16a34a']);
  fillNoise(TILES.WHEAT_YOUNG, ['#4ade80', '#22c55e', '#86efac']);
  fillNoise(TILES.CARROT_YOUNG, ['#16a34a', '#4ade80', '#86efac']);
  paintTile(ctx, TILES.SHOP_COUNTER, (px) => {
    for (let y = 0; y < 16; y++) {
      for (let x = 0; x < 16; x++) {
        const gold = (x >= 5 && x <= 10 && y >= 5 && y <= 10);
        px(x, y, gold ? '#facc15' : (x + y) % 2 === 0 ? '#b91c1c' : '#f8fafc');
      }
    }
  });

  // Phase 3 Tiles (66..92): Lava, Birch/Jungle/Acacia/Cherry Woods, Saplings, Terracotta, Red Sand, Mossy Cobble, Sandstone, Clay, Cactus, Lily Pad
  fillNoise(TILES.LAVA, ['#ea580c', '#f97316', '#dc2626', '#fbbf24'], 0.14, '#fef08a');
  paintTile(ctx, TILES.BIRCH_LOG_TOP, (px) => {
    for (let y = 0; y < 16; y++) {
      for (let x = 0; x < 16; x++) {
        const d = Math.max(Math.abs(x - 7.5), Math.abs(y - 7.5));
        px(x, y, d > 6.4 ? '#d4d4d8' : d > 4.2 ? '#e7d5a8' : d > 2.2 ? '#cbb887' : '#e7d5a8');
      }
    }
  });
  paintTile(ctx, TILES.BIRCH_LOG_SIDE, (px, rand) => {
    for (let y = 0; y < 16; y++) {
      for (let x = 0; x < 16; x++) {
        const streak = (y % 4 === 1 && (x + y * 3) % 7 < 2) || rand() < 0.14;
        px(x, y, streak ? '#334155' : rand() < 0.5 ? '#f1f5f9' : '#e2e8f0');
      }
    }
  });
  fillNoise(TILES.BIRCH_LEAVES, ['#65a30d', '#84cc16', '#4d7c0f', '#a3e635']);
  paintTile(ctx, TILES.BIRCH_PLANKS, (px, rand) => {
    const w = ['#e7d5a8', '#f0e2be', '#dbc797'];
    for (let y = 0; y < 16; y++) {
      for (let x = 0; x < 16; x++) {
        const seam = y % 4 === 0 || (x === 8 && Math.floor(y / 4) % 2 === 0);
        px(x, y, seam ? '#b8a274' : w[Math.floor(rand() * w.length)]);
      }
    }
  });
  paintTile(ctx, TILES.JUNGLE_LOG_SIDE, (px, rand) => {
    const bark = ['#5c4028', '#4f3620', '#694a2f'];
    for (let y = 0; y < 16; y++) {
      for (let x = 0; x < 16; x++) {
        px(x, y, y % 3 === 0 && rand() < 0.3 ? '#4d7c0f' : bark[Math.floor(rand() * bark.length)]);
      }
    }
  });
  fillNoise(TILES.JUNGLE_LEAVES, ['#15803d', '#16a34a', '#166534', '#22c55e']);
  paintTile(ctx, TILES.JUNGLE_PLANKS, (px, rand) => {
    const w = ['#a86e4c', '#b97b57', '#965f3f'];
    for (let y = 0; y < 16; y++) {
      for (let x = 0; x < 16; x++) {
        const seam = y % 4 === 0 || (x === 8 && Math.floor(y / 4) % 2 === 0);
        px(x, y, seam ? '#6b422a' : w[Math.floor(rand() * w.length)]);
      }
    }
  });
  paintTile(ctx, TILES.ACACIA_LOG_SIDE, (px, rand) => {
    const bark = ['#78716c', '#68625d', '#87807a'];
    for (let y = 0; y < 16; y++) {
      for (let x = 0; x < 16; x++) {
        px(x, y, x % 4 === 0 && rand() > 0.35 ? '#57534e' : bark[Math.floor(rand() * bark.length)]);
      }
    }
  });
  fillNoise(TILES.ACACIA_LEAVES, ['#65a30d', '#84cc16', '#5c7c16', '#749c24']);
  paintTile(ctx, TILES.ACACIA_PLANKS, (px, rand) => {
    const w = ['#c26334', '#d17141', '#b05528'];
    for (let y = 0; y < 16; y++) {
      for (let x = 0; x < 16; x++) {
        const seam = y % 4 === 0 || (x === 8 && Math.floor(y / 4) % 2 === 0);
        px(x, y, seam ? '#7c3716' : w[Math.floor(rand() * w.length)]);
      }
    }
  });
  paintTile(ctx, TILES.CHERRY_LOG_SIDE, (px, rand) => {
    const bark = ['#4c1d2e', '#3c1523', '#5e2539'];
    for (let y = 0; y < 16; y++) {
      for (let x = 0; x < 16; x++) {
        px(x, y, y % 5 === 0 && rand() > 0.5 ? '#f472b6' : bark[Math.floor(rand() * bark.length)]);
      }
    }
  });
  fillNoise(TILES.CHERRY_LEAVES, ['#f472b6', '#f9a8d4', '#ec4899', '#fbcfe8']);
  paintTile(ctx, TILES.CHERRY_PLANKS, (px, rand) => {
    const w = ['#e5a3b3', '#eeb4c2', '#d690a1'];
    for (let y = 0; y < 16; y++) {
      for (let x = 0; x < 16; x++) {
        const seam = y % 4 === 0 || (x === 8 && Math.floor(y / 4) % 2 === 0);
        px(x, y, seam ? '#a85f72' : w[Math.floor(rand() * w.length)]);
      }
    }
  });
  const paintSapling = (tile: number, trunkCol: string, leafCols: string[]) => {
    paintTile(ctx, tile, (px, rand, clearPx) => {
      for (let y = 0; y < 16; y++) {
        for (let x = 0; x < 16; x++) {
          if (y >= 9 && (x === 7 || x === 8)) {
            px(x, y, trunkCol);
          } else if (y >= 2 && y <= 10 && Math.abs(x - 7.5) <= (y <= 4 ? 2.5 : 4.5) && rand() > 0.18) {
            px(x, y, leafCols[Math.floor(rand() * leafCols.length)]);
          } else {
            clearPx(x, y);
          }
        }
      }
    });
  };
  paintSapling(TILES.OAK_SAPLING, '#684022', ['#2f7d32', '#43a047', '#5cb446']);
  paintSapling(TILES.PINE_SAPLING, '#4a2d1b', ['#1b4d32', '#225e3d', '#2b6f4a']);
  paintSapling(TILES.BIRCH_SAPLING, '#e2e8f0', ['#65a30d', '#84cc16', '#a3e635']);
  paintSapling(TILES.CHERRY_SAPLING, '#4c1d2e', ['#f472b6', '#f9a8d4', '#fbcfe8']);
  fillNoise(TILES.TERRACOTTA, ['#9a4e37', '#a65740', '#8d432d', '#b36149']);
  fillNoise(TILES.RED_SAND, ['#c85a32', '#d66840', '#b84f29', '#df764d']);
  paintTile(ctx, TILES.MOSSY_COBBLESTONE, (px, rand) => {
    const stones = ['#6b7280', '#7e8591', '#5a606b'];
    for (let y = 0; y < 16; y++) {
      for (let x = 0; x < 16; x++) {
        const border = y % 4 === 0 || (x + Math.floor(y / 4) * 3) % 6 === 0;
        const moss = rand() < 0.34;
        px(x, y, moss ? '#22c55e' : border ? '#3f454e' : stones[Math.floor(rand() * stones.length)]);
      }
    }
  });
  fillNoise(TILES.SANDSTONE_TOP, ['#dfd09c', '#e8dab0', '#d2c28b']);
  paintTile(ctx, TILES.SANDSTONE_SIDE, (px, rand) => {
    const s = ['#dfd09c', '#e6d7a6', '#d2c18c'];
    for (let y = 0; y < 16; y++) {
      for (let x = 0; x < 16; x++) {
        px(x, y, y === 3 || y === 10 ? '#bfa86c' : s[Math.floor(rand() * s.length)]);
      }
    }
  });
  fillNoise(TILES.CLAY, ['#94a3b8', '#a1afc2', '#8392a7', '#adbacc']);
  paintTile(ctx, TILES.CACTUS_TOP, (px) => {
    for (let y = 0; y < 16; y++) {
      for (let x = 0; x < 16; x++) {
        const rim = x === 0 || x === 15 || y === 0 || y === 15;
        px(x, y, rim ? '#14532d' : x % 3 === 0 ? '#15803d' : '#22c55e');
      }
    }
  });
  paintTile(ctx, TILES.CACTUS_SIDE, (px, rand) => {
    for (let y = 0; y < 16; y++) {
      for (let x = 0; x < 16; x++) {
        const spine = x % 4 === 0 && y % 4 === 1 && rand() > 0.35;
        const rib = x % 3 === 0;
        px(x, y, spine ? '#dcfce7' : rib ? '#14532d' : '#16a34a');
      }
    }
  });
  paintTile(ctx, TILES.LILY_PAD, (px, rand, clearPx) => {
    for (let y = 0; y < 16; y++) {
      for (let x = 0; x < 16; x++) {
        const dx = x - 7.5;
        const dy = y - 7.5;
        const dist = Math.hypot(dx, dy);
        const notch = x > 8 && Math.abs(dy) < 2;
        if (dist <= 6.8 && !notch) {
          px(x, y, dist > 5.4 ? '#14532d' : rand() > 0.4 ? '#16a34a' : '#22c55e');
        } else {
          clearPx(x, y);
        }
      }
    }
  });

  // Phase 4 Tiles (93..134): Workstations, Crops, Redstone
  paintTile(ctx, TILES.BLAST_FURNACE_FRONT, (px) => {
    for (let y = 0; y < 16; y++) {
      for (let x = 0; x < 16; x++) {
        const vent = y >= 9 && y <= 13 && x >= 4 && x <= 11;
        const rim = y === 0 || y === 7 || x === 0 || x === 15;
        px(x, y, vent ? ((x + y) % 2 === 0 ? '#f97316' : '#fde047') : rim ? '#1e293b' : '#475569');
      }
    }
  });
  fillNoise(TILES.BLAST_FURNACE_SIDE, ['#475569', '#334155', '#526075']);
  paintTile(ctx, TILES.SMOKER_FRONT, (px) => {
    for (let y = 0; y < 16; y++) {
      for (let x = 0; x < 16; x++) {
        const firebox = y >= 8 && y <= 13 && x >= 4 && x <= 11;
        const woodTrim = x <= 1 || x >= 14 || y <= 2;
        px(x, y, firebox ? '#ea580c' : woodTrim ? '#78350f' : '#64748b');
      }
    }
  });
  fillNoise(TILES.SMOKER_SIDE, ['#78350f', '#64748b', '#5c3a21']);
  fillNoise(TILES.ANVIL, ['#334155', '#475569', '#1e293b']);
  paintTile(ctx, TILES.ENCHANTING_TOP, (px) => {
    for (let y = 0; y < 16; y++) {
      for (let x = 0; x < 16; x++) {
        const border = x <= 1 || x >= 14 || y <= 1 || y >= 14;
        const cloth = x >= 3 && x <= 12 && y >= 3 && y <= 12;
        const rune = (x === 7 || x === 8) && (y === 6 || y === 9);
        px(x, y, rune ? '#38bdf8' : cloth ? '#b91c1c' : border ? '#1e102e' : '#3b0764');
      }
    }
  });
  paintTile(ctx, TILES.ENCHANTING_SIDE, (px) => {
    for (let y = 0; y < 16; y++) {
      for (let x = 0; x < 16; x++) {
        const cloth = y <= 3;
        const corner = y >= 4 && y <= 7 && (x <= 2 || x >= 13);
        px(x, y, cloth ? '#b91c1c' : corner ? '#22d3ee' : '#180d29');
      }
    }
  });
  paintTile(ctx, TILES.BREWING_STAND, (px, _rand, clearPx) => {
    for (let y = 0; y < 16; y++) {
      for (let x = 0; x < 16; x++) {
        if ((x === 7 || x === 8) && y >= 2 && y <= 13) px(x, y, '#facc15');
        else if (y >= 13 && x >= 3 && x <= 12) px(x, y, '#64748b');
        else if (y >= 6 && y <= 9 && (x === 4 || x === 11)) px(x, y, '#fb923c');
        else clearPx(x, y);
      }
    }
  });
  paintTile(ctx, TILES.CAULDRON_TOP, (px) => {
    for (let y = 0; y < 16; y++) {
      for (let x = 0; x < 16; x++) {
        const rim = x <= 1 || x >= 14 || y <= 1 || y >= 14;
        px(x, y, rim ? '#475569' : '#2563eb');
      }
    }
  });
  paintTile(ctx, TILES.CAULDRON_SIDE, (px) => {
    for (let y = 0; y < 16; y++) {
      for (let x = 0; x < 16; x++) {
        px(x, y, y === 1 || y === 12 ? '#475569' : '#334155');
      }
    }
  });
  paintTile(ctx, TILES.BARREL_TOP, (px) => {
    for (let y = 0; y < 16; y++) {
      for (let x = 0; x < 16; x++) {
        const rim = x === 0 || y === 0 || x === 15 || y === 15;
        const seam = x === 4 || x === 8 || x === 12;
        px(x, y, rim ? '#5c3a21' : seam ? '#784e2a' : '#a8733f');
      }
    }
  });
  paintTile(ctx, TILES.BARREL_SIDE, (px) => {
    for (let y = 0; y < 16; y++) {
      for (let x = 0; x < 16; x++) {
        const hoop = y === 3 || y === 12;
        px(x, y, hoop ? '#475569' : x % 4 === 0 ? '#7a5029' : '#9a683a');
      }
    }
  });
  fillNoise(TILES.GRINDSTONE, ['#94a3b8', '#cbd5e1', '#64748b']);
  paintTile(ctx, TILES.SMITHING_TOP, (px) => {
    for (let y = 0; y < 16; y++) {
      for (let x = 0; x < 16; x++) {
        const rim = x <= 1 || x >= 14 || y <= 1 || y >= 14;
        const tools = x >= 4 && x <= 7 && y >= 5 && y <= 10;
        px(x, y, tools ? '#cbd5e1' : rim ? '#1e293b' : '#334155');
      }
    }
  });
  paintTile(ctx, TILES.SMITHING_SIDE, (px) => {
    for (let y = 0; y < 16; y++) {
      for (let x = 0; x < 16; x++) {
        px(x, y, y <= 3 ? '#334155' : x % 4 === 0 ? '#5c3a21' : '#78350f');
      }
    }
  });
  paintTile(ctx, TILES.LOOM_FRONT, (px) => {
    for (let y = 0; y < 16; y++) {
      for (let x = 0; x < 16; x++) {
        const warp = x >= 3 && x <= 12 && y >= 3 && y <= 11;
        px(x, y, warp ? (x % 2 === 0 ? '#f8fafc' : '#cbd5e1') : '#9a683a');
      }
    }
  });
  fillNoise(TILES.LOOM_SIDE, ['#9a683a', '#b47d49', '#7a5029']);
  paintTile(ctx, TILES.CARTOGRAPHY_TOP, (px) => {
    for (let y = 0; y < 16; y++) {
      for (let x = 0; x < 16; x++) {
        const map = x >= 3 && x <= 12 && y >= 3 && y <= 12;
        const sea = x >= 5 && x <= 9 && y >= 5 && y <= 8;
        px(x, y, sea ? '#38bdf8' : map ? '#fef3c7' : '#8b5a2b');
      }
    }
  });
  fillNoise(TILES.CARTOGRAPHY_SIDE, ['#78350f', '#9a683a', '#5c3a21']);
  paintTile(ctx, TILES.STONECUTTER_TOP, (px) => {
    for (let y = 0; y < 16; y++) {
      for (let x = 0; x < 16; x++) {
        const slot = y === 7 && x >= 3 && x <= 12;
        px(x, y, slot ? '#e2e8f0' : '#7b828c');
      }
    }
  });
  paintTile(ctx, TILES.STONECUTTER_SIDE, (px) => {
    for (let y = 0; y < 16; y++) {
      for (let x = 0; x < 16; x++) {
        px(x, y, y <= 4 ? '#94a3b8' : '#64748b');
      }
    }
  });
  paintTile(ctx, TILES.SUGAR_CANE, (px, rand, clearPx) => {
    for (let y = 0; y < 16; y++) {
      for (let x = 0; x < 16; x++) {
        const stalk = x === 4 || x === 5 || x === 10 || x === 11;
        if (stalk) {
          px(x, y, y % 5 === 0 ? '#15803d' : rand() > 0.4 ? '#4ade80' : '#22c55e');
        } else if ((x === 3 || x === 12) && y % 6 === 2) {
          px(x, y, '#86efac');
        } else {
          clearPx(x, y);
        }
      }
    }
  });
  fillNoise(TILES.PUMPKIN_TOP, ['#ea580c', '#d97706', '#c2410c']);
  paintTile(ctx, TILES.PUMPKIN_SIDE, (px) => {
    for (let y = 0; y < 16; y++) {
      for (let x = 0; x < 16; x++) {
        px(x, y, x % 4 === 0 ? '#c2410c' : x % 4 === 2 ? '#f97316' : '#ea580c');
      }
    }
  });
  fillNoise(TILES.MELON_TOP, ['#15803d', '#22c55e', '#166534']);
  paintTile(ctx, TILES.MELON_SIDE, (px) => {
    for (let y = 0; y < 16; y++) {
      for (let x = 0; x < 16; x++) {
        px(x, y, x % 4 === 0 ? '#14532d' : x % 4 === 2 ? '#4ade80' : '#16a34a');
      }
    }
  });
  fillNoise(TILES.BEETROOT, ['#16a34a', '#991b1b', '#22c55e', '#dc2626']);
  fillNoise(TILES.BEETROOT_YOUNG, ['#22c55e', '#4ade80', '#86efac']);
  fillNoise(TILES.POTATO, ['#16a34a', '#d97706', '#4ade80', '#b45309']);
  fillNoise(TILES.POTATO_YOUNG, ['#22c55e', '#4ade80', '#16a34a']);
  fillNoise(TILES.COCOA, ['#78350f', '#92400e', '#ea580c']);
  paintTile(ctx, TILES.REDSTONE_WIRE, (px, _rand, clearPx) => {
    for (let y = 0; y < 16; y++) {
      for (let x = 0; x < 16; x++) {
        const cross = (x >= 6 && x <= 9) || (y >= 6 && y <= 9);
        if (cross) px(x, y, (x + y) % 2 === 0 ? '#ef4444' : '#fca5a5');
        else clearPx(x, y);
      }
    }
  });
  paintTile(ctx, TILES.REDSTONE_TORCH, (px, _rand, clearPx) => {
    for (let y = 0; y < 16; y++) {
      for (let x = 0; x < 16; x++) {
        if (x >= 7 && x <= 8 && y >= 5 && y <= 14) px(x, y, y <= 7 ? '#ef4444' : '#78350f');
        else if (x >= 6 && x <= 9 && y >= 4 && y <= 6) px(x, y, '#fca5a5');
        else clearPx(x, y);
      }
    }
  });
  fillNoise(TILES.LEVER, ['#64748b', '#78350f', '#94a3b8']);
  fillNoise(TILES.STONE_BUTTON, ['#7b828c', '#94a3b8', '#64748b']);
  fillNoise(TILES.PRESSURE_PLATE, ['#878e98', '#707780', '#94a3b8']);
  paintTile(ctx, TILES.REDSTONE_LAMP_OFF, (px) => {
    for (let y = 0; y < 16; y++) {
      for (let x = 0; x < 16; x++) {
        const frame = x <= 1 || x >= 14 || y <= 1 || y >= 14 || x === 7 || y === 7;
        px(x, y, frame ? '#451a03' : '#9a3412');
      }
    }
  });
  paintTile(ctx, TILES.REDSTONE_LAMP_ON, (px) => {
    for (let y = 0; y < 16; y++) {
      for (let x = 0; x < 16; x++) {
        const frame = x <= 1 || x >= 14 || y <= 1 || y >= 14;
        px(x, y, frame ? '#78350f' : (x + y) % 3 === 0 ? '#ffffff' : '#fef08a');
      }
    }
  });
  paintTile(ctx, TILES.PISTON_TOP, (px) => {
    for (let y = 0; y < 16; y++) {
      for (let x = 0; x < 16; x++) {
        const rim = x <= 1 || x >= 14 || y <= 1 || y >= 14;
        px(x, y, rim ? '#78350f' : '#c68f56');
      }
    }
  });
  paintTile(ctx, TILES.PISTON_SIDE, (px) => {
    for (let y = 0; y < 16; y++) {
      for (let x = 0; x < 16; x++) {
        px(x, y, y <= 3 ? '#b47d49' : y === 4 ? '#475569' : '#6b7280');
      }
    }
  });
  paintTile(ctx, TILES.TNT_TOP, (px) => {
    for (let y = 0; y < 16; y++) {
      for (let x = 0; x < 16; x++) {
        px(x, y, (x + y) % 3 === 0 ? '#b91c1c' : '#dc2626');
      }
    }
  });
  paintTile(ctx, TILES.TNT_SIDE, (px) => {
    for (let y = 0; y < 16; y++) {
      for (let x = 0; x < 16; x++) {
        const band = y >= 5 && y <= 10;
        const letter = band && ((x >= 3 && x <= 5) || (x >= 7 && x <= 9) || (x >= 11 && x <= 13)) && (y === 6 || x % 2 === 0);
        px(x, y, letter ? '#0f172a' : band ? '#f8fafc' : x % 3 === 0 ? '#b91c1c' : '#dc2626');
      }
    }
  });

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.magFilter = THREE.NearestFilter;
  texture.minFilter = THREE.NearestFilter;
  texture.generateMipmaps = false;
  texture.needsUpdate = true;

  // Build crisp dataURL thumbnails for HUD/Inventory UI
  const dataUrls: Record<number, string> = {};
  const thumb = document.createElement('canvas');
  thumb.width = TILE_PX;
  thumb.height = TILE_PX;
  const tctx = thumb.getContext('2d')!;
  for (const tileIdx of Object.values(TILES)) {
    const col = tileIdx % ATLAS_GRID;
    const row = Math.floor(tileIdx / ATLAS_GRID);
    tctx.clearRect(0, 0, TILE_PX, TILE_PX);
    tctx.drawImage(canvas, col * TILE_PX, row * TILE_PX, TILE_PX, TILE_PX, 0, 0, TILE_PX, TILE_PX);
    dataUrls[tileIdx] = thumb.toDataURL();
  }

  cachedAtlas = { texture, dataUrls };
  return cachedAtlas;
}

// 10-stage progressive block fracture sprite sheet (16px wide x 160px tall = 10 vertical 16x16 stages)
export function getCrackOverlayTexture(): THREE.CanvasTexture {
  if (cachedCrackTexture) return cachedCrackTexture;
  const stageCount = 10;
  const canvas = document.createElement('canvas');
  canvas.width = 16;
  canvas.height = 16 * stageCount;
  const ctx = canvas.getContext('2d')!;
  ctx.clearRect(0, 0, canvas.width, canvas.height);

  // Ordered cumulative crack segments so damage visibly grows stage by stage
  const allSegments: Array<[number, number, number, number]> = [
    [7, 7, 9, 8],
    [8, 6, 8, 9],
    [6, 8, 10, 8],
    [7, 5, 9, 6],
    [5, 7, 6, 9],
    [9, 7, 11, 10],
    [8, 9, 7, 12],
    [4, 5, 7, 7],
    [9, 4, 12, 7],
    [4, 10, 7, 8],
    [10, 9, 13, 12],
    [8, 2, 7, 6],
    [3, 4, 6, 6],
    [11, 4, 14, 6],
    [2, 9, 5, 11],
    [11, 8, 14, 9],
    [6, 12, 8, 15],
    [3, 12, 6, 14],
    [1, 6, 4, 8],
    [10, 12, 14, 15],
    [2, 1, 5, 4],
    [12, 1, 15, 4],
    [1, 13, 4, 15],
    [8, 0, 8, 3],
  ];

  const segmentsPerStage = [2, 4, 6, 8, 11, 14, 17, 20, 22, 24];

  const drawCrackSegment = (oy: number, x0: number, y0: number, x1: number, y1: number) => {
    const steps = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1);
    for (let i = 0; i <= steps; i++) {
      const x = Math.round(x0 + ((x1 - x0) * i) / steps);
      const y = Math.round(y0 + ((y1 - y0) * i) / steps);
      if (x >= 0 && x < 16 && y >= 0 && y < 16) {
        ctx.fillStyle = 'rgba(10, 14, 20, 0.88)';
        ctx.fillRect(x, oy + y, 1, 1);
        if (x + 1 < 16) {
          ctx.fillStyle = 'rgba(255, 255, 255, 0.14)';
          ctx.fillRect(x + 1, oy + y, 1, 1);
        }
      }
    }
  };

  for (let stage = 0; stage < stageCount; stage++) {
    const oy = stage * 16;
    const count = segmentsPerStage[stage];
    for (let i = 0; i < count; i++) {
      const [x0, y0, x1, y1] = allSegments[i];
      drawCrackSegment(oy, x0, y0, x1, y1);
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.magFilter = THREE.NearestFilter;
  tex.minFilter = THREE.NearestFilter;
  tex.generateMipmaps = false;
  tex.repeat.set(1, 0.1);
  tex.offset.set(0, 0.9);
  tex.needsUpdate = true;
  cachedCrackTexture = tex;
  return tex;
}
