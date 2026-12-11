import * as THREE from 'three';
import { ATLAS_GRID, BLOCKS } from './blocks';
import { BlockId, CHUNK_HEIGHT, CHUNK_SIZE, MAX_Y, MIN_Y } from './types3d';

interface MeshBuffers {
  pos: number[];
  norm: number[];
  uv: number[];
  col: number[];
  idx: number[];
  tileRect?: number[];
  wind?: number[];
}

export interface ChunkBuildStats {
  opaqueVerts: number;
  opaqueTris: number;
  cutoutTris: number;
  greedyMergedQuads: number;
}

export interface ChunkGeometryResult {
  opaque: THREE.BufferGeometry | null;
  cutout: THREE.BufferGeometry | null;
  glass: THREE.BufferGeometry | null;
  water: THREE.BufferGeometry | null;
  lava: THREE.BufferGeometry | null;
  stats: ChunkBuildStats;
}

function createBuffers(withTileRect = false, withWind = false): MeshBuffers {
  const buf: MeshBuffers = { pos: [], norm: [], uv: [], col: [], idx: [] };
  if (withTileRect) buf.tileRect = [];
  if (withWind) buf.wind = [];
  return buf;
}

function getTileRect(tileIdx: number): [number, number, number, number] {
  const col = tileIdx % ATLAS_GRID;
  const row = Math.floor(tileIdx / ATLAS_GRID);
  const pad = 0.001;
  const u0 = col / ATLAS_GRID + pad;
  const u1 = (col + 1) / ATLAS_GRID - pad;
  const v1 = 1 - row / ATLAS_GRID - pad;
  const v0 = 1 - (row + 1) / ATLAS_GRID + pad;
  return [u0, v0, u1 - u0, v1 - v0];
}

function pushFace(
  buf: MeshBuffers,
  corners: [number, number, number][],
  normal: [number, number, number],
  tileIdx: number,
  shade: number,
  tint: [number, number, number] = [1, 1, 1],
  repeatU = 1,
  repeatV = 1,
  windWeight = 0
) {
  const base = buf.pos.length / 3;
  const [u0, v0, uSpan, vSpan] = getTileRect(tileIdx);

  const uvs: [number, number][] = buf.tileRect
    ? [
        [0, 0],
        [repeatU, 0],
        [repeatU, repeatV],
        [0, repeatV],
      ]
    : [
        [u0, v0],
        [u0 + uSpan, v0],
        [u0 + uSpan, v0 + vSpan],
        [u0, v0 + vSpan],
      ];

  const r = Math.min(1.2, shade * tint[0]);
  const g = Math.min(1.2, shade * tint[1]);
  const b = Math.min(1.2, shade * tint[2]);

  for (let i = 0; i < 4; i++) {
    const c = corners[i];
    buf.pos.push(c[0], c[1], c[2]);
    buf.norm.push(normal[0], normal[1], normal[2]);
    buf.uv.push(uvs[i][0], uvs[i][1]);
    buf.col.push(r, g, b);
    if (buf.tileRect) {
      buf.tileRect.push(u0, v0, uSpan, vSpan);
    }
    if (buf.wind) {
      buf.wind.push(windWeight);
    }
  }
  buf.idx.push(base, base + 1, base + 2, base, base + 2, base + 3);
}

function pushBox(
  buf: MeshBuffers,
  x0: number,
  y0: number,
  z0: number,
  x1: number,
  y1: number,
  z1: number,
  tileTop: number,
  tileSide: number,
  tileBottom: number,
  caveShade: number,
  tint: [number, number, number] = [1, 1, 1],
  windWeight = 0
) {
  // +Y top
  pushFace(
    buf,
    [[x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0]],
    [0, 1, 0],
    tileTop,
    1.0 * caveShade,
    tint,
    1,
    1,
    windWeight
  );
  // -Y bottom
  pushFace(
    buf,
    [[x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1]],
    [0, -1, 0],
    tileBottom,
    0.62 * caveShade,
    tint,
    1,
    1,
    windWeight * 0.4
  );
  // +Z south
  pushFace(
    buf,
    [[x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]],
    [0, 0, 1],
    tileSide,
    0.88 * caveShade,
    tint,
    1,
    1,
    windWeight
  );
  // -Z north
  pushFace(
    buf,
    [[x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0]],
    [0, 0, -1],
    tileSide,
    0.84 * caveShade,
    tint,
    1,
    1,
    windWeight
  );
  // +X east
  pushFace(
    buf,
    [[x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1]],
    [1, 0, 0],
    tileSide,
    0.78 * caveShade,
    tint,
    1,
    1,
    windWeight
  );
  // -X west
  pushFace(
    buf,
    [[x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0]],
    [-1, 0, 0],
    tileSide,
    0.76 * caveShade,
    tint,
    1,
    1,
    windWeight
  );
}

export function isOpaqueForCulling(id: BlockId): boolean {
  if (id === BlockId.AIR) return false;
  return !BLOCKS[id].transparent;
}

function isGreedyCubeBlock(id: BlockId): boolean {
  if (
    id === BlockId.AIR ||
    id === BlockId.WATER ||
    id === BlockId.LAVA ||
    id === BlockId.GLASS ||
    id === BlockId.OAK_LEAVES ||
    id === BlockId.PINE_LEAVES ||
    id === BlockId.BIRCH_LEAVES ||
    id === BlockId.JUNGLE_LEAVES ||
    id === BlockId.ACACIA_LEAVES ||
    id === BlockId.CHERRY_LEAVES ||
    id === BlockId.FARMLAND ||
    id === BlockId.LADDER ||
    id === BlockId.CAMPFIRE ||
    id === BlockId.BED ||
    id === BlockId.STAIRS ||
    id === BlockId.SIGN ||
    id === BlockId.ANVIL ||
    id === BlockId.BREWING_STAND ||
    id === BlockId.CAULDRON ||
    id === BlockId.GRINDSTONE ||
    id === BlockId.STONECUTTER ||
    id === BlockId.SUGAR_CANE ||
    id === BlockId.PUMPKIN_CROP_YOUNG ||
    id === BlockId.MELON_CROP_YOUNG ||
    id === BlockId.BEETROOT_CROP_YOUNG ||
    id === BlockId.BEETROOT_CROP ||
    id === BlockId.POTATO_CROP_YOUNG ||
    id === BlockId.POTATO_CROP ||
    id === BlockId.COCOA_YOUNG ||
    id === BlockId.COCOA_POD ||
    id === BlockId.REDSTONE_WIRE ||
    id === BlockId.LEVER_OFF ||
    id === BlockId.LEVER_ON ||
    id === BlockId.STONE_BUTTON ||
    id === BlockId.PRESSURE_PLATE
  ) {
    return false;
  }
  const def = BLOCKS[id];
  if (
    !def ||
    def.torch ||
    def.fence ||
    def.gate ||
    def.door ||
    def.crop ||
    def.rail ||
    def.sapling ||
    def.cactus ||
    def.lilyPad
  ) {
    return false;
  }
  return !def.transparent;
}

