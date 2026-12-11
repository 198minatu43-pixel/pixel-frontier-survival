import { User } from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  onSnapshot,
  orderBy,
  query,
  runTransaction,
  serverTimestamp,
  setDoc,
  Timestamp,
  Unsubscribe,
  updateDoc,
  where,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../firebase';
import { HOME_SLOTS, SELL_BONUS_CANDIDATES, TILE_SIZE } from './constants';
import { makeUid } from './engine';
import {
  AnimalEntity,
  ChatMessage,
  DefenseStructure,
  Direction,
  ItemId,
  PublicRoomInfo,
  RemotePlayer,
  SceneMode,
  TilePlot,
  ToolId,
} from './types';
import { getSafePlotSpawnPosition, VILLAGE_GROUND_Y } from './voxel/terrain';
import {
  BlockId,
  GameMode,
  ItemKey,
  MinecartEntity,
  PlayerSkinId,
  RemotePlayer3D,
  WeatherMode,
} from './voxel/types3d';

const SCARF_COLORS = ['#38bdf8', '#a855f7', '#fb923c', '#10b981', '#f472b6', '#eab308'];
const ROOM_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

function sanitizeName(raw: string): string {
  const clean = raw.replace(/[<>]/g, '').trim().slice(0, 24);
  return clean || 'Traveler';
}

export function normalizeRoomCode(raw: string): string {
  return raw.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6);
}

export function encodeBlockEditId(x: number, y: number, z: number): string {
  const sx = x >= 0 ? `p${x}` : `m${Math.abs(x)}`;
  const sz = z >= 0 ? `p${z}` : `m${Math.abs(z)}`;
  return `b_${sx}_${y}_${sz}`.slice(0, 64);
}

function generateCandidateCode(): string {
  let code = '';
  for (let i = 0; i < 6; i++) {
    code += ROOM_CHARS[Math.floor(Math.random() * ROOM_CHARS.length)];
  }
  return code;
}

export interface RoomBootstrapData {
  roomCode: string;
  hostUid: string;
  hostName: string;
  isPublic: boolean;
  difficulty: 'cozy' | 'survival' | 'hardcore';
  mode: GameMode;
  seed: number;
  weather: WeatherMode;
  day: number;
  timeOfDay: number;
  dailyHotItem: ItemId;
  homeSlot: number;
  scarfColor: string;
  players: RemotePlayer[];
  players3d: RemotePlayer3D[];
  blockEdits: Record<string, BlockId>;
  minecarts: MinecartEntity[];
  plots: Record<string, TilePlot>;
  defenses: DefenseStructure[];
  resources: { id: string; hp: number; respawnUntilMs: number }[];
  animals: Partial<AnimalEntity>[];
  chat: ChatMessage[];
}

export interface RoomDocMeta {
  code: string;
  hostUid: string;
  hostName: string;
  isPublic: boolean;
  difficulty: 'cozy' | 'survival' | 'hardcore';
  day: number;
  timeOfDay: number;
  dailyHotItem: string;
  playerCount: number;
}

export async function fetchPublicFirestoreRooms(): Promise<PublicRoomInfo[]> {
  const q = query(collection(db, 'rooms'), where('isPublic', '==', true), limit(20));
  try {
    const snap = await getDocs(q);
    const list: PublicRoomInfo[] = [];
    snap.forEach((docSnap) => {
      const d = docSnap.data();
      if (typeof d.code !== 'string') return;
      list.push({
        code: d.code,
        hostName: typeof d.hostName === 'string' ? d.hostName : 'Host',
        playerCount: typeof d.playerCount === 'number' ? d.playerCount : 1,
        day: typeof d.day === 'number' ? d.day : 1,
        difficulty: typeof d.difficulty === 'string' ? d.difficulty : 'survival',
      });
    });
    return list.sort((a, b) => b.playerCount - a.playerCount);
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'rooms');
  }
}

