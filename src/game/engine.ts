import { soundEngine } from './audio';
import {
  ANIMALS,
  BARN_TILE,
  BIOME_NAMES,
  CATTLE_PEN_BOUNDS,
  COOP_TILE,
  CROPS,
  DAY_CYCLE_SECONDS,
  DEFENSE_COSTS,
  FARM_BEDS,
  FARM_BOUNDS,
  FARM_TROUGH_TILE,
  FEED_TROUGH_TILE,
  getBiomeAt,
  HOME_SLOTS,
  HOUSE_INTERIOR_SIZE,
  isTileInDesignatedFarmPlot,
  ITEMS,
  MARKET_TILE,
  PASTURE_BOUNDS,
  POULTRY_PEN_BOUNDS,
  PRODUCE_STALL_TILE,
  SELL_BONUS_CANDIDATES,
  SHOP_INTERIOR_SIZE,
  SHRINE_TILE,
  TILE_SIZE,
  VILLAGE_BOUNDS,
  VILLAGE_CENTER,
  VILLAGE_GATE_EAST,
  VILLAGE_GATE_SOUTH,
  VILLAGE_GATE_WEST,
  WAREHOUSE_TILE,
  WATER_TROUGH_TILE,
  WELL_TILE,
  WORKSHOP_TILE,
  WORLD_COLS,
  WORLD_HEIGHT,
  WORLD_ROWS,
  WORLD_WIDTH,
} from './constants';
import { drawHouseInteriorScene, drawShopInteriorScene } from './interiors';
import {
  drawAnimal,
  drawAnimalBarn,
  drawChickenCoop,
  drawCraftingWorkshop,
  drawCrop,
  drawCrystalShrine,
  drawDefense,
  drawFarmIrrigationBarrel,
  drawFarmhouse,
  drawFeedTrough,
  drawHero,
  drawMarketStall,
  drawMonster,
  drawPetDog,
  drawProduceMarketStand,
  drawResource,
  drawStorageWarehouse,
  drawVillageGatePillar,
  drawWaterTrough,
  drawWaterWell,
} from './sprites';
import {
  AmbientCritter,
  AnimalEntity,
  AnimalType,
  CropId,
  DefenseStructure,
  DefenseType,
  GameSettings,
  GameWorld,
  HudSummary,
  ItemId,
  MonsterEntity,
  MonsterType,
  RemotePlayer,
  TilePlot,
  WorldResource,
} from './types';

let uidCounter = 1;
let doorTransitionCooldown = 0;
export const makeUid = (prefix: string) => `${prefix}_${Date.now().toString(36)}_${uidCounter++}`;

export function isVillagePerimeterFenceTile(tx: number, ty: number): boolean {
  const { minTx, maxTx, minTy, maxTy } = VILLAGE_BOUNDS;
  const onNorth = ty === minTy && tx >= minTx && tx <= maxTx && !(tx >= 57 && tx <= 59);
  const onSouth =
    ty === maxTy &&
    tx >= minTx &&
    tx <= maxTx &&
    !(tx >= VILLAGE_GATE_SOUTH.minTx && tx <= VILLAGE_GATE_SOUTH.maxTx);
  const onWest =
    tx === minTx &&
    ty >= minTy &&
    ty <= maxTy &&
    !(ty >= VILLAGE_GATE_WEST.minTy && ty <= VILLAGE_GATE_WEST.maxTy);
  const onEast =
    tx === maxTx &&
    ty >= minTy &&
    ty <= maxTy &&
    !(ty >= VILLAGE_GATE_EAST.minTy && ty <= VILLAGE_GATE_EAST.maxTy);
  return onNorth || onSouth || onWest || onEast;
}

export function isPastureFenceTile(tx: number, ty: number): boolean {
  const { minTx, maxTx, minTy, maxTy } = PASTURE_BOUNDS;
  const onNorth = ty === minTy && tx >= minTx && tx <= maxTx && !(tx === 49 || tx === 50);
  const onSouth = ty === maxTy && tx >= minTx && tx <= maxTx;
  const onWest = tx === minTx && ty >= minTy && ty <= maxTy;
  const onEast = tx === maxTx && ty >= minTy && ty <= maxTy && !(ty === 49 || ty === 50);
  const onDivider = ty === 53 && tx >= minTx + 1 && tx <= maxTx - 1 && !(tx === 49 || tx === 50);
  return onNorth || onSouth || onWest || onEast || onDivider;
}

export function isFarmFenceTile(tx: number, ty: number): boolean {
  const { minTx, maxTx, minTy, maxTy } = FARM_BOUNDS;
  const onNorth = ty === minTy && tx >= minTx && tx <= maxTx && !(tx === 66 || tx === 67);
  const onSouth = ty === maxTy && tx >= minTx && tx <= maxTx;
  const onEast = tx === maxTx && ty >= minTy && ty <= maxTy;
  const onWest = tx === minTx && ty >= minTy && ty <= maxTy && !(ty === 50 || ty === 51);
  return onNorth || onSouth || onEast || onWest;
}

export interface InputState {
  moveX: number;
  moveY: number;
  sprint: boolean;
}

export interface NetActionEvent {
  type:
    | 'plot:update'
    | 'defense:place'
    | 'defense:remove'
    | 'resource:update'
    | 'animal:update'
    | 'animal:add'
    | 'monster:hit'
    | 'monster:spawn'
    | 'time:sync';
  payload: Record<string, unknown>;
}

export interface EngineCallbacks {
  onOpenMarket: (tab?: 'buy' | 'sell' | 'cattle' | 'upgrades') => void;
  onOpenCraft: () => void;
  onOpenHomestead: (tab?: 'inventory' | 'crops' | 'livestock' | 'warehouse') => void;
  onGameOver: () => void;
  onToast: (msg: string, tone?: 'info' | 'warn' | 'good') => void;
  onNetAction?: (evt: NetActionEvent) => void;
}

export function createZeroInventory(): Record<ItemId, number> {
  return {
    seed_wheat: 0,
    seed_turnip: 0,
    seed_moonberry: 0,
    seed_sunblossom: 0,
    seed_crystalroot: 0,
    seed_emberchili: 0,
    crop_wheat: 0,
    crop_turnip: 0,
    crop_moonberry: 0,
    crop_sunblossom: 0,
    crop_crystalroot: 0,
    crop_emberchili: 0,
    prod_milk: 0,
    prod_goatmilk: 0,
    prod_egg: 0,
    fodder: 0,
    wood: 0,
    stone: 0,
    iron_ore: 0,
    coal: 0,
    crystal_shard: 0,
    shadow_essence: 0,
    monster_fang: 0,
    potion: 0,
    cooked_bread: 0,
    cooked_omelet: 0,
    cooked_cheese: 0,
  };
}

function emptyInventory(): Record<ItemId, number> {
  return {
    ...createZeroInventory(),
    seed_wheat: 8,
    seed_turnip: 5,
    seed_moonberry: 2,
    crop_wheat: 3,
    crop_turnip: 2,
    fodder: 10,
    wood: 18,
    stone: 10,
    coal: 2,
    potion: 1,
    cooked_bread: 1,
  };
}

export function createInitialWorld(): GameWorld {
  const plots: Record<string, TilePlot> = {};
  for (const bed of FARM_BEDS) {
    for (let ty = bed.minTy; ty <= bed.maxTy; ty++) {
      for (let tx = bed.minTx; tx <= bed.maxTx; tx++) {
        const key = `${tx},${ty}`;
        let cropId: CropId | null = null;
        let growth = 0;
        if (bed.id === 'veg_west_north' && ty <= bed.minTy + 1) {
          cropId = 'wheat';
          growth = ty === bed.minTy ? 0.82 : 0.45;
        } else if (bed.id === 'veg_east_north' && tx <= bed.minTx + 2 && ty <= bed.minTy + 1) {
          cropId = 'turnip';
          growth = 0.52;
        } else if (bed.id === 'orchard_west_south' && tx <= bed.minTx + 1 && ty <= bed.minTy + 1) {
          cropId = 'moonberry';
          growth = 0.4;
        }
        plots[key] = {
          tx,
          ty,
          tilled: true,
          watered: cropId !== null,
          cropId,
          growth,
          damagedFlash: 0,
        };
      }
    }
  }

  const animals: AnimalEntity[] = [
    createAnimal('cow', 'Daisy', 50 * TILE_SIZE + 16, 49 * TILE_SIZE + 16, true, 'adult'),
    createAnimal('goat', 'Pip', 53 * TILE_SIZE + 16, 51 * TILE_SIZE + 16, false, 'adult'),
    createAnimal('hen', 'Clover', 49 * TILE_SIZE + 16, 55 * TILE_SIZE + 16, true, 'adult'),
    createAnimal('hen', 'Pippa', 53 * TILE_SIZE + 16, 56 * TILE_SIZE + 16, false, 'young'),
  ];

  // Open-world biome resource generation (strictly outside planned village & roads)
  const resources: WorldResource[] = [];
  for (let ty = 4; ty < WORLD_ROWS - 4; ty += 3) {
    for (let tx = 4; tx < WORLD_COLS - 4; tx += 3) {
      const biome = getBiomeAt(tx, ty);
      if (biome === 'village') continue;
      // Keep approach roads & Twilight Shrine clearing unobstructed
      if (Math.abs(tx - 58) <= 2 && ty >= 24 && ty <= 72) continue;
      if (Math.abs(ty - 42) <= 2 && tx >= 30 && tx <= 90) continue;
      if (Math.hypot(tx - SHRINE_TILE.tx, ty - SHRINE_TILE.ty) < 4) continue;

      const hash = ((tx * 73856093) ^ (ty * 19349663)) >>> 0;
      const roll = hash % 100;
      const wx = tx * TILE_SIZE + 16 + ((hash >> 4) % 18) - 9;
      const wy = ty * TILE_SIZE + 16 + ((hash >> 8) % 18) - 9;

      if (biome === 'forest') {
        if (roll < 30) {
          resources.push({ id: `res_${tx}_${ty}`, kind: roll % 2 === 0 ? 'pine' : 'tree', x: wx, y: wy, hp: 4, maxHp: 4, hitFlash: 0, respawnTimer: 0 });
        } else if (roll < 42) {
          resources.push({ id: `res_${tx}_${ty}`, kind: 'bush', x: wx, y: wy, hp: 1, maxHp: 1, hitFlash: 0, respawnTimer: 0 });
        } else if (roll < 45) {
          resources.push({ id: `res_${tx}_${ty}`, kind: 'chest', x: wx, y: wy, hp: 1, maxHp: 1, hitFlash: 0, respawnTimer: 0 });
        }
      } else if (biome === 'quarry') {
        if (roll < 20) {
          resources.push({ id: `res_${tx}_${ty}`, kind: 'rock', x: wx, y: wy, hp: 4, maxHp: 4, hitFlash: 0, respawnTimer: 0 });
        } else if (roll < 32) {
          resources.push({ id: `res_${tx}_${ty}`, kind: 'iron', x: wx, y: wy, hp: 5, maxHp: 5, hitFlash: 0, respawnTimer: 0 });
        } else if (roll < 42) {
          resources.push({ id: `res_${tx}_${ty}`, kind: 'coal', x: wx, y: wy, hp: 3, maxHp: 3, hitFlash: 0, respawnTimer: 0 });
        } else if (roll < 46) {
          resources.push({ id: `res_${tx}_${ty}`, kind: 'crystal', x: wx, y: wy, hp: 5, maxHp: 5, hitFlash: 0, respawnTimer: 0 });
        } else if (roll === 48) {
          resources.push({ id: `res_${tx}_${ty}`, kind: 'chest', x: wx, y: wy, hp: 1, maxHp: 1, hitFlash: 0, respawnTimer: 0 });
        }
      } else if (biome === 'mire') {
        if (roll < 18) {
          resources.push({ id: `res_${tx}_${ty}`, kind: 'pine', x: wx, y: wy, hp: 4, maxHp: 4, hitFlash: 0, respawnTimer: 0 });
        } else if (roll < 28) {
          resources.push({ id: `res_${tx}_${ty}`, kind: 'crystal', x: wx, y: wy, hp: 5, maxHp: 5, hitFlash: 0, respawnTimer: 0 });
        } else if (roll < 36) {
          resources.push({ id: `res_${tx}_${ty}`, kind: 'bush', x: wx, y: wy, hp: 1, maxHp: 1, hitFlash: 0, respawnTimer: 0 });
        } else if (roll < 39) {
          resources.push({ id: `res_${tx}_${ty}`, kind: 'chest', x: wx, y: wy, hp: 1, maxHp: 1, hitFlash: 0, respawnTimer: 0 });
        }
      } else {
        if (roll < 14) {
          resources.push({ id: `res_${tx}_${ty}`, kind: 'tree', x: wx, y: wy, hp: 4, maxHp: 4, hitFlash: 0, respawnTimer: 0 });
        } else if (roll < 26) {
          resources.push({ id: `res_${tx}_${ty}`, kind: 'bush', x: wx, y: wy, hp: 1, maxHp: 1, hitFlash: 0, respawnTimer: 0 });
        } else if (roll < 32) {
          resources.push({ id: `res_${tx}_${ty}`, kind: 'rock', x: wx, y: wy, hp: 4, maxHp: 4, hitFlash: 0, respawnTimer: 0 });
        }
      }
    }
  }

  const defenses: DefenseStructure[] = [
    {
      id: 'def_init_1',
      type: 'lantern',
      tx: 56,
      ty: 39,
      x: 56 * TILE_SIZE + 16,
      y: 39 * TILE_SIZE + 16,
      hp: 120,
      maxHp: 120,
      cooldown: 0,
      hitFlash: 0,
    },
    {
      id: 'def_init_2',
      type: 'lantern',
      tx: 64,
      ty: 39,
      x: 64 * TILE_SIZE + 16,
      y: 39 * TILE_SIZE + 16,
      hp: 120,
      maxHp: 120,
      cooldown: 0,
      hitFlash: 0,
    },
    {
      id: 'def_init_3',
      type: 'lantern',
      tx: 56,
      ty: 44,
      x: 56 * TILE_SIZE + 16,
      y: 44 * TILE_SIZE + 16,
      hp: 120,
      maxHp: 120,
      cooldown: 0,
      hitFlash: 0,
    },
    {
      id: 'def_init_4',
      type: 'lantern',
      tx: 61,
      ty: 44,
      x: 61 * TILE_SIZE + 16,
      y: 44 * TILE_SIZE + 16,
      hp: 120,
      maxHp: 120,
      cooldown: 0,
      hitFlash: 0,
    },
  ];

  const critters: AmbientCritter[] = [];
  const butterflyColors = ['#fde047', '#f472b6', '#38bdf8', '#fb923c'];
  for (let i = 0; i < 24; i++) {
    critters.push({
      x: (42 + Math.random() * 35) * TILE_SIZE,
      y: (34 + Math.random() * 24) * TILE_SIZE,
      vx: (Math.random() - 0.5) * 24,
      vy: (Math.random() - 0.5) * 24,
      kind: i % 2 === 0 ? 'butterfly' : 'firefly',
      color: butterflyColors[i % butterflyColors.length],
      phase: Math.random() * Math.PI * 2,
    });
  }

  return {
    day: 1,
    timeOfDay: 0.12,
    isNight: false,
    waveNumber: 1,
    monstersDefeated: 0,
    cropsHarvested: 0,
    animalsFed: 0,
    dailyHotItem: 'crop_moonberry',
    spawnTimer: 4,
    sceneMode: 'overworld',
    myHomeSlot: 0,
    interiorHomeSlot: 0,
    interiorOwnerName: 'Sushil',
    interiorRoofColor: HOME_SLOTS[0].roofMain,
    savedOverworldPos: {
      x: HOME_SLOTS[0].tx * TILE_SIZE + 16,
      y: (HOME_SLOTS[0].ty + 1.8) * TILE_SIZE,
    },
    interiorPos: { x: HOUSE_INTERIOR_SIZE.w / 2, y: HOUSE_INTERIOR_SIZE.h - 52 },
    lastHouseChestDay: 0,
    lastShrineDay: 0,
    visitedBiomes: ['village'],
    pet: {
      name: 'Barnaby',
      x: (HOME_SLOTS[0].tx + 2) * TILE_SIZE,
      y: (HOME_SLOTS[0].ty + 2) * TILE_SIZE,
      vx: 0,
      vy: 0,
      dir: 'right',
      animTimer: 0,
      heartTimer: 0,
    },
    ambientCritters: critters,
    warehouse: createZeroInventory(),
    incubatingEggs: [],
    player: {
      x: HOME_SLOTS[0].tx * TILE_SIZE + 16,
      y: (HOME_SLOTS[0].ty + 1.8) * TILE_SIZE,
      vx: 0,
      vy: 0,
      dir: 'down',
      hp: 100,
      maxHp: 100,
      stamina: 100,
      maxStamina: 100,
      gold: 140,
      xp: 0,
      level: 1,
      swordTier: 1,
      waterCanTier: 1,
      bootsTier: 1,
      water: 12,
      maxWater: 12,
      animTime: 0,
      isMoving: false,
      actionTimer: 0,
      actionDuration: 0.24,
      actionTool: null,
      invulnTimer: 0,
      dodgeCooldown: 0,
      buffTimer: 0,
      stepSoundTimer: 0,
    },
    inventory: emptyInventory(),
    selectedTool: 'sword',
    selectedSeed: 'wheat',
    selectedDefense: 'wood_wall',
    selectedFood: 'cooked_bread',
    plots,
    resources,
    animals,
    monsters: [],
    defenses,
    projectiles: [],
    drops: [],
    particles: [],
    floatingTexts: [],
    camera: {
      x: VILLAGE_CENTER.tx * TILE_SIZE,
      y: (VILLAGE_CENTER.ty - 1) * TILE_SIZE,
    },
  };
}

