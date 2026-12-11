export const CHUNK_SIZE = 16;
export const MIN_Y = -64;
export const MAX_Y = 128;
export const CHUNK_HEIGHT = MAX_Y - MIN_Y;
export const SEA_LEVEL = 18;

export enum BlockId {
  AIR = 0,
  GRASS = 1,
  DIRT = 2,
  STONE = 3,
  COBBLESTONE = 4,
  SAND = 5,
  SNOW = 6,
  ICE = 7,
  WATER = 8,
  OAK_LOG = 9,
  OAK_LEAVES = 10,
  PINE_LOG = 11,
  PINE_LEAVES = 12,
  OAK_PLANKS = 13,
  BRICKS = 14,
  GLASS = 15,
  COAL_ORE = 16,
  IRON_ORE = 17,
  GOLD_ORE = 18,
  DIAMOND_ORE = 19,
  CRYSTAL_ORE = 20,
  CRAFTING_TABLE = 21,
  FURNACE = 22,
  CHEST = 23,
  TORCH = 24,
  FARMLAND = 25,
  WHEAT_CROP = 26,
  BERRY_CROP = 27,
  FENCE = 28,
  DOOR_CLOSED = 29,
  DOOR_OPEN = 30,
  RAIL_STRAIGHT_NS = 31,
  RAIL_STRAIGHT_EW = 32,
  RAIL_CORNER_NE = 33,
  RAIL_CORNER_NW = 34,
  RAIL_CORNER_SE = 35,
  RAIL_CORNER_SW = 36,
  RAIL_SLOPE_N = 37,
  RAIL_SLOPE_S = 38,
  RAIL_POWERED_NS = 39,
  RAIL_POWERED_EW = 40,
  CRYSTAL_BLOCK = 41,
  BEDROCK = 42,
  BED = 43,
  LADDER = 44,
  CAMPFIRE = 45,
  STAIRS = 46,
  FENCE_GATE_CLOSED = 47,
  FENCE_GATE_OPEN = 48,
  SIGN = 49,
  FOOD_CRATE = 50,
  CARROT_CROP = 51,
  WHEAT_CROP_YOUNG = 52,
  CARROT_CROP_YOUNG = 53,
  SHOP_COUNTER = 54,
  GRAVEL = 55,
  OBSIDIAN = 56,
  DEEPSLATE = 57,
  COBBLED_DEEPSLATE = 58,
  COPPER_ORE = 59,
  TIN_ORE = 60,
  REDSTONE_ORE = 61,
  LAPIS_ORE = 62,
  EMERALD_ORE = 63,
  DEEPSLATE_IRON_ORE = 64,
  DEEPSLATE_GOLD_ORE = 65,
  DEEPSLATE_DIAMOND_ORE = 66,
  DEEPSLATE_REDSTONE_ORE = 67,
  DEEPSLATE_EMERALD_ORE = 68,
  COPPER_BLOCK = 69,
  LAVA = 70,
  BIRCH_LOG = 71,
  BIRCH_LEAVES = 72,
  BIRCH_PLANKS = 73,
  JUNGLE_LOG = 74,
  JUNGLE_LEAVES = 75,
  JUNGLE_PLANKS = 76,
  ACACIA_LOG = 77,
  ACACIA_LEAVES = 78,
  ACACIA_PLANKS = 79,
  CHERRY_LOG = 80,
  CHERRY_LEAVES = 81,
  CHERRY_PLANKS = 82,
  OAK_SAPLING = 83,
  PINE_SAPLING = 84,
  BIRCH_SAPLING = 85,
  CHERRY_SAPLING = 86,
  TERRACOTTA = 87,
  RED_SAND = 88,
  MOSSY_COBBLESTONE = 89,
  SANDSTONE = 90,
  CLAY = 91,
  CACTUS = 92,
  LILY_PAD = 93,
  // Phase 4: Workstations
  BLAST_FURNACE = 94,
  SMOKER = 95,
  ANVIL = 96,
  ENCHANTING_TABLE = 97,
  BREWING_STAND = 98,
  CAULDRON = 99,
  BARREL = 100,
  GRINDSTONE = 101,
  SMITHING_TABLE = 102,
  LOOM = 103,
  CARTOGRAPHY_TABLE = 104,
  STONECUTTER = 105,
  // Phase 4: Expanded Crops
  SUGAR_CANE = 106,
  PUMPKIN_CROP_YOUNG = 107,
  PUMPKIN = 108,
  MELON_CROP_YOUNG = 109,
  MELON_BLOCK = 110,
  BEETROOT_CROP_YOUNG = 111,
  BEETROOT_CROP = 112,
  POTATO_CROP_YOUNG = 113,
  POTATO_CROP = 114,
  COCOA_YOUNG = 115,
  COCOA_POD = 116,
  // Phase 4: Redstone Power & Components
  REDSTONE_WIRE = 117,
  REDSTONE_TORCH = 118,
  LEVER_OFF = 119,
  LEVER_ON = 120,
  STONE_BUTTON = 121,
  PRESSURE_PLATE = 122,
  REDSTONE_LAMP_OFF = 123,
  REDSTONE_LAMP_ON = 124,
  PISTON = 125,
  TNT = 126,
}