export async function createFirestoreRoom(
  user: User,
  playerName: string,
  isPublic: boolean,
  difficulty: 'cozy' | 'survival' | 'hardcore',
  mode: GameMode = 'survival',
  skinId: PlayerSkinId = 'ranger',
  seedInput?: number
): Promise<RoomBootstrapData> {
  if (!user.emailVerified) {
    throw new Error('Google account email verification is required for online multiplayer.');
  }

  let roomCode = '';
  for (let attempt = 0; attempt < 8; attempt++) {
    const candidate = generateCandidateCode();
    const candidateRef = doc(db, 'rooms', candidate);
    try {
      const existing = await getDoc(candidateRef);
      if (!existing.exists()) {
        roomCode = candidate;
        break;
      }
    } catch (err) {
      handleFirestoreError(err, OperationType.GET, `rooms/${candidate}`);
    }
  }

  if (!roomCode) {
    throw new Error('Could not reserve a unique room code. Please try again.');
  }

  const cleanName = sanitizeName(playerName);
  const dailyHotItem = SELL_BONUS_CANDIDATES[0];
  const seed =
    typeof seedInput === 'number' && !Number.isNaN(seedInput)
      ? Math.floor(Math.abs(seedInput)) % 999999
      : Math.floor(100000 + Math.random() * 899999);
  const roomRef = doc(db, 'rooms', roomCode);

  try {
    await setDoc(roomRef, {
      code: roomCode,
      hostUid: user.uid,
      hostName: cleanName,
      isPublic,
      difficulty,
      mode,
      seed,
      weather: 'clear',
      day: 1,
      timeOfDay: 0.22,
      dailyHotItem,
      playerCount: 1,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, `rooms/${roomCode}`);
  }

  const safeSpawn = getSafePlotSpawnPosition(0);
  const spawnX = safeSpawn.x;
  const spawnY = safeSpawn.y;
  const spawnZ = safeSpawn.z;
  const scarfColor = SCARF_COLORS[0];

  const playerPath = `rooms/${roomCode}/players/${user.uid}`;
  try {
    await setDoc(doc(db, 'rooms', roomCode, 'players', user.uid), {
      uid: user.uid,
      name: cleanName,
      homeSlot: 0,
      scarfColor,
      x: spawnX,
      y: spawnY,
      z: spawnZ,
      yaw: 0,
      skinId,
      ridingCartId: null,
      dir: 'down',
      isMoving: false,
      actionTool: null,
      swordTier: 1,
      buffTimer: 0,
      sceneMode: 'overworld',
      online: true,
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, playerPath);
  }

  const welcomeMsgId = makeUid('msg');
  try {
    await setDoc(doc(db, 'rooms', roomCode, 'chat', welcomeMsgId), {
      senderUid: user.uid,
      senderName: 'System',
      text: `${cleanName} opened 3D World Room ${roomCode}. Invite friends with the code!`,
      system: true,
      createdAt: serverTimestamp(),
    });
  } catch {
    // Non-fatal welcome message error
  }

  return {
    roomCode,
    hostUid: user.uid,
    hostName: cleanName,
    isPublic,
    difficulty,
    mode,
    seed,
    weather: 'clear',
    day: 1,
    timeOfDay: 0.22,
    dailyHotItem,
    homeSlot: 0,
    scarfColor,
    players: [],
    players3d: [],
    blockEdits: {},
    minecarts: [],
    plots: {},
    defenses: [],
    resources: [],
    animals: [],
    chat: [
      {
        id: welcomeMsgId,
        sender: 'System',
        text: `${cleanName} opened 3D World Room ${roomCode}. Invite friends with the code!`,
        timestamp: Date.now(),
        system: true,
      },
    ],
  };
}

export async function joinFirestoreRoom(
  rawCode: string,
  user: User,
  playerName: string,
  skinId: PlayerSkinId = 'ranger'
): Promise<RoomBootstrapData> {
  if (!user.emailVerified) {
    throw new Error('Please sign in with a verified Google account to join multiplayer.');
  }

  const roomCode = normalizeRoomCode(rawCode);
  if (roomCode.length !== 6) {
    throw new Error('Failed to join: Enter a valid 6-character Room Code.');
  }

  const roomRef = doc(db, 'rooms', roomCode);
  let roomSnap;
  try {
    roomSnap = await getDoc(roomRef);
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, `rooms/${roomCode}`);
  }

  if (!roomSnap.exists()) {
    throw new Error(`Failed to join: Room "${roomCode}" not found or unavailable.`);
  }

  const roomData = roomSnap.data();
  const cleanName = sanitizeName(playerName);

  // Inspect existing players to assign a distinct side-by-side Home Plot
  let playerDocsSnap;
  try {
    playerDocsSnap = await getDocs(query(collection(db, 'rooms', roomCode, 'players'), limit(16)));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, `rooms/${roomCode}/players`);
  }

  let assignedSlot = -1;
  const usedSlots = new Set<number>();
  const existingRemote: RemotePlayer[] = [];
  const existingRemote3d: RemotePlayer3D[] = [];
  let onlineCount = 0;

  playerDocsSnap.forEach((pSnap) => {
    const d = pSnap.data();
    const s = typeof d.homeSlot === 'number' ? d.homeSlot : 0;
    if (d.uid === user.uid) {
      assignedSlot = s;
    } else {
      usedSlots.add(s);
      if (d.online !== false) {
        onlineCount++;
        existingRemote.push(docToRemotePlayer(d));
        existingRemote3d.push(docToRemotePlayer3D(d));
      }
    }
  });

  if (assignedSlot < 0) {
    for (let i = 0; i < 16; i++) {
      if (!usedSlots.has(i)) {
        assignedSlot = i;
        break;
      }
    }
    if (assignedSlot < 0) assignedSlot = existingRemote.length % 16;
  }

  const baseSpawn = getSafePlotSpawnPosition(assignedSlot);
  const lateralOffset = assignedSlot >= 4 ? ((assignedSlot >> 2) % 3 - 1) * 1.1 : 0;
  const spawnX = baseSpawn.x + lateralOffset;
  const spawnY = baseSpawn.y;
  const spawnZ = baseSpawn.z;
  const scarfColor = SCARF_COLORS[assignedSlot % SCARF_COLORS.length];

  try {
    await setDoc(doc(db, 'rooms', roomCode, 'players', user.uid), {
      uid: user.uid,
      name: cleanName,
      homeSlot: assignedSlot,
      scarfColor,
      x: spawnX,
      y: spawnY,
      z: spawnZ,
      yaw: 0,
      skinId,
      ridingCartId: null,
      dir: 'down',
      isMoving: false,
      actionTool: null,
      swordTier: 1,
      buffTimer: 0,
      sceneMode: 'overworld',
      online: true,
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `rooms/${roomCode}/players/${user.uid}`);
  }

  try {
    await updateDoc(roomRef, {
      playerCount: Math.min(32, onlineCount + 1),
      updatedAt: serverTimestamp(),
    });
  } catch {
    // Non-fatal playerCount update
  }

  const [plotsSnap, defensesSnap, resourcesSnap, animalsSnap, chatSnap, blockEditsSnap, minecartsSnap] =
    await Promise.all([
      getDocs(query(collection(db, 'rooms', roomCode, 'plots'), limit(250))),
      getDocs(query(collection(db, 'rooms', roomCode, 'defenses'), limit(150))),
      getDocs(query(collection(db, 'rooms', roomCode, 'resources'), limit(200))),
      getDocs(query(collection(db, 'rooms', roomCode, 'animals'), limit(32))),
      getDocs(query(collection(db, 'rooms', roomCode, 'chat'), orderBy('createdAt', 'desc'), limit(25))),
      getDocs(query(collection(db, 'rooms', roomCode, 'blockEdits'), limit(400))),
      getDocs(query(collection(db, 'rooms', roomCode, 'minecarts'), limit(24))),
    ]);

  const plots: Record<string, TilePlot> = {};
  plotsSnap.forEach((s) => {
    const p = docToTilePlot(s.data());
    if (p) plots[`${p.tx},${p.ty}`] = p;
  });

  const blockEdits: Record<string, BlockId> = {};
  blockEditsSnap.forEach((s) => {
    const b = s.data();
    if (typeof b.x === 'number' && typeof b.y === 'number' && typeof b.z === 'number' && typeof b.blockId === 'number') {
      blockEdits[`${b.x},${b.y},${b.z}`] = b.blockId as BlockId;
    }
  });

  const minecarts: MinecartEntity[] = [];
  minecartsSnap.forEach((s) => {
    const m = docToMinecart(s.data());
    if (m) minecarts.push(m);
  });

  const defenses: DefenseStructure[] = [];
  defensesSnap.forEach((s) => {
    const d = docToDefense(s.data());
    if (d) defenses.push(d);
  });

  const resources: { id: string; hp: number; respawnUntilMs: number }[] = [];
  resourcesSnap.forEach((s) => {
    const r = s.data();
    if (typeof r.id === 'string' && typeof r.hp === 'number') {
      resources.push({
        id: r.id,
        hp: r.hp,
        respawnUntilMs: typeof r.respawnUntilMs === 'number' ? r.respawnUntilMs : 0,
      });
    }
  });

  const animals: Partial<AnimalEntity>[] = [];
  animalsSnap.forEach((s) => {
    const a = s.data();
    if (typeof a.id === 'string') {
      animals.push({
        id: a.id,
        type: a.type,
        name: a.name,
        x: a.x,
        y: a.y,
        hunger: a.hunger,
        produceProgress: a.produceProgress,
        hasProduce: a.hasProduce,
      });
    }
  });

  const chat: ChatMessage[] = [];
  chatSnap.forEach((s) => {
    const c = s.data();
    chat.push({
      id: s.id,
      sender: typeof c.senderName === 'string' ? c.senderName : 'Traveler',
      text: typeof c.text === 'string' ? c.text : '',
      timestamp: c.createdAt instanceof Timestamp ? c.createdAt.toMillis() : Date.now(),
      system: Boolean(c.system),
    });
  });
  chat.reverse();

  // Send system join notice
  const joinMsgId = makeUid('msg');
  try {
    await setDoc(doc(db, 'rooms', roomCode, 'chat', joinMsgId), {
      senderUid: user.uid,
      senderName: 'System',
      text: `${cleanName} joined Plot #${assignedSlot + 1}!`,
      system: true,
      createdAt: serverTimestamp(),
    });
  } catch {
    // Non-fatal
  }

  return {
    roomCode,
    hostUid: roomData.hostUid,
    hostName: roomData.hostName,
    isPublic: Boolean(roomData.isPublic),
    difficulty: (roomData.difficulty || 'survival') as 'cozy' | 'survival' | 'hardcore',
    mode: (roomData.mode || 'survival') as GameMode,
    seed: typeof roomData.seed === 'number' ? roomData.seed : 424242,
    weather: (roomData.weather || 'clear') as WeatherMode,
    day: typeof roomData.day === 'number' ? roomData.day : 1,
    timeOfDay: typeof roomData.timeOfDay === 'number' ? roomData.timeOfDay : 0.22,
    dailyHotItem: (roomData.dailyHotItem || SELL_BONUS_CANDIDATES[0]) as ItemId,
    homeSlot: assignedSlot,
    scarfColor,
    players: existingRemote,
    players3d: existingRemote3d,
    blockEdits,
    minecarts,
    plots,
    defenses,
    resources,
    animals,
    chat,
  };
}

function docToRemotePlayer(d: Record<string, unknown>): RemotePlayer {
  return {
    id: String(d.uid || ''),
    name: String(d.name || 'Friend'),
    x: Number(d.x || 0),
    y: Number(d.y || 0),
    dir: (d.dir as Direction) || 'down',
    isMoving: Boolean(d.isMoving),
    animTime: 0,
    actionTool: (d.actionTool as ToolId | null) || null,
    actionTimer: d.actionTool ? 0.18 : 0,
    swordTier: Number(d.swordTier || 1),
    buffTimer: Number(d.buffTimer || 0),
    scarfColor: String(d.scarfColor || '#38bdf8'),
    homeSlot: Number(d.homeSlot || 0),
    sceneMode: (d.sceneMode as SceneMode) || 'overworld',
  };
}

function docToRemotePlayer3D(d: Record<string, unknown>): RemotePlayer3D {
  return {
    uid: String(d.uid || ''),
    name: String(d.name || 'Friend'),
    skinId: (d.skinId as PlayerSkinId) || 'ranger',
    homeSlot: Number(d.homeSlot || 0),
    x: Number(d.x || 0),
    y: Number(d.y || VILLAGE_GROUND_Y + 1),
    z: Number(d.z || 0),
    yaw: Number(d.yaw || 0),
    isMoving: Boolean(d.isMoving),
    ridingCartId: typeof d.ridingCartId === 'string' ? d.ridingCartId : null,
    heldItem: typeof d.actionTool === 'string' && d.actionTool ? (d.actionTool as ItemKey) : null,
    animTime: 0,
  };
}

function docToMinecart(d: Record<string, unknown>): MinecartEntity | null {
  if (typeof d.id !== 'string') return null;
  return {
    id: d.id,
    x: Number(d.x || 0),
    y: Number(d.y || VILLAGE_GROUND_Y + 1),
    z: Number(d.z || 0),
    vx: Number(d.vx || 0),
    vz: Number(d.vz || 0),
    yaw: Number(d.yaw || 0),
    riderUid: typeof d.riderUid === 'string' ? d.riderUid : null,
    active: true,
  };
}

function docToTilePlot(d: Record<string, unknown>): TilePlot | null {
  if (typeof d.tx !== 'number' || typeof d.ty !== 'number') return null;
  return {
    tx: d.tx,
    ty: d.ty,
    tilled: Boolean(d.tilled),
    watered: Boolean(d.watered),
    cropId: (d.cropId as TilePlot['cropId']) || null,
    growth: Number(d.growth || 0),
    damagedFlash: 0,
  };
}

function docToDefense(d: Record<string, unknown>): DefenseStructure | null {
  if (typeof d.id !== 'string' || typeof d.type !== 'string') return null;
  return {
    id: d.id,
    type: d.type as DefenseStructure['type'],
    tx: Number(d.tx || 0),
    ty: Number(d.ty || 0),
    x: Number(d.x || 0),
    y: Number(d.y || 0),
    hp: Number(d.hp || 100),
    maxHp: Number(d.maxHp || 100),
    cooldown: 0,
    hitFlash: 0,
  };
}

export interface RoomSessionHandlers {
  is3d?: boolean;
  onRoomClock?: (day: number, timeOfDay: number, dailyHotItem: ItemId) => void;
  onRoomClock3D?: (day: number, timeOfDay: number, weather: WeatherMode) => void;
  onPlayersChange?: (players: RemotePlayer[]) => void;
  onPlayers3DChange?: (players: RemotePlayer3D[]) => void;
  onBlockEdit?: (x: number, y: number, z: number, blockId: BlockId) => void;
  onMinecartUpdate?: (cart: MinecartEntity) => void;
  onPlotsChange?: (plots: TilePlot[]) => void;
  onDefensesChange?: (defenses: DefenseStructure[]) => void;
  onResourceUpdate?: (res: { id: string; hp: number; respawnUntilMs: number }) => void;
  onAnimalUpdate?: (ani: Partial<AnimalEntity> & { id: string }) => void;
  onChatMessages: (messages: ChatMessage[]) => void;
}

export class FirestoreRoomSession {
  readonly roomCode: string;
  readonly uid: string;
  readonly isHost: boolean;
  readonly homeSlot: number;
  readonly scarfColor: string;
  private playerName: string;
  private unsubs: Unsubscribe[] = [];
  private lastMoveSyncMs = 0;
  private lastMinecartSyncMs = 0;
  private lastSentState = {
    x: -1,
    y: -1,
    dir: 'down' as Direction,
    isMoving: false,
    sceneMode: 'overworld' as SceneMode,
    swordTier: 1,
  };
  private lastSent3D = {
    x: 999999,
    y: 999999,
    z: 999999,
    yaw: 0,
    skinId: 'ranger' as PlayerSkinId,
    isMoving: false,
    ridingCartId: null as string | null,
    heldItem: null as ItemKey | null,
  };
  private lastClockSyncMs = 0;
  private closed = false;

  constructor(
    bootstrap: RoomBootstrapData,
    uid: string,
    playerName: string,
    handlers: RoomSessionHandlers
  ) {
    this.roomCode = bootstrap.roomCode;
    this.uid = uid;
    this.isHost = bootstrap.hostUid === uid;
    this.homeSlot = bootstrap.homeSlot;
    this.scarfColor = bootstrap.scarfColor;
    this.playerName = sanitizeName(playerName);

    this.unsubs.push(
      onSnapshot(
        doc(db, 'rooms', this.roomCode),
        (snap) => {
          if (!snap.exists()) return;
          const d = snap.data();
          if (typeof d.day === 'number' && typeof d.timeOfDay === 'number') {
            handlers.onRoomClock?.(
              d.day,
              d.timeOfDay,
              (d.dailyHotItem || SELL_BONUS_CANDIDATES[0]) as ItemId
            );
            handlers.onRoomClock3D?.(
              d.day,
              d.timeOfDay,
              (d.weather || 'clear') as WeatherMode
            );
          }
        },
        (err) => {
          try {
            handleFirestoreError(err, OperationType.GET, `rooms/${this.roomCode}`);
          } catch {
            // Logged structured error
          }
        }
      )
    );

    this.unsubs.push(
      onSnapshot(
        query(collection(db, 'rooms', this.roomCode, 'players'), limit(16)),
        (snap) => {
          const list: RemotePlayer[] = [];
          const list3d: RemotePlayer3D[] = [];
          snap.forEach((docSnap) => {
            const d = docSnap.data();
            if (d.uid === this.uid || d.online === false) return;
            list.push(docToRemotePlayer(d));
            list3d.push(docToRemotePlayer3D(d));
          });
          handlers.onPlayersChange?.(list);
          handlers.onPlayers3DChange?.(list3d);
        },
        (err) => {
          try {
            handleFirestoreError(err, OperationType.LIST, `rooms/${this.roomCode}/players`);
          } catch {
            // Logged structured error
          }
        }
      )
    );

    if (handlers.is3d) {
      this.unsubs.push(
        onSnapshot(
          query(collection(db, 'rooms', this.roomCode, 'blockEdits'), limit(400)),
          (snap) => {
            snap.docChanges().forEach((chg) => {
              if (chg.type === 'added' || chg.type === 'modified') {
                const b = chg.doc.data();
                if (
                  b.updatedBy !== this.uid &&
                  typeof b.x === 'number' &&
                  typeof b.y === 'number' &&
                  typeof b.z === 'number' &&
                  typeof b.blockId === 'number'
                ) {
                  handlers.onBlockEdit?.(b.x, b.y, b.z, b.blockId as BlockId);
                }
              }
            });
          },
          (err) => {
            try {
              handleFirestoreError(err, OperationType.LIST, `rooms/${this.roomCode}/blockEdits`);
            } catch {
              // Logged structured error
            }
          }
        )
      );

      this.unsubs.push(
        onSnapshot(
          query(collection(db, 'rooms', this.roomCode, 'minecarts'), limit(24)),
          (snap) => {
            snap.docChanges().forEach((chg) => {
              if (chg.type === 'added' || chg.type === 'modified') {
                const m = chg.doc.data();
                if (m.updatedBy !== this.uid) {
                  const cart = docToMinecart(m);
                  if (cart) handlers.onMinecartUpdate?.(cart);
                }
              }
            });
          },
          (err) => {
            try {
              handleFirestoreError(err, OperationType.LIST, `rooms/${this.roomCode}/minecarts`);
            } catch {
              // Logged structured error
            }
          }
        )
      );
    } else {
      this.unsubs.push(
        onSnapshot(
          query(collection(db, 'rooms', this.roomCode, 'plots'), limit(250)),
          (snap) => {
            const list: TilePlot[] = [];
            snap.forEach((docSnap) => {
              const p = docToTilePlot(docSnap.data());
              if (p) list.push(p);
            });
            handlers.onPlotsChange?.(list);
          },
          (err) => {
            try {
              handleFirestoreError(err, OperationType.LIST, `rooms/${this.roomCode}/plots`);
            } catch {
              // Logged structured error
            }
          }
        )
      );

      this.unsubs.push(
        onSnapshot(
          query(collection(db, 'rooms', this.roomCode, 'defenses'), limit(150)),
          (snap) => {
            const list: DefenseStructure[] = [];
            snap.forEach((docSnap) => {
              const d = docToDefense(docSnap.data());
              if (d) list.push(d);
            });
            handlers.onDefensesChange?.(list);
          },
          (err) => {
            try {
              handleFirestoreError(err, OperationType.LIST, `rooms/${this.roomCode}/defenses`);
            } catch {
              // Logged structured error
            }
          }
        )
      );

      this.unsubs.push(
        onSnapshot(
          query(collection(db, 'rooms', this.roomCode, 'resources'), limit(200)),
          (snap) => {
            snap.docChanges().forEach((chg) => {
              if (chg.type === 'added' || chg.type === 'modified') {
                const d = chg.doc.data();
                if (typeof d.id === 'string' && typeof d.hp === 'number') {
                  handlers.onResourceUpdate?.({
                    id: d.id,
                    hp: d.hp,
                    respawnUntilMs: typeof d.respawnUntilMs === 'number' ? d.respawnUntilMs : 0,
                  });
                }
              }
            });
          },
          (err) => {
            try {
              handleFirestoreError(err, OperationType.LIST, `rooms/${this.roomCode}/resources`);
            } catch {
              // Logged structured error
            }
          }
        )
      );

      this.unsubs.push(
        onSnapshot(
          query(collection(db, 'rooms', this.roomCode, 'animals'), limit(32)),
          (snap) => {
            snap.docChanges().forEach((chg) => {
              if (chg.type === 'added' || chg.type === 'modified') {
                const a = chg.doc.data();
                if (typeof a.id === 'string') {
                  handlers.onAnimalUpdate?.({
                    id: a.id,
                    type: a.type,
                    name: a.name,
                    x: a.x,
                    y: a.y,
                    hunger: a.hunger,
                    produceProgress: a.produceProgress,
                    hasProduce: a.hasProduce,
                  });
                }
              }
            });
          },
          (err) => {
            try {
              handleFirestoreError(err, OperationType.LIST, `rooms/${this.roomCode}/animals`);
            } catch {
              // Logged structured error
            }
          }
        )
      );
    }

    this.unsubs.push(
      onSnapshot(
        query(collection(db, 'rooms', this.roomCode, 'chat'), orderBy('createdAt', 'desc'), limit(25)),
        (snap) => {
          const list: ChatMessage[] = [];
          snap.forEach((docSnap) => {
            const c = docSnap.data();
            list.push({
              id: docSnap.id,
              sender: typeof c.senderName === 'string' ? c.senderName : 'Traveler',
              text: typeof c.text === 'string' ? c.text : '',
              timestamp: c.createdAt instanceof Timestamp ? c.createdAt.toMillis() : Date.now(),
              system: Boolean(c.system),
            });
          });
          list.reverse();
          handlers.onChatMessages(list);
        },
        (err) => {
          try {
            handleFirestoreError(err, OperationType.LIST, `rooms/${this.roomCode}/chat`);
          } catch {
            // Logged structured error
          }
        }
      )
    );
  }

  updatePlayerName(name: string) {
    this.playerName = sanitizeName(name);
  }

  // Quota-efficient debounced 3D player movement sync (>= 450ms, skips idle unchanged ticks)
  syncPlayerPosition3D(state: {
    x: number;
    y: number;
    z: number;
    yaw: number;
    skinId: PlayerSkinId;
    isMoving: boolean;
    ridingCartId: string | null;
    heldItem?: ItemKey | null;
  }) {
    if (this.closed) return;
    const now = Date.now();
    if (now - this.lastMoveSyncMs < 450) return;

    const nextHeld = state.heldItem ?? null;
    const moved =
      Math.hypot(state.x - this.lastSent3D.x, state.y - this.lastSent3D.y, state.z - this.lastSent3D.z) > 0.2;
    const stateChanged =
      moved ||
      Math.abs(state.yaw - this.lastSent3D.yaw) > 0.12 ||
      state.skinId !== this.lastSent3D.skinId ||
      state.isMoving !== this.lastSent3D.isMoving ||
      state.ridingCartId !== this.lastSent3D.ridingCartId ||
      nextHeld !== this.lastSent3D.heldItem;

    if (!stateChanged) return;

    this.lastMoveSyncMs = now;
    this.lastSent3D = { ...state, heldItem: nextHeld };

    const ref = doc(db, 'rooms', this.roomCode, 'players', this.uid);
    setDoc(ref, {
      uid: this.uid,
      name: this.playerName,
      homeSlot: this.homeSlot,
      scarfColor: this.scarfColor,
      x: Math.max(-50000, Math.min(50000, Number(state.x.toFixed(2)))),
      y: Math.max(-64, Math.min(5000, Number(state.y.toFixed(2)))),
      z: Math.max(-50000, Math.min(50000, Number(state.z.toFixed(2)))),
      yaw: Math.max(-100, Math.min(100, Number(state.yaw.toFixed(2)))),
      skinId: state.skinId,
      ridingCartId: state.ridingCartId ? state.ridingCartId.slice(0, 64) : null,
      dir: 'down',
      isMoving: state.isMoving,
      actionTool: nextHeld ? String(nextHeld).slice(0, 24) : null,
      swordTier: 1,
      buffTimer: 0,
      sceneMode: 'overworld',
      online: true,
      updatedAt: serverTimestamp(),
    }).catch(() => {
      // Ignore transient network drops
    });
  }

  syncBlockEdit(x: number, y: number, z: number, blockId: BlockId) {
    if (this.closed) return;
    const id = encodeBlockEditId(x, y, z);
    setDoc(doc(db, 'rooms', this.roomCode, 'blockEdits', id), {
      id,
      x: Math.max(-50000, Math.min(50000, Math.round(x))),
      y: Math.max(-64, Math.min(256, Math.round(y))),
      z: Math.max(-50000, Math.min(50000, Math.round(z))),
      blockId: Math.max(0, Math.min(255, Math.round(blockId))),
      updatedBy: this.uid,
      updatedAt: serverTimestamp(),
    }).catch((err) => {
      try {
        handleFirestoreError(err, OperationType.WRITE, `rooms/${this.roomCode}/blockEdits/${id}`);
      } catch {
        // Logged structured error
      }
    });
  }

  // Atomic block break claim so simultaneous mining cannot duplicate drops across players
  async claimBlockBreak3D(x: number, y: number, z: number): Promise<boolean> {
    if (this.closed) return false;
    const id = encodeBlockEditId(x, y, z);
    const ref = doc(db, 'rooms', this.roomCode, 'blockEdits', id);
    try {
      const won = await runTransaction(db, async (tx) => {
        const existing = await tx.get(ref);
        if (existing.exists() && existing.data()?.blockId === BlockId.AIR) {
          return false;
        }
        tx.set(ref, {
          id,
          x: Math.max(-50000, Math.min(50000, Math.round(x))),
          y: Math.max(-64, Math.min(256, Math.round(y))),
          z: Math.max(-50000, Math.min(50000, Math.round(z))),
          blockId: BlockId.AIR,
          updatedBy: this.uid,
          updatedAt: serverTimestamp(),
        });
        return true;
      });
      return won;
    } catch {
      // Fallback: sync normally if offline/transient glitch
      this.syncBlockEdit(x, y, z, BlockId.AIR);
      return true;
    }
  }

  syncMinecart(cart: MinecartEntity) {
    if (this.closed) return;
    const now = Date.now();
    if (now - this.lastMinecartSyncMs < 400 && cart.riderUid !== null) return;
    this.lastMinecartSyncMs = now;
    const id = cart.id.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 64) || 'cart_1';
    setDoc(doc(db, 'rooms', this.roomCode, 'minecarts', id), {
      id,
      x: Math.max(-50000, Math.min(50000, Number(cart.x.toFixed(2)))),
      y: Math.max(-64, Math.min(256, Number(cart.y.toFixed(2)))),
      z: Math.max(-50000, Math.min(50000, Number(cart.z.toFixed(2)))),
      vx: Math.max(-100, Math.min(100, Number(cart.vx.toFixed(2)))),
      vz: Math.max(-100, Math.min(100, Number(cart.vz.toFixed(2)))),
      yaw: Math.max(-100, Math.min(100, Number(cart.yaw.toFixed(2)))),
      riderUid: cart.riderUid ? this.uid : null,
      updatedBy: this.uid,
      updatedAt: serverTimestamp(),
    }).catch(() => {
      // Ignore transient minecart sync errors
    });
  }

  syncHostClock3D(day: number, timeOfDay: number, weather: WeatherMode) {
    if (this.closed || !this.isHost) return;
    const now = Date.now();
    if (now - this.lastClockSyncMs < 6000) return;
    this.lastClockSyncMs = now;
    updateDoc(doc(db, 'rooms', this.roomCode), {
      day: Math.max(1, Math.round(day)),
      timeOfDay: Math.max(0, Math.min(1, Number(timeOfDay.toFixed(3)))),
      weather,
      updatedAt: serverTimestamp(),
    }).catch(() => {
      // Ignore transient clock sync failures
    });
  }

  // Quota-efficient debounced player movement sync (>= 1000ms, skips idle unchanged ticks)
  syncPlayerPosition(state: {
    x: number;
    y: number;
    dir: Direction;
    isMoving: boolean;
    actionTool: ToolId | null;
    swordTier: number;
    buffTimer: number;
    sceneMode: SceneMode;
  }) {
    if (this.closed) return;
    const now = Date.now();
    if (now - this.lastMoveSyncMs < 1000) return;

    const moved = Math.hypot(state.x - this.lastSentState.x, state.y - this.lastSentState.y) > 4;
    const stateChanged =
      moved ||
      state.dir !== this.lastSentState.dir ||
      state.sceneMode !== this.lastSentState.sceneMode ||
      state.swordTier !== this.lastSentState.swordTier ||
      state.isMoving !== this.lastSentState.isMoving;

    if (!stateChanged) return;

    this.lastMoveSyncMs = now;
    this.lastSentState = {
      x: state.x,
      y: state.y,
      dir: state.dir,
      isMoving: state.isMoving,
      sceneMode: state.sceneMode,
      swordTier: state.swordTier,
    };

    const ref = doc(db, 'rooms', this.roomCode, 'players', this.uid);
    setDoc(ref, {
      uid: this.uid,
      name: this.playerName,
      homeSlot: this.homeSlot,
      scarfColor: this.scarfColor,
      x: Math.max(0, Math.min(5000, Math.round(state.x))),
      y: Math.max(0, Math.min(5000, Math.round(state.y))),
      dir: state.dir,
      isMoving: state.isMoving,
      actionTool: state.actionTool ? String(state.actionTool).slice(0, 24) : null,
      swordTier: Math.max(1, Math.min(5, Math.round(state.swordTier))),
      buffTimer: Math.max(0, Math.min(120, Math.round(state.buffTimer))),
      sceneMode: state.sceneMode,
      online: true,
      updatedAt: serverTimestamp(),
    }).catch(() => {
      // Ignore transient network drops during movement heartbeats
    });
  }

  syncHostClock(day: number, timeOfDay: number, dailyHotItem: ItemId) {
    if (this.closed || !this.isHost) return;
    const now = Date.now();
    if (now - this.lastClockSyncMs < 6000) return;
    this.lastClockSyncMs = now;
    updateDoc(doc(db, 'rooms', this.roomCode), {
      day: Math.max(1, Math.round(day)),
      timeOfDay: Math.max(0, Math.min(1, Number(timeOfDay.toFixed(3)))),
      dailyHotItem,
      updatedAt: serverTimestamp(),
    }).catch(() => {
      // Ignore transient clock sync failures
    });
  }

  syncPlot(plot: TilePlot) {
    if (this.closed) return;
    const plotDocId = `${plot.tx}_${plot.ty}`;
    setDoc(doc(db, 'rooms', this.roomCode, 'plots', plotDocId), {
      tx: plot.tx,
      ty: plot.ty,
      tilled: Boolean(plot.tilled),
      watered: Boolean(plot.watered),
      cropId: plot.cropId || null,
      growth: Math.max(0, Math.min(1, Number(plot.growth.toFixed(3)))),
      updatedBy: this.uid,
      updatedAt: serverTimestamp(),
    }).catch((err) => {
      try {
        handleFirestoreError(err, OperationType.WRITE, `rooms/${this.roomCode}/plots/${plotDocId}`);
      } catch {
        // Logged structured error
      }
    });
  }

  placeDefense(structure: DefenseStructure) {
    if (this.closed) return;
    setDoc(doc(db, 'rooms', this.roomCode, 'defenses', structure.id), {
      id: structure.id,
      type: structure.type,
      tx: structure.tx,
      ty: structure.ty,
      x: Math.round(structure.x),
      y: Math.round(structure.y),
      hp: Math.max(0, Math.round(structure.hp)),
      maxHp: Math.max(1, Math.round(structure.maxHp)),
      placedBy: this.uid,
      updatedAt: serverTimestamp(),
    }).catch((err) => {
      try {
        handleFirestoreError(err, OperationType.WRITE, `rooms/${this.roomCode}/defenses/${structure.id}`);
      } catch {
        // Logged structured error
      }
    });
  }

  removeDefense(defenseId: string) {
    if (this.closed) return;
    deleteDoc(doc(db, 'rooms', this.roomCode, 'defenses', defenseId)).catch(() => {
      // Ignore if already removed by another player
    });
  }

  updateResource(id: string, hp: number, respawnTimer: number) {
    if (this.closed) return;
    const respawnUntilMs = respawnTimer > 0 ? Date.now() + Math.round(respawnTimer * 1000) : 0;
    setDoc(doc(db, 'rooms', this.roomCode, 'resources', id), {
      id,
      hp: Math.max(0, Math.min(100, Math.round(hp))),
      respawnUntilMs,
      updatedBy: this.uid,
      updatedAt: serverTimestamp(),
    }).catch(() => {
      // Ignore transient resource errors
    });
  }

  upsertAnimal(ani: AnimalEntity) {
    if (this.closed) return;
    setDoc(doc(db, 'rooms', this.roomCode, 'animals', ani.id), {
      id: ani.id,
      type: ani.type,
      name: sanitizeName(ani.name),
      x: Math.max(0, Math.min(5000, Math.round(ani.x))),
      y: Math.max(0, Math.min(5000, Math.round(ani.y))),
      hunger: Math.max(0, Math.min(100, Math.round(ani.hunger))),
      produceProgress: Math.max(0, Math.min(1, Number(ani.produceProgress.toFixed(3)))),
      hasProduce: Boolean(ani.hasProduce),
      updatedBy: this.uid,
      updatedAt: serverTimestamp(),
    }).catch(() => {
      // Ignore transient animal sync errors
    });
  }

  sendChat(text: string) {
    if (this.closed) return;
    const clean = text.replace(/[<>]/g, '').trim().slice(0, 140);
    if (!clean) return;
    const msgId = makeUid('msg');
    setDoc(doc(db, 'rooms', this.roomCode, 'chat', msgId), {
      senderUid: this.uid,
      senderName: this.playerName,
      text: clean,
      system: false,
      createdAt: serverTimestamp(),
    }).catch((err) => {
      try {
        handleFirestoreError(err, OperationType.CREATE, `rooms/${this.roomCode}/chat/${msgId}`);
      } catch {
        // Logged structured error
      }
    });
  }

  async leaveRoom() {
    if (this.closed) return;
    this.closed = true;
    for (const unsub of this.unsubs) unsub();
    this.unsubs = [];

    try {
      await updateDoc(doc(db, 'rooms', this.roomCode, 'players', this.uid), {
        online: false,
        updatedAt: serverTimestamp(),
      });
    } catch {
      // Ignore on disconnect
    }

    try {
      const msgId = makeUid('msg');
      await setDoc(doc(db, 'rooms', this.roomCode, 'chat', msgId), {
        senderUid: this.uid,
        senderName: 'System',
        text: `${this.playerName} left the village.`,
        system: true,
        createdAt: serverTimestamp(),
      });
    } catch {
      // Ignore on disconnect
    }
  }
}

export async function submitVoiceReport(
  rawRoomCode: string,
  user: User,
  reportedUid: string,
  reportedName: string,
  reason: string
): Promise<void> {
  if (!user.emailVerified) {
    throw new Error('Verified Google account required to submit a report.');
  }
  const roomCode = normalizeRoomCode(rawRoomCode);
  if (roomCode.length !== 6) {
    throw new Error('Invalid room code.');
  }
  const cleanReportedUid = reportedUid.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 128);
  if (!cleanReportedUid || cleanReportedUid === user.uid) {
    throw new Error('Cannot report yourself.');
  }
  const cleanReportedName = sanitizeName(reportedName);
  const cleanReason =
    reason.replace(/[<>]/g, '').trim().slice(0, 160) || 'Voice chat misconduct';
  const reportId = makeUid('rep').replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 64);

  try {
    await setDoc(doc(db, 'rooms', roomCode, 'voiceReports', reportId), {
      id: reportId,
      roomCode,
      reportedUid: cleanReportedUid,
      reportedName: cleanReportedName,
      reporterUid: user.uid,
      reason: cleanReason,
      createdAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, `rooms/${roomCode}/voiceReports/${reportId}`);
  }
}