export function createAnimal(
  type: AnimalType,
  name: string,
  x: number,
  y: number,
  ready = false,
  stage: 'young' | 'adult' = 'adult'
): AnimalEntity {
  return {
    id: makeUid('ani'),
    type,
    name,
    x,
    y,
    vx: 0,
    vy: 0,
    dir: Math.random() > 0.5 ? 'right' : 'left',
    animTimer: Math.random() * 5,
    state: 'idle',
    stateTimer: 1 + Math.random() * 2,
    hunger: 75,
    produceProgress: stage === 'adult' ? (ready ? 1 : 0.25) : 0,
    hasProduce: stage === 'adult' ? ready : false,
    heartTimer: 0,
    hitFlash: 0,
    stage,
    ageProgress: stage === 'adult' ? 1 : 0.12,
    zone: type === 'hen' ? 'poultry' : 'cattle',
  };
}

export function startEggIncubation(
  world: GameWorld,
  settings: GameSettings,
  callbacks: EngineCallbacks
): boolean {
  if (world.incubatingEggs.length >= 4) {
    callbacks.onToast('Coop nesting incubator is full (max 4 eggs).', 'warn');
    return false;
  }
  if ((world.inventory.prod_egg || 0) < 1) {
    callbacks.onToast('Need at least 1 Farm Egg in your pack to incubate.', 'warn');
    return false;
  }
  if (world.animals.length >= 16) {
    callbacks.onToast('Livestock Sanctuary is at capacity (max 16 animals).', 'warn');
    return false;
  }
  world.inventory.prod_egg -= 1;
  world.incubatingEggs.push({
    id: makeUid('egg'),
    progress: 0,
    duration: 45,
  });
  soundEngine.playPlant();
  addFloatingText(
    world,
    COOP_TILE.tx * TILE_SIZE + 16,
    COOP_TILE.ty * TILE_SIZE - 10,
    'Egg Incubating!',
    '#fde047',
    settings
  );
  callbacks.onToast('Placed 1 Farm Egg in the Coop Incubator (hatches in 45s).', 'good');
  return true;
}

export function transferWarehouseItem(
  world: GameWorld,
  itemId: ItemId,
  qty: number,
  toWarehouse: boolean
): number {
  const from = toWarehouse ? world.inventory : world.warehouse;
  const to = toWarehouse ? world.warehouse : world.inventory;
  const have = from[itemId] || 0;
  const amount = Math.max(0, Math.min(have, qty));
  if (amount <= 0) return 0;
  from[itemId] = have - amount;
  to[itemId] = (to[itemId] || 0) + amount;
  soundEngine.playUiClick();
  return amount;
}

function addParticleBurst(
  world: GameWorld,
  x: number,
  y: number,
  color: string,
  count = 8,
  speed = 65
) {
  for (let i = 0; i < count; i++) {
    const angle = (Math.PI * 2 * i) / count + Math.random() * 0.6;
    const mag = speed * (0.4 + Math.random() * 0.7);
    world.particles.push({
      x,
      y,
      vx: Math.cos(angle) * mag,
      vy: Math.sin(angle) * mag - 25,
      size: 2 + Math.floor(Math.random() * 3),
      color,
      life: 0.35 + Math.random() * 0.3,
      maxLife: 0.65,
      gravity: 110,
    });
  }
}

export function addFloatingText(
  world: GameWorld,
  x: number,
  y: number,
  text: string,
  color: string,
  settings?: GameSettings
) {
  if (settings && !settings.showFloatingText) return;
  world.floatingTexts.push({
    id: makeUid('ft'),
    x,
    y,
    text,
    color,
    life: 1.05,
    maxLife: 1.05,
  });
}

function gainXp(world: GameWorld, amount: number, settings: GameSettings) {
  world.player.xp += amount;
  const req = world.player.level * 100;
  if (world.player.xp >= req) {
    world.player.xp -= req;
    world.player.level += 1;
    world.player.maxHp += 15;
    world.player.hp = world.player.maxHp;
    world.player.maxStamina += 10;
    world.player.stamina = world.player.maxStamina;
    soundEngine.playDawn();
    addFloatingText(world, world.player.x, world.player.y - 30, `Level ${world.player.level}!`, '#fbbf24', settings);
    addParticleBurst(world, world.player.x, world.player.y - 10, '#fbbf24', 16, 110);
  }
}

function getFacingPoint(player: GameWorld['player'], dist = 30) {
  let dx = 0;
  let dy = 0;
  if (player.dir === 'up') dy = -1;
  if (player.dir === 'down') dy = 1;
  if (player.dir === 'left') dx = -1;
  if (player.dir === 'right') dx = 1;
  return { x: player.x + dx * dist, y: player.y + dy * dist, dx, dy };
}

function isBlockedForPlayer(world: GameWorld, nx: number, ny: number): boolean {
  if (nx < 64 || nx > WORLD_WIDTH - 64 || ny < 64 || ny > WORLD_HEIGHT - 64) return true;

  for (const slot of HOME_SLOTS) {
    const hx = slot.tx * TILE_SIZE + 16;
    const hy = slot.ty * TILE_SIZE + 16;
    const inDoorGap = Math.abs(nx - hx) < 15 && ny >= hy + 6;
    if (!inDoorGap && Math.abs(nx - hx) < 46 && ny > hy - 34 && ny < hy + 24) return true;
  }

  const mx = MARKET_TILE.tx * TILE_SIZE + 16;
  const my = MARKET_TILE.ty * TILE_SIZE + 16;
  const inShopDoor = Math.abs(nx - mx) < 16 && ny >= my + 6;
  if (!inShopDoor && Math.abs(nx - mx) < 46 && ny > my - 34 && ny < my + 24) return true;

  // Solid village buildings & fixtures
  const pmx = PRODUCE_STALL_TILE.tx * TILE_SIZE + 16;
  const pmy = PRODUCE_STALL_TILE.ty * TILE_SIZE + 16;
  if (Math.abs(nx - pmx) < 38 && ny > pmy - 24 && ny < pmy + 18) return true;

  const wkx = WORKSHOP_TILE.tx * TILE_SIZE + 16;
  const wky = WORKSHOP_TILE.ty * TILE_SIZE + 16;
  if (Math.abs(nx - wkx) < 44 && ny > wky - 32 && ny < wky + 20) return true;

  const whx = WAREHOUSE_TILE.tx * TILE_SIZE + 16;
  const why = WAREHOUSE_TILE.ty * TILE_SIZE + 16;
  if (Math.abs(nx - whx) < 44 && ny > why - 30 && ny < why + 20) return true;

  const bx = BARN_TILE.tx * TILE_SIZE + 16;
  const by = BARN_TILE.ty * TILE_SIZE + 16;
  if (Math.abs(nx - bx) < 46 && ny > by - 36 && ny < by + 24) return true;

  const cx = COOP_TILE.tx * TILE_SIZE + 16;
  const cy = COOP_TILE.ty * TILE_SIZE + 16;
  if (Math.abs(nx - cx) < 32 && ny > cy - 24 && ny < cy + 16) return true;

  const fdx = FEED_TROUGH_TILE.tx * TILE_SIZE + 16;
  const fdy = FEED_TROUGH_TILE.ty * TILE_SIZE + 16;
  if (Math.abs(nx - fdx) < 18 && Math.abs(ny - fdy) < 12) return true;

  const wtx = WATER_TROUGH_TILE.tx * TILE_SIZE + 16;
  const wty = WATER_TROUGH_TILE.ty * TILE_SIZE + 16;
  if (Math.abs(nx - wtx) < 18 && Math.abs(ny - wty) < 12) return true;

  const ftx = FARM_TROUGH_TILE.tx * TILE_SIZE + 16;
  const fty = FARM_TROUGH_TILE.ty * TILE_SIZE + 16;
  if (Math.hypot(nx - ftx, ny - fty) < 16) return true;

  const wx = WELL_TILE.tx * TILE_SIZE + 16;
  const wy = WELL_TILE.ty * TILE_SIZE + 16;
  if (Math.hypot(nx - wx, ny - wy) < 20) return true;

  const sx = SHRINE_TILE.tx * TILE_SIZE + 16;
  const sy = SHRINE_TILE.ty * TILE_SIZE + 16;
  if (Math.hypot(nx - sx, ny - sy) < 18) return true;

  // Village perimeter, pasture, and farm fences (walkable only through gates!)
  const minCheckTx = Math.floor((nx - 14) / TILE_SIZE);
  const maxCheckTx = Math.floor((nx + 14) / TILE_SIZE);
  const minCheckTy = Math.floor((ny - 14) / TILE_SIZE);
  const maxCheckTy = Math.floor((ny + 14) / TILE_SIZE);
  for (let ty = minCheckTy; ty <= maxCheckTy; ty++) {
    for (let tx = minCheckTx; tx <= maxCheckTx; tx++) {
      if (isVillagePerimeterFenceTile(tx, ty) || isPastureFenceTile(tx, ty) || isFarmFenceTile(tx, ty)) {
        const fx = tx * TILE_SIZE + 16;
        const fy = ty * TILE_SIZE + 16;
        if (Math.abs(nx - fx) < 15 && Math.abs(ny - fy) < 15) return true;
      }
    }
  }

  for (const r of world.resources) {
    if (r.hp <= 0 || r.kind === 'bush') continue;
    if (Math.hypot(nx - r.x, ny - r.y) < 16) return true;
  }

  for (const d of world.defenses) {
    if (!DEFENSE_COSTS[d.type]?.solid) continue;
    if (Math.abs(nx - d.x) < 16 && Math.abs(ny - d.y) < 16) return true;
  }

  return false;
}

export function enterHouseInterior(world: GameWorld, slotIndex: number, ownerName: string) {
  const slot = HOME_SLOTS[slotIndex % HOME_SLOTS.length] || HOME_SLOTS[0];
  const hx = slot.tx * TILE_SIZE + 16;
  const hy = slot.ty * TILE_SIZE + 16;
  world.savedOverworldPos = { x: hx, y: hy + 42 };
  world.interiorHomeSlot = slotIndex;
  world.interiorOwnerName = ownerName;
  world.interiorRoofColor = slot.roofMain;
  world.interiorPos = { x: HOUSE_INTERIOR_SIZE.w / 2, y: HOUSE_INTERIOR_SIZE.h - 46 };
  world.sceneMode = 'house_interior';
  doorTransitionCooldown = 0.75;
  soundEngine.playUiClick();
}

export function enterShopInterior(world: GameWorld) {
  const mx = MARKET_TILE.tx * TILE_SIZE + 16;
  const my = MARKET_TILE.ty * TILE_SIZE + 16;
  world.savedOverworldPos = { x: mx, y: my + 44 };
  world.interiorPos = { x: SHOP_INTERIOR_SIZE.w / 2, y: SHOP_INTERIOR_SIZE.h - 46 };
  world.sceneMode = 'shop_interior';
  doorTransitionCooldown = 0.75;
  soundEngine.playUiClick();
}

export function exitInterior(world: GameWorld) {
  world.sceneMode = 'overworld';
  world.player.x = world.savedOverworldPos.x;
  world.player.y = world.savedOverworldPos.y;
  world.player.dir = 'down';
  doorTransitionCooldown = 0.75;
  soundEngine.playUiClick();
}

