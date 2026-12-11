import { ItemKey } from './types3d';

export type CraftCategory3D = 'tools' | 'building' | 'rails' | 'farming' | 'armor' | 'repair';

export interface CraftRecipe3D {
  id: string;
  name: string;
  category: CraftCategory3D;
  outputItem: ItemKey;
  outputQty: number;
  ingredients: { itemId: ItemKey; qty: number }[];
  description: string;
  isRepair?: boolean;
  repairMaterial?: ItemKey;
  repairQty?: number;
}

export const CRAFTING_RECIPES_3D: CraftRecipe3D[] = [
  // Building & Basics
  {
    id: 'planks',
    name: 'Timber Planks',
    category: 'building',
    outputItem: 'oak_planks',
    outputQty: 4,
    ingredients: [{ itemId: 'oak_log', qty: 1 }],
    description: 'Saw 1 Oak Timber into 4 versatile building planks.',
  },
  {
    id: 'planks_pine',
    name: 'Timber Planks (Pine)',
    category: 'building',
    outputItem: 'oak_planks',
    outputQty: 4,
    ingredients: [{ itemId: 'pine_log', qty: 1 }],
    description: 'Saw 1 Pine Timber into 4 versatile building planks.',
  },
  {
    id: 'birch_planks',
    name: 'Birch Planks',
    category: 'building',
    outputItem: 'birch_planks',
    outputQty: 4,
    ingredients: [{ itemId: 'birch_log', qty: 1 }],
    description: 'Saw 1 Birch Timber into 4 bright pale planks.',
  },
  {
    id: 'jungle_planks',
    name: 'Jungle Planks',
    category: 'building',
    outputItem: 'jungle_planks',
    outputQty: 4,
    ingredients: [{ itemId: 'jungle_log', qty: 1 }],
    description: 'Saw 1 Jungle Timber into 4 warm tropical planks.',
  },
  {
    id: 'acacia_planks',
    name: 'Acacia Planks',
    category: 'building',
    outputItem: 'acacia_planks',
    outputQty: 4,
    ingredients: [{ itemId: 'acacia_log', qty: 1 }],
    description: 'Saw 1 Acacia Timber into 4 vibrant savanna planks.',
  },
  {
    id: 'cherry_planks',
    name: 'Cherry Planks',
    category: 'building',
    outputItem: 'cherry_planks',
    outputQty: 4,
    ingredients: [{ itemId: 'cherry_log', qty: 1 }],
    description: 'Saw 1 Cherry Timber into 4 soft rosewood planks.',
  },
  {
    id: 'sticks',
    name: 'Wood Sticks',
    category: 'building',
    outputItem: 'stick',
    outputQty: 4,
    ingredients: [{ itemId: 'oak_planks', qty: 2 }],
    description: 'Essential handles for tools, weapons, fences, and rails.',
  },
  {
    id: 'crafting_table',
    name: 'Crafting Bench',
    category: 'building',
    outputItem: 'crafting_table',
    outputQty: 1,
    ingredients: [{ itemId: 'oak_planks', qty: 4 }],
    description: 'Portable workstation for crafting tools, armor, and rails.',
  },
  {
    id: 'furnace',
    name: 'Smelting Furnace',
    category: 'building',
    outputItem: 'furnace',
    outputQty: 1,
    ingredients: [{ itemId: 'cobblestone', qty: 8 }],
    description: 'Smelts raw iron/gold into ingots, sand into glass, and cooks food.',
  },
  {
    id: 'chest',
    name: 'Storage Chest',
    category: 'building',
    outputItem: 'chest',
    outputQty: 1,
    ingredients: [{ itemId: 'oak_planks', qty: 8 }],
    description: '18-slot wooden storage chest for your home or mine.',
  },
  {
    id: 'torch',
    name: 'Lantern Torches',
    category: 'building',
    outputItem: 'torch',
    outputQty: 4,
    ingredients: [
      { itemId: 'coal', qty: 1 },
      { itemId: 'stick', qty: 1 },
    ],
    description: 'Bright glowing torches to light dark caves and night camps.',
  },
  {
    id: 'bricks',
    name: 'Stone Bricks',
    category: 'building',
    outputItem: 'bricks',
    outputQty: 4,
    ingredients: [{ itemId: 'stone', qty: 4 }],
    description: 'Refined masonry blocks for village fortifications.',
  },
  {
    id: 'fence',
    name: 'Oak Fences',
    category: 'building',
    outputItem: 'fence',
    outputQty: 4,
    ingredients: [
      { itemId: 'oak_planks', qty: 4 },
      { itemId: 'stick', qty: 2 },
    ],
    description: 'Keep livestock safe inside village pastures.',
  },
  {
    id: 'fence_gate',
    name: 'Pasture Gate',
    category: 'building',
    outputItem: 'fence_gate',
    outputQty: 2,
    ingredients: [
      { itemId: 'oak_planks', qty: 2 },
      { itemId: 'stick', qty: 4 },
    ],
    description: 'Swingable wooden gate for farms and animal pastures.',
  },
  {
    id: 'door',
    name: 'Timber Door',
    category: 'building',
    outputItem: 'door',
    outputQty: 2,
    ingredients: [{ itemId: 'oak_planks', qty: 6 }],
    description: 'Interactive door that opens & closes with E / Interact.',
  },
  {
    id: 'bed',
    name: 'Cozy Bed',
    category: 'building',
    outputItem: 'bed',
    outputQty: 1,
    ingredients: [
      { itemId: 'oak_planks', qty: 3 },
      { itemId: 'spider_silk', qty: 3 },
    ],
    description: 'Sleep until morning and save your respawn point inside your home.',
  },
  {
    id: 'wool_bed',
    name: 'Cozy Wool Bed',
    category: 'building',
    outputItem: 'bed',
    outputQty: 1,
    ingredients: [
      { itemId: 'oak_planks', qty: 3 },
      { itemId: 'wool', qty: 3 },
    ],
    description: 'Craft a warm woolen bed from sheared Wool and planks.',
  },
  {
    id: 'sandstone',
    name: 'Cut Sandstone',
    category: 'building',
    outputItem: 'sandstone',
    outputQty: 4,
    ingredients: [{ itemId: 'sand', qty: 4 }],
    description: 'Compress 4 Desert Sand into 4 Sandstone masonry blocks.',
  },
  {
    id: 'clay_block',
    name: 'River Clay Block',
    category: 'building',
    outputItem: 'clay',
    outputQty: 1,
    ingredients: [{ itemId: 'clay_ball', qty: 4 }],
    description: 'Pack 4 Clay Balls into a solid River Clay block.',
  },
  {
    id: 'ladder',
    name: 'Timber Ladders',
    category: 'building',
    outputItem: 'ladder',
    outputQty: 4,
    ingredients: [{ itemId: 'stick', qty: 7 }],
    description: 'Climb up attics, watchtowers, and vertical mine shafts.',
  },
  {
    id: 'stairs',
    name: 'Timber Stairs',
    category: 'building',
    outputItem: 'stairs',
    outputQty: 4,
    ingredients: [{ itemId: 'oak_planks', qty: 6 }],
    description: 'Smooth stepped wooden staircase blocks.',
  },
  {
    id: 'campfire',
    name: 'Hearth Campfire',
    category: 'building',
    outputItem: 'campfire',
    outputQty: 1,
    ingredients: [
      { itemId: 'oak_log', qty: 3 },
      { itemId: 'stick', qty: 3 },
      { itemId: 'coal', qty: 1 },
    ],
    description: 'Warm outdoor cooking hearth and light source.',
  },
  {
    id: 'sign',
    name: 'Village Sign',
    category: 'building',
    outputItem: 'sign',
    outputQty: 2,
    ingredients: [
      { itemId: 'oak_planks', qty: 4 },
      { itemId: 'stick', qty: 1 },
    ],
    description: 'Placeable wooden sign to mark plots and roads.',
  },
  {
    id: 'food_crate',
    name: 'Harvest Crate',
    category: 'building',
    outputItem: 'food_crate',
    outputQty: 1,
    ingredients: [
      { itemId: 'oak_planks', qty: 6 },
      { itemId: 'iron_ingot', qty: 1 },
    ],
    description: 'Pantry crate for storing crops and provisions.',
  },
  {
    id: 'crystal_block',
    name: 'Luminous Crystal Block',
    category: 'building',
    outputItem: 'crystal_block',
    outputQty: 1,
    ingredients: [{ itemId: 'crystal_shard', qty: 4 }],
    description: 'Glowing decorative block crafted from cavern crystals.',
  },
  {
    id: 'copper_block',
    name: 'Block of Copper',
    category: 'building',
    outputItem: 'copper_block',
    outputQty: 1,
    ingredients: [{ itemId: 'copper_ingot', qty: 9 }],
    description: 'Compact forged copper block for architecture and storage.',
  },
  {
    id: 'bronze_ingot',
    name: 'Bronze Alloy Ingot',
    category: 'building',
    outputItem: 'bronze_ingot',
    outputQty: 2,
    ingredients: [
      { itemId: 'copper_ingot', qty: 1 },
      { itemId: 'tin_ingot', qty: 1 },
    ],
    description: 'Alloy smelted Copper and Tin ingots into sturdy Bronze.',
  },

  // --- TOOLS: 6 Tiers (Wood, Stone, Iron, Gold, Diamond, Crystal) ---
  {
    id: 'wood_pickaxe',
    name: 'Wood Pickaxe (T1)',
    category: 'tools',
    outputItem: 'wood_pickaxe',
    outputQty: 1,
    ingredients: [
      { itemId: 'oak_planks', qty: 3 },
      { itemId: 'stick', qty: 2 },
    ],
    description: 'Tier 1 Pickaxe: unlocks Stone, Cobblestone & Coal Ore.',
  },
  {
    id: 'stone_pickaxe',
    name: 'Stone Pickaxe (T2)',
    category: 'tools',
    outputItem: 'stone_pickaxe',
    outputQty: 1,
    ingredients: [
      { itemId: 'cobblestone', qty: 3 },
      { itemId: 'stick', qty: 2 },
    ],
    description: 'Tier 2 Pickaxe: unlocks Iron Ore harvesting.',
  },
  {
    id: 'copper_pickaxe',
    name: 'Copper Pickaxe (T2)',
    category: 'tools',
    outputItem: 'copper_pickaxe',
    outputQty: 1,
    ingredients: [
      { itemId: 'copper_ingot', qty: 3 },
      { itemId: 'stick', qty: 2 },
    ],
    description: 'Tier 2 Pickaxe: faster stone mining & unlocks Iron Ore.',
  },
  {
    id: 'iron_pickaxe',
    name: 'Iron Pickaxe (T3)',
    category: 'tools',
    outputItem: 'iron_pickaxe',
    outputQty: 1,
    ingredients: [
      { itemId: 'iron_ingot', qty: 3 },
      { itemId: 'stick', qty: 2 },
    ],
    description: 'Tier 3 Pickaxe: unlocks Gold & Diamond Ore veins.',
  },
  {
    id: 'gold_pickaxe',
    name: 'Gold Pickaxe (T4)',
    category: 'tools',
    outputItem: 'gold_pickaxe',
    outputQty: 1,
    ingredients: [
      { itemId: 'gold_ingot', qty: 3 },
      { itemId: 'stick', qty: 2 },
    ],
    description: 'Tier 4 Pickaxe: blazing mining speed & Crystal veins, fragile.',
  },
  {
    id: 'diamond_pickaxe',
    name: 'Diamond Pickaxe (T5)',
    category: 'tools',
    outputItem: 'diamond_pickaxe',
    outputQty: 1,
    ingredients: [
      { itemId: 'diamond', qty: 3 },
      { itemId: 'stick', qty: 2 },
    ],
    description: 'Tier 5 Pickaxe: required to break and collect Obsidian.',
  },
  {
    id: 'crystal_pickaxe',
    name: 'Crystal Pickaxe (T6)',
    category: 'tools',
    outputItem: 'crystal_pickaxe',
    outputQty: 1,
    ingredients: [
      { itemId: 'crystal_shard', qty: 3 },
      { itemId: 'obsidian', qty: 1 },
      { itemId: 'stick', qty: 2 },
    ],
    description: 'Tier 6 Obsidianite Pickaxe: apex speed and 1250 durability.',
  },

  // Axes
  {
    id: 'wood_axe',
    name: 'Wood Axe (T1)',
    category: 'tools',
    outputItem: 'wood_axe',
    outputQty: 1,
    ingredients: [
      { itemId: 'oak_planks', qty: 3 },
      { itemId: 'stick', qty: 2 },
    ],
    description: 'Tier 1 Axe for oak and pine timber.',
  },
  {
    id: 'stone_axe',
    name: 'Stone Axe (T2)',
    category: 'tools',
    outputItem: 'stone_axe',
    outputQty: 1,
    ingredients: [
      { itemId: 'cobblestone', qty: 3 },
      { itemId: 'stick', qty: 2 },
    ],
    description: 'Tier 2 quarried forestry axe.',
  },
  {
    id: 'copper_axe',
    name: 'Copper Axe (T2)',
    category: 'tools',
    outputItem: 'copper_axe',
    outputQty: 1,
    ingredients: [
      { itemId: 'copper_ingot', qty: 3 },
      { itemId: 'stick', qty: 2 },
    ],
    description: 'Tier 2 forged copper forestry axe.',
  },
  {
    id: 'iron_axe',
    name: 'Iron Axe (T3)',
    category: 'tools',
    outputItem: 'iron_axe',
    outputQty: 1,
    ingredients: [
      { itemId: 'iron_ingot', qty: 3 },
      { itemId: 'stick', qty: 2 },
    ],
    description: 'Tier 3 rapid timber harvesting axe.',
  },
  {
    id: 'gold_axe',
    name: 'Gold Axe (T4)',
    category: 'tools',
    outputItem: 'gold_axe',
    outputQty: 1,
    ingredients: [
      { itemId: 'gold_ingot', qty: 3 },
      { itemId: 'stick', qty: 2 },
    ],
    description: 'Tier 4 fast gilded axe.',
  },
  {
    id: 'diamond_axe',
    name: 'Diamond Axe (T5)',
    category: 'tools',
    outputItem: 'diamond_axe',
    outputQty: 1,
    ingredients: [
      { itemId: 'diamond', qty: 3 },
      { itemId: 'stick', qty: 2 },
    ],
    description: 'Tier 5 master woodcutter axe.',
  },
  {
    id: 'crystal_axe',
    name: 'Crystal Axe (T6)',
    category: 'tools',
    outputItem: 'crystal_axe',
    outputQty: 1,
    ingredients: [
      { itemId: 'crystal_shard', qty: 3 },
      { itemId: 'obsidian', qty: 1 },
      { itemId: 'stick', qty: 2 },
    ],
    description: 'Tier 6 Obsidianite Axe.',
  },

  // Shovels
  {
    id: 'wood_shovel',
    name: 'Wood Shovel (T1)',
    category: 'tools',
    outputItem: 'wood_shovel',
    outputQty: 1,
    ingredients: [
      { itemId: 'oak_planks', qty: 1 },
      { itemId: 'stick', qty: 2 },
    ],
    description: 'Tier 1 Shovel for digging soil, sand, and gravel.',
  },
  {
    id: 'stone_shovel',
    name: 'Stone Shovel (T2)',
    category: 'tools',
    outputItem: 'stone_shovel',
    outputQty: 1,
    ingredients: [
      { itemId: 'cobblestone', qty: 1 },
      { itemId: 'stick', qty: 2 },
    ],
    description: 'Tier 2 Shovel with twice the durability.',
  },
  {
    id: 'copper_shovel',
    name: 'Copper Shovel (T2)',
    category: 'tools',
    outputItem: 'copper_shovel',
    outputQty: 1,
    ingredients: [
      { itemId: 'copper_ingot', qty: 1 },
      { itemId: 'stick', qty: 2 },
    ],
    description: 'Tier 2 copper excavation spade.',
  },
  {
    id: 'iron_shovel',
    name: 'Iron Shovel (T3)',
    category: 'tools',
    outputItem: 'iron_shovel',
    outputQty: 1,
    ingredients: [
      { itemId: 'iron_ingot', qty: 1 },
      { itemId: 'stick', qty: 2 },
    ],
    description: 'Tier 3 Shovel for rapid landscaping.',
  },
  {
    id: 'gold_shovel',
    name: 'Gold Shovel (T4)',
    category: 'tools',
    outputItem: 'gold_shovel',
    outputQty: 1,
    ingredients: [
      { itemId: 'gold_ingot', qty: 1 },
      { itemId: 'stick', qty: 2 },
    ],
    description: 'Tier 4 swift gilded excavation spade.',
  },
  {
    id: 'diamond_shovel',
    name: 'Diamond Shovel (T5)',
    category: 'tools',
    outputItem: 'diamond_shovel',
    outputQty: 1,
    ingredients: [
      { itemId: 'diamond', qty: 1 },
      { itemId: 'stick', qty: 2 },
    ],
    description: 'Tier 5 ultra-durable excavation spade.',
  },
  {
    id: 'crystal_shovel',
    name: 'Crystal Shovel (T6)',
    category: 'tools',
    outputItem: 'crystal_shovel',
    outputQty: 1,
    ingredients: [
      { itemId: 'crystal_shard', qty: 2 },
      { itemId: 'stick', qty: 2 },
    ],
    description: 'Tier 6 Obsidianite Shovel.',
  },

  // Swords & Hoes & Utility
  {
    id: 'hoe',
    name: 'Farmer Hoe',
    category: 'tools',
    outputItem: 'hoe',
    outputQty: 1,
    ingredients: [
      { itemId: 'cobblestone', qty: 2 },
      { itemId: 'stick', qty: 2 },
    ],
    description: 'Tills grass or dirt into crop soil.',
  },
  {
    id: 'copper_hoe',
    name: 'Copper Hoe',
    category: 'tools',
    outputItem: 'copper_hoe',
    outputQty: 1,
    ingredients: [
      { itemId: 'copper_ingot', qty: 2 },
      { itemId: 'stick', qty: 2 },
    ],
    description: 'Sturdy copper hoe for tilling farmland.',
  },
  {
    id: 'iron_hoe',
    name: 'Iron Hoe',
    category: 'tools',
    outputItem: 'iron_hoe',
    outputQty: 1,
    ingredients: [
      { itemId: 'iron_ingot', qty: 2 },
      { itemId: 'stick', qty: 2 },
    ],
    description: 'Durable steel hoe for large farms.',
  },
  {
    id: 'diamond_hoe',
    name: 'Diamond Hoe',
    category: 'tools',
    outputItem: 'diamond_hoe',
    outputQty: 1,
    ingredients: [
      { itemId: 'diamond', qty: 2 },
      { itemId: 'stick', qty: 2 },
    ],
    description: 'Master gem-forged hoe with 1050 durability.',
  },
  {
    id: 'empty_bucket',
    name: 'Iron Bucket',
    category: 'tools',
    outputItem: 'empty_bucket',
    outputQty: 1,
    ingredients: [{ itemId: 'iron_ingot', qty: 3 }],
    description: 'Scoop Water or Molten Lava sources from rivers and caverns.',
  },
  {
    id: 'shears',
    name: 'Iron Shears',
    category: 'tools',
    outputItem: 'shears',
    outputQty: 1,
    ingredients: [{ itemId: 'iron_ingot', qty: 2 }],
    description: 'Shear Wool cleanly from sheep or gather tree leaves intact.',
  },
  {
    id: 'fishing_rod',
    name: 'Angler Rod',
    category: 'tools',
    outputItem: 'fishing_rod',
    outputQty: 1,
    ingredients: [
      { itemId: 'stick', qty: 3 },
      { itemId: 'spider_silk', qty: 2 },
    ],
    description: 'Cast into rivers and oceans to catch Fresh Trout!',
  },
  {
    id: 'wood_sword',
    name: 'Timber Blade (T1)',
    category: 'tools',
    outputItem: 'wood_sword',
    outputQty: 1,
    ingredients: [
      { itemId: 'oak_planks', qty: 2 },
      { itemId: 'stick', qty: 1 },
    ],
    description: 'Light melee blade (+12 ATK).',
  },
  {
    id: 'stone_sword',
    name: 'Stone Sword (T2)',
    category: 'tools',
    outputItem: 'stone_sword',
    outputQty: 1,
    ingredients: [
      { itemId: 'cobblestone', qty: 2 },
      { itemId: 'stick', qty: 1 },
    ],
    description: 'Sturdy rock sword (+16 ATK).',
  },
  {
    id: 'copper_sword',
    name: 'Copper Sword (T2)',
    category: 'tools',
    outputItem: 'copper_sword',
    outputQty: 1,
    ingredients: [
      { itemId: 'copper_ingot', qty: 2 },
      { itemId: 'stick', qty: 1 },
    ],
    description: 'Balanced bronze-edged blade (+18 ATK).',
  },
  {
    id: 'iron_sword',
    name: 'Iron Sword (T3)',
    category: 'tools',
    outputItem: 'iron_sword',
    outputQty: 1,
    ingredients: [
      { itemId: 'iron_ingot', qty: 2 },
      { itemId: 'stick', qty: 1 },
    ],
    description: 'Strong knight blade (+22 ATK).',
  },
  {
    id: 'gold_sword',
    name: 'Gold Sword (T4)',
    category: 'tools',
    outputItem: 'gold_sword',
    outputQty: 1,
    ingredients: [
      { itemId: 'gold_ingot', qty: 2 },
      { itemId: 'stick', qty: 1 },
    ],
    description: 'Light gilded sword (+20 ATK).',
  },
  {
    id: 'diamond_sword',
    name: 'Diamond Sword (T5)',
    category: 'tools',
    outputItem: 'diamond_sword',
    outputQty: 1,
    ingredients: [
      { itemId: 'diamond', qty: 2 },
      { itemId: 'stick', qty: 1 },
    ],
    description: 'Legendary crystal-honed sword (+36 ATK).',
  },
  {
    id: 'crystal_sword',
    name: 'Crystal Edge (T6)',
    category: 'tools',
    outputItem: 'crystal_sword',
    outputQty: 1,
    ingredients: [
      { itemId: 'crystal_shard', qty: 2 },
      { itemId: 'obsidian', qty: 1 },
      { itemId: 'stick', qty: 1 },
    ],
    description: 'Apex Obsidianite weapon (+48 ATK).',
  },
  {
    id: 'bow',
    name: 'Hunter Bow',
    category: 'tools',
    outputItem: 'bow',
    outputQty: 1,
    ingredients: [
      { itemId: 'stick', qty: 3 },
      { itemId: 'spider_silk', qty: 3 },
    ],
    description: 'Ranged bow! Hold Attack to draw and fire Hunting Arrows.',
  },
  {
    id: 'arrow',
    name: 'Hunting Arrows',
    category: 'tools',
    outputItem: 'arrow',
    outputQty: 6,
    ingredients: [
      { itemId: 'flint', qty: 1 },
      { itemId: 'stick', qty: 1 },
      { itemId: 'oak_leaves', qty: 1 },
    ],
    description: 'Craft 6 feathered Hunting Arrows for your Bow.',
  },
  {
    id: 'shield',
    name: 'Bastion Shield',
    category: 'tools',
    outputItem: 'shield',
    outputQty: 1,
    ingredients: [
      { itemId: 'oak_planks', qty: 6 },
      { itemId: 'iron_ingot', qty: 1 },
    ],
    description: 'Equip in Off-Hand to block incoming melee and arrow damage.',
  },

  // --- ARMOR (4 Slots across Leather, Iron, Diamond) ---
  {
    id: 'leather_helmet',
    name: 'Leather Cap',
    category: 'armor',
    outputItem: 'leather_helmet',
    outputQty: 1,
    ingredients: [{ itemId: 'raw_beef', qty: 3 }],
    description: 'Light helmet (+3 Armor).',
  },
  {
    id: 'leather_chestplate',
    name: 'Leather Jerkin',
    category: 'armor',
    outputItem: 'leather_chestplate',
    outputQty: 1,
    ingredients: [{ itemId: 'raw_beef', qty: 5 }],
    description: 'Light chest armor (+5 Armor).',
  },
  {
    id: 'leather_leggings',
    name: 'Leather Greaves',
    category: 'armor',
    outputItem: 'leather_leggings',
    outputQty: 1,
    ingredients: [{ itemId: 'raw_beef', qty: 4 }],
    description: 'Light leggings (+4 Armor).',
  },
  {
    id: 'leather_boots',
    name: 'Leather Boots',
    category: 'armor',
    outputItem: 'leather_boots',
    outputQty: 1,
    ingredients: [{ itemId: 'raw_beef', qty: 2 }],
    description: 'Trail boots (+2 Armor).',
  },
  {
    id: 'copper_helmet',
    name: 'Copper Helm',
    category: 'armor',
    outputItem: 'copper_helmet',
    outputQty: 1,
    ingredients: [{ itemId: 'copper_ingot', qty: 5 }],
    description: 'Hammered copper helm (+4 Armor).',
  },
  {
    id: 'copper_chestplate',
    name: 'Copper Cuirass',
    category: 'armor',
    outputItem: 'copper_chestplate',
    outputQty: 1,
    ingredients: [{ itemId: 'copper_ingot', qty: 8 }],
    description: 'Reinforced copper chestplate (+6 Armor).',
  },
  {
    id: 'copper_leggings',
    name: 'Copper Greaves',
    category: 'armor',
    outputItem: 'copper_leggings',
    outputQty: 1,
    ingredients: [{ itemId: 'copper_ingot', qty: 7 }],
    description: 'Copper leg plates (+5 Armor).',
  },
  {
    id: 'copper_boots',
    name: 'Copper Boots',
    category: 'armor',
    outputItem: 'copper_boots',
    outputQty: 1,
    ingredients: [{ itemId: 'copper_ingot', qty: 4 }],
    description: 'Sturdy copper boots (+3 Armor).',
  },
  {
    id: 'iron_helmet',
    name: 'Iron Helm',
    category: 'armor',
    outputItem: 'iron_helmet',
    outputQty: 1,
    ingredients: [{ itemId: 'iron_ingot', qty: 5 }],
    description: 'Forged iron helm (+5 Armor).',
  },
  {
    id: 'iron_chestplate',
    name: 'Iron Cuirass',
    category: 'armor',
    outputItem: 'iron_chestplate',
    outputQty: 1,
    ingredients: [{ itemId: 'iron_ingot', qty: 8 }],
    description: 'Heavy iron chest armor (+8 Armor).',
  },
  {
    id: 'iron_leggings',
    name: 'Iron Leggings',
    category: 'armor',
    outputItem: 'iron_leggings',
    outputQty: 1,
    ingredients: [{ itemId: 'iron_ingot', qty: 7 }],
    description: 'Steel leg plates (+6 Armor).',
  },
  {
    id: 'iron_boots',
    name: 'Iron Sabatons',
    category: 'armor',
    outputItem: 'iron_boots',
    outputQty: 1,
    ingredients: [{ itemId: 'iron_ingot', qty: 4 }],
    description: 'Reinforced iron boots (+4 Armor).',
  },
  {
    id: 'diamond_helmet',
    name: 'Diamond Crown',
    category: 'armor',
    outputItem: 'diamond_helmet',
    outputQty: 1,
    ingredients: [{ itemId: 'diamond', qty: 5 }],
    description: 'Gemstone helm (+7 Armor).',
  },
  {
    id: 'diamond_chestplate',
    name: 'Diamond Cuirass',
    category: 'armor',
    outputItem: 'diamond_chestplate',
    outputQty: 1,
    ingredients: [{ itemId: 'diamond', qty: 8 }],
    description: 'Supreme chestplate (+12 Armor).',
  },
  {
    id: 'diamond_leggings',
    name: 'Diamond Greaves',
    category: 'armor',
    outputItem: 'diamond_leggings',
    outputQty: 1,
    ingredients: [{ itemId: 'diamond', qty: 7 }],
    description: 'Diamond leg armor (+9 Armor).',
  },
  {
    id: 'diamond_boots',
    name: 'Diamond Boots',
    category: 'armor',
    outputItem: 'diamond_boots',
    outputQty: 1,
    ingredients: [{ itemId: 'diamond', qty: 4 }],
    description: 'Crystal-forged boots (+6 Armor).',
  },

  // Rails & Minecart
  {
    id: 'rail_straight',
    name: 'Railway Tracks',
    category: 'rails',
    outputItem: 'rail_straight',
    outputQty: 8,
    ingredients: [
      { itemId: 'iron_ingot', qty: 3 },
      { itemId: 'stick', qty: 1 },
    ],
    description: 'Craft 8 straight railway tracks for fast travel.',
  },
  {
    id: 'rail_corner',
    name: 'Curved Rails',
    category: 'rails',
    outputItem: 'rail_corner',
    outputQty: 6,
    ingredients: [
      { itemId: 'iron_ingot', qty: 2 },
      { itemId: 'stick', qty: 1 },
    ],
    description: 'Turn tracks 90 degrees to build sweeping loops.',
  },
  {
    id: 'rail_slope',
    name: 'Sloped Ramp Rails',
    category: 'rails',
    outputItem: 'rail_slope',
    outputQty: 4,
    ingredients: [
      { itemId: 'iron_ingot', qty: 2 },
      { itemId: 'oak_planks', qty: 2 },
    ],
    description: 'Climb mountains or descend smoothly into mines.',
  },
  {
    id: 'rail_powered',
    name: 'Powered Booster Rails',
    category: 'rails',
    outputItem: 'rail_powered',
    outputQty: 6,
    ingredients: [
      { itemId: 'gold_ingot', qty: 2 },
      { itemId: 'crystal_shard', qty: 1 },
      { itemId: 'stick', qty: 1 },
    ],
    description: 'Propel minecarts at high speed without slowing down.',
  },
  {
    id: 'minecart',
    name: 'Iron Minecart',
    category: 'rails',
    outputItem: 'minecart',
    outputQty: 1,
    ingredients: [{ itemId: 'iron_ingot', qty: 5 }],
    description: 'Rideable cart for railway lines & underground mines.',
  },

  // Farming & Food
  {
    id: 'bread',
    name: 'Hearth Bread',
    category: 'farming',
    outputItem: 'bread',
    outputQty: 1,
    ingredients: [{ itemId: 'wheat', qty: 3 }],
    description: 'Bake golden wheat into nourishing bread.',
  },
  {
    id: 'fodder',
    name: 'Animal Fodder',
    category: 'farming',
    outputItem: 'fodder',
    outputQty: 4,
    ingredients: [{ itemId: 'wheat', qty: 1 }],
    description: 'Feed cows, sheep, pigs, and chickens — or breed nearby pairs!',
  },
  {
    id: 'carrot_seeds',
    name: 'Carrot Tops',
    category: 'farming',
    outputItem: 'carrot_seeds',
    outputQty: 2,
    ingredients: [{ itemId: 'carrot', qty: 1 }],
    description: 'Split a harvest carrot into 2 plantable tops.',
  },

  // Phase 4 Workstations
  {
    id: 'blast_furnace',
    name: 'Blast Furnace',
    category: 'building',
    outputItem: 'blast_furnace',
    outputQty: 1,
    ingredients: [
      { itemId: 'iron_ingot', qty: 5 },
      { itemId: 'furnace', qty: 1 },
      { itemId: 'stone', qty: 3 },
    ],
    description: 'Smelts raw ores and metals at 2x speed.',
  },
  {
    id: 'smoker',
    name: 'Smoker',
    category: 'building',
    outputItem: 'smoker',
    outputQty: 1,
    ingredients: [
      { itemId: 'oak_log', qty: 4 },
      { itemId: 'furnace', qty: 1 },
    ],
    description: 'Roasts meat, fish, and potatoes at 2x speed.',
  },
  {
    id: 'anvil',
    name: 'Heavy Anvil',
    category: 'tools',
    outputItem: 'anvil',
    outputQty: 1,
    ingredients: [{ itemId: 'iron_ingot', qty: 7 }],
    description: 'Repair, combine enchanted gear, and rename items.',
  },
  {
    id: 'enchanting_table',
    name: 'Enchanting Table',
    category: 'tools',
    outputItem: 'enchanting_table',
    outputQty: 1,
    ingredients: [
      { itemId: 'obsidian', qty: 4 },
      { itemId: 'diamond', qty: 2 },
      { itemId: 'paper', qty: 3 },
    ],
    description: 'Spend XP levels & Lapis Lazuli to enchant gear.',
  },
  {
    id: 'brewing_stand',
    name: 'Brewing Stand',
    category: 'farming',
    outputItem: 'brewing_stand',
    outputQty: 1,
    ingredients: [
      { itemId: 'crystal_shard', qty: 1 },
      { itemId: 'cobblestone', qty: 3 },
    ],
    description: 'Brew Healing, Swiftness, Strength, Fire Resist & Regen potions.',
  },
  {
    id: 'cauldron',
    name: 'Iron Cauldron',
    category: 'building',
    outputItem: 'cauldron',
    outputQty: 1,
    ingredients: [{ itemId: 'iron_ingot', qty: 7 }],
    description: 'Stores water for filling bottles and buckets.',
  },
  {
    id: 'barrel',
    name: 'Storage Barrel',
    category: 'building',
    outputItem: 'barrel',
    outputQty: 1,
    ingredients: [{ itemId: 'oak_planks', qty: 7 }],
    description: 'Compact 18-slot wooden storage container.',
  },
  {
    id: 'grindstone',
    name: 'Grindstone',
    category: 'tools',
    outputItem: 'grindstone',
    outputQty: 1,
    ingredients: [
      { itemId: 'stick', qty: 2 },
      { itemId: 'stone', qty: 1 },
      { itemId: 'oak_planks', qty: 2 },
    ],
    description: 'Combine damaged gear or disenchant tools for XP.',
  },
  {
    id: 'smithing_table',
    name: 'Smithing Table',
    category: 'tools',
    outputItem: 'smithing_table',
    outputQty: 1,
    ingredients: [
      { itemId: 'iron_ingot', qty: 2 },
      { itemId: 'oak_planks', qty: 4 },
    ],
    description: 'Upgrade Diamond & Iron gear with rare alloys.',
  },
  {
    id: 'loom',
    name: 'Weaving Loom',
    category: 'building',
    outputItem: 'loom',
    outputQty: 1,
    ingredients: [
      { itemId: 'spider_silk', qty: 2 },
      { itemId: 'oak_planks', qty: 2 },
    ],
    description: 'Weave wool and silk into cloth, beds, and banners.',
  },
  {
    id: 'cartography_table',
    name: 'Cartography Table',
    category: 'tools',
    outputItem: 'cartography_table',
    outputQty: 1,
    ingredients: [
      { itemId: 'paper', qty: 2 },
      { itemId: 'oak_planks', qty: 4 },
    ],
    description: 'Chart paper maps and mark distant bastion coordinates.',
  },
  {
    id: 'stonecutter',
    name: 'Stonecutter',
    category: 'building',
    outputItem: 'stonecutter',
    outputQty: 1,
    ingredients: [
      { itemId: 'iron_ingot', qty: 1 },
      { itemId: 'stone', qty: 3 },
    ],
    description: 'Precision-cut Stone, Bricks, Sandstone, Stairs, and Deepslate.',
  },

  // Phase 4 Crops, Foods & Alchemy Basics
  {
    id: 'sugar',
    name: 'Fine Sugar',
    category: 'farming',
    outputItem: 'sugar',
    outputQty: 2,
    ingredients: [{ itemId: 'sugar_cane', qty: 1 }],
    description: 'Refine Sugar Cane stalks for pastries and Swiftness potions.',
  },
  {
    id: 'paper',
    name: 'Craft Paper',
    category: 'building',
    outputItem: 'paper',
    outputQty: 3,
    ingredients: [{ itemId: 'sugar_cane', qty: 3 }],
    description: 'Press 3 Sugar Cane stalks into sheets of paper.',
  },
  {
    id: 'pumpkin_seeds',
    name: 'Pumpkin Seeds',
    category: 'farming',
    outputItem: 'pumpkin_seeds',
    outputQty: 4,
    ingredients: [{ itemId: 'pumpkin', qty: 1 }],
    description: 'Extract 4 plantable seeds from a harvest Pumpkin.',
  },
  {
    id: 'melon_seeds',
    name: 'Melon Seeds',
    category: 'farming',
    outputItem: 'melon_seeds',
    outputQty: 1,
    ingredients: [{ itemId: 'melon_slice', qty: 1 }],
    description: 'Save seeds from a sweet Melon Slice.',
  },
  {
    id: 'pumpkin_pie',
    name: 'Pumpkin Pie',
    category: 'farming',
    outputItem: 'pumpkin_pie',
    outputQty: 1,
    ingredients: [
      { itemId: 'pumpkin', qty: 1 },
      { itemId: 'sugar', qty: 1 },
      { itemId: 'egg', qty: 1 },
    ],
    description: 'Hearty spiced pie restoring hunger & health.',
  },
  {
    id: 'beetroot_soup',
    name: 'Beetroot Soup',
    category: 'farming',
    outputItem: 'beetroot_soup',
    outputQty: 1,
    ingredients: [
      { itemId: 'beetroot', qty: 4 },
      { itemId: 'oak_planks', qty: 1 },
    ],
    description: 'Warm Crimson Beetroot stew in a carved bowl.',
  },
  {
    id: 'cookie',
    name: 'Cocoa Cookie',
    category: 'farming',
    outputItem: 'cookie',
    outputQty: 8,
    ingredients: [
      { itemId: 'wheat', qty: 2 },
      { itemId: 'cocoa_beans', qty: 1 },
    ],
    description: 'Bake 8 crisp cocoa-chip cookies.',
  },
  {
    id: 'glass_bottle',
    name: 'Glass Bottle',
    category: 'farming',
    outputItem: 'glass_bottle',
    outputQty: 3,
    ingredients: [{ itemId: 'glass', qty: 3 }],
    description: 'Blow 3 Glass Bottles for water and potion brewing.',
  },

  // Phase 4 Redstone Engineering
  {
    id: 'redstone_torch',
    name: 'Redstone Torch',
    category: 'rails',
    outputItem: 'redstone_torch',
    outputQty: 1,
    ingredients: [
      { itemId: 'redstone', qty: 1 },
      { itemId: 'stick', qty: 1 },
    ],
    description: 'Continuous Redstone power source (strength 15).',
  },
  {
    id: 'lever',
    name: 'Toggle Lever',
    category: 'rails',
    outputItem: 'lever',
    outputQty: 1,
    ingredients: [
      { itemId: 'stick', qty: 1 },
      { itemId: 'cobblestone', qty: 1 },
    ],
    description: 'Flip ON/OFF to control Redstone circuits, lamps, pistons & doors.',
  },
  {
    id: 'stone_button',
    name: 'Stone Button',
    category: 'rails',
    outputItem: 'stone_button',
    outputQty: 1,
    ingredients: [{ itemId: 'stone', qty: 1 }],
    description: 'Momentary 1.2s Redstone pulse switch.',
  },
  {
    id: 'pressure_plate',
    name: 'Pressure Plate',
    category: 'rails',
    outputItem: 'pressure_plate',
    outputQty: 1,
    ingredients: [{ itemId: 'stone', qty: 2 }],
    description: 'Triggers Redstone signal when players or mobs step on it.',
  },
  {
    id: 'redstone_lamp',
    name: 'Redstone Lamp',
    category: 'rails',
    outputItem: 'redstone_lamp',
    outputQty: 1,
    ingredients: [
      { itemId: 'redstone', qty: 4 },
      { itemId: 'glass', qty: 1 },
    ],
    description: 'Bright controllable lantern powered by Redstone.',
  },
  {
    id: 'piston',
    name: 'Mechanical Piston',
    category: 'rails',
    outputItem: 'piston',
    outputQty: 1,
    ingredients: [
      { itemId: 'oak_planks', qty: 3 },
      { itemId: 'cobblestone', qty: 4 },
      { itemId: 'iron_ingot', qty: 1 },
      { itemId: 'redstone', qty: 1 },
    ],
    description: 'Pushes adjacent blocks 1 cell forward when powered.',
  },
  {
    id: 'tnt',
    name: 'Blasting TNT',
    category: 'rails',
    outputItem: 'tnt',
    outputQty: 1,
    ingredients: [
      { itemId: 'gunpowder', qty: 5 },
      { itemId: 'sand', qty: 4 },
    ],
    description: 'Ignite directly with USE or power via Redstone for excavation.',
  },
];

