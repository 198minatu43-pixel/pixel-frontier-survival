import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { soundEngine } from '../audio';
import {
  BLOCKS,
  HarvestEvaluation,
  ITEMS3D,
  evaluateBlockHarvest,
  getBlockAtlas,
  getBlockMiningXp,
  getCrackOverlayTexture,
  getInitialDurability,
} from './blocks';
import { buildChunkGeometry } from './chunkMesher';
import {
  attachAvatarHeldItem,
  createBoneProjectileModel,
  createCreatureHealthBarSprite,
  createCreatureModel,
  createDamagePopupSprite,
  createDropVisual3D,
  createHeldItemModel3D,
  createMinecartModel,
  createPlayerArrowModel,
  createPlayerAvatarModel,
  disposeObject3D,
  updateCreatureHealthBar,
  updateNameplateBadge,
} from './models3d';
import { CraftRecipe3D, REPAIR_COSTS_3D } from './recipes3d';
import {
  ChunkData,
  VILLAGE_GROUND_Y,
  VILLAGE_PLAZA_SPAWN,
  VILLAGE_SIGN_TEXTS,
  WORKSHOP_POS,
  generateChunk,
  getBiomeAt3D,
  getSafePlotSpawnPosition,
  getTerrainHeightAt,
} from './terrain';
import {
  ActivePotionEffect,
  ArmorSlotKind,
  ArmorSlots,
  BlockId,
  CHUNK_HEIGHT,
  CHUNK_SIZE,
  ChestData,
  CreatureEntity,
  CreatureKind,
  CustomMarker,
  EnchantmentId,
  FurnaceData,
  HudSnapshot3D,
  InventorySlot,
  ItemKey,
  MAX_Y,
  MIN_Y,
  MinecartEntity,
  PotionEffectId,
  RemotePlayer3D,
  SavedWorldData,
  VoicePeerBadge,
  VoxelSettings,
  WeatherMode,
} from './types3d';
import { withInitialDurability } from './worlds';

interface LoadedChunk {
  data: ChunkData;
  opaqueMesh: THREE.Mesh | null;
  cutoutMesh: THREE.Mesh | null;
  glassMesh: THREE.Mesh | null;
  waterMesh: THREE.Mesh | null;
  lavaMesh: THREE.Mesh | null;
}

interface Particle3D {
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  life: number;
  maxLife: number;
  scale: number;
  gravity: number;
  color: THREE.Color;
}

interface FlashMeshEntry {
  mat: THREE.MeshStandardMaterial;
  origEmissive: number;
  origIntensity: number;
}

interface Drop3D {
  id: string;
  itemId: ItemKey;
  count: number;
  durability?: number;
  maxDurability?: number;
  mesh: THREE.Object3D;
  vx: number;
  vy: number;
  vz: number;
  phase: number;
  life: number;
  pickupDelay: number;
}

interface Projectile3D {
  mesh: THREE.Object3D;
  vx: number;
  vy: number;
  vz: number;
  life: number;
  damage: number;
  owner: 'player' | 'enemy';
  crit?: boolean;
}

interface DamagePopup3D {
  sprite: THREE.Sprite;
  vy: number;
  life: number;
  maxLife: number;
}

export interface MiniMapSample {
  centerX: number;
  centerZ: number;
  radius: number;
  size: number;
  colors: Uint8ClampedArray;
  remotePlayers: { name: string; x: number; z: number }[];
  creatures: { kind: CreatureKind; hostile: boolean; x: number; z: number }[];
}

export type SpecialWorkstationKind =
  | 'anvil'
  | 'enchanting_table'
  | 'brewing_stand'
  | 'grindstone'
  | 'smithing_table'
  | 'loom'
  | 'cartography_table'
  | 'stonecutter';

export interface Engine3DCallbacks {
  onHudUpdate: (snap: HudSnapshot3D) => void;
  onOpenCraft: (bench?: boolean) => void;
  onOpenChest: (chest: ChestData) => void;
  onOpenFurnace: (furnace: FurnaceData) => void;
  onOpenWorkstation?: (kind: SpecialWorkstationKind) => void;
  onOpenShop: () => void;
  onToast: (msg: string, tone?: 'info' | 'warn' | 'good') => void;
  onBlockEdited?: (x: number, y: number, z: number, blockId: BlockId) => void;
  onBlockBreakClaim?: (x: number, y: number, z: number) => Promise<boolean>;
  onMinecartUpdated?: (cart: MinecartEntity) => void;
}

const DAY_LENGTH_SECONDS = 240;

export function detectSoftwareWebGL(): boolean {
  try {
    const c = document.createElement('canvas');
    const gl = c.getContext('webgl2') || c.getContext('webgl');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    if (!ext) return false;
    const renderer = String(gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) || '');
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(renderer);
  } catch {
    return false;
  }
}

function afterDraw(gl: WebGL2RenderingContext | WebGLRenderingContext | null, fn: () => void) {
  if (!gl || !('fenceSync' in gl)) {
    window.setTimeout(fn, 80);
    return;
  }
  const gl2 = gl as WebGL2RenderingContext;
  const sync = gl2.fenceSync(gl2.SYNC_GPU_COMMANDS_COMPLETE, 0);
  if (!sync) {
    window.setTimeout(fn, 80);
    return;
  }
  const poll = () => {
    const status = gl2.clientWaitSync(sync, 0, 0);
    if (status === gl2.TIMEOUT_EXPIRED) {
      window.setTimeout(poll, 16);
      return;
    }
    gl2.deleteSync(sync);
    window.setTimeout(fn, 80);
  };
  window.setTimeout(poll, 16);
}

export class VoxelWorldEngine {
  private container: HTMLElement;
  private worldData: SavedWorldData;
  private settings: VoxelSettings;
  private callbacks: Engine3DCallbacks;
  private isSoftwareGl: boolean;

  private renderer!: THREE.WebGLRenderer;
  private scene!: THREE.Scene;
  private camera!: THREE.PerspectiveCamera;
  private pmremGenerator!: THREE.PMREMGenerator;
  private envRT!: THREE.WebGLRenderTarget;

  private sunLight!: THREE.DirectionalLight;
  private hemiLight!: THREE.HemisphereLight;
  private playerLight!: THREE.PointLight;
  private sunMesh!: THREE.Mesh;
  private moonMesh!: THREE.Mesh;
  private cloudGroup!: THREE.Group;
  private rainPoints!: THREE.Points;
  private targetHighlight!: THREE.LineSegments;
  private crackOverlay!: THREE.Mesh;
  private crackTexture!: THREE.CanvasTexture;

  private opaqueMat!: THREE.MeshStandardMaterial;
  private cutoutMat!: THREE.MeshStandardMaterial;
  private glassMat!: THREE.MeshStandardMaterial;
  private waterMat!: THREE.MeshStandardMaterial;
  private lavaMat!: THREE.MeshStandardMaterial;
  private resizeObserver: ResizeObserver | null = null;

  private chunks = new Map<string, LoadedChunk>();
  private blockEdits = new Map<string, BlockId>();
  private fluidLevels = new Map<string, number>();
  private activeFluidCells = new Set<string>();
  private fluidTickAccum = 0;
  private lavaDamageAccum = 0;
  private cactusDamageAccum = 0;
  private chests = new Map<string, ChestData>();
  private furnaces = new Map<string, FurnaceData>();
  private minecarts: MinecartEntity[] = [];
  private minecartMeshes = new Map<string, THREE.Group>();
  private cauldronWater = new Map<string, number>();
  private potionEffects: ActivePotionEffect[] = [];
  private regenEffectAccum = 0;

  // Redstone network & triggers
  private redstonePower = new Map<string, number>();
  private activeButtons = new Map<string, number>();
  private activePlates = new Map<string, number>();
  private tntFuses = new Map<string, number>();
  private tntParticleAccum = 0;
  private pistonExtended = new Set<string>();
  private poweredDoors = new Set<string>();
  private redstoneDirty = false;
  private plateScanAccum = 0;

  private creatures: CreatureEntity[] = [];
  private creatureMeshes = new Map<string, THREE.Group>();
  private remotePlayers = new Map<string, { state: RemotePlayer3D; mesh: THREE.Group }>();
  private localAvatar!: THREE.Group;
  private heldItemGroup!: THREE.Group;
  private offhandGroup!: THREE.Group;

  private particles: Particle3D[] = [];
  private particlePoolMesh!: THREE.InstancedMesh;
  private particlePoolGeo!: THREE.BoxGeometry;
  private particlePoolMat!: THREE.MeshStandardMaterial;
  private readonly MAX_PARTICLES = 220;
  private dropGeo!: THREE.BoxGeometry;
  private dropMatCache = new Map<string, THREE.MeshStandardMaterial>();
  private drops: Drop3D[] = [];
  private projectiles: Projectile3D[] = [];
  private damagePopups: DamagePopup3D[] = [];
  private remoteVoiceBadges = new Map<string, VoicePeerBadge>();
  private dirtyChunkQueue: string[] = [];
  private dirtyChunkSet = new Set<string>();
  private windUniform = { value: 0 };
  private leafSpawnAccum = 0;

  // Player physics & state
  private px = 0;
  private py = 24;
  private pz = 0;
  private prevPx = 0;
  private prevPz = 0;
  private vx = 0;
  private vy = 0;
  private vz = 0;
  private smoothMoveX = 0;
  private smoothMoveZ = 0;
  private yaw = 0;
  private pitch = 0;
  private onGround = false;
  private wasOnGround = true;
  private fallStartY = 24;
  private walkCyclePhase = 0;
  private landBounceTimer = 0;
  private useAnimTimer = 0;
  private cameraMode: 'first' | 'third_rear' | 'third_front' = 'first';
  private desiredThirdPersonDist = 3.9;
  private thirdPersonDist = 3.9;
  private camSmoothPos = new THREE.Vector3();
  private camSmoothInit = false;
  private ridingCartId: string | null = null;
  private isDead = false;
  private invulnTimer = 0;
  private hungerDrainAccum = 0;
  private stepSoundTimer = 0;
  private hurtAnimTimer = 0;
  private currentFovOffset = 0;

  // Input & Combat state
  private moveX = 0;
  private moveZ = 0;
  private sprint = false;
  private crouch = false;
  private oxygen = 10;
  private readonly maxOxygen = 10;
  private drownAccum = 0;
  private currentEyeHeight = 1.56;
  private isBreaking = false;
  private breakTargetKey = '';
  private breakProgress = 0;
  private breakStage = 0;
  private breakSoundAccum = 0;
  private breakParticleAccum = 0;
  private lastWarnedKey = '';
  private lastHeldRenderKey = '';
  private lastOffhandRenderKey = '';
  private swingAnim = 0;
  private swingKind: 'sword' | 'axe' | 'bow' | 'hand' = 'sword';
  private attackCooldownTimer = 0;
  private attackCooldownMax = 0.38;
  private attackHeld = false;
  private isDrawingBow = false;
  private bowCharge = 0;
  private bowDrawSoundPlayed = false;
  private targetCreature: CreatureEntity | null = null;
  private slashArcMesh: THREE.Mesh | null = null;
  private slashArcTimer = 0;

  // Timing, FPS Telemetry & Loop
  private disposed = false;
  private paused = false;
  private rafId = 0;
  private lastTickMs = performance.now();
  private hudSyncAccum = 0;
  private creatureSpawnAccum = 0;
  private cropTickAccum = 0;
  private weatherTimer = 95;
  private fpsSampleFrames = 0;
  private fpsSampleAccum = 0;
  private currentFps = 60;
  private avgFps = 60;
  private lastFrameMs = 16.6;
  private hitTarget: {
    hx: number;
    hy: number;
    hz: number;
    px: number;
    py: number;
    pz: number;
    blockId: BlockId;
  } | null = null;

  // Pre-allocated scratch math objects (zero allocations inside render loop)
  private readonly _rayOrigin = new THREE.Vector3();
  private readonly _rayDir = new THREE.Vector3();
  private readonly _skyColor = new THREE.Color();
  private readonly _rainTint = new THREE.Color(0x475569);
  private readonly _dayColor = new THREE.Color(0x74b9ff);
  private readonly _noonColor = new THREE.Color(0x5fa8f5);
  private readonly _sunsetColor = new THREE.Color(0xd97757);
  private readonly _nightColor = new THREE.Color(0x0b1222);
  private readonly _waterFogColor = new THREE.Color(0x0b4f6c);
  private readonly _dummyObj = new THREE.Object3D();
  private readonly particleColorPool = new Map<number, THREE.Color>();

  constructor(
    container: HTMLElement,
    worldData: SavedWorldData,
    settings: VoxelSettings,
    callbacks: Engine3DCallbacks
  ) {
    this.container = container;
    this.worldData = worldData;
    this.settings = settings;
    this.callbacks = callbacks;
    this.isSoftwareGl = detectSoftwareWebGL();

    // Ensure armorSlots & spawnPoint & durability exist on worldData
    if (!this.worldData.player.armorSlots) {
      this.worldData.player.armorSlots = {
        helmet: null,
        chest: this.worldData.player.equippedArmor || null,
        legs: null,
        boots: null,
      };
    }
    this.recomputeArmorTotal();
    if (
      !this.worldData.player.spawnPoint ||
      this.isInUnsafeStructureZone(
        this.worldData.player.spawnPoint.x,
        this.worldData.player.spawnPoint.z
      )
    ) {
      this.worldData.player.spawnPoint = getSafePlotSpawnPosition(0);
    }
    if (!this.worldData.markers) this.worldData.markers = [];
    if (!this.worldData.signs) this.worldData.signs = {};

    for (const [k, v] of Object.entries(worldData.blockEdits || {})) {
      this.blockEdits.set(k, v as BlockId);
    }
    for (const [k, v] of Object.entries(worldData.chests || {})) {
      this.chests.set(k, v);
    }
    for (const [k, v] of Object.entries(worldData.furnaces || {})) {
      this.furnaces.set(k, v);
    }
    this.minecarts = (worldData.minecarts || []).map((m) => ({ ...m }));

    this.px = worldData.player.x;
    this.py = worldData.player.y;
    this.pz = worldData.player.z;
    this.yaw = worldData.player.yaw;
    this.pitch = worldData.player.pitch;

    this.initScene();
    this.updateLoadedChunks(true);

    const safeInit = this.findSafeSpawnPosition(this.px, this.py, this.pz);
    this.px = safeInit.x;
    this.py = safeInit.y;
    this.pz = safeInit.z;
    this.prevPx = this.px;
    this.prevPz = this.pz;
    this.fallStartY = this.py;
    this.invulnTimer = 2.0;

    this.spawnInitialVillageAnimals();
    this.syncMinecartMeshes();

    window.addEventListener('resize', this.handleResize);
    window.addEventListener('orientationchange', this.handleOrientationResize);
    if (typeof ResizeObserver !== 'undefined') {
      this.resizeObserver = new ResizeObserver(() => this.handleResize());
      this.resizeObserver.observe(this.container);
    }
    this.startLoop();
  }