export function updateWorld(
  world: GameWorld,
  input: InputState,
  dt: number,
  settings: GameSettings,
  callbacks: EngineCallbacks,
  isMultiplayerClient = false,
  remotePlayers: RemotePlayer[] = []
) {
  const clampedDt = Math.min(dt, 0.05);
  const p = world.player;
  if (doorTransitionCooldown > 0) {
    doorTransitionCooldown = Math.max(0, doorTransitionCooldown - clampedDt);
  }

  const prevNight = world.isNight;
  if (!isMultiplayerClient) {
    world.timeOfDay += clampedDt / DAY_CYCLE_SECONDS;
    if (world.timeOfDay >= 1) {
      world.timeOfDay -= 1;
      world.day += 1;
      world.waveNumber += 1;
      world.dailyHotItem =
        SELL_BONUS_CANDIDATES[(world.day - 1) % SELL_BONUS_CANDIDATES.length];
      soundEngine.playDawn();
      callbacks.onToast(`Day ${world.day} dawns! Market demand shifted.`, 'good');
    }
  }

  world.isNight = world.timeOfDay >= 0.64;
  if (!prevNight && world.isNight) {
    soundEngine.playNightWarning();
    soundEngine.setMusicMode('night');
    callbacks.onToast(`Night falls! Encroaching monsters emerge across the wilds.`, 'warn');
  } else if (prevNight && !world.isNight) {
    soundEngine.setMusicMode('day');
  }

  p.animTime += clampedDt;
  if (p.actionTimer > 0) p.actionTimer = Math.max(0, p.actionTimer - clampedDt);
  if (p.invulnTimer > 0) p.invulnTimer = Math.max(0, p.invulnTimer - clampedDt);
  if (p.dodgeCooldown > 0) p.dodgeCooldown = Math.max(0, p.dodgeCooldown - clampedDt);
  if (p.buffTimer > 0) p.buffTimer = Math.max(0, p.buffTimer - clampedDt);

  const regenRate = input.moveX === 0 && input.moveY === 0 ? 8.5 : 3.8;
  p.stamina = Math.min(p.maxStamina, p.stamina + regenRate * clampedDt);

  const mag = Math.hypot(input.moveX, input.moveY);
  if (world.sceneMode !== 'overworld') {
    const roomSize = world.sceneMode === 'house_interior' ? HOUSE_INTERIOR_SIZE : SHOP_INTERIOR_SIZE;
    if (mag > 0.08) {
      const nxDir = input.moveX / mag;
      const nyDir = input.moveY / mag;
      const spd = (138 + (p.bootsTier - 1) * 18) * Math.min(1, mag);
      const minY = world.sceneMode === 'house_interior' ? 104 : 146;
      const nextX = Math.max(24, Math.min(roomSize.w - 24, world.interiorPos.x + nxDir * spd * clampedDt));
      const nextY = Math.max(minY, Math.min(roomSize.h - 22, world.interiorPos.y + nyDir * spd * clampedDt));
      world.interiorPos.x = nextX;
      world.interiorPos.y = nextY;
      if (Math.abs(nxDir) > Math.abs(nyDir)) p.dir = nxDir < 0 ? 'left' : 'right';
      else p.dir = nyDir < 0 ? 'up' : 'down';
      p.isMoving = true;
      p.stepSoundTimer -= clampedDt;
      if (p.stepSoundTimer <= 0) {
        soundEngine.playStep();
        p.stepSoundTimer = 0.27;
      }
    } else {
      p.isMoving = false;
    }

    // Walk onto interior Exit Doormat to step outside
    if (
      doorTransitionCooldown <= 0 &&
      Math.abs(world.interiorPos.x - roomSize.w / 2) < 24 &&
      world.interiorPos.y > roomSize.h - 32
    ) {
      exitInterior(world);
    }
  } else {
    if (mag > 0.08) {
      const nxDir = input.moveX / mag;
      const nyDir = input.moveY / mag;
      const speedBase = 148 + (p.bootsTier - 1) * 24;
      const sprinting = input.sprint && p.stamina > 5;
      const speed = speedBase * (sprinting ? 1.42 : 1) * Math.min(1, mag);
      if (sprinting) p.stamina = Math.max(0, p.stamina - 10 * clampedDt);

      const nextX = p.x + nxDir * speed * clampedDt;
      const nextY = p.y + nyDir * speed * clampedDt;

      if (!isBlockedForPlayer(world, nextX, p.y)) p.x = nextX;
      if (!isBlockedForPlayer(world, p.x, nextY)) p.y = nextY;

      if (Math.abs(nxDir) > Math.abs(nyDir)) {
        p.dir = nxDir < 0 ? 'left' : 'right';
      } else {
        p.dir = nyDir < 0 ? 'up' : 'down';
      }
      p.isMoving = true;

      p.stepSoundTimer -= clampedDt * (sprinting ? 1.4 : 1);
      if (p.stepSoundTimer <= 0) {
        soundEngine.playStep();
        p.stepSoundTimer = 0.27;
      }
    } else {
      p.isMoving = false;
    }

    // Walk straight into any Cottage door or Shop door!
    if (doorTransitionCooldown <= 0) {
      for (let slotIdx = 0; slotIdx < HOME_SLOTS.length; slotIdx++) {
        const slot = HOME_SLOTS[slotIdx];
        const hx = slot.tx * TILE_SIZE + 16;
        const hy = slot.ty * TILE_SIZE + 16;
        if (Math.abs(p.x - hx) < 16 && Math.abs(p.y - (hy + 26)) < 15) {
          const slotOwner =
            slotIdx === world.myHomeSlot
              ? settings.playerName
              : remotePlayers.find((rp) => rp.homeSlot === slotIdx)?.name || `Homestead ${slotIdx + 1}`;
          enterHouseInterior(world, slotIdx, slotOwner);
          break;
        }
      }
      if (world.sceneMode === 'overworld') {
        const mx = MARKET_TILE.tx * TILE_SIZE + 16;
        const my = MARKET_TILE.ty * TILE_SIZE + 16;
        if (Math.abs(p.x - mx) < 18 && Math.abs(p.y - (my + 26)) < 15) {
          enterShopInterior(world);
        }
      }
    }
  }

  // Biome discovery celebration
  const curBiome = getBiomeAt(Math.floor(p.x / TILE_SIZE), Math.floor(p.y / TILE_SIZE));
  if (!world.visitedBiomes.includes(curBiome)) {
    world.visitedBiomes.push(curBiome);
    gainXp(world, 25, settings);
    callbacks.onToast(`Discovered ${BIOME_NAMES[curBiome]}! (+25 XP)`, 'good');
  }

  // Update friendly Homestead Pet Dog Barnaby
  if (world.pet) {
    world.pet.animTimer += clampedDt;
    if (world.pet.heartTimer > 0) world.pet.heartTimer = Math.max(0, world.pet.heartTimer - clampedDt);
    const homeSlot = HOME_SLOTS[world.myHomeSlot % HOME_SLOTS.length] || HOME_SLOTS[0];
    const targetX = homeSlot.tx * TILE_SIZE + 16 + Math.sin(world.pet.animTimer * 0.4) * 90;
    const targetY = (homeSlot.ty + 2.5) * TILE_SIZE + Math.cos(world.pet.animTimer * 0.35) * 45;
    const dx = targetX - world.pet.x;
    const dy = targetY - world.pet.y;
    const d = Math.hypot(dx, dy);
    if (d > 8) {
      world.pet.vx = (dx / d) * 34;
      world.pet.vy = (dy / d) * 34;
      world.pet.x += world.pet.vx * clampedDt;
      world.pet.y += world.pet.vy * clampedDt;
      world.pet.dir = world.pet.vx < 0 ? 'left' : 'right';
    } else {
      world.pet.vx = 0;
      world.pet.vy = 0;
    }
  }

  // Update Ambient Butterflies & Fireflies
  for (const c of world.ambientCritters) {
    c.phase += clampedDt * 2.5;
    c.x += (c.vx + Math.sin(c.phase) * 14) * clampedDt;
    c.y += (c.vy + Math.cos(c.phase * 1.3) * 12) * clampedDt;
    if (Math.hypot(c.x - p.x, c.y - p.y) > 520) {
      c.x = p.x + (Math.random() - 0.5) * 420;
      c.y = p.y + (Math.random() - 0.5) * 320;
    }
  }

  const camLerp = 1 - Math.exp(-9 * clampedDt);
  world.camera.x += (p.x - world.camera.x) * camLerp;
  world.camera.y += (p.y - world.camera.y) * camLerp;

  for (const key of Object.keys(world.plots)) {
    const plot = world.plots[key];
    if (plot.damagedFlash > 0) plot.damagedFlash = Math.max(0, plot.damagedFlash - clampedDt);
    if (plot.cropId && plot.growth < 1) {
      const def = CROPS[plot.cropId];
      const rate = plot.watered ? 1 : 0.42;
      plot.growth = Math.min(1, plot.growth + (clampedDt * rate) / def.growTime);
      if (plot.growth >= 1) plot.watered = false;
    }
  }

  for (const r of world.resources) {
    if (r.hitFlash > 0) r.hitFlash = Math.max(0, r.hitFlash - clampedDt);
    if (r.hp <= 0 && r.kind !== 'chest') {
      r.respawnTimer -= clampedDt;
      if (r.respawnTimer <= 0) r.hp = r.maxHp;
    }
  }

  // Advance chicken coop egg incubation
  for (let i = world.incubatingEggs.length - 1; i >= 0; i--) {
    const egg = world.incubatingEggs[i];
    egg.progress += clampedDt / egg.duration;
    if (egg.progress >= 1) {
      world.incubatingEggs.splice(i, 1);
      if (world.animals.length < 16) {
        const henNames = ['Pebble', 'Butter', 'Saffron', 'Feather', 'Poppy', 'Olive'];
        const chick = createAnimal(
          'hen',
          henNames[world.animals.length % henNames.length],
          (POULTRY_PEN_BOUNDS.minTx + 4 + Math.random() * 4) * TILE_SIZE,
          (POULTRY_PEN_BOUNDS.minTy + 1 + Math.random() * 2) * TILE_SIZE,
          false,
          'young'
        );
        world.animals.push(chick);
        callbacks.onNetAction?.({ type: 'animal:add', payload: { animal: chick } });
        soundEngine.playDawn();
        soundEngine.playAnimalSound('hen');
        addParticleBurst(world, chick.x, chick.y - 6, '#fde047', 12, 70);
        callbacks.onToast(`${chick.name} hatched in the Chicken Coop!`, 'good');
      }
    }
  }

  const cMinX = CATTLE_PEN_BOUNDS.minTx * TILE_SIZE + 18;
  const cMaxX = (CATTLE_PEN_BOUNDS.maxTx + 1) * TILE_SIZE - 18;
  const cMinY = CATTLE_PEN_BOUNDS.minTy * TILE_SIZE + 18;
  const cMaxY = (CATTLE_PEN_BOUNDS.maxTy + 1) * TILE_SIZE - 18;

  const hMinX = POULTRY_PEN_BOUNDS.minTx * TILE_SIZE + 18;
  const hMaxX = (POULTRY_PEN_BOUNDS.maxTx + 1) * TILE_SIZE - 18;
  const hMinY = POULTRY_PEN_BOUNDS.minTy * TILE_SIZE + 18;
  const hMaxY = (POULTRY_PEN_BOUNDS.maxTy + 1) * TILE_SIZE - 18;

  for (const a of world.animals) {
    const def = ANIMALS[a.type];
    a.animTimer += clampedDt;
    if (a.heartTimer > 0) a.heartTimer = Math.max(0, a.heartTimer - clampedDt);
    if (a.hitFlash > 0) a.hitFlash = Math.max(0, a.hitFlash - clampedDt);

    a.hunger = Math.max(0, a.hunger - (100 / def.hungerDuration) * clampedDt);

    // Young animals mature into adults over time before producing milk/eggs
    if (a.stage === 'young') {
      const growMult = a.hunger > 40 ? 1.25 : 0.65;
      a.ageProgress = (a.ageProgress || 0) + (clampedDt * growMult) / 55;
      if (a.ageProgress >= 1) {
        a.stage = 'adult';
        a.ageProgress = 1;
        a.heartTimer = 1.4;
        addFloatingText(world, a.x, a.y - 24, `${a.name} matured!`, '#4ade80', settings);
      }
    } else if (!a.hasProduce && a.hunger > 15) {
      const speedMult = a.hunger > 55 ? 1.2 : 0.7;
      a.produceProgress += (clampedDt * speedMult) / def.produceInterval;
      if (a.produceProgress >= 1) {
        a.produceProgress = 1;
        a.hasProduce = true;
      }
    }

    a.stateTimer -= clampedDt;
    if (a.stateTimer <= 0) {
      const roll = Math.random();
      if (roll < 0.45) {
        a.state = 'idle';
        a.vx = 0;
        a.vy = 0;
        a.stateTimer = 1.5 + Math.random() * 2.5;
      } else if (roll < 0.8) {
        a.state = 'walk';
        const angle = Math.random() * Math.PI * 2;
        const spd = a.type === 'hen' ? 28 : 20;
        a.vx = Math.cos(angle) * spd;
        a.vy = Math.sin(angle) * spd;
        a.dir = a.vx < 0 ? 'left' : 'right';
        a.stateTimer = 1.2 + Math.random() * 2;
      } else {
        a.state = 'eat';
        a.vx = 0;
        a.vy = 0;
        a.stateTimer = 1.4 + Math.random() * 1.4;
      }
    }

    if (a.state === 'walk') {
      const isPoultry = a.type === 'hen' || a.zone === 'poultry';
      const minX = isPoultry ? hMinX : cMinX;
      const maxX = isPoultry ? hMaxX : cMaxX;
      const minY = isPoultry ? hMinY : cMinY;
      const maxY = isPoultry ? hMaxY : cMaxY;
      let nextAx = Math.max(minX, Math.min(maxX, a.x + a.vx * clampedDt));
      let nextAy = Math.max(minY, Math.min(maxY, a.y + a.vy * clampedDt));
      // Keep out of Dairy Barn & Coop shelter footprints
      if (!isPoultry && nextAx < (BARN_TILE.tx + 2) * TILE_SIZE && nextAy < (BARN_TILE.ty + 2) * TILE_SIZE) {
        nextAx = a.x;
        nextAy = a.y;
        a.vx = -a.vx;
        a.vy = -a.vy;
      } else if (isPoultry && nextAx < (COOP_TILE.tx + 2) * TILE_SIZE && nextAy < (COOP_TILE.ty + 1.5) * TILE_SIZE) {
        nextAx = a.x;
        nextAy = a.y;
        a.vx = -a.vx;
        a.vy = -a.vy;
      }
      a.x = nextAx;
      a.y = nextAy;
    }
  }

  // Monster spawning around player's region in the open world at night (or in Twilight Mire!)
  const diffMult =
    settings.difficulty === 'cozy' ? 0.65 : settings.difficulty === 'hardcore' ? 1.45 : 1.0;
  const maxMonsters = Math.min(20, Math.round((5 + world.day * 2) * diffMult));
  const playerBiome = getBiomeAt(Math.floor(p.x / TILE_SIZE), Math.floor(p.y / TILE_SIZE));

  if (!isMultiplayerClient && (world.isNight || playerBiome === 'mire') && world.monsters.length < maxMonsters) {
    world.spawnTimer -= clampedDt;
    if (world.spawnTimer <= 0) {
      spawnNearbyMonster(world, diffMult);
      world.spawnTimer = Math.max(2.2, (5.2 - world.day * 0.22) / diffMult);
    }
  } else if (!world.isNight && playerBiome !== 'mire' && world.monsters.length > 0) {
    for (const m of world.monsters) {
      if (m.type === 'wisp') m.hp -= 4 * clampedDt;
    }
  }

  for (let i = world.defenses.length - 1; i >= 0; i--) {
    const d = world.defenses[i];
    if (d.hitFlash > 0) d.hitFlash = Math.max(0, d.hitFlash - clampedDt);
    if (d.hp <= 0) {
      addParticleBurst(world, d.x, d.y, '#92400e', 10, 80);
      world.defenses.splice(i, 1);
      continue;
    }

    if (d.type === 'tower') {
      d.cooldown -= clampedDt;
      if (d.cooldown <= 0 && world.monsters.length > 0) {
        let nearest: MonsterEntity | null = null;
        let bestDist = 250;
        for (const m of world.monsters) {
          const dist = Math.hypot(m.x - d.x, m.y - d.y);
          if (dist < bestDist) {
            bestDist = dist;
            nearest = m;
          }
        }
        if (nearest) {
          const ang = Math.atan2(nearest.y - d.y, nearest.x - d.x);
          world.projectiles.push({
            id: makeUid('proj'),
            x: d.x,
            y: d.y - 16,
            vx: Math.cos(ang) * 340,
            vy: Math.sin(ang) * 340,
            damage: 20,
            life: 1.0,
            color: '#fbbf24',
          });
          soundEngine.playArrow();
          d.cooldown = 1.25;
        }
      }
    } else if ((d.type === 'lantern' || d.type === 'torch') && world.isNight) {
      for (const m of world.monsters) {
        if (m.type === 'wisp' && Math.hypot(m.x - d.x, m.y - d.y) < 105) {
          m.hp -= 6 * clampedDt;
        }
      }
    }
  }

  for (let i = world.projectiles.length - 1; i >= 0; i--) {
    const pr = world.projectiles[i];
    pr.x += pr.vx * clampedDt;
    pr.y += pr.vy * clampedDt;
    pr.life -= clampedDt;
    let hit = false;
    for (const m of world.monsters) {
      if (Math.hypot(m.x - pr.x, m.y - pr.y) < 18) {
        damageMonster(world, m, pr.damage, pr.vx * 0.25, pr.vy * 0.25, settings, callbacks);
        hit = true;
        break;
      }
    }
    if (hit || pr.life <= 0) world.projectiles.splice(i, 1);
  }

  for (let i = world.monsters.length - 1; i >= 0; i--) {
    const m = world.monsters[i];
    m.animTimer += clampedDt;
    if (m.hitFlash > 0) m.hitFlash = Math.max(0, m.hitFlash - clampedDt);
    if (m.attackCooldown > 0) m.attackCooldown = Math.max(0, m.attackCooldown - clampedDt);

    if (m.hp <= 0) {
      handleMonsterDeath(world, m, settings);
      world.monsters.splice(i, 1);
      continue;
    }

    m.x += m.knockVx * clampedDt;
    m.y += m.knockVy * clampedDt;
    m.knockVx *= Math.exp(-9 * clampedDt);
    m.knockVy *= Math.exp(-9 * clampedDt);

    let targetX = p.x;
    let targetY = p.y;
    const distPlayer = Math.hypot(p.x - m.x, p.y - m.y);
    let targetPlot: TilePlot | null = null;

    if (distPlayer > 210) {
      let bestPlotDist = 290;
      for (const k of Object.keys(world.plots)) {
        const pl = world.plots[k];
        if (!pl.cropId) continue;
        const cx = pl.tx * TILE_SIZE + 16;
        const cy = pl.ty * TILE_SIZE + 16;
        const d = Math.hypot(cx - m.x, cy - m.y);
        if (d < bestPlotDist) {
          bestPlotDist = d;
          targetPlot = pl;
          targetX = cx;
          targetY = cy;
        }
      }
    }

    const dx = targetX - m.x;
    const dy = targetY - m.y;
    const d = Math.hypot(dx, dy) || 1;
    m.dir = Math.abs(dx) > Math.abs(dy) ? (dx < 0 ? 'left' : 'right') : dy < 0 ? 'up' : 'down';

    let blockedDef: DefenseStructure | null = null;
    for (const def of world.defenses) {
      if (!DEFENSE_COSTS[def.type]?.solid) continue;
      if (Math.hypot(def.x - m.x, def.y - m.y) < 24) {
        blockedDef = def;
        break;
      }
    }

    if (blockedDef) {
      if (m.attackCooldown <= 0) {
        blockedDef.hp -= m.damage * 0.7;
        blockedDef.hitFlash = 0.2;
        m.attackCooldown = 1.0;
        addParticleBurst(world, blockedDef.x, blockedDef.y, '#92400e', 4, 40);
      }
    } else if (d > 18) {
      m.x += (dx / d) * m.speed * clampedDt;
      m.y += (dy / d) * m.speed * clampedDt;
    } else if (targetPlot && targetPlot.cropId && distPlayer > 36) {
      if (m.attackCooldown <= 0) {
        targetPlot.growth = Math.max(0, targetPlot.growth - 0.35);
        targetPlot.damagedFlash = 0.3;
        if (targetPlot.growth <= 0.05) {
          targetPlot.cropId = null;
          targetPlot.growth = 0;
        }
        m.attackCooldown = 1.25;
        addParticleBurst(world, targetX, targetY, '#ef4444', 5, 50);
      }
    }

    if (distPlayer < 22 && p.invulnTimer <= 0 && m.attackCooldown <= 0) {
      p.hp = Math.max(0, p.hp - m.damage);
      p.invulnTimer = 0.7;
      m.attackCooldown = 1.0;
      soundEngine.playPlayerHurt();
      addFloatingText(world, p.x, p.y - 26, `-${Math.round(m.damage)}`, '#ef4444', settings);
      addParticleBurst(world, p.x, p.y - 6, '#ef4444', 8, 90);
      if (p.hp <= 0) {
        soundEngine.playGameOver();
        soundEngine.setMusicMode('none');
        callbacks.onGameOver();
        return;
      }
    }
  }

  for (let i = world.drops.length - 1; i >= 0; i--) {
    const dr = world.drops[i];
    dr.life -= clampedDt;
    dr.x += dr.vx * clampedDt;
    dr.y += dr.vy * clampedDt;
    dr.vx *= Math.exp(-7 * clampedDt);
    dr.vy *= Math.exp(-7 * clampedDt);

    const d = Math.hypot(p.x - dr.x, p.y - dr.y);
    if (d < 68) {
      dr.x += ((p.x - dr.x) / Math.max(1, d)) * 210 * clampedDt;
      dr.y += ((p.y - dr.y) / Math.max(1, d)) * 210 * clampedDt;
    }
    if (d < 20) {
      world.inventory[dr.itemId] = (world.inventory[dr.itemId] || 0) + dr.count;
      soundEngine.playPlant();
      const itemName = ITEMS[dr.itemId]?.name || dr.itemId;
      addFloatingText(world, p.x, p.y - 22, `+${dr.count} ${itemName}`, '#fde047', settings);
      world.drops.splice(i, 1);
      continue;
    }
    if (dr.life <= 0) world.drops.splice(i, 1);
  }

  for (let i = world.particles.length - 1; i >= 0; i--) {
    const pt = world.particles[i];
    pt.x += pt.vx * clampedDt;
    pt.y += pt.vy * clampedDt;
    if (pt.gravity) pt.vy += pt.gravity * clampedDt;
    pt.life -= clampedDt;
    if (pt.life <= 0) world.particles.splice(i, 1);
  }

  for (let i = world.floatingTexts.length - 1; i >= 0; i--) {
    const ft = world.floatingTexts[i];
    ft.y -= 26 * clampedDt;
    ft.life -= clampedDt;
    if (ft.life <= 0) world.floatingTexts.splice(i, 1);
  }
}