export type ToolCategory =
  | 'pickaxe'
  | 'axe'
  | 'shovel'
  | 'hoe'
  | 'sword'
  | 'bow'
  | 'fishing_rod'
  | 'bucket'
  | 'shield'
  | 'shears'
  | 'hand';

// 0=Hand, 1=Wood, 2=Stone, 3=Iron, 4=Gold, 5=Diamond, 6=Crystal-Obsidianite
export type ToolTier = 0 | 1 | 2 | 3 | 4 | 5 | 6;

export type BlockMaterialSound =
  | 'grass'
  | 'dirt'
  | 'wood'
  | 'stone'
  | 'metal'
  | 'crystal'
  | 'glass'
  | 'leaves';

export type ArmorSlotKind = 'helmet' | 'chest' | 'legs' | 'boots';
export type ArmorSlots = Partial<Record<ArmorSlotKind, ItemKey | null>>;

export interface CustomMarker {
  id: string;
  name: string;
  x: number;
  z: number;
  color: string;
}

export type ItemKey =
  | 'grass'
  | 'dirt'
  | 'stone'
  | 'cobblestone'
  | 'sand'
  | 'gravel'
  | 'obsidian'
  | 'deepslate'
  | 'cobbled_deepslate'
  | 'snow'
  | 'ice'
  | 'oak_log'
  | 'oak_leaves'
  | 'pine_log'
  | 'pine_leaves'
  | 'oak_planks'
  | 'bricks'
  | 'glass'
  | 'coal_ore'
  | 'copper_ore'
  | 'tin_ore'
  | 'iron_ore'
  | 'gold_ore'
  | 'redstone_ore'
  | 'lapis_ore'
  | 'emerald_ore'
  | 'diamond_ore'
  | 'crystal_ore'
  | 'copper_block'
  | 'crystal_block'
  | 'crafting_table'
  | 'furnace'
  | 'chest'
  | 'torch'
  | 'farmland'
  | 'fence'
  | 'fence_gate'
  | 'door'
  | 'bed'
  | 'ladder'
  | 'campfire'
  | 'stairs'
  | 'sign'
  | 'food_crate'
  | 'shop_counter'
  | 'rail_straight'
  | 'rail_corner'
  | 'rail_slope'
  | 'rail_powered'
  | 'minecart'
  | 'stick'
  | 'coal'
  | 'flint'
  | 'raw_copper'
  | 'raw_tin'
  | 'raw_iron'
  | 'raw_gold'
  | 'copper_ingot'
  | 'tin_ingot'
  | 'bronze_ingot'
  | 'iron_ingot'
  | 'gold_ingot'
  | 'redstone'
  | 'lapis'
  | 'emerald'
  | 'diamond'
  | 'crystal_shard'
  | 'wood_pickaxe'
  | 'stone_pickaxe'
  | 'copper_pickaxe'
  | 'iron_pickaxe'
  | 'gold_pickaxe'
  | 'diamond_pickaxe'
  | 'crystal_pickaxe'
  | 'wood_axe'
  | 'stone_axe'
  | 'copper_axe'
  | 'iron_axe'
  | 'gold_axe'
  | 'diamond_axe'
  | 'crystal_axe'
  | 'wood_shovel'
  | 'stone_shovel'
  | 'copper_shovel'
  | 'iron_shovel'
  | 'gold_shovel'
  | 'diamond_shovel'
  | 'crystal_shovel'
  | 'wood_sword'
  | 'stone_sword'
  | 'copper_sword'
  | 'iron_sword'
  | 'gold_sword'
  | 'diamond_sword'
  | 'crystal_sword'
  | 'bow'
  | 'arrow'
  | 'shield'
  | 'hoe'
  | 'copper_hoe'
  | 'iron_hoe'
  | 'diamond_hoe'
  | 'water_bucket'
  | 'fishing_rod'
  | 'leather_armor'
  | 'iron_armor'
  | 'diamond_armor'
  | 'leather_helmet'
  | 'leather_chestplate'
  | 'leather_leggings'
  | 'leather_boots'
  | 'copper_helmet'
  | 'copper_chestplate'
  | 'copper_leggings'
  | 'copper_boots'
  | 'iron_helmet'
  | 'iron_chestplate'
  | 'iron_leggings'
  | 'iron_boots'
  | 'diamond_helmet'
  | 'diamond_chestplate'
  | 'diamond_leggings'
  | 'diamond_boots'
  | 'wheat_seeds'
  | 'carrot_seeds'
  | 'berry_seeds'
  | 'wheat'
  | 'carrot'
  | 'bread'
  | 'apple'
  | 'moonberry'
  | 'raw_beef'
  | 'cooked_beef'
  | 'raw_fish'
  | 'cooked_fish'
  | 'egg'
  | 'milk_bucket'
  | 'fodder'
  | 'bone'
  | 'spider_silk'
  | 'empty_bucket'
  | 'lava_bucket'
  | 'shears'
  | 'wool'
  | 'gunpowder'
  | 'ender_pearl'
  | 'slimeball'
  | 'clay_ball'
  | 'cactus'
  | 'birch_log'
  | 'birch_leaves'
  | 'birch_planks'
  | 'jungle_log'
  | 'jungle_leaves'
  | 'jungle_planks'
  | 'acacia_log'
  | 'acacia_leaves'
  | 'acacia_planks'
  | 'cherry_log'
  | 'cherry_leaves'
  | 'cherry_planks'
  | 'oak_sapling'
  | 'pine_sapling'
  | 'birch_sapling'
  | 'cherry_sapling'
  | 'terracotta'
  | 'red_sand'
  | 'mossy_cobblestone'
  | 'sandstone'
  | 'clay'
  | 'lily_pad'
  // Phase 4 Workstations
  | 'blast_furnace'
  | 'smoker'
  | 'anvil'
  | 'enchanting_table'
  | 'brewing_stand'
  | 'cauldron'
  | 'barrel'
  | 'grindstone'
  | 'smithing_table'
  | 'loom'
  | 'cartography_table'
  | 'stonecutter'
  // Phase 4 Crops, Foods & Potions
  | 'sugar_cane'
  | 'sugar'
  | 'paper'
  | 'pumpkin_seeds'
  | 'pumpkin'
  | 'pumpkin_pie'
  | 'melon_seeds'
  | 'melon_slice'
  | 'beetroot_seeds'
  | 'beetroot'
  | 'beetroot_soup'
  | 'potato'
  | 'baked_potato'
  | 'cocoa_beans'
  | 'cookie'
  | 'glass_bottle'
  | 'water_bottle'
  | 'healing_potion'
  | 'swiftness_potion'
  | 'strength_potion'
  | 'fire_resist_potion'
  | 'regen_potion'
  // Phase 4 Redstone
  | 'redstone_torch'
  | 'lever'
  | 'stone_button'
  | 'pressure_plate'
  | 'redstone_lamp'
  | 'piston'
  | 'tnt';

