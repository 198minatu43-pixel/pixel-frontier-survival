import {
  Biome3D,
  BlockId,
  CHUNK_HEIGHT,
  CHUNK_SIZE,
  MAX_Y,
  MIN_Y,
  MinecartEntity,
  SEA_LEVEL,
} from './types3d';

// Fast deterministic integer hash
function hash2(x: number, z: number, seed: number): number {
  let h = Math.imul(x, 374761393) + Math.imul(z, 668265263) + Math.imul(seed, 1442695041);
  h = (h ^ (h >>> 13)) | 0;
  h = Math.imul(h, 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

function hash3(x: number, y: number, z: number, seed: number): number {
  let h =
    Math.imul(x, 374761393) +
    Math.imul(y, 1274126177) +
    Math.imul(z, 668265263) +
    Math.imul(seed, 982451653);
  h = (h ^ (h >>> 13)) | 0;
  h = Math.imul(h, 2246822519);
  return ((h ^ (h >>> 15)) >>> 0) / 4294967296;
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

function smooth(t: number): number {
  return t * t * (3 - 2 * t);
}

function valueNoise2(x: number, z: number, seed: number): number {
  const ix = Math.floor(x);
  const iz = Math.floor(z);
  const fx = smooth(x - ix);
  const fz = smooth(z - iz);
  const v00 = hash2(ix, iz, seed);
  const v10 = hash2(ix + 1, iz, seed);
  const v01 = hash2(ix, iz + 1, seed);
  const v11 = hash2(ix + 1, iz + 1, seed);
  return lerp(lerp(v00, v10, fx), lerp(v01, v11, fx), fz);
}

function valueNoise3(x: number, y: number, z: number, seed: number): number {
  const ix = Math.floor(x);
  const iy = Math.floor(y);
  const iz = Math.floor(z);
  const fx = smooth(x - ix);
  const fy = smooth(y - iy);
  const fz = smooth(z - iz);

  const c000 = hash3(ix, iy, iz, seed);
  const c100 = hash3(ix + 1, iy, iz, seed);
  const c010 = hash3(ix, iy + 1, iz, seed);
  const c110 = hash3(ix + 1, iy + 1, iz, seed);
  const c001 = hash3(ix, iy, iz + 1, seed);
  const c101 = hash3(ix + 1, iy, iz + 1, seed);
  const c011 = hash3(ix, iy + 1, iz + 1, seed);
  const c111 = hash3(ix + 1, iy + 1, iz + 1, seed);

  const x00 = lerp(c000, c100, fx);
  const x10 = lerp(c010, c110, fx);
  const x01 = lerp(c001, c101, fx);
  const x11 = lerp(c011, c111, fx);
  return lerp(lerp(x00, x10, fy), lerp(x01, x11, fy), fz);
}

function fbm2(x: number, z: number, seed: number, octaves = 4): number {
  let val = 0;
  let amp = 0.5;
  let freq = 1;
  let norm = 0;
  for (let i = 0; i < octaves; i++) {
    val += valueNoise2(x * freq, z * freq, seed + i * 71) * amp;
    norm += amp;
    amp *= 0.5;
    freq *= 2.02;
  }
  return val / norm;
}

export const VILLAGE_RADIUS = 26;
export const VILLAGE_GROUND_Y = 22;

export const HOUSE_PLOTS_3D = [
  { slot: 0, cx: -15, cz: -14, label: 'Plot #1 (Host)' },
  { slot: 1, cx: -5, cz: -14, label: 'Plot #2' },
  { slot: 2, cx: 5, cz: -14, label: 'Plot #3' },
  { slot: 3, cx: 15, cz: -14, label: 'Plot #4' },
];

export const VILLAGE_PLAZA_SPAWN = {
  x: 0.5,
  y: VILLAGE_GROUND_Y + 1.05,
  z: 5.5,
};

/**
 * Returns a guaranteed safe open-air spawn point directly on each cottage's
 * cobblestone front walkway (south of doorway at cz+3, north of pasture/farm fences at z=-8).
 */
export function getSafePlotSpawnPosition(slotIndex: number): { x: number; y: number; z: number } {
  const safeIdx = Math.abs(Math.floor(slotIndex)) % HOUSE_PLOTS_3D.length;
  const plot = HOUSE_PLOTS_3D[safeIdx] || HOUSE_PLOTS_3D[0];
  return {
    x: plot.cx + 0.5,
    y: VILLAGE_GROUND_Y + 1.05,
    z: plot.cz + 4.4,
  };
}

export const SHOP_DOOR_POS = { x: 14, y: VILLAGE_GROUND_Y + 1, z: 6 };
export const WORKSHOP_POS = { x: -14, y: VILLAGE_GROUND_Y + 1, z: 6 };

export const VILLAGE_SIGN_TEXTS: Record<string, string> = {
  [`13,${VILLAGE_GROUND_Y + 1},5`]: 'General Store — Walk inside & tap Merchant Counter to Buy & Sell!',
  [`-13,${VILLAGE_GROUND_Y + 1},5`]: 'Village Smithy — Smelt Iron/Gold Ores in the Furnaces!',
  [`11,${VILLAGE_GROUND_Y + 1},-2`]: 'Oakridge Farm — Till soil with Hoe, plant Wheat/Carrot/Berry seeds!',
  [`-11,${VILLAGE_GROUND_Y + 1},-2`]: 'Livestock Pasture — Feed cows, sheep & hens with Fodder to breed!',
  [`-16,${VILLAGE_GROUND_Y + 1},-10`]: 'Homestead Plot #1 — Sleep in Bed to skip night & set respawn!',
  [`-6,${VILLAGE_GROUND_Y + 1},-10`]: 'Homestead Plot #2 — Friend Cottage (Multiplayer Ready)',
  [`4,${VILLAGE_GROUND_Y + 1},-10`]: 'Homestead Plot #3 — Friend Cottage (Multiplayer Ready)',
  [`14,${VILLAGE_GROUND_Y + 1},-10`]: 'Homestead Plot #4 — Friend Cottage (Multiplayer Ready)',
  [`2,${VILLAGE_GROUND_Y + 1},4`]: 'Village Express Railway — Press Use near Minecart to ride!',
};

export function getBiomeAt3D(wx: number, wz: number, seed: number): Biome3D {
  const distSq = wx * wx + wz * wz;
  if (distSq <= VILLAGE_RADIUS * VILLAGE_RADIUS) return 'village';

  const temp = fbm2(wx * 0.008 + 100, wz * 0.008 - 50, seed + 17, 3);
  const elev = fbm2(wx * 0.011 - 30, wz * 0.011 + 80, seed + 93, 4);
  const moist = fbm2(wx * 0.007 - 120, wz * 0.007 + 60, seed + 257, 3);

  if (elev < 0.34) return 'ocean';
  if (elev > 0.68) return 'mountain';
  if (temp > 0.66) return moist < 0.44 ? 'badlands' : 'desert';
  if (temp > 0.56) return moist < 0.48 ? 'savanna' : 'jungle';
  if (temp < 0.38) return moist > 0.54 ? 'swamp' : 'taiga';
  if (temp < 0.48) {
    if (moist > 0.60) return 'cherry_grove';
    if (moist > 0.44) return 'birch_forest';
    return 'forest';
  }
  return moist > 0.62 ? 'swamp' : 'grassland';
}

export function getTerrainHeightAt(wx: number, wz: number, seed: number): number {
  const dist = Math.hypot(wx, wz);
  const rawCont = fbm2(wx * 0.011 - 30, wz * 0.011 + 80, seed + 93, 4);
  const detail = fbm2(wx * 0.045, wz * 0.045, seed + 211, 3);
  const riverVal = Math.abs(fbm2(wx * 0.014 + 300, wz * 0.014 - 200, seed + 409, 3) - 0.5);
  const temp = fbm2(wx * 0.008 + 100, wz * 0.008 - 50, seed + 17, 3);
  const moist = fbm2(wx * 0.007 - 120, wz * 0.007 + 60, seed + 257, 3);

  let h = 19 + (rawCont - 0.38) * 26 + (detail - 0.5) * 6;
  if (rawCont > 0.66) {
    h += (rawCont - 0.66) * 52; // Tall snowy mountain ridges
  } else if (rawCont < 0.34) {
    h -= (0.34 - rawCont) * 26; // Ocean & lake basins
  } else {
    // Swamp marsh flattening & Badlands terraced plateaus
    const isSwamp = (temp < 0.38 && moist > 0.54) || (temp >= 0.48 && moist > 0.62);
    const isBadlands = temp > 0.66 && moist < 0.44;
    if (isSwamp) {
      h = lerp(h, SEA_LEVEL + 0.4, 0.55);
    } else if (isBadlands) {
      h += 3 + Math.floor(detail * 3) * 2;
    }
  }

  // Natural winding rivers
  if (riverVal < 0.032 && dist > VILLAGE_RADIUS + 4) {
    const t = 1 - riverVal / 0.032;
    h = lerp(h, SEA_LEVEL - 3, t * 0.85);
  }

  // Smooth blend to central planned village plateau
  if (dist < VILLAGE_RADIUS + 10) {
    const blend = Math.max(0, Math.min(1, (dist - (VILLAGE_RADIUS - 2)) / 12));
    h = lerp(VILLAGE_GROUND_Y, h, smooth(blend));
  }

  return Math.max(5, Math.min(MAX_Y - 12, Math.round(h)));
}

// Pre-stamped village structures + starter rail loop
function buildVillageStampMap(): Map<string, BlockId> {
  const map = new Map<string, BlockId>();
  const set = (x: number, y: number, z: number, id: BlockId) => {
    map.set(`${x},${y},${z}`, id);
  };
  const gy = VILLAGE_GROUND_Y;

  // Cobblestone Plaza & Cross Roads
  for (let x = -22; x <= 22; x++) {
    for (let z = -1; z <= 1; z++) {
      set(x, gy, z, BlockId.COBBLESTONE);
    }
  }
  for (let z = -12; z <= 18; z++) {
    for (let x = -1; x <= 1; x++) {
      set(x, gy, z, BlockId.COBBLESTONE);
    }
  }
  // Central Plaza Courtyard
  for (let x = -4; x <= 4; x++) {
    for (let z = -4; z <= 4; z++) {
      set(x, gy, z, BlockId.COBBLESTONE);
    }
  }
  // Central Water Well & Lantern Pillars
  for (let x = -1; x <= 1; x++) {
    for (let z = -1; z <= 1; z++) {
      if (x === 0 && z === 0) {
        set(0, gy, 0, BlockId.WATER);
        set(0, gy - 1, 0, BlockId.WATER);
      } else {
        set(x, gy + 1, z, BlockId.BRICKS);
      }
    }
  }
  set(-1, gy + 2, -1, BlockId.FENCE);
  set(1, gy + 2, -1, BlockId.FENCE);
  set(-1, gy + 2, 1, BlockId.FENCE);
  set(1, gy + 2, 1, BlockId.FENCE);
  for (let x = -1; x <= 1; x++) {
    for (let z = -1; z <= 1; z++) {
      set(x, gy + 3, z, BlockId.OAK_PLANKS);
    }
  }
  set(0, gy + 4, 0, BlockId.TORCH);

  // Cozy Plaza Campfire Bench Corner
  set(-3, gy + 1, 4, BlockId.CAMPFIRE);
  set(-4, gy + 1, 4, BlockId.STAIRS);

  // 4 Side-by-Side Interactive Residential Cottages along North Avenue (z = -14)
  for (const plot of HOUSE_PLOTS_3D) {
    const cx = plot.cx;
    const cz = plot.cz;
    for (let dx = -3; dx <= 3; dx++) {
      for (let dz = -3; dz <= 3; dz++) {
        set(cx + dx, gy, cz + dz, BlockId.OAK_PLANKS);
        const isWall = Math.abs(dx) === 3 || Math.abs(dz) === 3;
        const isCorner = Math.abs(dx) === 3 && Math.abs(dz) === 3;
        for (let h = 1; h <= 3; h++) {
          const x = cx + dx;
          const z = cz + dz;
          if (isWall) {
            // Front door facing South (+Z) with proper 2-block doorway gap
            if (dz === 3 && dx === 0 && (h === 1 || h === 2)) {
              set(x, gy + h, z, h === 1 ? BlockId.DOOR_CLOSED : BlockId.AIR);
            } else if (!isCorner && h === 2 && (dx === -1 || dx === 1 || (Math.abs(dx) === 3 && dz === 0))) {
              set(x, gy + h, z, BlockId.GLASS);
            } else {
              set(x, gy + h, z, isCorner ? BlockId.OAK_LOG : BlockId.OAK_PLANKS);
            }
          } else {
            set(x, gy + h, z, BlockId.AIR);
          }
        }
        // Flat timber ceiling + roof deck border
        set(cx + dx, gy + 4, cz + dz, BlockId.BRICKS);
      }
    }
    // Attic parapet ring so ladder leads to rooftop lookout!
    for (let dx = -2; dx <= 2; dx++) {
      for (let dz = -2; dz <= 2; dz++) {
        const edge = Math.abs(dx) === 2 || Math.abs(dz) === 2;
        set(cx + dx, gy + 5, cz + dz, edge ? BlockId.FENCE : BlockId.AIR);
      }
    }
    // Roof hatch above interior ladder
    set(cx - 2, gy + 4, cz + 1, BlockId.AIR);
    set(cx - 2, gy + 5, cz + 1, BlockId.AIR);

    // Interior Furniture: Bed, Chest, Crafting Table, Furnace, Food Crate, Ladder, Lanterns
    set(cx - 2, gy + 1, cz - 2, BlockId.CHEST);
    set(cx - 2, gy + 1, cz - 1, BlockId.BED);
    set(cx - 2, gy + 1, cz + 1, BlockId.LADDER);
    set(cx - 2, gy + 2, cz + 1, BlockId.LADDER);
    set(cx - 2, gy + 3, cz + 1, BlockId.LADDER);
    set(cx - 2, gy + 4, cz + 1, BlockId.LADDER);
    set(cx + 2, gy + 1, cz - 2, BlockId.CRAFTING_TABLE);
    set(cx + 2, gy + 1, cz - 1, BlockId.FURNACE);
    set(cx + 2, gy + 1, cz + 1, BlockId.FOOD_CRATE);
    set(cx, gy + 2, cz - 2, BlockId.TORCH);
    set(cx, gy, cz + 4, BlockId.COBBLESTONE);
    set(cx, gy, cz + 5, BlockId.COBBLESTONE);
    set(cx - 1, gy + 2, cz + 4, BlockId.TORCH);
    set(cx - 1, gy + 1, cz + 4, BlockId.SIGN);
  }

  // Village General Store & Market (South-East, x = 14, z = 9)
  {
    const sx = 14;
    const sz = 9;
    for (let dx = -4; dx <= 4; dx++) {
      for (let dz = -3; dz <= 3; dz++) {
        set(sx + dx, gy, sz + dz, BlockId.COBBLESTONE);
        const isWall = Math.abs(dx) === 4 || Math.abs(dz) === 3;
        const isCorner = Math.abs(dx) === 4 && Math.abs(dz) === 3;
        for (let h = 1; h <= 4; h++) {
          const x = sx + dx;
          const z = sz + dz;
          if (isWall) {
            if (dz === -3 && dx === 0 && (h === 1 || h === 2)) {
              set(x, gy + h, z, h === 1 ? BlockId.DOOR_CLOSED : BlockId.AIR);
            } else if (h === 2 && !isCorner && (Math.abs(dx) === 2 || Math.abs(dz) === 1)) {
              set(x, gy + h, z, BlockId.GLASS);
            } else {
              set(x, gy + h, z, isCorner ? BlockId.PINE_LOG : BlockId.BRICKS);
            }
          } else {
            set(x, gy + h, z, BlockId.AIR);
          }
        }
        set(sx + dx, gy + 5, sz + dz, BlockId.OAK_PLANKS);
      }
    }
    // Entrance steps & sign
    set(sx, gy, sz - 4, BlockId.COBBLESTONE);
    set(sx - 1, gy + 1, sz - 4, BlockId.SIGN);
    // Inside General Store: Merchant Counters, Stock Crates, Chests & Crafting Bench
    set(sx - 1, gy + 1, sz + 1, BlockId.SHOP_COUNTER);
    set(sx, gy + 1, sz + 1, BlockId.SHOP_COUNTER);
    set(sx + 1, gy + 1, sz + 1, BlockId.CRAFTING_TABLE);
    set(sx - 3, gy + 1, sz + 2, BlockId.FOOD_CRATE);
    set(sx + 3, gy + 1, sz + 2, BlockId.CHEST);
    set(sx - 3, gy + 1, sz - 1, BlockId.FOOD_CRATE);
    set(sx, gy + 2, sz, BlockId.TORCH);
    set(sx - 1, gy + 2, sz - 4, BlockId.TORCH);
    set(sx + 1, gy + 2, sz - 4, BlockId.TORCH);
  }

  // Crafting & Smelting Workshop (South-West, x = -14, z = 9)
  {
    const wx = -14;
    const wz = 9;
    for (let dx = -3; dx <= 3; dx++) {
      for (let dz = -3; dz <= 3; dz++) {
        set(wx + dx, gy, wz + dz, BlockId.COBBLESTONE);
        const isWall = Math.abs(dx) === 3 || Math.abs(dz) === 3;
        const isCorner = Math.abs(dx) === 3 && Math.abs(dz) === 3;
        for (let h = 1; h <= 3; h++) {
          if (isWall) {
            if (dz === -3 && dx === 0 && (h === 1 || h === 2)) {
              set(wx + dx, gy + h, wz + dz, h === 1 ? BlockId.DOOR_CLOSED : BlockId.AIR);
            } else if (h === 2 && !isCorner && (Math.abs(dx) === 1 || dz === 0)) {
              set(wx + dx, gy + h, wz + dz, BlockId.GLASS);
            } else {
              set(wx + dx, gy + h, wz + dz, isCorner ? BlockId.COBBLESTONE : BlockId.STONE);
            }
          } else {
            set(wx + dx, gy + h, wz + dz, BlockId.AIR);
          }
        }
        set(wx + dx, gy + 4, wz + dz, BlockId.OAK_PLANKS);
      }
    }
    set(wx + 1, gy + 1, wz - 4, BlockId.SIGN);
    set(wx - 2, gy + 1, wz + 2, BlockId.CHEST);
    set(wx - 1, gy + 1, wz + 2, BlockId.FURNACE);
    set(wx, gy + 1, wz + 2, BlockId.CRAFTING_TABLE);
    set(wx + 1, gy + 1, wz + 2, BlockId.FURNACE);
    set(wx + 2, gy + 1, wz, BlockId.BED);
    set(wx, gy + 2, wz, BlockId.TORCH);
  }

  // Organized Fenced Farm District (East, x: 6..18, z: -8..-3)
  for (let x = 6; x <= 18; x++) {
    for (let z = -8; z <= -3; z++) {
      const border = x === 6 || x === 18 || z === -8 || z === -3;
      if (border) {
        if (x === 12 && z === -3) {
          set(x, gy + 1, z, BlockId.FENCE_GATE_CLOSED);
        } else {
          set(x, gy + 1, z, BlockId.FENCE);
        }
      } else if (x === 12) {
        set(x, gy, z, BlockId.WATER); // Irrigation trench
      } else {
        set(x, gy, z, BlockId.FARMLAND);
        if (x < 10) set(x, gy + 1, z, BlockId.WHEAT_CROP);
        else if (x < 12) set(x, gy + 1, z, BlockId.CARROT_CROP);
        else set(x, gy + 1, z, BlockId.BERRY_CROP);
      }
    }
  }
  set(11, gy + 1, -2, BlockId.SIGN);
  set(13, gy + 1, -2, BlockId.FOOD_CRATE);

  // Organized Fenced Livestock Pasture & Animal Shelter (West, x: -18..-6, z: -8..-3)
  for (let x = -18; x <= -6; x++) {
    for (let z = -8; z <= -3; z++) {
      const border = x === -18 || x === -6 || z === -8 || z === -3;
      if (border) {
        if (x === -12 && z === -3) {
          set(x, gy + 1, z, BlockId.FENCE_GATE_CLOSED);
        } else {
          set(x, gy + 1, z, BlockId.FENCE);
        }
      }
    }
  }
  // Open-front Livestock Shelter Roof + Trough & Feeding Crate
  for (let x = -17; x <= -15; x++) {
    for (let z = -7; z <= -6; z++) {
      set(x, gy + 3, z, BlockId.OAK_PLANKS);
    }
  }
  set(-17, gy + 1, -7, BlockId.OAK_LOG);
  set(-17, gy + 2, -7, BlockId.OAK_LOG);
  set(-15, gy + 1, -7, BlockId.OAK_LOG);
  set(-15, gy + 2, -7, BlockId.OAK_LOG);
  set(-16, gy, -6, BlockId.WATER); // Water trough
  set(-15, gy + 1, -6, BlockId.FOOD_CRATE); // Hay feeding station
  set(-17, gy + 2, -7, BlockId.TORCH);
  set(-7, gy + 2, -7, BlockId.TORCH);
  set(-11, gy + 1, -2, BlockId.SIGN);

  // Scenic Village Railway Track Loop
  for (let x = -5; x <= 18; x++) {
    set(x, gy + 1, 2, x % 5 === 0 ? BlockId.RAIL_POWERED_EW : BlockId.RAIL_STRAIGHT_EW);
    set(x, gy + 1, 15, x % 5 === 0 ? BlockId.RAIL_POWERED_EW : BlockId.RAIL_STRAIGHT_EW);
  }
  for (let z = 3; z <= 14; z++) {
    set(-6, gy + 1, z, z % 5 === 0 ? BlockId.RAIL_POWERED_NS : BlockId.RAIL_STRAIGHT_NS);
    set(19, gy + 1, z, z % 5 === 0 ? BlockId.RAIL_POWERED_NS : BlockId.RAIL_STRAIGHT_NS);
  }
  set(-6, gy + 1, 2, BlockId.RAIL_CORNER_SE);
  set(19, gy + 1, 2, BlockId.RAIL_CORNER_SW);
  set(-6, gy + 1, 15, BlockId.RAIL_CORNER_NE);
  set(19, gy + 1, 15, BlockId.RAIL_CORNER_NW);

  // Railway Station Platform near Plaza South (x: -2..2, z: 3)
  for (let x = -2; x <= 2; x++) {
    set(x, gy, 3, BlockId.OAK_PLANKS);
    if (x === -2 || x === 2) set(x, gy + 1, 3, BlockId.TORCH);
  }
  set(2, gy + 1, 4, BlockId.SIGN);

  return map;
}

const VILLAGE_STAMP = buildVillageStampMap();

export function getInitialVillageMinecarts(): MinecartEntity[] {
  return [
    {
      id: 'cart_village_express',
      x: 0.5,
      y: VILLAGE_GROUND_Y + 1.1,
      z: 2.5,
      vx: 0,
      vz: 0,
      yaw: Math.PI / 2,
      riderUid: null,
      active: true,
    },
  ];
}

export class ChunkData {
  readonly cx: number;
  readonly cz: number;
  readonly key: string;
  readonly blocks: Uint8Array;

  constructor(cx: number, cz: number) {
    this.cx = cx;
    this.cz = cz;
    this.key = `${cx},${cz}`;
    this.blocks = new Uint8Array(CHUNK_SIZE * CHUNK_HEIGHT * CHUNK_SIZE);
  }

  get(lx: number, y: number, lz: number): BlockId {
    const yi = y - MIN_Y;
    if (lx < 0 || lx >= CHUNK_SIZE || lz < 0 || lz >= CHUNK_SIZE || yi < 0 || yi >= CHUNK_HEIGHT) {
      return BlockId.AIR;
    }
    return this.blocks[(yi * CHUNK_SIZE + lz) * CHUNK_SIZE + lx] as BlockId;
  }

  set(lx: number, y: number, lz: number, id: BlockId) {
    const yi = y - MIN_Y;
    if (lx < 0 || lx >= CHUNK_SIZE || lz < 0 || lz >= CHUNK_SIZE || yi < 0 || yi >= CHUNK_HEIGHT) {
      return;
    }
    this.blocks[(yi * CHUNK_SIZE + lz) * CHUNK_SIZE + lx] = id;
  }
}

export function generateChunk(
  cx: number,
  cz: number,
  seed: number,
  blockEdits: Map<string, BlockId> = new Map()
): ChunkData {
  const chunk = new ChunkData(cx, cz);

  // Pass 1: Terrain columns from MIN_Y (-64) up to MAX_Y (128), deepslate strata, caves, ores, lava & oceans
  for (let lx = 0; lx < CHUNK_SIZE; lx++) {
    const wx = cx * CHUNK_SIZE + lx;
    for (let lz = 0; lz < CHUNK_SIZE; lz++) {
      const wz = cz * CHUNK_SIZE + lz;
      const biome = getBiomeAt3D(wx, wz, seed);
      const topY = getTerrainHeightAt(wx, wz, seed);
      const inVillage = Math.hypot(wx, wz) <= VILLAGE_RADIUS + 2;

      for (let y = MIN_Y; y < MAX_Y; y++) {
        // Jagged deep bedrock floor at MIN_Y (-64..-62)
        if (
          y === MIN_Y ||
          (y <= MIN_Y + 2 && hash3(wx, y, wz, seed + 109) > (y === MIN_Y + 1 ? 0.45 : 0.78))
        ) {
          chunk.set(lx, y, lz, BlockId.BEDROCK);
          continue;
        }

        if (y <= topY) {
          // Deep & shallow 3D caves (protect village surface & shaft stability)
          const minCaveY = MIN_Y + 3;
          const allowCave = !inVillage || y < VILLAGE_GROUND_Y - 12;
          if (allowCave && y >= minCaveY && y < topY - 2) {
            const caveA = valueNoise3(wx * 0.075, y * 0.095, wz * 0.075, seed + 501);
            const caveB = valueNoise3(wx * 0.042, y * 0.065, wz * 0.042, seed + 733);
            if (caveA > 0.66 || (y <= 14 && caveB > 0.625)) {
              chunk.set(lx, y, lz, y <= -55 ? BlockId.LAVA : BlockId.AIR);
              continue;
            }
          }

          if (y === topY) {
            if (topY < SEA_LEVEL - 1) {
              const underwaterRoll = hash2(wx, wz, seed + 613);
              if (biome === 'swamp' && underwaterRoll > 0.56) {
                chunk.set(lx, y, lz, BlockId.CLAY);
              } else {
                chunk.set(lx, y, lz, underwaterRoll > 0.78 ? BlockId.GRAVEL : BlockId.SAND);
              }
            } else if (biome === 'desert') {
              chunk.set(lx, y, lz, BlockId.SAND);
            } else if (biome === 'badlands') {
              chunk.set(lx, y, lz, topY <= 23 ? BlockId.RED_SAND : BlockId.TERRACOTTA);
            } else if (biome === 'mountain' && topY >= 34) {
              chunk.set(lx, y, lz, topY >= 40 ? BlockId.ICE : BlockId.SNOW);
            } else {
              chunk.set(lx, y, lz, BlockId.GRASS);
            }
          } else if (y >= topY - 4) {
            if (biome === 'desert') {
              chunk.set(lx, y, lz, y === topY - 4 ? BlockId.SANDSTONE : BlockId.SAND);
            } else if (biome === 'badlands') {
              const band = ((y % 3) + 3) % 3;
              chunk.set(
                lx,
                y,
                lz,
                band === 0 ? BlockId.TERRACOTTA : band === 1 ? BlockId.RED_SAND : BlockId.SANDSTONE
              );
            } else if (y >= topY - 3) {
              chunk.set(
                lx,
                y,
                lz,
                biome === 'mountain' && topY >= 36 ? BlockId.STONE : BlockId.DIRT
              );
            } else {
              chunk.set(lx, y, lz, BlockId.STONE);
            }
          } else {
            // Stone (y > 0) transitioning into Deepslate (y <= 0) + rich deep-Y ores
            const isDeepslateLayer = y <= -6 || (y <= 0 && hash3(wx, y, wz, seed + 353) > (y + 6) / 6);
            const oreRoll = hash3(wx, y, wz, seed + 991);
            let block = isDeepslateLayer ? BlockId.DEEPSLATE : BlockId.STONE;
            if (y <= -44 && oreRoll > 0.948) {
              block = BlockId.OBSIDIAN;
            } else if ((y <= -16 && oreRoll > 0.978) || (y <= 12 && oreRoll > 0.986)) {
              block = isDeepslateLayer ? BlockId.DEEPSLATE_DIAMOND_ORE : BlockId.DIAMOND_ORE;
            } else if ((biome === 'mountain' || y <= 16) && oreRoll > 0.979 && oreRoll <= 0.986) {
              block = isDeepslateLayer ? BlockId.DEEPSLATE_EMERALD_ORE : BlockId.EMERALD_ORE;
            } else if (y <= 14 && oreRoll > 0.968 && oreRoll <= 0.979) {
              block = isDeepslateLayer ? BlockId.DEEPSLATE_REDSTONE_ORE : BlockId.REDSTONE_ORE;
            } else if (y <= -10 && oreRoll > 0.962 && oreRoll <= 0.968) {
              block = BlockId.CRYSTAL_ORE;
            } else if (y <= 16 && oreRoll > 0.955 && oreRoll <= 0.962) {
              block = BlockId.LAPIS_ORE;
            } else if (y <= 18 && oreRoll > 0.946 && oreRoll <= 0.955) {
              block = isDeepslateLayer ? BlockId.DEEPSLATE_GOLD_ORE : BlockId.GOLD_ORE;
            } else if (y <= 34 && oreRoll > 0.922 && oreRoll <= 0.946) {
              block = isDeepslateLayer ? BlockId.DEEPSLATE_IRON_ORE : BlockId.IRON_ORE;
            } else if (y >= -4 && y <= 46 && oreRoll > 0.898 && oreRoll <= 0.922) {
              block = hash3(wx, y + 7, wz, seed + 419) > 0.42 ? BlockId.COPPER_ORE : BlockId.TIN_ORE;
            } else if (y >= -20 && y <= 42 && oreRoll > 0.875 && oreRoll <= 0.898) {
              block = BlockId.COAL_ORE;
            } else if (y >= 8 && y <= 24 && oreRoll > 0.858 && oreRoll <= 0.875) {
              block = BlockId.GRAVEL;
            }
            chunk.set(lx, y, lz, block);
          }
        } else if (y <= SEA_LEVEL) {
          chunk.set(lx, y, lz, BlockId.WATER);
        } else if (
          biome === 'swamp' &&
          y === SEA_LEVEL + 1 &&
          topY < SEA_LEVEL &&
          hash2(wx, wz, seed + 629) > 0.935
        ) {
          chunk.set(lx, y, lz, BlockId.LILY_PAD);
        }
      }
    }
  }

  // Pass 2: Biome-diverse Trees, Cacti & Wild Saplings (safe inner bounds)
  for (let lx = 2; lx < CHUNK_SIZE - 2; lx++) {
    const wx = cx * CHUNK_SIZE + lx;
    for (let lz = 2; lz < CHUNK_SIZE - 2; lz++) {
      const wz = cz * CHUNK_SIZE + lz;
      const dist = Math.hypot(wx, wz);
      if (dist <= VILLAGE_RADIUS + 4) continue;

      const biome = getBiomeAt3D(wx, wz, seed);
      const topY = getTerrainHeightAt(wx, wz, seed);
      if (topY <= SEA_LEVEL || topY >= 36) continue;

      if (biome === 'desert' || biome === 'badlands') {
        if (
          chunk.get(lx, topY, lz) === BlockId.SAND ||
          chunk.get(lx, topY, lz) === BlockId.RED_SAND
        ) {
          if (hash2(wx, wz, seed + 349) < 0.0065) {
            const cH = hash2(wx, wz, seed + 351) > 0.5 ? 3 : 2;
            for (let h = 1; h <= cH; h++) {
              chunk.set(lx, topY + h, lz, BlockId.CACTUS);
            }
          }
        }
        continue;
      }

      let treeChance = 0;
      if (biome === 'jungle') treeChance = 0.042;
      else if (biome === 'forest' || biome === 'birch_forest') treeChance = 0.032;
      else if (biome === 'taiga' || biome === 'cherry_grove') treeChance = 0.026;
      else if (biome === 'swamp') treeChance = 0.018;
      else if (biome === 'mountain' || biome === 'savanna') treeChance = 0.012;
      else if (biome === 'grassland') treeChance = 0.008;
      if (treeChance <= 0) continue;

      const roll = hash2(wx, wz, seed + 313);
      if (roll < treeChance) {
        let logId = BlockId.OAK_LOG;
        let leafId = BlockId.OAK_LEAVES;
        let trunkH = 4;
        if (biome === 'taiga' || biome === 'mountain') {
          logId = BlockId.PINE_LOG;
          leafId = BlockId.PINE_LEAVES;
          trunkH = 5;
        } else if (biome === 'birch_forest' || (biome === 'forest' && hash2(wx, wz, seed + 317) > 0.58)) {
          logId = BlockId.BIRCH_LOG;
          leafId = BlockId.BIRCH_LEAVES;
          trunkH = 5;
        } else if (biome === 'jungle') {
          logId = BlockId.JUNGLE_LOG;
          leafId = BlockId.JUNGLE_LEAVES;
          trunkH = 7;
        } else if (biome === 'savanna') {
          logId = BlockId.ACACIA_LOG;
          leafId = BlockId.ACACIA_LEAVES;
          trunkH = 5;
        } else if (biome === 'cherry_grove') {
          logId = BlockId.CHERRY_LOG;
          leafId = BlockId.CHERRY_LEAVES;
          trunkH = 4;
        } else if (biome === 'forest' && hash2(wx, wz, seed + 319) > 0.72) {
          logId = BlockId.PINE_LOG;
          leafId = BlockId.PINE_LEAVES;
          trunkH = 5;
        }

        if (biome === 'savanna') {
          // Acacia angled trunk + flat wide canopy
          for (let h = 1; h <= 3; h++) chunk.set(lx, topY + h, lz, logId);
          const bendX = lx + (lx + 1 < CHUNK_SIZE - 2 ? 1 : -1);
          chunk.set(bendX, topY + 4, lz, logId);
          chunk.set(bendX, topY + 5, lz, logId);
          for (let dx = -2; dx <= 2; dx++) {
            for (let dz = -2; dz <= 2; dz++) {
              if (Math.abs(dx) === 2 && Math.abs(dz) === 2) continue;
              const cxLeaf = bendX + dx;
              const czLeaf = lz + dz;
              if (cxLeaf >= 0 && cxLeaf < CHUNK_SIZE && czLeaf >= 0 && czLeaf < CHUNK_SIZE) {
                if (chunk.get(cxLeaf, topY + 5, czLeaf) === BlockId.AIR) {
                  chunk.set(cxLeaf, topY + 5, czLeaf, leafId);
                }
                if (Math.abs(dx) <= 1 && Math.abs(dz) <= 1 && chunk.get(cxLeaf, topY + 6, czLeaf) === BlockId.AIR) {
                  chunk.set(cxLeaf, topY + 6, czLeaf, leafId);
                }
              }
            }
          }
        } else {
          for (let h = 1; h <= trunkH; h++) {
            chunk.set(lx, topY + h, lz, logId);
          }
          if (biome === 'jungle' && lx + 1 < CHUNK_SIZE && chunk.get(lx + 1, topY + 3, lz) === BlockId.AIR) {
            chunk.set(lx + 1, topY + 3, lz, BlockId.COCOA_POD);
          }
          const crownBase = topY + trunkH - 1;
          for (let dy = 0; dy <= 2; dy++) {
            const rad = dy === 2 ? 1 : 2;
            for (let dx = -rad; dx <= rad; dx++) {
              for (let dz = -rad; dz <= rad; dz++) {
                if (Math.abs(dx) === 2 && Math.abs(dz) === 2 && dy === 1) continue;
                if (dx === 0 && dz === 0 && dy < 2) continue;
                if (chunk.get(lx + dx, crownBase + dy, lz + dz) === BlockId.AIR) {
                  chunk.set(lx + dx, crownBase + dy, lz + dz, leafId);
                }
              }
            }
          }
        }
      } else if (
        (topY === SEA_LEVEL + 1 || topY === SEA_LEVEL) &&
        (chunk.get(lx + 1, SEA_LEVEL, lz) === BlockId.WATER ||
          chunk.get(lx - 1, SEA_LEVEL, lz) === BlockId.WATER ||
          chunk.get(lx, SEA_LEVEL, lz + 1) === BlockId.WATER ||
          chunk.get(lx, SEA_LEVEL, lz - 1) === BlockId.WATER) &&
        chunk.get(lx, topY + 1, lz) === BlockId.AIR &&
        hash2(wx, wz, seed + 637) > 0.92
      ) {
        const caneH = hash2(wx, wz, seed + 641) > 0.45 ? 3 : 2;
        for (let h = 1; h <= caneH; h++) {
          chunk.set(lx, topY + h, lz, BlockId.SUGAR_CANE);
        }
      } else if (
        (biome === 'grassland' || biome === 'forest') &&
        chunk.get(lx, topY + 1, lz) === BlockId.AIR &&
        hash2(wx, wz, seed + 643) > 0.994
      ) {
        chunk.set(lx, topY + 1, lz, BlockId.PUMPKIN);
      } else if (
        biome === 'jungle' &&
        chunk.get(lx, topY + 1, lz) === BlockId.AIR &&
        hash2(wx, wz, seed + 647) > 0.992
      ) {
        chunk.set(lx, topY + 1, lz, BlockId.MELON_BLOCK);
      } else if (roll < treeChance + 0.0055 && chunk.get(lx, topY + 1, lz) === BlockId.AIR) {
        const saplingId =
          biome === 'cherry_grove'
            ? BlockId.CHERRY_SAPLING
            : biome === 'birch_forest'
              ? BlockId.BIRCH_SAPLING
              : biome === 'taiga' || biome === 'mountain'
                ? BlockId.PINE_SAPLING
                : BlockId.OAK_SAPLING;
        chunk.set(lx, topY + 1, lz, saplingId);
      }
    }
  }

  // Pass 3: Luminous Crystal Caverns & Obsidian outcrops in deep underground
  for (let lx = 0; lx < CHUNK_SIZE; lx++) {
    const wx = cx * CHUNK_SIZE + lx;
    for (let lz = 0; lz < CHUNK_SIZE; lz++) {
      const wz = cz * CHUNK_SIZE + lz;
      for (let y = MIN_Y + 4; y <= 14; y++) {
        const here = chunk.get(lx, y, lz);
        const below = chunk.get(lx, y - 1, lz);
        if (here === BlockId.AIR && (below === BlockId.STONE || below === BlockId.DEEPSLATE)) {
          const r = hash3(wx, y, wz, seed + 887);
          if (r > 0.968) {
            chunk.set(lx, y, lz, BlockId.CRYSTAL_BLOCK);
          } else if (y <= -18 && r > 0.928 && r <= 0.968) {
            chunk.set(lx, y - 1, lz, BlockId.OBSIDIAN);
          }
        }
      }
    }
  }

  // Pass 3.5: Deterministic Cross-Chunk Landmarks (48x48 macro regions)
  const ox = cx * CHUNK_SIZE;
  const oz = cz * CHUNK_SIZE;
  const setWorldIfInChunk = (wx: number, wy: number, wz: number, id: BlockId) => {
    const lx = wx - ox;
    const lz = wz - oz;
    if (lx < 0 || lx >= CHUNK_SIZE || lz < 0 || lz >= CHUNK_SIZE) return;
    if (wy <= MIN_Y || wy >= MAX_Y) return;
    chunk.set(lx, wy, lz, id);
  };

  const rxMin = Math.floor((ox - 8) / 48);
  const rxMax = Math.floor((ox + CHUNK_SIZE + 8) / 48);
  const rzMin = Math.floor((oz - 8) / 48);
  const rzMax = Math.floor((oz + CHUNK_SIZE + 8) / 48);

  for (let rx = rxMin; rx <= rxMax; rx++) {
    for (let rz = rzMin; rz <= rzMax; rz++) {
      const ax = rx * 48 + 10 + Math.floor(hash2(rx, rz, seed + 1013) * 28);
      const az = rz * 48 + 10 + Math.floor(hash2(rx, rz, seed + 1019) * 28);
      if (Math.hypot(ax, az) < 46) continue;
      if (Math.abs(ax - ox) > 22 || Math.abs(az - oz) > 22) continue;

      const structRoll = hash2(rx, rz, seed + 1031);
      if (structRoll >= 0.56) continue;

      const ab = getBiomeAt3D(ax, az, seed);
      const ay = getTerrainHeightAt(ax, az, seed);

      if ((ab === 'desert' || ab === 'badlands') && ay > SEA_LEVEL) {
        // Desert Sandstone Pyramid Shrine
        for (let tier = 0; tier <= 4; tier++) {
          const rad = 4 - tier;
          for (let dx = -rad; dx <= rad; dx++) {
            for (let dz = -rad; dz <= rad; dz++) {
              const isEdge = Math.abs(dx) === rad || Math.abs(dz) === rad;
              if (tier >= 1 && tier <= 2 && !isEdge) {
                setWorldIfInChunk(ax + dx, ay + tier, az + dz, BlockId.AIR);
              } else {
                const mat = tier === 1 && isEdge && (dx === 0 || dz === 0) ? BlockId.TERRACOTTA : BlockId.SANDSTONE;
                setWorldIfInChunk(ax + dx, ay + tier, az + dz, mat);
              }
            }
          }
        }
        // Entrance & Treasure Chest
        setWorldIfInChunk(ax, ay + 1, az + 3, BlockId.AIR);
        setWorldIfInChunk(ax, ay + 1, az + 2, BlockId.AIR);
        setWorldIfInChunk(ax, ay + 1, az, BlockId.CHEST);
        setWorldIfInChunk(ax - 1, ay + 2, az, BlockId.TORCH);
      } else if (
        (ab === 'grassland' || ab === 'savanna' || ab === 'birch_forest' || ab === 'forest') &&
        ay > SEA_LEVEL &&
        structRoll < 0.24
      ) {
        // Outpost Watchtower
        for (let dx = -2; dx <= 2; dx++) {
          for (let dz = -2; dz <= 2; dz++) {
            setWorldIfInChunk(ax + dx, ay, az + dz, BlockId.MOSSY_COBBLESTONE);
            const isWall = Math.abs(dx) === 2 || Math.abs(dz) === 2;
            const isCorner = Math.abs(dx) === 2 && Math.abs(dz) === 2;
            for (let h = 1; h <= 5; h++) {
              if (isWall) {
                if (dz === 2 && dx === 0 && h <= 2) {
                  setWorldIfInChunk(ax + dx, ay + h, az + dz, BlockId.AIR);
                } else {
                  setWorldIfInChunk(
                    ax + dx,
                    ay + h,
                    az + dz,
                    isCorner ? BlockId.OAK_LOG : h <= 3 ? BlockId.MOSSY_COBBLESTONE : BlockId.OAK_PLANKS
                  );
                }
              } else {
                setWorldIfInChunk(ax + dx, ay + h, az + dz, BlockId.AIR);
              }
            }
            setWorldIfInChunk(ax + dx, ay + 5, az + dz, BlockId.OAK_PLANKS);
            if (isWall && (dx + dz) % 2 === 0) {
              setWorldIfInChunk(ax + dx, ay + 6, az + dz, BlockId.FENCE);
            }
          }
        }
        for (let h = 1; h <= 5; h++) {
          setWorldIfInChunk(ax - 1, ay + h, az - 1, BlockId.LADDER);
        }
        setWorldIfInChunk(ax + 1, ay + 6, az + 1, BlockId.CHEST);
        setWorldIfInChunk(ax, ay + 6, az - 1, BlockId.TORCH);
      } else if (ay > SEA_LEVEL && structRoll >= 0.24 && structRoll < 0.40) {
        // Ruined Obsidian Portal
        for (let dx = -3; dx <= 3; dx++) {
          for (let dz = -3; dz <= 3; dz++) {
            const rim = Math.abs(dx) === 3 || Math.abs(dz) === 3;
            setWorldIfInChunk(
              ax + dx,
              ay,
              az + dz,
              !rim && dz === 1 && Math.abs(dx) <= 1 ? BlockId.LAVA : (dx + dz) % 2 === 0 ? BlockId.MOSSY_COBBLESTONE : BlockId.COBBLESTONE
            );
            setWorldIfInChunk(ax + dx, ay + 1, az + dz, BlockId.AIR);
            setWorldIfInChunk(ax + dx, ay + 2, az + dz, BlockId.AIR);
          }
        }
        for (let h = 1; h <= 4; h++) {
          setWorldIfInChunk(ax - 2, ay + h, az - 1, BlockId.OBSIDIAN);
          if (h <= 3) setWorldIfInChunk(ax + 2, ay + h, az - 1, BlockId.OBSIDIAN);
        }
        setWorldIfInChunk(ax - 1, ay + 4, az - 1, BlockId.OBSIDIAN);
        setWorldIfInChunk(ax, ay + 4, az - 1, BlockId.OBSIDIAN);
        setWorldIfInChunk(ax - 1, ay + 1, az - 1, BlockId.OBSIDIAN);
        setWorldIfInChunk(ax, ay + 1, az - 1, BlockId.OBSIDIAN);
        setWorldIfInChunk(ax + 1, ay + 1, az - 1, BlockId.OBSIDIAN);
        setWorldIfInChunk(ax - 2, ay + 1, az + 2, BlockId.CHEST);
      } else {
        // Deep Underground Mineshaft Tunnel (y = -18)
        const my = -18;
        for (let dx = -5; dx <= 5; dx++) {
          for (let dz = -1; dz <= 1; dz++) {
            setWorldIfInChunk(ax + dx, my - 1, az + dz, BlockId.OAK_PLANKS);
            for (let dy = 0; dy <= 2; dy++) {
              setWorldIfInChunk(ax + dx, my + dy, az + dz, BlockId.AIR);
            }
          }
          setWorldIfInChunk(ax + dx, my, az, BlockId.RAIL_STRAIGHT_EW);
          if (dx === -4 || dx === 0 || dx === 4) {
            setWorldIfInChunk(ax + dx, my, az - 1, BlockId.FENCE);
            setWorldIfInChunk(ax + dx, my + 1, az - 1, BlockId.FENCE);
            setWorldIfInChunk(ax + dx, my, az + 1, BlockId.FENCE);
            setWorldIfInChunk(ax + dx, my + 1, az + 1, BlockId.FENCE);
            for (let dz = -1; dz <= 1; dz++) {
              setWorldIfInChunk(ax + dx, my + 2, az + dz, BlockId.OAK_PLANKS);
            }
            setWorldIfInChunk(ax + dx, my + 1, az, BlockId.TORCH);
          }
        }
        setWorldIfInChunk(ax + 3, my, az + 1, BlockId.CHEST);
      }
    }
  }

  // Pass 4: Village Planned Stamp
  if (Math.abs(cx) <= 2 && Math.abs(cz) <= 2) {
    for (let lx = 0; lx < CHUNK_SIZE; lx++) {
      const wx = cx * CHUNK_SIZE + lx;
      for (let lz = 0; lz < CHUNK_SIZE; lz++) {
        const wz = cz * CHUNK_SIZE + lz;
        if (Math.abs(wx) > 25 || Math.abs(wz) > 25) continue;
        for (let y = VILLAGE_GROUND_Y - 1; y <= VILLAGE_GROUND_Y + 6; y++) {
          const override = VILLAGE_STAMP.get(`${wx},${y},${wz}`);
          if (override !== undefined) {
            chunk.set(lx, y, lz, override);
          }
        }
      }
    }
  }

  // Pass 5: Apply persisted / multiplayer block edits (zero per-cell template allocations)
  if (blockEdits.size > 0) {
    for (const [key, edit] of blockEdits) {
      const c1 = key.indexOf(',');
      if (c1 <= 0) continue;
      const c2 = key.indexOf(',', c1 + 1);
      if (c2 <= c1 + 1) continue;
      const wx = Number(key.slice(0, c1));
      const wy = Number(key.slice(c1 + 1, c2));
      const wz = Number(key.slice(c2 + 1));
      if ((wx >> 4) !== cx || (wz >> 4) !== cz) continue;
      if (wy <= MIN_Y || wy >= MAX_Y) continue;
      chunk.set(wx - cx * CHUNK_SIZE, wy, wz - cz * CHUNK_SIZE, edit);
    }
  }

  return chunk;
}