function spawnNearbyMonster(world: GameWorld, diffMult: number) {
  const angle = Math.random() * Math.PI * 2;
  const dist = 340 + Math.random() * 180;
  const x = Math.max(64, Math.min(WORLD_WIDTH - 64, world.player.x + Math.cos(angle) * dist));
  const y = Math.max(64, Math.min(WORLD_HEIGHT - 64, world.player.y + Math.sin(angle) * dist));

  const biome = getBiomeAt(Math.floor(x / TILE_SIZE), Math.floor(y / TILE_SIZE));
  const pool: MonsterType[] =
    biome === 'mire'
      ? ['stalker', 'wisp', 'slime']
      : biome === 'quarry'
        ? ['boar', 'stalker', 'slime']
        : world.day >= 3
          ? ['slime', 'stalker', 'boar', 'wisp']
          : ['slime', 'stalker'];
  const type = pool[Math.floor(Math.random() * pool.length)];

  const baseStats: Record<MonsterType, { hp: number; speed: number; dmg: number }> = {
    slime: { hp: 34, speed: 54, dmg: 9 },
    stalker: { hp: 48, speed: 76, dmg: 13 },
    boar: { hp: 76, speed: 68, dmg: 17 },
    wisp: { hp: 42, speed: 82, dmg: 14 },
  };
  const st = baseStats[type];
  const scale = (1 + (world.day - 1) * 0.14) * diffMult;

  world.monsters.push({
    id: makeUid('mon'),
    type,
    x,
    y,
    vx: 0,
    vy: 0,
    hp: Math.round(st.hp * scale),
    maxHp: Math.round(st.hp * scale),
    speed: st.speed,
    damage: Math.round(st.dmg * scale),
    dir: 'down',
    animTimer: Math.random() * 4,
    attackCooldown: 0.4,
    hitFlash: 0,
    knockVx: 0,
    knockVy: 0,
    targetKind: 'player',
  });
}

function damageMonster(
  world: GameWorld,
  m: MonsterEntity,
  dmg: number,
  kvx: number,
  kvy: number,
  settings: GameSettings,
  callbacks: EngineCallbacks
) {
  m.hp -= dmg;
  m.hitFlash = 0.16;
  m.knockVx = kvx;
  m.knockVy = kvy;
  soundEngine.playHitMonster();
  addFloatingText(world, m.x, m.y - 20, `${Math.round(dmg)}`, '#fbbf24', settings);
  addParticleBurst(world, m.x, m.y - 6, '#c084fc', 6, 80);
  callbacks.onNetAction?.({
    type: 'monster:hit',
    payload: { id: m.id, hp: m.hp },
  });
}

function handleMonsterDeath(world: GameWorld, m: MonsterEntity, settings: GameSettings) {
  soundEngine.playMonsterDie();
  world.monstersDefeated += 1;
  addParticleBurst(world, m.x, m.y - 6, '#818cf8', 14, 100);
  const goldDrop = m.type === 'boar' ? 18 : m.type === 'wisp' ? 16 : 12;
  world.player.gold += goldDrop;
  addFloatingText(world, m.x, m.y - 22, `+${goldDrop}g`, '#fbbf24', settings);
  gainXp(world, 22, settings);

  const dropItem: ItemId =
    Math.random() < 0.42
      ? 'shadow_essence'
      : Math.random() < 0.65
        ? 'monster_fang'
        : Math.random() < 0.5
          ? 'seed_moonberry'
          : 'seed_emberchili';

  world.drops.push({
    id: makeUid('drop'),
    itemId: dropItem,
    count: 1,
    x: m.x,
    y: m.y,
    vx: (Math.random() - 0.5) * 60,
    vy: -40 - Math.random() * 30,
    bobOffset: Math.random() * 4,
    life: 45,
  });
}

export function performDodge(world: GameWorld) {
  const p = world.player;
  if (p.dodgeCooldown > 0 || p.stamina < 12) return;
  p.stamina -= 12;
  p.dodgeCooldown = 0.85;
  p.invulnTimer = 0.35;
  const f = getFacingPoint(p, 52);
  if (!isBlockedForPlayer(world, f.x, f.y)) {
    p.x = f.x;
    p.y = f.y;
  }
  soundEngine.playScythe();
  addParticleBurst(world, p.x, p.y, '#e2e8f0', 7, 70);
}

