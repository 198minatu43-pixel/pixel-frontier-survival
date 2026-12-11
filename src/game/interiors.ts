import { HOUSE_INTERIOR_SIZE, SHOP_INTERIOR_SIZE } from './constants';
import { drawHero } from './sprites';
import { GameSettings, GameWorld, RemotePlayer } from './types';

function px(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  color: string
) {
  ctx.fillStyle = color;
  ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
}

export function drawHouseInteriorScene(
  ctx: CanvasRenderingContext2D,
  world: GameWorld,
  viewW: number,
  viewH: number,
  settings: GameSettings,
  nowSec: number,
  remotePlayers: RemotePlayer[]
) {
  const { w, h } = HOUSE_INTERIOR_SIZE;
  ctx.imageSmoothingEnabled = false;
  ctx.fillStyle = '#0b0e14';
  ctx.fillRect(0, 0, viewW, viewH);

  const zoom = viewW < 640 ? 1.25 : 1.55;
  const halfW = viewW / (2 * zoom);
  const halfH = viewH / (2 * zoom);

  ctx.save();
  ctx.scale(zoom, zoom);
  ctx.translate(Math.round(halfW - w / 2), Math.round(halfH - h / 2));

  // Exterior void frame
  px(ctx, -8, -8, w + 16, h + 16, '#1e140d');

  // Timber Back Wall (y: 0..86)
  px(ctx, 0, 0, w, 86, '#5c3a21');
  px(ctx, 0, 0, w, 12, '#3e2723');
  px(ctx, 0, 78, w, 8, '#78350f');
  for (let wx = 24; wx < w; wx += 48) {
    px(ctx, wx, 12, 6, 66, '#4a2c18');
  }

  // Warm Wooden Plank Floor (y: 86..h)
  for (let fy = 86; fy < h; fy += 18) {
    for (let fx = 0; fx < w; fx += 32) {
      const alt = ((fx / 32 + fy / 18) % 2) === 0;
      px(ctx, fx, fy, 32, 18, alt ? '#a16207' : '#92400e');
      px(ctx, fx, fy + 16, 32, 2, '#78350f');
      px(ctx, fx + 31, fy, 1, 18, '#713f12');
    }
  }

  // Wall Trim & Border Posts
  px(ctx, 0, 0, 12, h, '#3e2723');
  px(ctx, w - 12, 0, 12, h, '#3e2723');
  px(ctx, 0, h - 12, w, 12, '#3e2723');

  // Animated Day/Night Windows on back wall
  const drawWindow = (wx: number, wy: number) => {
    px(ctx, wx - 4, wy - 4, 48, 38, '#3e2723');
    const skyColor = world.isNight ? '#0f172a' : world.timeOfDay > 0.5 ? '#f59e0b' : '#38bdf8';
    px(ctx, wx, wy, 40, 30, skyColor);
    if (world.isNight) {
      const tw = Math.sin(nowSec * 4 + wx) > 0 ? '#fef08a' : '#94a3b8';
      px(ctx, wx + 8, wy + 7, 2, 2, tw);
      px(ctx, wx + 28, wy + 12, 2, 2, '#ffffff');
      px(ctx, wx + 18, wy + 6, 6, 6, '#fef08a');
    } else {
      const cloudX = Math.floor((nowSec * 6) % 24);
      px(ctx, wx + 4 + cloudX * 0.4, wy + 6, 12, 5, '#f8fafc');
      px(ctx, wx + 22, wy + 14, 10, 4, '#e0f2fe');
    }
    // Window crossbars & curtains
    px(ctx, wx + 19, wy, 2, 30, '#451a03');
    px(ctx, wx, wy + 14, 40, 2, '#451a03');
    px(ctx, wx, wy, 6, 24, world.interiorRoofColor);
    px(ctx, wx + 34, wy, 6, 24, world.interiorRoofColor);
  };
  drawWindow(104, 22);
  drawWindow(328, 22);

  // Center Stone Hearth Fireplace with Crackling Animated Flames
  const fx = w / 2;
  px(ctx, fx - 38, 12, 76, 76, '#475569');
  px(ctx, fx - 34, 16, 68, 68, '#64748b');
  px(ctx, fx - 42, 46, 84, 8, '#78350f'); // Mantle
  px(ctx, fx - 24, 54, 48, 34, '#1e293b'); // Firebox
  px(ctx, fx - 26, 86, 52, 16, '#94a3b8'); // Hearth stone slab
  // Logs
  px(ctx, fx - 14, 78, 28, 6, '#451a03');
  // Animated multi-layered flame
  const f1 = Math.sin(nowSec * 14) * 2;
  const f2 = Math.cos(nowSec * 19) * 2;
  px(ctx, fx - 12, 66 + f1, 24, 14, '#ef4444');
  px(ctx, fx - 8, 62 + f2, 16, 16, '#f97316');
  px(ctx, fx - 4, 65 - f1, 8, 12, '#fde047');
  // Floating spark embers
  for (let i = 0; i < 4; i++) {
    const p = (nowSec * 0.9 + i * 0.25) % 1;
    px(ctx, fx - 6 + Math.sin(nowSec * 5 + i) * 8, 64 - p * 18, 2, 2, '#fde047');
  }

  // Woven Center Rug
  px(ctx, fx - 72, 138, 144, 92, world.interiorRoofColor);
  px(ctx, fx - 66, 144, 132, 80, '#fde68a');
  px(ctx, fx - 58, 152, 116, 64, world.interiorRoofColor);
  px(ctx, fx - 26, 172, 52, 24, '#fbbf24');

  // Top-Left: Cozy Quilted Bed (x: 42, y: 102)
  px(ctx, 26, 86, 52, 68, '#5c3a21');
  px(ctx, 30, 90, 44, 16, '#fef3c7'); // Pillow
  px(ctx, 30, 106, 44, 42, world.interiorRoofColor); // Quilt
  px(ctx, 34, 112, 36, 30, '#fef08a');
  px(ctx, 30, 142, 44, 8, '#78350f');

  // Top-Right: Kitchen Stove & Bubbling Cauldron (x: 400, y: 108)
  px(ctx, 376, 86, 78, 42, '#334155');
  px(ctx, 382, 92, 30, 28, '#1e293b');
  px(ctx, 418, 92, 30, 28, '#78350f');
  // Bubbling pot + animated steam
  px(ctx, 386, 84, 22, 16, '#0f172a');
  px(ctx, 389, 86, 16, 4, '#22c55e');
  for (let i = 0; i < 3; i++) {
    const sp = (nowSec * 0.7 + i * 0.33) % 1;
    ctx.fillStyle = `rgba(241, 245, 249, ${(1 - sp) * 0.6})`;
    ctx.fillRect(Math.round(394 + Math.sin(nowSec * 4 + i) * 3), Math.round(80 - sp * 16), 3, 3);
  }

  // Right Side: Homestead Supply Chest (x: 426, y: 184)
  const chestGlow = world.lastHouseChestDay < world.day;
  px(ctx, 408, 166, 36, 26, '#78350f');
  px(ctx, 410, 168, 32, 10, '#92400e');
  px(ctx, 408, 177, 36, 3, '#fbbf24');
  px(ctx, 423, 174, 6, 8, chestGlow ? '#fef08a' : '#d97706');
  if (chestGlow && Math.sin(nowSec * 6) > 0) {
    px(ctx, 424, 158, 4, 4, '#fde047');
  }

  // Left Wall: Bookshelf & Potted Glowing Moonberry
  px(ctx, 22, 184, 34, 48, '#5c3a21');
  px(ctx, 26, 190, 26, 10, '#b91c1c');
  px(ctx, 26, 204, 26, 10, '#1d4ed8');
  px(ctx, 26, 218, 26, 10, '#15803d');
  // Potted plant
  px(ctx, 26, 262, 18, 14, '#b45309');
  px(ctx, 24, 248, 22, 14, '#14b8a6');
  px(ctx, 29, 252, 4, 4, '#38bdf8');
  px(ctx, 37, 250, 4, 4, '#7dd3fc');

  // Cozy Dining Table with Bread & Candle
  px(ctx, 130, 220, 54, 32, '#78350f');
  px(ctx, 134, 224, 46, 24, '#92400e');
  px(ctx, 144, 230, 14, 9, '#f59e0b');
  px(ctx, 166, 228, 6, 10, '#fef3c7');
  px(ctx, 168, 223 + (Math.sin(nowSec * 12) > 0 ? 0 : 1), 3, 4, '#fde047');

  // Napping Hearth Kitty by the Rug
  const kittyBreath = Math.sin(nowSec * 2.5) > 0 ? 0 : 1;
  px(ctx, fx - 50, 106 + kittyBreath, 14, 9, '#f97316');
  px(ctx, fx - 54, 104 + kittyBreath, 7, 7, '#fb923c');
  px(ctx, fx - 38, 110, 6, 3, '#ea580c');

  // Glowing Exit Doorway Mat at bottom center
  px(ctx, w / 2 - 28, h - 18, 56, 18, '#451a03');
  px(ctx, w / 2 - 22, h - 26, 44, 14, '#b45309');
  px(ctx, w / 2 - 18, h - 24, 36, 10, '#fbbf24');
  ctx.font = 'bold 8px "Silkscreen", monospace';
  ctx.textAlign = 'center';
  ctx.fillStyle = '#451a03';
  ctx.fillText('EXIT', w / 2, h - 16);

  // Room Title Sign on top frame
  ctx.fillStyle = '#fef3c7';
  ctx.fillText(`${world.interiorOwnerName}'s Cottage`, fx, 9);

  // Draw visiting remote friends in same cottage interior
  for (const rp of remotePlayers) {
    if (rp.sceneMode !== 'house_interior') continue;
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
      w / 2 + (rp.x % 40) - 20,
      h / 2,
      rp.actionTool || 'sword',
      rp.scarfColor
    );
  }

  // Draw Local Player inside house
  drawHero(
    ctx,
    world.player,
    world.interiorPos.x,
    world.interiorPos.y,
    world.selectedTool,
    '#dc2626'
  );
  ctx.font = 'bold 9px "Plus Jakarta Sans", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillStyle = 'rgba(10,14,20,0.72)';
  const nw = ctx.measureText(settings.playerName).width + 10;
  ctx.fillRect(Math.round(world.interiorPos.x - nw / 2), Math.round(world.interiorPos.y - 42), Math.round(nw), 13);
  ctx.fillStyle = '#fef3c7';
  ctx.fillText(settings.playerName, Math.round(world.interiorPos.x), Math.round(world.interiorPos.y - 32));

  // Warm Hearth Firelight Glow Overlay
  const glow = ctx.createRadialGradient(fx, 86, 12, fx, 140, 220);
  glow.addColorStop(0, 'rgba(251, 146, 60, 0.24)');
  glow.addColorStop(1, 'rgba(251, 146, 60, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, w, h);

  ctx.restore();
}

