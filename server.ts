import crypto from 'node:crypto';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import express from 'express';
import { WebSocket, WebSocketServer } from 'ws';
import {
  ANIMALS,
  CROPS,
  DAY_CYCLE_SECONDS,
  FARM_BOUNDS,
  getBiomeAt,
  PASTURE_BOUNDS,
  SCARF_PALETTE,
  SELL_BONUS_CANDIDATES,
  TILE_SIZE,
  VILLAGE_CENTER,
  WORLD_COLS,
  WORLD_HEIGHT,
  WORLD_ROWS,
  WORLD_WIDTH,
} from './src/game/constants.ts';
import type {
  AnimalEntity,
  ChatMessage,
  CropId,
  DefenseStructure,
  Direction,
  MonsterEntity,
  MonsterType,
  PublicRoomInfo,
  RemotePlayer,
  TilePlot,
  ToolId,
  WorldResource,
} from './src/game/types.ts';

interface ServerRoom {
  code: string;
  hostName: string;
  isPublic: boolean;
  difficulty: 'cozy' | 'survival' | 'hardcore';
  day: number;
  timeOfDay: number;
  isNight: boolean;
  dailyHotItem: string;
  plots: Record<string, TilePlot>;
  resources: WorldResource[];
  animals: AnimalEntity[];
  defenses: DefenseStructure[];
  monsters: MonsterEntity[];
  spawnTimer: number;
  chat: ChatMessage[];
  clients: Map<string, { ws: WebSocket; player: RemotePlayer }>;
  emptySince: number | null;
}

const PORT = Number(process.env.PORT) || 3000;
const rooms = new Map<string, ServerRoom>();
let serverUid = 1;
const suid = (p: string) => `${p}_${Date.now().toString(36)}_${serverUid++}`;

function sanitizeName(raw: unknown, fallback = 'Traveler'): string {
  if (typeof raw !== 'string') return fallback;
  const clean = raw.replace(/[<>]/g, '').trim().slice(0, 16);
  return clean || fallback;
}

function sanitizeRoomCode(raw: unknown): string {
  if (typeof raw !== 'string') return '';
  return raw.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 8);
}

function generateRoomCode(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let code = '';
  for (let i = 0; i < 6; i++) {
    code += chars[crypto.randomInt(0, chars.length)];
  }
  return rooms.has(code) ? generateRoomCode() : code;
}