export type ItemCategory =
  | 'blocks'
  | 'tools'
  | 'weapons'
  | 'armor'
  | 'rails'
  | 'farming'
  | 'food'
  | 'materials';

export type EnchantmentId =
  | 'sharpness'
  | 'efficiency'
  | 'unbreaking'
  | 'fortune'
  | 'protection'
  | 'power';

export type PotionEffectId =
  | 'healing'
  | 'swiftness'
  | 'strength'
  | 'fire_resist'
  | 'regeneration';

export interface ActivePotionEffect {
  id: PotionEffectId;
  label: string;
  remainingSec: number;
}

export interface InventorySlot {
  itemId: ItemKey;
  count: number;
  durability?: number;
  maxDurability?: number;
  enchants?: Partial<Record<EnchantmentId, number>>;
  customName?: string;
}

export type PlayerSkinId =
  | 'ranger'
  | 'farmer'
  | 'explorer'
  | 'knight'
  | 'druid'
  | 'engineer';

export interface PlayerSkinDef {
  id: PlayerSkinId;
  name: string;
  title: string;
  skinColor: string;
  hairColor: string;
  shirtColor: string;
  pantsColor: string;
  accentColor: string;
}

export type HairStyleId = 'swept' | 'spiky' | 'bob' | 'crownCut' | 'long' | 'short';
export type OutfitStyleId = 'hoodie' | 'tunic' | 'overalls' | 'jacket' | 'armor' | 'cloak';
export type AccessoryId = 'none' | 'shades' | 'crown' | 'scarf' | 'headband' | 'backpack';