// Tap/click at a world coordinate within 3 tiles OR execute facing action
export function performPrimaryAction(
  world: GameWorld,
  settings: GameSettings,
  callbacks: EngineCallbacks,
  targetWorldPos?: { x: number; y: number }
) {
  const p = world.player;
  if (world.sceneMode !== 'overworld') {
    performInteractAction(world, settings, callbacks);
    return;
  }
  if (p.actionTimer > 0) return;

  const tool = world.selectedTool;
  p.actionTool = tool;
  p.actionDuration = tool === 'sword' ? 0.22 : 0.24;
  p.actionTimer = p.actionDuration;

  let fp = getFacingPoint(p, 30);
  if (targetWorldPos) {
    const dx = targetWorldPos.x - p.x;
    const dy = targetWorldPos.y - p.y;
    const dist = Math.hypot(dx, dy);
    if (dist > 4) {
      if (Math.abs(dx) > Math.abs(dy)) p.dir = dx < 0 ? 'left' : 'right';
      else p.dir = dy < 0 ? 'up' : 'down';
    }
    const clampedDist = Math.min(84, dist);
    fp = {
      x: p.x + (dist > 1 ? (dx / dist) * clampedDist : 0),
      y: p.y + (dist > 1 ? (dy / dist) * clampedDist : 0),
      dx: dist > 1 ? dx / dist : 0,
      dy: dist > 1 ? dy / dist : 0,
    };
  }

  const tx = Math.floor(fp.x / TILE_SIZE);
  const ty = Math.floor(fp.y / TILE_SIZE);
  const plotKey = `${tx},${ty}`;

  if (tool === 'sword') {
    soundEngine.playSword();
    const baseDmg = 22 + (p.swordTier - 1) * 15 + (p.buffTimer > 0 ? 14 : 0);
    let hitAny = false;
    // Generous hitbox around facing point & player
    for (const m of world.monsters) {
      const dist = Math.hypot(m.x - fp.x, m.y - fp.y);
      if (dist < 52 || Math.hypot(m.x - p.x, m.y - p.y) < 42) {
        const ang = Math.atan2(m.y - p.y, m.x - p.x);
        damageMonster(world, m, baseDmg, Math.cos(ang) * 190, Math.sin(ang) * 190, settings, callbacks);
        hitAny = true;
      }
    }
    if (!hitAny) {
      for (const r of world.resources) {
        if (r.kind === 'bush' && r.hp > 0 && Math.hypot(r.x - fp.x, r.y - fp.y) < 34) {
          harvestBush(world, r, settings, callbacks);
          break;
        }
      }
    }
    return;
  }

  if (tool === 'hoe') {
    if (p.stamina < 2) {
      callbacks.onToast('Low stamina! Eat food to recover.', 'warn');
      return;
    }
    if (!isTileInDesignatedFarmPlot(tx, ty)) {
      callbacks.onToast('Till soil inside the designated Farm Beds (South-East)!', 'warn');
      return;
    }

    if (!world.plots[plotKey]) {
      p.stamina -= 2;
      const plot: TilePlot = {
        tx,
        ty,
        tilled: true,
        watered: false,
        cropId: null,
        growth: 0,
        damagedFlash: 0,
      };
      world.plots[plotKey] = plot;
      soundEngine.playHoe();
      addParticleBurst(world, tx * TILE_SIZE + 16, ty * TILE_SIZE + 16, '#78350f', 6, 55);
      callbacks.onNetAction?.({ type: 'plot:update', payload: { key: plotKey, plot } });
    } else {
      soundEngine.playHoe();
    }
    return;
  }

  if (tool === 'water') {
    const nearWell = Math.hypot(p.x - (WELL_TILE.tx * TILE_SIZE + 16), p.y - (WELL_TILE.ty * TILE_SIZE + 16)) < 62;
    const nearFarmBarrel = Math.hypot(p.x - (FARM_TROUGH_TILE.tx * TILE_SIZE + 16), p.y - (FARM_TROUGH_TILE.ty * TILE_SIZE + 16)) < 56;
    const nearPastureTrough = Math.hypot(p.x - (WATER_TROUGH_TILE.tx * TILE_SIZE + 16), p.y - (WATER_TROUGH_TILE.ty * TILE_SIZE + 16)) < 56;
    if (nearWell || nearFarmBarrel || nearPastureTrough) {
      p.water = p.maxWater;
      soundEngine.playWater();
      addFloatingText(world, p.x, p.y - 24, 'Can Refilled!', '#38bdf8', settings);
      return;
    }
    if (p.water <= 0) {
      callbacks.onToast('Watering can empty! Refill at the Well or Irrigation Barrel.', 'warn');
      return;
    }
    const radius = p.waterCanTier >= 2 ? 1 : 0;
    for (let dy = -radius; dy <= radius; dy++) {
      for (let dx = -radius; dx <= radius; dx++) {
        if (p.waterCanTier === 2 && Math.abs(dx) + Math.abs(dy) > 1) continue;
        const k = `${tx + dx},${ty + dy}`;
        const pl = world.plots[k];
        if (pl && pl.tilled && !pl.watered) {
          pl.watered = true;
          addParticleBurst(world, (tx + dx) * TILE_SIZE + 16, (ty + dy) * TILE_SIZE + 16, '#38bdf8', 5, 45);
          callbacks.onNetAction?.({ type: 'plot:update', payload: { key: k, plot: pl } });
        }
      }
    }
    p.water = Math.max(0, p.water - 1);
    soundEngine.playWater();
    return;
  }

  if (tool === 'seeds') {
    if (!isTileInDesignatedFarmPlot(tx, ty)) {
      callbacks.onToast('Crops can only be planted inside designated Farm Beds!', 'warn');
      return;
    }
    const seedId = CROPS[world.selectedSeed].seedId;
    if ((world.inventory[seedId] || 0) <= 0) {
      callbacks.onToast(`Out of ${CROPS[world.selectedSeed].name} seeds! Buy at Market.`, 'warn');
      return;
    }
    const pl = world.plots[plotKey];
    if (!pl || !pl.tilled) {
      callbacks.onToast('Till the soil with the Hoe (2) first!', 'info');
      return;
    }
    if (pl.cropId) {
      callbacks.onToast('A crop is already growing here.', 'info');
      return;
    }
    world.inventory[seedId] -= 1;
    pl.cropId = world.selectedSeed;
    pl.growth = 0;
    soundEngine.playPlant();
    addParticleBurst(world, tx * TILE_SIZE + 16, ty * TILE_SIZE + 16, '#4ade80', 5, 40);
    callbacks.onNetAction?.({ type: 'plot:update', payload: { key: plotKey, plot: pl } });
    return;
  }

  if (tool === 'scythe') {
    soundEngine.playScythe();
    let harvested = false;
    for (let dy = -1; dy <= 1; dy++) {
      for (let dx = -1; dx <= 1; dx++) {
        const k = `${tx + dx},${ty + dy}`;
        const pl = world.plots[k];
        if (pl && pl.cropId && pl.growth >= 1) {
          harvestCropPlot(world, pl, settings, callbacks);
          harvested = true;
        }
      }
    }
    if (!harvested) {
      const targetPlot = world.plots[plotKey];
      if (targetPlot && targetPlot.cropId && targetPlot.growth < 1) {
        callbacks.onToast(
          `${CROPS[targetPlot.cropId].name} is still growing (${Math.round(targetPlot.growth * 100)}%).`,
          'info'
        );
        return;
      }
      for (const r of world.resources) {
        if (r.kind === 'bush' && r.hp > 0 && Math.hypot(r.x - fp.x, r.y - fp.y) < 38) {
          harvestBush(world, r, settings, callbacks);
          break;
        }
      }
    }
    return;
  }

  if (tool === 'axe') {
    if (p.stamina < 3) {
      callbacks.onToast('Too tired! Eat food to restore stamina.', 'warn');
      return;
    }
    // Check player-placed blocks first (Minecraft-style breaking!)
    for (let i = world.defenses.length - 1; i >= 0; i--) {
      const def = world.defenses[i];
      if (Math.hypot(def.x - fp.x, def.y - fp.y) < 26) {
        p.stamina -= 2;
        def.hp -= 80;
        def.hitFlash = 0.15;
        soundEngine.playChop();
        addParticleBurst(world, def.x, def.y, '#92400e', 6, 65);
        if (def.hp <= 0) {
          const cost = DEFENSE_COSTS[def.type];
          if (cost.wood > 0) world.inventory.wood += Math.max(1, Math.floor(cost.wood / 2));
          if (cost.stone > 0) world.inventory.stone += Math.max(1, Math.floor(cost.stone / 2));
          world.defenses.splice(i, 1);
          callbacks.onNetAction?.({ type: 'defense:remove', payload: { id: def.id } });
          addFloatingText(world, def.x, def.y - 14, `Removed ${cost.name}`, '#fde047', settings);
        }
        return;
      }
    }

    // Check open-world resources (trees, pines, rocks, iron, coal, crystal, chests)
    for (const r of world.resources) {
      if (r.hp <= 0) continue;
      if (Math.hypot(r.x - fp.x, r.y - fp.y) < 42) {
        if (r.kind === 'chest') {
          openChest(world, r, settings, callbacks);
          return;
        }
        p.stamina -= 3;
        r.hp -= 1;
        r.hitFlash = 0.15;
        if (r.kind === 'tree' || r.kind === 'pine') {
          soundEngine.playChop();
          addParticleBurst(world, r.x, r.y - 8, '#78350f', 6, 65);
          if (r.hp <= 0) {
            r.respawnTimer = 45;
            world.inventory.wood += 4;
            addFloatingText(world, r.x, r.y - 24, '+4 Timber', '#fbbf24', settings);
            gainXp(world, 10, settings);
          }
        } else if (r.kind === 'rock') {
          soundEngine.playMine();
          addParticleBurst(world, r.x, r.y - 4, '#94a3b8', 6, 70);
          if (r.hp <= 0) {
            r.respawnTimer = 50;
            world.inventory.stone += 4;
            addFloatingText(world, r.x, r.y - 24, '+4 Stone', '#cbd5e1', settings);
            gainXp(world, 10, settings);
          }
        } else if (r.kind === 'iron') {
          soundEngine.playMine();
          addParticleBurst(world, r.x, r.y - 4, '#e2e8f0', 7, 75);
          if (r.hp <= 0) {
            r.respawnTimer = 60;
            world.inventory.iron_ore += 3;
            world.inventory.stone += 2;
            addFloatingText(world, r.x, r.y - 24, '+3 Iron Ore', '#e2e8f0', settings);
            gainXp(world, 16, settings);
          }
        } else if (r.kind === 'coal') {
          soundEngine.playMine();
          addParticleBurst(world, r.x, r.y - 4, '#334155', 6, 70);
          if (r.hp <= 0) {
            r.respawnTimer = 55;
            world.inventory.coal += 3;
            addFloatingText(world, r.x, r.y - 24, '+3 Coal', '#94a3b8', settings);
            gainXp(world, 12, settings);
          }
        } else if (r.kind === 'crystal') {
          soundEngine.playHarvest(true);
          addParticleBurst(world, r.x, r.y - 6, '#c084fc', 10, 85);
          if (r.hp <= 0) {
            r.respawnTimer = 75;
            world.inventory.crystal_shard += 2;
            addFloatingText(world, r.x, r.y - 24, '+2 Crystal Shard', '#d8b4fe', settings);
            gainXp(world, 24, settings);
          }
        } else {
          harvestBush(world, r, settings, callbacks);
        }
        callbacks.onNetAction?.({
          type: 'resource:update',
          payload: { id: r.id, hp: r.hp, respawnTimer: r.respawnTimer },
        });
        return;
      }
    }
    soundEngine.playChop();
    return;
  }

  if (tool === 'feed') {
    let nearest: AnimalEntity | null = null;
    let best = 58;
    for (const a of world.animals) {
      const d = Math.min(Math.hypot(a.x - fp.x, a.y - fp.y), Math.hypot(a.x - p.x, a.y - p.y));
      if (d < best) {
        best = d;
        nearest = a;
      }
    }
    if (!nearest) {
      callbacks.onToast('Walk near a Cow, Goat, or Hen to feed or harvest!', 'info');
      return;
    }
    interactWithAnimal(world, nearest, settings, callbacks);
    return;
  }

  if (tool === 'build') {
    const defType: DefenseType = world.selectedDefense;
    const cost = DEFENSE_COSTS[defType];
    if (
      world.inventory.wood < cost.wood ||
      world.inventory.stone < cost.stone ||
      world.inventory.coal < (cost.coal || 0) ||
      p.gold < cost.gold
    ) {
      callbacks.onToast(
        `Need ${cost.wood}W ${cost.stone}S ${cost.coal ? `${cost.coal}C ` : ''}${cost.gold ? `${cost.gold}g ` : ''}for ${cost.name}.`,
        'warn'
      );
      return;
    }
    const occupied = world.defenses.some((d) => d.tx === tx && d.ty === ty);
    if (occupied) {
      callbacks.onToast('A block is already placed on this tile.', 'info');
      return;
    }
    world.inventory.wood -= cost.wood;
    world.inventory.stone -= cost.stone;
    if (cost.coal) world.inventory.coal -= cost.coal;
    p.gold -= cost.gold;

    const structure: DefenseStructure = {
      id: makeUid('def'),
      type: defType,
      tx,
      ty,
      x: tx * TILE_SIZE + 16,
      y: ty * TILE_SIZE + 16,
      hp: cost.maxHp,
      maxHp: cost.maxHp,
      cooldown: 0,
      hitFlash: 0,
    };
    world.defenses.push(structure);
    soundEngine.playBuild();
    addParticleBurst(world, structure.x, structure.y, '#fbbf24', 10, 75);
    addFloatingText(world, structure.x, structure.y - 8, `Placed ${cost.name}`, '#4ade80', settings);
    callbacks.onNetAction?.({ type: 'defense:place', payload: { structure } });
  }
}

function openChest(
  world: GameWorld,
  r: WorldResource,
  settings: GameSettings,
  callbacks: EngineCallbacks
) {
  r.hp = 0;
  r.respawnTimer = 99999;
  const goldBonus = 45 + Math.floor(Math.random() * 55);
  world.player.gold += goldBonus;
  const rarePick: ItemId =
    Math.random() < 0.35
      ? 'seed_crystalroot'
      : Math.random() < 0.55
        ? 'seed_sunblossom'
        : 'seed_moonberry';
  world.inventory[rarePick] += 2;
  world.inventory.iron_ore += 2;
  world.inventory.potion += 1;
  soundEngine.playHarvest(true);
  soundEngine.playCoin();
  addParticleBurst(world, r.x, r.y - 6, '#fbbf24', 16, 95);
  addFloatingText(
    world,
    r.x,
    r.y - 24,
    `+${goldBonus}g +2 ${ITEMS[rarePick].name}!`,
    '#fde047',
    settings
  );
  gainXp(world, 35, settings);
  callbacks.onNetAction?.({
    type: 'resource:update',
    payload: { id: r.id, hp: 0, respawnTimer: 99999 },
  });
}

function harvestCropPlot(
  world: GameWorld,
  plot: TilePlot,
  settings: GameSettings,
  callbacks: EngineCallbacks
) {
  if (!plot.cropId) return;
  const def = CROPS[plot.cropId];
  const qty = def.yieldMin + Math.floor(Math.random() * (def.yieldMax - def.yieldMin + 1));
  world.inventory[def.harvestId] = (world.inventory[def.harvestId] || 0) + qty;
  world.cropsHarvested += 1;
  const isRare = def.rarity === 'Rare' || def.rarity === 'Mythic';
  soundEngine.playHarvest(isRare);
  addParticleBurst(
    world,
    plot.tx * TILE_SIZE + 16,
    plot.ty * TILE_SIZE + 16,
    def.glowColor || '#facc15',
    isRare ? 14 : 8,
    75
  );
  addFloatingText(
    world,
    plot.tx * TILE_SIZE + 16,
    plot.ty * TILE_SIZE,
    `+${qty} ${def.name}`,
    def.glowColor || '#fde047',
    settings
  );
  gainXp(world, isRare ? 26 : 12, settings);

  if (Math.random() < 0.35) {
    world.inventory[def.seedId] = (world.inventory[def.seedId] || 0) + 1;
  }
  plot.cropId = null;
  plot.growth = 0;
  plot.watered = false;
  callbacks.onNetAction?.({
    type: 'plot:update',
    payload: { key: `${plot.tx},${plot.ty}`, plot },
  });
}

function harvestBush(
  world: GameWorld,
  r: WorldResource,
  settings: GameSettings,
  callbacks: EngineCallbacks
) {
  r.hp = 0;
  r.respawnTimer = 35;
  world.inventory.fodder += 2;
  soundEngine.playScythe();
  addParticleBurst(world, r.x, r.y, '#4ade80', 8, 65);
  addFloatingText(world, r.x, r.y - 16, '+2 Fodder', '#a3e635', settings);
  if (Math.random() < 0.35) {
    world.inventory.seed_wheat += 1;
    addFloatingText(world, r.x, r.y - 30, '+1 Wheat Seed', '#fde047', settings);
  }
  callbacks.onNetAction?.({
    type: 'resource:update',
    payload: { id: r.id, hp: 0, respawnTimer: 35 },
  });
}

function interactWithAnimal(
  world: GameWorld,
  a: AnimalEntity,
  settings: GameSettings,
  callbacks: EngineCallbacks
) {
  const def = ANIMALS[a.type];
  if (a.hasProduce) {
    a.hasProduce = false;
    a.produceProgress = 0;
    a.heartTimer = 1.0;
    world.inventory[def.produceId] = (world.inventory[def.produceId] || 0) + 1;
    soundEngine.playAnimalSound(a.type);
    soundEngine.playHarvest(a.type !== 'hen');
    addFloatingText(world, a.x, a.y - 26, `+1 ${def.produceName}`, '#fef08a', settings);
    gainXp(world, 14, settings);
    callbacks.onNetAction?.({
      type: 'animal:update',
      payload: { id: a.id, hasProduce: false, produceProgress: 0, hunger: a.hunger },
    });
    return;
  }

  if (world.inventory.fodder > 0) {
    world.inventory.fodder -= 1;
  } else if (world.inventory.crop_wheat > 0) {
    world.inventory.crop_wheat -= 1;
  } else {
    callbacks.onToast('Need Animal Fodder or Wheat! Cut bushes or craft/buy it.', 'warn');
    return;
  }

  a.hunger = 100;
  a.produceProgress = Math.min(1, a.produceProgress + 0.45);
  if (a.produceProgress >= 1) a.hasProduce = true;
  a.heartTimer = 1.25;
  world.animalsFed += 1;
  soundEngine.playFeed();
  soundEngine.playAnimalSound(a.type);
  addFloatingText(world, a.x, a.y - 24, `Fed ${a.name}!`, '#fb7185', settings);
  gainXp(world, 8, settings);
  callbacks.onNetAction?.({
    type: 'animal:update',
    payload: { id: a.id, hasProduce: a.hasProduce, produceProgress: a.produceProgress, hunger: a.hunger },
  });
}