  private initScene() {
    const w = this.container.clientWidth || window.innerWidth;
    const h = this.container.clientHeight || window.innerHeight;

    const preset = this.settings.graphicsPreset || 'high';
    const maxDpr = preset === 'low' ? 1 : preset === 'medium' ? 1.35 : preset === 'ultra' ? 2 : 1.75;
    const shadowRes = preset === 'ultra' ? 2048 : preset === 'high' ? 1024 : 512;

    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl && preset !== 'low',
      powerPreference: 'high-performance',
    });
    this.renderer.setSize(w, h);
    this.renderer.setPixelRatio(this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, maxDpr));
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.06;
    this.renderer.shadowMap.enabled = !this.isSoftwareGl && this.settings.shadows;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.domElement.style.display = 'block';
    this.renderer.domElement.style.width = '100%';
    this.renderer.domElement.style.height = '100%';
    this.renderer.domElement.addEventListener('webglcontextlost', (e) => {
      e.preventDefault();
      this.callbacks.onToast('Graphics context paused — restoring scene...', 'warn');
    });
    this.container.appendChild(this.renderer.domElement);

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x74b9ff);
    this.scene.fog = new THREE.Fog(0x74b9ff, 26, this.settings.renderDistance * CHUNK_SIZE + 14);

    this.pmremGenerator = new THREE.PMREMGenerator(this.renderer);
    this.envRT = this.pmremGenerator.fromScene(new RoomEnvironment(), 0.04);
    this.scene.environment = this.envRT.texture;
    this.scene.environmentIntensity = preset === 'ultra' ? 0.52 : 0.45;

    this.camera = new THREE.PerspectiveCamera(this.settings.fov, Math.max(0.2, w / Math.max(1, h)), 0.06, 220);

    const atlas = getBlockAtlas().texture;
    // Strictly opaque solid voxel blocks with tiled UV greedy-mesh shader
    this.opaqueMat = new THREE.MeshStandardMaterial({
      map: atlas,
      vertexColors: true,
      roughness: 0.86,
      metalness: 0.04,
      transparent: false,
      alphaTest: 0,
      depthTest: true,
      depthWrite: true,
      side: THREE.FrontSide,
    });
    this.opaqueMat.customProgramCacheKey = () => 'voxel-greedy-atlas-v1';
    this.opaqueMat.onBeforeCompile = (shader) => {
      shader.vertexShader = shader.vertexShader
        .replace(
          '#include <common>',
          '#include <common>\nattribute vec4 aTileRect;\nvarying vec4 vTileRect;'
        )
        .replace(
          '#include <begin_vertex>',
          '#include <begin_vertex>\nvTileRect = aTileRect;'
        );
      shader.fragmentShader = shader.fragmentShader
        .replace(
          '#include <common>',
          '#include <common>\nvarying vec4 vTileRect;'
        )
        .replace(
          '#include <map_fragment>',
          `#ifdef USE_MAP
            vec2 tiledUv = vTileRect.xy + fract(vMapUv) * vTileRect.zw;
            vec4 sampledDiffuseColor = texture2D( map, tiledUv );
            diffuseColor *= sampledDiffuseColor;
          #endif`
        );
    };

    // Cutout blocks (foliage with gentle breeze sway, ladders, rails, crops, campfire flames)
    this.cutoutMat = new THREE.MeshStandardMaterial({
      map: atlas,
      vertexColors: true,
      roughness: 0.82,
      metalness: 0.04,
      transparent: false,
      alphaTest: 0.35,
      depthTest: true,
      depthWrite: true,
      side: THREE.DoubleSide,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    });
    this.cutoutMat.customProgramCacheKey = () => 'voxel-wind-cutout-v1';
    this.cutoutMat.onBeforeCompile = (shader) => {
      shader.uniforms.uWindTime = this.windUniform;
      shader.vertexShader = shader.vertexShader
        .replace(
          '#include <common>',
          '#include <common>\nattribute float aWind;\nuniform float uWindTime;'
        )
        .replace(
          '#include <begin_vertex>',
          `vec3 transformed = vec3( position );
          if (aWind > 0.01) {
            float phase = position.x * 0.68 + position.z * 0.91 + position.y * 0.45;
            transformed.x += sin(uWindTime * 2.1 + phase) * 0.032 * aWind;
            transformed.z += cos(uWindTime * 1.65 + phase) * 0.024 * aWind;
          }
          #ifdef USE_ALPHAHASH
            vPosition = vec3( position );
          #endif`
        );
    };
    // Translucent tinted glass panes: rendered after opaque & cutout geometry
    this.glassMat = new THREE.MeshStandardMaterial({
      map: atlas,
      vertexColors: true,
      roughness: 0.12,
      metalness: 0.08,
      transparent: true,
      opacity: 0.92,
      depthTest: true,
      depthWrite: false,
      side: THREE.FrontSide,
    });
    // Translucent water: rendered after glass, depth-tested against world geometry
    this.waterMat = new THREE.MeshStandardMaterial({
      map: atlas,
      vertexColors: true,
      transparent: true,
      opacity: 0.72,
      roughness: 0.14,
      metalness: 0.12,
      depthTest: true,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    // Molten glowing lava: opaque emissive fluid
    this.lavaMat = new THREE.MeshStandardMaterial({
      map: atlas,
      vertexColors: true,
      roughness: 0.42,
      metalness: 0.05,
      emissive: new THREE.Color(0xff4500),
      emissiveIntensity: 0.85,
      depthTest: true,
      depthWrite: true,
      side: THREE.DoubleSide,
    });

    // Sky Lighting
    this.hemiLight = new THREE.HemisphereLight(0xcfe8ff, 0x3b4d38, 0.74);
    this.scene.add(this.hemiLight);

    this.sunLight = new THREE.DirectionalLight(0xfff5df, 1.38);
    this.sunLight.castShadow = !this.isSoftwareGl && this.settings.shadows;
    this.sunLight.shadow.mapSize.set(shadowRes, shadowRes);
    this.sunLight.shadow.camera.near = 2;
    this.sunLight.shadow.camera.far = 110;
    const sd = 28;
    this.sunLight.shadow.camera.left = -sd;
    this.sunLight.shadow.camera.right = sd;
    this.sunLight.shadow.camera.top = sd;
    this.sunLight.shadow.camera.bottom = -sd;
    this.sunLight.shadow.bias = -0.0005;
    this.scene.add(this.sunLight);
    this.scene.add(this.sunLight.target);

    this.playerLight = new THREE.PointLight(0xffb703, 0, 14, 1.6);
    this.scene.add(this.playerLight);

    // Sun & Moon Discs
    this.sunMesh = new THREE.Mesh(
      new THREE.BoxGeometry(5, 5, 5),
      new THREE.MeshBasicMaterial({ color: 0xfef08a, fog: false })
    );
    this.moonMesh = new THREE.Mesh(
      new THREE.BoxGeometry(3.8, 3.8, 3.8),
      new THREE.MeshBasicMaterial({ color: 0xe2e8f0, fog: false })
    );
    this.scene.add(this.sunMesh, this.moonMesh);

    // Drifting Voxel Clouds
    this.cloudGroup = new THREE.Group();
    const cloudMat = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.72,
      fog: true,
    });
    const cloudGeo = new THREE.BoxGeometry(1, 1, 1);
    for (let i = 0; i < 22; i++) {
      const m = new THREE.Mesh(cloudGeo, cloudMat);
      m.scale.set(8 + (i % 4) * 4, 1.4, 5 + (i % 3) * 3);
      m.position.set(((i * 37) % 160) - 80, 52 + (i % 3) * 2, ((i * 53) % 160) - 80);
      this.cloudGroup.add(m);
    }
    this.cloudGroup.visible = this.settings.clouds;
    this.scene.add(this.cloudGroup);

    // Rain Particles
    const rainCount = 450;
    const rainPos = new Float32Array(rainCount * 3);
    for (let i = 0; i < rainCount; i++) {
      rainPos[i * 3] = (Math.random() - 0.5) * 36;
      rainPos[i * 3 + 1] = Math.random() * 24;
      rainPos[i * 3 + 2] = (Math.random() - 0.5) * 36;
    }
    const rainGeo = new THREE.BufferGeometry();
    rainGeo.setAttribute('position', new THREE.BufferAttribute(rainPos, 3));
    this.rainPoints = new THREE.Points(
      rainGeo,
      new THREE.PointsMaterial({ color: 0x93c5fd, size: 0.14, transparent: true, opacity: 0.65 })
    );
    this.rainPoints.visible = false;
    this.scene.add(this.rainPoints);

    // Block Selection Wireframe & 5-Stage Pixel Crack Overlay
    const boxEdges = new THREE.EdgesGeometry(new THREE.BoxGeometry(1.008, 1.008, 1.008));
    this.targetHighlight = new THREE.LineSegments(
      boxEdges,
      new THREE.LineBasicMaterial({ color: 0xfef08a })
    );
    this.targetHighlight.visible = false;
    this.targetHighlight.renderOrder = 3;
    this.scene.add(this.targetHighlight);

    this.crackTexture = getCrackOverlayTexture();
    this.crackOverlay = new THREE.Mesh(
      new THREE.BoxGeometry(1.014, 1.014, 1.014),
      new THREE.MeshBasicMaterial({
        map: this.crackTexture,
        transparent: true,
        opacity: 0.95,
        alphaTest: 0.05,
        depthWrite: false,
        polygonOffset: true,
        polygonOffsetFactor: -2,
      })
    );
    this.crackOverlay.visible = false;
    this.crackOverlay.renderOrder = 3;
    this.scene.add(this.crackOverlay);

    // Local Player Avatar
    this.localAvatar = createPlayerAvatarModel(
      this.worldData.player.skinId,
      undefined,
      this.settings.character
    );
    this.localAvatar.visible = false;
    this.scene.add(this.localAvatar);

    // First-person held item arm + off-hand group attached to camera
    this.heldItemGroup = new THREE.Group();
    this.offhandGroup = new THREE.Group();
    this.refreshHeldItemVisual(true);
    this.camera.add(this.heldItemGroup);
    this.camera.add(this.offhandGroup);
    this.scene.add(this.camera);

    // Pre-allocated InstancedMesh Pool for Block & Combat Particles (zero per-burst GPU leaks)
    this.particlePoolGeo = new THREE.BoxGeometry(0.14, 0.14, 0.14);
    this.particlePoolMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 0.82,
    });
    this.particlePoolMesh = new THREE.InstancedMesh(
      this.particlePoolGeo,
      this.particlePoolMat,
      this.MAX_PARTICLES
    );
    this.particlePoolMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.particlePoolMesh.frustumCulled = false;
    this.particlePoolMesh.count = 0;
    this.scene.add(this.particlePoolMesh);

    this.dropGeo = new THREE.BoxGeometry(0.28, 0.28, 0.28);
  }

  private refreshHeldItemVisual(force = false) {
    if (!this.heldItemGroup) return;
    const held = this.getHeldItem();
    const isBroken = Boolean(
      held &&
        ITEMS3D[held.itemId]?.maxDurability &&
        typeof held.durability === 'number' &&
        held.durability <= 0
    );
    const nextKey = held ? `${held.itemId}:${isBroken ? '0' : 'ok'}` : 'hand';
    if (!force && nextKey === this.lastHeldRenderKey) return;
    this.lastHeldRenderKey = nextKey;

    if (this.localAvatar) {
      attachAvatarHeldItem(this.localAvatar, held?.itemId || null, isBroken);
    }

    while (this.heldItemGroup.children.length > 0) {
      const child = this.heldItemGroup.children.pop()!;
      disposeObject3D(child);
    }

    const skinColor = this.settings.character?.skinTone || '#eab68b';
    const armMesh = new THREE.Mesh(
      new THREE.BoxGeometry(0.16, 0.16, 0.42),
      new THREE.MeshStandardMaterial({ color: skinColor, roughness: 0.8 })
    );
    armMesh.position.set(0.36, -0.34, -0.45);
    armMesh.rotation.set(0.25, -0.35, 0);
    this.heldItemGroup.add(armMesh);

    if (this.offhandGroup) {
      const off = this.worldData.player.offhandSlot || null;
      const offBroken = Boolean(
        off &&
          ITEMS3D[off.itemId]?.maxDurability &&
          typeof off.durability === 'number' &&
          off.durability <= 0
      );
      const offKey = off ? `${off.itemId}:${offBroken ? '0' : 'ok'}` : 'none';
      if (force || offKey !== this.lastOffhandRenderKey) {
        this.lastOffhandRenderKey = offKey;
        while (this.offhandGroup.children.length > 0) {
          const child = this.offhandGroup.children.pop()!;
          disposeObject3D(child);
        }
        if (off) {
          const offDef = ITEMS3D[off.itemId];
          const offModel = createHeldItemModel3D(off.itemId, offBroken);
          if (offDef?.toolKind === 'shield' || off.itemId === 'shield') {
            offModel.position.set(-0.36, -0.25, -0.52);
            offModel.rotation.set(0.08, 0.36, -0.06);
          } else if (offDef?.placeBlock !== undefined) {
            offModel.position.set(-0.34, -0.22, -0.55);
            offModel.rotation.set(0.25, -0.55, -0.1);
          } else {
            offModel.position.set(-0.34, -0.21, -0.55);
            offModel.rotation.set(0.18, 0.35, -0.12);
          }
          this.offhandGroup.add(offModel);
        }
      }
    }

    if (held) {
      const def = ITEMS3D[held.itemId];
      const model = createHeldItemModel3D(held.itemId, isBroken);
      if (def.toolKind === 'bow') {
        model.position.set(0.32, -0.14, -0.58);
        model.rotation.set(0.08, -0.18, 0.08);
      } else if (def.toolKind === 'sword') {
        model.position.set(0.34, -0.12, -0.62);
        model.rotation.set(-0.35, -0.25, 0.18);
      } else if (def.toolKind === 'fishing_rod') {
        model.position.set(0.34, -0.14, -0.62);
        model.rotation.set(-0.28, -0.22, 0.14);
      } else if (def.toolKind === 'shield') {
        model.position.set(0.34, -0.22, -0.55);
        model.rotation.set(0.08, -0.36, 0.06);
      } else if (def.toolKind && def.toolKind !== 'bucket') {
        model.position.set(0.34, -0.14, -0.62);
        model.rotation.set(-0.35, -0.25, 0.18);
      } else if (def.placeBlock !== undefined) {
        model.position.set(0.35, -0.20, -0.58);
        model.rotation.set(0.25, 0.55, 0.1);
      } else {
        model.position.set(0.34, -0.18, -0.58);
        model.rotation.set(0.18, -0.35, 0.12);
      }
      this.heldItemGroup.add(model);
    }
  }

  private handleResize = () => {
    if (this.disposed) return;
    const w = Math.max(1, this.container.clientWidth || window.innerWidth);
    const h = Math.max(1, this.container.clientHeight || window.innerHeight);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h, false);
  };

  private handleOrientationResize = () => {
    window.setTimeout(this.handleResize, 60);
    window.setTimeout(this.handleResize, 220);
  };

  public applySettings(next: VoxelSettings) {
    const prevRenderDist = this.settings.renderDistance;
    const prevPreset = this.settings.graphicsPreset;
    const prevSkin = this.settings.skinId;
    const prevChar = this.settings.character;
    this.settings = next;

    const preset = next.graphicsPreset || 'high';
    if (preset !== prevPreset && !this.isSoftwareGl) {
      const maxDpr = preset === 'low' ? 1 : preset === 'medium' ? 1.35 : preset === 'ultra' ? 2 : 1.75;
      this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, maxDpr));
      const shadowRes = preset === 'ultra' ? 2048 : preset === 'high' ? 1024 : 512;
      if (this.sunLight.shadow.mapSize.width !== shadowRes) {
        this.sunLight.shadow.mapSize.set(shadowRes, shadowRes);
        this.sunLight.shadow.map?.dispose();
        this.sunLight.shadow.map = null;
      }
      this.scene.environmentIntensity = preset === 'ultra' ? 0.52 : 0.45;
      this.handleResize();
    }

    this.camera.fov = next.fov;
    this.camera.updateProjectionMatrix();
    this.cloudGroup.visible = next.clouds;
    this.sunLight.castShadow = !this.isSoftwareGl && next.shadows;
    this.renderer.shadowMap.enabled = !this.isSoftwareGl && next.shadows;

    if (this.scene.fog instanceof THREE.Fog) {
      this.scene.fog.far = next.renderDistance * CHUNK_SIZE + 14;
    }

    if (next.skinId !== prevSkin || next.character !== prevChar) {
      this.worldData.player.skinId = next.skinId;
      this.scene.remove(this.localAvatar);
      disposeObject3D(this.localAvatar);
      this.localAvatar = createPlayerAvatarModel(next.skinId, undefined, next.character);
      this.localAvatar.visible = this.cameraMode !== 'first';
      const held = this.getHeldItem();
      const heldBroken = Boolean(
        held &&
          ITEMS3D[held.itemId]?.maxDurability &&
          typeof held.durability === 'number' &&
          held.durability <= 0
      );
      attachAvatarHeldItem(this.localAvatar, held?.itemId || null, heldBroken);
      this.scene.add(this.localAvatar);
    }

    if (next.renderDistance !== prevRenderDist) {
      this.updateLoadedChunks();
    }
  }

  public setPaused(p: boolean) {
    this.paused = p;
    if (p) {
      this.moveX = 0;
      this.moveZ = 0;
      this.sprint = false;
      this.crouch = false;
      this.isBreaking = false;
      this.attackHeld = false;
      this.isDrawingBow = false;
      this.bowCharge = 0;
      this.breakProgress = 0;
      this.breakStage = 0;
      this.crackOverlay.visible = false;
    }
  }

  public setMoveInput(mx: number, mz: number, sprint = false, crouch?: boolean) {
    this.moveX = mx;
    this.moveZ = mz;
    this.sprint = crouch ? false : sprint;
    if (typeof crouch === 'boolean') {
      this.crouch = crouch;
    }
  }

  public setCrouch(crouch: boolean) {
    this.crouch = crouch;
    if (crouch) this.sprint = false;
  }

  public updateRemoteVoiceStates(states: Record<string, VoicePeerBadge>) {
    this.remoteVoiceBadges.clear();
    for (const [uid, badge] of Object.entries(states)) {
      this.remoteVoiceBadges.set(uid, badge);
    }
    for (const [uid, entry] of this.remotePlayers.entries()) {
      const np = entry.mesh.userData.nameplate as THREE.Sprite | undefined;
      if (np) {
        updateNameplateBadge(np, entry.state.name, this.remoteVoiceBadges.get(uid) || 'none');
      }
    }
  }

  public addLookDelta(dx: number, dy: number) {
    const sens = 0.0024 * this.settings.lookSensitivity;
    this.yaw -= dx * sens;
    this.pitch = Math.max(-1.48, Math.min(1.48, this.pitch - dy * sens));
  }

  public jump() {
    if (this.paused || this.isDead) return;
    if (this.ridingCartId) {
      this.dismountMinecart();
      return;
    }
    const blockAtFeet = this.getBlock(Math.floor(this.px), Math.floor(this.py + 0.3), Math.floor(this.pz));
    if (blockAtFeet === BlockId.WATER || BLOCKS[blockAtFeet].climbable) {
      this.vy = 4.8;
      return;
    }
    if (this.onGround || this.worldData.meta.mode === 'creative') {
      this.vy = 8.4;
      this.onGround = false;
      soundEngine.playJump();
    }
  }

  public toggleCameraMode() {
    this.cameraMode =
      this.cameraMode === 'first'
        ? 'third_rear'
        : this.cameraMode === 'third_rear'
          ? 'third_front'
          : 'first';
    this.localAvatar.visible = this.cameraMode !== 'first';
    this.heldItemGroup.visible = this.cameraMode === 'first';
    this.emitHud();
  }

  public adjustCameraZoom(delta: number) {
    this.desiredThirdPersonDist = Math.max(2.2, Math.min(6.5, this.desiredThirdPersonDist + delta));
    if (this.cameraMode !== 'first') {
      this.thirdPersonDist = Math.min(this.thirdPersonDist, this.desiredThirdPersonDist);
    }
    this.emitHud();
  }

  public selectHotbar(index: number) {
    this.worldData.player.selectedHotbar = Math.max(0, Math.min(8, index));
    this.breakProgress = 0;
    this.breakStage = 0;
    this.breakTargetKey = '';
    this.breakSoundAccum = 0;
    this.breakParticleAccum = 0;
    this.crackOverlay.visible = false;
    this.lastWarnedKey = '';
    this.refreshHeldItemVisual();
    this.emitHud();
  }

  public getBlock = (wx: number, wy: number, wz: number): BlockId => {
    if (wy < MIN_Y || wy >= MAX_Y) return BlockId.AIR;
    const cx = Math.floor(wx / CHUNK_SIZE);
    const cz = Math.floor(wz / CHUNK_SIZE);
    const loaded = this.chunks.get(`${cx},${cz}`);
    if (!loaded) {
      const edit = this.blockEdits.get(`${wx},${wy},${wz}`);
      return edit !== undefined ? edit : BlockId.AIR;
    }
    const lx = ((wx % CHUNK_SIZE) + CHUNK_SIZE) % CHUNK_SIZE;
    const lz = ((wz % CHUNK_SIZE) + CHUNK_SIZE) % CHUNK_SIZE;
    return loaded.data.get(lx, wy, lz);
  };

  public getFluidLevel = (wx: number, wy: number, wz: number): number => {
    return this.fluidLevels.get(`${wx},${wy},${wz}`) ?? 0;
  };

  private enqueueFluidArea(wx: number, wy: number, wz: number) {
    const offsets: [number, number, number][] = [
      [0, 0, 0],
      [1, 0, 0],
      [-1, 0, 0],
      [0, 1, 0],
      [0, -1, 0],
      [0, 0, 1],
      [0, 0, -1],
    ];
    for (const [dx, dy, dz] of offsets) {
      const nx = wx + dx;
      const ny = wy + dy;
      const nz = wz + dz;
      if (ny <= MIN_Y || ny >= MAX_Y) continue;
      const nid = this.getBlock(nx, ny, nz);
      if (nid === BlockId.WATER || nid === BlockId.LAVA) {
        this.activeFluidCells.add(`${nx},${ny},${nz}`);
      }
    }
  }

  private setFluidCell(wx: number, wy: number, wz: number, id: BlockId, level: number) {
    const key = `${wx},${wy},${wz}`;
    if (id === BlockId.WATER || id === BlockId.LAVA) {
      if (level <= 0) this.fluidLevels.delete(key);
      else this.fluidLevels.set(key, level);
    } else {
      this.fluidLevels.delete(key);
    }
    this.setBlock(wx, wy, wz, id, false, true);
    this.activeFluidCells.add(key);
  }

  public setBlock(
    wx: number,
    wy: number,
    wz: number,
    id: BlockId,
    notifyNet = true,
    keepFluidLevel = false
  ) {
    if (wy <= MIN_Y || wy >= MAX_Y) return;
    const key = `${wx},${wy},${wz}`;
    this.blockEdits.set(key, id);
    this.worldData.blockEdits[key] = id;
    if (!keepFluidLevel && id !== BlockId.WATER && id !== BlockId.LAVA) {
      this.fluidLevels.delete(key);
    }
    if (id !== BlockId.CAULDRON) this.cauldronWater.delete(key);
    if (id !== BlockId.STONE_BUTTON) this.activeButtons.delete(key);
    if (id !== BlockId.PRESSURE_PLATE) this.activePlates.delete(key);
    if (id !== BlockId.TNT) this.tntFuses.delete(key);
    if (id !== BlockId.PISTON) this.pistonExtended.delete(key);
    if (
      BLOCKS[id]?.redstone ||
      id === BlockId.DOOR_CLOSED ||
      id === BlockId.DOOR_OPEN ||
      id === BlockId.FENCE_GATE_CLOSED ||
      id === BlockId.FENCE_GATE_OPEN ||
      id === BlockId.AIR
    ) {
      this.redstoneDirty = true;
    }

    const cx = Math.floor(wx / CHUNK_SIZE);
    const cz = Math.floor(wz / CHUNK_SIZE);
    const lx = ((wx % CHUNK_SIZE) + CHUNK_SIZE) % CHUNK_SIZE;
    const lz = ((wz % CHUNK_SIZE) + CHUNK_SIZE) % CHUNK_SIZE;

    const loaded = this.chunks.get(`${cx},${cz}`);
    if (loaded) {
      loaded.data.set(lx, wy, lz, id);
      this.rebuildChunkMesh(cx, cz);
      if (lx === 0) this.rebuildChunkMesh(cx - 1, cz);
      if (lx === CHUNK_SIZE - 1) this.rebuildChunkMesh(cx + 1, cz);
      if (lz === 0) this.rebuildChunkMesh(cx, cz - 1);
      if (lz === CHUNK_SIZE - 1) this.rebuildChunkMesh(cx, cz + 1);
    }

    this.enqueueFluidArea(wx, wy, wz);

    if (notifyNet) {
      this.callbacks.onBlockEdited?.(wx, wy, wz, id);
    }
  }

  public applyRemoteBlockEdit(wx: number, wy: number, wz: number, id: BlockId) {
    const key = `${wx},${wy},${wz}`;
    if (key === this.breakTargetKey && id === BlockId.AIR) {
      this.breakProgress = 0;
      this.breakStage = 0;
      this.crackOverlay.visible = false;
      this.spawnParticles(wx + 0.5, wy + 0.5, wz + 0.5, 0x9ca3af, 6);
    }
    this.setBlock(wx, wy, wz, id, false);
  }

  public applyRemotePlayers(players: RemotePlayer3D[]) {
    const activeIds = new Set(players.map((p) => p.uid));
    for (const [uid, entry] of this.remotePlayers.entries()) {
      if (!activeIds.has(uid)) {
        this.scene.remove(entry.mesh);
        disposeObject3D(entry.mesh);
        this.remotePlayers.delete(uid);
      }
    }
    for (const rp of players) {
      const badge = this.remoteVoiceBadges.get(rp.uid) || 'none';
      const existing = this.remotePlayers.get(rp.uid);
      if (!existing) {
        const mesh = createPlayerAvatarModel(rp.skinId, rp.name);
        const np = mesh.userData.nameplate as THREE.Sprite | undefined;
        if (np) updateNameplateBadge(np, rp.name, badge);
        attachAvatarHeldItem(mesh, rp.heldItem || null);
        mesh.position.set(rp.x, rp.y, rp.z);
        this.scene.add(mesh);
        this.remotePlayers.set(rp.uid, { state: { ...rp }, mesh });
      } else {
        existing.state = { ...rp };
        const np = existing.mesh.userData.nameplate as THREE.Sprite | undefined;
        if (np) updateNameplateBadge(np, rp.name, badge);
        attachAvatarHeldItem(existing.mesh, rp.heldItem || null);
      }
    }
  }

  public applyRemoteMinecart(cart: MinecartEntity) {
    const idx = this.minecarts.findIndex((m) => m.id === cart.id);
    if (idx >= 0) {
      if (this.ridingCartId !== cart.id) {
        this.minecarts[idx] = { ...cart };
      }
    } else {
      this.minecarts.push({ ...cart });
    }
    this.syncMinecartMeshes();
  }

  public applyRemoteClock(day: number, timeOfDay: number, weather: WeatherMode) {
    this.worldData.meta.day = day;
    this.worldData.timeOfDay = timeOfDay;
    this.worldData.weather = weather;
  }

  public getWorldClockAndWeather() {
    return {
      day: this.worldData.meta.day,
      timeOfDay: this.worldData.timeOfDay,
      weather: this.worldData.weather,
    };
  }

  public getPlayerNetState() {
    return {
      x: this.px,
      y: this.py,
      z: this.pz,
      yaw: this.yaw,
      skinId: this.worldData.player.skinId,
      isMoving: Math.hypot(this.vx, this.vz) > 0.25,
      ridingCartId: this.ridingCartId,
      heldItem: this.getHeldItem()?.itemId || null,
    };
  }

  public addMapMarker(name: string, x: number, z: number, color = '#f43f5e') {
    if (!this.worldData.markers) this.worldData.markers = [];
    this.worldData.markers.push({
      id: `mk_${Date.now().toString(36)}`,
      name: name.trim().slice(0, 20) || 'Waypoint',
      x: Math.round(x),
      z: Math.round(z),
      color,
    });
    soundEngine.playUiClick();
    this.emitHud();
  }

  public removeMapMarker(id: string) {
    this.worldData.markers = (this.worldData.markers || []).filter((m) => m.id !== id);
    soundEngine.playUiClick();
    this.emitHud();
  }

  public getMiniMapSample(radius = 36): MiniMapSample {
    const centerX = Math.floor(this.px);
    const centerZ = Math.floor(this.pz);
    const size = radius * 2 + 1;
    const colors = new Uint8ClampedArray(size * size * 4);
    const seed = this.worldData.meta.seed;

    for (let dz = -radius; dz <= radius; dz++) {
      const wz = centerZ + dz;
      for (let dx = -radius; dx <= radius; dx++) {
        const wx = centerX + dx;
        const idx = ((dz + radius) * size + (dx + radius)) * 4;
        const inVillage = Math.abs(wx) <= 23 && Math.abs(wz) <= 23;
        let r = 72;
        let g = 148;
        let b = 60;

        if (inVillage) {
          const surface = this.getBlock(wx, VILLAGE_GROUND_Y, wz);
          const wall = this.getBlock(wx, VILLAGE_GROUND_Y + 1, wz);
          if (surface === BlockId.WATER) {
            r = 37; g = 99; b = 235;
          } else if (surface === BlockId.COBBLESTONE) {
            r = 128; g = 136; b = 148;
          } else if (surface === BlockId.FARMLAND) {
            r = 120; g = 74; b = 38;
          } else if (wall === BlockId.BRICKS || wall === BlockId.OAK_PLANKS || wall === BlockId.STONE || wall === BlockId.DOOR_CLOSED || wall === BlockId.DOOR_OPEN) {
            r = 180; g = 112; b = 66;
          } else if (wall === BlockId.FENCE || wall === BlockId.FENCE_GATE_CLOSED || wall === BlockId.FENCE_GATE_OPEN) {
            r = 154; g = 104; b = 58;
          } else {
            r = 84; g = 166; b = 72;
          }
        } else {
          const biome = getBiomeAt3D(wx, wz, seed);
          const h = getTerrainHeightAt(wx, wz, seed);
          if (h < 18 || biome === 'ocean') {
            r = 37; g = 99; b = 235;
          } else if (biome === 'desert') {
            r = 228; g = 200; b = 130;
          } else if (biome === 'badlands') {
            r = 196; g = 92; b = 52;
          } else if (biome === 'savanna') {
            r = 163; g = 152; b = 74;
          } else if (biome === 'jungle') {
            r = 22; g = 138; b = 56;
          } else if (biome === 'swamp') {
            r = 68; g = 104; b = 72;
          } else if (biome === 'taiga') {
            r = 36; g = 88; b = 62;
          } else if (biome === 'cherry_grove') {
            r = 236; g = 132; b = 182;
          } else if (biome === 'birch_forest') {
            r = 120; g = 176; b = 82;
          } else if (biome === 'mountain') {
            r = h >= 36 ? 226 : 124; g = h >= 36 ? 236 : 132; b = h >= 36 ? 245 : 142;
          } else if (biome === 'forest') {
            r = 45; g = 116; b = 54;
          } else {
            r = 76; g = 158; b = 64;
          }
        }

        colors[idx] = r;
        colors[idx + 1] = g;
        colors[idx + 2] = b;
        colors[idx + 3] = 255;
      }
    }

    return {
      centerX,
      centerZ,
      radius,
      size,
      colors,
      remotePlayers: Array.from(this.remotePlayers.values()).map((e) => ({
        name: e.state.name,
        x: e.state.x,
        z: e.state.z,
      })),
      creatures: this.creatures.map((c) => ({
        kind: c.kind,
        hostile: c.hostile,
        x: c.x,
        z: c.z,
      })),
    };
  }

  private updateLoadedChunks(immediateAll = false) {
    const pcx = Math.floor(this.px / CHUNK_SIZE);
    const pcz = Math.floor(this.pz / CHUNK_SIZE);
    const rd = this.settings.renderDistance;

    const wanted = new Set<string>();
    for (let dx = -rd; dx <= rd; dx++) {
      for (let dz = -rd; dz <= rd; dz++) {
        wanted.add(`${pcx + dx},${pcz + dz}`);
      }
    }

    for (const [key, ch] of this.chunks.entries()) {
      if (!wanted.has(key)) {
        if (ch.opaqueMesh) {
          this.scene.remove(ch.opaqueMesh);
          ch.opaqueMesh.geometry.dispose();
        }
        if (ch.cutoutMesh) {
          this.scene.remove(ch.cutoutMesh);
          ch.cutoutMesh.geometry.dispose();
        }
        if (ch.glassMesh) {
          this.scene.remove(ch.glassMesh);
          ch.glassMesh.geometry.dispose();
        }
        if (ch.waterMesh) {
          this.scene.remove(ch.waterMesh);
          ch.waterMesh.geometry.dispose();
        }
        if (ch.lavaMesh) {
          this.scene.remove(ch.lavaMesh);
          ch.lavaMesh.geometry.dispose();
        }
        this.chunks.delete(key);
        this.dirtyChunkSet.delete(key);
      }
    }

    const dirtyToRebuild = new Set<string>();
    for (let dx = -rd; dx <= rd; dx++) {
      for (let dz = -rd; dz <= rd; dz++) {
        const cx = pcx + dx;
        const cz = pcz + dz;
        const key = `${cx},${cz}`;
        if (!this.chunks.has(key)) {
          const data = generateChunk(cx, cz, this.worldData.meta.seed, this.blockEdits);
          this.chunks.set(key, {
            data,
            opaqueMesh: null,
            cutoutMesh: null,
            glassMesh: null,
            waterMesh: null,
            lavaMesh: null,
          });
          dirtyToRebuild.add(key);
          // Rebuild neighboring chunk edges so seams never show missing or stale faces
          for (const [nx, nz] of [
            [cx - 1, cz],
            [cx + 1, cz],
            [cx, cz - 1],
            [cx, cz + 1],
          ]) {
            const nKey = `${nx},${nz}`;
            if (this.chunks.has(nKey)) {
              dirtyToRebuild.add(nKey);
            }
          }
        }
      }
    }

    if (immediateAll) {
      for (const key of dirtyToRebuild) {
        const [cxStr, czStr] = key.split(',');
        this.rebuildChunkMesh(Number(cxStr), Number(czStr));
      }
      this.dirtyChunkQueue.length = 0;
      this.dirtyChunkSet.clear();
      return;
    }

    // Build player's standing chunk immediately, queue outer chunks nearest-first
    const sorted = Array.from(dirtyToRebuild).sort((a, b) => {
      const [ax, az] = a.split(',').map(Number);
      const [bx, bz] = b.split(',').map(Number);
      const da = (ax - pcx) * (ax - pcx) + (az - pcz) * (az - pcz);
      const db = (bx - pcx) * (bx - pcx) + (bz - pcz) * (bz - pcz);
      return da - db;
    });

    for (const key of sorted) {
      const [cxStr, czStr] = key.split(',');
      const cx = Number(cxStr);
      const cz = Number(czStr);
      if (Math.abs(cx - pcx) <= 1 && Math.abs(cz - pcz) <= 1) {
        this.dirtyChunkSet.delete(key);
        this.rebuildChunkMesh(cx, cz);
      } else if (!this.dirtyChunkSet.has(key)) {
        this.dirtyChunkSet.add(key);
        this.dirtyChunkQueue.push(key);
      }
    }
  }

  private processDirtyChunkQueue(budget = 2) {
    let rebuilt = 0;
    while (rebuilt < budget && this.dirtyChunkQueue.length > 0) {
      const key = this.dirtyChunkQueue.shift()!;
      this.dirtyChunkSet.delete(key);
      if (!this.chunks.has(key)) continue;
      const [cxStr, czStr] = key.split(',');
      this.rebuildChunkMesh(Number(cxStr), Number(czStr));
      rebuilt++;
    }
  }

  private rebuildChunkMesh(cx: number, cz: number) {
    const ch = this.chunks.get(`${cx},${cz}`);
    if (!ch) return;

    if (ch.opaqueMesh) {
      this.scene.remove(ch.opaqueMesh);
      ch.opaqueMesh.geometry.dispose();
      ch.opaqueMesh = null;
    }
    if (ch.cutoutMesh) {
      this.scene.remove(ch.cutoutMesh);
      ch.cutoutMesh.geometry.dispose();
      ch.cutoutMesh = null;
    }
    if (ch.glassMesh) {
      this.scene.remove(ch.glassMesh);
      ch.glassMesh.geometry.dispose();
      ch.glassMesh = null;
    }
    if (ch.waterMesh) {
      this.scene.remove(ch.waterMesh);
      ch.waterMesh.geometry.dispose();
      ch.waterMesh = null;
    }
    if (ch.lavaMesh) {
      this.scene.remove(ch.lavaMesh);
      ch.lavaMesh.geometry.dispose();
      ch.lavaMesh = null;
    }

    const { opaque, cutout, glass, water, lava } = buildChunkGeometry(
      cx,
      cz,
      this.getBlock,
      this.getFluidLevel
    );
    const useShadows = !this.isSoftwareGl && this.settings.shadows;
    if (opaque) {
      const m = new THREE.Mesh(opaque, this.opaqueMat);
      m.castShadow = useShadows;
      m.receiveShadow = useShadows;
      m.frustumCulled = true;
      m.renderOrder = 0;
      this.scene.add(m);
      ch.opaqueMesh = m;
    }
    if (cutout) {
      const cm = new THREE.Mesh(cutout, this.cutoutMat);
      cm.castShadow = useShadows;
      cm.receiveShadow = useShadows;
      cm.frustumCulled = true;
      cm.renderOrder = 0;
      this.scene.add(cm);
      ch.cutoutMesh = cm;
    }
    if (glass) {
      const gm = new THREE.Mesh(glass, this.glassMat);
      gm.receiveShadow = useShadows;
      gm.frustumCulled = true;
      gm.renderOrder = 1;
      this.scene.add(gm);
      ch.glassMesh = gm;
    }
    if (water) {
      const wm = new THREE.Mesh(water, this.waterMat);
      wm.receiveShadow = useShadows;
      wm.frustumCulled = true;
      wm.renderOrder = 2;
      this.scene.add(wm);
      ch.waterMesh = wm;
    }
    if (lava) {
      const lm = new THREE.Mesh(lava, this.lavaMat);
      lm.receiveShadow = useShadows;
      lm.frustumCulled = true;
      lm.renderOrder = 0;
      this.scene.add(lm);
      ch.lavaMesh = lm;
    }
  }

  private spawnInitialVillageAnimals() {
    const kinds: CreatureKind[] = ['cow', 'cow', 'sheep', 'sheep', 'pig', 'chicken', 'chicken'];
    kinds.forEach((kind, i) => {
      const x = -15 + (i % 4) * 2.4;
      const z = -6 + Math.floor(i / 4) * 2.2;
      this.spawnCreature(kind, x, VILLAGE_GROUND_Y + 1, z, false);
    });
  }

  private spawnCreature(
    kind: CreatureKind,
    x: number,
    y: number,
    z: number,
    hostile: boolean,
    isBaby = false
  ) {
    const maxHp =
      kind === 'golem'
        ? 40
        : kind === 'enderman'
          ? 34
          : kind === 'stalker'
            ? 24
            : kind === 'zombie'
              ? 22
              : kind === 'creeper'
                ? 20
                : kind === 'skeleton'
                  ? 18
                  : kind === 'spider' || kind === 'wisp' || kind === 'wolf'
                    ? 16
                    : kind === 'slime' || kind === 'cow'
                      ? 14
                      : 10;
    const entity: CreatureEntity = {
      id: `cr_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
      kind,
      hostile,
      x,
      y,
      z,
      vx: 0,
      vy: 0,
      vz: 0,
      yaw: Math.random() * Math.PI * 2,
      hp: maxHp,
      maxHp,
      hunger: 80,
      hasProduce: kind === 'cow' || kind === 'chicken' || kind === 'sheep',
      tamed: false,
      fuseTimer: 0,
      isBaby,
      growthTimer: isBaby ? 90 : 0,
      animTime: Math.random() * 10,
      stateTimer: 1 + Math.random() * 3,
      attackCooldown: 0,
      hitFlash: 0,
      aiState: 'idle',
      lostSightTimer: 0,
      avoidDir: Math.random() < 0.5 ? 1 : -1,
    };
    const mesh = createCreatureModel(kind);
    if (isBaby) mesh.scale.setScalar(0.58);
    // Cache flashable child materials once so stepCreatures does zero tree traversal per frame
    const flashMeshes: FlashMeshEntry[] = [];
    mesh.traverse((child) => {
      if (child instanceof THREE.Mesh && child.material instanceof THREE.MeshStandardMaterial) {
        flashMeshes.push({
          mat: child.material,
          origEmissive: child.material.emissive.getHex(),
          origIntensity: child.material.emissiveIntensity,
        });
      }
    });
    mesh.userData.flashMeshes = flashMeshes;
    mesh.userData.wasFlashing = false;
    const hbYOffset =
      kind === 'golem' ? 2.45 : kind === 'spider' || kind === 'pig' || kind === 'chicken' ? 1.35 : 2.15;
    const healthBar = createCreatureHealthBarSprite(maxHp, maxHp, hostile, hbYOffset);
    mesh.add(healthBar);
    mesh.userData.healthBar = healthBar;
    mesh.position.set(x, y, z);
    this.scene.add(mesh);
    this.creatures.push(entity);
    this.creatureMeshes.set(entity.id, mesh);
  }

  private syncMinecartMeshes() {
    const ids = new Set(this.minecarts.map((m) => m.id));
    for (const [id, mesh] of this.minecartMeshes.entries()) {
      if (!ids.has(id)) {
        this.scene.remove(mesh);
        disposeObject3D(mesh);
        this.minecartMeshes.delete(id);
      }
    }
    for (const cart of this.minecarts) {
      let mesh = this.minecartMeshes.get(cart.id);
      if (!mesh) {
        mesh = createMinecartModel();
        this.scene.add(mesh);
        this.minecartMeshes.set(cart.id, mesh);
      }
      mesh.position.set(cart.x, cart.y, cart.z);
      mesh.rotation.y = cart.yaw;
    }
  }

  public setBreaking(active: boolean) {
    this.isBreaking = active;
    if (!active) {
      this.breakProgress = 0;
      this.breakStage = 0;
      this.breakTargetKey = '';
      this.breakSoundAccum = 0;
      this.breakParticleAccum = 0;
      this.crackOverlay.visible = false;
    }
  }

  private getEnchantLevel(slot: InventorySlot | null | undefined, id: EnchantmentId): number {
    return slot?.enchants?.[id] ?? 0;
  }

  private damageHeldTool(amount = 1) {
    if (this.worldData.meta.mode === 'creative') return;
    const idx = this.worldData.player.selectedHotbar;
    const slot = this.worldData.player.hotbar[idx];
    if (!slot) return;
    const def = ITEMS3D[slot.itemId];
    if (!def?.maxDurability) return;

    const unbreaking = this.getEnchantLevel(slot, 'unbreaking');
    if (unbreaking > 0 && Math.random() < unbreaking / (unbreaking + 1)) {
      return;
    }

    const cur = slot.durability ?? def.maxDurability;
    if (cur <= 0) return;

    const next = Math.max(0, cur - amount);
    slot.durability = next;
    slot.maxDurability = slot.maxDurability ?? def.maxDurability;
    if (next === 0) {
      soundEngine.playToolBreak();
      this.callbacks.onToast(`${def.name} broke! Repair it at Crafting Bench.`, 'warn');
    }
  }

  private triggerVibration(ms: number) {
    if (!this.settings.combat?.vibration) return;
    if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
      try {
        navigator.vibrate(ms);
      } catch {
        // Ignore vibration unsupported error
      }
    }
  }

  private spawnDamagePopup(x: number, y: number, z: number, amount: number, crit: boolean) {
    const sprite = createDamagePopupSprite(amount, crit);
    sprite.position.set(x + (Math.random() - 0.5) * 0.25, y, z + (Math.random() - 0.5) * 0.25);
    this.scene.add(sprite);
    this.damagePopups.push({
      sprite,
      vy: crit ? 2.1 : 1.6,
      life: 0.72,
      maxLife: 0.72,
    });
  }

  private spawnSlashArc(colorHex: number, heavy: boolean) {
    if (this.slashArcMesh) {
      this.scene.remove(this.slashArcMesh);
      this.slashArcMesh.geometry.dispose();
      (this.slashArcMesh.material as THREE.Material).dispose();
      this.slashArcMesh = null;
    }
    const geo = new THREE.RingGeometry(0.45, heavy ? 1.15 : 0.95, 14, 1, -0.8, 1.6);
    const mat = new THREE.MeshBasicMaterial({
      color: colorHex,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.85,
      depthWrite: false,
    });
    const arc = new THREE.Mesh(geo, mat);
    const dist = 1.15;
    arc.position.set(
      this.px - Math.sin(this.yaw) * Math.cos(this.pitch) * dist,
      this.py + 1.38 + Math.sin(this.pitch) * dist,
      this.pz - Math.cos(this.yaw) * Math.cos(this.pitch) * dist
    );
    arc.rotation.order = 'YXZ';
    arc.rotation.y = this.yaw;
    arc.rotation.x = Math.PI / 2 + (heavy ? 0.35 : -0.2);
    arc.rotation.z = heavy ? 0.65 : -0.35;
    this.scene.add(arc);
    this.slashArcMesh = arc;
    this.slashArcTimer = 0.16;
  }

  private hasLineOfSight(
    x0: number,
    y0: number,
    z0: number,
    x1: number,
    y1: number,
    z1: number
  ): boolean {
    const dx = x1 - x0;
    const dy = y1 - y0;
    const dz = z1 - z0;
    const dist = Math.hypot(dx, dy, dz);
    if (dist < 0.35) return true;
    const steps = Math.ceil(dist / 0.28);
    for (let i = 1; i < steps; i++) {
      const t = i / steps;
      const sx = Math.floor(x0 + dx * t);
      const sy = Math.floor(y0 + dy * t);
      const sz = Math.floor(z0 + dz * t);
      const id = this.getBlock(sx, sy, sz);
      if (id === BlockId.AIR || id === BlockId.WATER || id === BlockId.LAVA || id === BlockId.TORCH) continue;
      const def = BLOCKS[id];
      if (
        def.solid &&
        !def.fence &&
        !def.crop &&
        id !== BlockId.OAK_LEAVES &&
        id !== BlockId.PINE_LEAVES &&
        id !== BlockId.BIRCH_LEAVES &&
        id !== BlockId.JUNGLE_LEAVES &&
        id !== BlockId.ACACIA_LEAVES &&
        id !== BlockId.CHERRY_LEAVES
      ) {
        return false;
      }
      if (sy > MIN_Y && this.getBlock(sx, sy - 1, sz) === BlockId.DOOR_CLOSED) {
        return false;
      }
    }
    return true;
  }

  private applyDamageToCreature(
    target: CreatureEntity,
    dmg: number,
    knockback: number,
    crit: boolean,
    knockDirX?: number,
    knockDirZ?: number
  ) {
    if (target.dyingTimer && target.dyingTimer > 0) return;
    target.hp = Math.max(0, target.hp - dmg);
    target.hitFlash = 0.24;
    target.vy = crit ? 4.4 : 3.4;

    const dx = knockDirX ?? target.x - this.px;
    const dz = knockDirZ ?? target.z - this.pz;
    const dist = Math.max(0.1, Math.hypot(dx, dz));
    target.vx = (dx / dist) * knockback;
    target.vz = (dz / dist) * knockback;

    if (crit) soundEngine.playCritHit();
    else soundEngine.playHitMonster();

    this.triggerVibration(crit ? 38 : 22);
    this.spawnParticles(target.x, target.y + 0.8, target.z, crit ? 0xfacc15 : 0xef4444, crit ? 10 : 6);
    this.spawnDamagePopup(target.x, target.y + 1.85, target.z, dmg, crit);

    const mesh = this.creatureMeshes.get(target.id);
    const hb = mesh?.userData.healthBar as THREE.Sprite | undefined;
    if (hb) {
      updateCreatureHealthBar(hb, target.hp, target.maxHp, target.hostile);
    }

    if (target.hp <= 0) {
      target.dyingTimer = 0.45;
      target.aiState = 'idle';
    } else if (target.kind === 'wolf' && !target.tamed) {
      target.hostile = true;
      target.aiState = 'chase';
    } else if (target.kind === 'enderman' && Math.random() < 0.45) {
      // Enderman erratic teleport dodge on strike
      const ang = Math.random() * Math.PI * 2;
      const distTp = 4 + Math.random() * 4;
      const tx = Math.floor(target.x + Math.cos(ang) * distTp) + 0.5;
      const tz = Math.floor(target.z + Math.sin(ang) * distTp) + 0.5;
      const th = getTerrainHeightAt(Math.floor(tx), Math.floor(tz), this.worldData.meta.seed);
      if (!this.isSolidAt(tx, th + 1.2, tz) && !this.isSolidAt(tx, th + 2.2, tz)) {
        this.spawnParticles(target.x, target.y + 1.2, target.z, 0xa855f7, 10);
        target.x = tx;
        target.y = th + 1.05;
        target.z = tz;
        this.spawnParticles(target.x, target.y + 1.2, target.z, 0xa855f7, 10);
        soundEngine.playUiToggle();
      }
    }
    this.emitHud();
  }

  private fireBowArrow(chargeRatio: number) {
    if (this.paused || this.isDead) return;
    const heldSlot = this.getHeldItem();
    const heldDef = heldSlot ? ITEMS3D[heldSlot.itemId] : null;
    if (!heldSlot || heldDef?.toolKind !== 'bow') return;

    const isBroken = Boolean(
      heldDef.maxDurability && typeof heldSlot.durability === 'number' && heldSlot.durability <= 0
    );
    if (isBroken) {
      this.callbacks.onToast('Hunter Bow is broken! Repair it at Crafting Bench.', 'warn');
      return;
    }

    if (this.worldData.meta.mode === 'survival') {
      if (this.getItemCount('arrow') <= 0) {
        this.callbacks.onToast('Out of Hunting Arrows! Craft or buy Arrows.', 'warn');
        soundEngine.playUiClick();
        return;
      }
      this.consumeItem('arrow', 1);
    }

    this.damageHeldTool(1);
    this.attackCooldownMax = heldDef.attackSpeedSec || 0.42;
    this.attackCooldownTimer = this.attackCooldownMax;
    this.swingKind = 'bow';
    this.swingAnim = 0.22;

    const clamped = Math.max(0.35, Math.min(1, chargeRatio));
    const crit = clamped >= 0.88;
    const powerLvl = this.getEnchantLevel(heldSlot, 'power');
    const damage = Math.round(10 + clamped * 16 + powerLvl * 3);
    const speed = 18 + clamped * 18;

    const dx = -Math.sin(this.yaw) * Math.cos(this.pitch);
    const dy = Math.sin(this.pitch);
    const dz = -Math.cos(this.yaw) * Math.cos(this.pitch);

    const arrow = createPlayerArrowModel();
    arrow.position.set(
      this.px + dx * 0.7,
      this.py + 1.48 + dy * 0.7,
      this.pz + dz * 0.7
    );
    arrow.rotation.y = Math.atan2(dx, dz);
    this.scene.add(arrow);
    this.projectiles.push({
      mesh: arrow,
      vx: dx * speed,
      vy: dy * speed + 1.1,
      vz: dz * speed,
      life: 2.6,
      damage,
      owner: 'player',
      crit,
    });

    soundEngine.playBowShoot();
    this.triggerVibration(18);
    this.emitHud();
  }

  public setAttackHeld(held: boolean) {
    if (this.paused || this.isDead) {
      this.attackHeld = false;
      this.isDrawingBow = false;
      this.bowCharge = 0;
      this.bowDrawSoundPlayed = false;
      return;
    }

    const heldDef = this.getHeldItemDef();
    if (held) {
      this.attackHeld = true;
      if (heldDef?.toolKind === 'bow') {
        if (this.attackCooldownTimer <= 0 && !this.isDrawingBow) {
          if (this.worldData.meta.mode === 'survival' && this.getItemCount('arrow') <= 0) {
            this.callbacks.onToast('Need Hunting Arrows to shoot Bow!', 'warn');
            this.isDrawingBow = false;
            return;
          }
          this.isDrawingBow = true;
          this.bowCharge = 0;
          if (!this.bowDrawSoundPlayed) {
            this.bowDrawSoundPlayed = true;
            soundEngine.playBowDraw();
          }
        }
      } else {
        this.attackAction(true);
      }
    } else {
      this.attackHeld = false;
      this.bowDrawSoundPlayed = false;
      if (this.isDrawingBow) {
        const charge = this.bowCharge;
        this.isDrawingBow = false;
        this.bowCharge = 0;
        this.fireBowArrow(charge);
      }
    }
  }

  public attackAction(fromTap = true) {
    if (this.paused || this.isDead) return;
    if (this.attackCooldownTimer > 0) return;

    const heldSlot = this.getHeldItem();
    const heldDef = heldSlot ? ITEMS3D[heldSlot.itemId] : null;

    if (heldDef?.toolKind === 'bow') {
      if (fromTap) {
        this.fireBowArrow(0.5);
      }
      return;
    }

    const isBroken = Boolean(
      heldSlot && heldDef?.maxDurability && typeof heldSlot.durability === 'number' && heldSlot.durability <= 0
    );
    const kind =
      !isBroken && heldDef?.toolKind === 'axe'
        ? 'axe'
        : !isBroken && heldDef?.toolKind === 'sword'
          ? 'sword'
          : 'hand';

    const cooldown = !isBroken && heldDef?.attackSpeedSec ? heldDef.attackSpeedSec : 0.36;
    const reach = !isBroken && heldDef?.attackReach ? heldDef.attackReach : 3.5;
    const sharpLvl = !isBroken ? this.getEnchantLevel(heldSlot, 'sharpness') : 0;
    const strengthActive = this.potionEffects.some((e) => e.id === 'strength');
    const baseDmg = (!isBroken && heldDef?.weaponDamage ? heldDef.weaponDamage : 4) + sharpLvl * 2.5;
    const dmg = Math.round(baseDmg * (strengthActive ? 1.45 : 1));
    const knockback = !isBroken && heldDef?.knockback ? heldDef.knockback : 4.5;

    this.swingKind = kind;
    this.attackCooldownMax = cooldown;
    this.attackCooldownTimer = cooldown;
    this.swingAnim = Math.min(0.32, cooldown * 0.9);

    if (kind === 'axe') {
      soundEngine.playAxeCleave();
      this.spawnSlashArc(0xfb923c, true);
    } else if (kind === 'sword') {
      soundEngine.playSwordSwing(heldDef?.toolTier || 1);
      this.spawnSlashArc(heldDef?.toolTier && heldDef.toolTier >= 5 ? 0x38bdf8 : 0xfef08a, false);
    } else {
      soundEngine.playSwordSwing(0);
    }

    const hitCreature = this.findCreatureInCrosshair(reach, this.settings.combat?.aimAssist !== false);
    if (hitCreature) {
      // Optional soft horizontal aim-assist nudge toward hit target
      if (this.settings.combat?.aimAssist !== false) {
        const dx = hitCreature.x - this.px;
        const dz = hitCreature.z - this.pz;
        const targetYaw = Math.atan2(-dx, -dz);
        let diff = targetYaw - this.yaw;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        if (Math.abs(diff) < 0.42) {
          this.yaw += diff * 0.28;
        }
      }
      const crit = this.vy < -1.2;
      const finalDmg = crit ? Math.round(dmg * 1.4) : dmg;
      if (!isBroken && heldDef?.maxDurability) {
        this.damageHeldTool(1);
      }
      this.applyDamageToCreature(hitCreature, finalDmg, knockback, crit);
    } else {
      this.emitHud();
    }
  }

  public primaryTapAction() {
    if (this.paused || this.isDead) return;

    const heldDef = this.getHeldItemDef();
    if (heldDef?.toolKind === 'bow') {
      this.setAttackHeld(true);
      return;
    }

    // 1. If targeting a creature with clear line of sight OR holding a dedicated melee sword, attack!
    const reach = heldDef?.attackReach || 4.2;
    const hitCreature = this.findCreatureInCrosshair(reach);
    if (hitCreature || heldDef?.toolKind === 'sword') {
      this.attackAction(true);
      return;
    }

    this.swingKind = 'hand';
    this.swingAnim = 0.25;

    // 2. If Creative mode & targeting block, instant break
    if (this.worldData.meta.mode === 'creative' && this.hitTarget) {
      this.completeBreakBlock(this.hitTarget.hx, this.hitTarget.hy, this.hitTarget.hz);
      return;
    }

    // 3. Otherwise kick off breaking pulse & material sound feedback
    this.isBreaking = true;
    if (this.hitTarget) {
      const def = BLOCKS[this.hitTarget.blockId];
      const evalRes = evaluateBlockHarvest(def, this.getHeldItem(), false);
      soundEngine.playMaterialHit(def.materialSound, !evalRes.canHarvest);
    }
  }

  public secondaryUseOrPlaceAction() {
    if (this.paused || this.isDead) return;

    // 1. Check Minecart interaction nearby
    if (this.ridingCartId) {
      this.dismountMinecart();
      return;
    }
    const nearCart = this.findNearestMinecart(3.0);
    if (nearCart) {
      this.ridingCartId = nearCart.id;
      nearCart.riderUid = 'local';
      if (Math.hypot(nearCart.vx, nearCart.vz) < 1) {
        nearCart.vx = -Math.sin(this.yaw) * 4.5;
        nearCart.vz = -Math.cos(this.yaw) * 4.5;
      }
      soundEngine.playBuild();
      this.callbacks.onToast('Mounted Minecart! Press W/S to drive, Space/E to exit.', 'info');
      this.emitHud();
      return;
    }

    // 2. Check Creature feed / breeding / wolf taming / sheep shearing / milk-egg interaction
    const nearAnimal = this.findCreatureInCrosshair(3.6);
    if (nearAnimal) {
      const held = this.getHeldItem();
      if (nearAnimal.kind === 'wolf' && !nearAnimal.tamed && held?.itemId === 'bone') {
        this.consumeSlot(this.worldData.player.selectedHotbar, 1);
        nearAnimal.tamed = true;
        nearAnimal.hostile = false;
        nearAnimal.aiState = 'idle';
        nearAnimal.hp = nearAnimal.maxHp;
        const wolfMesh = this.creatureMeshes.get(nearAnimal.id);
        if (wolfMesh?.userData.collar) {
          (wolfMesh.userData.collar as THREE.Object3D).visible = true;
        }
        const hb = wolfMesh?.userData.healthBar as THREE.Sprite | undefined;
        if (hb) updateCreatureHealthBar(hb, nearAnimal.hp, nearAnimal.maxHp, false);
        soundEngine.playFeed();
        this.spawnParticles(nearAnimal.x, nearAnimal.y + 0.8, nearAnimal.z, 0xef4444, 8);
        this.callbacks.onToast('Tamed Wolf Companion! It will guard you.', 'good');
        this.emitHud();
        return;
      }
      if (!nearAnimal.hostile) {
        if (nearAnimal.kind === 'sheep' && !nearAnimal.isBaby && held?.itemId === 'shears') {
          const heldDef = ITEMS3D[held.itemId];
          const broken = Boolean(heldDef?.maxDurability && typeof held.durability === 'number' && held.durability <= 0);
          if (broken) {
            this.callbacks.onToast('Shears are broken! Craft or repair them.', 'warn');
            return;
          }
          if (nearAnimal.hasProduce !== false) {
            nearAnimal.hasProduce = false;
            this.giveItem('wool', 2);
            this.damageHeldTool(1);
            soundEngine.playScythe();
            this.spawnParticles(nearAnimal.x, nearAnimal.y + 0.7, nearAnimal.z, 0xf8fafc, 8);
            this.callbacks.onToast('Sheared 2x Wool from Sheep!', 'good');
          } else {
            this.callbacks.onToast('Sheep wool is still growing back — feed Wheat!', 'info');
          }
          this.emitHud();
          return;
        }
        if (nearAnimal.kind === 'cow' && !nearAnimal.isBaby && nearAnimal.hasProduce !== false && held?.itemId === 'empty_bucket') {
          nearAnimal.hasProduce = false;
          if (this.worldData.meta.mode === 'survival' && held.count === 1) {
            this.worldData.player.hotbar[this.worldData.player.selectedHotbar] = { itemId: 'milk_bucket', count: 1 };
          } else {
            this.consumeSlot(this.worldData.player.selectedHotbar, 1);
            this.giveItem('milk_bucket', 1);
          }
          this.refreshHeldItemVisual();
          soundEngine.playWater();
          this.callbacks.onToast('Milked Cow -> Milk Bucket!', 'good');
          this.emitHud();
          return;
        }
        if (held && (held.itemId === 'fodder' || held.itemId === 'wheat')) {
          this.consumeSlot(this.worldData.player.selectedHotbar, 1);
          nearAnimal.hunger = 100;
          nearAnimal.hasProduce = true;
          soundEngine.playFeed();
          this.spawnParticles(nearAnimal.x, nearAnimal.y + 0.8, nearAnimal.z, 0x4ade80, 6);

          // Animal breeding: check for another fed adult of same species within 5 blocks
          if (!nearAnimal.isBaby && this.creatures.length < 28) {
            const mate = this.creatures.find(
              (other) =>
                other.id !== nearAnimal.id &&
                other.kind === nearAnimal.kind &&
                !other.isBaby &&
                other.hunger >= 90 &&
                Math.hypot(other.x - nearAnimal.x, other.z - nearAnimal.z) < 5.5
            );
            if (mate) {
              mate.hunger = 60;
              nearAnimal.hunger = 60;
              this.spawnCreature(
                nearAnimal.kind,
                (nearAnimal.x + mate.x) * 0.5,
                nearAnimal.y + 0.2,
                (nearAnimal.z + mate.z) * 0.5,
                false,
                true
              );
              soundEngine.playHarvest(true);
              this.callbacks.onToast(`A baby ${nearAnimal.kind} was born!`, 'good');
              this.emitHud();
              return;
            }
          }

          this.callbacks.onToast(`Fed ${nearAnimal.kind}! Ready to collect or breed.`, 'good');
          this.emitHud();
          return;
        }
        if (!nearAnimal.isBaby && nearAnimal.hasProduce && (nearAnimal.kind === 'cow' || nearAnimal.kind === 'chicken')) {
          nearAnimal.hasProduce = false;
          const dropItem: ItemKey = nearAnimal.kind === 'cow' ? 'milk_bucket' : 'egg';
          this.giveItem(dropItem, 1);
          soundEngine.playHarvest(true);
          this.callbacks.onToast(`Collected ${ITEMS3D[dropItem].name}!`, 'good');
          this.emitHud();
          return;
        }
      }
    }

    // 2.5 Check Fishing Rod, Empty Bucket (liquid scoop), & Lily Pad on Water/Lava
    const heldAtStart = this.getHeldItem();
    if (heldAtStart && heldAtStart.itemId === 'fishing_rod') {
      const lookingWater = this.isLookingAtWater(6.0);
      const nearWater = this.isNearWater(3.2);
      if (lookingWater || nearWater) {
        soundEngine.playSplash();
        this.damageHeldTool(1);
        const luckyCrystal = Math.random() < 0.14;
        this.giveItem('raw_fish', 1);
        if (luckyCrystal) {
          this.giveItem('crystal_shard', 1);
          this.callbacks.onToast('Caught River Trout + bonus Crystal Shard!', 'good');
        } else {
          this.callbacks.onToast('Caught fresh River Trout!', 'good');
        }
        soundEngine.playHarvest(luckyCrystal);
        this.emitHud();
        return;
      }
    }
    if (heldAtStart && heldAtStart.itemId === 'empty_bucket') {
      const liqHit = this.raycastFluidOrBlock(5.4);
      if (liqHit && (liqHit.blockId === BlockId.WATER || liqHit.blockId === BlockId.LAVA)) {
        const isLava = liqHit.blockId === BlockId.LAVA;
        const fillKey: ItemKey = isLava ? 'lava_bucket' : 'water_bucket';
        this.setBlock(liqHit.hx, liqHit.hy, liqHit.hz, BlockId.AIR, true);
        if (this.worldData.meta.mode === 'survival' && heldAtStart.count === 1) {
          this.worldData.player.hotbar[this.worldData.player.selectedHotbar] = { itemId: fillKey, count: 1 };
        } else {
          this.consumeSlot(this.worldData.player.selectedHotbar, 1);
          this.giveItem(fillKey, 1);
        }
        this.refreshHeldItemVisual();
        soundEngine.playWater();
        this.callbacks.onToast(`Collected ${isLava ? 'Lava Bucket' : 'Water Bucket'}!`, 'good');
        this.emitHud();
        return;
      }
    }
    if (heldAtStart && heldAtStart.itemId === 'glass_bottle') {
      const liqHit = this.raycastFluidOrBlock(5.4);
      if (liqHit && liqHit.blockId === BlockId.WATER) {
        this.consumeSlot(this.worldData.player.selectedHotbar, 1);
        this.giveItem('water_bottle', 1);
        this.refreshHeldItemVisual();
        soundEngine.playWater();
        this.callbacks.onToast('Filled Glass Bottle -> Water Bottle!', 'good');
        this.emitHud();
        return;
      }
    }
    if (heldAtStart && heldAtStart.itemId === 'lily_pad') {
      const liqHit = this.raycastFluidOrBlock(5.4);
      if (liqHit && liqHit.blockId === BlockId.WATER && this.getBlock(liqHit.hx, liqHit.hy + 1, liqHit.hz) === BlockId.AIR) {
        this.setBlock(liqHit.hx, liqHit.hy + 1, liqHit.hz, BlockId.LILY_PAD, true);
        this.consumeSlot(this.worldData.player.selectedHotbar, 1);
        soundEngine.playBuild();
        this.emitHud();
        return;
      }
    }

    // 3. Interactive Blocks (Workstations, Chests, Barrels, Cauldron, Redstone Switches, Doors, Bed)
    if (this.hitTarget) {
      const { hx, hy, hz, px, py, pz, blockId } = this.hitTarget;
      const held = this.getHeldItem();

      if (blockId === BlockId.SHOP_COUNTER) {
        soundEngine.playUiClick();
        this.callbacks.onOpenShop();
        return;
      }
      if (blockId === BlockId.CRAFTING_TABLE) {
        soundEngine.playUiClick();
        this.callbacks.onOpenCraft(true);
        return;
      }
      if (blockId === BlockId.CHEST || blockId === BlockId.BARREL) {
        soundEngine.playUiClick();
        const isBarrel = blockId === BlockId.BARREL;
        const key = isBarrel ? `barrel:${hx},${hy},${hz}` : `${hx},${hy},${hz}`;
        let chest = this.chests.get(key);
        if (!chest) {
          const slots: (InventorySlot | null)[] = new Array(18).fill(null);
          if (!isBarrel && Math.hypot(hx, hz) > 30) {
            const lootPool: { itemId: ItemKey; count: number }[] = [
              { itemId: 'iron_ingot', count: 3 },
              { itemId: 'gold_ingot', count: 2 },
              { itemId: 'emerald', count: 2 },
              { itemId: 'bread', count: 3 },
              { itemId: 'arrow', count: 8 },
              { itemId: 'redstone', count: 4 },
              { itemId: 'empty_bucket', count: 1 },
              { itemId: 'ender_pearl', count: 1 },
              { itemId: 'birch_sapling', count: 2 },
              { itemId: 'cherry_sapling', count: 2 },
            ];
            let h = Math.abs((hx * 73856093) ^ (hy * 19349663) ^ (hz * 83492791) ^ this.worldData.meta.seed);
            const itemCount = 3 + (h % 3);
            for (let li = 0; li < itemCount; li++) {
              h = (h * 1664525 + 1013904223) >>> 0;
              const pick = lootPool[h % lootPool.length];
              slots[li * 2] = { itemId: pick.itemId, count: pick.count };
            }
          }
          chest = { key, slots };
          this.chests.set(key, chest);
          this.worldData.chests[key] = chest;
        }
        this.callbacks.onOpenChest(chest);
        return;
      }
      if (
        blockId === BlockId.FURNACE ||
        blockId === BlockId.BLAST_FURNACE ||
        blockId === BlockId.SMOKER
      ) {
        soundEngine.playUiClick();
        const kind: FurnaceData['kind'] =
          blockId === BlockId.BLAST_FURNACE
            ? 'blast_furnace'
            : blockId === BlockId.SMOKER
              ? 'smoker'
              : 'furnace';
        const key = `${hx},${hy},${hz}`;
        let furnace = this.furnaces.get(key);
        if (!furnace) {
          furnace = {
            key,
            kind,
            input: null,
            fuel: null,
            output: null,
            burnTime: 0,
            maxBurnTime: 1,
            smeltProgress: 0,
          };
          this.furnaces.set(key, furnace);
          this.worldData.furnaces[key] = furnace;
        } else {
          furnace.kind = kind;
        }
        this.callbacks.onOpenFurnace(furnace);
        return;
      }
      if (blockId === BlockId.CAULDRON) {
        const key = `${hx},${hy},${hz}`;
        const curLevel = this.cauldronWater.get(key) || 0;
        if (held?.itemId === 'water_bucket') {
          this.cauldronWater.set(key, 3);
          if (this.worldData.meta.mode === 'survival') {
            this.worldData.player.hotbar[this.worldData.player.selectedHotbar] = {
              itemId: 'empty_bucket',
              count: 1,
            };
          }
          this.refreshHeldItemVisual();
          soundEngine.playWater();
          this.callbacks.onToast('Filled Cauldron with fresh water (3/3)!', 'good');
          this.emitHud();
          return;
        }
        if (held?.itemId === 'empty_bucket' && curLevel >= 3) {
          this.cauldronWater.set(key, 0);
          if (this.worldData.meta.mode === 'survival' && held.count === 1) {
            this.worldData.player.hotbar[this.worldData.player.selectedHotbar] = {
              itemId: 'water_bucket',
              count: 1,
            };
          } else {
            this.consumeSlot(this.worldData.player.selectedHotbar, 1);
            this.giveItem('water_bucket', 1);
          }
          this.refreshHeldItemVisual();
          soundEngine.playWater();
          this.callbacks.onToast('Scooped Water Bucket from Cauldron!', 'good');
          this.emitHud();
          return;
        }
        if (held?.itemId === 'glass_bottle') {
          if (curLevel > 0) {
            this.cauldronWater.set(key, curLevel - 1);
            this.consumeSlot(this.worldData.player.selectedHotbar, 1);
            this.giveItem('water_bottle', 1);
            this.refreshHeldItemVisual();
            soundEngine.playWater();
            this.callbacks.onToast(`Filled Water Bottle! Cauldron (${curLevel - 1}/3).`, 'good');
            this.emitHud();
          } else {
            this.callbacks.onToast('Cauldron is empty — pour a Water Bucket into it first.', 'warn');
          }
          return;
        }
        this.callbacks.onToast(`Cauldron Water Level: ${curLevel}/3 (use Water Bucket or Glass Bottle).`, 'info');
        return;
      }

      const workstationMap: Partial<Record<BlockId, SpecialWorkstationKind>> = {
        [BlockId.ANVIL]: 'anvil',
        [BlockId.ENCHANTING_TABLE]: 'enchanting_table',
        [BlockId.BREWING_STAND]: 'brewing_stand',
        [BlockId.GRINDSTONE]: 'grindstone',
        [BlockId.SMITHING_TABLE]: 'smithing_table',
        [BlockId.LOOM]: 'loom',
        [BlockId.CARTOGRAPHY_TABLE]: 'cartography_table',
        [BlockId.STONECUTTER]: 'stonecutter',
      };
      const specialKind = workstationMap[blockId];
      if (specialKind) {
        soundEngine.playUiClick();
        this.callbacks.onOpenWorkstation?.(specialKind);
        return;
      }

      if (blockId === BlockId.LEVER_OFF || blockId === BlockId.LEVER_ON) {
        const nextId = blockId === BlockId.LEVER_OFF ? BlockId.LEVER_ON : BlockId.LEVER_OFF;
        this.setBlock(hx, hy, hz, nextId, true);
        soundEngine.playUiToggle();
        this.callbacks.onToast(
          nextId === BlockId.LEVER_ON ? 'Lever Switched ON (Redstone 15)' : 'Lever Switched OFF',
          'info'
        );
        this.emitHud();
        return;
      }
      if (blockId === BlockId.STONE_BUTTON) {
        const key = `${hx},${hy},${hz}`;
        this.activeButtons.set(key, 1.25);
        this.redstoneDirty = true;
        soundEngine.playUiToggle();
        this.spawnParticles(hx + 0.5, hy + 0.35, hz + 0.5, 0xef4444, 4);
        return;
      }
      if (blockId === BlockId.TNT) {
        const key = `${hx},${hy},${hz}`;
        if (!this.tntFuses.has(key)) {
          this.tntFuses.set(key, 2.2);
          soundEngine.playMaterialHit('dirt', false);
          this.callbacks.onToast('TNT Ignited — Stand Back!', 'warn');
        }
        return;
      }

      if (blockId === BlockId.DOOR_CLOSED || blockId === BlockId.DOOR_OPEN) {
        const opening = blockId === BlockId.DOOR_CLOSED;
        this.setBlock(hx, hy, hz, opening ? BlockId.DOOR_OPEN : BlockId.DOOR_CLOSED, true);
        soundEngine.playDoor(opening);
        return;
      }
      if (blockId === BlockId.FENCE_GATE_CLOSED || blockId === BlockId.FENCE_GATE_OPEN) {
        const opening = blockId === BlockId.FENCE_GATE_CLOSED;
        this.setBlock(hx, hy, hz, opening ? BlockId.FENCE_GATE_OPEN : BlockId.FENCE_GATE_CLOSED, true);
        soundEngine.playDoor(opening);
        return;
      }
      if (blockId === BlockId.BED) {
        this.worldData.player.spawnPoint = { x: hx + 0.5, y: hy + 1.1, z: hz + 0.5 };
        const isNight = this.worldData.timeOfDay > 0.65 || this.worldData.timeOfDay < 0.2;
        if (isNight) {
          this.worldData.timeOfDay = 0.22;
          this.worldData.meta.day += 1;
          this.worldData.player.hp = Math.min(this.worldData.player.maxHp, this.worldData.player.hp + 6);
          soundEngine.playDawn();
          this.callbacks.onToast(`Slept until Day ${this.worldData.meta.day}! Spawn saved.`, 'good');
        } else {
          soundEngine.playHeal();
          this.callbacks.onToast('Village Respawn point saved at this Bed!', 'info');
        }
        this.emitHud();
        return;
      }
      if (blockId === BlockId.CAMPFIRE) {
        if (held && (held.itemId === 'raw_beef' || held.itemId === 'raw_fish' || held.itemId === 'potato')) {
          const outItem: ItemKey =
            held.itemId === 'raw_beef'
              ? 'cooked_beef'
              : held.itemId === 'raw_fish'
                ? 'cooked_fish'
                : 'baked_potato';
          this.consumeSlot(this.worldData.player.selectedHotbar, 1);
          this.giveItem(outItem, 1);
          soundEngine.playHarvest(true);
          this.spawnParticles(hx + 0.5, hy + 0.7, hz + 0.5, 0xf97316, 6);
          this.callbacks.onToast(`Roasted ${ITEMS3D[outItem].name} on Campfire!`, 'good');
          this.emitHud();
          return;
        }
        this.worldData.player.hp = Math.min(this.worldData.player.maxHp, this.worldData.player.hp + 2);
        soundEngine.playHeal();
        this.callbacks.onToast('Warmed up by the Campfire (+2 HP). Hold raw food or potato to roast!', 'info');
        this.emitHud();
        return;
      }
      if (blockId === BlockId.SIGN) {
        const key = `${hx},${hy},${hz}`;
        const text =
          this.worldData.signs?.[key] ||
          VILLAGE_SIGN_TEXTS[key] ||
          'Verdant Bastion Signpost — Explore & Build Together!';
        soundEngine.playUiClick();
        this.callbacks.onToast(text, 'info');
        return;
      }

      // 4. Held Item Actions: Hoe tilling, Water/Lava buckets, Potions/Food, Minecart, Place Block
      if (!held) return;
      const itemDef = ITEMS3D[held.itemId];

      if (itemDef.toolKind === 'hoe' && (blockId === BlockId.GRASS || blockId === BlockId.DIRT)) {
        const isBroken = Boolean(
          itemDef.maxDurability && typeof held.durability === 'number' && held.durability <= 0
        );
        if (isBroken) {
          this.callbacks.onToast(`${itemDef.name} is broken! Repair it first.`, 'warn');
          return;
        }
        this.setBlock(hx, hy, hz, BlockId.FARMLAND, true);
        this.damageHeldTool(1);
        soundEngine.playHoe();
        this.emitHud();
        return;
      }

      if (held.itemId === 'water_bucket' || held.itemId === 'lava_bucket') {
        if (
          held.itemId === 'water_bucket' &&
          (blockId === BlockId.FARMLAND ||
            blockId === BlockId.WHEAT_CROP_YOUNG ||
            blockId === BlockId.CARROT_CROP_YOUNG ||
            blockId === BlockId.BEETROOT_CROP_YOUNG ||
            blockId === BlockId.POTATO_CROP_YOUNG ||
            blockId === BlockId.PUMPKIN_CROP_YOUNG ||
            blockId === BlockId.MELON_CROP_YOUNG)
        ) {
          let hydrated = 0;
          const ripenMap: Partial<Record<BlockId, BlockId>> = {
            [BlockId.WHEAT_CROP_YOUNG]: BlockId.WHEAT_CROP,
            [BlockId.CARROT_CROP_YOUNG]: BlockId.CARROT_CROP,
            [BlockId.BEETROOT_CROP_YOUNG]: BlockId.BEETROOT_CROP,
            [BlockId.POTATO_CROP_YOUNG]: BlockId.POTATO_CROP,
            [BlockId.PUMPKIN_CROP_YOUNG]: BlockId.PUMPKIN,
            [BlockId.MELON_CROP_YOUNG]: BlockId.MELON_BLOCK,
          };
          for (let dx = -1; dx <= 1; dx++) {
            for (let dz = -1; dz <= 1; dz++) {
              const crop = this.getBlock(hx + dx, hy + 1, hz + dz);
              if (ripenMap[crop]) {
                this.setBlock(hx + dx, hy + 1, hz + dz, ripenMap[crop]!, true);
                hydrated++;
              } else if (dx === 0 && dz === 0 && ripenMap[blockId]) {
                this.setBlock(hx, hy, hz, ripenMap[blockId]!, true);
                hydrated++;
              }
            }
          }
          soundEngine.playWater();
          this.damageHeldTool(1);
          this.spawnParticles(hx + 0.5, hy + 1, hz + 0.5, 0x38bdf8, 8);
          this.callbacks.onToast(
            hydrated > 0 ? `Watered ${hydrated} sprouting crop(s) to full harvest!` : 'Hydrated nearby soil!',
            'good'
          );
          this.emitHud();
          return;
        }

        const placeFluid = held.itemId === 'lava_bucket' ? BlockId.LAVA : BlockId.WATER;
        const targetCur = this.getBlock(px, py, pz);
        if (targetCur === BlockId.AIR || targetCur === BlockId.WATER || targetCur === BlockId.LAVA) {
          this.setBlock(px, py, pz, placeFluid, true);
          if (this.worldData.meta.mode === 'survival') {
            this.worldData.player.hotbar[this.worldData.player.selectedHotbar] = { itemId: 'empty_bucket', count: 1 };
          }
          this.refreshHeldItemVisual();
          soundEngine.playWater();
          this.emitHud();
        }
        return;
      }

      if (held.itemId === 'minecart' && BLOCKS[blockId].rail) {
        const newCart: MinecartEntity = {
          id: `cart_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 5)}`,
          x: hx + 0.5,
          y: hy + 0.1,
          z: hz + 0.5,
          vx: 0,
          vz: 0,
          yaw: this.yaw,
          riderUid: null,
          active: true,
        };
        this.minecarts.push(newCart);
        this.syncMinecartMeshes();
        this.consumeSlot(this.worldData.player.selectedHotbar, 1);
        soundEngine.playBuild();
        this.callbacks.onMinecartUpdated?.(newCart);
        this.emitHud();
        return;
      }

      if (itemDef.potionEffect) {
        if (this.eatHeldItem()) return;
      }

      if (itemDef.foodRestore && !itemDef.placeBlock && this.worldData.meta.mode === 'survival') {
        if (this.eatHeldItem()) return;
      }

      if (itemDef.placeBlock !== undefined) {
        let placeId = itemDef.placeBlock;

        if (placeId === BlockId.SUGAR_CANE) {
          const validGround =
            blockId === BlockId.GRASS ||
            blockId === BlockId.DIRT ||
            blockId === BlockId.SAND ||
            blockId === BlockId.RED_SAND ||
            blockId === BlockId.SUGAR_CANE;
          if (!validGround) {
            this.callbacks.onToast('Sugar Cane grows on Grass, Sand, or Dirt next to Water!', 'warn');
            return;
          }
          if (blockId !== BlockId.SUGAR_CANE) {
            const hasAdjacentWater =
              this.getBlock(px + 1, py - 1, pz) === BlockId.WATER ||
              this.getBlock(px - 1, py - 1, pz) === BlockId.WATER ||
              this.getBlock(px, py - 1, pz + 1) === BlockId.WATER ||
              this.getBlock(px, py - 1, pz - 1) === BlockId.WATER;
            if (!hasAdjacentWater) {
              this.callbacks.onToast('Plant Sugar Cane right next to Water!', 'warn');
              return;
            }
          }
        } else if (placeId === BlockId.COCOA_YOUNG) {
          if (blockId !== BlockId.JUNGLE_LOG) {
            this.callbacks.onToast('Plant Cocoa Beans on the side of Jungle Timber!', 'warn');
            return;
          }
        } else if (BLOCKS[placeId].crop && blockId !== BlockId.FARMLAND) {
          this.callbacks.onToast('Till soil with your Hoe before planting seeds!', 'warn');
          return;
        }
        if (BLOCKS[placeId].sapling && blockId !== BlockId.GRASS && blockId !== BlockId.DIRT) {
          this.callbacks.onToast('Plant saplings on Grass or Dirt!', 'warn');
          return;
        }
        if (BLOCKS[placeId].cactus && blockId !== BlockId.SAND && blockId !== BlockId.RED_SAND && blockId !== BlockId.CACTUS) {
          this.callbacks.onToast('Cactus grows only on Sand or Red Sand!', 'warn');
          return;
        }

        if (BLOCKS[placeId].solid) {
          const overlapsPlayer =
            px + 1 > this.px - 0.3 &&
            px < this.px + 0.3 &&
            pz + 1 > this.pz - 0.3 &&
            pz < this.pz + 0.3 &&
            py + 1 > this.py &&
            py < this.py + 1.7;
          if (overlapsPlayer) return;
        }

        if (held.itemId === 'rail_straight' || held.itemId === 'rail_powered') {
          const ew = Math.abs(Math.sin(this.yaw)) > Math.abs(Math.cos(this.yaw));
          if (held.itemId === 'rail_straight') {
            placeId = ew ? BlockId.RAIL_STRAIGHT_EW : BlockId.RAIL_STRAIGHT_NS;
          } else {
            placeId = ew ? BlockId.RAIL_POWERED_EW : BlockId.RAIL_POWERED_NS;
          }
        } else if (held.itemId === 'rail_corner') {
          const dir = ((Math.round(this.yaw / (Math.PI / 2)) % 4) + 4) % 4;
          placeId =
            dir === 0
              ? BlockId.RAIL_CORNER_NE
              : dir === 1
                ? BlockId.RAIL_CORNER_SE
                : dir === 2
                  ? BlockId.RAIL_CORNER_SW
                  : BlockId.RAIL_CORNER_NW;
        } else if (held.itemId === 'rail_slope') {
          placeId = Math.cos(this.yaw) >= 0 ? BlockId.RAIL_SLOPE_N : BlockId.RAIL_SLOPE_S;
        }

        const targetSpot = this.getBlock(px, py, pz);
        if (targetSpot === BlockId.AIR || targetSpot === BlockId.WATER || targetSpot === BlockId.LAVA) {
          this.setBlock(px, py, pz, placeId, true);
          this.swingAnim = 0.2;
          soundEngine.playBuild();
          this.consumeSlot(this.worldData.player.selectedHotbar, 1);
          this.emitHud();
        }
        return;
      }
    }

    // Fallback: drink potion or eat food even without looking at a block
    const held = this.getHeldItem();
    if (held && (ITEMS3D[held.itemId].foodRestore || ITEMS3D[held.itemId].potionEffect)) {
      this.eatHeldItem();
    } else if (Math.hypot(this.px - WORKSHOP_POS.x, this.pz - WORKSHOP_POS.z) < 4) {
      this.callbacks.onOpenCraft(true);
    }
  }

  private isLookingAtWater(maxDist: number): boolean {
    const ox = this.px;
    const oy = this.py + 1.55;
    const oz = this.pz;
    const dx = -Math.sin(this.yaw) * Math.cos(this.pitch);
    const dy = Math.sin(this.pitch);
    const dz = -Math.cos(this.yaw) * Math.cos(this.pitch);
    for (let t = 0.4; t <= maxDist; t += 0.25) {
      const bx = Math.floor(ox + dx * t);
      const by = Math.floor(oy + dy * t);
      const bz = Math.floor(oz + dz * t);
      if (this.getBlock(bx, by, bz) === BlockId.WATER) return true;
    }
    return false;
  }

  private isNearWater(radius: number): boolean {
    const r = Math.ceil(radius);
    const px = Math.floor(this.px);
    const py = Math.floor(this.py);
    const pz = Math.floor(this.pz);
    for (let dx = -r; dx <= r; dx++) {
      for (let dz = -r; dz <= r; dz++) {
        for (let dy = -1; dy <= 1; dy++) {
          if (this.getBlock(px + dx, py + dy, pz + dz) === BlockId.WATER) return true;
        }
      }
    }
    return false;
  }

  public eatHeldItem(): boolean {
    const held = this.getHeldItem();
    if (!held) return false;
    const def = ITEMS3D[held.itemId];
    if (!def.foodRestore && !def.potionEffect) return false;
    const p = this.worldData.player;
    if (!def.potionEffect && p.hunger >= p.maxHunger && p.hp >= p.maxHp) return false;

    if (def.foodRestore) {
      p.hunger = Math.min(p.maxHunger, p.hunger + def.foodRestore);
    }
    if (def.healHp) {
      p.hp = Math.min(p.maxHp, p.hp + def.healHp);
    }
    if (def.potionEffect) {
      this.applyPotionEffect(def.potionEffect);
    }
    this.consumeSlot(p.selectedHotbar, 1);
    if (def.potionEffect) {
      this.giveItem('glass_bottle', 1);
      soundEngine.playWater();
      soundEngine.playHeal();
      this.spawnParticles(this.px, this.py + 1.0, this.pz, 0xec4899, 10);
      this.callbacks.onToast(`Drank ${def.name}!`, 'good');
    } else {
      soundEngine.playEat();
      this.callbacks.onToast(`Ate ${def.name}`, 'good');
    }
    this.refreshHeldItemVisual();
    this.emitHud();
    return true;
  }

  private dismountMinecart() {
    const cart = this.minecarts.find((m) => m.id === this.ridingCartId);
    if (cart) {
      cart.riderUid = null;
      this.py = cart.y + 0.7;
      this.callbacks.onMinecartUpdated?.(cart);
    }
    this.ridingCartId = null;
    this.vy = 3.0;
    this.emitHud();
  }

  private findNearestMinecart(maxDist: number): MinecartEntity | null {
    let best: MinecartEntity | null = null;
    let bestD = maxDist;
    for (const m of this.minecarts) {
      const d = Math.hypot(m.x - this.px, m.y - this.py, m.z - this.pz);
      if (d < bestD) {
        bestD = d;
        best = m;
      }
    }
    return best;
  }

  private findCreatureInCrosshair(maxDist: number, useAimAssist = false): CreatureEntity | null {
    const eyeY = this.py + 1.55;
    const dx = -Math.sin(this.yaw) * Math.cos(this.pitch);
    const dy = Math.sin(this.pitch);
    const dz = -Math.cos(this.yaw) * Math.cos(this.pitch);

    let best: CreatureEntity | null = null;
    let bestScore = Infinity;
    for (const c of this.creatures) {
      if (c.dyingTimer && c.dyingTimer > 0) continue;
      const vx = c.x - this.px;
      const vy = c.y + (c.kind === 'spider' ? 0.45 : 0.9) - eyeY;
      const vz = c.z - this.pz;
      const dist = Math.hypot(vx, vy, vz);
      if (dist > maxDist || dist < 0.05) continue;
      const minDot = useAimAssist ? (dist < 2.2 ? 0.58 : 0.72) : dist < 1.8 ? 0.72 : 0.82;
      const dot = (vx * dx + vy * dy + vz * dz) / dist;
      const score = dist * (1.2 - dot);
      if (dot > minDot && score < bestScore && this.hasLineOfSight(this.px, eyeY, this.pz, c.x, c.y + 0.85, c.z)) {
        bestScore = score;
        best = c;
      }
    }
    return best;
  }

  private handleCreatureDefeated(c: CreatureEntity) {
    const mesh = this.creatureMeshes.get(c.id);
    if (mesh) {
      this.scene.remove(mesh);
      disposeObject3D(mesh);
      this.creatureMeshes.delete(c.id);
    }
    this.creatures = this.creatures.filter((cr) => cr.id !== c.id);

    this.worldData.player.xp += c.hostile ? 18 : 6;
    while (this.worldData.player.xp >= this.worldData.player.level * 50) {
      this.worldData.player.xp -= this.worldData.player.level * 50;
      this.worldData.player.level += 1;
      this.callbacks.onToast(`Level Up! Level ${this.worldData.player.level}`, 'good');
    }

    if (c.kind === 'cow' || c.kind === 'pig') {
      this.spawnDrop('raw_beef', c.isBaby ? 1 : 2, c.x, c.y + 0.5, c.z);
    } else if (c.kind === 'chicken') {
      this.spawnDrop('egg', 1, c.x, c.y + 0.5, c.z);
    } else if (c.kind === 'sheep') {
      this.spawnDrop('wool', c.hasProduce !== false ? 2 : 1, c.x, c.y + 0.5, c.z);
    } else if (c.kind === 'zombie') {
      this.spawnDrop('raw_iron', 1, c.x, c.y + 0.5, c.z);
      this.worldData.player.coins += 10;
    } else if (c.kind === 'skeleton') {
      this.spawnDrop('bone', 2, c.x, c.y + 0.5, c.z);
      this.worldData.player.coins += 14;
    } else if (c.kind === 'spider') {
      this.spawnDrop('spider_silk', 2, c.x, c.y + 0.5, c.z);
      this.worldData.player.coins += 11;
    } else if (c.kind === 'stalker') {
      this.spawnDrop('coal', 2, c.x, c.y + 0.5, c.z);
      this.worldData.player.coins += 12;
    } else if (c.kind === 'golem') {
      this.spawnDrop('iron_ingot', 2, c.x, c.y + 0.5, c.z);
      this.worldData.player.coins += 22;
    } else if (c.kind === 'wisp') {
      this.spawnDrop('crystal_shard', 1, c.x, c.y + 0.5, c.z);
      this.worldData.player.coins += 16;
    } else if (c.kind === 'creeper') {
      this.spawnDrop('gunpowder', 1 + Math.floor(Math.random() * 2), c.x, c.y + 0.5, c.z);
      this.worldData.player.coins += 15;
    } else if (c.kind === 'enderman') {
      this.spawnDrop('ender_pearl', 1, c.x, c.y + 0.5, c.z);
      this.worldData.player.coins += 25;
    } else if (c.kind === 'slime') {
      this.spawnDrop('slimeball', 1 + Math.floor(Math.random() * 2), c.x, c.y + 0.5, c.z);
      this.worldData.player.coins += 12;
    }
    soundEngine.playMonsterDie();
  }

  private awardXp(amount: number) {
    if (amount <= 0) return;
    this.worldData.player.xp += amount;
    while (this.worldData.player.xp >= this.worldData.player.level * 50) {
      this.worldData.player.xp -= this.worldData.player.level * 50;
      this.worldData.player.level += 1;
      soundEngine.playHarvest(true);
      this.callbacks.onToast(`Level Up! Level ${this.worldData.player.level}`, 'good');
    }
  }

  private getBlockParticleColor(id: BlockId): number {
    const def = BLOCKS[id];
    if (id === BlockId.LAVA) return 0xf97316;
    if (id === BlockId.OBSIDIAN) return 0x4c1d95;
    if (id === BlockId.DEEPSLATE || id === BlockId.COBBLED_DEEPSLATE) return 0x333a44;
    if (id === BlockId.DIAMOND_ORE) return 0x22d3ee;
    if (id === BlockId.CRYSTAL_ORE || id === BlockId.CRYSTAL_BLOCK) return 0xc084fc;
    if (id === BlockId.GOLD_ORE) return 0xfacc15;
    if (id === BlockId.IRON_ORE) return 0xd97706;
    if (id === BlockId.COAL_ORE) return 0x334155;
    if (id === BlockId.RED_SAND) return 0xc2410c;
    if (id === BlockId.TERRACOTTA) return 0xb45309;
    if (id === BlockId.SAND || id === BlockId.SANDSTONE) return 0xe5c983;
    if (id === BlockId.CLAY) return 0x94a3b8;
    if (id === BlockId.CACTUS || id === BlockId.LILY_PAD) return 0x16a34a;
    if (id === BlockId.CHERRY_LEAVES) return 0xf9a8d4;
    if (id === BlockId.BIRCH_LEAVES) return 0x84cc16;
    if (id === BlockId.SNOW) return 0xf1f5f9;
    if (id === BlockId.BRICKS) return 0x9a3b2c;
    if (
      id === BlockId.GRASS ||
      id === BlockId.OAK_LEAVES ||
      id === BlockId.PINE_LEAVES ||
      id === BlockId.JUNGLE_LEAVES ||
      id === BlockId.ACACIA_LEAVES
    ) {
      return 0x489635;
    }
    if (def.materialSound === 'wood') return 0xb47d49;
    if (def.materialSound === 'dirt') return 0x7b5233;
    return 0x9ca3af;
  }

  private completeBreakBlock(
    wx: number,
    wy: number,
    wz: number,
    preEvaluated?: HarvestEvaluation
  ) {
    const id = this.getBlock(wx, wy, wz);
    if (id === BlockId.AIR || id === BlockId.BEDROCK || id === BlockId.WATER || id === BlockId.LAVA) return;

    const def = BLOCKS[id];
    const evalRes =
      preEvaluated ??
      evaluateBlockHarvest(def, this.getHeldItem(), this.worldData.meta.mode === 'creative');

    const heldSlot = this.getHeldItem();
    const fortuneLvl = this.getEnchantLevel(heldSlot, 'fortune');
    const extraFortune = fortuneLvl > 0 && Math.random() < 0.35 * fortuneLvl ? Math.min(2, fortuneLvl) : 0;

    // Clear block immediately for crisp responsiveness
    const useAtomicClaim = Boolean(this.callbacks.onBlockBreakClaim);
    this.setBlock(wx, wy, wz, BlockId.AIR, !useAtomicClaim);

    // Sugar Cane cascade: harvest upper stalks if base stalk is broken
    let caneAbove = 0;
    if (id === BlockId.SUGAR_CANE) {
      for (let sy = wy + 1; sy < wy + 5; sy++) {
        if (this.getBlock(wx, sy, wz) === BlockId.SUGAR_CANE) {
          this.setBlock(wx, sy, wz, BlockId.AIR, !useAtomicClaim);
          caneAbove++;
        } else {
          break;
        }
      }
    }

    const particleColor = this.getBlockParticleColor(id);
    this.spawnParticles(wx + 0.5, wy + 0.5, wz + 0.5, particleColor, 10);

    if (def.preferredTool === 'axe') soundEngine.playChop();
    else if (def.materialSound === 'crystal' || def.materialSound === 'metal') soundEngine.playMine();
    else soundEngine.playMaterialHit(def.materialSound, !evalRes.canHarvest);

    // Apply tool durability cost (wrong tool deals 2 durability wear)
    this.damageHeldTool(evalRes.isPreferredTool ? 1 : 2);
    this.refreshHeldItemVisual();

    // Prepare tiered drops & XP
    const pendingDrops: { itemId: ItemKey; count: number }[] = [];
    let xpGain = 0;
    if (this.worldData.meta.mode === 'survival') {
      if (!evalRes.canHarvest) {
        this.callbacks.onToast(
          evalRes.reason
            ? `No drop — ${evalRes.reason}`
            : `Wrong tool — no resources dropped from ${def.name}.`,
          'warn'
        );
      } else {
        xpGain = getBlockMiningXp(id, true);
        const heldDef = this.getHeldItemDef();
        const isShears = Boolean(evalRes.isPreferredTool && heldDef?.toolKind === 'shears');
        const isLeaf =
          id === BlockId.OAK_LEAVES ||
          id === BlockId.PINE_LEAVES ||
          id === BlockId.BIRCH_LEAVES ||
          id === BlockId.JUNGLE_LEAVES ||
          id === BlockId.ACACIA_LEAVES ||
          id === BlockId.CHERRY_LEAVES;

        if (isLeaf) {
          if (isShears) {
            const leafMap: Record<number, ItemKey> = {
              [BlockId.OAK_LEAVES]: 'oak_leaves',
              [BlockId.PINE_LEAVES]: 'pine_leaves',
              [BlockId.BIRCH_LEAVES]: 'birch_leaves',
              [BlockId.JUNGLE_LEAVES]: 'jungle_leaves',
              [BlockId.ACACIA_LEAVES]: 'acacia_leaves',
              [BlockId.CHERRY_LEAVES]: 'cherry_leaves',
            };
            pendingDrops.push({ itemId: leafMap[id] || 'oak_leaves', count: 1 });
          } else {
            if (Math.random() < 0.2) {
              const saplingMap: Record<number, ItemKey> = {
                [BlockId.OAK_LEAVES]: 'oak_sapling',
                [BlockId.PINE_LEAVES]: 'pine_sapling',
                [BlockId.BIRCH_LEAVES]: 'birch_sapling',
                [BlockId.CHERRY_LEAVES]: 'cherry_sapling',
                [BlockId.JUNGLE_LEAVES]: 'oak_sapling',
                [BlockId.ACACIA_LEAVES]: 'oak_sapling',
              };
              pendingDrops.push({ itemId: saplingMap[id] || 'oak_sapling', count: 1 });
            } else if (id === BlockId.OAK_LEAVES && Math.random() < 0.22) {
              pendingDrops.push({ itemId: 'apple', count: 1 });
            }
          }
        } else if (id === BlockId.CLAY) {
          pendingDrops.push({ itemId: 'clay_ball', count: 4 });
        } else if (id === BlockId.SUGAR_CANE) {
          pendingDrops.push({ itemId: 'sugar_cane', count: 1 + caneAbove });
        } else if (id === BlockId.MELON_BLOCK) {
          pendingDrops.push({ itemId: 'melon_slice', count: 3 + Math.floor(Math.random() * 3) + extraFortune });
        } else if (id === BlockId.BEETROOT_CROP) {
          pendingDrops.push({ itemId: 'beetroot', count: 1 + extraFortune });
          pendingDrops.push({ itemId: 'beetroot_seeds', count: 1 + (Math.random() < 0.5 ? 1 : 0) });
        } else if (id === BlockId.POTATO_CROP) {
          pendingDrops.push({ itemId: 'potato', count: 2 + Math.floor(Math.random() * 2) + extraFortune });
        } else if (id === BlockId.COCOA_POD) {
          pendingDrops.push({ itemId: 'cocoa_beans', count: 2 + Math.floor(Math.random() * 2) + extraFortune });
        } else if (def.dropItem) {
          if (id === BlockId.GRAVEL && Math.random() < 0.24) {
            pendingDrops.push({ itemId: 'flint', count: 1 });
          } else if (id === BlockId.REDSTONE_ORE || id === BlockId.DEEPSLATE_REDSTONE_ORE) {
            pendingDrops.push({ itemId: 'redstone', count: 2 + Math.floor(Math.random() * 2) + extraFortune });
          } else if (id === BlockId.LAPIS_ORE) {
            pendingDrops.push({ itemId: 'lapis', count: 2 + Math.floor(Math.random() * 3) + extraFortune });
          } else {
            const isOre =
              id === BlockId.COAL_ORE ||
              id === BlockId.DIAMOND_ORE ||
              id === BlockId.DEEPSLATE_DIAMOND_ORE ||
              id === BlockId.EMERALD_ORE ||
              id === BlockId.DEEPSLATE_EMERALD_ORE ||
              id === BlockId.CRYSTAL_ORE ||
              id === BlockId.COPPER_ORE ||
              id === BlockId.TIN_ORE;
            pendingDrops.push({ itemId: def.dropItem, count: 1 + (isOre ? extraFortune : 0) });
            if (id === BlockId.WHEAT_CROP) {
              pendingDrops.push({ itemId: 'wheat_seeds', count: 1 + extraFortune });
            } else if (id === BlockId.CARROT_CROP) {
              pendingDrops.push({ itemId: 'carrot_seeds', count: 1 });
            } else if (id === BlockId.BERRY_CROP) {
              pendingDrops.push({ itemId: 'berry_seeds', count: 1 });
            }
          }
        }
      }
    }

    const deliverRewards = () => {
      if (this.disposed) return;
      if (xpGain > 0) this.awardXp(xpGain);
      for (const d of pendingDrops) {
        this.spawnDrop(d.itemId, d.count, wx + 0.5, wy + 0.45, wz + 0.5);
      }
      this.emitHud();
    };

    if (useAtomicClaim && this.callbacks.onBlockBreakClaim) {
      this.callbacks
        .onBlockBreakClaim(wx, wy, wz)
        .then((won) => {
          if (won) deliverRewards();
        })
        .catch(() => {
          deliverRewards();
        });
    } else {
      deliverRewards();
    }

    this.emitHud();
  }

  private spawnParticles(
    x: number,
    y: number,
    z: number,
    colorHex: number,
    count: number,
    options?: { speed?: number; gravity?: number; scale?: number; life?: number }
  ) {
    const spd = options?.speed ?? 4;
    const gravity = options?.gravity ?? 14;
    const scale = options?.scale ?? 1;
    const baseLife = options?.life ?? 0.45;
    const presetScale = this.settings.graphicsPreset === 'low' ? Math.max(1, Math.floor(count * 0.4)) : count;
    let pooledColor = this.particleColorPool.get(colorHex);
    if (!pooledColor) {
      pooledColor = new THREE.Color(colorHex);
      this.particleColorPool.set(colorHex, pooledColor);
    }
    for (let i = 0; i < presetScale; i++) {
      if (this.particles.length >= this.MAX_PARTICLES) {
        this.particles.shift();
      }
      this.particles.push({
        x: x + (Math.random() - 0.5) * 0.4,
        y: y + (Math.random() - 0.5) * 0.4,
        z: z + (Math.random() - 0.5) * 0.4,
        vx: (Math.random() - 0.5) * spd,
        vy: options?.gravity !== undefined && options.gravity < 2 ? -0.4 - Math.random() * 0.4 : 1.5 + Math.random() * 3.5,
        vz: (Math.random() - 0.5) * spd,
        life: baseLife + Math.random() * 0.25,
        maxLife: baseLife + 0.25,
        scale,
        gravity,
        color: pooledColor,
      });
    }
  }

  private getCachedDropMaterial(colorHex: string, emissiveHex: number): THREE.MeshStandardMaterial {
    const key = `${colorHex}:${emissiveHex}`;
    let mat = this.dropMatCache.get(key);
    if (!mat) {
      mat = new THREE.MeshStandardMaterial({
        color: colorHex,
        roughness: 0.5,
        emissive: emissiveHex,
        emissiveIntensity: emissiveHex ? 0.4 : 0,
      });
      this.dropMatCache.set(key, mat);
    }
    return mat;
  }

  private spawnDrop(
    itemId: ItemKey,
    count: number,
    x: number,
    y: number,
    z: number,
    durability?: number,
    maxDurability?: number,
    pickupDelay = 0.35,
    vel?: { vx?: number; vy?: number; vz?: number }
  ) {
    const visual = createDropVisual3D(itemId);
    visual.position.set(x, y, z);
    this.scene.add(visual);
    this.drops.push({
      id: `dr_${Date.now()}_${Math.random()}`,
      itemId,
      count,
      durability,
      maxDurability,
      mesh: visual,
      vx: vel?.vx ?? (Math.random() - 0.5) * 2.2,
      vy: vel?.vy ?? 3.1 + Math.random() * 1.1,
      vz: vel?.vz ?? (Math.random() - 0.5) * 2.2,
      phase: Math.random() * Math.PI * 2,
      life: 120,
      pickupDelay,
    });
  }

  // --- Inventory, Armor, Off-Hand, Durability & Repair Helpers ---
  public canFitItem(itemId: ItemKey): boolean {
    const def = ITEMS3D[itemId];
    const allLists = [this.worldData.player.hotbar, this.worldData.player.backpack];
    if (!def.maxDurability) {
      for (const list of allLists) {
        for (const s of list) {
          if (s && s.itemId === itemId && s.count < def.stackSize) return true;
        }
      }
    }
    for (const list of allLists) {
      for (const s of list) {
        if (!s) return true;
      }
    }
    return false;
  }

  public getHeldItem(): InventorySlot | null {
    return this.worldData.player.hotbar[this.worldData.player.selectedHotbar] || null;
  }

  private getHeldItemDef() {
    const slot = this.getHeldItem();
    return slot ? ITEMS3D[slot.itemId] : null;
  }

  public getItemCount(itemId: ItemKey): number {
    let total = 0;
    for (const s of this.worldData.player.hotbar) if (s?.itemId === itemId) total += s.count;
    for (const s of this.worldData.player.backpack) if (s?.itemId === itemId) total += s.count;
    return total;
  }

  public giveItem(
    itemId: ItemKey,
    count: number,
    durability?: number,
    maxDurability?: number,
    extra?: Pick<InventorySlot, 'enchants' | 'customName'>
  ): boolean {
    const def = ITEMS3D[itemId];
    let rem = count;
    const allLists = [this.worldData.player.hotbar, this.worldData.player.backpack];
    if (!def.maxDurability) {
      for (const list of allLists) {
        for (let i = 0; i < list.length && rem > 0; i++) {
          const s = list[i];
          if (s && s.itemId === itemId && s.count < def.stackSize) {
            const add = Math.min(rem, def.stackSize - s.count);
            s.count += add;
            rem -= add;
          }
        }
      }
    }
    for (const list of allLists) {
      for (let i = 0; i < list.length && rem > 0; i++) {
        if (!list[i]) {
          const add = Math.min(rem, def.stackSize);
          list[i] = withInitialDurability({
            itemId,
            count: add,
            durability,
            maxDurability,
            enchants: extra?.enchants ? { ...extra.enchants } : undefined,
            customName: extra?.customName,
          });
          rem -= add;
        }
      }
    }
    this.emitHud();
    return rem === 0;
  }

  public consumeItem(itemId: ItemKey, qty: number): boolean {
    if (this.getItemCount(itemId) < qty) return false;
    let rem = qty;
    const allLists = [this.worldData.player.hotbar, this.worldData.player.backpack];
    for (const list of allLists) {
      for (let i = 0; i < list.length && rem > 0; i++) {
        const s = list[i];
        if (s && s.itemId === itemId) {
          const take = Math.min(rem, s.count);
          s.count -= take;
          rem -= take;
          if (s.count <= 0) list[i] = null;
        }
      }
    }
    this.emitHud();
    return true;
  }

  private consumeSlot(hotbarIndex: number, qty: number) {
    if (this.worldData.meta.mode === 'creative') return;
    const s = this.worldData.player.hotbar[hotbarIndex];
    if (!s) return;
    s.count -= qty;
    if (s.count <= 0) {
      this.worldData.player.hotbar[hotbarIndex] = null;
    }
  }

  public craftRecipe(recipe: CraftRecipe3D): boolean {
    if (this.worldData.meta.mode !== 'creative') {
      for (const ing of recipe.ingredients) {
        if (this.getItemCount(ing.itemId) < ing.qty) return false;
      }
      for (const ing of recipe.ingredients) {
        this.consumeItem(ing.itemId, ing.qty);
      }
    }
    this.giveItem(recipe.outputItem, recipe.outputQty);
    soundEngine.playBuild();
    this.callbacks.onToast(`Crafted ${recipe.outputQty}x ${recipe.name}!`, 'good');
    this.emitHud();
    return true;
  }

  public takeOneFromSlot(area: 'hotbar' | 'backpack', idx: number): ItemKey | null {
    const arr = area === 'hotbar' ? this.worldData.player.hotbar : this.worldData.player.backpack;
    const s = arr[idx];
    if (!s) return null;
    const id = s.itemId;
    if (this.worldData.meta.mode !== 'creative') {
      s.count -= 1;
      if (s.count <= 0) arr[idx] = null;
    }
    this.refreshHeldItemVisual();
    this.emitHud();
    return id;
  }

  public consumeOneForGrid(itemId: ItemKey): boolean {
    if (this.worldData.meta.mode === 'creative') return true;
    return this.consumeItem(itemId, 1);
  }

  public returnCraftItemsToInventory(items: { itemId: ItemKey; count: number }[]) {
    if (this.worldData.meta.mode === 'creative') return;
    for (const it of items) {
      if (it.count <= 0) continue;
      if (!this.giveItem(it.itemId, it.count)) {
        this.spawnDrop(it.itemId, it.count, this.px, this.py + 0.9, this.pz, undefined, undefined, 0.2);
      }
    }
    this.refreshHeldItemVisual();
    this.emitHud();
  }

  public claimGridCraftOutput(outputItem: ItemKey, outputQty: number, recipeName: string) {
    if (!this.giveItem(outputItem, outputQty)) {
      this.spawnDrop(outputItem, outputQty, this.px, this.py + 0.9, this.pz, undefined, undefined, 0.2);
    }
    soundEngine.playBuild();
    this.callbacks.onToast(`Crafted ${outputQty}x ${recipeName}!`, 'good');
    this.refreshHeldItemVisual();
    this.emitHud();
  }

  public equipOffhandFromSlot(area: 'hotbar' | 'backpack', index: number) {
    const arr = area === 'hotbar' ? this.worldData.player.hotbar : this.worldData.player.backpack;
    const src = arr[index];
    if (!src) return;
    const prev = this.worldData.player.offhandSlot || null;
    if (prev && prev.itemId === src.itemId && !ITEMS3D[src.itemId]?.maxDurability) {
      const def = ITEMS3D[src.itemId];
      const add = Math.min(src.count, def.stackSize - prev.count);
      if (add > 0) {
        prev.count += add;
        src.count -= add;
        if (src.count <= 0) arr[index] = null;
        this.refreshHeldItemVisual(true);
        soundEngine.playUiToggle();
        this.emitHud();
        return;
      }
    }
    this.worldData.player.offhandSlot = { ...src };
    arr[index] = prev ? { ...prev } : null;
    this.refreshHeldItemVisual(true);
    soundEngine.playBuild();
    this.emitHud();
  }

  public unequipOffhand() {
    const off = this.worldData.player.offhandSlot;
    if (!off) return;
    if (this.giveItem(off.itemId, off.count, off.durability, off.maxDurability)) {
      this.worldData.player.offhandSlot = null;
      this.refreshHeldItemVisual(true);
      soundEngine.playUiClick();
      this.emitHud();
    } else {
      this.callbacks.onToast('Inventory full!', 'warn');
    }
  }

  public swapHotbarWithOffhand() {
    const idx = this.worldData.player.selectedHotbar;
    const main = this.worldData.player.hotbar[idx] || null;
    const off = this.worldData.player.offhandSlot || null;
    if (!main && !off) return;
    this.worldData.player.hotbar[idx] = off;
    this.worldData.player.offhandSlot = main;
    this.refreshHeldItemVisual(true);
    soundEngine.playUiToggle();
    this.emitHud();
  }

  public repairToolSlot(area: 'hotbar' | 'backpack', index: number): boolean {
    const arr = area === 'hotbar' ? this.worldData.player.hotbar : this.worldData.player.backpack;
    const slot = arr[index];
    if (!slot) return false;
    const def = ITEMS3D[slot.itemId];
    if (!def.maxDurability) return false;

    const maxDur = slot.maxDurability ?? def.maxDurability;
    const curDur = slot.durability ?? maxDur;
    if (curDur >= maxDur) {
      this.callbacks.onToast(`${def.name} is already at full durability!`, 'info');
      return false;
    }

    const cost = REPAIR_COSTS_3D[slot.itemId];
    if (this.worldData.meta.mode !== 'creative' && cost) {
      if (this.getItemCount(cost.material) < cost.qty) {
        this.callbacks.onToast(
          `Need ${cost.qty}x ${ITEMS3D[cost.material].name} to repair ${def.name}.`,
          'warn'
        );
        return false;
      }
      this.consumeItem(cost.material, cost.qty);
    }

    slot.durability = maxDur;
    slot.maxDurability = maxDur;
    soundEngine.playRepair();
    this.callbacks.onToast(`Repaired ${def.name} to 100%!`, 'good');
    this.emitHud();
    return true;
  }

  public mergeRepairToolSlots(
    areaA: 'hotbar' | 'backpack',
    idxA: number,
    areaB: 'hotbar' | 'backpack',
    idxB: number
  ): boolean {
    if (areaA === areaB && idxA === idxB) return false;
    const arrA = areaA === 'hotbar' ? this.worldData.player.hotbar : this.worldData.player.backpack;
    const arrB = areaB === 'hotbar' ? this.worldData.player.hotbar : this.worldData.player.backpack;
    const slotA = arrA[idxA];
    const slotB = arrB[idxB];
    if (!slotA || !slotB || slotA.itemId !== slotB.itemId) return false;

    const def = ITEMS3D[slotA.itemId];
    if (!def.maxDurability) return false;
    const maxDur = def.maxDurability;
    const durA = slotA.durability ?? maxDur;
    const durB = slotB.durability ?? maxDur;
    slotA.durability = Math.min(maxDur, Math.round(durA + durB + maxDur * 0.15));
    slotA.maxDurability = maxDur;
    arrB[idxB] = null;
    soundEngine.playRepair();
    this.callbacks.onToast(`Merged & repaired ${def.name}!`, 'good');
    this.emitHud();
    return true;
  }

  private recomputeArmorTotal() {
    const slots = this.worldData.player.armorSlots || {};
    let total = 0;
    (['helmet', 'chest', 'legs', 'boots'] as ArmorSlotKind[]).forEach((k) => {
      const id = slots[k];
      if (id && ITEMS3D[id]?.armorDefense) {
        total += ITEMS3D[id].armorDefense!;
      }
    });
    this.worldData.player.armor = total;
    this.worldData.player.equippedArmor = slots.chest || null;
  }

  public equipArmorFromSlot(area: 'hotbar' | 'backpack', index: number) {
    const arr = area === 'hotbar' ? this.worldData.player.hotbar : this.worldData.player.backpack;
    const s = arr[index];
    if (!s) return;
    const def = ITEMS3D[s.itemId];
    if (!def.armorDefense) return;

    if (!this.worldData.player.armorSlots) {
      this.worldData.player.armorSlots = {};
    }
    const slotKind: ArmorSlotKind = def.armorSlot || 'chest';
    const prev = this.worldData.player.armorSlots[slotKind] || null;
    this.worldData.player.armorSlots[slotKind] = s.itemId;
    arr[index] = prev ? withInitialDurability({ itemId: prev, count: 1 }) : null;
    this.recomputeArmorTotal();
    soundEngine.playBuild();
    this.emitHud();
  }

  public unequipArmorSlot(slotKind: ArmorSlotKind) {
    const slots = this.worldData.player.armorSlots;
    if (!slots || !slots[slotKind]) return;
    const itemId = slots[slotKind]!;
    if (this.giveItem(itemId, 1)) {
      slots[slotKind] = null;
      this.recomputeArmorTotal();
      soundEngine.playUiClick();
      this.emitHud();
    } else {
      this.callbacks.onToast('Inventory full!', 'warn');
    }
  }

  public dropInventorySlot(area: 'hotbar' | 'backpack', index: number) {
    const arr = area === 'hotbar' ? this.worldData.player.hotbar : this.worldData.player.backpack;
    const s = arr[index];
    if (!s) return;
    arr[index] = null;
    const dropX = this.px - Math.sin(this.yaw) * 1.1;
    const dropZ = this.pz - Math.cos(this.yaw) * 1.1;
    this.spawnDrop(s.itemId, s.count, dropX, this.py + 1.0, dropZ, s.durability, s.maxDurability, 1.5, {
      vx: -Math.sin(this.yaw) * 3.4,
      vy: 2.8,
      vz: -Math.cos(this.yaw) * 3.4,
    });
    soundEngine.playUiClick();
    this.emitHud();
  }

  public splitInventorySlot(area: 'hotbar' | 'backpack', index: number) {
    const arr = area === 'hotbar' ? this.worldData.player.hotbar : this.worldData.player.backpack;
    const s = arr[index];
    if (!s || s.count <= 1) return;
    const half = Math.floor(s.count / 2);
    const emptyIdx = this.worldData.player.backpack.findIndex((x) => !x);
    if (emptyIdx >= 0) {
      s.count -= half;
      this.worldData.player.backpack[emptyIdx] = { itemId: s.itemId, count: half };
    } else {
      const hotEmpty = this.worldData.player.hotbar.findIndex((x) => !x);
      if (hotEmpty < 0) {
        this.callbacks.onToast('No free slot to split stack!', 'warn');
        return;
      }
      s.count -= half;
      this.worldData.player.hotbar[hotEmpty] = { itemId: s.itemId, count: half };
    }
    soundEngine.playUiClick();
    this.emitHud();
  }

  public sortBackpack() {
    const items = this.worldData.player.backpack.filter(Boolean) as InventorySlot[];
    items.sort((a, b) => {
      const da = ITEMS3D[a.itemId];
      const db = ITEMS3D[b.itemId];
      if (da.category !== db.category) return da.category.localeCompare(db.category);
      return da.name.localeCompare(db.name);
    });
    const next: (InventorySlot | null)[] = new Array(27).fill(null);
    items.forEach((it, idx) => {
      if (idx < 27) next[idx] = it;
    });
    this.worldData.player.backpack = next;
    soundEngine.playUiClick();
    this.emitHud();
  }

  public swapSlots(
    fromArea: 'hotbar' | 'backpack',
    fromIdx: number,
    toArea: 'hotbar' | 'backpack',
    toIdx: number
  ) {
    const srcArr = fromArea === 'hotbar' ? this.worldData.player.hotbar : this.worldData.player.backpack;
    const dstArr = toArea === 'hotbar' ? this.worldData.player.hotbar : this.worldData.player.backpack;
    const tmp = dstArr[toIdx];
    dstArr[toIdx] = srcArr[fromIdx];
    srcArr[fromIdx] = tmp;
    this.emitHud();
  }

  public buyShopItem(itemId: ItemKey, qty: number): boolean {
    const def = ITEMS3D[itemId];
    const cost = (def.buyPrice || 10) * qty;
    if (this.worldData.player.coins < cost) return false;
    this.worldData.player.coins -= cost;
    this.giveItem(itemId, qty);
    soundEngine.playCoin();
    this.callbacks.onToast(`Bought ${qty}x ${def.name} (-${cost}c)`, 'good');
    this.emitHud();
    return true;
  }

  public sellShopItem(itemId: ItemKey, qty: number): boolean {
    const have = this.getItemCount(itemId);
    const actual = Math.min(have, qty);
    if (actual <= 0) return false;
    const def = ITEMS3D[itemId];
    const earned = def.sellPrice * actual;
    this.consumeItem(itemId, actual);
    this.worldData.player.coins += earned;
    soundEngine.playCoin();
    this.callbacks.onToast(`Sold ${actual}x ${def.name} (+${earned}c)`, 'good');
    this.emitHud();
    return true;
  }

  public storeItemInChest(chestKey: string, area: 'hotbar' | 'backpack', idx: number): ChestData | null {
    const chest = this.chests.get(chestKey);
    if (!chest) return null;
    const arr = area === 'hotbar' ? this.worldData.player.hotbar : this.worldData.player.backpack;
    const src = arr[idx];
    if (!src) return chest;
    const def = ITEMS3D[src.itemId];
    if (!def.maxDurability) {
      for (let i = 0; i < chest.slots.length; i++) {
        const c = chest.slots[i];
        if (c && c.itemId === src.itemId && c.count < def.stackSize) {
          const move = Math.min(src.count, def.stackSize - c.count);
          c.count += move;
          src.count -= move;
          if (src.count <= 0) {
            arr[idx] = null;
            soundEngine.playBuild();
            this.emitHud();
            return { ...chest, slots: [...chest.slots] };
          }
        }
      }
    }
    for (let i = 0; i < chest.slots.length; i++) {
      if (!chest.slots[i]) {
        chest.slots[i] = { ...src };
        arr[idx] = null;
        soundEngine.playBuild();
        this.emitHud();
        return { ...chest, slots: [...chest.slots] };
      }
    }
    return { ...chest, slots: [...chest.slots] };
  }

  public takeItemFromChest(chestKey: string, chestIdx: number): ChestData | null {
    const chest = this.chests.get(chestKey);
    if (!chest) return null;
    const slot = chest.slots[chestIdx];
    if (!slot) return chest;
    if (
      this.giveItem(slot.itemId, slot.count, slot.durability, slot.maxDurability, {
        enchants: slot.enchants,
        customName: slot.customName,
      })
    ) {
      chest.slots[chestIdx] = null;
      soundEngine.playHarvest(false);
    }
    this.emitHud();
    return { ...chest, slots: [...chest.slots] };
  }

  public getChestSnapshot(chestKey: string): ChestData | null {
    const c = this.chests.get(chestKey);
    return c ? { ...c, slots: c.slots.map((s) => (s ? { ...s } : null)) } : null;
  }

  private getSlotContainerArray(
    chestKey: string,
    kind: 'chest' | 'hotbar' | 'backpack'
  ): (InventorySlot | null)[] | null {
    if (kind === 'hotbar') return this.worldData.player.hotbar;
    if (kind === 'backpack') return this.worldData.player.backpack;
    return this.chests.get(chestKey)?.slots || null;
  }

  public swapOrMergeContainerSlots(
    chestKey: string,
    fromKind: 'chest' | 'hotbar' | 'backpack',
    fromIdx: number,
    toKind: 'chest' | 'hotbar' | 'backpack',
    toIdx: number
  ): ChestData | null {
    if (fromKind === toKind && fromIdx === toIdx) return this.getChestSnapshot(chestKey);
    const srcArr = this.getSlotContainerArray(chestKey, fromKind);
    const dstArr = this.getSlotContainerArray(chestKey, toKind);
    if (!srcArr || !dstArr) return null;
    const src = srcArr[fromIdx];
    const dst = dstArr[toIdx];
    if (!src) return this.getChestSnapshot(chestKey);

    const def = ITEMS3D[src.itemId];
    if (dst && dst.itemId === src.itemId && !def.maxDurability && dst.count < def.stackSize) {
      const add = Math.min(src.count, def.stackSize - dst.count);
      dst.count += add;
      src.count -= add;
      if (src.count <= 0) srcArr[fromIdx] = null;
    } else {
      dstArr[toIdx] = src;
      srcArr[fromIdx] = dst;
    }
    soundEngine.playUiClick();
    this.emitHud();
    return this.getChestSnapshot(chestKey);
  }

  public splitContainerSlot(
    chestKey: string,
    kind: 'chest' | 'hotbar' | 'backpack',
    idx: number
  ): ChestData | null {
    const arr = this.getSlotContainerArray(chestKey, kind);
    if (!arr) return null;
    const slot = arr[idx];
    if (!slot || slot.count <= 1) return this.getChestSnapshot(chestKey);
    const emptyIdx = arr.findIndex((x) => !x);
    if (emptyIdx < 0) {
      this.callbacks.onToast('No empty slot in this container to split stack.', 'warn');
      return this.getChestSnapshot(chestKey);
    }
    const half = Math.floor(slot.count / 2);
    slot.count -= half;
    arr[emptyIdx] = { itemId: slot.itemId, count: half };
    soundEngine.playUiClick();
    this.emitHud();
    return this.getChestSnapshot(chestKey);
  }

  public sortChest(chestKey: string): ChestData | null {
    const chest = this.chests.get(chestKey);
    if (!chest) return null;
    const items = chest.slots.filter(Boolean) as InventorySlot[];
    items.sort((a, b) => {
      const da = ITEMS3D[a.itemId];
      const db = ITEMS3D[b.itemId];
      if (da.category !== db.category) return da.category.localeCompare(db.category);
      return da.name.localeCompare(db.name);
    });
    const next: (InventorySlot | null)[] = new Array(chest.slots.length).fill(null);
    items.forEach((it, i) => {
      if (i < next.length) next[i] = it;
    });
    chest.slots = next;
    soundEngine.playUiClick();
    this.emitHud();
    return this.getChestSnapshot(chestKey);
  }

  public loadFurnaceFromSlot(
    furnaceKey: string,
    role: 'input' | 'fuel',
    area: 'hotbar' | 'backpack',
    idx: number
  ): FurnaceData | null {
    const furnace = this.furnaces.get(furnaceKey);
    if (!furnace) return null;
    const arr = area === 'hotbar' ? this.worldData.player.hotbar : this.worldData.player.backpack;
    const src = arr[idx];
    if (!src) return furnace;
    const def = ITEMS3D[src.itemId];
    if (role === 'input' && !def.smeltOutput) {
      this.callbacks.onToast('Only raw ores, sand, cobble, or raw meat/fish/potato can be smelted!', 'warn');
      return furnace;
    }
    if (role === 'input') {
      const isFoodInput = src.itemId === 'raw_beef' || src.itemId === 'raw_fish' || src.itemId === 'potato';
      if (furnace.kind === 'blast_furnace' && isFoodInput) {
        this.callbacks.onToast('Blast Furnace smelts ores & stone only — use Smoker for food!', 'warn');
        return furnace;
      }
      if (furnace.kind === 'smoker' && !isFoodInput) {
        this.callbacks.onToast('Smoker cooks food only (Meat, Fish, Potatoes)!', 'warn');
        return furnace;
      }
    }
    if (role === 'fuel' && !def.fuelSeconds) {
      this.callbacks.onToast('Use Coal, Wood Logs, or Planks as fuel!', 'warn');
      return furnace;
    }
    const existing = role === 'input' ? furnace.input : furnace.fuel;
    if (!existing) {
      if (role === 'input') furnace.input = { ...src };
      else furnace.fuel = { ...src };
      arr[idx] = null;
    } else if (existing.itemId === src.itemId) {
      const add = Math.min(src.count, def.stackSize - existing.count);
      existing.count += add;
      src.count -= add;
      if (src.count <= 0) arr[idx] = null;
    }
    soundEngine.playBuild();
    this.emitHud();
    return { ...furnace };
  }

  public collectFurnaceSlot(furnaceKey: string, role: 'input' | 'fuel' | 'output'): FurnaceData | null {
    const furnace = this.furnaces.get(furnaceKey);
    if (!furnace) return null;
    const target = role === 'input' ? furnace.input : role === 'fuel' ? furnace.fuel : furnace.output;
    if (!target) return furnace;
    if (this.giveItem(target.itemId, target.count)) {
      if (role === 'input') furnace.input = null;
      else if (role === 'fuel') furnace.fuel = null;
      else furnace.output = null;
      soundEngine.playHarvest(true);
    }
    this.emitHud();
    return { ...furnace };
  }

  public getFurnaceSnapshot(furnaceKey: string): FurnaceData | null {
    const f = this.furnaces.get(furnaceKey);
    return f ? { ...f } : null;
  }

  private applyPotionEffect(id: PotionEffectId) {
    const meta: Record<PotionEffectId, { label: string; sec: number }> = {
      healing: { label: 'Instant Heal', sec: 0 },
      swiftness: { label: 'Swiftness', sec: 45 },
      strength: { label: 'Strength', sec: 45 },
      fire_resist: { label: 'Fire Resist', sec: 60 },
      regeneration: { label: 'Regen', sec: 35 },
    };
    const info = meta[id];
    if (info.sec <= 0) return;
    const existing = this.potionEffects.find((e) => e.id === id);
    if (existing) {
      existing.remainingSec = Math.max(existing.remainingSec, info.sec);
    } else {
      this.potionEffects.push({ id, label: info.label, remainingSec: info.sec });
    }
  }

  public enchantSlot(
    area: 'hotbar' | 'backpack',
    idx: number,
    enchId: EnchantmentId
  ): boolean {
    const arr = area === 'hotbar' ? this.worldData.player.hotbar : this.worldData.player.backpack;
    const slot = arr[idx];
    if (!slot) return false;
    const def = ITEMS3D[slot.itemId];
    if (!def.maxDurability) {
      this.callbacks.onToast('Only tools, weapons, bows, or armor can be enchanted!', 'warn');
      return false;
    }
    const curLvl = slot.enchants?.[enchId] || 0;
    const maxLvl = enchId === 'unbreaking' || enchId === 'fortune' ? 3 : 3;
    if (curLvl >= maxLvl) {
      this.callbacks.onToast(`${enchId} is already at Max Level (${maxLvl})!`, 'info');
      return false;
    }
    const nextLvl = curLvl + 1;
    const lapisCost = nextLvl;
    const xpCost = nextLvl * 15;
    if (this.worldData.meta.mode !== 'creative') {
      if (this.getItemCount('lapis') < lapisCost) {
        this.callbacks.onToast(`Need ${lapisCost}x Lapis Lazuli to enchant!`, 'warn');
        return false;
      }
      if (this.worldData.player.xp < xpCost && this.worldData.player.level <= 1) {
        this.callbacks.onToast(`Need ${xpCost} XP to enchant (mine ores or defeat mobs)!`, 'warn');
        return false;
      }
      this.consumeItem('lapis', lapisCost);
      this.worldData.player.xp = Math.max(0, this.worldData.player.xp - xpCost);
    }
    slot.enchants = { ...(slot.enchants || {}), [enchId]: nextLvl };
    soundEngine.playHarvest(true);
    this.spawnParticles(this.px, this.py + 1.2, this.pz, 0x38bdf8, 12);
    this.callbacks.onToast(`Enchanted ${def.name} with ${enchId.toUpperCase()} ${nextLvl}!`, 'good');
    this.emitHud();
    return true;
  }

  public grindstoneSlot(area: 'hotbar' | 'backpack', idx: number): boolean {
    const arr = area === 'hotbar' ? this.worldData.player.hotbar : this.worldData.player.backpack;
    const slot = arr[idx];
    if (!slot) return false;
    const def = ITEMS3D[slot.itemId];
    if (!def.maxDurability) return false;
    const enchCount = slot.enchants ? Object.values(slot.enchants).reduce((a, b) => a + (b || 0), 0) : 0;
    if (enchCount === 0) {
      this.callbacks.onToast('No enchantments on this item to disenchant.', 'info');
      return false;
    }
    slot.enchants = undefined;
    const maxDur = slot.maxDurability ?? def.maxDurability;
    slot.durability = Math.min(maxDur, (slot.durability ?? maxDur) + Math.round(maxDur * 0.15));
    const bonusXp = enchCount * 14;
    this.awardXp(bonusXp);
    soundEngine.playRepair();
    this.callbacks.onToast(`Disenchanted ${def.name}: +${bonusXp} XP & +15% durability!`, 'good');
    this.emitHud();
    return true;
  }

  public anvilRepairAndRename(
    area: 'hotbar' | 'backpack',
    idx: number,
    customName?: string
  ): boolean {
    const arr = area === 'hotbar' ? this.worldData.player.hotbar : this.worldData.player.backpack;
    const slot = arr[idx];
    if (!slot) return false;
    const def = ITEMS3D[slot.itemId];
    const trimmed = (customName ?? '').trim().slice(0, 28);
    if (def.maxDurability) {
      const maxDur = slot.maxDurability ?? def.maxDurability;
      const curDur = slot.durability ?? maxDur;
      if (curDur < maxDur) {
        const cost = REPAIR_COSTS_3D[slot.itemId];
        if (this.worldData.meta.mode !== 'creative' && cost) {
          if (this.getItemCount(cost.material) < cost.qty) {
            this.callbacks.onToast(`Need ${cost.qty}x ${ITEMS3D[cost.material].name} to forge-repair!`, 'warn');
            return false;
          }
          this.consumeItem(cost.material, cost.qty);
        }
        slot.durability = maxDur;
        slot.maxDurability = maxDur;
      }
    }
    if (trimmed) {
      slot.customName = trimmed;
    }
    soundEngine.playRepair();
    this.callbacks.onToast(`Anvil forged ${trimmed || def.name}!`, 'good');
    this.emitHud();
    return true;
  }

  public smithingUpgradeSlot(area: 'hotbar' | 'backpack', idx: number): boolean {
    const arr = area === 'hotbar' ? this.worldData.player.hotbar : this.worldData.player.backpack;
    const slot = arr[idx];
    if (!slot) return false;
    const upgradeMap: Partial<Record<ItemKey, { to: ItemKey; mat: ItemKey; qty: number }>> = {
      iron_pickaxe: { to: 'diamond_pickaxe', mat: 'diamond', qty: 2 },
      iron_axe: { to: 'diamond_axe', mat: 'diamond', qty: 2 },
      iron_shovel: { to: 'diamond_shovel', mat: 'diamond', qty: 1 },
      iron_sword: { to: 'diamond_sword', mat: 'diamond', qty: 2 },
      iron_hoe: { to: 'diamond_hoe', mat: 'diamond', qty: 2 },
      iron_helmet: { to: 'diamond_helmet', mat: 'diamond', qty: 2 },
      iron_chestplate: { to: 'diamond_chestplate', mat: 'diamond', qty: 3 },
      iron_leggings: { to: 'diamond_leggings', mat: 'diamond', qty: 3 },
      iron_boots: { to: 'diamond_boots', mat: 'diamond', qty: 2 },
      diamond_pickaxe: { to: 'crystal_pickaxe', mat: 'crystal_shard', qty: 2 },
      diamond_axe: { to: 'crystal_axe', mat: 'crystal_shard', qty: 2 },
      diamond_shovel: { to: 'crystal_shovel', mat: 'crystal_shard', qty: 1 },
      diamond_sword: { to: 'crystal_sword', mat: 'crystal_shard', qty: 2 },
    };
    const rule = upgradeMap[slot.itemId];
    if (!rule) {
      this.callbacks.onToast('Select Iron or Diamond gear to forge-upgrade!', 'warn');
      return false;
    }
    if (this.worldData.meta.mode !== 'creative') {
      if (this.getItemCount(rule.mat) < rule.qty) {
        this.callbacks.onToast(`Need ${rule.qty}x ${ITEMS3D[rule.mat].name} to smith upgrade!`, 'warn');
        return false;
      }
      this.consumeItem(rule.mat, rule.qty);
    }
    const newDef = ITEMS3D[rule.to];
    arr[idx] = {
      itemId: rule.to,
      count: 1,
      durability: newDef.maxDurability,
      maxDurability: newDef.maxDurability,
      enchants: slot.enchants ? { ...slot.enchants } : undefined,
      customName: slot.customName,
    };
    soundEngine.playRepair();
    this.refreshHeldItemVisual();
    this.callbacks.onToast(`Smithed ${newDef.name} (kept enchantments)!`, 'good');
    this.emitHud();
    return true;
  }

  public brewPotion(
    potionId:
      | 'healing_potion'
      | 'swiftness_potion'
      | 'strength_potion'
      | 'fire_resist_potion'
      | 'regen_potion'
  ): boolean {
    const recipes: Record<typeof potionId, { reagent: ItemKey; label: string }> = {
      healing_potion: { reagent: 'melon_slice', label: 'Potion of Healing' },
      swiftness_potion: { reagent: 'sugar', label: 'Potion of Swiftness' },
      strength_potion: { reagent: 'gunpowder', label: 'Potion of Strength' },
      fire_resist_potion: { reagent: 'slimeball', label: 'Potion of Fire Resist' },
      regen_potion: { reagent: 'crystal_shard', label: 'Potion of Regeneration' },
    };
    const r = recipes[potionId];
    if (this.worldData.meta.mode !== 'creative') {
      if (this.getItemCount('water_bottle') < 1) {
        this.callbacks.onToast('Need a Water Bottle (fill Glass Bottle at Water/Cauldron)!', 'warn');
        return false;
      }
      if (this.getItemCount(r.reagent) < 1) {
        this.callbacks.onToast(`Need 1x ${ITEMS3D[r.reagent].name} to brew ${r.label}!`, 'warn');
        return false;
      }
      this.consumeItem('water_bottle', 1);
      this.consumeItem(r.reagent, 1);
    }
    this.giveItem(potionId, 1);
    soundEngine.playWater();
    soundEngine.playHarvest(true);
    this.callbacks.onToast(`Brewed ${r.label}!`, 'good');
    this.emitHud();
    return true;
  }

  public stonecutCraft(inputItem: ItemKey, outputItem: ItemKey, qty: number): boolean {
    if (this.worldData.meta.mode !== 'creative') {
      if (this.getItemCount(inputItem) < 1) {
        this.callbacks.onToast(`Need 1x ${ITEMS3D[inputItem].name}!`, 'warn');
        return false;
      }
      this.consumeItem(inputItem, 1);
    }
    this.giveItem(outputItem, qty);
    soundEngine.playMaterialHit('stone', false);
    this.callbacks.onToast(`Stonecut ${qty}x ${ITEMS3D[outputItem].name}!`, 'good');
    this.emitHud();
    return true;
  }

  public loomCraft(outputItem: ItemKey, ingredients: { itemId: ItemKey; qty: number }[], qty: number): boolean {
    if (this.worldData.meta.mode !== 'creative') {
      for (const ing of ingredients) {
        if (this.getItemCount(ing.itemId) < ing.qty) {
          this.callbacks.onToast(`Need ${ing.qty}x ${ITEMS3D[ing.itemId].name}!`, 'warn');
          return false;
        }
      }
      for (const ing of ingredients) {
        this.consumeItem(ing.itemId, ing.qty);
      }
    }
    this.giveItem(outputItem, qty);
    soundEngine.playBuild();
    this.callbacks.onToast(`Wove ${qty}x ${ITEMS3D[outputItem].name}!`, 'good');
    this.emitHud();
    return true;
  }

  public cartographyAddWaypoint(name: string, color = '#38bdf8'): boolean {
    const clean = name.trim().slice(0, 24) || 'Charted Outpost';
    if (this.worldData.meta.mode !== 'creative') {
      if (this.getItemCount('paper') < 1) {
        this.callbacks.onToast('Need 1x Parchment Paper to chart a Map Waypoint!', 'warn');
        return false;
      }
      this.consumeItem('paper', 1);
    }
    this.addMarker(clean, Math.floor(this.px), Math.floor(this.pz), color);
    soundEngine.playHarvest(true);
    this.callbacks.onToast(`Charted Waypoint "${clean}" on your Map!`, 'good');
    this.emitHud();
    return true;
  }

  private isInUnsafeStructureZone(x: number, z: number): boolean {
    return (
      z >= -8.8 &&
      z <= -2.5 &&
      ((x >= -18.5 && x <= -5.5) || (x >= 5.5 && x <= 18.5))
    );
  }

  public isSafePlayerPosition(x: number, y: number, z: number): boolean {
    if (y <= MIN_Y + 1 || y >= MAX_Y - 2) return false;
    if (this.isInUnsafeStructureZone(x, z)) return false;
    if (this.collidesPlayer(x, y, z)) return false;

    const bx = Math.floor(x);
    const bz = Math.floor(z);
    const byFeet = Math.floor(y + 0.1);
    const byHead = Math.floor(y + 1.55);

    const feetBlock = this.getBlock(bx, byFeet, bz);
    const headBlock = this.getBlock(bx, byHead, bz);
    if (feetBlock === BlockId.WATER || headBlock === BlockId.WATER) return false;

    const groundBlock = this.getBlock(bx, Math.floor(y - 0.15), bz);
    const lowerGround = this.getBlock(bx, Math.floor(y - 1.1), bz);
    const hasSupport =
      (groundBlock !== BlockId.AIR && groundBlock !== BlockId.WATER && BLOCKS[groundBlock]?.solid) ||
      (lowerGround !== BlockId.AIR && lowerGround !== BlockId.WATER && BLOCKS[lowerGround]?.solid);
    if (!hasSupport) return false;

    return true;
  }

  public findSafeSpawnPosition(
    targetX: number,
    targetY: number,
    targetZ: number
  ): { x: number; y: number; z: number } {
    if (this.isSafePlayerPosition(targetX, targetY, targetZ)) {
      return { x: targetX, y: targetY, z: targetZ };
    }

    const candidates: { x: number; y: number; z: number }[] = [
      { x: targetX, y: VILLAGE_GROUND_Y + 1.05, z: targetZ },
      getSafePlotSpawnPosition(0),
      getSafePlotSpawnPosition(1),
      getSafePlotSpawnPosition(2),
      getSafePlotSpawnPosition(3),
      VILLAGE_PLAZA_SPAWN,
    ];

    for (const c of candidates) {
      if (this.isSafePlayerPosition(c.x, c.y, c.z)) {
        return c;
      }
    }

    // Spiral terrain surface search around plaza / target
    const seed = this.worldData.meta.seed;
    for (let r = 1; r <= 18; r += 2) {
      for (const [dx, dz] of [
        [0, r],
        [r, 0],
        [0, -r],
        [-r, 0],
        [r, r],
        [-r, r],
      ]) {
        const sx = Math.floor(targetX + dx) + 0.5;
        const sz = Math.floor(targetZ + dz) + 0.5;
        const th = getTerrainHeightAt(Math.floor(sx), Math.floor(sz), seed);
        const sy = Math.max(VILLAGE_GROUND_Y + 1.05, th + 1.05);
        if (this.isSafePlayerPosition(sx, sy, sz)) {
          return { x: sx, y: sy, z: sz };
        }
      }
    }

    return { ...VILLAGE_PLAZA_SPAWN };
  }

  public respawnPlayer() {
    const fallback = getSafePlotSpawnPosition(0);
    const sp = this.worldData.player.spawnPoint || fallback;
    this.px = sp.x;
    this.py = sp.y;
    this.pz = sp.z;
    this.vx = 0;
    this.vy = 0;
    this.vz = 0;
    this.worldData.player.hp = this.worldData.player.maxHp;
    this.worldData.player.hunger = this.worldData.player.maxHunger;
    this.oxygen = this.maxOxygen;
    this.drownAccum = 0;
    this.crouch = false;
    this.isDead = false;
    this.invulnTimer = 2.5;
    this.updateLoadedChunks();

    const safe = this.findSafeSpawnPosition(sp.x, sp.y, sp.z);
    this.px = safe.x;
    this.py = safe.y;
    this.pz = safe.z;
    this.fallStartY = this.py;
    this.emitHud();
  }

  public teleportToPlot(slotIndex: number) {
    const plotSpawn = getSafePlotSpawnPosition(slotIndex);
    this.px = plotSpawn.x;
    this.py = plotSpawn.y;
    this.pz = plotSpawn.z;
    this.updateLoadedChunks();
    const safe = this.findSafeSpawnPosition(plotSpawn.x, plotSpawn.y, plotSpawn.z);
    this.px = safe.x;
    this.py = safe.y;
    this.pz = safe.z;
    this.fallStartY = this.py;
    this.worldData.player.spawnPoint = { x: this.px, y: this.py, z: this.pz };
    this.emitHud();
  }

  public exportSavedWorldData(): SavedWorldData {
    this.worldData.player.x = this.px;
    this.worldData.player.y = this.py;
    this.worldData.player.z = this.pz;
    this.worldData.player.yaw = this.yaw;
    this.worldData.player.pitch = this.pitch;
    this.worldData.minecarts = this.minecarts.map((m) => ({ ...m, riderUid: null }));
    return this.worldData;
  }

  private raycastFluidOrBlock(maxDist = 5.4) {
    this._rayOrigin.set(this.px, this.py + this.currentEyeHeight, this.pz);
    this._rayDir
      .set(
        -Math.sin(this.yaw) * Math.cos(this.pitch),
        Math.sin(this.pitch),
        -Math.cos(this.yaw) * Math.cos(this.pitch)
      )
      .normalize();

    let prevX = Math.floor(this._rayOrigin.x);
    let prevY = Math.floor(this._rayOrigin.y);
    let prevZ = Math.floor(this._rayOrigin.z);
    for (let t = 0.1; t <= maxDist; t += 0.08) {
      const sx = Math.floor(this._rayOrigin.x + this._rayDir.x * t);
      const sy = Math.floor(this._rayOrigin.y + this._rayDir.y * t);
      const sz = Math.floor(this._rayOrigin.z + this._rayDir.z * t);
      if (sx === prevX && sy === prevY && sz === prevZ) continue;
      const b = this.getBlock(sx, sy, sz);
      if (b !== BlockId.AIR) {
        return { hx: sx, hy: sy, hz: sz, px: prevX, py: prevY, pz: prevZ, blockId: b };
      }
      prevX = sx;
      prevY = sy;
      prevZ = sz;
    }
    return null;
  }

  // --- Raycast DDA (includes upper half of 2-tall Doors!) ---
  private updateTargetBlock() {
    this._rayOrigin.set(this.px, this.py + this.currentEyeHeight, this.pz);
    this._rayDir
      .set(
        -Math.sin(this.yaw) * Math.cos(this.pitch),
        Math.sin(this.pitch),
        -Math.cos(this.yaw) * Math.cos(this.pitch)
      )
      .normalize();

    let prevX = Math.floor(this._rayOrigin.x);
    let prevY = Math.floor(this._rayOrigin.y);
    let prevZ = Math.floor(this._rayOrigin.z);
    const step = 0.08;
    let found: typeof this.hitTarget = null;

    for (let t = 0.1; t <= 5.4; t += step) {
      const sx = Math.floor(this._rayOrigin.x + this._rayDir.x * t);
      const sy = Math.floor(this._rayOrigin.y + this._rayDir.y * t);
      const sz = Math.floor(this._rayOrigin.z + this._rayDir.z * t);
      if (sx === prevX && sy === prevY && sz === prevZ) continue;
      const b = this.getBlock(sx, sy, sz);
      if (b !== BlockId.AIR && b !== BlockId.WATER && b !== BlockId.LAVA) {
        found = { hx: sx, hy: sy, hz: sz, px: prevX, py: prevY, pz: prevZ, blockId: b };
        break;
      }
      // Check upper half of 1.9-tall Timber Door
      if (b === BlockId.AIR && sy > MIN_Y) {
        const below = this.getBlock(sx, sy - 1, sz);
        if (below === BlockId.DOOR_CLOSED || below === BlockId.DOOR_OPEN) {
          found = { hx: sx, hy: sy - 1, hz: sz, px: prevX, py: prevY, pz: prevZ, blockId: below };
          break;
        }
      }
      prevX = sx;
      prevY = sy;
      prevZ = sz;
    }

    this.hitTarget = found;
    if (found) {
      this.targetHighlight.visible = true;
      this.targetHighlight.position.set(found.hx + 0.5, found.hy + 0.5, found.hz + 0.5);
    } else {
      this.targetHighlight.visible = false;
      this.crackOverlay.visible = false;
    }
  }

  private startLoop() {
    const tick = () => {
      if (this.disposed) return;
      const now = performance.now();
      const rawMs = Math.max(1, now - this.lastTickMs);
      const dt = Math.min(0.06, Math.max(0.001, rawMs / 1000));
      this.lastTickMs = now;
      this.lastFrameMs = this.lastFrameMs * 0.85 + rawMs * 0.15;

      this.fpsSampleFrames++;
      this.fpsSampleAccum += rawMs / 1000;
      if (this.fpsSampleAccum >= 0.5) {
        this.currentFps = Math.round(this.fpsSampleFrames / this.fpsSampleAccum);
        this.avgFps = Math.round(this.avgFps * 0.65 + this.currentFps * 0.35);
        this.fpsSampleFrames = 0;
        this.fpsSampleAccum = 0;
      }

      if (!this.paused) {
        this.stepSimulation(dt, now / 1000);
      }

      this.renderer.render(this.scene, this.camera);

      if (this.isSoftwareGl) {
        afterDraw(this.renderer.getContext(), tick);
      } else {
        this.rafId = requestAnimationFrame(tick);
      }
    };

    if (this.isSoftwareGl) {
      window.setTimeout(tick, 16);
    } else {
      this.rafId = requestAnimationFrame(tick);
    }
  }

  public getPerformanceStats() {
    return {
      fps: this.currentFps,
      avgFps: this.avgFps,
      frameMs: Math.round(this.lastFrameMs * 10) / 10,
      activeChunks: this.chunks.size,
      queuedChunks: this.dirtyChunkQueue.length,
      drawCalls: this.renderer?.info?.render?.calls || 0,
      triangles: this.renderer?.info?.render?.triangles || 0,
    };
  }

  private stepSimulation(dt: number, elapsedSec: number) {
    // 0. Budgeted background chunk meshing (adapts dynamically to mobile frame timing)
    this.processDirtyChunkQueue(this.lastFrameMs > 24 ? 1 : 2);

    // 1. Day/Night Cycle & Weather
    this.worldData.timeOfDay = (this.worldData.timeOfDay + dt / DAY_LENGTH_SECONDS) % 1;
    if (this.worldData.timeOfDay < dt / DAY_LENGTH_SECONDS) {
      this.worldData.meta.day += 1;
      soundEngine.playDawn();
      this.callbacks.onToast(`Dawn of Day ${this.worldData.meta.day}`, 'info');
    }
    this.weatherTimer -= dt;
    if (this.weatherTimer <= 0) {
      this.weatherTimer = 75 + Math.random() * 90;
      this.worldData.weather =
        this.settings.weatherEffects && Math.random() < 0.25 ? 'rain' : 'clear';
    }
    this.updateAtmosphere(dt, elapsedSec);

    // 2. Player / Minecart Physics
    if (!this.isDead) {
      if (this.invulnTimer > 0) this.invulnTimer -= dt;
      if (this.ridingCartId) {
        this.stepRidingCart(dt);
      } else {
        this.stepPlayerPhysics(dt);
      }
      this.stepSurvivalStats(dt);
    }

    // 3. Update Idle Minecarts
    this.stepMinecarts(dt);

    // 4. Raycast, Crosshair Creature & Block Breaking Progress
    this.updateTargetBlock();
    const reach = this.getHeldItemDef()?.attackReach || 4.2;
    this.targetCreature = this.findCreatureInCrosshair(
      Math.min(6, reach),
      this.settings.combat?.aimAssist !== false
    );
    this.stepCombatState(dt);
    this.stepBlockBreaking(dt);

    // 5. Fluids, Furnaces, Crops, Redstone, Drops, Particles, Projectiles, Creatures, Remote Players
    this.stepFluids(dt);
    this.stepFurnaces(dt);
    this.stepCrops(dt);
    this.stepRedstone(dt);
    this.stepParticlesAndDrops(dt, elapsedSec);
    this.stepProjectiles(dt);
    this.stepCreatures(dt, elapsedSec);
    this.stepRemotePlayers(dt);

    // 6. Camera Placement & First-Person Held Animation
    this.updateCamera(dt, elapsedSec);

    // 7. Throttled HUD React Snapshot
    this.hudSyncAccum += dt;
    if (this.hudSyncAccum >= 0.12) {
      this.hudSyncAccum = 0;
      this.emitHud();
    }
  }

  private stepCombatState(dt: number) {
    if (this.attackCooldownTimer > 0) {
      this.attackCooldownTimer = Math.max(0, this.attackCooldownTimer - dt);
    }

    const heldDef = this.getHeldItemDef();
    if (this.isDrawingBow) {
      if (heldDef?.toolKind !== 'bow') {
        this.isDrawingBow = false;
        this.bowCharge = 0;
      } else {
        this.bowCharge = Math.min(1, this.bowCharge + dt / 0.65);
      }
    } else if (this.attackHeld && this.attackCooldownTimer <= 0 && !this.isDead) {
      if (heldDef?.toolKind === 'bow') {
        if (this.worldData.meta.mode === 'survival' && this.getItemCount('arrow') <= 0) {
          this.attackHeld = false;
          this.callbacks.onToast('Need Hunting Arrows to shoot Bow!', 'warn');
        } else {
          this.isDrawingBow = true;
          this.bowCharge = 0;
          if (!this.bowDrawSoundPlayed) {
            this.bowDrawSoundPlayed = true;
            soundEngine.playBowDraw();
          }
        }
      } else if (this.settings.combat?.autoAttack !== false) {
        this.attackAction(false);
      }
    }

    if (this.slashArcMesh && this.slashArcTimer > 0) {
      this.slashArcTimer -= dt;
      const mat = this.slashArcMesh.material as THREE.MeshBasicMaterial;
      mat.opacity = Math.max(0, this.slashArcTimer / 0.16) * 0.85;
      this.slashArcMesh.scale.addScalar(dt * 3.5);
      if (this.slashArcTimer <= 0) {
        this.scene.remove(this.slashArcMesh);
        this.slashArcMesh.geometry.dispose();
        mat.dispose();
        this.slashArcMesh = null;
      }
    }

    for (let i = this.damagePopups.length - 1; i >= 0; i--) {
      const pop = this.damagePopups[i];
      pop.life -= dt;
      pop.sprite.position.y += pop.vy * dt;
      pop.vy *= Math.max(0, 1 - 2.4 * dt);
      pop.sprite.material.opacity = Math.max(0, pop.life / pop.maxLife);
      if (pop.life <= 0) {
        this.scene.remove(pop.sprite);
        pop.sprite.material.map?.dispose();
        pop.sprite.material.dispose();
        this.damagePopups.splice(i, 1);
      }
    }
  }

  private updateAtmosphere(dt: number, elapsedSec: number) {
    this.windUniform.value = this.settings.graphicsPreset === 'low' ? 0 : elapsedSec;

    const tod = this.worldData.timeOfDay;
    const angle = (tod - 0.25) * Math.PI * 2;
    const sunY = Math.sin(angle);
    const sunX = Math.cos(angle);

    this.sunMesh.position.set(this.px + sunX * 85, this.py + sunY * 85, this.pz - 25);
    this.moonMesh.position.set(this.px - sunX * 85, this.py - sunY * 85, this.pz - 25);

    this.sunLight.position.set(
      this.px + (sunY > -0.1 ? sunX * 36 : -sunX * 36),
      this.py + Math.max(12, Math.abs(sunY) * 42),
      this.pz + 18
    );
    this.sunLight.target.position.set(this.px, this.py, this.pz);

    const isRain = this.worldData.weather === 'rain';
    if (sunY > 0.25) {
      this._skyColor.copy(this._dayColor).lerp(this._noonColor, (sunY - 0.25) / 0.75);
      this.sunLight.intensity = isRain ? 0.85 : 1.35;
      this.hemiLight.intensity = isRain ? 0.55 : 0.75;
    } else if (sunY > -0.18) {
      const t = (sunY + 0.18) / 0.43;
      this._skyColor.copy(this._nightColor).lerp(this._sunsetColor, Math.sin(t * Math.PI * 0.8));
      this.sunLight.intensity = 0.5 + t * 0.55;
      this.hemiLight.intensity = 0.32 + t * 0.35;
    } else {
      this._skyColor.copy(this._nightColor);
      this.sunLight.intensity = 0.28;
      this.hemiLight.intensity = 0.24;
    }
    if (isRain) {
      this._skyColor.lerp(this._rainTint, 0.45);
    }

    const headBlock = this.getBlock(
      Math.floor(this.px),
      Math.floor(this.py + this.currentEyeHeight),
      Math.floor(this.pz)
    );
    const headInWater = headBlock === BlockId.WATER;
    const headInLava = headBlock === BlockId.LAVA;

    if (headInLava) {
      this._skyColor.setHex(0x9a3412);
      (this.scene.background as THREE.Color).copy(this._skyColor);
      if (this.scene.fog instanceof THREE.Fog) {
        this.scene.fog.color.copy(this._skyColor);
        this.scene.fog.near = 0.5;
        this.scene.fog.far = 8;
      }
    } else if (headInWater) {
      this._skyColor.copy(this._waterFogColor);
      (this.scene.background as THREE.Color).copy(this._skyColor);
      if (this.scene.fog instanceof THREE.Fog) {
        this.scene.fog.color.copy(this._waterFogColor);
        this.scene.fog.near = 1;
        this.scene.fog.far = 22;
      }
    } else {
      (this.scene.background as THREE.Color).copy(this._skyColor);
      if (this.scene.fog instanceof THREE.Fog) {
        this.scene.fog.color.copy(this._skyColor);
        this.scene.fog.near = 26;
        this.scene.fog.far = this.settings.renderDistance * CHUNK_SIZE + 14;
      }
    }

    if (this.cloudGroup.visible) {
      for (const c of this.cloudGroup.children) {
        c.position.x += dt * 1.4;
        if (c.position.x > this.px + 85) c.position.x = this.px - 85;
      }
    }

    // Subtle drifting forest/cherry leaves atmosphere (pooled in InstancedMesh, skipped on Low/Medium preset)
    if (this.settings.graphicsPreset !== 'low' && this.settings.graphicsPreset !== 'medium') {
      this.leafSpawnAccum += dt;
      if (this.leafSpawnAccum >= 0.45 && this.particles.length < 180) {
        this.leafSpawnAccum = 0;
        const biome = getBiomeAt3D(Math.floor(this.px), Math.floor(this.pz), this.worldData.meta.seed);
        if (biome === 'forest' || biome === 'grassland' || biome === 'cherry_grove' || biome === 'birch_forest' || biome === 'jungle') {
          const leafColor =
            biome === 'cherry_grove'
              ? 0xf9a8d4
              : biome === 'birch_forest'
                ? 0x84cc16
                : biome === 'jungle'
                  ? 0x22c55e
                  : biome === 'forest'
                    ? 0x4ade80
                    : 0xa3e635;
          this.spawnParticles(
            this.px + (Math.random() - 0.5) * 14,
            this.py + 5 + Math.random() * 4,
            this.pz + (Math.random() - 0.5) * 14,
            leafColor,
            1,
            { speed: 0.9, gravity: 0.65, scale: 0.72, life: 2.2 }
          );
        }
      }
    }

    this.rainPoints.visible = isRain && this.settings.weatherEffects;
    if (this.rainPoints.visible) {
      this.rainPoints.position.set(this.px, this.py, this.pz);
      const posAttr = this.rainPoints.geometry.getAttribute('position') as THREE.BufferAttribute;
      for (let i = 0; i < posAttr.count; i++) {
        let ry = posAttr.getY(i) - dt * 19;
        if (ry < -4) ry = 20;
        posAttr.setY(i, ry);
      }
      posAttr.needsUpdate = true;
    }

    const held = this.getHeldItem();
    const offhand = this.worldData.player.offhandSlot || null;
    const underground = this.py < VILLAGE_GROUND_Y - 3;
    const torchHeld = held?.itemId === 'torch' || offhand?.itemId === 'torch';
    const hasLight =
      torchHeld ||
      held?.itemId === 'crystal_block' ||
      offhand?.itemId === 'crystal_block' ||
      underground;
    this.playerLight.position.set(this.px, this.py + 1.4, this.pz);
    this.playerLight.intensity = torchHeld ? 2.4 : underground ? 1.3 : hasLight ? 1.5 : 0;
  }

  private isSolidAt(x: number, y: number, z: number): boolean {
    const bx = Math.floor(x);
    const by = Math.floor(y);
    const bz = Math.floor(z);
    const id = this.getBlock(bx, by, bz);
    if (id === BlockId.STAIRS) {
      const ly = y - by;
      const lz = z - bz;
      // Lower 0.5 step is always solid; upper 0.5 is only solid on the back (north) half
      if (ly < 0.5 || lz < 0.5) return true;
      return false;
    }
    if (id === BlockId.BED) {
      return y - by < 0.58;
    }
    if (BLOCKS[id].solid) return true;
    // Closed Timber Door fills 2 blocks vertically (by - 1 + 1.9)
    if (by > MIN_Y && this.getBlock(bx, by - 1, bz) === BlockId.DOOR_CLOSED) {
      return true;
    }
    return false;
  }

  private isCameraBlockedAt(x: number, y: number, z: number): boolean {
    const bx = Math.floor(x);
    const by = Math.floor(y);
    const bz = Math.floor(z);
    const id = this.getBlock(bx, by, bz);
    if (id === BlockId.AIR || id === BlockId.WATER) return false;
    const def = BLOCKS[id];
    if (def.solid && !def.transparent && !def.fence && !def.gate && !def.door) {
      return true;
    }
    if (id === BlockId.GLASS) return true;
    if (id === BlockId.DOOR_CLOSED || (by > MIN_Y && this.getBlock(bx, by - 1, bz) === BlockId.DOOR_CLOSED)) {
      return true;
    }
    return false;
  }

  private collidesPlayer(x: number, y: number, z: number, crouched = this.crouch): boolean {
    const r = 0.29;
    const heights = crouched ? [0.05, 0.55, 1.05, 1.42] : [0.05, 0.6, 1.25, 1.72];
    for (const hy of heights) {
      if (
        this.isSolidAt(x - r, y + hy, z - r) ||
        this.isSolidAt(x + r, y + hy, z - r) ||
        this.isSolidAt(x - r, y + hy, z + r) ||
        this.isSolidAt(x + r, y + hy, z + r)
      ) {
        return true;
      }
    }
    return false;
  }

  private isOnLadder(): boolean {
    const bx = Math.floor(this.px);
    const bz = Math.floor(this.pz);
    const bFeet = this.getBlock(bx, Math.floor(this.py + 0.2), bz);
    const bChest = this.getBlock(bx, Math.floor(this.py + 1.0), bz);
    return Boolean(BLOCKS[bFeet].climbable || BLOCKS[bChest].climbable);
  }

  private stepPlayerPhysics(dt: number) {
    const prevChunkX = Math.floor(this.px / CHUNK_SIZE);
    const prevChunkZ = Math.floor(this.pz / CHUNK_SIZE);

    const sensScale = Math.max(0.5, Math.min(1.8, this.settings.combat?.joystickSensitivity ?? 1.0));
    const targetMx = Math.max(-1, Math.min(1, this.moveX * sensScale));
    const targetMz = Math.max(-1, Math.min(1, this.moveZ * sensScale));

    // Smooth responsive acceleration when starting, brisk clean deceleration on release
    const accelLerp = Math.min(1, (Math.hypot(targetMx, targetMz) > 0.05 ? 16 : 22) * dt);
    this.smoothMoveX += (targetMx - this.smoothMoveX) * accelLerp;
    this.smoothMoveZ += (targetMz - this.smoothMoveZ) * accelLerp;

    const forwardX = -Math.sin(this.yaw);
    const forwardZ = -Math.cos(this.yaw);
    const rightX = Math.cos(this.yaw);
    const rightZ = -Math.sin(this.yaw);

    let dirX = rightX * this.smoothMoveX + forwardX * this.smoothMoveZ;
    let dirZ = rightZ * this.smoothMoveX + forwardZ * this.smoothMoveZ;
    const len = Math.hypot(dirX, dirZ);
    if (len > 1) {
      dirX /= len;
      dirZ /= len;
    }

    const feetBlock = this.getBlock(Math.floor(this.px), Math.floor(this.py + 0.35), Math.floor(this.pz));
    const inWater = feetBlock === BlockId.WATER;
    const inLava = feetBlock === BlockId.LAVA;
    const inLiquid = inWater || inLava;
    const onLadder = this.isOnLadder();
    const swiftBoost = this.potionEffects.some((e) => e.id === 'swiftness') ? 1.35 : 1.0;
    const speed =
      (inLava ? 1.85 : inWater ? 3.3 : onLadder ? 3.8 : this.crouch ? 2.2 : this.sprint ? 7.2 : 5.0) *
      (inLiquid ? 1.0 : swiftBoost);
    this.vx = dirX * speed;
    this.vz = dirZ * speed;

    if (onLadder) {
      this.fallStartY = this.py;
      if (this.moveZ > 0.15) {
        this.vy = 4.0;
      } else if (this.moveZ < -0.15) {
        this.vy = -3.4;
      } else {
        this.vy = 0;
      }
    } else if (inLiquid && this.crouch) {
      this.vy = inLava ? -1.8 : -3.4;
      this.fallStartY = this.py;
    } else {
      this.vy -= (inLava ? 4.2 : inWater ? 6.5 : 22.0) * dt;
      if (inWater && this.vy < -2.4) this.vy = -2.4;
      if (inLava && this.vy < -1.4) this.vy = -1.4;
    }

    const canSneakStepTo = (cx: number, cz: number) =>
      !this.crouch ||
      !this.onGround ||
      inWater ||
      onLadder ||
      this.collidesPlayer(cx, this.py - 0.55, cz, true);

    // Move X (with Crouch/Sneak edge-guard & smooth stair/slab auto-step)
    const nextX = this.px + this.vx * dt;
    if (canSneakStepTo(nextX, this.pz)) {
      if (!this.collidesPlayer(nextX, this.py, this.pz)) {
        this.px = nextX;
      } else if (!this.crouch && (this.onGround || onLadder) && !this.collidesPlayer(nextX, this.py + 0.6, this.pz)) {
        this.px = nextX;
        this.py += 0.22;
      }
    }

    // Move Z (with Crouch/Sneak edge-guard & smooth stair/slab auto-step)
    const nextZ = this.pz + this.vz * dt;
    if (canSneakStepTo(this.px, nextZ)) {
      if (!this.collidesPlayer(this.px, this.py, nextZ)) {
        this.pz = nextZ;
      } else if (!this.crouch && (this.onGround || onLadder) && !this.collidesPlayer(this.px, this.py + 0.6, nextZ)) {
        this.pz = nextZ;
        this.py += 0.22;
      }
    }

    // Move Y
    const nextY = this.py + this.vy * dt;
    if (!this.collidesPlayer(this.px, nextY, this.pz)) {
      this.py = nextY;
      if (this.vy < 0 && this.onGround) {
        this.fallStartY = this.py;
      }
      this.onGround = false;
    } else {
      if (this.vy < 0) {
        const drop = this.fallStartY - this.py;
        if (this.worldData.meta.mode === 'survival' && !inWater && !onLadder && drop > 4.2) {
          const fallDmg = Math.round(drop - 3.5);
          this.damagePlayer(fallDmg, 'Hard landing!');
        }
        if (!this.wasOnGround && Math.abs(this.vy) > 3.5) {
          this.landBounceTimer = 0.18;
        }
        this.onGround = true;
        this.fallStartY = this.py;
      }
      this.vy = 0;
    }
    this.wasOnGround = this.onGround;
    if (this.landBounceTimer > 0) this.landBounceTimer = Math.max(0, this.landBounceTimer - dt);
    if (this.useAnimTimer > 0) this.useAnimTimer = Math.max(0, this.useAnimTimer - dt);

    // Sync limb walk cycle phase directly to real horizontal displacement (eliminates ground skating!)
    const realStepDist = Math.hypot(this.px - this.prevPx, this.pz - this.prevPz);
    this.prevPx = this.px;
    this.prevPz = this.pz;
    if (realStepDist > 0.001 && (this.onGround || inWater || onLadder)) {
      this.walkCyclePhase += realStepDist * 2.35;
    }

    if (this.py < MIN_Y - 12) {
      this.py = VILLAGE_GROUND_Y + 4;
      this.vy = 0;
    }

    if (this.onGround && realStepDist > 0.01) {
      this.stepSoundTimer -= dt;
      if (this.stepSoundTimer <= 0) {
        this.stepSoundTimer = this.crouch ? 0.52 : this.sprint ? 0.28 : 0.38;
        if (!this.crouch) soundEngine.playStep();
      }
    }

    const curChunkX = Math.floor(this.px / CHUNK_SIZE);
    const curChunkZ = Math.floor(this.pz / CHUNK_SIZE);
    if (curChunkX !== prevChunkX || curChunkZ !== prevChunkZ) {
      this.updateLoadedChunks();
    }
  }

  private stepRidingCart(dt: number) {
    const cart = this.minecarts.find((m) => m.id === this.ridingCartId);
    if (!cart) {
      this.ridingCartId = null;
      return;
    }
    if (Math.abs(this.moveZ) > 0.1) {
      const accel = 7.5 * dt;
      cart.vx += -Math.sin(this.yaw) * this.moveZ * accel;
      cart.vz += -Math.cos(this.yaw) * this.moveZ * accel;
    }
    this.px = cart.x;
    this.py = cart.y + 0.35;
    this.pz = cart.z;
    this.fallStartY = this.py;
    this.onGround = true;

    const curChunkX = Math.floor(this.px / CHUNK_SIZE);
    const curChunkZ = Math.floor(this.pz / CHUNK_SIZE);
    if (!this.chunks.has(`${curChunkX},${curChunkZ}`)) {
      this.updateLoadedChunks();
    }
    this.callbacks.onMinecartUpdated?.(cart);
  }

  private stepMinecarts(dt: number) {
    for (const cart of this.minecarts) {
      const bx = Math.floor(cart.x);
      const by = Math.floor(cart.y);
      const bz = Math.floor(cart.z);
      const rail = this.getBlock(bx, by, bz);
      const onRail = BLOCKS[rail].rail;

      if (onRail) {
        if (rail === BlockId.RAIL_POWERED_EW) {
          const sign = cart.vx >= 0 ? 1 : -1;
          cart.vx = sign * Math.max(Math.abs(cart.vx), 9.5);
          cart.vz *= 0.6;
        } else if (rail === BlockId.RAIL_POWERED_NS) {
          const sign = cart.vz >= 0 ? 1 : -1;
          cart.vz = sign * Math.max(Math.abs(cart.vz), 9.5);
          cart.vx *= 0.6;
        } else if (rail === BlockId.RAIL_STRAIGHT_EW) {
          cart.vz = (bz + 0.5 - cart.z) * 6;
        } else if (rail === BlockId.RAIL_STRAIGHT_NS) {
          cart.vx = (bx + 0.5 - cart.x) * 6;
        } else if (rail === BlockId.RAIL_SLOPE_N) {
          cart.vz += 5.5 * dt;
        } else if (rail === BlockId.RAIL_SLOPE_S) {
          cart.vz -= 5.5 * dt;
        } else {
          const speed = Math.hypot(cart.vx, cart.vz);
          if (speed > 0.2) {
            if (rail === BlockId.RAIL_CORNER_SE) {
              if (cart.vx < 0) { cart.vx = 0; cart.vz = speed; }
              else if (cart.vz < 0) { cart.vz = 0; cart.vx = speed; }
            } else if (rail === BlockId.RAIL_CORNER_SW) {
              if (cart.vx > 0) { cart.vx = 0; cart.vz = speed; }
              else if (cart.vz < 0) { cart.vz = 0; cart.vx = -speed; }
            } else if (rail === BlockId.RAIL_CORNER_NE) {
              if (cart.vx < 0) { cart.vx = 0; cart.vz = -speed; }
              else if (cart.vz > 0) { cart.vz = 0; cart.vx = speed; }
            } else if (rail === BlockId.RAIL_CORNER_NW) {
              if (cart.vx > 0) { cart.vx = 0; cart.vz = -speed; }
              else if (cart.vz > 0) { cart.vz = 0; cart.vx = -speed; }
            }
          }
        }

        cart.x += cart.vx * dt;
        cart.z += cart.vz * dt;
        cart.vx *= 1 - Math.min(0.4, 0.35 * dt);
        cart.vz *= 1 - Math.min(0.4, 0.35 * dt);

        if (rail === BlockId.RAIL_SLOPE_N) {
          const fracZ = cart.z - bz;
          cart.y = by + (1 - Math.max(0, Math.min(1, fracZ))) + 0.1;
        } else if (rail === BlockId.RAIL_SLOPE_S) {
          const fracZ = cart.z - bz;
          cart.y = by + Math.max(0, Math.min(1, fracZ)) + 0.1;
        } else {
          cart.y = by + 0.1;
        }

        if (Math.hypot(cart.vx, cart.vz) > 0.2) {
          cart.yaw = Math.atan2(cart.vx, cart.vz);
        }
      } else {
        cart.vx *= 0.85;
        cart.vz *= 0.85;
        if (!this.isSolidAt(cart.x, cart.y - 0.1, cart.z)) {
          cart.y -= 6 * dt;
        }
      }

      const mesh = this.minecartMeshes.get(cart.id);
      if (mesh) {
        mesh.position.set(cart.x, cart.y, cart.z);
        mesh.rotation.y = cart.yaw;
      }
    }
  }

  private stepSurvivalStats(dt: number) {
    if (this.worldData.meta.mode !== 'survival') {
      this.oxygen = this.maxOxygen;
      this.drownAccum = 0;
      return;
    }
    const p = this.worldData.player;

    // Underwater oxygen / breath bar & drowning damage
    const headInWater =
      this.getBlock(
        Math.floor(this.px),
        Math.floor(this.py + this.currentEyeHeight),
        Math.floor(this.pz)
      ) === BlockId.WATER;
    if (headInWater) {
      this.oxygen = Math.max(0, this.oxygen - dt * 0.65);
      if (this.oxygen <= 0) {
        this.drownAccum += dt;
        if (this.drownAccum >= 1.0) {
          this.drownAccum = 0;
          this.damagePlayer(1, 'Out of breath underwater!');
        }
      }
    } else {
      this.oxygen = Math.min(this.maxOxygen, this.oxygen + dt * 3.2);
      this.drownAccum = 0;
    }

    this.hungerDrainAccum += dt * (this.sprint ? 1.8 : this.crouch ? 0.4 : 0.7);
    if (this.hungerDrainAccum >= 22) {
      this.hungerDrainAccum = 0;
      if (p.hunger > 0) {
        p.hunger = Math.max(0, p.hunger - 1);
      } else {
        this.damagePlayer(1, 'Hungry — eat food!');
      }
    }

    if (p.hunger >= 14 && p.hp < p.maxHp && this.hurtAnimTimer <= 0) {
      p.hp = Math.min(p.maxHp, p.hp + dt * 0.35);
    }

    // Tick active potion effects & Regeneration / Fire Resist perks
    if (this.potionEffects.length > 0) {
      for (let i = this.potionEffects.length - 1; i >= 0; i--) {
        this.potionEffects[i].remainingSec -= dt;
        if (this.potionEffects[i].remainingSec <= 0) {
          this.potionEffects.splice(i, 1);
        }
      }
      if (this.potionEffects.some((e) => e.id === 'regeneration') && p.hp < p.maxHp) {
        this.regenEffectAccum += dt;
        if (this.regenEffectAccum >= 1.25) {
          this.regenEffectAccum = 0;
          p.hp = Math.min(p.maxHp, p.hp + 1);
        }
      } else {
        this.regenEffectAccum = 0;
      }
    }

    // Lava heat damage (blocked by Fire Resistance potion)
    const fireProtected = this.potionEffects.some((e) => e.id === 'fire_resist');
    const bFeet = this.getBlock(Math.floor(this.px), Math.floor(this.py + 0.2), Math.floor(this.pz));
    const bChest = this.getBlock(Math.floor(this.px), Math.floor(this.py + 1.0), Math.floor(this.pz));
    if ((bFeet === BlockId.LAVA || bChest === BlockId.LAVA) && !fireProtected) {
      this.lavaDamageAccum += dt;
      if (this.lavaDamageAccum >= 0.5) {
        this.lavaDamageAccum = 0;
        this.spawnParticles(this.px, this.py + 0.8, this.pz, 0xf97316, 6);
        this.damagePlayer(4, 'Burned in Molten Lava!');
      }
    } else {
      this.lavaDamageAccum = 0;
    }

    // Desert Cactus prick damage
    let touchingCactus = bFeet === BlockId.CACTUS || bChest === BlockId.CACTUS;
    if (!touchingCactus) {
      const pr = 0.36;
      const pyF = Math.floor(this.py + 0.3);
      for (const [ox, oz] of [[-pr, 0], [pr, 0], [0, -pr], [0, pr]]) {
        if (this.getBlock(Math.floor(this.px + ox), pyF, Math.floor(this.pz + oz)) === BlockId.CACTUS) {
          touchingCactus = true;
          break;
        }
      }
    }
    if (touchingCactus) {
      this.cactusDamageAccum += dt;
      if (this.cactusDamageAccum >= 0.6) {
        this.cactusDamageAccum = 0;
        this.damagePlayer(1, 'Pricked by a Desert Cactus!');
      }
    } else {
      this.cactusDamageAccum = 0;
    }
  }

  private damagePlayer(rawDmg: number, reason: string) {
    if (this.worldData.meta.mode !== 'survival' || this.invulnTimer > 0 || this.isDead) return;
    const p = this.worldData.player;
    let dmgAfterShield = rawDmg;
    const offhand = p.offhandSlot;
    let blockedWithShield = false;
    if (offhand && offhand.itemId === 'shield') {
      const shieldMax = offhand.maxDurability ?? ITEMS3D.shield.maxDurability ?? 180;
      const curDur = offhand.durability ?? shieldMax;
      if (curDur > 0) {
        blockedWithShield = true;
        dmgAfterShield = Math.max(0, Math.round(rawDmg * (this.crouch ? 0.25 : 0.45)));
        offhand.durability = Math.max(0, curDur - 1);
        offhand.maxDurability = shieldMax;
        soundEngine.playMaterialHit('metal', false);
        if (offhand.durability <= 0) {
          soundEngine.playToolBreak();
          this.callbacks.onToast('Bastion Shield broke!', 'warn');
          this.refreshHeldItemVisual(true);
        }
      }
    }
    const reduced = blockedWithShield && dmgAfterShield === 0
      ? 0
      : Math.max(1, Math.round(dmgAfterShield * (1 - Math.min(0.75, p.armor * 0.025))));
    p.hp = Math.max(0, p.hp - reduced);
    this.invulnTimer = 0.6;
    if (reduced > 0) {
      this.hurtAnimTimer = 0.3;
      soundEngine.playPlayerHurt();
      this.triggerVibration(45);
    } else {
      this.triggerVibration(20);
    }

    if (p.hp <= 0) {
      this.isDead = true;
      if (!this.worldData.meta.keepInventory) {
        for (let i = 0; i < p.hotbar.length; i++) {
          const s = p.hotbar[i];
          if (s) {
            this.spawnDrop(s.itemId, s.count, this.px, this.py + 0.5, this.pz, s.durability, s.maxDurability, 1.0);
            p.hotbar[i] = null;
          }
        }
      }
      this.callbacks.onToast(reason, 'warn');
      this.emitHud();
    }
  }

  private stepBlockBreaking(dt: number) {
    if (!this.isBreaking || !this.hitTarget) {
      this.breakProgress = 0;
      this.breakStage = 0;
      this.breakTargetKey = '';
      this.breakSoundAccum = 0;
      this.breakParticleAccum = 0;
      this.crackOverlay.visible = false;
      return;
    }

    const { hx, hy, hz, blockId } = this.hitTarget;
    const key = `${hx},${hy},${hz}`;
    if (key !== this.breakTargetKey) {
      this.breakTargetKey = key;
      this.breakProgress = 0;
      this.breakStage = 0;
      this.breakSoundAccum = 0;
      this.breakParticleAccum = 0;
    }

    const def = BLOCKS[blockId];
    if (def.hardness >= 900) {
      this.breakProgress = 0;
      this.breakStage = 0;
      this.crackOverlay.visible = false;
      return;
    }

    const heldSlot = this.getHeldItem();
    const evalRes = evaluateBlockHarvest(
      def,
      heldSlot,
      this.worldData.meta.mode === 'creative'
    );

    if (!evalRes.canHarvest && evalRes.reason && this.lastWarnedKey !== key) {
      this.lastWarnedKey = key;
      this.callbacks.onToast(`${def.name}: ${evalRes.reason}`, 'warn');
    }

    this.breakProgress = Math.min(1.05, this.breakProgress + dt / Math.max(0.08, evalRes.effectiveSeconds));
    const stage = Math.min(9, Math.floor(Math.min(0.999, this.breakProgress) * 10));
    this.breakStage = stage + 1;

    // Update 10-stage progressive fracture texture UV offset directly on target block
    this.crackOverlay.visible = true;
    this.crackOverlay.position.set(hx + 0.5, hy + 0.5, hz + 0.5);
    this.crackTexture.offset.set(0, 0.9 - stage * 0.1);

    // Continuous small chip particles while actively mining
    this.breakParticleAccum += dt;
    if (this.breakParticleAccum >= 0.2) {
      this.breakParticleAccum = 0;
      this.spawnParticles(hx + 0.5, hy + 0.5, hz + 0.5, this.getBlockParticleColor(blockId), 2);
    }

    // Periodic mining hit audio + repeated tool swing
    this.breakSoundAccum += dt;
    if (this.breakSoundAccum >= 0.27) {
      this.breakSoundAccum = 0;
      this.swingAnim = 0.25;
      soundEngine.playMaterialHit(def.materialSound, !evalRes.canHarvest);
    }

    if (this.breakProgress >= 1) {
      this.breakProgress = 0;
      this.breakStage = 0;
      this.breakTargetKey = '';
      this.breakSoundAccum = 0;
      this.breakParticleAccum = 0;
      this.crackOverlay.visible = false;
      this.completeBreakBlock(hx, hy, hz, evalRes);
    }
  }

  private stepFurnaces(dt: number) {
    for (const f of this.furnaces.values()) {
      if (f.burnTime > 0) {
        f.burnTime = Math.max(0, f.burnTime - dt);
      }
      const inDef = f.input ? ITEMS3D[f.input.itemId] : null;
      const canSmelt =
        f.input &&
        inDef?.smeltOutput &&
        (!f.output || (f.output.itemId === inDef.smeltOutput && f.output.count < 64));

      if (canSmelt && f.burnTime <= 0 && f.fuel && f.fuel.count > 0) {
        const fuelSec = ITEMS3D[f.fuel.itemId]?.fuelSeconds;
        if (fuelSec) {
          f.fuel.count -= 1;
          if (f.fuel.count <= 0) f.fuel = null;
          f.burnTime = fuelSec;
          f.maxBurnTime = fuelSec;
        }
      }

      if (canSmelt && f.burnTime > 0 && inDef?.smeltOutput) {
        const speedSec = f.kind === 'blast_furnace' || f.kind === 'smoker' ? 1.75 : 3.5;
        f.smeltProgress += dt / speedSec;
        if (f.smeltProgress >= 1) {
          f.smeltProgress = 0;
          f.input!.count -= 1;
          if (f.input!.count <= 0) f.input = null;
          if (f.output) {
            f.output.count += 1;
          } else {
            f.output = { itemId: inDef.smeltOutput, count: 1 };
          }
        }
      } else {
        f.smeltProgress = 0;
      }
    }
  }

  private stepFluids(dt: number) {
    this.fluidTickAccum += dt;
    if (this.fluidTickAccum < 0.24) return;
    this.fluidTickAccum = 0;
    if (this.activeFluidCells.size === 0) return;

    const batch = Array.from(this.activeFluidCells).slice(0, 48);
    for (const k of batch) {
      this.activeFluidCells.delete(k);
      const parts = k.split(',');
      const x = Number(parts[0]);
      const y = Number(parts[1]);
      const z = Number(parts[2]);
      const cx = Math.floor(x / CHUNK_SIZE);
      const cz = Math.floor(z / CHUNK_SIZE);
      if (!this.chunks.has(`${cx},${cz}`) || y <= MIN_Y + 1 || y >= MAX_Y - 1) continue;

      const id = this.getBlock(x, y, z);
      if (id !== BlockId.WATER && id !== BlockId.LAVA) {
        this.fluidLevels.delete(k);
        continue;
      }

      const maxSpread = id === BlockId.LAVA ? 3 : 7;
      const lvl = this.getFluidLevel(x, y, z);

      // Lava + Water obsidian / cobblestone reaction
      const otherId = id === BlockId.LAVA ? BlockId.WATER : BlockId.LAVA;
      let quenched = false;
      for (const [dx, dy, dz] of [[1, 0, 0], [-1, 0, 0], [0, 0, 1], [0, 0, -1], [0, 1, 0], [0, -1, 0]]) {
        if (this.getBlock(x + dx, y + dy, z + dz) === otherId) {
          if (id === BlockId.LAVA) {
            this.setBlock(x, y, z, lvl === 0 ? BlockId.OBSIDIAN : BlockId.COBBLESTONE, true);
          } else {
            const nlvl = this.getFluidLevel(x + dx, y + dy, z + dz);
            this.setBlock(x + dx, y + dy, z + dz, nlvl === 0 ? BlockId.OBSIDIAN : BlockId.COBBLESTONE, true);
          }
          soundEngine.playSplash();
          this.spawnParticles(x + 0.5, y + 0.7, z + 0.5, 0xe2e8f0, 5);
          quenched = true;
          break;
        }
      }
      if (quenched) continue;

      // Recalculate orphaned flowing levels (sources lvl === 0 never decay)
      if (lvl > 0) {
        const above = this.getBlock(x, y + 1, z);
        let expected = maxSpread + 1;
        if (above === id) {
          expected = 1;
        } else {
          for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
            if (this.getBlock(x + dx, y, z + dz) === id) {
              expected = Math.min(expected, this.getFluidLevel(x + dx, y, z + dz) + 1);
            }
          }
        }
        if (expected > maxSpread) {
          this.setFluidCell(x, y, z, BlockId.AIR, 0);
          continue;
        } else if (expected !== lvl) {
          this.setFluidCell(x, y, z, id, expected);
          continue;
        }
      }

      // Gravity downward flow first
      const below = this.getBlock(x, y - 1, z);
      if (below === BlockId.AIR) {
        this.setFluidCell(x, y - 1, z, id, 1);
      } else if (below !== id && lvl < maxSpread) {
        const nextLvl = lvl + 1;
        for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
          const nx = x + dx;
          const nz = z + dz;
          const nb = this.getBlock(nx, y, nz);
          if (nb === BlockId.AIR || (nb === id && this.getFluidLevel(nx, y, nz) > nextLvl)) {
            this.setFluidCell(nx, y, nz, id, nextLvl);
          }
        }
      }
    }
  }

  private growSaplingAt(wx: number, wy: number, wz: number, saplingId: BlockId) {
    const trunkBlock =
      saplingId === BlockId.BIRCH_SAPLING
        ? BlockId.BIRCH_LOG
        : saplingId === BlockId.PINE_SAPLING
          ? BlockId.PINE_LOG
          : saplingId === BlockId.CHERRY_SAPLING
            ? BlockId.CHERRY_LOG
            : BlockId.OAK_LOG;
    const leafBlock =
      saplingId === BlockId.BIRCH_SAPLING
        ? BlockId.BIRCH_LEAVES
        : saplingId === BlockId.PINE_SAPLING
          ? BlockId.PINE_LEAVES
          : saplingId === BlockId.CHERRY_SAPLING
            ? BlockId.CHERRY_LEAVES
            : BlockId.OAK_LEAVES;

    const h = saplingId === BlockId.PINE_SAPLING ? 6 : 5;
    this.setBlock(wx, wy, wz, trunkBlock, true);
    for (let dy = 1; dy < h; dy++) {
      if (this.getBlock(wx, wy + dy, wz) === BlockId.AIR) {
        this.setBlock(wx, wy + dy, wz, trunkBlock, true);
      }
    }
    const topY = wy + h;
    for (let dx = -2; dx <= 2; dx++) {
      for (let dz = -2; dz <= 2; dz++) {
        for (let dy = -2; dy <= 1; dy++) {
          const dist = Math.abs(dx) + Math.abs(dz) + Math.max(0, dy);
          if (dist <= 3 && (dx !== 0 || dz !== 0 || dy >= 0)) {
            if (this.getBlock(wx + dx, topY + dy, wz + dz) === BlockId.AIR) {
              this.setBlock(wx + dx, topY + dy, wz + dz, leafBlock, true);
            }
          }
        }
      }
    }
    this.spawnParticles(wx + 0.5, topY, wz + 0.5, this.getBlockParticleColor(leafBlock), 10);
  }

  private stepCrops(dt: number) {
    this.cropTickAccum += dt;
    if (this.cropTickAccum < 10) return;
    this.cropTickAccum = 0;

    // Gradually grow sprouting crops & planted saplings around player across any elevation
    const px = Math.floor(this.px);
    const py = Math.floor(this.py);
    const pz = Math.floor(this.pz);
    const minScanY = Math.max(MIN_Y + 2, py - 5);
    const maxScanY = Math.min(MAX_Y - 6, py + 7);
    for (let i = 0; i < 10; i++) {
      const wx = px + Math.floor((Math.random() - 0.5) * 32);
      const wz = pz + Math.floor((Math.random() - 0.5) * 32);
      for (let wy = minScanY; wy <= maxScanY; wy++) {
        const id = this.getBlock(wx, wy, wz);
        if (id === BlockId.WHEAT_CROP_YOUNG) {
          this.setBlock(wx, wy, wz, BlockId.WHEAT_CROP, true);
          break;
        } else if (id === BlockId.CARROT_CROP_YOUNG) {
          this.setBlock(wx, wy, wz, BlockId.CARROT_CROP, true);
          break;
        } else if (id === BlockId.BEETROOT_CROP_YOUNG) {
          this.setBlock(wx, wy, wz, BlockId.BEETROOT_CROP, true);
          break;
        } else if (id === BlockId.POTATO_CROP_YOUNG) {
          this.setBlock(wx, wy, wz, BlockId.POTATO_CROP, true);
          break;
        } else if (id === BlockId.PUMPKIN_CROP_YOUNG) {
          this.setBlock(wx, wy, wz, BlockId.PUMPKIN, true);
          break;
        } else if (id === BlockId.MELON_CROP_YOUNG) {
          this.setBlock(wx, wy, wz, BlockId.MELON_BLOCK, true);
          break;
        } else if (id === BlockId.COCOA_YOUNG) {
          this.setBlock(wx, wy, wz, BlockId.COCOA_POD, true);
          break;
        } else if (id === BlockId.SUGAR_CANE && wy < MAX_Y - 3) {
          const below = this.getBlock(wx, wy - 1, wz);
          const twoBelow = this.getBlock(wx, wy - 2, wz);
          if (this.getBlock(wx, wy + 1, wz) === BlockId.AIR && (below !== BlockId.SUGAR_CANE || twoBelow !== BlockId.SUGAR_CANE)) {
            this.setBlock(wx, wy + 1, wz, BlockId.SUGAR_CANE, true);
            break;
          }
        } else if (
          (id === BlockId.OAK_SAPLING ||
            id === BlockId.PINE_SAPLING ||
            id === BlockId.BIRCH_SAPLING ||
            id === BlockId.CHERRY_SAPLING) &&
          Math.random() < 0.4
        ) {
          this.growSaplingAt(wx, wy, wz, id);
          break;
        }
      }
    }
  }

  private stepRedstone(dt: number) {
    // 1. Tick active stone buttons
    for (const [k, rem] of Array.from(this.activeButtons.entries())) {
      const next = rem - dt;
      if (next <= 0) {
        this.activeButtons.delete(k);
        this.redstoneDirty = true;
      } else {
        this.activeButtons.set(k, next);
      }
    }

    // 2. Scan nearby pressure plates for player or mobs
    this.plateScanAccum += dt;
    if (this.plateScanAccum >= 0.14) {
      this.plateScanAccum = 0;
      const pbx = Math.floor(this.px);
      const pby = Math.floor(this.py + 0.15);
      const pbz = Math.floor(this.pz);
      if (this.getBlock(pbx, pby, pbz) === BlockId.PRESSURE_PLATE) {
        const pk = `${pbx},${pby},${pbz}`;
        if (!this.activePlates.has(pk)) this.redstoneDirty = true;
        this.activePlates.set(pk, 0.35);
      }
      for (const c of this.creatures) {
        const cbx = Math.floor(c.x);
        const cby = Math.floor(c.y + 0.15);
        const cbz = Math.floor(c.z);
        if (this.getBlock(cbx, cby, cbz) === BlockId.PRESSURE_PLATE) {
          const pk = `${cbx},${cby},${cbz}`;
          if (!this.activePlates.has(pk)) this.redstoneDirty = true;
          this.activePlates.set(pk, 0.35);
        }
      }
      for (const [k, rem] of Array.from(this.activePlates.entries())) {
        const next = rem - 0.14;
        if (next <= 0) {
          this.activePlates.delete(k);
          this.redstoneDirty = true;
        } else {
          this.activePlates.set(k, next);
        }
      }
    }

    // 3. Recompute Redstone signal propagation (0..15) if topology changed
    if (this.redstoneDirty) {
      this.redstoneDirty = false;
      this.recomputeRedstoneNetwork();
    }

    // 4. Tick ignited TNT fuses
    if (this.tntFuses.size > 0) {
      this.tntParticleAccum += dt;
      const emitSmoke = this.tntParticleAccum >= 0.15;
      if (emitSmoke) this.tntParticleAccum = 0;
      for (const [k, rem] of Array.from(this.tntFuses.entries())) {
        const next = rem - dt;
        const [bx, by, bz] = k.split(',').map(Number);
        if (emitSmoke) {
          this.spawnParticles(bx + 0.5, by + 1.05, bz + 0.5, 0xf97316, 2);
        }
        if (next <= 0) {
          this.tntFuses.delete(k);
          this.triggerTntExplosion(bx, by, bz);
        } else {
          this.tntFuses.set(k, next);
        }
      }
    }
  }

  private recomputeRedstoneNetwork() {
    this.redstonePower.clear();
    const queue: { x: number; y: number; z: number; power: number }[] = [];
    const pcx = Math.floor(this.px);
    const pcy = Math.floor(this.py);
    const pcz = Math.floor(this.pz);
    const rad = 22;

    // Seed power sources near player
    for (let x = pcx - rad; x <= pcx + rad; x++) {
      for (let z = pcz - rad; z <= pcz + rad; z++) {
        for (let y = Math.max(MIN_Y + 2, pcy - 14); y <= Math.min(MAX_Y - 2, pcy + 14); y++) {
          const b = this.getBlock(x, y, z);
          const k = `${x},${y},${z}`;
          if (
            b === BlockId.REDSTONE_TORCH ||
            b === BlockId.LEVER_ON ||
            this.activeButtons.has(k) ||
            this.activePlates.has(k)
          ) {
            this.redstonePower.set(k, 15);
            queue.push({ x, y, z, power: 15 });
          }
        }
      }
    }

    // BFS propagation along REDSTONE_WIRE
    while (queue.length > 0) {
      const cur = queue.shift()!;
      if (cur.power <= 1) continue;
      const nextP = cur.power - 1;
      for (const [dx, dy, dz] of [
        [1, 0, 0],
        [-1, 0, 0],
        [0, 0, 1],
        [0, 0, -1],
        [0, 1, 0],
        [0, -1, 0],
      ]) {
        const nx = cur.x + dx;
        const ny = cur.y + dy;
        const nz = cur.z + dz;
        const nb = this.getBlock(nx, ny, nz);
        if (nb === BlockId.REDSTONE_WIRE) {
          const nk = `${nx},${ny},${nz}`;
          if ((this.redstonePower.get(nk) || 0) < nextP) {
            this.redstonePower.set(nk, nextP);
            queue.push({ x: nx, y: ny, z: nz, power: nextP });
          }
        }
      }
    }

    // Drive consumers: Lamps, Pistons, Doors, Gates, TNT
    const isNeighborPowered = (x: number, y: number, z: number) => {
      for (const [dx, dy, dz] of [
        [1, 0, 0],
        [-1, 0, 0],
        [0, 0, 1],
        [0, 0, -1],
        [0, 1, 0],
        [0, -1, 0],
      ]) {
        const nk = `${x + dx},${y + dy},${z + dz}`;
        if ((this.redstonePower.get(nk) || 0) > 0) return true;
      }
      return false;
    };

    for (let x = pcx - rad; x <= pcx + rad; x++) {
      for (let z = pcz - rad; z <= pcz + rad; z++) {
        for (let y = Math.max(MIN_Y + 2, pcy - 14); y <= Math.min(MAX_Y - 2, pcy + 14); y++) {
          const b = this.getBlock(x, y, z);
          const k = `${x},${y},${z}`;
          const powered = isNeighborPowered(x, y, z);

          if (b === BlockId.REDSTONE_LAMP_OFF && powered) {
            this.setBlock(x, y, z, BlockId.REDSTONE_LAMP_ON, false);
          } else if (b === BlockId.REDSTONE_LAMP_ON && !powered) {
            this.setBlock(x, y, z, BlockId.REDSTONE_LAMP_OFF, false);
          } else if (b === BlockId.TNT && powered && !this.tntFuses.has(k)) {
            this.tntFuses.set(k, 2.2);
            this.callbacks.onToast('Redstone ignited TNT!', 'warn');
          } else if ((b === BlockId.DOOR_CLOSED || b === BlockId.DOOR_OPEN) && powered !== this.poweredDoors.has(k)) {
            if (powered) {
              this.poweredDoors.add(k);
              if (b === BlockId.DOOR_CLOSED) this.setBlock(x, y, z, BlockId.DOOR_OPEN, false);
            } else {
              this.poweredDoors.delete(k);
              if (b === BlockId.DOOR_OPEN) this.setBlock(x, y, z, BlockId.DOOR_CLOSED, false);
            }
          } else if (b === BlockId.PISTON) {
            const wasExt = this.pistonExtended.has(k);
            if (powered && !wasExt) {
              this.pistonExtended.add(k);
              const above = this.getBlock(x, y + 1, z);
              const twoAbove = this.getBlock(x, y + 2, z);
              if (above !== BlockId.AIR && above !== BlockId.BEDROCK && twoAbove === BlockId.AIR && y + 2 < MAX_Y) {
                this.setBlock(x, y + 2, z, above, false);
                this.setBlock(x, y + 1, z, BlockId.AIR, false);
                soundEngine.playBuild();
              }
            } else if (!powered && wasExt) {
              this.pistonExtended.delete(k);
            }
          }
        }
      }
    }
  }

  private triggerTntExplosion(bx: number, by: number, bz: number) {
    this.setBlock(bx, by, bz, BlockId.AIR, true);
    soundEngine.playHitMonster();
    soundEngine.playCritHit();
    this.spawnParticles(bx + 0.5, by + 0.5, bz + 0.5, 0xf97316, 22, { speed: 7, life: 0.6 });
    const radius = 3;
    for (let dx = -radius; dx <= radius; dx++) {
      for (let dy = -radius; dy <= radius; dy++) {
        for (let dz = -radius; dz <= radius; dz++) {
          if (dx * dx + dy * dy + dz * dz > radius * radius + 1) continue;
          const tx = bx + dx;
          const ty = by + dy;
          const tz = bz + dz;
          const b = this.getBlock(tx, ty, tz);
          if (b === BlockId.AIR || b === BlockId.BEDROCK || b === BlockId.OBSIDIAN) continue;
          if (b === BlockId.TNT) {
            this.tntFuses.set(`${tx},${ty},${tz}`, 0.25);
            continue;
          }
          const def = BLOCKS[b];
          this.setBlock(tx, ty, tz, BlockId.AIR, true);
          if (def?.dropItem && Math.random() < 0.45) {
            this.spawnDrop(def.dropItem, 1, tx + 0.5, ty + 0.5, tz + 0.5);
          }
        }
      }
    }
    const pDist = Math.hypot(this.px - (bx + 0.5), this.py - by, this.pz - (bz + 0.5));
    if (pDist < 5.2 && this.worldData.meta.mode === 'survival') {
      const dmg = Math.max(2, Math.round((5.2 - pDist) * 2.5));
      this.damagePlayer(dmg, 'Caught in a TNT blast!');
    }
    for (const c of this.creatures) {
      const cd = Math.hypot(c.x - (bx + 0.5), c.y - by, c.z - (bz + 0.5));
      if (cd < 5.5) {
        this.applyDamageToCreature(c, Math.round((5.5 - cd) * 6), 8, true);
      }
    }
  }

  private stepParticlesAndDrops(dt: number, elapsedSec: number) {
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life -= dt;
      if (p.life <= 0) {
        this.particles.splice(i, 1);
        continue;
      }
      p.vy -= p.gravity * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.z += p.vz * dt;
    }

    const pCount = Math.min(this.particles.length, this.MAX_PARTICLES);
    this.particlePoolMesh.count = pCount;
    if (pCount > 0) {
      for (let i = 0; i < pCount; i++) {
        const p = this.particles[i];
        const fade = Math.max(0.15, Math.min(1, p.life / p.maxLife));
        this._dummyObj.position.set(p.x, p.y, p.z);
        this._dummyObj.scale.setScalar(p.scale * fade);
        this._dummyObj.rotation.set(0, p.life * 2, 0);
        this._dummyObj.updateMatrix();
        this.particlePoolMesh.setMatrixAt(i, this._dummyObj.matrix);
        this.particlePoolMesh.setColorAt(i, p.color);
      }
      this.particlePoolMesh.instanceMatrix.needsUpdate = true;
      if (this.particlePoolMesh.instanceColor) {
        this.particlePoolMesh.instanceColor.needsUpdate = true;
      }
    }

    const cullDist = this.settings.renderDistance * CHUNK_SIZE + 14;
    for (let i = this.drops.length - 1; i >= 0; i--) {
      const d = this.drops[i];
      d.life -= dt;
      if (d.pickupDelay > 0) d.pickupDelay -= dt;

      // Horizontal scatter + block collision & damping
      if (Math.abs(d.vx) > 0.02) {
        const nx = d.mesh.position.x + d.vx * dt;
        if (!this.isSolidAt(nx, d.mesh.position.y, d.mesh.position.z)) {
          d.mesh.position.x = nx;
        } else {
          d.vx = -d.vx * 0.3;
        }
      }
      if (Math.abs(d.vz) > 0.02) {
        const nz = d.mesh.position.z + d.vz * dt;
        if (!this.isSolidAt(d.mesh.position.x, d.mesh.position.y, nz)) {
          d.mesh.position.z = nz;
        } else {
          d.vz = -d.vz * 0.3;
        }
      }

      d.vy -= 15 * dt;
      const ny = d.mesh.position.y + d.vy * dt;
      if (!this.isSolidAt(d.mesh.position.x, ny - 0.16, d.mesh.position.z)) {
        d.mesh.position.y = ny;
        d.vx *= Math.pow(0.4, dt);
        d.vz *= Math.pow(0.4, dt);
      } else {
        if (d.vy < -3.5) {
          d.vy = -d.vy * 0.25;
        } else {
          d.vy = 0;
        }
        d.vx *= Math.pow(0.02, dt);
        d.vz *= Math.pow(0.02, dt);
      }
      d.mesh.rotation.y = elapsedSec * 2.4 + d.phase;

      const dist = Math.hypot(
        d.mesh.position.x - this.px,
        d.mesh.position.y - (this.py + 0.7),
        d.mesh.position.z - this.pz
      );
      d.mesh.visible = dist <= cullDist;

      // Magnetic pull toward player when inventory has room
      if (!this.isDead && d.pickupDelay <= 0 && dist < 2.65 && dist > 0.05 && this.canFitItem(d.itemId)) {
        const pull = Math.min(1, dt * 8.5);
        d.mesh.position.x += (this.px - d.mesh.position.x) * pull;
        d.mesh.position.y += (this.py + 0.7 - d.mesh.position.y) * pull;
        d.mesh.position.z += (this.pz - d.mesh.position.z) * pull;
      }

      if (dist < 1.25 && !this.isDead && d.pickupDelay <= 0 && this.canFitItem(d.itemId)) {
        if (this.giveItem(d.itemId, d.count, d.durability, d.maxDurability)) {
          soundEngine.playHarvest(false);
          this.scene.remove(d.mesh);
          disposeObject3D(d.mesh);
          this.drops.splice(i, 1);
        }
      } else if (d.life <= 0) {
        this.scene.remove(d.mesh);
        disposeObject3D(d.mesh);
        this.drops.splice(i, 1);
      }
    }
  }

  private stepProjectiles(dt: number) {
    for (let i = this.projectiles.length - 1; i >= 0; i--) {
      const pr = this.projectiles[i];
      pr.life -= dt;
      pr.vy -= (pr.owner === 'player' ? 7.5 : 5.2) * dt;
      pr.mesh.position.x += pr.vx * dt;
      pr.mesh.position.y += pr.vy * dt;
      pr.mesh.position.z += pr.vz * dt;
      pr.mesh.rotation.y = Math.atan2(pr.vx, pr.vz);
      if (pr.owner === 'player') {
        const horiz = Math.max(0.01, Math.hypot(pr.vx, pr.vz));
        pr.mesh.rotation.x = -Math.atan2(pr.vy, horiz);
      }

      const hitWall = this.isSolidAt(pr.mesh.position.x, pr.mesh.position.y, pr.mesh.position.z);
      let consumed = hitWall || pr.life <= 0;

      if (pr.owner === 'enemy') {
        const hitPlayer =
          !this.isDead &&
          Math.hypot(
            pr.mesh.position.x - this.px,
            pr.mesh.position.y - (this.py + 0.9),
            pr.mesh.position.z - this.pz
          ) < 0.72;
        if (hitPlayer) {
          this.damagePlayer(pr.damage, 'Shot by Skeleton!');
          consumed = true;
        }
      } else {
        // Player arrow vs creatures
        for (const c of this.creatures) {
          if (c.dyingTimer && c.dyingTimer > 0) continue;
          const hitRadius = c.kind === 'golem' ? 0.95 : 0.72;
          const dist = Math.hypot(
            pr.mesh.position.x - c.x,
            pr.mesh.position.y - (c.y + 0.85),
            pr.mesh.position.z - c.z
          );
          if (dist < hitRadius) {
            this.applyDamageToCreature(c, pr.damage, 5.2, Boolean(pr.crit), pr.vx, pr.vz);
            consumed = true;
            break;
          }
        }
      }

      if (consumed) {
        this.scene.remove(pr.mesh);
        disposeObject3D(pr.mesh);
        this.projectiles.splice(i, 1);
      }
    }
  }

  private triggerCreeperExplosion(c: CreatureEntity, index: number) {
    const mesh = this.creatureMeshes.get(c.id);
    if (mesh) {
      this.scene.remove(mesh);
      disposeObject3D(mesh);
      this.creatureMeshes.delete(c.id);
    }
    this.creatures.splice(index, 1);

    soundEngine.playMonsterDie();
    soundEngine.playMaterialHit('stone', false);
    this.spawnParticles(c.x, c.y + 0.9, c.z, 0xf97316, 26);
    this.spawnParticles(c.x, c.y + 0.9, c.z, 0xfacc15, 16);

    const cx = Math.floor(c.x);
    const cy = Math.floor(c.y + 0.5);
    const cz = Math.floor(c.z);
    if (Math.hypot(cx, cz) > 22) {
      for (let dx = -2; dx <= 2; dx++) {
        for (let dy = -1; dy <= 2; dy++) {
          for (let dz = -2; dz <= 2; dz++) {
            if (dx * dx + dy * dy + dz * dz <= 5) {
              const bx = cx + dx;
              const by = cy + dy;
              const bz = cz + dz;
              if (by <= MIN_Y + 2) continue;
              const bid = this.getBlock(bx, by, bz);
              if (
                bid !== BlockId.AIR &&
                bid !== BlockId.BEDROCK &&
                bid !== BlockId.CHEST &&
                bid !== BlockId.FURNACE &&
                bid !== BlockId.WATER &&
                bid !== BlockId.LAVA
              ) {
                this.setBlock(bx, by, bz, BlockId.AIR, true);
              }
            }
          }
        }
      }
    }

    const pDist = Math.hypot(c.x - this.px, c.y - this.py, c.z - this.pz);
    if (!this.isDead && pDist < 5.2) {
      const dmg = Math.max(2, Math.round((1 - pDist / 5.2) * 14));
      this.damagePlayer(dmg, 'Blown up by a Creeper!');
    }
  }

  private stepCreatures(dt: number, elapsedSec: number) {
    this.creatureSpawnAccum += dt;
    const isNight = this.worldData.timeOfDay > 0.72 || this.worldData.timeOfDay < 0.18;
    const underground = this.py < VILLAGE_GROUND_Y - 6;

    if (this.creatureSpawnAccum >= 6 && this.creatures.length < 24) {
      this.creatureSpawnAccum = 0;
      const ang = Math.random() * Math.PI * 2;
      const dist = 16 + Math.random() * 14;
      const sx = Math.round(this.px + Math.cos(ang) * dist);
      const sz = Math.round(this.pz + Math.sin(ang) * dist);
      const topY = getTerrainHeightAt(sx, sz, this.worldData.meta.seed);
      const spawnBiome = getBiomeAt3D(sx, sz, this.worldData.meta.seed);
      const inVillage = Math.hypot(sx, sz) < 22;

      if (topY > 18 && !inVillage) {
        if (
          (isNight || underground) &&
          this.worldData.meta.difficulty !== 'cozy' &&
          this.worldData.meta.mode === 'survival'
        ) {
          const hostiles: CreatureKind[] =
            spawnBiome === 'swamp'
              ? ['slime', 'slime', 'creeper', 'zombie', 'skeleton']
              : ['zombie', 'skeleton', 'spider', 'creeper', 'enderman', 'slime', 'stalker', 'wisp', 'golem'];
          const spawnY = underground ? Math.max(MIN_Y + 8, Math.floor(this.py)) : topY + 1.2;
          this.spawnCreature(
            hostiles[Math.floor(Math.random() * hostiles.length)],
            sx + 0.5,
            spawnY,
            sz + 0.5,
            true
          );
        } else {
          const passives: CreatureKind[] =
            spawnBiome === 'forest' || spawnBiome === 'taiga' || spawnBiome === 'birch_forest' || spawnBiome === 'cherry_grove'
              ? ['cow', 'sheep', 'pig', 'chicken', 'wolf', 'fox']
              : spawnBiome === 'grassland' || spawnBiome === 'savanna'
                ? ['cow', 'sheep', 'pig', 'chicken', 'fox']
                : ['cow', 'sheep', 'pig', 'chicken'];
          this.spawnCreature(
            passives[Math.floor(Math.random() * passives.length)],
            sx + 0.5,
            topY + 1.2,
            sz + 0.5,
            false
          );
        }
      }
    }

    for (let i = this.creatures.length - 1; i >= 0; i--) {
      const c = this.creatures[i];
      const mesh = this.creatureMeshes.get(c.id);
      if (!mesh) continue;

      if (c.dyingTimer !== undefined && c.dyingTimer > 0) {
        c.dyingTimer -= dt;
        const frac = 1 - Math.max(0, c.dyingTimer) / 0.45;
        mesh.rotation.z = frac * (Math.PI / 2);
        mesh.position.y = c.y - frac * 0.25;
        if (c.dyingTimer <= 0) {
          this.handleCreatureDefeated(c);
        }
        continue;
      }

      if (c.isBaby && c.growthTimer && c.growthTimer > 0) {
        c.growthTimer -= dt;
        if (c.growthTimer <= 0) {
          c.isBaby = false;
          mesh.scale.setScalar(1);
        }
      }

      const distToPlayer = Math.hypot(c.x - this.px, c.z - this.pz);
      if (distToPlayer > 56) {
        if (c.tamed) {
          // Tamed wolf teleports near owner instead of despawning
          c.x = this.px + (Math.random() - 0.5) * 3;
          c.y = this.py + 0.5;
          c.z = this.pz + (Math.random() - 0.5) * 3;
        } else {
          this.scene.remove(mesh);
          disposeObject3D(mesh);
          this.creatureMeshes.delete(c.id);
          this.creatures.splice(i, 1);
          continue;
        }
      }
      mesh.visible = distToPlayer <= this.settings.renderDistance * CHUNK_SIZE + 14;

      if (c.hitFlash > 0) c.hitFlash = Math.max(0, c.hitFlash - dt);
      if (c.attackCooldown > 0) c.attackCooldown -= dt;

      // Apply or clear red/fuse flash using cached material references ONLY when state toggles
      const creeperFusing = c.kind === 'creeper' && (c.fuseTimer ?? 0) > 0 && Math.floor((c.fuseTimer ?? 0) * 10) % 2 === 1;
      const flashing = c.hitFlash > 0 || creeperFusing;
      if (flashing !== Boolean(mesh.userData.wasFlashing)) {
        mesh.userData.wasFlashing = flashing;
        const flashList = mesh.userData.flashMeshes as FlashMeshEntry[] | undefined;
        if (flashList) {
          for (let j = 0; j < flashList.length; j++) {
            const entry = flashList[j];
            if (flashing) {
              entry.mat.emissive.setHex(creeperFusing ? 0xffffff : 0xef4444);
              entry.mat.emissiveIntensity = creeperFusing ? 0.95 : 0.85;
            } else {
              entry.mat.emissive.setHex(entry.origEmissive);
              entry.mat.emissiveIntensity = entry.origIntensity;
            }
          }
        }
      }

      // Tamed Wolf Companion AI: guard player & hunt nearby hostiles
      if (c.kind === 'wolf' && c.tamed) {
        let targetEnemy: CreatureEntity | null = null;
        let bestEDist = 12;
        for (const other of this.creatures) {
          if (!other.hostile || (other.dyingTimer && other.dyingTimer > 0)) continue;
          const ed = Math.hypot(other.x - c.x, other.z - c.z);
          if (ed < bestEDist) {
            bestEDist = ed;
            targetEnemy = other;
          }
        }
        if (targetEnemy) {
          const dx = targetEnemy.x - c.x;
          const dz = targetEnemy.z - c.z;
          const d = Math.max(0.1, Math.hypot(dx, dz));
          c.vx += ((dx / d) * 5.2 - c.vx) * Math.min(1, 6 * dt);
          c.vz += ((dz / d) * 5.2 - c.vz) * Math.min(1, 6 * dt);
          c.yaw = Math.atan2(c.vx, c.vz);
          if (d < 1.6 && c.attackCooldown <= 0) {
            c.attackCooldown = 0.9;
            this.applyDamageToCreature(targetEnemy, 5, 4.2, false, dx, dz);
          }
        } else if (distToPlayer > 4.2) {
          const dx = this.px - c.x;
          const dz = this.pz - c.z;
          const d = Math.max(0.1, distToPlayer);
          c.vx += ((dx / d) * 4.4 - c.vx) * Math.min(1, 5 * dt);
          c.vz += ((dz / d) * 4.4 - c.vz) * Math.min(1, 5 * dt);
          c.yaw = Math.atan2(c.vx, c.vz);
        } else {
          c.vx *= 0.82;
          c.vz *= 0.82;
        }
      } else {
        const detectRange = c.kind === 'stalker' || c.kind === 'enderman' ? 20 : c.kind === 'golem' ? 15 : 17;
        const loseRange = detectRange + 7;
        const canSeePlayer =
          c.hostile &&
          distToPlayer < loseRange &&
          this.hasLineOfSight(c.x, c.y + 1.1, c.z, this.px, this.py + 1.0, this.pz);

        if (c.hostile && !this.isDead && this.worldData.meta.mode === 'survival') {
          if (distToPlayer < detectRange && (canSeePlayer || distToPlayer < 4.5)) {
            c.aiState = 'chase';
            c.lostSightTimer = 4.5;
          } else if (c.aiState === 'chase' || c.aiState === 'attack') {
            c.lostSightTimer = (c.lostSightTimer ?? 0) - dt;
            if ((c.lostSightTimer ?? 0) <= 0 || distToPlayer > loseRange) {
              c.aiState = 'idle';
            }
          }
        } else {
          c.aiState = 'idle';
        }

        if (c.hostile && (c.aiState === 'chase' || c.aiState === 'attack') && !this.isDead && this.worldData.meta.mode === 'survival') {
          const dx = this.px - c.x;
          const dz = this.pz - c.z;
          const d = Math.max(0.1, Math.hypot(dx, dz));
          const spd =
            c.kind === 'enderman'
              ? 4.7
              : c.kind === 'spider' || c.kind === 'wolf'
                ? 4.3
                : c.kind === 'wisp'
                  ? 3.9
                  : c.kind === 'stalker'
                    ? 3.6
                    : c.kind === 'creeper'
                      ? 3.2
                      : c.kind === 'slime'
                        ? 2.8
                        : c.kind === 'golem'
                          ? 2.3
                          : c.kind === 'skeleton'
                            ? 2.7
                            : 3.1;

          if (c.kind === 'skeleton' && d > 5.5 && d < 15.5 && canSeePlayer) {
            c.aiState = 'attack';
            c.vx *= 0.85;
            c.vz *= 0.85;
            c.yaw = Math.atan2(dx, dz);
            if (c.attackCooldown <= 0) {
              c.attackCooldown = 2.3;
              const proj = createBoneProjectileModel();
              proj.position.set(c.x, c.y + 1.25, c.z);
              this.scene.add(proj);
              const pSpd = 12.0;
              this.projectiles.push({
                mesh: proj,
                vx: (dx / d) * pSpd,
                vy: (this.py + 0.9 - (c.y + 1.25)) * 0.4 + 1.2,
                vz: (dz / d) * pSpd,
                life: 2.2,
                damage: 3,
                owner: 'enemy',
              });
              soundEngine.playArrow();
            }
          } else {
            // Obstacle-avoidance steering around walls/houses
            let moveDirX = dx / d;
            let moveDirZ = dz / d;
            const probeDist = 0.85;
            if (this.isSolidAt(c.x + moveDirX * probeDist, c.y + 1.15, c.z + moveDirZ * probeDist)) {
              const side = c.avoidDir ?? 1;
              const baseAng = Math.atan2(moveDirX, moveDirZ);
              const altAng = baseAng + side * 0.95;
              const altX = Math.sin(altAng);
              const altZ = Math.cos(altAng);
              if (!this.isSolidAt(c.x + altX * probeDist, c.y + 1.15, c.z + altZ * probeDist)) {
                moveDirX = altX;
                moveDirZ = altZ;
              } else {
                c.avoidDir = -side;
              }
            }
            c.vx += (moveDirX * spd - c.vx) * Math.min(1, 5 * dt);
            c.vz += (moveDirZ * spd - c.vz) * Math.min(1, 5 * dt);
            c.yaw = Math.atan2(c.vx, c.vz);
          }

          if (c.kind === 'creeper') {
            if (d < 2.6 && canSeePlayer) {
              c.fuseTimer = (c.fuseTimer ?? 0) + dt;
              c.vx *= 0.72;
              c.vz *= 0.72;
              const swell = 1 + (c.fuseTimer / 1.55) * 0.25;
              mesh.scale.set(swell, 1 + (c.fuseTimer / 1.55) * 0.14, swell);
              if (c.fuseTimer >= 1.55) {
                this.triggerCreeperExplosion(c, i);
                continue;
              }
            } else if ((c.fuseTimer ?? 0) > 0) {
              c.fuseTimer = Math.max(0, (c.fuseTimer ?? 0) - dt * 1.5);
              mesh.scale.setScalar(1);
            }
          } else {
            const meleeRange = c.kind === 'golem' ? 1.85 : 1.55;
            if (d < meleeRange && canSeePlayer && c.attackCooldown <= 0) {
              c.aiState = 'attack';
              c.attackCooldown = c.kind === 'golem' ? 1.65 : c.kind === 'spider' ? 1.05 : 1.35;
              const dmg = c.kind === 'enderman' ? 7 : c.kind === 'golem' ? 6 : c.kind === 'stalker' ? 5 : c.kind === 'spider' ? 3 : 4;
              this.damagePlayer(dmg, `Defeated by ${c.kind}!`);
            }
          }
        } else {
          if (c.kind === 'creeper' && (c.fuseTimer ?? 0) > 0) {
            c.fuseTimer = Math.max(0, (c.fuseTimer ?? 0) - dt * 1.5);
            mesh.scale.setScalar(1);
          }
          c.stateTimer -= dt;
          if (c.stateTimer <= 0) {
            c.stateTimer = 2 + Math.random() * 4;
            if (Math.random() < 0.45) {
              c.vx = 0;
              c.vz = 0;
            } else {
              const ang = Math.random() * Math.PI * 2;
              c.vx = Math.sin(ang) * (c.kind === 'fox' ? 2.1 : 1.4);
              c.vz = Math.cos(ang) * (c.kind === 'fox' ? 2.1 : 1.4);
              c.yaw = ang;
            }
          }
        }
      }

      if (c.kind === 'slime' && Math.hypot(c.vx, c.vz) > 0.3 && Math.abs(c.vy) < 0.1 && this.isSolidAt(c.x, c.y - 0.1, c.z)) {
        c.vy = 4.6;
      }

      c.vy -= 18 * dt;
      const nx = c.x + c.vx * dt;
      const nz = c.z + c.vz * dt;
      if (!this.isSolidAt(nx, c.y + 0.2, nz)) {
        c.x = nx;
        c.z = nz;
      } else if (!this.isSolidAt(nx, c.y + 1.15, nz)) {
        c.x = nx;
        c.z = nz;
        c.y += 1.05;
      } else {
        c.vx *= -0.45;
        c.vz *= -0.45;
        c.avoidDir = -(c.avoidDir ?? 1);
      }

      const ny = c.y + c.vy * dt;
      if (!this.isSolidAt(c.x, ny, c.z)) {
        c.y = ny;
      } else {
        c.vy = 0;
      }

      mesh.position.set(c.x, c.y, c.z);
      mesh.rotation.y = c.yaw;
      mesh.rotation.x = c.hitFlash > 0 ? -0.18 : 0;

      const moving = Math.hypot(c.vx, c.vz) > 0.25;
      if (moving) c.animTime += dt * 7;
      const legs = mesh.userData.legs as THREE.Object3D[] | undefined;
      if (legs) {
        legs.forEach((l, idx) => {
          l.rotation.x = moving ? Math.sin(c.animTime + idx * Math.PI) * 0.45 : 0;
        });
      }
      const orbs = mesh.userData.orbs as THREE.Object3D[] | undefined;
      if (orbs) {
        orbs[0].position.set(Math.cos(elapsedSec * 3) * 0.45, 1.1 + Math.sin(elapsedSec * 2) * 0.12, Math.sin(elapsedSec * 3) * 0.45);
        orbs[1].position.set(-Math.cos(elapsedSec * 3) * 0.45, 1.1 - Math.sin(elapsedSec * 2) * 0.12, -Math.sin(elapsedSec * 3) * 0.45);
      }
    }
  }

  private stepRemotePlayers(dt: number) {
    const lerp = 1 - Math.exp(-8 * dt);
    for (const entry of this.remotePlayers.values()) {
      const { state, mesh } = entry;
      mesh.position.x += (state.x - mesh.position.x) * lerp;
      mesh.position.y += (state.y - mesh.position.y) * lerp;
      mesh.position.z += (state.z - mesh.position.z) * lerp;
      mesh.rotation.y = state.yaw + Math.PI;

      if (state.isMoving) state.animTime += dt * 9;
      const swing = state.isMoving ? Math.sin(state.animTime) * 0.55 : 0;
      const ud = mesh.userData;
      if (ud.leftLeg) ud.leftLeg.rotation.x = swing;
      if (ud.rightLeg) ud.rightLeg.rotation.x = -swing;
      if (ud.leftArm) ud.leftArm.rotation.x = -swing * 0.8;
      if (ud.rightArm) ud.rightArm.rotation.x = swing * 0.8;
    }
  }

  private computeSafeThirdPersonDistance(
    pivotX: number,
    pivotY: number,
    pivotZ: number,
    dirX: number,
    dirY: number,
    dirZ: number,
    maxDist: number
  ): number {
    // Camera right and up basis vectors for multi-ray frustum thickness sweep
    const rightX = Math.cos(this.yaw);
    const rightZ = -Math.sin(this.yaw);
    const upX = -dirY * Math.sin(this.yaw);
    const upY = Math.cos(this.pitch);
    const upZ = -dirY * Math.cos(this.yaw);
    const pad = 0.16;
    const offsets: [number, number, number][] = [
      [0, 0, 0],
      [rightX * pad, 0, rightZ * pad],
      [-rightX * pad, 0, -rightZ * pad],
      [upX * pad, upY * pad, upZ * pad],
      [-upX * pad, -upY * pad, -upZ * pad],
    ];

    let minHit = maxDist;
    const step = 0.08;
    for (const [ox, oy, oz] of offsets) {
      for (let d = 0.18; d <= minHit; d += step) {
        const sx = pivotX + dirX * d + ox;
        const sy = pivotY + dirY * d + oy;
        const sz = pivotZ + dirZ * d + oz;
        if (this.isCameraBlockedAt(sx, sy, sz)) {
          minHit = Math.min(minHit, d);
          break;
        }
      }
    }

    return Math.max(0.28, minHit - 0.32);
  }

  private updateCamera(dt: number, elapsedSec: number) {
    if (this.hurtAnimTimer > 0) this.hurtAnimTimer = Math.max(0, this.hurtAnimTimer - dt);
    if (this.swingAnim > 0) this.swingAnim = Math.max(0, this.swingAnim - dt);

    // Smooth Bow Zoom & subtle Sprint FOV feel
    const horizSpeed = Math.hypot(this.vx, this.vz);
    const targetFovOffset = this.isDrawingBow
      ? -9 * this.bowCharge
      : this.sprint && horizSpeed > 5.4
        ? 4.5
        : 0;
    if (Math.abs(targetFovOffset - this.currentFovOffset) > 0.05) {
      this.currentFovOffset += (targetFovOffset - this.currentFovOffset) * Math.min(1, 10 * dt);
      this.camera.fov = this.settings.fov + this.currentFovOffset;
      this.camera.updateProjectionMatrix();
    }

    const targetEyeHeight = this.crouch ? 1.26 : 1.56;
    this.currentEyeHeight += (targetEyeHeight - this.currentEyeHeight) * Math.min(1, 14 * dt);

    const landDip = this.landBounceTimer > 0 ? Math.sin((this.landBounceTimer / 0.18) * Math.PI) * 0.11 : 0;
    const shake = this.hurtAnimTimer > 0 ? Math.sin(elapsedSec * 52) * 0.06 * this.hurtAnimTimer : 0;
    const eyeY = this.py + this.currentEyeHeight - landDip + shake;
    if (this.cameraMode === 'first') {
      this.camera.position.set(this.px, eyeY, this.pz);
      this.camSmoothPos.set(this.px, eyeY, this.pz);
      this.camSmoothInit = true;
      this.camera.rotation.order = 'YXZ';
      this.camera.rotation.y = this.yaw + shake * 0.5;
      this.camera.rotation.x = this.pitch;
      this.localAvatar.visible = false;
      this.heldItemGroup.visible = true;

      const moving = !this.ridingCartId && horizSpeed > 0.3 && this.onGround;
      const bob = moving ? Math.sin(this.walkCyclePhase) * 0.028 : Math.sin(elapsedSec * 2.2) * 0.004;
      if (this.isDrawingBow) {
        this.heldItemGroup.position.set(-0.08 * this.bowCharge, bob + 0.05 * this.bowCharge, 0.08 * this.bowCharge);
        this.heldItemGroup.rotation.set(0.05, 0.25 * this.bowCharge, 0);
      } else if (this.swingAnim > 0) {
        const p = 1 - Math.min(1, this.swingAnim / 0.26);
        const arc = Math.sin(p * Math.PI);
        if (this.swingKind === 'axe') {
          this.heldItemGroup.position.set(-0.14 * arc, bob - 0.1 * arc, -0.1 * arc);
          this.heldItemGroup.rotation.set(-arc * 1.15, 0.25 * arc, 0.45 * arc);
        } else if (this.swingKind === 'sword') {
          this.heldItemGroup.position.set(-0.18 * arc, bob - 0.06 * arc, -0.08 * arc);
          this.heldItemGroup.rotation.set(-arc * 0.72, arc * 0.85, -arc * 0.35);
        } else {
          this.heldItemGroup.position.set(0, bob, 0);
          this.heldItemGroup.rotation.set(-arc * 0.65, 0, 0);
        }
      } else {
        const mineRot = this.isBreaking ? Math.sin(elapsedSec * 20) * 0.42 : 0;
        this.heldItemGroup.position.set(0, bob, 0);
        this.heldItemGroup.rotation.set(-mineRot, 0, 0);
      }
    } else {
      this.heldItemGroup.visible = false;
      const desiredDist = this.desiredThirdPersonDist;
      const pivotY = this.py + (this.currentEyeHeight - 0.04) - landDip * 0.5;
      const cosPitch = Math.cos(this.pitch);
      const sign = this.cameraMode === 'third_front' ? -1 : 1;
      const dirX = sign * Math.sin(this.yaw) * cosPitch;
      const dirY = (this.cameraMode === 'third_front' ? Math.sin(this.pitch) : -Math.sin(this.pitch)) + 0.09;
      const dirZ = sign * Math.cos(this.yaw) * cosPitch;
      const dirLen = Math.max(0.001, Math.hypot(dirX, dirY, dirZ));
      const nx = dirX / dirLen;
      const ny = dirY / dirLen;
      const nz = dirZ / dirLen;

      const safeDist = this.computeSafeThirdPersonDistance(
        this.px,
        pivotY,
        this.pz,
        nx,
        ny,
        nz,
        desiredDist
      );

      // Snap inward immediately on collision to prevent wall clipping; smooth recovery outward
      if (safeDist < this.thirdPersonDist) {
        this.thirdPersonDist = safeDist;
      } else {
        this.thirdPersonDist += (safeDist - this.thirdPersonDist) * Math.min(1, 10 * dt);
      }

      const targetCamX = this.px + nx * this.thirdPersonDist;
      const targetCamY = pivotY + ny * this.thirdPersonDist;
      const targetCamZ = this.pz + nz * this.thirdPersonDist;
      if (!this.camSmoothInit) {
        this.camSmoothPos.set(targetCamX, targetCamY, targetCamZ);
        this.camSmoothInit = true;
      } else {
        const camFollow = 1 - Math.exp(-20 * dt);
        this.camSmoothPos.lerp(
          this._rayOrigin.set(targetCamX, targetCamY, targetCamZ),
          camFollow
        );
      }
      this.camera.position.copy(this.camSmoothPos);
      this.camera.lookAt(this.px, this.py + (this.crouch ? 1.16 : 1.44), this.pz);

      // Hide avatar if camera gets pushed into 1-block tight corner
      this.localAvatar.visible = this.thirdPersonDist >= 0.72;
      this.localAvatar.position.set(this.px, this.py - landDip * 0.45 - (this.crouch ? 0.14 : 0), this.pz);
      this.localAvatar.scale.set(1, this.crouch ? 0.88 : 1, 1);
      this.localAvatar.rotation.y = this.yaw + Math.PI;
      this.localAvatar.rotation.z = this.hurtAnimTimer > 0 ? Math.sin(elapsedSec * 45) * 0.08 : 0;

      // Full synchronized locomotion state animations (no ground skating)
      const inWater = this.getBlock(Math.floor(this.px), Math.floor(this.py + 0.35), Math.floor(this.pz)) === BlockId.WATER;
      const onLadder = this.isOnLadder();
      const moving = horizSpeed > 0.22;
      const amp = this.sprint ? 0.78 : Math.min(0.62, horizSpeed * 0.14);
      let leftLegRot = 0;
      let rightLegRot = 0;
      let leftArmRot = Math.sin(elapsedSec * 2.2) * 0.04;
      let rightArmRot = -Math.sin(elapsedSec * 2.2) * 0.04;

      if (onLadder) {
        const climbPhase = this.py * 5.5;
        leftLegRot = Math.sin(climbPhase) * 0.55;
        rightLegRot = -Math.sin(climbPhase) * 0.55;
        leftArmRot = -1.35 + Math.cos(climbPhase) * 0.55;
        rightArmRot = -1.35 - Math.cos(climbPhase) * 0.55;
      } else if (inWater) {
        const swimPhase = elapsedSec * 6.5;
        leftLegRot = Math.sin(swimPhase) * 0.52;
        rightLegRot = -Math.sin(swimPhase) * 0.52;
        leftArmRot = -1.1 + Math.cos(swimPhase) * 0.6;
        rightArmRot = -1.1 - Math.cos(swimPhase) * 0.6;
      } else if (!this.onGround && !this.ridingCartId) {
        // Jump & fall poses
        leftLegRot = this.vy > 0 ? 0.55 : -0.35;
        rightLegRot = this.vy > 0 ? -0.45 : 0.4;
        leftArmRot = this.vy > 0 ? -0.95 : -1.55;
        rightArmRot = this.vy > 0 ? -0.7 : -1.35;
      } else if (moving) {
        const swing = Math.sin(this.walkCyclePhase) * amp;
        leftLegRot = swing;
        rightLegRot = -swing;
        leftArmRot = -swing * 0.85;
        rightArmRot = swing * 0.85;
      }

      if (this.isDrawingBow) {
        rightArmRot = -1.48;
        leftArmRot = -1.12;
      } else if (this.swingAnim > 0) {
        const p = 1 - Math.min(1, this.swingAnim / 0.26);
        rightArmRot = -1.65 * Math.sin(p * Math.PI);
      } else if (this.isBreaking) {
        rightArmRot = -0.92 - Math.sin(elapsedSec * 20) * 0.68;
      }

      const ud = this.localAvatar.userData;
      if (ud.leftLeg) ud.leftLeg.rotation.x = leftLegRot;
      if (ud.rightLeg) ud.rightLeg.rotation.x = rightLegRot;
      if (ud.leftArm) ud.leftArm.rotation.x = leftArmRot;
      if (ud.rightArm) ud.rightArm.rotation.x = rightArmRot;
    }
    this.refreshHeldItemVisual();
  }

  public emitHud() {
    let targetPrompt: string | null = null;
    let targetActionLabel: string | null = null;
    let targetActionKind: HudSnapshot3D['targetActionKind'] = null;
    let targetBlockName: string | null = null;
    let targetToolHint: string | null = null;
    let targetRequirementMet = true;

    const heldSlot = this.getHeldItem();
    const heldDef = heldSlot ? ITEMS3D[heldSlot.itemId] : null;
    const heldBroken = Boolean(
      heldSlot && heldDef?.maxDurability && typeof heldSlot.durability === 'number' && heldSlot.durability <= 0
    );

    if (this.ridingCartId) {
      targetPrompt = 'EXIT';
      targetActionLabel = 'EXIT';
      targetActionKind = 'minecart';
    } else if (this.findNearestMinecart(3.0)) {
      targetPrompt = 'RIDE';
      targetActionLabel = 'RIDE';
      targetActionKind = 'minecart';
    } else if (heldSlot?.itemId === 'fishing_rod' && (this.isLookingAtWater(6.0) || this.isNearWater(3.0))) {
      targetPrompt = 'FISH';
      targetActionLabel = 'FISH';
      targetActionKind = 'fishing';
    } else if (this.hitTarget) {
      const b = this.hitTarget.blockId;
      const bDef = BLOCKS[b];
      targetBlockName = bDef.name;
      const evalRes = evaluateBlockHarvest(bDef, heldSlot, this.worldData.meta.mode === 'creative');
      targetRequirementMet = evalRes.canHarvest;
      targetToolHint = evalRes.reason;

      if (b === BlockId.SHOP_COUNTER) {
        targetPrompt = 'SHOP';
        targetActionLabel = 'SHOP';
        targetActionKind = 'shop';
      } else if (b === BlockId.CRAFTING_TABLE) {
        targetPrompt = 'CRAFT';
        targetActionLabel = 'CRAFT';
        targetActionKind = 'crafting_table';
      } else if (b === BlockId.CHEST) {
        targetPrompt = 'OPEN';
        targetActionLabel = 'OPEN';
        targetActionKind = 'chest';
      } else if (b === BlockId.BARREL) {
        targetPrompt = 'OPEN';
        targetActionLabel = 'BARREL';
        targetActionKind = 'barrel';
      } else if (b === BlockId.FURNACE) {
        targetPrompt = 'USE';
        targetActionLabel = 'SMELT';
        targetActionKind = 'furnace';
      } else if (b === BlockId.BLAST_FURNACE) {
        targetPrompt = 'USE';
        targetActionLabel = 'BLAST 2x';
        targetActionKind = 'blast_furnace';
      } else if (b === BlockId.SMOKER) {
        targetPrompt = 'USE';
        targetActionLabel = 'SMOKE 2x';
        targetActionKind = 'smoker';
      } else if (b === BlockId.ANVIL) {
        targetPrompt = 'ANVIL';
        targetActionLabel = 'FORGE';
        targetActionKind = 'anvil';
      } else if (b === BlockId.ENCHANTING_TABLE) {
        targetPrompt = 'ENCHANT';
        targetActionLabel = 'ENCHANT';
        targetActionKind = 'enchanting_table';
      } else if (b === BlockId.BREWING_STAND) {
        targetPrompt = 'BREW';
        targetActionLabel = 'BREW';
        targetActionKind = 'brewing_stand';
      } else if (b === BlockId.CAULDRON) {
        targetPrompt = 'USE';
        targetActionLabel = 'CAULDRON';
        targetActionKind = 'cauldron';
      } else if (b === BlockId.GRINDSTONE) {
        targetPrompt = 'GRIND';
        targetActionLabel = 'GRIND';
        targetActionKind = 'grindstone';
      } else if (b === BlockId.SMITHING_TABLE) {
        targetPrompt = 'SMITH';
        targetActionLabel = 'UPGRADE';
        targetActionKind = 'smithing_table';
      } else if (b === BlockId.LOOM) {
        targetPrompt = 'WEAVE';
        targetActionLabel = 'LOOM';
        targetActionKind = 'loom';
      } else if (b === BlockId.CARTOGRAPHY_TABLE) {
        targetPrompt = 'CHART';
        targetActionLabel = 'MAP';
        targetActionKind = 'cartography_table';
      } else if (b === BlockId.STONECUTTER) {
        targetPrompt = 'CUT';
        targetActionLabel = 'CUT';
        targetActionKind = 'stonecutter';
      } else if (b === BlockId.LEVER_OFF || b === BlockId.LEVER_ON) {
        targetPrompt = b === BlockId.LEVER_OFF ? 'FLIP ON' : 'FLIP OFF';
        targetActionLabel = targetPrompt;
        targetActionKind = 'lever';
      } else if (b === BlockId.STONE_BUTTON) {
        targetPrompt = 'PRESS';
        targetActionLabel = 'PRESS';
        targetActionKind = 'button';
      } else if (b === BlockId.TNT) {
        targetPrompt = 'IGNITE';
        targetActionLabel = 'IGNITE';
        targetActionKind = 'tnt';
      } else if (b === BlockId.DOOR_CLOSED || b === BlockId.DOOR_OPEN) {
        targetPrompt = b === BlockId.DOOR_CLOSED ? 'OPEN' : 'CLOSE';
        targetActionLabel = targetPrompt;
        targetActionKind = 'door';
      } else if (b === BlockId.FENCE_GATE_CLOSED || b === BlockId.FENCE_GATE_OPEN) {
        targetPrompt = b === BlockId.FENCE_GATE_CLOSED ? 'OPEN' : 'CLOSE';
        targetActionLabel = targetPrompt;
        targetActionKind = 'gate';
      } else if (b === BlockId.BED) {
        targetPrompt = 'SLEEP';
        targetActionLabel = 'SLEEP';
        targetActionKind = 'bed';
      } else if (b === BlockId.CAMPFIRE) {
        targetPrompt = 'USE';
        targetActionLabel = 'USE';
        targetActionKind = 'campfire';
      } else if (b === BlockId.SIGN) {
        targetPrompt = 'READ';
        targetActionLabel = 'READ';
        targetActionKind = 'sign';
      }
    }

    const heldToolStatus: HudSnapshot3D['heldToolStatus'] = heldSlot && heldDef
      ? {
          name: heldSlot.customName || heldDef.name,
          durability: heldSlot.durability,
          maxDurability: heldSlot.maxDurability ?? heldDef.maxDurability,
          broken: heldBroken,
          tier: heldDef.toolTier ?? 0,
          enchants: heldSlot.enchants,
        }
      : null;

    const inWaterHud =
      this.getBlock(Math.floor(this.px), Math.floor(this.py + 0.35), Math.floor(this.pz)) === BlockId.WATER ||
      this.getBlock(Math.floor(this.px), Math.floor(this.py + this.currentEyeHeight), Math.floor(this.pz)) === BlockId.WATER;
    const p = this.worldData.player;
    this.callbacks.onHudUpdate({
      hp: Math.ceil(p.hp),
      maxHp: p.maxHp,
      hunger: Math.ceil(p.hunger),
      maxHunger: p.maxHunger,
      armor: p.armor,
      xp: p.xp,
      level: p.level,
      coins: p.coins,
      day: this.worldData.meta.day,
      timeOfDay: this.worldData.timeOfDay,
      weather: this.worldData.weather,
      biome: getBiomeAt3D(Math.floor(this.px), Math.floor(this.pz), this.worldData.meta.seed),
      mode: this.worldData.meta.mode,
      coords: { x: Math.floor(this.px), y: Math.floor(this.py), z: Math.floor(this.pz) },
      yaw: this.yaw,
      selectedHotbar: p.selectedHotbar,
      hotbar: p.hotbar,
      backpack: p.backpack,
      equippedArmor: p.equippedArmor,
      armorSlots: p.armorSlots || {},
      offhandSlot: p.offhandSlot || null,
      spawnPoint: p.spawnPoint || { x: 0, y: VILLAGE_GROUND_Y + 1, z: 0 },
      markers: this.worldData.markers || [],
      ridingCartId: this.ridingCartId,
      targetPrompt,
      targetActionLabel,
      targetActionKind,
      targetBlockName,
      targetToolHint,
      targetRequirementMet,
      breakProgress: this.breakProgress,
      breakStage: this.breakStage,
      heldToolStatus,
      cameraMode: this.cameraMode,
      isDead: this.isDead,
      creatureCount: this.creatures.length,
      attackCooldownPct:
        this.attackCooldownMax > 0
          ? Math.max(0, Math.min(1, this.attackCooldownTimer / this.attackCooldownMax))
          : 0,
      bowCharge: this.isDrawingBow ? this.bowCharge : 0,
      isBowEquipped: heldDef?.toolKind === 'bow',
      hurtFlash: this.hurtAnimTimer > 0 ? Math.min(1, this.hurtAnimTimer / 0.3) : 0,
      targetCreatureName: this.targetCreature
        ? `${this.targetCreature.kind} (${Math.ceil(this.targetCreature.hp)}/${this.targetCreature.maxHp})`
        : null,
      fps: this.currentFps,
      avgFps: this.avgFps,
      frameMs: Math.round(this.lastFrameMs * 10) / 10,
      activeChunks: this.chunks.size,
      crouching: this.crouch,
      sprinting: this.sprint,
      inWater: inWaterHud,
      oxygen: Math.ceil(this.oxygen),
      maxOxygen: this.maxOxygen,
      potionEffects: this.potionEffects.map((e) => ({ ...e })),
    });
  }

  public dispose() {
    this.disposed = true;
    cancelAnimationFrame(this.rafId);
    window.removeEventListener('resize', this.handleResize);
    window.removeEventListener('orientationchange', this.handleOrientationResize);
    this.resizeObserver?.disconnect();
    this.resizeObserver = null;

    for (const ch of this.chunks.values()) {
      ch.opaqueMesh?.geometry.dispose();
      ch.cutoutMesh?.geometry.dispose();
      ch.glassMesh?.geometry.dispose();
      ch.waterMesh?.geometry.dispose();
      ch.lavaMesh?.geometry.dispose();
    }
    this.chunks.clear();
    this.dirtyChunkQueue.length = 0;
    this.dirtyChunkSet.clear();

    for (const m of this.creatureMeshes.values()) disposeObject3D(m);
    for (const m of this.minecartMeshes.values()) disposeObject3D(m);
    for (const entry of this.remotePlayers.values()) disposeObject3D(entry.mesh);
    for (const pr of this.projectiles) disposeObject3D(pr.mesh);
    for (const d of this.drops) disposeObject3D(d.mesh);
    this.drops.length = 0;
    for (const pop of this.damagePopups) {
      pop.sprite.material.map?.dispose();
      pop.sprite.material.dispose();
    }
    if (this.slashArcMesh) {
      this.slashArcMesh.geometry.dispose();
      (this.slashArcMesh.material as THREE.Material).dispose();
    }
    disposeObject3D(this.localAvatar);

    this.particlePoolGeo.dispose();
    this.particlePoolMat.dispose();
    this.dropGeo.dispose();
    for (const dm of this.dropMatCache.values()) dm.dispose();
    this.dropMatCache.clear();

    this.opaqueMat.dispose();
    this.cutoutMat.dispose();
    this.glassMat.dispose();
    this.waterMat.dispose();
    this.lavaMat.dispose();
    this.envRT.dispose();
    this.pmremGenerator.dispose();
    this.renderer.dispose();
    if (this.renderer.domElement.parentNode === this.container) {
      this.container.removeChild(this.renderer.domElement);
    }
  }
}
