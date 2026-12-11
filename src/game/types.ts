export type ScreenState = 'INTRO' | 'TAP_TO_START' | 'MENU' | 'PLAYING' | 'GAME_OVER';

export type SceneMode = 'overworld' | 'house_interior' | 'shop_interior';

export type Direction = 'down' | 'up' | 'left' | 'right';

export type BiomeId = 'village' | 'forest' | 'quarry' | 'mire' | 'plains';

export type ToolId =
  | 'sword'
  | 'hoe'
  | 'water'
  | 'scythe'
  | 'axe'
  | 'seeds'
  | 'feed'
  | 'build';

export type CropId =
  | 'wheat'
  | 'turnip'
  | 'moonberry'
  | 'sunblossom'
  | 'crystalroot'
  | 'emberchili';

export type AnimalType = 'cow' | 'goat' | 'hen';

export type MonsterType = 'slime' | 'stalker' | 'boar' | 'wisp';

export type DefenseType =
  | 'fence'
  | 'lantern'
  | 'tower'
  | 'wood_wall'
  | 'stone_wall'
  | 'wood_floor'
  | 'torch';

export type ItemId =
  | 'seed_wheat'
  | 'seed_turnip'
  | 'seed_moonberry'
  | 'seed_sunblossom'
  | 'seed_crystalroot'
  | 'seed_emberchili'
  | 'crop_wheat'
  | 'crop_turnip'
  | 'crop_moonberry'
  | 'crop_sunblossom'
  | 'crop_crystalroot'
  | 'crop_emberchili'
  | 'prod_milk'
  | 'prod_goatmilk'
  | 'prod_egg'
  | 'fodder'
  | 'wood'
  | 'stone'
  | 'iron_ore'
  | 'coal'
  | 'crystal_shard'
  | 'shadow_essence'
  | 'monster_fang'
  | 'potion'
  | 'cooked_bread'
  | 'cooked_omelet'
  | 'cooked_cheese';

export interface CropDef {
  id: CropId;
  seedId: ItemId;
  harvestId: ItemId;
  name: string;
  rarity: 'Common' | 'Uncommon' | 'Rare' | 'Mythic';
  growTime: number;
  seedPrice: number;
  sellPrice: number;
  healHp: number;
  healStamina: number;
  yieldMin: number;
  yieldMax: number;
  glowColor?: string;
  description: string;
}

export interface AnimalDef {
  type: AnimalType;
  name: string;
  buyPrice: number;
  produceId: ItemId;
  produceName: string;
  produceInterval: number;
  hungerDuration: number;
}

export interface ItemDef {
  id: ItemId;
  name: string;
  category: 'seed' | 'crop' | 'produce' | 'resource' | 'monster' | 'consumable';
  buyPrice?: number;
  sellPrice: number;
  healHp?: number;
  healStamina?: number;
  buffAttack?: number;
  description: string;
  color: string;
}

export interface CraftRecipe {
  id: string;
  outputItem?: ItemId;
  outputQty?: number;
  name: string;
  category: 'cooking' | 'gear' | 'materials';
  ingredients: { itemId: ItemId; qty: number }[];
  description: string;
}

export interface HudConfig {
  joystickMode: 'auto' | 'always' | 'off';
  joystickSide: 'left' | 'right';
  joystickSize: number; // 80 - 150
  actionScale: number; // 0.8 - 1.4
  hudOpacity: number; // 0.35 - 1.0
  hotbarDock: 'auto' | 'top' | 'bottom';
  joystickOffset: { x: number; y: number };
  actionsOffset: { x: number; y: number };
  hotbarOffset: { x: number; y: number };
  compactHud: boolean;
}

export interface GameSettings {
  playerName: string;
  masterVolume: number;
  sfxVolume: number;
  musicVolume: number;
  muted: boolean;
  difficulty: 'cozy' | 'survival' | 'hardcore';
  showMinimap: boolean;
  showFloatingText: boolean;
  showHints: boolean;
  hud: HudConfig;
}

export interface TilePlot {
  tx: number;
  ty: number;
  tilled: boolean;
  watered: boolean;
  cropId: CropId | null;
  growth: number;
  damagedFlash: number;
}

export interface WorldResource {
  id: string;
  kind: 'tree' | 'pine' | 'rock' | 'bush' | 'iron' | 'coal' | 'crystal' | 'chest';
  x: number;
  y: number;
  hp: number;
  maxHp: number;
  hitFlash: number;
  respawnTimer: number;
}

export interface AnimalEntity {
  id: string;
  type: AnimalType;
  name: string;
  x: number;
  y: number;
  vx: number;
  vy: number;
  dir: 'left' | 'right';
  animTimer: number;
  state: 'idle' | 'walk' | 'eat';
  stateTimer: number;
  hunger: number;
  produceProgress: number;
  hasProduce: boolean;
  heartTimer: number;
  hitFlash: number;
  stage?: 'young' | 'adult';
  ageProgress?: number;
  zone?: 'cattle' | 'poultry';
}

export interface IncubatingEgg {
  id: string;
  progress: number;
  duration: number;
}