export function performInteractAction(
  world: GameWorld,
  settings: GameSettings,
  callbacks: EngineCallbacks,
  remotePlayers: RemotePlayer[] = []
) {
  const p = world.player;

  if (world.sceneMode === 'house_interior') {
    const { w, h } = HOUSE_INTERIOR_SIZE;
    const ix = world.interiorPos.x;
    const iy = world.interiorPos.y;
    if (Math.abs(ix - w / 2) < 32 && iy > h - 42) {
      exitInterior(world);
      return;
    }
    if (ix < 105 && iy < 175) {
      p.hp = p.maxHp;
      p.stamina = p.maxStamina;
      if (world.isNight) {
        world.timeOfDay = 0.08;
        world.day += 1;
        world.waveNumber += 1;
        world.isNight = false;
        soundEngine.setMusicMode('day');
        callbacks.onToast(`Slept soundly. Welcome to Day ${world.day}!`, 'good');
      } else {
        callbacks.onToast('Rested on your cozy bed. HP & Stamina full!', 'good');
      }
      soundEngine.playHeal();
      return;
    }
    if (ix > 345 && iy < 155) {
      soundEngine.playUiClick();
      callbacks.onOpenCraft();
      return;
    }
    if (ix > 370 && iy >= 145 && iy < 225) {
      if (world.lastHouseChestDay < world.day) {
        world.lastHouseChestDay = world.day;
        world.inventory.fodder += 3;
        world.inventory.seed_wheat += 2;
        world.inventory.wood += 4;
        p.gold += 25;
        soundEngine.playCoin();
        callbacks.onToast('Homestead Gift: +25g, +3 Fodder, +2 Seeds, +4 Wood!', 'good');
      } else {
        callbacks.onToast('Daily supply chest already claimed today. Check back tomorrow!', 'info');
      }
      return;
    }
    return;
  }

  if (world.sceneMode === 'shop_interior') {
    const { w, h } = SHOP_INTERIOR_SIZE;
    const ix = world.interiorPos.x;
    const iy = world.interiorPos.y;
    if (Math.abs(ix - w / 2) < 34 && iy > h - 42) {
      exitInterior(world);
      return;
    }
    if (Math.abs(ix - w / 2) < 110 && iy < 195) {
      soundEngine.playUiClick();
      callbacks.onOpenMarket();
      return;
    }
    return;
  }

  // Open nearby chest
  for (const r of world.resources) {
    if (r.kind === 'chest' && r.hp > 0 && Math.hypot(r.x - p.x, r.y - p.y) < 46) {
      openChest(world, r, settings, callbacks);
      return;
    }
  }

  const mx = MARKET_TILE.tx * TILE_SIZE + 16;
  const my = MARKET_TILE.ty * TILE_SIZE + 26;
  if (Math.hypot(p.x - mx, p.y - my) < 58) {
    enterShopInterior(world);
    return;
  }

  const pmx = PRODUCE_STALL_TILE.tx * TILE_SIZE + 16;
  const pmy = PRODUCE_STALL_TILE.ty * TILE_SIZE + 24;
  if (Math.hypot(p.x - pmx, p.y - pmy) < 58) {
    soundEngine.playUiClick();
    callbacks.onOpenMarket('sell');
    return;
  }

  const wkx = WORKSHOP_TILE.tx * TILE_SIZE + 16;
  const wky = WORKSHOP_TILE.ty * TILE_SIZE + 24;
  if (Math.hypot(p.x - wkx, p.y - wky) < 62) {
    soundEngine.playUiClick();
    callbacks.onOpenCraft();
    return;
  }

  const whx = WAREHOUSE_TILE.tx * TILE_SIZE + 16;
  const why = WAREHOUSE_TILE.ty * TILE_SIZE + 24;
  if (Math.hypot(p.x - whx, p.y - why) < 62) {
    soundEngine.playUiClick();
    callbacks.onOpenHomestead('warehouse');
    return;
  }

  const bx = BARN_TILE.tx * TILE_SIZE + 16;
  const by = BARN_TILE.ty * TILE_SIZE + 26;
  if (Math.hypot(p.x - bx, p.y - by) < 64) {
    soundEngine.playUiClick();
    callbacks.onOpenHomestead('livestock');
    return;
  }

  const cx = COOP_TILE.tx * TILE_SIZE + 16;
  const cy = COOP_TILE.ty * TILE_SIZE + 20;
  if (Math.hypot(p.x - cx, p.y - cy) < 54) {
    soundEngine.playUiClick();
    callbacks.onOpenHomestead('livestock');
    return;
  }

  const fdx = FEED_TROUGH_TILE.tx * TILE_SIZE + 16;
  const fdy = FEED_TROUGH_TILE.ty * TILE_SIZE + 16;
  if (Math.hypot(p.x - fdx, p.y - fdy) < 48) {
    const hungry = world.animals.filter((a) => a.hunger < 85);
    if (hungry.length === 0) {
      callbacks.onToast('All pasture animals are well-fed right now!', 'info');
      return;
    }
    const useFodder = (world.inventory.fodder || 0) > 0;
    const useWheat = !useFodder && (world.inventory.crop_wheat || 0) > 0;
    if (!useFodder && !useWheat) {
      callbacks.onToast('Need Animal Fodder or Golden Wheat to fill the feed trough.', 'warn');
      return;
    }
    if (useFodder) world.inventory.fodder -= 1;
    else world.inventory.crop_wheat -= 1;
    let count = 0;
    for (const a of hungry.slice(0, 3)) {
      a.hunger = 100;
      a.heartTimer = 1.1;
      callbacks.onNetAction?.({
        type: 'animal:update',
        payload: { id: a.id, hasProduce: a.hasProduce, produceProgress: a.produceProgress, hunger: a.hunger },
      });
      count += 1;
    }
    world.animalsFed += count;
    soundEngine.playFeed();
    addFloatingText(world, fdx, fdy - 20, `Fed ${count} Livestock!`, '#fbbf24', settings);
    return;
  }

  const wx = WELL_TILE.tx * TILE_SIZE + 16;
  const wy = WELL_TILE.ty * TILE_SIZE + 16;
  const ftx = FARM_TROUGH_TILE.tx * TILE_SIZE + 16;
  const fty = FARM_TROUGH_TILE.ty * TILE_SIZE + 16;
  const wtx = WATER_TROUGH_TILE.tx * TILE_SIZE + 16;
  const wty = WATER_TROUGH_TILE.ty * TILE_SIZE + 16;
  if (
    Math.hypot(p.x - wx, p.y - wy) < 56 ||
    Math.hypot(p.x - ftx, p.y - fty) < 48 ||
    Math.hypot(p.x - wtx, p.y - wty) < 48
  ) {
    p.water = p.maxWater;
    soundEngine.playWater();
    addFloatingText(world, p.x, p.y - 24, 'Water Refilled!', '#38bdf8', settings);
    return;
  }

  const sx = SHRINE_TILE.tx * TILE_SIZE + 16;
  const sy = SHRINE_TILE.ty * TILE_SIZE + 16;
  if (Math.hypot(p.x - sx, p.y - sy) < 52) {
    if (world.lastShrineDay < world.day) {
      world.lastShrineDay = world.day;
      p.buffTimer = 45;
      p.hp = p.maxHp;
      p.stamina = p.maxStamina;
      soundEngine.playDawn();
      addFloatingText(world, sx, sy - 28, 'Crystal Blessing! (+ATK)', '#e9d5ff', settings);
      addParticleBurst(world, sx, sy - 10, '#c084fc', 16, 110);
    } else {
      callbacks.onToast('Crystal Shrine already blessed you today!', 'info');
    }
    return;
  }

  for (let slotIdx = 0; slotIdx < HOME_SLOTS.length; slotIdx++) {
    const slot = HOME_SLOTS[slotIdx];
    const hx = slot.tx * TILE_SIZE + 16;
    const hy = slot.ty * TILE_SIZE + 34;
    if (Math.hypot(p.x - hx, p.y - hy) < 52) {
      const slotOwner =
        slotIdx === world.myHomeSlot
          ? settings.playerName
          : remotePlayers.find((rp) => rp.homeSlot === slotIdx)?.name || `Homestead ${slotIdx + 1}`;
      enterHouseInterior(world, slotIdx, slotOwner);
      return;
    }
  }

  if (world.pet && Math.hypot(world.pet.x - p.x, world.pet.y - p.y) < 42) {
    world.pet.heartTimer = 1.4;
    p.stamina = Math.min(p.maxStamina, p.stamina + 8);
    soundEngine.playFeed();
    addFloatingText(world, world.pet.x, world.pet.y - 22, `Petted ${world.pet.name}!`, '#fb7185', settings);
    return;
  }

  for (const a of world.animals) {
    if (Math.hypot(a.x - p.x, a.y - p.y) < 50) {
      interactWithAnimal(world, a, settings, callbacks);
      return;
    }
  }

  const ptx = Math.floor(p.x / TILE_SIZE);
  const pty = Math.floor(p.y / TILE_SIZE);
  for (let dy = -1; dy <= 1; dy++) {
    for (let dx = -1; dx <= 1; dx++) {
      const pl = world.plots[`${ptx + dx},${pty + dy}`];
      if (pl && pl.cropId && pl.growth >= 1) {
        harvestCropPlot(world, pl, settings, callbacks);
        return;
      }
    }
  }

  performPrimaryAction(world, settings, callbacks);
}

export function consumeSelectedFood(
  world: GameWorld,
  itemId: ItemId,
  settings: GameSettings,
  callbacks: EngineCallbacks
) {
  if ((world.inventory[itemId] || 0) <= 0) {
    callbacks.onToast('No food of that type in your pack!', 'warn');
    return;
  }
  const def = ITEMS[itemId];
  if (!def.healHp && !def.healStamina) return;

  world.inventory[itemId] -= 1;
  world.player.hp = Math.min(world.player.maxHp, world.player.hp + (def.healHp || 0));
  world.player.stamina = Math.min(
    world.player.maxStamina,
    world.player.stamina + (def.healStamina || 0)
  );
  if (def.buffAttack) {
    world.player.buffTimer = 15;
    addFloatingText(world, world.player.x, world.player.y - 36, 'Attack Boost!', '#f97316', settings);
  }
  soundEngine.playHeal();
  addParticleBurst(world, world.player.x, world.player.y - 8, '#10b981', 10, 70);
  addFloatingText(
    world,
    world.player.x,
    world.player.y - 24,
    `+${def.healHp || 0} HP`,
    '#4ade80',
    settings
  );
}

export function computeHudSummary(world: GameWorld): HudSummary {
  const p = world.player;
  const ptx = Math.floor(p.x / TILE_SIZE);
  const pty = Math.floor(p.y / TILE_SIZE);
  const biome = getBiomeAt(ptx, pty);
  let nearPrompt: string | null = null;
  let nearKind: HudSummary['nearKind'] = null;

  if (world.sceneMode === 'house_interior') {
    const { w, h } = HOUSE_INTERIOR_SIZE;
    const ix = world.interiorPos.x;
    const iy = world.interiorPos.y;
    if (Math.abs(ix - w / 2) < 32 && iy > h - 42) {
      nearPrompt = 'Exit Cottage [E]';
      nearKind = 'exit_door';
    } else if (ix < 105 && iy < 175) {
      nearPrompt = world.isNight ? 'Sleep Until Dawn [E]' : 'Rest in Cozy Bed [E]';
      nearKind = 'bed';
    } else if (ix > 345 && iy < 155) {
      nearPrompt = 'Cook & Craft at Stove [E]';
      nearKind = 'stove';
    } else if (ix > 370 && iy >= 145 && iy < 225) {
      nearPrompt = world.lastHouseChestDay < world.day ? 'Open Supply Chest [E]' : 'Supply Chest (Claimed)';
      nearKind = 'home_chest';
    }
  } else if (world.sceneMode === 'shop_interior') {
    const { w, h } = SHOP_INTERIOR_SIZE;
    const ix = world.interiorPos.x;
    const iy = world.interiorPos.y;
    if (Math.abs(ix - w / 2) < 34 && iy > h - 42) {
      nearPrompt = 'Exit Shop to Village [E]';
      nearKind = 'exit_door';
    } else if (Math.abs(ix - w / 2) < 110 && iy < 195) {
      nearPrompt = 'Buy & Sell with Eldrin [E]';
      nearKind = 'shop_counter';
    }
  } else {
    for (const r of world.resources) {
      if (r.kind === 'chest' && r.hp > 0 && Math.hypot(r.x - p.x, r.y - p.y) < 46) {
        nearPrompt = 'Open Treasure Chest [E]';
        nearKind = 'chest';
        break;
      }
    }

    const mx = MARKET_TILE.tx * TILE_SIZE + 16;
    const my = MARKET_TILE.ty * TILE_SIZE + 26;
    const pmx = PRODUCE_STALL_TILE.tx * TILE_SIZE + 16;
    const pmy = PRODUCE_STALL_TILE.ty * TILE_SIZE + 24;
    const wkx = WORKSHOP_TILE.tx * TILE_SIZE + 16;
    const wky = WORKSHOP_TILE.ty * TILE_SIZE + 24;
    const whx = WAREHOUSE_TILE.tx * TILE_SIZE + 16;
    const why = WAREHOUSE_TILE.ty * TILE_SIZE + 24;
    const bx = BARN_TILE.tx * TILE_SIZE + 16;
    const by = BARN_TILE.ty * TILE_SIZE + 26;
    const cx = COOP_TILE.tx * TILE_SIZE + 16;
    const cy = COOP_TILE.ty * TILE_SIZE + 20;
    const fdx = FEED_TROUGH_TILE.tx * TILE_SIZE + 16;
    const fdy = FEED_TROUGH_TILE.ty * TILE_SIZE + 16;
    const wx = WELL_TILE.tx * TILE_SIZE + 16;
    const wy = WELL_TILE.ty * TILE_SIZE + 16;
    const ftx = FARM_TROUGH_TILE.tx * TILE_SIZE + 16;
    const fty = FARM_TROUGH_TILE.ty * TILE_SIZE + 16;
    const wtx = WATER_TROUGH_TILE.tx * TILE_SIZE + 16;
    const wty = WATER_TROUGH_TILE.ty * TILE_SIZE + 16;
    const sx = SHRINE_TILE.tx * TILE_SIZE + 16;
    const sy = SHRINE_TILE.ty * TILE_SIZE + 16;

    if (!nearPrompt && Math.hypot(p.x - mx, p.y - my) < 58) {
      nearPrompt = 'Enter General Store [E]';
      nearKind = 'market';
    } else if (!nearPrompt && Math.hypot(p.x - pmx, p.y - pmy) < 58) {
      nearPrompt = 'Fruit & Veg Produce Market [E]';
      nearKind = 'produce_market';
    } else if (!nearPrompt && Math.hypot(p.x - wkx, p.y - wky) < 62) {
      nearPrompt = 'Open Crafting Workshop [E]';
      nearKind = 'workshop';
    } else if (!nearPrompt && Math.hypot(p.x - whx, p.y - why) < 62) {
      nearPrompt = 'Open Storage Warehouse [E]';
      nearKind = 'warehouse';
    } else if (!nearPrompt && Math.hypot(p.x - bx, p.y - by) < 64) {
      nearPrompt = 'Manage Dairy Barn & Herd [E]';
      nearKind = 'barn';
    } else if (!nearPrompt && Math.hypot(p.x - cx, p.y - cy) < 54) {
      nearPrompt = 'Coop & Egg Incubator [E]';
      nearKind = 'coop';
    } else if (!nearPrompt && Math.hypot(p.x - fdx, p.y - fdy) < 48) {
      nearPrompt = 'Fill Hay Feed Trough [E]';
      nearKind = 'animal';
    } else if (
      !nearPrompt &&
      (Math.hypot(p.x - wx, p.y - wy) < 56 ||
        Math.hypot(p.x - ftx, p.y - fty) < 48 ||
        Math.hypot(p.x - wtx, p.y - wty) < 48)
    ) {
      nearPrompt = 'Refill Watering Can [E]';
      nearKind = 'well';
    } else if (!nearPrompt && Math.hypot(p.x - sx, p.y - sy) < 52) {
      nearPrompt = 'Touch Crystal Shrine [E]';
      nearKind = 'shrine';
    } else if (!nearPrompt) {
      for (const slot of HOME_SLOTS) {
        const hx = slot.tx * TILE_SIZE + 16;
        const hy = slot.ty * TILE_SIZE + 34;
        if (Math.hypot(p.x - hx, p.y - hy) < 52) {
          nearPrompt = 'Enter Cottage Door [E]';
          nearKind = 'house';
          break;
        }
      }
    }
    if (!nearPrompt && world.pet && Math.hypot(world.pet.x - p.x, world.pet.y - p.y) < 42) {
      nearPrompt = `Pet ${world.pet.name} [E]`;
      nearKind = 'pet';
    }
    if (!nearPrompt) {
      for (const a of world.animals) {
        if (Math.hypot(a.x - p.x, a.y - p.y) < 50) {
          nearPrompt = a.hasProduce
            ? `Harvest ${ANIMALS[a.type].produceName} from ${a.name} [E]`
            : `Feed ${a.name} (${Math.round(a.hunger)}%) [E]`;
          nearKind = 'animal';
          break;
        }
      }
      if (!nearPrompt) {
        for (let dy = -1; dy <= 1; dy++) {
          for (let dx = -1; dx <= 1; dx++) {
            const pl = world.plots[`${ptx + dx},${pty + dy}`];
            if (pl && pl.cropId && pl.growth >= 1) {
              nearPrompt = `Harvest ${CROPS[pl.cropId].name} [E]`;
              nearKind = 'crop';
              break;
            }
          }
          if (nearPrompt) break;
        }
      }
    }
  }

  return {
    day: world.day,
    timeOfDay: world.timeOfDay,
    isNight: world.isNight,
    biome,
    sceneMode: world.sceneMode,
    hp: Math.round(p.hp),
    maxHp: p.maxHp,
    stamina: Math.round(p.stamina),
    maxStamina: p.maxStamina,
    gold: p.gold,
    level: p.level,
    xp: p.xp,
    water: p.water,
    maxWater: p.maxWater,
    swordTier: p.swordTier,
    waterCanTier: p.waterCanTier,
    bootsTier: p.bootsTier,
    selectedTool: world.selectedTool,
    selectedSeed: world.selectedSeed,
    selectedDefense: world.selectedDefense,
    selectedFood: world.selectedFood,
    inventory: { ...world.inventory },
    monsterCount: world.monsters.length,
    animalCount: world.animals.length,
    hungryAnimals: world.animals.filter((a) => a.hunger < 35).length,
    readyProduce: world.animals.filter((a) => a.hasProduce).length,
    dailyHotItem: world.dailyHotItem,
    monstersDefeated: world.monstersDefeated,
    cropsHarvested: world.cropsHarvested,
    nearPrompt,
    nearKind,
  };
}