export interface CharacterCustomization {
  hairStyle: HairStyleId;
  hairColor: string;
  skinTone: string;
  outfitStyle: OutfitStyleId;
  primaryColor: string;
  pantsColor: string;
  accentColor: string;
  accessory: AccessoryId;
}

export type GameMode = 'survival' | 'creative';
export type DifficultyMode = 'cozy' | 'survival' | 'hardcore';
export type WeatherMode = 'clear' | 'rain';
export type Biome3D =
  | 'village'
  | 'grassland'
  | 'forest'
  | 'birch_forest'
  | 'taiga'
  | 'jungle'
  | 'savanna'
  | 'swamp'
  | 'cherry_grove'
  | 'badlands'
  | 'mountain'
  | 'desert'
  | 'ocean';

export interface ChestData {
  key: string; // x,y,z
  slots: (InventorySlot | null)[]; // 18 slots
}

export interface FurnaceData {
  key: string; // x,y,z
  kind?: 'furnace' | 'blast_furnace' | 'smoker';
  input: InventorySlot | null;
  fuel: InventorySlot | null;
  output: InventorySlot | null;
  burnTime: number;
  maxBurnTime: number;
  smeltProgress: number;
}

export interface MinecartEntity {
  id: string;
  x: number;
  y: number;
  z: number;
  vx: number;
  vz: number;
  yaw: number;
  riderUid: string | null;
  active: boolean;
}

export type CreatureKind =
  | 'cow'
  | 'sheep'
  | 'pig'
  | 'chicken'
  | 'fish'
  | 'wolf'
  | 'fox'
  | 'stalker'
  | 'golem'
  | 'wisp'
  | 'zombie'
  | 'skeleton'
  | 'spider'
  | 'creeper'
  | 'enderman'
  | 'slime';

export interface CreatureEntity {
  id: string;
  kind: CreatureKind;
  hostile: boolean;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  yaw: number;
  hp: number;
  maxHp: number;
  hunger: number;
  hasProduce: boolean;
  isBaby?: boolean;
  growthTimer?: number;
  tamed?: boolean;
  fuseTimer?: number;
  animTime: number;
  stateTimer: number;
  attackCooldown: number;
  hitFlash: number;
  dyingTimer?: number;
  aiState?: 'idle' | 'chase' | 'attack' | 'return';
  lostSightTimer?: number;
  avoidDir?: number;
}

export interface RemotePlayer3D {
  uid: string;
  name: string;
  skinId: PlayerSkinId;
  homeSlot: number;
  x: number;
  y: number;
  z: number;
  yaw: number;
  isMoving: boolean;
  ridingCartId: string | null;
  animTime: number;
  heldItem?: ItemKey | null;
}

export interface WorldMeta {
  id: string;
  name: string;
  seed: number;
  mode: GameMode;
  difficulty: DifficultyMode;
  keepInventory: boolean;
  day: number;
  createdAt: number;
  updatedAt: number;
}

export interface SavedWorldData {
  meta: WorldMeta;
  timeOfDay: number; // 0..1
  weather: WeatherMode;
  player: {
    x: number;
    y: number;
    z: number;
    yaw: number;
    pitch: number;
    hp: number;
    maxHp: number;
    hunger: number;
    maxHunger: number;
    armor: number;
    xp: number;
    level: number;
    coins: number;
    skinId: PlayerSkinId;
    selectedHotbar: number;
    hotbar: (InventorySlot | null)[]; // 9
    backpack: (InventorySlot | null)[]; // 27
    equippedArmor: ItemKey | null;
    armorSlots?: ArmorSlots;
    offhandSlot?: InventorySlot | null;
    spawnPoint?: { x: number; y: number; z: number };
  };
  blockEdits: Record<string, number>; // "x,y,z" -> BlockId
  chests: Record<string, ChestData>;
  furnaces: Record<string, FurnaceData>;
  minecarts: MinecartEntity[];
  signs?: Record<string, string>;
  markers?: CustomMarker[];
}