function createRoomWorld(code: string, hostName: string, isPublic: boolean, difficulty: 'cozy' | 'survival' | 'hardcore'): ServerRoom {
  const plots: Record<string, TilePlot> = {};
  for (let ty = FARM_BOUNDS.minTy + 1; ty <= FARM_BOUNDS.minTy + 3; ty++) {
    for (let tx = FARM_BOUNDS.minTx + 2; tx <= FARM_BOUNDS.minTx + 6; tx++) {
      let cropId: CropId | null = null;
      let growth = 0;
      if (ty === FARM_BOUNDS.minTy + 1 && tx <= FARM_BOUNDS.minTx + 4) {
        cropId = 'wheat';
        growth = 0.78;
      } else if (ty === FARM_BOUNDS.minTy + 2 && tx <= FARM_BOUNDS.minTx + 3) {
        cropId = 'turnip';
        growth = 0.5;
      } else if (ty === FARM_BOUNDS.minTy + 1 && tx === FARM_BOUNDS.minTx + 5) {
        cropId = 'moonberry';
        growth = 0.4;
      }
      plots[`${tx},${ty}`] = { tx, ty, tilled: true, watered: cropId !== null, cropId, growth, damagedFlash: 0 };
    }
  }

  const animals: AnimalEntity[] = [
    { id: suid('ani'), type: 'cow', name: 'Daisy', x: (PASTURE_BOUNDS.minTx + 2) * TILE_SIZE, y: (PASTURE_BOUNDS.minTy + 3) * TILE_SIZE, vx: 0, vy: 0, dir: 'right', animTimer: 0, state: 'idle', stateTimer: 2, hunger: 80, produceProgress: 1, hasProduce: true, heartTimer: 0, hitFlash: 0 },
    { id: suid('ani'), type: 'goat', name: 'Pip', x: (PASTURE_BOUNDS.minTx + 5) * TILE_SIZE, y: (PASTURE_BOUNDS.minTy + 4) * TILE_SIZE, vx: 0, vy: 0, dir: 'left', animTimer: 1, state: 'idle', stateTimer: 2, hunger: 80, produceProgress: 0.3, hasProduce: false, heartTimer: 0, hitFlash: 0 },
    { id: suid('ani'), type: 'hen', name: 'Clover', x: (PASTURE_BOUNDS.minTx + 3) * TILE_SIZE, y: (PASTURE_BOUNDS.minTy + 6) * TILE_SIZE, vx: 0, vy: 0, dir: 'right', animTimer: 2, state: 'idle', stateTimer: 2, hunger: 80, produceProgress: 1, hasProduce: true, heartTimer: 0, hitFlash: 0 },
  ];

  const resources: WorldResource[] = [];
  for (let ty = 3; ty < WORLD_ROWS - 3; ty += 3) {
    for (let tx = 3; tx < WORLD_COLS - 3; tx += 3) {
      const biome = getBiomeAt(tx, ty);
      if (biome === 'village') continue;
      const hash = ((tx * 73856093) ^ (ty * 19349663)) >>> 0;
      const roll = hash % 100;
      const wx = tx * TILE_SIZE + 16 + ((hash >> 4) % 24) - 12;
      const wy = ty * TILE_SIZE + 16 + ((hash >> 8) % 24) - 12;

      if (biome === 'forest') {
        if (roll < 32) resources.push({ id: `res_${tx}_${ty}`, kind: roll % 2 === 0 ? 'pine' : 'tree', x: wx, y: wy, hp: 4, maxHp: 4, hitFlash: 0, respawnTimer: 0 });
        else if (roll < 44) resources.push({ id: `res_${tx}_${ty}`, kind: 'bush', x: wx, y: wy, hp: 1, maxHp: 1, hitFlash: 0, respawnTimer: 0 });
        else if (roll < 47) resources.push({ id: `res_${tx}_${ty}`, kind: 'chest', x: wx, y: wy, hp: 1, maxHp: 1, hitFlash: 0, respawnTimer: 0 });
      } else if (biome === 'quarry') {
        if (roll < 20) resources.push({ id: `res_${tx}_${ty}`, kind: 'rock', x: wx, y: wy, hp: 4, maxHp: 4, hitFlash: 0, respawnTimer: 0 });
        else if (roll < 32) resources.push({ id: `res_${tx}_${ty}`, kind: 'iron', x: wx, y: wy, hp: 5, maxHp: 5, hitFlash: 0, respawnTimer: 0 });
        else if (roll < 42) resources.push({ id: `res_${tx}_${ty}`, kind: 'coal', x: wx, y: wy, hp: 3, maxHp: 3, hitFlash: 0, respawnTimer: 0 });
        else if (roll < 46) resources.push({ id: `res_${tx}_${ty}`, kind: 'crystal', x: wx, y: wy, hp: 5, maxHp: 5, hitFlash: 0, respawnTimer: 0 });
        else if (roll === 48) resources.push({ id: `res_${tx}_${ty}`, kind: 'chest', x: wx, y: wy, hp: 1, maxHp: 1, hitFlash: 0, respawnTimer: 0 });
      } else if (biome === 'mire') {
        if (roll < 18) resources.push({ id: `res_${tx}_${ty}`, kind: 'pine', x: wx, y: wy, hp: 4, maxHp: 4, hitFlash: 0, respawnTimer: 0 });
        else if (roll < 28) resources.push({ id: `res_${tx}_${ty}`, kind: 'crystal', x: wx, y: wy, hp: 5, maxHp: 5, hitFlash: 0, respawnTimer: 0 });
        else if (roll < 36) resources.push({ id: `res_${tx}_${ty}`, kind: 'bush', x: wx, y: wy, hp: 1, maxHp: 1, hitFlash: 0, respawnTimer: 0 });
        else if (roll < 39) resources.push({ id: `res_${tx}_${ty}`, kind: 'chest', x: wx, y: wy, hp: 1, maxHp: 1, hitFlash: 0, respawnTimer: 0 });
      } else {
        if (roll < 14) resources.push({ id: `res_${tx}_${ty}`, kind: 'tree', x: wx, y: wy, hp: 4, maxHp: 4, hitFlash: 0, respawnTimer: 0 });
        else if (roll < 26) resources.push({ id: `res_${tx}_${ty}`, kind: 'bush', x: wx, y: wy, hp: 1, maxHp: 1, hitFlash: 0, respawnTimer: 0 });
        else if (roll < 32) resources.push({ id: `res_${tx}_${ty}`, kind: 'rock', x: wx, y: wy, hp: 4, maxHp: 4, hitFlash: 0, respawnTimer: 0 });
      }
    }
  }

  const defenses: DefenseStructure[] = [
    { id: 'def_init_1', type: 'lantern', tx: 58, ty: 43, x: 58 * TILE_SIZE + 16, y: 43 * TILE_SIZE + 16, hp: 120, maxHp: 120, cooldown: 0, hitFlash: 0 },
    { id: 'def_init_2', type: 'lantern', tx: 66, ty: 43, x: 66 * TILE_SIZE + 16, y: 43 * TILE_SIZE + 16, hp: 120, maxHp: 120, cooldown: 0, hitFlash: 0 },
  ];

  return {
    code,
    hostName,
    isPublic,
    difficulty,
    day: 1,
    timeOfDay: 0.12,
    isNight: false,
    dailyHotItem: SELL_BONUS_CANDIDATES[0],
    plots,
    resources,
    animals,
    defenses,
    monsters: [],
    spawnTimer: 4,
    chat: [
      {
        id: suid('chat'),
        sender: 'Village Guide',
        text: `Welcome to ${hostName}'s open world! Share code ${code} so friends can join.`,
        timestamp: Date.now(),
        system: true,
      },
    ],
    clients: new Map(),
    emptySince: null,
  };
}