export function screenToWorld(
  clientX: number,
  clientY: number,
  canvasWidth: number,
  canvasHeight: number,
  world: GameWorld
) {
  const zoom = canvasWidth < 640 ? 1.15 : 1.35;
  const halfW = canvasWidth / (2 * zoom);
  const halfH = canvasHeight / (2 * zoom);
  const camX = Math.max(halfW, Math.min(WORLD_WIDTH - halfW, world.camera.x));
  const camY = Math.max(halfH, Math.min(WORLD_HEIGHT - halfH, world.camera.y));
  return {
    x: clientX / zoom - (halfW - camX),
    y: clientY / zoom - (halfH - camY),
  };
}

export function handleInteriorCanvasTap(
  world: GameWorld,
  clientX: number,
  clientY: number,
  canvasWidth: number,
  canvasHeight: number,
  settings: GameSettings,
  callbacks: EngineCallbacks
) {
  if (world.sceneMode === 'house_interior') {
    const { w, h } = HOUSE_INTERIOR_SIZE;
    const zoom = canvasWidth < 640 ? 1.25 : 1.55;
    const rx = clientX / zoom - (canvasWidth / (2 * zoom) - w / 2);
    const ry = clientY / zoom - (canvasHeight / (2 * zoom) - h / 2);

    if (Math.abs(rx - w / 2) < 42 && ry > h - 46) {
      exitInterior(world);
      return;
    }
    if (rx < 110 && ry < 175) {
      world.interiorPos = { x: 64, y: 152 };
      performInteractAction(world, settings, callbacks);
      return;
    }
    if (rx > 345 && ry < 155) {
      world.interiorPos = { x: 396, y: 136 };
      performInteractAction(world, settings, callbacks);
      return;
    }
    if (rx > 370 && ry >= 145 && ry < 225) {
      world.interiorPos = { x: 406, y: 184 };
      performInteractAction(world, settings, callbacks);
      return;
    }
    performInteractAction(world, settings, callbacks);
    return;
  }

  if (world.sceneMode === 'shop_interior') {
    const { w, h } = SHOP_INTERIOR_SIZE;
    const zoom = canvasWidth < 640 ? 1.15 : 1.45;
    const rx = clientX / zoom - (canvasWidth / (2 * zoom) - w / 2);
    const ry = clientY / zoom - (canvasHeight / (2 * zoom) - h / 2);

    if (Math.abs(rx - w / 2) < 44 && ry > h - 46) {
      exitInterior(world);
      return;
    }
    if (Math.abs(rx - w / 2) < 125 && ry < 185) {
      world.interiorPos = { x: w / 2, y: 156 };
      performInteractAction(world, settings, callbacks);
      return;
    }
    performInteractAction(world, settings, callbacks);
  }
}