// Maps any worn tool/weapon/armor item to the material & qty needed to restore full durability
export const REPAIR_COSTS_3D: Partial<Record<ItemKey, { material: ItemKey; qty: number }>> = {
  wood_pickaxe: { material: 'oak_planks', qty: 1 },
  wood_axe: { material: 'oak_planks', qty: 1 },
  wood_shovel: { material: 'oak_planks', qty: 1 },
  wood_sword: { material: 'oak_planks', qty: 1 },

  stone_pickaxe: { material: 'cobblestone', qty: 1 },
  stone_axe: { material: 'cobblestone', qty: 1 },
  stone_shovel: { material: 'cobblestone', qty: 1 },
  stone_sword: { material: 'cobblestone', qty: 1 },
  hoe: { material: 'cobblestone', qty: 1 },

  copper_pickaxe: { material: 'copper_ingot', qty: 1 },
  copper_axe: { material: 'copper_ingot', qty: 1 },
  copper_shovel: { material: 'copper_ingot', qty: 1 },
  copper_sword: { material: 'copper_ingot', qty: 1 },
  copper_hoe: { material: 'copper_ingot', qty: 1 },
  copper_helmet: { material: 'copper_ingot', qty: 1 },
  copper_chestplate: { material: 'copper_ingot', qty: 2 },
  copper_leggings: { material: 'copper_ingot', qty: 2 },
  copper_boots: { material: 'copper_ingot', qty: 1 },

  iron_pickaxe: { material: 'iron_ingot', qty: 1 },
  iron_axe: { material: 'iron_ingot', qty: 1 },
  iron_shovel: { material: 'iron_ingot', qty: 1 },
  iron_sword: { material: 'iron_ingot', qty: 1 },
  iron_hoe: { material: 'iron_ingot', qty: 1 },
  empty_bucket: { material: 'iron_ingot', qty: 1 },
  water_bucket: { material: 'iron_ingot', qty: 1 },
  lava_bucket: { material: 'iron_ingot', qty: 1 },
  shears: { material: 'iron_ingot', qty: 1 },
  shield: { material: 'iron_ingot', qty: 1 },

  gold_pickaxe: { material: 'gold_ingot', qty: 1 },
  gold_axe: { material: 'gold_ingot', qty: 1 },
  gold_shovel: { material: 'gold_ingot', qty: 1 },
  gold_sword: { material: 'gold_ingot', qty: 1 },

  diamond_pickaxe: { material: 'diamond', qty: 1 },
  diamond_axe: { material: 'diamond', qty: 1 },
  diamond_shovel: { material: 'diamond', qty: 1 },
  diamond_sword: { material: 'diamond', qty: 1 },
  diamond_hoe: { material: 'diamond', qty: 1 },

  crystal_pickaxe: { material: 'crystal_shard', qty: 1 },
  crystal_axe: { material: 'crystal_shard', qty: 1 },
  crystal_shovel: { material: 'crystal_shard', qty: 1 },
  crystal_sword: { material: 'crystal_shard', qty: 1 },

  fishing_rod: { material: 'spider_silk', qty: 1 },
  bow: { material: 'spider_silk', qty: 1 },
  leather_armor: { material: 'raw_beef', qty: 2 },
  leather_helmet: { material: 'raw_beef', qty: 1 },
  leather_chestplate: { material: 'raw_beef', qty: 2 },
  leather_leggings: { material: 'raw_beef', qty: 2 },
  leather_boots: { material: 'raw_beef', qty: 1 },

  iron_armor: { material: 'iron_ingot', qty: 2 },
  iron_helmet: { material: 'iron_ingot', qty: 1 },
  iron_chestplate: { material: 'iron_ingot', qty: 2 },
  iron_leggings: { material: 'iron_ingot', qty: 2 },
  iron_boots: { material: 'iron_ingot', qty: 1 },

  diamond_armor: { material: 'diamond', qty: 2 },
  diamond_helmet: { material: 'diamond', qty: 1 },
  diamond_chestplate: { material: 'diamond', qty: 2 },
  diamond_leggings: { material: 'diamond', qty: 2 },
  diamond_boots: { material: 'diamond', qty: 1 },
};