function broadcast(room: ServerRoom, msg: unknown, excludeId?: string) {
  const raw = JSON.stringify(msg);
  for (const [cid, entry] of room.clients.entries()) {
    if (excludeId && cid === excludeId) continue;
    if (entry.ws.readyState === WebSocket.OPEN) {
      entry.ws.send(raw);
    }
  }
}

// Authoritative server tick for active multiplayer rooms (5 Hz)
setInterval(() => {
  const dt = 0.2;
  const now = Date.now();

  for (const [code, room] of rooms.entries()) {
    if (room.clients.size === 0) {
      if (room.emptySince && now - room.emptySince > 5 * 60 * 1000) {
        rooms.delete(code);
      }
      continue;
    }

    room.timeOfDay += dt / DAY_CYCLE_SECONDS;
    if (room.timeOfDay >= 1) {
      room.timeOfDay -= 1;
      room.day += 1;
      room.dailyHotItem = SELL_BONUS_CANDIDATES[(room.day - 1) % SELL_BONUS_CANDIDATES.length];
    }
    room.isNight = room.timeOfDay >= 0.64;

    // Grow planted crops on server
    for (const plot of Object.values(room.plots)) {
      if (plot.cropId && plot.growth < 1) {
        const def = CROPS[plot.cropId];
        const rate = plot.watered ? 1 : 0.42;
        plot.growth = Math.min(1, plot.growth + (dt * rate) / def.growTime);
        if (plot.growth >= 1) plot.watered = false;
      }
    }

    // Respawn trees/ores slowly
    for (const r of room.resources) {
      if (r.hp <= 0 && r.kind !== 'chest') {
        r.respawnTimer -= dt;
        if (r.respawnTimer <= 0) r.hp = r.maxHp;
      }
    }

    // Update animals hunger/produce
    for (const a of room.animals) {
      const def = ANIMALS[a.type];
      a.hunger = Math.max(0, a.hunger - (100 / def.hungerDuration) * dt);
      if (!a.hasProduce && a.hunger > 15) {
        a.produceProgress += dt / def.produceInterval;
        if (a.produceProgress >= 1) {
          a.produceProgress = 1;
          a.hasProduce = true;
        }
      }
    }

    // Spawn & steer shared monsters at night
    const playersArr = Array.from(room.clients.values()).map((c) => c.player);
    const diffMult = room.difficulty === 'cozy' ? 0.65 : room.difficulty === 'hardcore' ? 1.45 : 1.0;
    const maxMon = Math.min(20, Math.round((5 + room.day * 2) * diffMult));

    if (room.isNight && room.monsters.length < maxMon && playersArr.length > 0) {
      room.spawnTimer -= dt;
      if (room.spawnTimer <= 0) {
        const anchor = playersArr[Math.floor(Math.random() * playersArr.length)];
        const ang = Math.random() * Math.PI * 2;
        const dist = 340 + Math.random() * 140;
        const mx = Math.max(64, Math.min(WORLD_WIDTH - 64, anchor.x + Math.cos(ang) * dist));
        const my = Math.max(64, Math.min(WORLD_HEIGHT - 64, anchor.y + Math.sin(ang) * dist));
        const types: MonsterType[] = room.day >= 3 ? ['slime', 'stalker', 'boar', 'wisp'] : ['slime', 'stalker'];
        const type = types[Math.floor(Math.random() * types.length)];
        const base = type === 'boar' ? { hp: 76, spd: 66, dmg: 17 } : type === 'wisp' ? { hp: 42, spd: 80, dmg: 14 } : type === 'stalker' ? { hp: 48, spd: 74, dmg: 13 } : { hp: 34, spd: 54, dmg: 9 };
        room.monsters.push({
          id: suid('mon'),
          type,
          x: mx,
          y: my,
          vx: 0,
          vy: 0,
          hp: Math.round(base.hp * diffMult),
          maxHp: Math.round(base.hp * diffMult),
          speed: base.spd,
          damage: Math.round(base.dmg * diffMult),
          dir: 'down',
          animTimer: 0,
          attackCooldown: 0.4,
          hitFlash: 0,
          knockVx: 0,
          knockVy: 0,
          targetKind: 'player',
        });
        room.spawnTimer = 4.2;
      }
    }

    for (let i = room.monsters.length - 1; i >= 0; i--) {
      const m = room.monsters[i];
      if (m.hp <= 0) {
        room.monsters.splice(i, 1);
        continue;
      }
      if (playersArr.length > 0) {
        let nearest = playersArr[0];
        let best = Math.hypot(nearest.x - m.x, nearest.y - m.y);
        for (const pl of playersArr) {
          const d = Math.hypot(pl.x - m.x, pl.y - m.y);
          if (d < best) {
            best = d;
            nearest = pl;
          }
        }
        if (best > 20) {
          m.x += ((nearest.x - m.x) / best) * m.speed * dt;
          m.y += ((nearest.y - m.y) / best) * m.speed * dt;
        }
      }
    }

    broadcast(room, {
      type: 'world:tick',
      day: room.day,
      timeOfDay: room.timeOfDay,
      isNight: room.isNight,
      dailyHotItem: room.dailyHotItem,
      monsters: room.monsters,
      animals: room.animals.map((a) => ({ id: a.id, hunger: a.hunger, produceProgress: a.produceProgress, hasProduce: a.hasProduce })),
      plots: Object.entries(room.plots)
        .filter(([, pl]) => pl.cropId !== null)
        .map(([k, pl]) => ({ key: k, growth: pl.growth, watered: pl.watered })),
    });
  }
}, 200);

