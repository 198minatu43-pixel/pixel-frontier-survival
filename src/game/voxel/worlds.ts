import { ITEMS3D } from './blocks';
import { getInitialVillageMinecarts, getSafePlotSpawnPosition } from './terrain';
import {
  ArmorSlotKind,
  DifficultyMode,
  GameMode,
  GraphicsPreset,
  InventorySlot,
  ItemKey,
  PlayerSkinId,
  SavedWorldData,
  VoxelSettings,
  WorldMeta,
} from './types3d';

const WORLDS_INDEX_KEY = 'sushll_3d_worlds_index_v1';
const WORLD_DATA_PREFIX = 'sushll_3d_world_';
const SETTINGS_KEY_3D = 'sushll_3d_settings_v1';

export const BASE_PLAYER_MAX_HP = 30;

export const DEFAULT_VOXEL_SETTINGS: VoxelSettings = {
  playerName: 'Sushil',
  skinId: 'ranger',
  masterVolume: 0.75,
  sfxVolume: 0.85,
  musicVolume: 0.45,
  muted: false,
  graphicsPreset: 'high',
  renderDistance: 3,
  shadows: true,
  clouds: true,
  weatherEffects: true,
  lookSensitivity: 1.0,
  fov: 72,
  hud: {
    joystickMode: 'auto',
    joystickSize: 112,
    joystickDeadzone: 0.14,
    buttonScale: 1.0,
    hudOpacity: 0.9,
  },
  combat: {
    attackButtonSize: 1.0,
    joystickSensitivity: 1.0,
    autoAttack: true,
    aimAssist: true,
    vibration: true,
    combatVolume: 0.9,
  },
  voice: {
    enabled: true,
    micEnabled: false,
    speakerEnabled: true,
    pushToTalk: false,
    micSensitivity: 0.22,
    voiceVolume: 0.9,
    outputDeviceId: '',
    muteAll: false,
  },
};

export function applyGraphicsPresetToSettings(
  current: VoxelSettings,
  preset: GraphicsPreset
): VoxelSettings {
  if (preset === 'low') {
    return {
      ...current,
      graphicsPreset: 'low',
      renderDistance: 2,
      shadows: false,
      clouds: false,
      weatherEffects: false,
    };
  }
  if (preset === 'medium') {
    return {
      ...current,
      graphicsPreset: 'medium',
      renderDistance: 2,
      shadows: true,
      clouds: true,
      weatherEffects: false,
    };
  }
  if (preset === 'high') {
    return {
      ...current,
      graphicsPreset: 'high',
      renderDistance: 3,
      shadows: true,
      clouds: true,
      weatherEffects: true,
    };
  }
  return {
    ...current,
    graphicsPreset: 'ultra',
    renderDistance: 4,
    shadows: true,
    clouds: true,
    weatherEffects: true,
  };
}

let cachedGlRendererHint: string | null = null;

function getWebGlRendererHint(): string {
  if (cachedGlRendererHint !== null) return cachedGlRendererHint;
  if (typeof document === 'undefined') {
    cachedGlRendererHint = 'unknown';
    return cachedGlRendererHint;
  }
  try {
    const canvas = document.createElement('canvas');
    const gl =
      (canvas.getContext('webgl2') as WebGL2RenderingContext | null) ||
      (canvas.getContext('webgl') as WebGLRenderingContext | null);
    if (!gl) {
      cachedGlRendererHint = 'no-webgl';
      return cachedGlRendererHint;
    }
    const dbg = gl.getExtension('WEBGL_debug_renderer_info');
    const renderer = dbg
      ? String(gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL) || '')
      : String(gl.getParameter(gl.RENDERER) || '');
    cachedGlRendererHint = renderer || 'webgl';
  } catch {
    cachedGlRendererHint = 'webgl';
  }
  return cachedGlRendererHint;
}