function getCubeTint(id: BlockId): [number, number, number] {
  if (id === BlockId.CRYSTAL_BLOCK || id === BlockId.CRYSTAL_ORE) return [1.12, 1.15, 1.2];
  if (id === BlockId.OBSIDIAN) return [1.05, 0.96, 1.15];
  if (id === BlockId.REDSTONE_LAMP_ON) return [1.22, 1.18, 1.0];
  if (id === BlockId.ENCHANTING_TABLE) return [1.06, 1.06, 1.16];
  return [1, 1, 1];
}

function toGeometry(buf: MeshBuffers): THREE.BufferGeometry | null {
  if (buf.idx.length === 0) return null;
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(buf.pos, 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(buf.norm, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(buf.uv, 2));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(buf.col, 3));
  if (buf.tileRect) {
    geo.setAttribute('aTileRect', new THREE.Float32BufferAttribute(buf.tileRect, 4));
  }
  if (buf.wind) {
    geo.setAttribute('aWind', new THREE.Float32BufferAttribute(buf.wind, 1));
  }
  geo.setIndex(buf.idx);
  geo.computeBoundingBox();
  geo.computeBoundingSphere();
  return geo;
}

// Local 16 x CHUNK_HEIGHT x 16 slice index helper
const SLICE_XZ = CHUNK_SIZE * CHUNK_SIZE;