export interface MonsterEntity {
  id: string;
  type: MonsterType;
  x: number;
  y: number;
  vx: number;
  vy: number;
  hp: number;
  maxHp: number;
  speed: number;
  damage: number;
  dir: Direction;
  animTimer: number;
  attackCooldown: number;
  hitFlash: number;
  knockVx: number;
  knockVy: number;
  targetKind: 'player' | 'crop' | 'animal' | 'defense';
}

export interface DefenseStructure {
  id: string;
  type: DefenseType;
  tx: number;
  ty: number;
  x: number;
  y: number;
  hp: number;
  maxHp: number;
  cooldown: number;
  hitFlash: number;
}

export interface Projectile {
  id: string;
  x: number;
  y: number;
  vx: number;
  vy: number;
  damage: number;
  life: number;
  color: string;
}

export interface DroppedItem {
  id: string;
  itemId: ItemId;
  count: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  bobOffset: number;
  life: number;
}

export interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  life: number;
  maxLife: number;
  gravity?: number;
}

export interface FloatingText {
  id: string;
  x: number;
  y: number;
  text: string;
  color: string;
  life: number;
  maxLife: number;
}

export interface RemotePlayer {
  id: string;
  name: string;
  x: number;
  y: number;
  dir: Direction;
  isMoving: boolean;
  animTime: number;
  actionTool: ToolId | null;
  actionTimer: number;
  swordTier: number;
  buffTimer: number;
  scarfColor: string;
  homeSlot: number;
  sceneMode: SceneMode;
}

export interface ChatMessage {
  id: string;
  sender: string;
  text: string;
  timestamp: number;
  system?: boolean;
}

export interface PublicRoomInfo {
  code: string;
  hostName: string;
  playerCount: number;
  day: number;
  difficulty: string;
}

export interface PlayerState {
  x: number;
  y: number;
  vx: number;
  vy: number;
  dir: Direction;
  hp: number;
  maxHp: number;
  stamina: number;
  maxStamina: number;
  gold: number;
  xp: number;
  level: number;
  swordTier: number;
  waterCanTier: number;
  bootsTier: number;
  water: number;
  maxWater: number;
  animTime: number;
  isMoving: boolean;
  actionTimer: number;
  actionDuration: number;
  actionTool: ToolId | null;
  invulnTimer: number;
  dodgeCooldown: number;
  buffTimer: number;
  stepSoundTimer: number;
}

export interface PetDog {
  name: string;
  x: number;
  y: number;
  vx: number;
  vy: number;
  dir: 'left' | 'right';
  animTimer: number;
  heartTimer: number;
}

export interface AmbientCritter {
  x: number;
  y: number;
  vx: number;
  vy: number;
  kind: 'butterfly' | 'firefly';
  color: string;
  phase: number;
}

export interface GameWorld {
  day: number;
  timeOfDay: number;
  isNight: boolean;
  waveNumber: number;
  monstersDefeated: number;
  cropsHarvested: number;
  animalsFed: number;
  dailyHotItem: ItemId;
  spawnTimer: number;
  sceneMode: SceneMode;
  myHomeSlot: number;
  interiorHomeSlot: number;
  interiorOwnerName: string;
  interiorRoofColor: string;
  savedOverworldPos: { x: number; y: number };
  interiorPos: { x: number; y: number };
  lastHouseChestDay: number;
  lastShrineDay: number;
  visitedBiomes: BiomeId[];
  pet: PetDog;
  ambientCritters: AmbientCritter[];
  warehouse: Record<ItemId, number>;
  incubatingEggs: IncubatingEgg[];
  player: PlayerState;
  inventory: Record<ItemId, number>;
  selectedTool: ToolId;
  selectedSeed: CropId;
  selectedDefense: DefenseType;
  selectedFood: ItemId;
  plots: Record<string, TilePlot>;
  resources: WorldResource[];
  animals: AnimalEntity[];
  monsters: MonsterEntity[];
  defenses: DefenseStructure[];
  projectiles: Projectile[];
  drops: DroppedItem[];
  particles: Particle[];
  floatingTexts: FloatingText[];
  camera: { x: number; y: number };
}

export interface HudSummary {
  day: number;
  timeOfDay: number;
  isNight: boolean;
  biome: BiomeId;
  sceneMode: SceneMode;
  hp: number;
  maxHp: number;
  stamina: number;
  maxStamina: number;
  gold: number;
  level: number;
  xp: number;
  water: number;
  maxWater: number;
  swordTier: number;
  waterCanTier: number;
  bootsTier: number;
  selectedTool: ToolId;
  selectedSeed: CropId;
  selectedDefense: DefenseType;
  selectedFood: ItemId;
  inventory: Record<ItemId, number>;
  monsterCount: number;
  animalCount: number;
  hungryAnimals: number;
  readyProduce: number;
  dailyHotItem: ItemId;
  monstersDefeated: number;
  cropsHarvested: number;
  nearPrompt: string | null;
  nearKind:
    | 'market'
    | 'produce_market'
    | 'workshop'
    | 'warehouse'
    | 'barn'
    | 'coop'
    | 'well'
    | 'house'
    | 'animal'
    | 'crop'
    | 'chest'
    | 'bed'
    | 'stove'
    | 'home_chest'
    | 'shop_counter'
    | 'exit_door'
    | 'pet'
    | 'shrine'
    | null;
}