interface FirebaseCertCache {
  certs: Record<string, string>;
  expiresAt: number;
  fetchedAt: number;
}

let firebaseCertCache: FirebaseCertCache = { certs: {}, expiresAt: 0, fetchedAt: 0 };

function getFirebaseProjectId(): string {
  try {
    const cfgPath = path.resolve(process.cwd(), 'firebase-applet-config.json');
    if (fs.existsSync(cfgPath)) {
      const parsed = JSON.parse(fs.readFileSync(cfgPath, 'utf8')) as { projectId?: string };
      if (parsed.projectId) return parsed.projectId;
    }
  } catch {
    // Fallback below
  }
  return process.env.FIREBASE_PROJECT_ID || 'spatial-flight-s8spf';
}

const FIREBASE_PROJECT_ID = getFirebaseProjectId();

async function getGoogleSecureTokenCerts(forceRefresh = false): Promise<Record<string, string>> {
  const now = Date.now();
  if (!forceRefresh && now < firebaseCertCache.expiresAt && Object.keys(firebaseCertCache.certs).length > 0) {
    return firebaseCertCache.certs;
  }
  const resp = await fetch(
    'https://www.googleapis.com/robot/v1/metadata/x509/securetoken@system.gserviceaccount.com'
  );
  if (!resp.ok) {
    if (Object.keys(firebaseCertCache.certs).length > 0) {
      return firebaseCertCache.certs;
    }
    throw new Error(`Failed to fetch Firebase public certificates (${resp.status})`);
  }
  const certs = (await resp.json()) as Record<string, string>;
  const cacheControl = resp.headers.get('cache-control') || '';
  const maxAgeMatch = cacheControl.match(/max-age=(\d+)/i);
  const maxAgeSec = maxAgeMatch ? Math.max(60, Number(maxAgeMatch[1])) : 3600;
  firebaseCertCache = {
    certs,
    fetchedAt: now,
    expiresAt: now + maxAgeSec * 1000,
  };
  return certs;
}

async function verifyFirebaseIdToken(
  token: string
): Promise<{ uid: string; name?: string } | null> {
  if (!token || typeof token !== 'string') return null;
  const parts = token.split('.');
  if (parts.length !== 3) return null;

  try {
    const header = JSON.parse(Buffer.from(parts[0], 'base64url').toString('utf8')) as {
      alg?: string;
      kid?: string;
    };
    const payload = JSON.parse(Buffer.from(parts[1], 'base64url').toString('utf8')) as {
      aud?: string;
      iss?: string;
      sub?: string;
      exp?: number;
      iat?: number;
      auth_time?: number;
      email_verified?: boolean;
      name?: string;
    };

    if (header.alg !== 'RS256' || typeof header.kid !== 'string' || !header.kid) {
      return null;
    }

    let certs = await getGoogleSecureTokenCerts(false);
    let certPem = certs[header.kid];
    if (!certPem && Date.now() - firebaseCertCache.fetchedAt > 30_000) {
      certs = await getGoogleSecureTokenCerts(true);
      certPem = certs[header.kid];
    }
    if (!certPem) return null;

    const verifier = crypto.createVerify('RSA-SHA256');
    verifier.update(`${parts[0]}.${parts[1]}`);
    verifier.end();
    if (!verifier.verify(certPem, parts[2], 'base64url')) {
      return null;
    }

    const nowSec = Math.floor(Date.now() / 1000);
    if (typeof payload.exp !== 'number' || payload.exp <= nowSec) return null;
    if (typeof payload.iat !== 'number' || payload.iat > nowSec + 300) return null;
    if (typeof payload.auth_time === 'number' && payload.auth_time > nowSec + 300) return null;
    if (payload.aud !== FIREBASE_PROJECT_ID) return null;
    if (payload.iss !== `https://securetoken.google.com/${FIREBASE_PROJECT_ID}`) return null;
    if (typeof payload.sub !== 'string' || !/^[a-zA-Z0-9_-]{1,128}$/.test(payload.sub)) {
      return null;
    }
    if (payload.email_verified !== true) return null;

    return {
      uid: payload.sub,
      name: typeof payload.name === 'string' ? payload.name : undefined,
    };
  } catch {
    return null;
  }
}