export function buildChunkGeometry(
  cx: number,
  cz: number,
  getBlock: (wx: number, wy: number, wz: number) => BlockId,
  getFluidLevel?: (wx: number, wy: number, wz: number) => number
): ChunkGeometryResult {
  const opaque = createBuffers(true, false);
  const cutout = createBuffers(false, true);
  const glass = createBuffers(false, false);
  const water = createBuffers(false, false);
  const lava = createBuffers(false, false);

  const ox = cx * CHUNK_SIZE;
  const oz = cz * CHUNK_SIZE;

  // Cache local chunk block ids in a flat array for fast greedy passes
  const localIds = new Uint8Array(CHUNK_SIZE * CHUNK_HEIGHT * CHUNK_SIZE);
  let minSolidY = MAX_Y - 1;
  let maxSolidY = MIN_Y;

  for (let wy = MIN_Y; wy < MAX_Y; wy++) {
    const yi = wy - MIN_Y;
    const yOff = yi * SLICE_XZ;
    for (let lz = 0; lz < CHUNK_SIZE; lz++) {
      const wz = oz + lz;
      const zOff = yOff + lz * CHUNK_SIZE;
      for (let lx = 0; lx < CHUNK_SIZE; lx++) {
        const id = getBlock(ox + lx, wy, wz);
        localIds[zOff + lx] = id;
        if (id !== BlockId.AIR) {
          if (wy < minSolidY) minSolidY = wy;
          if (wy > maxSolidY) maxSolidY = wy;
        }
      }
    }
  }

  if (maxSolidY < minSolidY) {
    minSolidY = MIN_Y;
    maxSolidY = MIN_Y;
  }

  const getLocal = (lx: number, wy: number, lz: number): BlockId => {
    const yi = wy - MIN_Y;
    if (yi < 0 || yi >= CHUNK_HEIGHT) return BlockId.AIR;
    if (lx >= 0 && lx < CHUNK_SIZE && lz >= 0 && lz < CHUNK_SIZE) {
      return localIds[yi * SLICE_XZ + lz * CHUNK_SIZE + lx] as BlockId;
    }
    return getBlock(ox + lx, wy, oz + lz);
  };

  let greedyMergedQuads = 0;
  const greedyYLimit = Math.min(MAX_Y - 1, maxSolidY);

  // Reusable 2D slice mask (up to 16 x CHUNK_HEIGHT cells). Encodes (blockId << 8) | shadeKey; 0 = empty.
  const mask = new Int32Array(CHUNK_SIZE * CHUNK_HEIGHT);

  const greedyMerge2D = (
    uSize: number,
    vSize: number,
    emitQuad: (u: number, v: number, w: number, h: number, blockId: BlockId, caveShade: number) => void
  ) => {
    for (let v = 0; v < vSize; v++) {
      for (let u = 0; u < uSize; ) {
        const key = mask[v * uSize + u];
        if (key === 0) {
          u++;
          continue;
        }
        let w = 1;
        while (u + w < uSize && mask[v * uSize + u + w] === key) {
          w++;
        }
        let h = 1;
        outer: while (v + h < vSize) {
          const rowBase = (v + h) * uSize + u;
          for (let k = 0; k < w; k++) {
            if (mask[rowBase + k] !== key) break outer;
          }
          h++;
        }
        for (let dv = 0; dv < h; dv++) {
          const rowBase = (v + dv) * uSize + u;
          for (let du = 0; du < w; du++) {
            mask[rowBase + du] = 0;
          }
        }
        const blockId = (key >>> 8) as BlockId;
        const caveShade = (key & 0xff) / 100;
        emitQuad(u, v, w, h, blockId, caveShade);
        greedyMergedQuads++;
        u += w;
      }
    }
  };

  const makeMaskKey = (id: BlockId, wy: number): number => {
    const caveShade = wy < 17 ? Math.max(0.52, 0.52 + ((wy - MIN_Y) / (17 - MIN_Y)) * 0.48) : 1.0;
    const shadeInt = Math.round(caveShade * 100);
    return (id << 8) | shadeInt;
  };

  // --- Greedy Pass 1: +Y (top) & -Y (bottom) slices ---
  for (let y = minSolidY; y <= greedyYLimit; y++) {
    // +Y top
    mask.fill(0, 0, CHUNK_SIZE * CHUNK_SIZE);
    let anyTop = false;
    for (let lz = 0; lz < CHUNK_SIZE; lz++) {
      for (let lx = 0; lx < CHUNK_SIZE; lx++) {
        const id = getLocal(lx, y, lz);
        if (isGreedyCubeBlock(id) && !isOpaqueForCulling(getLocal(lx, y + 1, lz))) {
          mask[lz * CHUNK_SIZE + lx] = makeMaskKey(id, y);
          anyTop = true;
        }
      }
    }
    if (anyTop) {
      greedyMerge2D(CHUNK_SIZE, CHUNK_SIZE, (u, v, w, h, id, caveShade) => {
        const def = BLOCKS[id];
        const x0 = ox + u;
        const x1 = x0 + w;
        const z0 = oz + v;
        const z1 = z0 + h;
        const yTop = y + 1;
        pushFace(
          opaque,
          [[x0, yTop, z1], [x1, yTop, z1], [x1, yTop, z0], [x0, yTop, z0]],
          [0, 1, 0],
          def.uvTop,
          1.0 * caveShade,
          getCubeTint(id),
          w,
          h
        );
      });
    }

    // -Y bottom (skip MIN_Y bedrock underside)
    if (y > MIN_Y) {
      mask.fill(0, 0, CHUNK_SIZE * CHUNK_SIZE);
      let anyBottom = false;
      for (let lz = 0; lz < CHUNK_SIZE; lz++) {
        for (let lx = 0; lx < CHUNK_SIZE; lx++) {
          const id = getLocal(lx, y, lz);
          if (isGreedyCubeBlock(id) && !isOpaqueForCulling(getLocal(lx, y - 1, lz))) {
            mask[lz * CHUNK_SIZE + lx] = makeMaskKey(id, y);
            anyBottom = true;
          }
        }
      }
      if (anyBottom) {
        greedyMerge2D(CHUNK_SIZE, CHUNK_SIZE, (u, v, w, h, id, caveShade) => {
          const def = BLOCKS[id];
          const x0 = ox + u;
          const x1 = x0 + w;
          const z0 = oz + v;
          const z1 = z0 + h;
          pushFace(
            opaque,
            [[x0, y, z0], [x1, y, z0], [x1, y, z1], [x0, y, z1]],
            [0, -1, 0],
            def.uvBottom,
            0.62 * caveShade,
            getCubeTint(id),
            w,
            h
          );
        });
      }
    }
  }

  // --- Greedy Pass 2: +Z (south) & -Z (north) slices ---
  const vHeight = Math.max(1, greedyYLimit - minSolidY + 1);
  for (let lz = 0; lz < CHUNK_SIZE; lz++) {
    const wz = oz + lz;
    // +Z
    mask.fill(0, 0, CHUNK_SIZE * vHeight);
    let anyPlusZ = false;
    for (let vi = 0; vi < vHeight; vi++) {
      const y = minSolidY + vi;
      for (let lx = 0; lx < CHUNK_SIZE; lx++) {
        const id = getLocal(lx, y, lz);
        if (isGreedyCubeBlock(id) && !isOpaqueForCulling(getLocal(lx, y, lz + 1))) {
          mask[vi * CHUNK_SIZE + lx] = makeMaskKey(id, y);
          anyPlusZ = true;
        }
      }
    }
    if (anyPlusZ) {
      greedyMerge2D(CHUNK_SIZE, vHeight, (u, v, w, h, id, caveShade) => {
        const def = BLOCKS[id];
        const x0 = ox + u;
        const x1 = x0 + w;
        const y0 = minSolidY + v;
        const y1 = y0 + h;
        const zFace = wz + 1;
        pushFace(
          opaque,
          [[x0, y0, zFace], [x1, y0, zFace], [x1, y1, zFace], [x0, y1, zFace]],
          [0, 0, 1],
          def.uvSide,
          0.88 * caveShade,
          getCubeTint(id),
          w,
          h
        );
      });
    }

    // -Z
    mask.fill(0, 0, CHUNK_SIZE * vHeight);
    let anyMinusZ = false;
    for (let vi = 0; vi < vHeight; vi++) {
      const y = minSolidY + vi;
      for (let lx = 0; lx < CHUNK_SIZE; lx++) {
        const id = getLocal(lx, y, lz);
        if (isGreedyCubeBlock(id) && !isOpaqueForCulling(getLocal(lx, y, lz - 1))) {
          mask[vi * CHUNK_SIZE + lx] = makeMaskKey(id, y);
          anyMinusZ = true;
        }
      }
    }
    if (anyMinusZ) {
      greedyMerge2D(CHUNK_SIZE, vHeight, (u, v, w, h, id, caveShade) => {
        const def = BLOCKS[id];
        const x0 = ox + u;
        const x1 = x0 + w;
        const y0 = minSolidY + v;
        const y1 = y0 + h;
        pushFace(
          opaque,
          [[x1, y0, wz], [x0, y0, wz], [x0, y1, wz], [x1, y1, wz]],
          [0, 0, -1],
          def.uvSide,
          0.84 * caveShade,
          getCubeTint(id),
          w,
          h
        );
      });
    }
  }

  // --- Greedy Pass 3: +X (east) & -X (west) slices ---
  for (let lx = 0; lx < CHUNK_SIZE; lx++) {
    const wx = ox + lx;
    // +X
    mask.fill(0, 0, CHUNK_SIZE * vHeight);
    let anyPlusX = false;
    for (let vi = 0; vi < vHeight; vi++) {
      const y = minSolidY + vi;
      for (let lz = 0; lz < CHUNK_SIZE; lz++) {
        const id = getLocal(lx, y, lz);
        if (isGreedyCubeBlock(id) && !isOpaqueForCulling(getLocal(lx + 1, y, lz))) {
          mask[vi * CHUNK_SIZE + lz] = makeMaskKey(id, y);
          anyPlusX = true;
        }
      }
    }
    if (anyPlusX) {
      greedyMerge2D(CHUNK_SIZE, vHeight, (u, v, w, h, id, caveShade) => {
        const def = BLOCKS[id];
        const z0 = oz + u;
        const z1 = z0 + w;
        const y0 = minSolidY + v;
        const y1 = y0 + h;
        const xFace = wx + 1;
        pushFace(
          opaque,
          [[xFace, y0, z1], [xFace, y0, z0], [xFace, y1, z0], [xFace, y1, z1]],
          [1, 0, 0],
          def.uvSide,
          0.78 * caveShade,
          getCubeTint(id),
          w,
          h
        );
      });
    }

    // -X
    mask.fill(0, 0, CHUNK_SIZE * vHeight);
    let anyMinusX = false;
    for (let vi = 0; vi < vHeight; vi++) {
      const y = minSolidY + vi;
      for (let lz = 0; lz < CHUNK_SIZE; lz++) {
        const id = getLocal(lx, y, lz);
        if (isGreedyCubeBlock(id) && !isOpaqueForCulling(getLocal(lx - 1, y, lz))) {
          mask[vi * CHUNK_SIZE + lz] = makeMaskKey(id, y);
          anyMinusX = true;
        }
      }
    }
    if (anyMinusX) {
      greedyMerge2D(CHUNK_SIZE, vHeight, (u, v, w, h, id, caveShade) => {
        const def = BLOCKS[id];
        const z0 = oz + u;
        const z1 = z0 + w;
        const y0 = minSolidY + v;
        const y1 = y0 + h;
        pushFace(
          opaque,
          [[wx, y0, z0], [wx, y0, z1], [wx, y1, z1], [wx, y1, z0]],
          [-1, 0, 0],
          def.uvSide,
          0.76 * caveShade,
          getCubeTint(id),
          w,
          h
        );
      });
    }
  }

  // --- Detail Pass: non-greedy blocks (leaves, glass, water, farmland, custom props, rails, crops) ---
  for (let y = minSolidY; y <= greedyYLimit; y++) {
    const caveShade = y < 17 ? Math.max(0.52, 0.52 + ((y - MIN_Y) / (17 - MIN_Y)) * 0.48) : 1.0;
    for (let lz = 0; lz < CHUNK_SIZE; lz++) {
      const wz = oz + lz;
      for (let lx = 0; lx < CHUNK_SIZE; lx++) {
        const id = getLocal(lx, y, lz);
        if (id === BlockId.AIR || isGreedyCubeBlock(id)) continue;
        const wx = ox + lx;
        const def = BLOCKS[id];

        if (id === BlockId.WATER || id === BlockId.LAVA) {
          const fluidBuf = id === BlockId.LAVA ? lava : water;
          const above = getLocal(lx, y + 1, lz);
          const below = getLocal(lx, y - 1, lz);
          const fluidLevel = getFluidLevel ? getFluidLevel(wx, y, wz) : 0;
          const topH = above === id ? 1.0 : Math.max(0.18, 0.88 - fluidLevel * 0.11);
          const isFluidFaceVisible = (nid: BlockId) => nid !== id && !isOpaqueForCulling(nid);
          const topShade = id === BlockId.LAVA ? 1.05 : 0.95;
          const sideShadeNS = id === BlockId.LAVA ? 0.98 : 0.86;
          const sideShadeEW = id === BlockId.LAVA ? 0.94 : 0.82;

          if (isFluidFaceVisible(above)) {
            pushFace(
              fluidBuf,
              [[wx, y + topH, wz + 1], [wx + 1, y + topH, wz + 1], [wx + 1, y + topH, wz], [wx, y + topH, wz]],
              [0, 1, 0],
              def.uvTop,
              topShade
            );
          }
          if (y > MIN_Y && isFluidFaceVisible(below)) {
            pushFace(
              fluidBuf,
              [[wx, y, wz], [wx + 1, y, wz], [wx + 1, y, wz + 1], [wx, y, wz + 1]],
              [0, -1, 0],
              def.uvBottom,
              sideShadeEW
            );
          }
          if (isFluidFaceVisible(getLocal(lx, y, lz + 1))) {
            pushFace(
              fluidBuf,
              [[wx, y, wz + 1], [wx + 1, y, wz + 1], [wx + 1, y + topH, wz + 1], [wx, y + topH, wz + 1]],
              [0, 0, 1],
              def.uvSide,
              sideShadeNS
            );
          }
          if (isFluidFaceVisible(getLocal(lx, y, lz - 1))) {
            pushFace(
              fluidBuf,
              [[wx + 1, y, wz], [wx, y, wz], [wx, y + topH, wz], [wx + 1, y + topH, wz]],
              [0, 0, -1],
              def.uvSide,
              sideShadeNS
            );
          }
          if (isFluidFaceVisible(getLocal(lx + 1, y, lz))) {
            pushFace(
              fluidBuf,
              [[wx + 1, y, wz + 1], [wx + 1, y, wz], [wx + 1, y + topH, wz], [wx + 1, y + topH, wz + 1]],
              [1, 0, 0],
              def.uvSide,
              sideShadeEW
            );
          }
          if (isFluidFaceVisible(getLocal(lx - 1, y, lz))) {
            pushFace(
              fluidBuf,
              [[wx, y, wz], [wx, y, wz + 1], [wx, y + topH, wz + 1], [wx, y + topH, wz]],
              [-1, 0, 0],
              def.uvSide,
              sideShadeEW
            );
          }
          continue;
        }

        if (id === BlockId.GLASS) {
          const isGlassHidden = (nid: BlockId) => isOpaqueForCulling(nid) || nid === BlockId.GLASS;
          if (!isGlassHidden(getLocal(lx, y + 1, lz))) {
            pushFace(
              glass,
              [[wx, y + 1, wz + 1], [wx + 1, y + 1, wz + 1], [wx + 1, y + 1, wz], [wx, y + 1, wz]],
              [0, 1, 0],
              def.uvTop,
              1.0
            );
          }
          if (y > MIN_Y && !isGlassHidden(getLocal(lx, y - 1, lz))) {
            pushFace(
              glass,
              [[wx, y, wz], [wx + 1, y, wz], [wx + 1, y, wz + 1], [wx, y, wz + 1]],
              [0, -1, 0],
              def.uvBottom,
              0.78
            );
          }
          if (!isGlassHidden(getLocal(lx, y, lz + 1))) {
            pushFace(
              glass,
              [[wx, y, wz + 1], [wx + 1, y, wz + 1], [wx + 1, y + 1, wz + 1], [wx, y + 1, wz + 1]],
              [0, 0, 1],
              def.uvSide,
              0.92
            );
          }
          if (!isGlassHidden(getLocal(lx, y, lz - 1))) {
            pushFace(
              glass,
              [[wx + 1, y, wz], [wx, y, wz], [wx, y + 1, wz], [wx + 1, y + 1, wz]],
              [0, 0, -1],
              def.uvSide,
              0.92
            );
          }
          if (!isGlassHidden(getLocal(lx + 1, y, lz))) {
            pushFace(
              glass,
              [[wx + 1, y, wz + 1], [wx + 1, y, wz], [wx + 1, y + 1, wz], [wx + 1, y + 1, wz + 1]],
              [1, 0, 0],
              def.uvSide,
              0.88
            );
          }
          if (!isGlassHidden(getLocal(lx - 1, y, lz))) {
            pushFace(
              glass,
              [[wx, y, wz], [wx, y, wz + 1], [wx, y + 1, wz + 1], [wx, y + 1, wz]],
              [-1, 0, 0],
              def.uvSide,
              0.88
            );
          }
          continue;
        }

        if (def.torch) {
          const isRedstone = id === BlockId.REDSTONE_TORCH;
          pushBox(opaque, wx + 0.43, y, wz + 0.43, wx + 0.57, y + 0.58, wz + 0.57, BLOCKS[BlockId.OAK_LOG].uvSide, BLOCKS[BlockId.OAK_LOG].uvSide, BLOCKS[BlockId.OAK_LOG].uvSide, 1.0);
          pushBox(
            opaque,
            wx + 0.41,
            y + 0.58,
            wz + 0.41,
            wx + 0.59,
            y + 0.78,
            wz + 0.59,
            def.uvTop,
            def.uvSide,
            def.uvBottom,
            1.15,
            isRedstone ? [1.25, 0.55, 0.55] : [1.2, 1.1, 0.8]
          );
          continue;
        }

        if (id === BlockId.ANVIL) {
          pushBox(opaque, wx + 0.12, y, wz + 0.12, wx + 0.88, y + 0.25, wz + 0.88, def.uvTop, def.uvSide, def.uvBottom, caveShade);
          pushBox(opaque, wx + 0.26, y + 0.25, wz + 0.26, wx + 0.74, y + 0.62, wz + 0.74, def.uvTop, def.uvSide, def.uvBottom, caveShade);
          pushBox(opaque, wx + 0.08, y + 0.62, wz + 0.18, wx + 0.92, y + 0.98, wz + 0.82, def.uvTop, def.uvSide, def.uvBottom, caveShade);
          continue;
        }

        if (id === BlockId.BREWING_STAND) {
          const stoneUv = BLOCKS[BlockId.COBBLESTONE].uvTop;
          pushBox(opaque, wx + 0.12, y, wz + 0.12, wx + 0.88, y + 0.14, wz + 0.88, stoneUv, stoneUv, stoneUv, caveShade);
          pushBox(opaque, wx + 0.44, y + 0.14, wz + 0.44, wx + 0.56, y + 0.88, wz + 0.56, BLOCKS[BlockId.GOLD_ORE].uvTop, BLOCKS[BlockId.GOLD_ORE].uvTop, BLOCKS[BlockId.GOLD_ORE].uvTop, 1.05, [1.2, 1.05, 0.7]);
          pushBox(opaque, wx + 0.2, y + 0.5, wz + 0.42, wx + 0.8, y + 0.62, wz + 0.58, BLOCKS[BlockId.GLASS].uvTop, BLOCKS[BlockId.GLASS].uvTop, BLOCKS[BlockId.GLASS].uvTop, 1.0, [1.1, 0.85, 0.6]);
          continue;
        }

        if (id === BlockId.CAULDRON) {
          pushBox(opaque, wx + 0.08, y, wz + 0.08, wx + 0.92, y + 0.18, wz + 0.92, def.uvBottom, def.uvSide, def.uvBottom, caveShade);
          pushBox(opaque, wx + 0.08, y + 0.18, wz + 0.08, wx + 0.92, y + 0.92, wz + 0.22, def.uvTop, def.uvSide, def.uvBottom, caveShade);
          pushBox(opaque, wx + 0.08, y + 0.18, wz + 0.78, wx + 0.92, y + 0.92, wz + 0.92, def.uvTop, def.uvSide, def.uvBottom, caveShade);
          pushBox(opaque, wx + 0.08, y + 0.18, wz + 0.22, wx + 0.22, y + 0.92, wz + 0.78, def.uvTop, def.uvSide, def.uvBottom, caveShade);
          pushBox(opaque, wx + 0.78, y + 0.18, wz + 0.22, wx + 0.92, y + 0.92, wz + 0.78, def.uvTop, def.uvSide, def.uvBottom, caveShade);
          pushBox(water, wx + 0.22, y + 0.62, wz + 0.22, wx + 0.78, y + 0.76, wz + 0.78, BLOCKS[BlockId.WATER].uvTop, BLOCKS[BlockId.WATER].uvSide, BLOCKS[BlockId.WATER].uvBottom, 1.0);
          continue;
        }

        if (id === BlockId.GRINDSTONE) {
          const woodUv = BLOCKS[BlockId.OAK_PLANKS].uvTop;
          pushBox(opaque, wx + 0.16, y, wz + 0.38, wx + 0.3, y + 0.65, wz + 0.62, woodUv, woodUv, woodUv, caveShade);
          pushBox(opaque, wx + 0.7, y, wz + 0.38, wx + 0.84, y + 0.65, wz + 0.62, woodUv, woodUv, woodUv, caveShade);
          pushBox(opaque, wx + 0.26, y + 0.28, wz + 0.22, wx + 0.74, y + 0.86, wz + 0.78, def.uvTop, def.uvSide, def.uvBottom, caveShade);
          continue;
        }

        if (id === BlockId.STONECUTTER) {
          pushBox(opaque, wx, y, wz, wx + 1, y + 0.56, wz + 1, def.uvTop, def.uvSide, def.uvBottom, caveShade);
          pushBox(cutout, wx + 0.18, y + 0.56, wz + 0.47, wx + 0.82, y + 0.92, wz + 0.53, BLOCKS[BlockId.IRON_ORE].uvTop, BLOCKS[BlockId.IRON_ORE].uvTop, BLOCKS[BlockId.IRON_ORE].uvTop, 1.08);
          continue;
        }

        if (id === BlockId.REDSTONE_WIRE) {
          const yWire = y + 0.04;
          pushFace(
            cutout,
            [[wx + 0.08, yWire, wz + 0.92], [wx + 0.92, yWire, wz + 0.92], [wx + 0.92, yWire, wz + 0.08], [wx + 0.08, yWire, wz + 0.08]],
            [0, 1, 0],
            def.uvTop,
            1.18,
            [1.2, 0.9, 0.9]
          );
          continue;
        }

        if (id === BlockId.LEVER_OFF || id === BlockId.LEVER_ON) {
          const stoneUv = BLOCKS[BlockId.COBBLESTONE].uvTop;
          pushBox(opaque, wx + 0.3, y, wz + 0.25, wx + 0.7, y + 0.2, wz + 0.75, stoneUv, stoneUv, stoneUv, caveShade);
          const on = id === BlockId.LEVER_ON;
          pushBox(
            opaque,
            wx + 0.43,
            y + 0.18,
            on ? wz + 0.52 : wz + 0.34,
            wx + 0.57,
            y + 0.68,
            on ? wz + 0.68 : wz + 0.5,
            def.uvTop,
            def.uvSide,
            def.uvBottom,
            on ? 1.15 : caveShade,
            on ? [1.2, 0.85, 0.85] : [1, 1, 1]
          );
          continue;
        }

        if (id === BlockId.STONE_BUTTON) {
          pushBox(opaque, wx + 0.32, y, wz + 0.38, wx + 0.68, y + 0.18, wz + 0.62, def.uvTop, def.uvSide, def.uvBottom, caveShade);
          continue;
        }

        if (id === BlockId.PRESSURE_PLATE) {
          pushBox(opaque, wx + 0.08, y, wz + 0.08, wx + 0.92, y + 0.09, wz + 0.92, def.uvTop, def.uvSide, def.uvBottom, caveShade);
          continue;
        }

        if (def.fence) {
          pushBox(opaque, wx + 0.38, y, wz + 0.38, wx + 0.62, y + 1.0, wz + 0.62, def.uvTop, def.uvSide, def.uvBottom, caveShade);
          pushBox(opaque, wx + 0.02, y + 0.65, wz + 0.43, wx + 0.98, y + 0.82, wz + 0.57, def.uvTop, def.uvSide, def.uvBottom, caveShade);
          pushBox(opaque, wx + 0.43, y + 0.3, wz + 0.02, wx + 0.57, y + 0.47, wz + 0.98, def.uvTop, def.uvSide, def.uvBottom, caveShade);
          continue;
        }

        if (def.gate) {
          if (id === BlockId.FENCE_GATE_OPEN) {
            pushBox(opaque, wx + 0.04, y, wz + 0.08, wx + 0.18, y + 0.92, wz + 0.92, def.uvTop, def.uvSide, def.uvBottom, caveShade);
          } else {
            pushBox(opaque, wx + 0.04, y, wz + 0.42, wx + 0.96, y + 0.92, wz + 0.58, def.uvTop, def.uvSide, def.uvBottom, caveShade);
          }
          continue;
        }

        if (def.door) {
          if (id === BlockId.DOOR_OPEN) {
            pushBox(opaque, wx + 0.02, y, wz + 0.02, wx + 0.22, y + 1.9, wz + 0.98, def.uvTop, def.uvSide, def.uvBottom, caveShade);
          } else {
            pushBox(opaque, wx + 0.02, y, wz + 0.38, wx + 0.98, y + 1.9, wz + 0.62, def.uvTop, def.uvSide, def.uvBottom, caveShade);
          }
          continue;
        }

        if (id === BlockId.LADDER) {
          pushBox(cutout, wx + 0.12, y, wz + 0.44, wx + 0.26, y + 1.0, wz + 0.56, def.uvTop, def.uvSide, def.uvBottom, caveShade);
          pushBox(cutout, wx + 0.74, y, wz + 0.44, wx + 0.88, y + 1.0, wz + 0.56, def.uvTop, def.uvSide, def.uvBottom, caveShade);
          pushBox(cutout, wx + 0.14, y + 0.18, wz + 0.46, wx + 0.86, y + 0.32, wz + 0.54, def.uvTop, def.uvSide, def.uvBottom, caveShade);
          pushBox(cutout, wx + 0.14, y + 0.58, wz + 0.46, wx + 0.86, y + 0.72, wz + 0.54, def.uvTop, def.uvSide, def.uvBottom, caveShade);
          continue;
        }

        if (id === BlockId.CAMPFIRE) {
          const logUv = BLOCKS[BlockId.OAK_LOG].uvSide;
          pushBox(opaque, wx + 0.12, y, wz + 0.38, wx + 0.88, y + 0.22, wz + 0.62, logUv, logUv, logUv, caveShade);
          pushBox(opaque, wx + 0.38, y, wz + 0.12, wx + 0.62, y + 0.22, wz + 0.88, logUv, logUv, logUv, caveShade);
          pushBox(cutout, wx + 0.34, y + 0.18, wz + 0.34, wx + 0.66, y + 0.64, wz + 0.66, def.uvTop, def.uvSide, def.uvBottom, 1.18, [1.2, 1.0, 0.7], 0.35);
          continue;
        }

        if (id === BlockId.BED) {
          pushBox(opaque, wx + 0.06, y, wz + 0.06, wx + 0.94, y + 0.46, wz + 0.94, def.uvTop, def.uvSide, def.uvBottom, caveShade);
          pushBox(opaque, wx + 0.12, y + 0.46, wz + 0.08, wx + 0.88, y + 0.58, wz + 0.34, BLOCKS[BlockId.SNOW].uvTop, BLOCKS[BlockId.SNOW].uvTop, BLOCKS[BlockId.SNOW].uvTop, caveShade);
          continue;
        }

        if (id === BlockId.STAIRS) {
          pushBox(opaque, wx, y, wz, wx + 1, y + 0.5, wz + 1, def.uvTop, def.uvSide, def.uvBottom, caveShade);
          pushBox(opaque, wx, y + 0.5, wz, wx + 1, y + 1.0, wz + 0.5, def.uvTop, def.uvSide, def.uvBottom, caveShade);
          continue;
        }

        if (id === BlockId.SIGN) {
          const woodUv = BLOCKS[BlockId.OAK_LOG].uvSide;
          pushBox(opaque, wx + 0.44, y, wz + 0.44, wx + 0.56, y + 0.52, wz + 0.56, woodUv, woodUv, woodUv, caveShade);
          pushBox(opaque, wx + 0.1, y + 0.48, wz + 0.43, wx + 0.9, y + 0.92, wz + 0.57, def.uvTop, def.uvSide, def.uvBottom, caveShade);
          continue;
        }

        if (def.crop) {
          if (id === BlockId.SUGAR_CANE) {
            pushFace(cutout, [[wx + 0.14, y, wz + 0.14], [wx + 0.86, y, wz + 0.86], [wx + 0.86, y + 1, wz + 0.86], [wx + 0.14, y + 1, wz + 0.14]], [0.7, 0, -0.7], def.uvSide, caveShade, [1, 1, 1], 1, 1, 0.55);
            pushFace(cutout, [[wx + 0.86, y, wz + 0.86], [wx + 0.14, y, wz + 0.14], [wx + 0.14, y + 1, wz + 0.14], [wx + 0.86, y + 1, wz + 0.86]], [-0.7, 0, 0.7], def.uvSide, caveShade, [1, 1, 1], 1, 1, 0.55);
            pushFace(cutout, [[wx + 0.14, y, wz + 0.86], [wx + 0.86, y, wz + 0.14], [wx + 0.86, y + 1, wz + 0.14], [wx + 0.14, y + 1, wz + 0.86]], [0.7, 0, 0.7], def.uvSide, caveShade, [1, 1, 1], 1, 1, 0.55);
            pushFace(cutout, [[wx + 0.86, y, wz + 0.14], [wx + 0.14, y, wz + 0.86], [wx + 0.14, y + 1, wz + 0.86], [wx + 0.86, y + 1, wz + 0.14]], [-0.7, 0, -0.7], def.uvSide, caveShade, [1, 1, 1], 1, 1, 0.55);
            continue;
          }
          if (id === BlockId.COCOA_YOUNG || id === BlockId.COCOA_POD) {
            const sz = id === BlockId.COCOA_POD ? 0.34 : 0.22;
            pushBox(opaque, wx + 0.5 - sz * 0.5, y + 0.25, wz + 0.5 - sz * 0.5, wx + 0.5 + sz * 0.5, y + 0.25 + sz * 1.4, wz + 0.5 + sz * 0.5, def.uvTop, def.uvSide, def.uvBottom, caveShade);
            continue;
          }
          const h =
            id === BlockId.WHEAT_CROP_YOUNG ||
            id === BlockId.CARROT_CROP_YOUNG ||
            id === BlockId.PUMPKIN_CROP_YOUNG ||
            id === BlockId.MELON_CROP_YOUNG ||
            id === BlockId.BEETROOT_CROP_YOUNG ||
            id === BlockId.POTATO_CROP_YOUNG
              ? 0.35
              : id === BlockId.WHEAT_CROP
                ? 0.78
                : 0.64;
          pushBox(cutout, wx + 0.2, y, wz + 0.2, wx + 0.36, y + h, wz + 0.8, def.uvTop, def.uvSide, def.uvBottom, caveShade, [1, 1, 1], 0.8);
          pushBox(cutout, wx + 0.64, y, wz + 0.2, wx + 0.8, y + h, wz + 0.8, def.uvTop, def.uvSide, def.uvBottom, caveShade, [1, 1, 1], 0.8);
          continue;
        }

        if (def.rail) {
          if (id === BlockId.RAIL_SLOPE_N || id === BlockId.RAIL_SLOPE_S) {
            const yNorth = id === BlockId.RAIL_SLOPE_N ? y + 1.06 : y + 0.08;
            const ySouth = id === BlockId.RAIL_SLOPE_N ? y + 0.08 : y + 1.06;
            pushFace(
              cutout,
              [[wx, ySouth, wz + 1], [wx + 1, ySouth, wz + 1], [wx + 1, yNorth, wz], [wx, yNorth, wz]],
              [0, 0.7, 0.7],
              def.uvTop,
              1.0
            );
          } else {
            const rotEW = id === BlockId.RAIL_STRAIGHT_EW || id === BlockId.RAIL_POWERED_EW;
            const yRail = y + 0.075;
            const corners: [number, number, number][] = rotEW
              ? [[wx + 1, yRail, wz + 1], [wx + 1, yRail, wz], [wx, yRail, wz], [wx, yRail, wz + 1]]
              : [[wx, yRail, wz + 1], [wx + 1, yRail, wz + 1], [wx + 1, yRail, wz], [wx, yRail, wz]];
            pushFace(cutout, corners, [0, 1, 0], def.uvTop, id >= BlockId.RAIL_POWERED_NS ? 1.15 : 1.0);
          }
          continue;
        }

        if (def.sapling) {
          const s0 = 0.15;
          const s1 = 0.85;
          const hS = 0.85;
          // Diagonal 1 (both faces for FrontSide cutout material)
          pushFace(
            cutout,
            [[wx + s0, y, wz + s0], [wx + s1, y, wz + s1], [wx + s1, y + hS, wz + s1], [wx + s0, y + hS, wz + s0]],
            [0.7, 0, -0.7],
            def.uvSide,
            caveShade,
            [1, 1, 1],
            1,
            1,
            0.7
          );
          pushFace(
            cutout,
            [[wx + s1, y, wz + s1], [wx + s0, y, wz + s0], [wx + s0, y + hS, wz + s0], [wx + s1, y + hS, wz + s1]],
            [-0.7, 0, 0.7],
            def.uvSide,
            caveShade,
            [1, 1, 1],
            1,
            1,
            0.7
          );
          // Diagonal 2 (both faces)
          pushFace(
            cutout,
            [[wx + s0, y, wz + s1], [wx + s1, y, wz + s0], [wx + s1, y + hS, wz + s0], [wx + s0, y + hS, wz + s1]],
            [0.7, 0, 0.7],
            def.uvSide,
            caveShade,
            [1, 1, 1],
            1,
            1,
            0.7
          );
          pushFace(
            cutout,
            [[wx + s1, y, wz + s0], [wx + s0, y, wz + s1], [wx + s0, y + hS, wz + s1], [wx + s1, y + hS, wz + s0]],
            [-0.7, 0, -0.7],
            def.uvSide,
            caveShade,
            [1, 1, 1],
            1,
            1,
            0.7
          );
          continue;
        }

        if (def.lilyPad) {
          const padY = y + 0.04;
          pushFace(
            cutout,
            [[wx + 0.06, padY, wz + 0.94], [wx + 0.94, padY, wz + 0.94], [wx + 0.94, padY, wz + 0.06], [wx + 0.06, padY, wz + 0.06]],
            [0, 1, 0],
            def.uvTop,
            caveShade
          );
          pushFace(
            cutout,
            [[wx + 0.06, padY, wz + 0.06], [wx + 0.94, padY, wz + 0.06], [wx + 0.94, padY, wz + 0.94], [wx + 0.06, padY, wz + 0.94]],
            [0, -1, 0],
            def.uvBottom,
            0.78 * caveShade
          );
          continue;
        }

        if (def.cactus) {
          pushBox(
            opaque,
            wx + 0.06,
            y,
            wz + 0.06,
            wx + 0.94,
            y + 1,
            wz + 0.94,
            def.uvTop,
            def.uvSide,
            def.uvBottom,
            caveShade
          );
          continue;
        }

        // Farmland (0.92 height) & Leaves (wind-swayed cutout)
        const isLeaves =
          id === BlockId.OAK_LEAVES ||
          id === BlockId.PINE_LEAVES ||
          id === BlockId.BIRCH_LEAVES ||
          id === BlockId.JUNGLE_LEAVES ||
          id === BlockId.ACACIA_LEAVES ||
          id === BlockId.CHERRY_LEAVES;
        const targetBuf = isLeaves ? cutout : opaque;
        const windWeight = isLeaves ? 0.65 : 0;
        const yTop = id === BlockId.FARMLAND ? y + 0.92 : y + 1;

        if (!isOpaqueForCulling(getLocal(lx, y + 1, lz))) {
          pushFace(
            targetBuf,
            [[wx, yTop, wz + 1], [wx + 1, yTop, wz + 1], [wx + 1, yTop, wz], [wx, yTop, wz]],
            [0, 1, 0],
            def.uvTop,
            1.0 * caveShade,
            [1, 1, 1],
            1,
            1,
            windWeight
          );
        }
        if (y > MIN_Y && !isOpaqueForCulling(getLocal(lx, y - 1, lz))) {
          pushFace(
            targetBuf,
            [[wx, y, wz], [wx + 1, y, wz], [wx + 1, y, wz + 1], [wx, y, wz + 1]],
            [0, -1, 0],
            def.uvBottom,
            0.62 * caveShade,
            [1, 1, 1],
            1,
            1,
            windWeight
          );
        }
        if (!isOpaqueForCulling(getLocal(lx, y, lz + 1))) {
          pushFace(
            targetBuf,
            [[wx, y, wz + 1], [wx + 1, y, wz + 1], [wx + 1, yTop, wz + 1], [wx, yTop, wz + 1]],
            [0, 0, 1],
            def.uvSide,
            0.88 * caveShade,
            [1, 1, 1],
            1,
            1,
            windWeight
          );
        }
        if (!isOpaqueForCulling(getLocal(lx, y, lz - 1))) {
          pushFace(
            targetBuf,
            [[wx + 1, y, wz], [wx, y, wz], [wx, yTop, wz], [wx + 1, yTop, wz]],
            [0, 0, -1],
            def.uvSide,
            0.84 * caveShade,
            [1, 1, 1],
            1,
            1,
            windWeight
          );
        }
        if (!isOpaqueForCulling(getLocal(lx + 1, y, lz))) {
          pushFace(
            targetBuf,
            [[wx + 1, y, wz + 1], [wx + 1, y, wz], [wx + 1, yTop, wz], [wx + 1, yTop, wz + 1]],
            [1, 0, 0],
            def.uvSide,
            0.78 * caveShade,
            [1, 1, 1],
            1,
            1,
            windWeight
          );
        }
        if (!isOpaqueForCulling(getLocal(lx - 1, y, lz))) {
          pushFace(
            targetBuf,
            [[wx, y, wz], [wx, y, wz + 1], [wx, yTop, wz + 1], [wx, yTop, wz]],
            [-1, 0, 0],
            def.uvSide,
            0.76 * caveShade,
            [1, 1, 1],
            1,
            1,
            windWeight
          );
        }
      }
    }
  }

  return {
    opaque: toGeometry(opaque),
    cutout: toGeometry(cutout),
    glass: toGeometry(glass),
    water: toGeometry(water),
    lava: toGeometry(lava),
    stats: {
      opaqueVerts: opaque.pos.length / 3,
      opaqueTris: opaque.idx.length / 3,
      cutoutTris: cutout.idx.length / 3,
      greedyMergedQuads,
    },
  };
}