export interface HardwareRecommendation {
  preset: GraphicsPreset;
  reason: string;
  cores: number;
  memoryGb: number | null;
  isTouchDevice: boolean;
  rendererHint: string;
}

export function detectRecommendedGraphicsPreset(): HardwareRecommendation {
  const nav = typeof navigator !== 'undefined' ? navigator : undefined;
  const cores = nav?.hardwareConcurrency || 4;
  const memoryGb =
    nav && typeof (nav as { deviceMemory?: number }).deviceMemory === 'number'
      ? (nav as { deviceMemory?: number }).deviceMemory!
      : null;
  const isTouchDevice =
    typeof window !== 'undefined' &&
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(pointer: coarse)').matches;
  const rendererHint = getWebGlRendererHint();
  const lowerGl = rendererHint.toLowerCase();
  const isSoftwareGl =
    lowerGl.includes('swiftshader') ||
    lowerGl.includes('llvmpipe') ||
    lowerGl.includes('software');

  if (isSoftwareGl || (memoryGb !== null && memoryGb <= 2) || cores <= 2) {
    return {
      preset: 'low',
      reason: isSoftwareGl
        ? 'Software WebGL detected — Low preset recommended for steady FPS.'
        : 'Limited CPU/RAM detected — Low preset keeps movement responsive.',
      cores,
      memoryGb,
      isTouchDevice,
      rendererHint,
    };
  }
  if (isTouchDevice && (cores <= 6 || (memoryGb !== null && memoryGb <= 4))) {
    return {
      preset: 'medium',
      reason: 'Mobile GPU detected — Medium balances draw distance and smooth FPS.',
      cores,
      memoryGb,
      isTouchDevice,
      rendererHint,
    };
  }
  if (!isTouchDevice && cores >= 8 && (memoryGb === null || memoryGb >= 8)) {
    return {
      preset: 'ultra',
      reason: 'High-core desktop GPU detected — Ultra preset supported.',
      cores,
      memoryGb,
      isTouchDevice,
      rendererHint,
    };
  }
  return {
    preset: 'high',
    reason: isTouchDevice
      ? 'High-tier mobile device detected — High preset balanced.'
      : 'Standard desktop hardware detected — High preset recommended.',
    cores,
    memoryGb,
    isTouchDevice,
    rendererHint,
  };
}

export function withInitialDurability(slot: InventorySlot | null): InventorySlot | null {
  if (!slot) return null;
  const def = ITEMS3D[slot.itemId];
  if (def?.maxDurability && (slot.maxDurability === undefined || slot.durability === undefined)) {
    return {
      ...slot,
      durability: slot.durability ?? def.maxDurability,
      maxDurability: slot.maxDurability ?? def.maxDurability,
    };
  }
  return slot;
}

export function loadVoxelSettings(): VoxelSettings {
  try {
    const raw = localStorage.getItem(SETTINGS_KEY_3D);
    if (!raw) return DEFAULT_VOXEL_SETTINGS;
    const parsed = JSON.parse(raw);
    return {
      ...DEFAULT_VOXEL_SETTINGS,
      ...parsed,
      hud: {
        ...DEFAULT_VOXEL_SETTINGS.hud,
        ...(parsed.hud || {}),
      },
      combat: {
        ...DEFAULT_VOXEL_SETTINGS.combat,
        ...(parsed.combat || {}),
      },
      voice: {
        ...DEFAULT_VOXEL_SETTINGS.voice,
        ...(parsed.voice || {}),
      },
    };
  } catch {
    return DEFAULT_VOXEL_SETTINGS;
  }
}

export function saveVoxelSettings(settings: VoxelSettings) {
  try {
    localStorage.setItem(SETTINGS_KEY_3D, JSON.stringify(settings));
  } catch {
    // ignore storage quota errors
  }
}