export const SHOP_CATALOG_3D: ItemKey[] = [
  'wheat_seeds',
  'carrot_seeds',
  'berry_seeds',
  'fodder',
  'bread',
  'carrot',
  'cooked_beef',
  'cooked_fish',
  'apple',
  'empty_bucket',
  'water_bucket',
  'shears',
  'fishing_rod',
  'oak_sapling',
  'cherry_sapling',
  'bed',
  'ladder',
  'campfire',
  'fence_gate',
  'rail_straight',
  'rail_corner',
  'rail_slope',
  'rail_powered',
  'minecart',
  'torch',
  'glass',
  'bricks',
  'copper_pickaxe',
  'copper_sword',
  'shield',
  'iron_pickaxe',
  'gold_pickaxe',
  'iron_shovel',
  'iron_sword',
  'bow',
  'arrow',
  'iron_helmet',
  'iron_chestplate',
  'iron_leggings',
  'iron_boots',
  'diamond',
  'crystal_block',
  'sugar_cane',
  'pumpkin_seeds',
  'melon_seeds',
  'beetroot_seeds',
  'potato',
  'cocoa_beans',
  'glass_bottle',
  'redstone',
];

export const SELLABLE_ITEMS_3D: ItemKey[] = [
  'wheat',
  'carrot',
  'moonberry',
  'beetroot',
  'potato',
  'baked_potato',
  'pumpkin',
  'melon_slice',
  'pumpkin_pie',
  'sugar_cane',
  'cocoa_beans',
  'apple',
  'egg',
  'milk_bucket',
  'cooked_beef',
  'raw_fish',
  'cooked_fish',
  'bread',
  'wool',
  'coal',
  'raw_copper',
  'raw_tin',
  'copper_ingot',
  'tin_ingot',
  'bronze_ingot',
  'raw_iron',
  'raw_gold',
  'iron_ingot',
  'gold_ingot',
  'redstone',
  'lapis',
  'emerald',
  'diamond',
  'crystal_shard',
  'ender_pearl',
  'gunpowder',
  'slimeball',
  'obsidian',
  'bone',
  'spider_silk',
  'arrow',
  'cobblestone',
  'oak_log',
  'birch_log',
  'cherry_log',
];