interface VoicePeerSession {
  ws: WebSocket;
  uid: string;
  roomCode: string;
  name: string;
  micEnabled: boolean;
  speakerEnabled: boolean;
  speaking: boolean;
  lastSeenAt: number;
}

const voiceRooms = new Map<string, Map<string, VoicePeerSession>>();

function sendVoiceJson(ws: WebSocket, msg: unknown) {
  if (ws.readyState === WebSocket.OPEN) {
    ws.send(JSON.stringify(msg));
  }
}

function broadcastVoiceRoom(roomCode: string, msg: unknown, excludeUid?: string) {
  const peers = voiceRooms.get(roomCode);
  if (!peers) return;
  const raw = JSON.stringify(msg);
  for (const [peerUid, peer] of peers.entries()) {
    if (excludeUid && peerUid === excludeUid) continue;
    if (peer.ws.readyState === WebSocket.OPEN) {
      peer.ws.send(raw);
    }
  }
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '64kb' }));

  app.get('/api/voice/ice-servers', async (req, res) => {
    const authHeader = req.headers.authorization || '';
    const match = authHeader.match(/^Bearer\s+(.+)$/i);
    if (!match) {
      res.status(401).json({ error: 'Authentication required' });
      return;
    }
    const verified = await verifyFirebaseIdToken(match[1].trim());
    if (!verified) {
      res.status(401).json({ error: 'Invalid or unverified token' });
      return;
    }

    const iceServers: Array<{ urls: string[]; username?: string; credential?: string }> = [
      {
        urls: [
          'stun:stun.l.google.com:19302',
          'stun:stun1.l.google.com:19302',
          'stun:stun2.l.google.com:19302',
          'stun:stun3.l.google.com:19302',
        ],
      },
    ];

    const turnUrls = (process.env.TURN_URLS || '')
      .split(',')
      .map((u) => u.trim())
      .filter(Boolean);
    const hasTurn = Boolean(turnUrls.length > 0 && process.env.TURN_USERNAME && process.env.TURN_CREDENTIAL);
    if (hasTurn) {
      iceServers.push({
        urls: turnUrls,
        username: process.env.TURN_USERNAME,
        credential: process.env.TURN_CREDENTIAL,
      });
    }

    res.setHeader('Cache-Control', 'no-store');
    res.json({ iceServers, hasTurn });
  });

  app.get('/api/rooms', (_req, res) => {
    const list: PublicRoomInfo[] = [];
    for (const r of rooms.values()) {
      if (!r.isPublic) continue;
      list.push({
        code: r.code,
        hostName: r.hostName,
        playerCount: r.clients.size,
        day: r.day,
        difficulty: r.difficulty,
      });
    }
    res.json({ rooms: list });
  });

  app.post('/api/rooms', (req, res) => {
    const hostName = sanitizeName(req.body?.hostName, 'Sushil');
    const isPublic = Boolean(req.body?.isPublic ?? true);
    const rawDiff = req.body?.difficulty;
    const difficulty: 'cozy' | 'survival' | 'hardcore' =
      rawDiff === 'cozy' || rawDiff === 'hardcore' ? rawDiff : 'survival';
    const code = generateRoomCode();
    const room = createRoomWorld(code, hostName, isPublic, difficulty);
    room.emptySince = Date.now();
    rooms.set(code, room);
    res.json({ code });
  });

  const server = http.createServer(app);
  const wss = new WebSocketServer({ noServer: true });
  const voiceWss = new WebSocketServer({ noServer: true, maxPayload: 64 * 1024 });
  const isProd = process.env.NODE_ENV === 'production';

  server.on('upgrade', (req, socket, head) => {
    let pathname = '/';
    try {
      pathname = new URL(req.url || '/', 'http://localhost').pathname;
    } catch {
      socket.destroy();
      return;
    }

    if (pathname === '/ws') {
      wss.handleUpgrade(req, socket, head, (ws) => {
        wss.emit('connection', ws, req);
      });
      return;
    }

    if (pathname === '/ws/voice') {
      voiceWss.handleUpgrade(req, socket, head, (ws) => {
        voiceWss.emit('connection', ws, req);
      });
      return;
    }

    // Let Vite handle /__vite_hmr in development; close unknown upgrades otherwise.
    if (isProd || pathname !== '/__vite_hmr') {
      socket.destroy();
    }
  });

  voiceWss.on('connection', (ws) => {
    let session: VoicePeerSession | null = null;
    const authTimeout = setTimeout(() => {
      if (!session && ws.readyState === WebSocket.OPEN) {
        sendVoiceJson(ws, { type: 'voice:error', message: 'Voice authentication timed out.' });
        ws.close(4001, 'Auth timeout');
      }
    }, 10_000);

    ws.on('message', async (raw) => {
      try {
        const msg = JSON.parse(raw.toString()) as { type?: string; [k: string]: unknown };
        if (!msg || typeof msg.type !== 'string') return;

        if (msg.type === 'voice:join') {
          if (session) return;
          const token = typeof msg.token === 'string' ? msg.token : '';
          const roomCode = sanitizeRoomCode(msg.roomCode);
          if (!/^[A-Z0-9]{6}$/.test(roomCode)) {
            sendVoiceJson(ws, { type: 'voice:error', message: 'Invalid multiplayer room code.' });
            ws.close(4003, 'Invalid room');
            return;
          }
          const verified = await verifyFirebaseIdToken(token);
          if (!verified) {
            sendVoiceJson(ws, { type: 'voice:error', message: 'Verified Google account required for voice chat.' });
            ws.close(4001, 'Unauthorized');
            return;
          }
          if (ws.readyState !== WebSocket.OPEN) return;
          clearTimeout(authTimeout);

          let roomMap = voiceRooms.get(roomCode);
          if (!roomMap) {
            roomMap = new Map();
            voiceRooms.set(roomCode, roomMap);
          }

          const existing = roomMap.get(verified.uid);
          if (existing && existing.ws !== ws) {
            try {
              existing.ws.close(4002, 'Replaced by newer voice session');
            } catch {
              // ignore close failure
            }
            roomMap.delete(verified.uid);
          }

          if (roomMap.size >= 32) {
            sendVoiceJson(ws, { type: 'voice:error', message: 'Voice channel is full.' });
            ws.close(4004, 'Room full');
            return;
          }

          const name = sanitizeName(msg.name || verified.name || 'Traveler');
          session = {
            ws,
            uid: verified.uid,
            roomCode,
            name,
            micEnabled: Boolean(msg.micEnabled),
            speakerEnabled: msg.speakerEnabled !== false,
            speaking: false,
            lastSeenAt: Date.now(),
          };
          roomMap.set(verified.uid, session);

          const peers = Array.from(roomMap.values())
            .filter((p) => p.uid !== verified.uid)
            .map((p) => ({
              uid: p.uid,
              name: p.name,
              micEnabled: p.micEnabled,
              speakerEnabled: p.speakerEnabled,
              speaking: p.speaking,
            }));

          sendVoiceJson(ws, {
            type: 'voice:joined',
            uid: verified.uid,
            roomCode,
            peers,
          });

          broadcastVoiceRoom(
            roomCode,
            {
              type: 'voice:peer-joined',
              peer: {
                uid: session.uid,
                name: session.name,
                micEnabled: session.micEnabled,
                speakerEnabled: session.speakerEnabled,
                speaking: session.speaking,
              },
            },
            verified.uid
          );
          return;
        }

        if (!session) return;
        session.lastSeenAt = Date.now();
        const roomMap = voiceRooms.get(session.roomCode);
        if (!roomMap || roomMap.get(session.uid) !== session) return;

        if (msg.type === 'voice:signal') {
          const targetUid = typeof msg.targetUid === 'string' ? msg.targetUid : '';
          if (!targetUid || targetUid === session.uid) return;
          if (!msg.signal || typeof msg.signal !== 'object') return;
          const target = roomMap.get(targetUid);
          if (!target) return;
          sendVoiceJson(target.ws, {
            type: 'voice:signal',
            fromUid: session.uid,
            signal: msg.signal,
          });
          return;
        }

        if (msg.type === 'voice:state') {
          session.micEnabled = Boolean(msg.micEnabled);
          session.speakerEnabled = msg.speakerEnabled !== false;
          session.speaking = session.micEnabled && Boolean(msg.speaking);
          broadcastVoiceRoom(
            session.roomCode,
            {
              type: 'voice:state',
              uid: session.uid,
              micEnabled: session.micEnabled,
              speakerEnabled: session.speakerEnabled,
              speaking: session.speaking,
            },
            session.uid
          );
          return;
        }

        if (msg.type === 'voice:audio') {
          if (!session.micEnabled) return;
          const data = typeof msg.data === 'string' ? msg.data : '';
          const sampleRate =
            typeof msg.sampleRate === 'number' && msg.sampleRate >= 8000 && msg.sampleRate <= 48000
              ? Math.round(msg.sampleRate)
              : 16000;
          if (!data || data.length > 24576) return;
          const targetUid = typeof msg.targetUid === 'string' ? msg.targetUid : '';
          const packet = {
            type: 'voice:audio',
            fromUid: session.uid,
            sampleRate,
            data,
            seq: typeof msg.seq === 'number' ? msg.seq : 0,
          };
          if (targetUid) {
            const target = roomMap.get(targetUid);
            if (target && target.speakerEnabled && target.ws.readyState === WebSocket.OPEN) {
              target.ws.send(JSON.stringify(packet));
            }
          } else {
            const rawPacket = JSON.stringify(packet);
            for (const [peerUid, peer] of roomMap.entries()) {
              if (peerUid === session.uid) continue;
              if (peer.speakerEnabled && peer.ws.readyState === WebSocket.OPEN) {
                peer.ws.send(rawPacket);
              }
            }
          }
          return;
        }

        if (msg.type === 'voice:ping') {
          sendVoiceJson(ws, {
            type: 'voice:pong',
            ts: typeof msg.ts === 'number' ? msg.ts : Date.now(),
          });
        }
      } catch {
        // Ignore malformed packets
      }
    });

    ws.on('close', () => {
      clearTimeout(authTimeout);
      if (!session) return;
      const roomMap = voiceRooms.get(session.roomCode);
      if (!roomMap) return;
      if (roomMap.get(session.uid) === session) {
        roomMap.delete(session.uid);
        broadcastVoiceRoom(session.roomCode, {
          type: 'voice:peer-left',
          uid: session.uid,
        });
        if (roomMap.size === 0) {
          voiceRooms.delete(session.roomCode);
        }
      }
    });
  });

  wss.on('connection', (ws) => {
    let clientId = '';
    let joinedRoom: ServerRoom | null = null;

    ws.on('message', (raw) => {
      try {
        const msg = JSON.parse(raw.toString()) as { type: string; [k: string]: unknown };

        if (msg.type === 'join') {
          const code = sanitizeRoomCode(msg.roomCode);
          const name = sanitizeName(msg.playerName, 'Traveler');
          const room = code ? rooms.get(code) : undefined;
          if (!room) {
            ws.send(JSON.stringify({ type: 'error', message: 'Failed to join: Room not found or unavailable.' }));
            return;
          }

          joinedRoom = room;
          room.emptySince = null;
          clientId = suid('plr');

          const player: RemotePlayer = {
            id: clientId,
            name,
            x: VILLAGE_CENTER.tx * TILE_SIZE + (Math.random() - 0.5) * 40,
            y: (VILLAGE_CENTER.ty - 3) * TILE_SIZE + (Math.random() - 0.5) * 30,
            dir: 'down',
            isMoving: false,
            animTime: 0,
            actionTool: null,
            actionTimer: 0,
            swordTier: 1,
            buffTimer: 0,
            scarfColor: SCARF_PALETTE[room.clients.size % SCARF_PALETTE.length],
            homeSlot: room.clients.size % 16,
            sceneMode: 'overworld',
          };

          room.clients.set(clientId, { ws, player });

          const joinChat: ChatMessage = {
            id: suid('chat'),
            sender: 'System',
            text: `${name} joined the open world.`,
            timestamp: Date.now(),
            system: true,
          };
          room.chat = [...room.chat.slice(-24), joinChat];

          ws.send(
            JSON.stringify({
              type: 'init',
              playerId: clientId,
              roomCode: room.code,
              world: {
                day: room.day,
                timeOfDay: room.timeOfDay,
                isNight: room.isNight,
                dailyHotItem: room.dailyHotItem,
                plots: room.plots,
                resources: room.resources,
                animals: room.animals,
                defenses: room.defenses,
                monsters: room.monsters,
              },
              players: Array.from(room.clients.values())
                .map((c) => c.player)
                .filter((p) => p.id !== clientId),
              chat: room.chat,
            })
          );

          broadcast(room, { type: 'player:joined', player, chat: joinChat }, clientId);
          return;
        }

        if (!joinedRoom || !clientId) return;
        const me = joinedRoom.clients.get(clientId);
        if (!me) return;

        if (msg.type === 'player:move') {
          if (typeof msg.x === 'number' && typeof msg.y === 'number') {
            me.player.x = Math.max(32, Math.min(WORLD_WIDTH - 32, msg.x));
            me.player.y = Math.max(32, Math.min(WORLD_HEIGHT - 32, msg.y));
          }
          if (msg.dir === 'up' || msg.dir === 'down' || msg.dir === 'left' || msg.dir === 'right') {
            me.player.dir = msg.dir as Direction;
          }
          me.player.isMoving = Boolean(msg.isMoving);
          me.player.actionTool = (msg.actionTool as ToolId | null) || null;
          me.player.actionTimer = typeof msg.actionTimer === 'number' ? msg.actionTimer : 0;
          me.player.swordTier = typeof msg.swordTier === 'number' ? msg.swordTier : 1;
          me.player.buffTimer = typeof msg.buffTimer === 'number' ? msg.buffTimer : 0;

          broadcast(joinedRoom, { type: 'player:moved', player: me.player }, clientId);
          return;
        }

        if (msg.type === 'chat:send') {
          const text = typeof msg.text === 'string' ? msg.text.replace(/[<>]/g, '').trim().slice(0, 120) : '';
          if (!text) return;
          const entry: ChatMessage = {
            id: suid('chat'),
            sender: me.player.name,
            text,
            timestamp: Date.now(),
          };
          joinedRoom.chat = [...joinedRoom.chat.slice(-24), entry];
          broadcast(joinedRoom, { type: 'chat:message', message: entry });
          return;
        }

        if (msg.type === 'world:action') {
          const actionType = String(msg.actionType || '');
          const payload = (msg.payload || {}) as Record<string, unknown>;

          if (actionType === 'plot:update' && typeof payload.key === 'string' && payload.plot) {
            joinedRoom.plots[payload.key] = payload.plot as TilePlot;
          } else if (actionType === 'defense:place' && payload.structure) {
            const st = payload.structure as DefenseStructure;
            if (!joinedRoom.defenses.some((d) => d.id === st.id)) {
              joinedRoom.defenses.push(st);
            }
          } else if (actionType === 'defense:remove' && typeof payload.id === 'string') {
            joinedRoom.defenses = joinedRoom.defenses.filter((d) => d.id !== payload.id);
          } else if (actionType === 'resource:update' && typeof payload.id === 'string') {
            const res = joinedRoom.resources.find((r) => r.id === payload.id);
            if (res && typeof payload.hp === 'number') {
              res.hp = payload.hp;
              if (typeof payload.respawnTimer === 'number') res.respawnTimer = payload.respawnTimer;
            }
          } else if (actionType === 'animal:update' && typeof payload.id === 'string') {
            const ani = joinedRoom.animals.find((a) => a.id === payload.id);
            if (ani) {
              if (typeof payload.hasProduce === 'boolean') ani.hasProduce = payload.hasProduce;
              if (typeof payload.produceProgress === 'number') ani.produceProgress = payload.produceProgress;
              if (typeof payload.hunger === 'number') ani.hunger = payload.hunger;
            }
          } else if (actionType === 'animal:add' && payload.animal) {
            const ani = payload.animal as AnimalEntity;
            if (!joinedRoom.animals.some((a) => a.id === ani.id) && joinedRoom.animals.length < 18) {
              joinedRoom.animals.push(ani);
            }
          } else if (actionType === 'monster:hit' && typeof payload.id === 'string') {
            const mon = joinedRoom.monsters.find((m) => m.id === payload.id);
            if (mon && typeof payload.hp === 'number') {
              mon.hp = payload.hp;
            }
          }

          broadcast(
            joinedRoom,
            { type: 'world:action', actionType, payload },
            clientId
          );
        }
      } catch {
        // ignore malformed packets
      }
    });

    ws.on('close', () => {
      if (joinedRoom && clientId) {
        const entry = joinedRoom.clients.get(clientId);
        joinedRoom.clients.delete(clientId);
        if (entry) {
          const leftChat: ChatMessage = {
            id: suid('chat'),
            sender: 'System',
            text: `${entry.player.name} left the world.`,
            timestamp: Date.now(),
            system: true,
          };
          joinedRoom.chat = [...joinedRoom.chat.slice(-24), leftChat];
          broadcast(joinedRoom, { type: 'player:left', playerId: clientId, chat: leftChat });
        }
        if (joinedRoom.clients.size === 0) {
          joinedRoom.emptySince = Date.now();
        }
      }
    });
  });

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        allowedHosts: true,
        hmr: process.env.DISABLE_HMR === 'true' ? false : true,
        ws: { server, path: '/__vite_hmr' },
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      const indexHtml = path.join(distDir, 'index.html');
      if (fs.existsSync(indexHtml)) {
        res.sendFile(indexHtml);
      } else {
        res.status(404).send('Build not found');
      }
    });
  }

  server.listen(PORT, '0.0.0.0', () => {
    console.log(`Verdant Bastion multiplayer server running on port ${PORT}`);
  });
}

startServer();