export function listSavedWorlds(): WorldMeta[] {
  try {
    const raw = localStorage.getItem(WORLDS_INDEX_KEY);
    if (!raw) return [];
    const arr = JSON.parse(raw) as WorldMeta[];
    if (!Array.isArray(arr)) return [];
    return arr.sort((a, b) => b.updatedAt - a.updatedAt);
  } catch {
    return [];
  }
}

function saveWorldsIndex(list: WorldMeta[]) {
  try {
    localStorage.setItem(WORLDS_INDEX_KEY, JSON.stringify(list));
  } catch {
    // ignore storage errors
  }
}

export function createStarterInventory(mode: GameMode): {
  hotbar: (InventorySlot | null)[];
  backpack: (InventorySlot | null)[];
} {
  const hotbar: (InventorySlot | null)[] = new Array(9).fill(null);
  const backpack: (InventorySlot | null)[] = new Array(27).fill(null);

  if (mode === 'creative') {
    hotbar[0] = withInitialDurability({ itemId: 'crystal_pickaxe', count: 1 });
    hotbar[1] = withInitialDurability({ itemId: 'crystal_sword', count: 1 });
    hotbar[2] = { itemId: 'oak_planks', count: 64 };
    hotbar[3] = { itemId: 'bricks', count: 64 };
    hotbar[4] = { itemId: 'glass', count: 64 };
    hotbar[5] = { itemId: 'crystal_block', count: 64 };
    hotbar[6] = { itemId: 'rail_powered', count: 64 };
    hotbar[7] = { itemId: 'rail_straight', count: 64 };
    hotbar[8] = { itemId: 'minecart', count: 4 };

    backpack[0] = { itemId: 'torch', count: 64 };
    backpack[1] = { itemId: 'crafting_table', count: 16 };
    backpack[2] = { itemId: 'furnace', count: 16 };
    backpack[3] = { itemId: 'chest', count: 16 };
    backpack[4] = { itemId: 'rail_corner', count: 64 };
    backpack[5] = { itemId: 'rail_slope', count: 64 };
    backpack[6] = { itemId: 'door', count: 16 };
    backpack[7] = { itemId: 'fence', count: 64 };
    backpack[8] = { itemId: 'fence_gate', count: 16 };
    backpack[9] = { itemId: 'bed', count: 4 };
    backpack[10] = { itemId: 'ladder', count: 32 };
    backpack[11] = { itemId: 'obsidian', count: 64 };
    backpack[12] = { itemId: 'wheat_seeds', count: 64 };
    backpack[13] = { itemId: 'carrot_seeds', count: 64 };
    backpack[14] = { itemId: 'fodder', count: 64 };
    backpack[15] = withInitialDurability({ itemId: 'diamond_pickaxe', count: 1 });
    backpack[16] = withInitialDurability({ itemId: 'water_bucket', count: 1 });
    backpack[17] = withInitialDurability({ itemId: 'fishing_rod', count: 1 });
    backpack[18] = withInitialDurability({ itemId: 'bow', count: 1 });
    backpack[19] = { itemId: 'arrow', count: 64 };
  } else {
    hotbar[0] = withInitialDurability({ itemId: 'wood_pickaxe', count: 1 });
    hotbar[1] = withInitialDurability({ itemId: 'wood_sword', count: 1 });
    hotbar[2] = withInitialDurability({ itemId: 'wood_axe', count: 1 });
    hotbar[3] = withInitialDurability({ itemId: 'wood_shovel', count: 1 });
    hotbar[4] = withInitialDurability({ itemId: 'hoe', count: 1 });
    hotbar[5] = { itemId: 'torch', count: 12 };
    hotbar[6] = { itemId: 'bread', count: 6 };
    hotbar[7] = { itemId: 'oak_planks', count: 16 };
    hotbar[8] = { itemId: 'minecart', count: 1 };

    backpack[0] = { itemId: 'wheat_seeds', count: 8 };
    backpack[1] = { itemId: 'carrot_seeds', count: 6 };
    backpack[2] = { itemId: 'berry_seeds', count: 4 };
    backpack[3] = { itemId: 'fodder', count: 8 };
    backpack[4] = { itemId: 'rail_straight', count: 12 };
    backpack[5] = { itemId: 'rail_powered', count: 4 };
    backpack[6] = withInitialDurability({ itemId: 'fishing_rod', count: 1 });
    backpack[12] = withInitialDurability({ itemId: 'bow', count: 1 });
    backpack[13] = { itemId: 'arrow', count: 16 };
  }

  return { hotbar, backpack };
}