export function renderWorld(
  ctx: CanvasRenderingContext2D,
  world: GameWorld,
  viewW: number,
  viewH: number,
  settings: GameSettings,
  nowSec: number,
  remotePlayers: RemotePlayer[] = []
) {
  if (world.sceneMode === 'house_interior') {
    drawHouseInteriorScene(ctx, world, viewW, viewH, settings, nowSec, remotePlayers);
    return;
  }
  if (world.sceneMode === 'shop_interior') {
    drawShopInteriorScene(ctx, world, viewW, viewH, settings, nowSec, remotePlayers);
    return;
  }

  ctx.imageSmoothingEnabled = false;
  ctx.fillStyle = '#142318';
  ctx.fillRect(0, 0, viewW, viewH);

  const zoom = viewW < 640 ? 1.15 : 1.35;
  const halfW = viewW / (2 * zoom);
  const halfH = viewH / (2 * zoom);

  const camX = Math.max(halfW, Math.min(WORLD_WIDTH - halfW, world.camera.x));
  const camY = Math.max(halfH, Math.min(WORLD_HEIGHT - halfH, world.camera.y));

  ctx.save();
  ctx.scale(zoom, zoom);
  ctx.translate(Math.round(halfW - camX), Math.round(halfH - camY));

  const startCol = Math.max(0, Math.floor((camX - halfW) / TILE_SIZE) - 1);
  const endCol = Math.min(WORLD_COLS - 1, Math.ceil((camX + halfW) / TILE_SIZE) + 1);
  const startRow = Math.max(0, Math.floor((camY - halfH) / TILE_SIZE) - 1);
  const endRow = Math.min(WORLD_ROWS - 1, Math.ceil((camY + halfH) / TILE_SIZE) + 1);

  for (let ty = startRow; ty <= endRow; ty++) {
    for (let tx = startCol; tx <= endCol; tx++) {
      const wx = tx * TILE_SIZE;
      const wy = ty * TILE_SIZE;
      const hash = ((tx * 374761393) ^ (ty * 668265263)) >>> 0;
      const biome = getBiomeAt(tx, ty);

      const isBorder = tx < 2 || tx >= WORLD_COLS - 2 || ty < 2 || ty >= WORLD_ROWS - 2;
      const isPlaza = tx >= 55 && tx <= 66 && ty >= 38 && ty <= 44;
      const isMainRoadNS = tx >= 57 && tx <= 59 && ty >= 26 && ty <= 66;
      const isMainRoadWE = ty >= 41 && ty <= 43 && tx >= 34 && tx <= 86;
      const isCottageWalk =
        (ty === 37 && tx >= 46 && tx <= 72) ||
        HOME_SLOTS.some((s) => tx === s.tx && ty === 36) ||
        (tx === MARKET_TILE.tx && ty >= 37 && ty <= 41);
      const isPastureAccess =
        (tx >= 49 && tx <= 50 && ty >= 44 && ty <= 54) ||
        (ty >= 49 && ty <= 50 && tx >= 55 && tx <= 57);
      const isFarmPath =
        (tx >= 66 && tx <= 68 && ty >= 44 && ty <= 57) ||
        (ty >= 51 && ty <= 52 && tx >= 60 && tx <= 75);
      const isPath = isMainRoadNS || isMainRoadWE || isCottageWalk || isPastureAccess || isFarmPath;

      const isPasture =
        tx >= PASTURE_BOUNDS.minTx &&
        tx <= PASTURE_BOUNDS.maxTx &&
        ty >= PASTURE_BOUNDS.minTy &&
        ty <= PASTURE_BOUNDS.maxTy;
      const isFarmZone =
        tx >= FARM_BOUNDS.minTx &&
        tx <= FARM_BOUNDS.maxTx &&
        ty >= FARM_BOUNDS.minTy &&
        ty <= FARM_BOUNDS.maxTy;

      if (isBorder) {
        ctx.fillStyle = '#0f1d14';
      } else if (isPlaza) {
        ctx.fillStyle = hash % 4 === 0 ? '#9c8b75' : '#a89780';
      } else if (isPath) {
        ctx.fillStyle = hash % 3 === 0 ? '#b69567' : '#c2a273';
      } else if (isPasture) {
        ctx.fillStyle = hash % 5 === 0 ? '#4d8b3e' : '#579a46';
      } else if (isFarmZone) {
        ctx.fillStyle = hash % 4 === 0 ? '#4f913d' : '#5aa046';
      } else if (biome === 'forest') {
        ctx.fillStyle = hash % 4 === 0 ? '#24522f' : '#2c6137';
      } else if (biome === 'quarry') {
        ctx.fillStyle = hash % 5 === 0 ? '#57534e' : hash % 3 === 0 ? '#686259' : '#78716c';
      } else if (biome === 'mire') {
        ctx.fillStyle = hash % 4 === 0 ? '#272942' : '#2e3352';
      } else if (biome === 'plains') {
        ctx.fillStyle = hash % 4 === 0 ? '#658f38' : '#73a13f';
      } else {
        ctx.fillStyle = hash % 5 === 0 ? '#3a7436' : hash % 3 === 0 ? '#44833e' : '#4a8c42';
      }
      ctx.fillRect(wx, wy, TILE_SIZE, TILE_SIZE);

      if (isPlaza) {
        ctx.fillStyle = 'rgba(0,0,0,0.08)';
        ctx.fillRect(wx + 2, wy + 2, 12, 12);
        ctx.fillRect(wx + 16, wy + 16, 12, 12);
      } else if (isPath && hash % 7 === 0) {
        ctx.fillStyle = 'rgba(120, 53, 15, 0.16)';
        ctx.fillRect(wx + (hash % 18) + 4, wy + ((hash >> 3) % 18) + 4, 4, 3);
      } else if (!isBorder && !isPath && !isFarmZone && biome !== 'quarry' && hash % 13 === 0) {
        ctx.fillStyle = biome === 'mire' ? '#38bdf8' : hash % 2 === 0 ? '#fde047' : '#f8fafc';
        ctx.fillRect(wx + (hash % 20) + 4, wy + ((hash >> 4) % 20) + 4, 3, 3);
      } else if (biome === 'quarry' && hash % 9 === 0) {
        ctx.fillStyle = 'rgba(255,255,255,0.12)';
        ctx.fillRect(wx + (hash % 18) + 4, wy + ((hash >> 4) % 18) + 4, 4, 3);
      }

      // Render wooden ranch/perimeter fences along village, pasture & farm borders
      if (isVillagePerimeterFenceTile(tx, ty) || isPastureFenceTile(tx, ty) || isFarmFenceTile(tx, ty)) {
        ctx.fillStyle = '#5c3a21';
        ctx.fillRect(wx, wy + 10, TILE_SIZE, 4);
        ctx.fillRect(wx, wy + 20, TILE_SIZE, 4);
        ctx.fillStyle = '#92400e';
        ctx.fillRect(wx + 2, wy + 4, 6, 24);
        ctx.fillRect(wx + 22, wy + 4, 6, 24);
        ctx.fillStyle = '#b45309';
        ctx.fillRect(wx + 3, wy + 4, 4, 4);
        ctx.fillRect(wx + 23, wy + 4, 4, 4);
      }

      const plot = world.plots[`${tx},${ty}`];
      if (plot && plot.tilled) {
        ctx.fillStyle = plot.watered ? '#4a2b13' : '#7c4d25';
        ctx.fillRect(wx + 2, wy + 2, TILE_SIZE - 4, TILE_SIZE - 4);
        ctx.fillStyle = plot.watered ? '#381e0b' : '#653b18';
        ctx.fillRect(wx + 4, wy + 6, TILE_SIZE - 8, 3);
        ctx.fillRect(wx + 4, wy + 14, TILE_SIZE - 8, 3);
        ctx.fillRect(wx + 4, wy + 22, TILE_SIZE - 8, 3);
      }
    }
  }

  // Timber borders & section signage around designated Farm Beds
  for (const bed of FARM_BEDS) {
    const bx = bed.minTx * TILE_SIZE;
    const by = bed.minTy * TILE_SIZE;
    const bw = (bed.maxTx - bed.minTx + 1) * TILE_SIZE;
    const bh = (bed.maxTy - bed.minTy + 1) * TILE_SIZE;
    ctx.strokeStyle = bed.kind === 'orchard' ? '#86efac' : '#c4a46c';
    ctx.lineWidth = 2;
    ctx.strokeRect(bx - 1, by - 1, bw + 2, bh + 2);
    ctx.font = 'bold 8px "Plus Jakarta Sans", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = 'rgba(15, 23, 42, 0.78)';
    ctx.fillRect(Math.round(bx + bw / 2 - 36), by - 14, 72, 12);
    ctx.fillStyle = bed.kind === 'orchard' ? '#86efac' : '#fde68a';
    ctx.fillText(bed.label, Math.round(bx + bw / 2), by - 5);
  }

  // Render walkable floors under entities first
  for (const d of world.defenses) {
    if (d.type === 'wood_floor') {
      drawDefense(ctx, d, d.x, d.y, world.isNight, nowSec);
    }
  }

  // Highlight target tile
  if (
    world.selectedTool === 'hoe' ||
    world.selectedTool === 'water' ||
    world.selectedTool === 'seeds' ||
    world.selectedTool === 'build' ||
    world.selectedTool === 'scythe' ||
    world.selectedTool === 'axe'
  ) {
    const fp = getFacingPoint(world.player, 30);
    const htx = Math.floor(fp.x / TILE_SIZE);
    const hty = Math.floor(fp.y / TILE_SIZE);
    const invalidFarm =
      (world.selectedTool === 'hoe' || world.selectedTool === 'seeds') &&
      !isTileInDesignatedFarmPlot(htx, hty);
    ctx.strokeStyle = invalidFarm ? 'rgba(244, 63, 94, 0.85)' : 'rgba(253, 224, 71, 0.72)';
    ctx.lineWidth = 2;
    ctx.strokeRect(htx * TILE_SIZE + 1, hty * TILE_SIZE + 1, TILE_SIZE - 2, TILE_SIZE - 2);
  }

  type RenderEntry = { y: number; draw: () => void };
  const drawables: RenderEntry[] = [];

  // Render Side-by-Side Homestead Cottages along North Residential Avenue
  HOME_SLOTS.forEach((slot, idx) => {
    const owner =
      idx === world.myHomeSlot
        ? `${settings.playerName}'s Home`
        : remotePlayers.find((rp) => rp.homeSlot === idx)
          ? `${remotePlayers.find((rp) => rp.homeSlot === idx)!.name}'s Home`
          : idx === 0
            ? `${settings.playerName}'s Home`
            : `Friend Plot ${idx + 1}`;
    drawables.push({
      y: slot.ty * TILE_SIZE + 28,
      draw: () =>
        drawFarmhouse(
          ctx,
          slot.tx * TILE_SIZE + 16,
          slot.ty * TILE_SIZE + 16,
          world.isNight,
          nowSec,
          { main: slot.roofMain, mid: slot.roofMid, light: slot.roofLight },
          owner
        ),
    });
  });

  // General Store, Produce Market, Crafting Workshop, Storage Warehouse
  drawables.push({
    y: MARKET_TILE.ty * TILE_SIZE + 26,
    draw: () =>
      drawMarketStall(
        ctx,
        MARKET_TILE.tx * TILE_SIZE + 16,
        MARKET_TILE.ty * TILE_SIZE + 16,
        nowSec,
        world.isNight
      ),
  });

  drawables.push({
    y: PRODUCE_STALL_TILE.ty * TILE_SIZE + 22,
    draw: () =>
      drawProduceMarketStand(
        ctx,
        PRODUCE_STALL_TILE.tx * TILE_SIZE + 16,
        PRODUCE_STALL_TILE.ty * TILE_SIZE + 16
      ),
  });

  drawables.push({
    y: WORKSHOP_TILE.ty * TILE_SIZE + 24,
    draw: () =>
      drawCraftingWorkshop(
        ctx,
        WORKSHOP_TILE.tx * TILE_SIZE + 16,
        WORKSHOP_TILE.ty * TILE_SIZE + 16,
        world.isNight,
        nowSec
      ),
  });

  drawables.push({
    y: WAREHOUSE_TILE.ty * TILE_SIZE + 24,
    draw: () =>
      drawStorageWarehouse(
        ctx,
        WAREHOUSE_TILE.tx * TILE_SIZE + 16,
        WAREHOUSE_TILE.ty * TILE_SIZE + 16
      ),
  });

  // Livestock Barn, Chicken Coop, Feed & Water Troughs, Farm Irrigation Barrel
  drawables.push({
    y: BARN_TILE.ty * TILE_SIZE + 28,
    draw: () =>
      drawAnimalBarn(
        ctx,
        BARN_TILE.tx * TILE_SIZE + 16,
        BARN_TILE.ty * TILE_SIZE + 16,
        world.isNight,
        nowSec
      ),
  });

  const coopHasEgg =
    world.incubatingEggs.length > 0 || world.animals.some((a) => a.type === 'hen' && a.hasProduce);
  drawables.push({
    y: COOP_TILE.ty * TILE_SIZE + 18,
    draw: () =>
      drawChickenCoop(
        ctx,
        COOP_TILE.tx * TILE_SIZE + 16,
        COOP_TILE.ty * TILE_SIZE + 16,
        coopHasEgg,
        nowSec
      ),
  });

  drawables.push({
    y: FEED_TROUGH_TILE.ty * TILE_SIZE + 10,
    draw: () =>
      drawFeedTrough(ctx, FEED_TROUGH_TILE.tx * TILE_SIZE + 16, FEED_TROUGH_TILE.ty * TILE_SIZE + 16),
  });

  drawables.push({
    y: WATER_TROUGH_TILE.ty * TILE_SIZE + 10,
    draw: () =>
      drawWaterTrough(
        ctx,
        WATER_TROUGH_TILE.tx * TILE_SIZE + 16,
        WATER_TROUGH_TILE.ty * TILE_SIZE + 16,
        nowSec
      ),
  });

  drawables.push({
    y: FARM_TROUGH_TILE.ty * TILE_SIZE + 12,
    draw: () =>
      drawFarmIrrigationBarrel(
        ctx,
        FARM_TROUGH_TILE.tx * TILE_SIZE + 16,
        FARM_TROUGH_TILE.ty * TILE_SIZE + 16,
        nowSec
      ),
  });

  // Village Entrance Stone Gate Lantern Pillars (South, West, East, North)
  const gatePillars = [
    { tx: VILLAGE_GATE_SOUTH.minTx - 1, ty: VILLAGE_GATE_SOUTH.ty },
    { tx: VILLAGE_GATE_SOUTH.maxTx + 1, ty: VILLAGE_GATE_SOUTH.ty },
    { tx: 56, ty: VILLAGE_BOUNDS.minTy },
    { tx: 60, ty: VILLAGE_BOUNDS.minTy },
    { tx: VILLAGE_GATE_WEST.tx, ty: VILLAGE_GATE_WEST.minTy - 1 },
    { tx: VILLAGE_GATE_WEST.tx, ty: VILLAGE_GATE_WEST.maxTy + 1 },
    { tx: VILLAGE_GATE_EAST.tx, ty: VILLAGE_GATE_EAST.minTy - 1 },
    { tx: VILLAGE_GATE_EAST.tx, ty: VILLAGE_GATE_EAST.maxTy + 1 },
  ];
  for (const gp of gatePillars) {
    drawables.push({
      y: gp.ty * TILE_SIZE + 16,
      draw: () =>
        drawVillageGatePillar(
          ctx,
          gp.tx * TILE_SIZE + 16,
          gp.ty * TILE_SIZE + 16,
          world.isNight,
          nowSec
        ),
    });
  }

  drawables.push({
    y: WELL_TILE.ty * TILE_SIZE + 14,
    draw: () =>
      drawWaterWell(
        ctx,
        WELL_TILE.tx * TILE_SIZE + 16,
        WELL_TILE.ty * TILE_SIZE + 16,
        nowSec
      ),
  });

  drawables.push({
    y: SHRINE_TILE.ty * TILE_SIZE + 16,
    draw: () =>
      drawCrystalShrine(
        ctx,
        SHRINE_TILE.tx * TILE_SIZE + 16,
        SHRINE_TILE.ty * TILE_SIZE + 16,
        nowSec
      ),
  });

  if (world.pet) {
    drawables.push({
      y: world.pet.y + 6,
      draw: () => drawPetDog(ctx, world.pet, world.pet.x, world.pet.y),
    });
  }

  for (const k of Object.keys(world.plots)) {
    const pl = world.plots[k];
    if (!pl.cropId) continue;
    const cx = pl.tx * TILE_SIZE + 16;
    const cy = pl.ty * TILE_SIZE + 16;
    if (cx < camX - halfW - 48 || cx > camX + halfW + 48 || cy < camY - halfH - 48 || cy > camY + halfH + 48) continue;
    drawables.push({
      y: cy,
      draw: () => drawCrop(ctx, pl.cropId!, pl.growth, cx, cy, nowSec),
    });
  }

  for (const r of world.resources) {
    if (r.hp <= 0) continue;
    if (r.x < camX - halfW - 64 || r.x > camX + halfW + 64 || r.y < camY - halfH - 64 || r.y > camY + halfH + 64) continue;
    drawables.push({
      y: r.y + 8,
      draw: () => drawResource(ctx, r, r.x, r.y, nowSec),
    });
  }

  for (const d of world.defenses) {
    if (d.type === 'wood_floor') continue;
    drawables.push({
      y: d.y + 6,
      draw: () => drawDefense(ctx, d, d.x, d.y, world.isNight, nowSec),
    });
  }

  for (const a of world.animals) {
    drawables.push({
      y: a.y + 6,
      draw: () => drawAnimal(ctx, a, a.x, a.y),
    });
  }

  for (const m of world.monsters) {
    drawables.push({
      y: m.y + 7,
      draw: () => drawMonster(ctx, m, m.x, m.y),
    });
  }

  for (const dr of world.drops) {
    const bob = Math.sin(nowSec * 5 + dr.bobOffset) * 3;
    const color = ITEMS[dr.itemId]?.color || '#fbbf24';
    drawables.push({
      y: dr.y,
      draw: () => {
        ctx.fillStyle = 'rgba(0,0,0,0.3)';
        ctx.beginPath();
        ctx.ellipse(dr.x, dr.y + 5, 5, 2.5, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = color;
        ctx.fillRect(Math.round(dr.x - 4), Math.round(dr.y - 4 + bob), 8, 8);
        ctx.strokeStyle = '#0f172a';
        ctx.lineWidth = 1;
        ctx.strokeRect(Math.round(dr.x - 4), Math.round(dr.y - 4 + bob), 8, 8);
      },
    });
  }

  // Remote Multiplayer Friends in Overworld
  for (const rp of remotePlayers) {
    if (rp.sceneMode !== 'overworld') continue;
    drawables.push({
      y: rp.y + 10,
      draw: () => {
        drawHero(
          ctx,
          {
            dir: rp.dir,
            isMoving: rp.isMoving,
            animTime: rp.animTime + nowSec,
            invulnTimer: 0,
            buffTimer: rp.buffTimer,
            actionTimer: rp.actionTimer,
            actionDuration: 0.24,
            actionTool: rp.actionTool,
            swordTier: rp.swordTier,
          },
          rp.x,
          rp.y,
          rp.actionTool || 'sword',
          rp.scarfColor
        );
        ctx.font = 'bold 9px "Plus Jakarta Sans", sans-serif';
        ctx.textAlign = 'center';
        ctx.fillStyle = 'rgba(10, 14, 20, 0.78)';
        const nw = ctx.measureText(rp.name).width + 10;
        ctx.fillRect(Math.round(rp.x - nw / 2), Math.round(rp.y - 42), Math.round(nw), 13);
        ctx.fillStyle = '#7dd3fc';
        ctx.fillText(rp.name, Math.round(rp.x), Math.round(rp.y - 32));
      },
    });
  }

  // Local Player
  drawables.push({
    y: world.player.y + 10,
    draw: () => {
      drawHero(ctx, world.player, world.player.x, world.player.y, world.selectedTool, '#dc2626');
      ctx.font = 'bold 9px "Plus Jakarta Sans", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = 'rgba(10, 14, 20, 0.72)';
      const nameW = ctx.measureText(settings.playerName).width + 10;
      ctx.fillRect(
        Math.round(world.player.x - nameW / 2),
        Math.round(world.player.y - 42),
        Math.round(nameW),
        13
      );
      ctx.fillStyle = '#fef3c7';
      ctx.fillText(settings.playerName, Math.round(world.player.x), Math.round(world.player.y - 32));
    },
  });

  drawables.sort((a, b) => a.y - b.y);
  for (const entry of drawables) entry.draw();

  // Ambient Butterflies & Fireflies
  for (const c of world.ambientCritters) {
    if (!world.isNight && c.kind === 'butterfly') {
      const wing = Math.abs(Math.sin(nowSec * 14 + c.phase)) > 0.4 ? 3 : 1;
      ctx.fillStyle = c.color;
      ctx.fillRect(Math.round(c.x - wing), Math.round(c.y), wing, 3);
      ctx.fillRect(Math.round(c.x + 1), Math.round(c.y), wing, 3);
    } else if (world.isNight && c.kind === 'firefly') {
      const alpha = 0.45 + 0.5 * Math.sin(nowSec * 5 + c.phase);
      ctx.fillStyle = `rgba(253, 224, 71, ${alpha.toFixed(2)})`;
      ctx.fillRect(Math.round(c.x), Math.round(c.y), 3, 3);
    }
  }

  for (const pr of world.projectiles) {
    ctx.fillStyle = pr.color;
    ctx.fillRect(Math.round(pr.x - 3), Math.round(pr.y - 3), 6, 6);
  }

  for (const pt of world.particles) {
    ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife);
    ctx.fillStyle = pt.color;
    ctx.fillRect(Math.round(pt.x), Math.round(pt.y), pt.size, pt.size);
  }
  ctx.globalAlpha = 1;

  ctx.font = 'bold 10px "Silkscreen", monospace';
  ctx.textAlign = 'center';
  for (const ft of world.floatingTexts) {
    ctx.globalAlpha = Math.min(1, ft.life * 1.4);
    ctx.fillStyle = '#090d14';
    ctx.fillText(ft.text, Math.round(ft.x + 1), Math.round(ft.y + 1));
    ctx.fillStyle = ft.color;
    ctx.fillText(ft.text, Math.round(ft.x), Math.round(ft.y));
  }
  ctx.globalAlpha = 1;

  if (world.isNight) {
    const pGlow = ctx.createRadialGradient(
      world.player.x,
      world.player.y - 6,
      8,
      world.player.x,
      world.player.y - 6,
      120
    );
    pGlow.addColorStop(0, 'rgba(253, 224, 71, 0.25)');
    pGlow.addColorStop(1, 'rgba(253, 224, 71, 0)');
    ctx.fillStyle = pGlow;
    ctx.beginPath();
    ctx.arc(world.player.x, world.player.y - 6, 120, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();

  let nightAlpha = 0;
  let tint = '12, 18, 42';
  if (world.timeOfDay >= 0.56 && world.timeOfDay < 0.68) {
    const t = (world.timeOfDay - 0.56) / 0.12;
    nightAlpha = t * 0.42;
    tint = t < 0.5 ? '90, 42, 20' : '15, 22, 52';
  } else if (world.timeOfDay >= 0.68 && world.timeOfDay < 0.94) {
    nightAlpha = 0.46;
    tint = '10, 16, 40';
  } else if (world.timeOfDay >= 0.94) {
    const t = (1 - world.timeOfDay) / 0.06;
    nightAlpha = t * 0.46;
  }

  if (nightAlpha > 0.01) {
    ctx.fillStyle = `rgba(${tint}, ${nightAlpha.toFixed(3)})`;
    ctx.fillRect(0, 0, viewW, viewH);
  }
}