export function getRecipePatternGrid(recipe: CraftRecipe3D): (ItemKey | null)[] {
  const g: (ItemKey | null)[] = new Array(9).fill(null);
  const id = recipe.id;
  const ing0 = recipe.ingredients[0]?.itemId || null;

  if (
    id === 'planks' ||
    id === 'planks_pine' ||
    id === 'birch_planks' ||
    id === 'jungle_planks' ||
    id === 'acacia_planks' ||
    id === 'cherry_planks'
  ) {
    g[4] = ing0;
    return g;
  }
  if (id === 'sticks') {
    g[1] = 'oak_planks';
    g[4] = 'oak_planks';
    return g;
  }
  if (id === 'crafting_table') {
    g[0] = 'oak_planks';
    g[1] = 'oak_planks';
    g[3] = 'oak_planks';
    g[4] = 'oak_planks';
    return g;
  }
  if (id === 'furnace' || id === 'chest') {
    const mat = ing0;
    return [mat, mat, mat, mat, null, mat, mat, mat, mat];
  }
  if (id === 'torch') {
    g[1] = 'coal';
    g[4] = 'stick';
    return g;
  }
  if (id === 'bricks' || id === 'sandstone' || id === 'clay_block') {
    return [ing0, ing0, null, ing0, ing0, null, null, null, null];
  }
  if (id === 'fence') {
    return ['oak_planks', 'stick', 'oak_planks', 'oak_planks', 'stick', 'oak_planks', null, null, null];
  }
  if (id === 'fence_gate') {
    return ['stick', 'oak_planks', 'stick', 'stick', 'oak_planks', 'stick', null, null, null];
  }
  if (id === 'door') {
    return ['oak_planks', 'oak_planks', null, 'oak_planks', 'oak_planks', null, 'oak_planks', 'oak_planks', null];
  }
  if (id === 'bed') {
    return ['spider_silk', 'spider_silk', 'spider_silk', 'oak_planks', 'oak_planks', 'oak_planks', null, null, null];
  }
  if (id === 'wool_bed') {
    return ['wool', 'wool', 'wool', 'oak_planks', 'oak_planks', 'oak_planks', null, null, null];
  }
  if (id === 'ladder') {
    return ['stick', null, 'stick', 'stick', 'stick', 'stick', 'stick', null, 'stick'];
  }
  if (id === 'stairs') {
    return ['oak_planks', null, null, 'oak_planks', 'oak_planks', null, 'oak_planks', 'oak_planks', 'oak_planks'];
  }
  if (id === 'campfire') {
    return [null, 'stick', null, 'stick', 'coal', 'stick', 'oak_log', 'oak_log', 'oak_log'];
  }
  if (id === 'sign') {
    return ['oak_planks', 'oak_planks', null, 'oak_planks', 'oak_planks', null, null, 'stick', null];
  }
  if (id === 'food_crate') {
    return ['oak_planks', 'oak_planks', 'oak_planks', 'oak_planks', 'iron_ingot', 'oak_planks', 'oak_planks', 'oak_planks', 'oak_planks'];
  }
  if (id === 'crystal_block') {
    return ['crystal_shard', 'crystal_shard', null, 'crystal_shard', 'crystal_shard', null, null, null, null];
  }
  if (id === 'copper_block') {
    return [
      'copper_ingot',
      'copper_ingot',
      'copper_ingot',
      'copper_ingot',
      'copper_ingot',
      'copper_ingot',
      'copper_ingot',
      'copper_ingot',
      'copper_ingot',
    ];
  }
  if (id === 'bronze_ingot') {
    return ['copper_ingot', 'tin_ingot', null, null, null, null, null, null, null];
  }
  if (id === 'shield') {
    return [
      'oak_planks',
      'iron_ingot',
      'oak_planks',
      'oak_planks',
      'oak_planks',
      'oak_planks',
      null,
      'oak_planks',
      null,
    ];
  }
  if (id.endsWith('_pickaxe')) {
    const head = ing0;
    const centerLeft = id === 'crystal_pickaxe' ? ('obsidian' as ItemKey) : null;
    return [head, head, head, centerLeft, 'stick', null, null, 'stick', null];
  }
  if (id.endsWith('_axe')) {
    const head = ing0;
    const midRight = id === 'crystal_axe' ? ('obsidian' as ItemKey) : null;
    return [head, head, null, head, 'stick', midRight, null, 'stick', null];
  }
  if (id.endsWith('_shovel')) {
    const head = ing0;
    if (id === 'crystal_shovel') {
      return [null, 'crystal_shard', null, null, 'crystal_shard', null, null, 'stick', 'stick'];
    }
    return [null, head, null, null, 'stick', null, null, 'stick', null];
  }
  if (id === 'hoe' || id.endsWith('_hoe')) {
    return [ing0, ing0, null, null, 'stick', null, null, 'stick', null];
  }
  if (id === 'empty_bucket' || id === 'water_bucket') {
    return ['iron_ingot', null, 'iron_ingot', null, 'iron_ingot', null, null, null, null];
  }
  if (id === 'shears') {
    return [null, 'iron_ingot', null, 'iron_ingot', null, null, null, null, null];
  }
  if (id === 'fishing_rod') {
    return [null, null, 'stick', null, 'stick', 'spider_silk', 'stick', null, 'spider_silk'];
  }
  if (id.endsWith('_sword')) {
    const blade = ing0;
    const guard = id === 'crystal_sword' ? ('obsidian' as ItemKey) : blade;
    return [null, blade, null, null, guard, null, null, 'stick', null];
  }
  if (id === 'bow') {
    return [null, 'stick', 'spider_silk', 'stick', null, 'spider_silk', null, 'stick', 'spider_silk'];
  }
  if (id === 'arrow') {
    return [null, 'flint', null, null, 'stick', null, null, 'oak_leaves', null];
  }
  if (id.endsWith('_helmet')) {
    return [ing0, ing0, ing0, ing0, null, ing0, null, null, null];
  }
  if (id.endsWith('_chestplate')) {
    return [ing0, null, ing0, ing0, ing0, ing0, ing0, ing0, ing0];
  }
  if (id.endsWith('_leggings')) {
    return [ing0, ing0, ing0, ing0, null, ing0, ing0, null, ing0];
  }
  if (id.endsWith('_boots')) {
    return [null, null, null, ing0, null, ing0, ing0, null, ing0];
  }
  if (id === 'rail_straight' || id === 'rail_corner') {
    return ['iron_ingot', null, 'iron_ingot', 'iron_ingot', 'stick', 'iron_ingot', 'iron_ingot', null, 'iron_ingot'];
  }
  if (id === 'rail_slope') {
    return ['iron_ingot', null, null, 'oak_planks', 'iron_ingot', null, null, 'oak_planks', null];
  }
  if (id === 'rail_powered') {
    return ['gold_ingot', null, 'gold_ingot', 'gold_ingot', 'stick', 'gold_ingot', 'gold_ingot', 'crystal_shard', 'gold_ingot'];
  }
  if (id === 'minecart') {
    return [null, null, null, 'iron_ingot', null, 'iron_ingot', 'iron_ingot', 'iron_ingot', 'iron_ingot'];
  }
  if (id === 'bread') {
    return [null, null, null, 'wheat', 'wheat', 'wheat', null, null, null];
  }
  if (id === 'fodder' || id === 'carrot_seeds' || id === 'sugar' || id === 'pumpkin_seeds' || id === 'melon_seeds' || id === 'stone_button') {
    g[4] = ing0;
    return g;
  }
  if (id === 'blast_furnace') {
    return ['iron_ingot', 'iron_ingot', 'iron_ingot', 'iron_ingot', 'furnace', 'iron_ingot', 'stone', 'stone', 'stone'];
  }
  if (id === 'smoker') {
    return [null, 'oak_log', null, 'oak_log', 'furnace', 'oak_log', null, 'oak_log', null];
  }
  if (id === 'anvil') {
    return ['iron_ingot', 'iron_ingot', 'iron_ingot', null, 'iron_ingot', null, 'iron_ingot', 'iron_ingot', 'iron_ingot'];
  }
  if (id === 'enchanting_table') {
    return [null, 'paper', null, 'diamond', 'obsidian', 'diamond', 'obsidian', 'obsidian', 'obsidian'];
  }
  if (id === 'brewing_stand') {
    return [null, null, null, null, 'crystal_shard', null, 'cobblestone', 'cobblestone', 'cobblestone'];
  }
  if (id === 'cauldron') {
    return ['iron_ingot', null, 'iron_ingot', 'iron_ingot', null, 'iron_ingot', 'iron_ingot', 'iron_ingot', 'iron_ingot'];
  }
  if (id === 'barrel') {
    return ['oak_planks', 'oak_planks', 'oak_planks', 'oak_planks', null, 'oak_planks', 'oak_planks', 'oak_planks', 'oak_planks'];
  }
  if (id === 'grindstone') {
    return ['stick', 'stone', 'stick', 'oak_planks', null, 'oak_planks', null, null, null];
  }
  if (id === 'smithing_table') {
    return ['iron_ingot', 'iron_ingot', null, 'oak_planks', 'oak_planks', null, 'oak_planks', 'oak_planks', null];
  }
  if (id === 'loom') {
    return ['spider_silk', 'spider_silk', null, 'oak_planks', 'oak_planks', null, null, null, null];
  }
  if (id === 'cartography_table') {
    return ['paper', 'paper', null, 'oak_planks', 'oak_planks', null, 'oak_planks', 'oak_planks', null];
  }
  if (id === 'stonecutter') {
    return [null, 'iron_ingot', null, 'stone', 'stone', 'stone', null, null, null];
  }
  if (id === 'paper') {
    return [null, null, null, 'sugar_cane', 'sugar_cane', 'sugar_cane', null, null, null];
  }
  if (id === 'glass_bottle') {
    return [null, null, null, 'glass', null, 'glass', null, 'glass', null];
  }
  if (id === 'pumpkin_pie') {
    return ['pumpkin', 'sugar', null, 'egg', null, null, null, null, null];
  }
  if (id === 'beetroot_soup') {
    return ['beetroot', 'beetroot', 'beetroot', 'beetroot', 'oak_planks', null, null, null, null];
  }
  if (id === 'cookie') {
    return [null, null, null, 'wheat', 'cocoa_beans', 'wheat', null, null, null];
  }
  if (id === 'redstone_torch') {
    g[1] = 'redstone';
    g[4] = 'stick';
    return g;
  }
  if (id === 'lever') {
    g[1] = 'stick';
    g[4] = 'cobblestone';
    return g;
  }
  if (id === 'pressure_plate') {
    return [null, null, null, 'stone', 'stone', null, null, null, null];
  }
  if (id === 'redstone_lamp') {
    return [null, 'redstone', null, 'redstone', 'glass', 'redstone', null, 'redstone', null];
  }
  if (id === 'piston') {
    return ['oak_planks', 'oak_planks', 'oak_planks', 'cobblestone', 'iron_ingot', 'cobblestone', 'cobblestone', 'redstone', 'cobblestone'];
  }
  if (id === 'tnt') {
    return ['gunpowder', 'sand', 'gunpowder', 'sand', 'gunpowder', 'sand', 'gunpowder', 'sand', 'gunpowder'];
  }

  let cursor = 0;
  for (const ing of recipe.ingredients) {
    for (let i = 0; i < Math.min(3, ing.qty) && cursor < 9; i++) {
      g[cursor++] = ing.itemId;
    }
  }
  return g;
}