export function createNewWorldData(opts: {
  name: string;
  seed?: number;
  mode: GameMode;
  difficulty: DifficultyMode;
  keepInventory: boolean;
  bonusChest?: boolean;
  skinId: PlayerSkinId;
}): SavedWorldData {
  const now = Date.now();
  const id = `w_${now.toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
  const cleanName = opts.name.trim().slice(0, 28) || 'Sushil Valley';
  const seed =
    typeof opts.seed === 'number' && !Number.isNaN(opts.seed)
      ? Math.floor(Math.abs(opts.seed)) % 999999
      : Math.floor(100000 + Math.random() * 899999);

  const meta: WorldMeta = {
    id,
    name: cleanName,
    seed,
    mode: opts.mode,
    difficulty: opts.difficulty,
    keepInventory: opts.keepInventory,
    day: 1,
    createdAt: now,
    updatedAt: now,
  };

  const { hotbar, backpack } = createStarterInventory(opts.mode);
  if (opts.bonusChest) {
    backpack[7] = { itemId: 'oak_log', count: 16 };
    backpack[8] = { itemId: 'coal', count: 12 };
    backpack[9] = { itemId: 'iron_ingot', count: 6 };
    backpack[10] = { itemId: 'apple', count: 8 };
    backpack[11] = { itemId: 'torch', count: 24 };
  }
  const spawnPoint = getSafePlotSpawnPosition(0);

  const data: SavedWorldData = {
    meta,
    timeOfDay: 0.22,
    weather: 'clear',
    player: {
      x: spawnPoint.x,
      y: spawnPoint.y,
      z: spawnPoint.z,
      yaw: 0,
      pitch: -0.1,
      hp: BASE_PLAYER_MAX_HP,
      maxHp: BASE_PLAYER_MAX_HP,
      hunger: 20,
      maxHunger: 20,
      armor: 0,
      xp: 0,
      level: 1,
      coins: 120,
      skinId: opts.skinId,
      selectedHotbar: 0,
      hotbar,
      backpack,
      equippedArmor: null,
      armorSlots: { helmet: null, chest: null, legs: null, boots: null },
      offhandSlot: null,
      spawnPoint,
    },
    blockEdits: {},
    chests: {},
    furnaces: {},
    minecarts: getInitialVillageMinecarts(),
    signs: {},
    markers: [
      { id: 'home', name: 'Village Square', x: 0, z: 0, color: '#fbbf24' },
      { id: 'farm', name: 'Oakridge Farm', x: 24, z: 22, color: '#22c55e' },
      { id: 'mine', name: 'Crystal Mine', x: 0, z: -28, color: '#38bdf8' },
    ],
  };

  saveWorldData(data);
  return data;
}

export function loadSavedWorldData(worldId: string): SavedWorldData | null {
  try {
    const raw = localStorage.getItem(WORLD_DATA_PREFIX + worldId);
    if (!raw) return null;
    const data = JSON.parse(raw) as SavedWorldData;
    // Safely migrate legacy saves with durability, armorSlots, offhandSlot, spawnPoint, markers
    if (data.player) {
      data.player.hotbar = (data.player.hotbar || []).map(withInitialDurability);
      data.player.backpack = (data.player.backpack || []).map(withInitialDurability);
      data.player.offhandSlot = withInitialDurability(data.player.offhandSlot || null);
      if (!data.player.armorSlots) {
        const legacyChest = data.player.equippedArmor || null;
        data.player.armorSlots = {
          helmet: null,
          chest: legacyChest,
          legs: null,
          boots: null,
        };
      } else {
        const slots: Partial<Record<ArmorSlotKind, ItemKey | null>> = data.player.armorSlots;
        if (data.player.equippedArmor && !slots.chest) {
          slots.chest = data.player.equippedArmor;
        }
      }
      const oldMax =
        typeof data.player.maxHp === 'number' && data.player.maxHp > 0
          ? data.player.maxHp
          : 20;
      if (oldMax < BASE_PLAYER_MAX_HP) {
        const bonus = BASE_PLAYER_MAX_HP - oldMax;
        data.player.maxHp = BASE_PLAYER_MAX_HP;
        data.player.hp = Math.min(
          BASE_PLAYER_MAX_HP,
          (data.player.hp ?? oldMax) + bonus
        );
      }
      const isLegacyTrap = (px: number, pz: number) =>
        pz >= -8.8 &&
        pz <= -2.5 &&
        ((px >= -18.5 && px <= -5.5) || (px >= 5.5 && px <= 18.5));
      if (
        !data.player.spawnPoint ||
        isLegacyTrap(data.player.spawnPoint.x, data.player.spawnPoint.z)
      ) {
        data.player.spawnPoint = getSafePlotSpawnPosition(0);
      }
      if (isLegacyTrap(data.player.x, data.player.z)) {
        const safe = getSafePlotSpawnPosition(0);
        data.player.x = safe.x;
        data.player.y = safe.y;
        data.player.z = safe.z;
      }
    }
    if (!data.signs) data.signs = {};
    if (!data.markers) {
      data.markers = [
        { id: 'home', name: 'Village Square', x: 0, z: 0, color: '#fbbf24' },
        { id: 'farm', name: 'Oakridge Farm', x: 24, z: 22, color: '#22c55e' },
        { id: 'mine', name: 'Crystal Mine', x: 0, z: -28, color: '#38bdf8' },
      ];
    }
    return data;
  } catch {
    return null;
  }
}

export function saveWorldData(world: SavedWorldData) {
  try {
    world.meta.updatedAt = Date.now();
    localStorage.setItem(WORLD_DATA_PREFIX + world.meta.id, JSON.stringify(world));
    const list = listSavedWorlds().filter((m) => m.id !== world.meta.id);
    list.unshift(world.meta);
    saveWorldsIndex(list);
  } catch {
    // ignore storage quota errors
  }
}

export function deleteSavedWorldData(worldId: string) {
  try {
    localStorage.removeItem(WORLD_DATA_PREFIX + worldId);
    const list = listSavedWorlds().filter((m) => m.id !== worldId);
    saveWorldsIndex(list);
  } catch {
    // ignore storage errors
  }
}

export function updateSavedWorldMeta(
  worldId: string,
  updates: Partial<Pick<WorldMeta, 'name' | 'difficulty' | 'keepInventory'>>
): SavedWorldData | null {
  const loaded = loadSavedWorldData(worldId);
  if (!loaded) return null;
  loaded.meta = {
    ...loaded.meta,
    ...(updates.name !== undefined ? { name: updates.name.trim().slice(0, 28) || loaded.meta.name } : {}),
    ...(updates.difficulty !== undefined ? { difficulty: updates.difficulty } : {}),
    ...(updates.keepInventory !== undefined ? { keepInventory: updates.keepInventory } : {}),
  };
  saveWorldData(loaded);
  return loaded;
}

export function ensureDefaultWorldExists(skinId: PlayerSkinId): SavedWorldData {
  const existing = listSavedWorlds();
  if (existing.length > 0) {
    const loaded = loadSavedWorldData(existing[0].id);
    if (loaded) return loaded;
  }
  return createNewWorldData({
    name: 'Verdant Frontier',
    mode: 'survival',
    difficulty: 'survival',
    keepInventory: false,
    skinId,
  });
}