export interface HudSnapshot3D {
  hp: number;
  maxHp: number;
  hunger: number;
  maxHunger: number;
  armor: number;
  xp: number;
  level: number;
  coins: number;
  day: number;
  timeOfDay: number;
  weather: WeatherMode;
  biome: Biome3D;
  mode: GameMode;
  coords: { x: number; y: number; z: number };
  yaw: number;
  selectedHotbar: number;
  hotbar: (InventorySlot | null)[];
  backpack: (InventorySlot | null)[];
  equippedArmor: ItemKey | null;
  armorSlots: ArmorSlots;
  offhandSlot?: InventorySlot | null;
  spawnPoint: { x: number; y: number; z: number };
  markers: CustomMarker[];
  ridingCartId: string | null;
  targetPrompt: string | null;
  targetActionKind:
    | 'minecart'
    | 'chest'
    | 'furnace'
    | 'blast_furnace'
    | 'smoker'
    | 'anvil'
    | 'enchanting_table'
    | 'brewing_stand'
    | 'cauldron'
    | 'barrel'
    | 'grindstone'
    | 'smithing_table'
    | 'loom'
    | 'cartography_table'
    | 'stonecutter'
    | 'crafting_table'
    | 'shop'
    | 'door'
    | 'gate'
    | 'bed'
    | 'campfire'
    | 'sign'
    | 'crop'
    | 'fishing'
    | 'animal'
    | 'food'
    | 'lever'
    | 'button'
    | 'tnt'
    | null;
  targetBlockName: string | null;
  targetToolHint: string | null;
  targetRequirementMet: boolean;
  breakProgress: number; // 0..1
  breakStage: number; // 0..5
  heldToolStatus: {
    name: string;
    durability?: number;
    maxDurability?: number;
    broken: boolean;
    tier: ToolTier;
    enchants?: Partial<Record<EnchantmentId, number>>;
  } | null;
  cameraMode: 'first' | 'third_rear' | 'third_front';
  isDead: boolean;
  creatureCount: number;
  attackCooldownPct?: number;
  bowCharge?: number;
  isBowEquipped?: boolean;
  hurtFlash?: number;
  targetCreatureName?: string | null;
  targetActionLabel?: string | null;
  fps?: number;
  avgFps?: number;
  frameMs?: number;
  activeChunks?: number;
  crouching?: boolean;
  sprinting?: boolean;
  inWater?: boolean;
  oxygen?: number;
  maxOxygen?: number;
  potionEffects?: ActivePotionEffect[];
}

export interface VoxelHudLayout {
  joystickMode: 'auto' | 'always' | 'off';
  joystickSize: number;
  joystickDeadzone: number;
  buttonScale: number;
  hudOpacity: number;
}

export interface CombatSettings {
  attackButtonSize: number;
  joystickSensitivity: number;
  autoAttack: boolean;
  aimAssist: boolean;
  vibration: boolean;
  combatVolume: number;
}

export interface VoiceSettings {
  enabled: boolean;
  micEnabled: boolean;
  speakerEnabled: boolean;
  pushToTalk: boolean;
  micSensitivity: number;
  voiceVolume: number;
  outputDeviceId: string;
  muteAll: boolean;
}

export type VoicePeerBadge = 'none' | 'speaking' | 'muted';

export type GraphicsPreset = 'low' | 'medium' | 'high' | 'ultra';

export interface VoxelSettings {
  playerName: string;
  skinId: PlayerSkinId;
  character?: CharacterCustomization;
  masterVolume: number;
  sfxVolume: number;
  musicVolume: number;
  muted: boolean;
  graphicsPreset?: GraphicsPreset;
  renderDistance: 2 | 3 | 4; // chunks radius
  shadows: boolean;
  clouds: boolean;
  weatherEffects: boolean;
  lookSensitivity: number;
  fov: number;
  hud: VoxelHudLayout;
  combat: CombatSettings;
  voice: VoiceSettings;
}

export type AppScreen3D = 'INTRO' | 'MENU' | 'PLAYING';