const SHAPELESS_RECIPE_IDS = new Set<string>([
  'planks',
  'planks_pine',
  'birch_planks',
  'jungle_planks',
  'acacia_planks',
  'cherry_planks',
  'bronze_ingot',
  'fodder',
  'carrot_seeds',
  'torch',
  'sugar',
  'pumpkin_seeds',
  'melon_seeds',
  'pumpkin_pie',
  'stone_button',
  'redstone_torch',
]);

function extractCompactPattern(
  grid: (ItemKey | null)[],
  size: 2 | 3
): { w: number; h: number; cells: (ItemKey | null)[] } | null {
  let minR: number = size;
  let maxR = -1;
  let minC: number = size;
  let maxC = -1;
  for (let r = 0; r < size; r++) {
    for (let c = 0; c < size; c++) {
      if (grid[r * size + c]) {
        if (r < minR) minR = r;
        if (r > maxR) maxR = r;
        if (c < minC) minC = c;
        if (c > maxC) maxC = c;
      }
    }
  }
  if (maxR < minR || maxC < minC) return null;
  const w = maxC - minC + 1;
  const h = maxR - minR + 1;
  const cells: (ItemKey | null)[] = [];
  for (let r = minR; r <= maxR; r++) {
    for (let c = minC; c <= maxC; c++) {
      cells.push(grid[r * size + c] || null);
    }
  }
  return { w, h, cells };
}