export function drawShopInteriorScene(
  ctx: CanvasRenderingContext2D,
  world: GameWorld,
  viewW: number,
  viewH: number,
  settings: GameSettings,
  nowSec: number,
  remotePlayers: RemotePlayer[] = []
) {
  const { w, h } = SHOP_INTERIOR_SIZE;
  ctx.imageSmoothingEnabled = false;
  ctx.fillStyle = '#0c1017';
  ctx.fillRect(0, 0, viewW, viewH);

  const zoom = viewW < 640 ? 1.15 : 1.45;
  const halfW = viewW / (2 * zoom);
  const halfH = viewH / (2 * zoom);

  ctx.save();
  ctx.scale(zoom, zoom);
  ctx.translate(Math.round(halfW - w / 2), Math.round(halfH - h / 2));

  px(ctx, -8, -8, w + 16, h + 16, '#1e293b');

  // Store Back Wall
  px(ctx, 0, 0, w, 92, '#4a2c18');
  px(ctx, 0, 0, w, 14, '#1e3a8a');
  px(ctx, 0, 84, w, 8, '#78350f');

  // Checkered Stone & Oak Shop Floor
  for (let fy = 92; fy < h; fy += 24) {
    for (let fx = 0; fx < w; fx += 24) {
      const check = ((fx / 24 + fy / 24) % 2) === 0;
      px(ctx, fx, fy, 24, 24, check ? '#cbb389' : '#b29466');
    }
  }

  // Side walls
  px(ctx, 0, 0, 12, h, '#3e2723');
  px(ctx, w - 12, 0, 12, h, '#3e2723');
  px(ctx, 0, h - 12, w, 12, '#3e2723');

  // Wall Display Racks (Seeds, Weapons, Glowing Jars)
  for (const rx of [40, 140, 344, 440]) {
    px(ctx, rx, 20, 68, 56, '#78350f');
    px(ctx, rx + 4, 24, 60, 16, '#3e2723');
    px(ctx, rx + 4, 46, 60, 16, '#3e2723');
    // Colorful wares
    px(ctx, rx + 8, 28, 10, 10, '#facc15');
    px(ctx, rx + 24, 28, 10, 10, '#38bdf8');
    px(ctx, rx + 40, 28, 10, 10, '#ef4444');
    px(ctx, rx + 10, 50, 10, 10, '#22c55e');
    px(ctx, rx + 26, 50, 10, 10, '#a855f7');
    px(ctx, rx + 42, 50, 10, 10, '#fb923c');
  }

  // Shopkeeper Eldrin standing behind center oak counter!
  const cx = w / 2;
  const bob = Math.sin(nowSec * 3) * 1.5;
  const wave = Math.sin(nowSec * 6) * 2;
  px(ctx, cx - 10, 82 + bob, 20, 22, '#1d4ed8');
  px(ctx, cx - 7, 68 + bob, 14, 14, '#f3c69f');
  px(ctx, cx - 9, 64 + bob, 18, 6, '#94a3b8'); // Hat/Hair
  px(ctx, cx - 4, 73 + bob, 2, 2, '#1e293b');
  px(ctx, cx + 2, 73 + bob, 2, 2, '#1e293b');
  px(ctx, cx + 10, 84 + wave, 5, 10, '#f3c69f'); // Waving hand!
  // Speech badge
  ctx.font = 'bold 8px "Silkscreen", monospace';
  ctx.textAlign = 'center';
  ctx.fillStyle = 'rgba(15, 23, 42, 0.85)';
  ctx.fillRect(cx - 56, 42, 112, 15);
  ctx.fillStyle = '#fde047';
  ctx.fillText('ELDRIN: BUY & SELL!', cx, 52);

  // Long Oak Merchant Counter (y: 102..138)
  px(ctx, cx - 106, 102, 212, 34, '#78350f');
  px(ctx, cx - 110, 98, 220, 8, '#b45309');
  // Animated Golden Scale + Coin Bag + Glowing Potion on Counter
  px(ctx, cx - 64, 88, 18, 12, '#fbbf24');
  px(ctx, cx + 42, 86, 12, 14, '#ef4444');
  px(ctx, cx + 68, 90, 10, 10, '#fde047');

  // Side Produce Crates & Seed Barrels inside shop
  px(ctx, 26, 156, 48, 36, '#92400e');
  px(ctx, 32, 162, 16, 12, '#fde047'); // Wheat sacks
  px(ctx, 52, 162, 16, 12, '#38bdf8'); // Moonberry box

  px(ctx, w - 74, 156, 48, 36, '#92400e');
  px(ctx, w - 68, 162, 16, 12, '#f97316');
  px(ctx, w - 48, 162, 16, 12, '#a855f7');

  // Hanging Brass Lanterns with Warm Swaying Light
  for (const lx of [120, w - 120]) {
    const sw = Math.sin(nowSec * 2 + lx) * 2;
    px(ctx, lx + sw, 8, 2, 16, '#0f172a');
    px(ctx, lx - 4 + sw, 22, 10, 12, '#fbbf24');
    const lg = ctx.createRadialGradient(lx, 32, 8, lx, 32, 130);
    lg.addColorStop(0, 'rgba(253, 224, 71, 0.22)');
    lg.addColorStop(1, 'rgba(253, 224, 71, 0)');
    ctx.fillStyle = lg;
    ctx.beginPath();
    ctx.arc(lx, 32, 130, 0, Math.PI * 2);
    ctx.fill();
  }

  // Trade Counter Floor Mat
  px(ctx, cx - 42, 144, 84, 24, '#0369a1');
  px(ctx, cx - 38, 147, 76, 18, '#0284c7');
  ctx.fillStyle = '#e0f2fe';
  ctx.fillText('TRADE [E]', cx, 159);

  // Glowing Exit Mat at bottom center
  px(ctx, cx - 28, h - 18, 56, 18, '#451a03');
  px(ctx, cx - 22, h - 26, 44, 14, '#b91c1c');
  px(ctx, cx - 18, h - 24, 36, 10, '#fbbf24');
  ctx.fillStyle = '#451a03';
  ctx.fillText('EXIT', cx, h - 16);

  // Visiting remote friends inside Eldrin's shop
  for (let idx = 0; idx < remotePlayers.length; idx++) {
    const rp = remotePlayers[idx];
    if (rp.sceneMode !== 'shop_interior') continue;
    const rx = cx - 72 + ((idx * 44) % 144);
    const ry = 215 + ((idx % 2) * 24);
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
      rx,
      ry,
      rp.actionTool || 'sword',
      rp.scarfColor
    );
    ctx.font = 'bold 9px "Plus Jakarta Sans", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = 'rgba(10,14,20,0.72)';
    const rnw = ctx.measureText(rp.name).width + 10;
    ctx.fillRect(Math.round(rx - rnw / 2), Math.round(ry - 42), Math.round(rnw), 13);
    ctx.fillStyle = '#7dd3fc';
    ctx.fillText(rp.name, Math.round(rx), Math.round(ry - 32));
  }

  // Local Player
  drawHero(
    ctx,
    world.player,
    world.interiorPos.x,
    world.interiorPos.y,
    world.selectedTool,
    '#dc2626'
  );
  ctx.font = 'bold 9px "Plus Jakarta Sans", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillStyle = 'rgba(10,14,20,0.72)';
  const nw = ctx.measureText(settings.playerName).width + 10;
  ctx.fillRect(Math.round(world.interiorPos.x - nw / 2), Math.round(world.interiorPos.y - 42), Math.round(nw), 13);
  ctx.fillStyle = '#fef3c7';
  ctx.fillText(settings.playerName, Math.round(world.interiorPos.x), Math.round(world.interiorPos.y - 32));

  ctx.restore();
}