export function is2x2Recipe(recipe: CraftRecipe3D): boolean {
  if (SHAPELESS_RECIPE_IDS.has(recipe.id)) {
    const total = recipe.ingredients.reduce((acc, ing) => acc + ing.qty, 0);
    return total <= 4;
  }
  const pat = extractCompactPattern(getRecipePatternGrid(recipe), 3);
  if (!pat) return false;
  return pat.w <= 2 && pat.h <= 2;
}

export function getRecipeCompactPattern(recipe: CraftRecipe3D): (ItemKey | null)[] | null {
  const pat = extractCompactPattern(getRecipePatternGrid(recipe), 3);
  if (!pat || pat.w > 2 || pat.h > 2) return null;
  const out: (ItemKey | null)[] = [null, null, null, null];
  for (let r = 0; r < pat.h; r++) {
    for (let c = 0; c < pat.w; c++) {
      out[r * 2 + c] = pat.cells[r * pat.w + c];
    }
  }
  return out;
}

export function matchCraftingGrid(
  grid: (ItemKey | null)[],
  size: 2 | 3
): CraftRecipe3D | null {
  const inputCompact = extractCompactPattern(grid, size);
  if (!inputCompact) return null;

  // 1. Exact normalized shaped match (allows sliding pattern inside 2x2 or 3x3)
  for (const recipe of CRAFTING_RECIPES_3D) {
    if (size === 2 && !is2x2Recipe(recipe)) continue;
    const recipeCompact = extractCompactPattern(getRecipePatternGrid(recipe), 3);
    if (!recipeCompact) continue;
    if (recipeCompact.w !== inputCompact.w || recipeCompact.h !== inputCompact.h) continue;
    let same = true;
    for (let i = 0; i < recipeCompact.cells.length; i++) {
      if (recipeCompact.cells[i] !== inputCompact.cells[i]) {
        same = false;
        break;
      }
    }
    if (same) return recipe;
  }

  // 2. Shapeless multiset match (allows placing logs/bronze/torch anywhere in the grid)
  const counts = new Map<ItemKey, number>();
  for (const cell of grid) {
    if (cell) counts.set(cell, (counts.get(cell) || 0) + 1);
  }
  for (const recipe of CRAFTING_RECIPES_3D) {
    if (!SHAPELESS_RECIPE_IDS.has(recipe.id)) continue;
    if (counts.size !== recipe.ingredients.length) continue;
    let match = true;
    for (const ing of recipe.ingredients) {
      if ((counts.get(ing.itemId) || 0) !== ing.qty) {
        match = false;
        break;
      }
    }
    if (match) return recipe;
  }

  return null;
}
