import React, { useEffect, useRef } from 'react';

interface Star {
  rx: number;
  ry: number;
  size: number;
  phase: number;
}

interface CloudBand {
  x: number;
  yRatio: number;
  w: number;
  h: number;
  speed: number;
  tint: string;
  alpha: number;
}

interface Ember {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  phase: number;
  alpha: number;
}

interface Flower {
  rx: number;
  ry: number;
  petal: string;
  center: string;
  phase: number;
}

const FLOWERS: Flower[] = [
  { rx: 0.06, ry: 0.77, petal: '#f472b6', center: '#fef08a', phase: 0.4 },
  { rx: 0.14, ry: 0.86, petal: '#fef08a', center: '#ea580c', phase: 1.1 },
  { rx: 0.21, ry: 0.73, petal: '#ffffff', center: '#facc15', phase: 2.0 },
  { rx: 0.27, ry: 0.81, petal: '#fde047', center: '#d97706', phase: 2.8 },
  { rx: 0.71, ry: 0.88, petal: '#fb7185', center: '#fef08a', phase: 0.9 },
  { rx: 0.79, ry: 0.79, petal: '#fef08a', center: '#ea580c', phase: 1.7 },
  { rx: 0.93, ry: 0.84, petal: '#f472b6', center: '#ffffff', phase: 2.5 },
];

function drawVoxelOakTree(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  scale: number,
  sway: number,
  warmSun = false
) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);

  // Trunk
  ctx.fillStyle = '#5c381d';
  ctx.fillRect(-10, -20, 20, 56);
  ctx.fillStyle = '#7c4c29';
  ctx.fillRect(-7, -20, 7, 54);
  ctx.strokeStyle = '#291508';
  ctx.lineWidth = 2.5;
  ctx.strokeRect(-10, -20, 20, 56);

  ctx.translate(sway, 0);

  // Layered cubic foliage
  ctx.fillStyle = '#1f5e24';
  ctx.fillRect(-44, -68, 88, 52);
  ctx.strokeStyle = '#0f3613';
  ctx.lineWidth = 2.5;
  ctx.strokeRect(-44, -68, 88, 52);

  ctx.fillStyle = '#2e8b32';
  ctx.fillRect(-52, -56, 26, 36);
  ctx.fillRect(26, -56, 26, 36);
  ctx.strokeRect(-52, -56, 26, 36);
  ctx.strokeRect(26, -56, 26, 36);

  ctx.fillStyle = '#47b43f';
  ctx.fillRect(-34, -88, 68, 36);
  ctx.strokeRect(-34, -88, 68, 36);

  // Sunset rim highlights
  ctx.fillStyle = warmSun ? '#a3e635' : '#7ae05e';
  ctx.fillRect(-26, -82, 24, 10);
  ctx.fillRect(8, -74, 14, 8);
  ctx.fillStyle = '#fde047';
  ctx.globalAlpha = warmSun ? 0.36 : 0.2;
  ctx.fillRect(-34, -88, 12, 34);
  ctx.globalAlpha = 1;

  ctx.restore();
}

function drawHangingLantern(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  scale: number,
  pulse: number
) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);

  // Warm ambient glow
  const glow = ctx.createRadialGradient(0, 12, 2, 0, 12, 34);
  glow.addColorStop(0, `rgba(253, 224, 71, ${0.48 + pulse * 0.16})`);
  glow.addColorStop(0.5, `rgba(249, 115, 22, ${0.2 + pulse * 0.08})`);
  glow.addColorStop(1, 'rgba(249, 115, 22, 0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(0, 12, 34, 0, Math.PI * 2);
  ctx.fill();

  // Iron chain + frame
  ctx.fillStyle = '#1e293b';
  ctx.fillRect(-2, -10, 4, 12);
  ctx.fillRect(-8, 0, 16, 4);
  ctx.fillRect(-7, 20, 14, 4);
  ctx.fillStyle = '#fb923c';
  ctx.fillRect(-6, 4, 12, 16);
  ctx.fillStyle = '#fef08a';
  ctx.fillRect(-3, 7, 6, 10);

  ctx.restore();
}

function drawShadowDragon(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  scale: number,
  t: number
) {
  const flap = Math.sin(t * 4.4);
  const glideY = Math.sin(t * 1.4) * 7;

  ctx.save();
  ctx.translate(cx, cy + glideY);
  ctx.scale(scale, scale);

  // Faint violet dragon aura
  const aura = ctx.createRadialGradient(0, 0, 6, 0, 0, 74);
  aura.addColorStop(0, 'rgba(168, 85, 247, 0.28)');
  aura.addColorStop(1, 'rgba(168, 85, 247, 0)');
  ctx.fillStyle = aura;
  ctx.beginPath();
  ctx.arc(0, 0, 74, 0, Math.PI * 2);
  ctx.fill();

  // Back wing
  ctx.save();
  ctx.translate(-8, -8);
  ctx.rotate(-0.35 + flap * 0.38);
  ctx.fillStyle = '#2d1c42';
  ctx.strokeStyle = '#0f081a';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(-44, -26);
  ctx.lineTo(-68, -8);
  ctx.lineTo(-42, 8);
  ctx.lineTo(-22, 6);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.restore();

  // Tail segments
  for (let i = 0; i < 4; i++) {
    const tx = -26 - i * 11;
    const ty = 12 + i * 5 + Math.sin(t * 4.2 - i * 0.6) * 3;
    ctx.fillStyle = '#1d162b';
    ctx.fillRect(tx, ty, 10, 7);
    ctx.fillStyle = '#a855f7';
    ctx.fillRect(tx + 3, ty - 3, 4, 3);
  }

  // Body
  ctx.fillStyle = '#161124';
  ctx.fillRect(-26, -6, 38, 18);
  ctx.strokeStyle = '#3b2459';
  ctx.lineWidth = 2;
  ctx.strokeRect(-26, -6, 38, 18);

  // Spine crests
  ctx.fillStyle = '#c084fc';
  ctx.fillRect(-20, -10, 6, 4);
  ctx.fillRect(-9, -10, 6, 4);

  // Neck + horned head
  ctx.fillStyle = '#1b142c';
  ctx.fillRect(10, -10, 14, 12);
  ctx.fillRect(22, -13, 18, 13);
  ctx.fillRect(36, -8, 10, 8); // snout
  // Horns
  ctx.fillStyle = '#4c1d95';
  ctx.fillRect(22, -20, 5, 7);
  ctx.fillRect(30, -19, 5, 6);
  // Glowing magenta eye
  ctx.fillStyle = '#f0abfc';
  ctx.fillRect(31, -9, 5, 3);

  // Front wing
  ctx.save();
  ctx.translate(-2, -6);
  ctx.rotate(-0.2 - flap * 0.45);
  ctx.fillStyle = '#3b2259';
  ctx.strokeStyle = '#0c0714';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(-18, -36);
  ctx.lineTo(-56, -24);
  ctx.lineTo(-36, -2);
  ctx.lineTo(-14, 4);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  // Wing ribs
  ctx.strokeStyle = '#6b21a8';
  ctx.beginPath();
  ctx.moveTo(-18, -34);
  ctx.lineTo(-22, -4);
  ctx.moveTo(-38, -26);
  ctx.lineTo(-34, -2);
  ctx.stroke();
  ctx.restore();

  ctx.restore();
}

function drawFloatingCastleIsland(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  scale: number,
  t: number
) {
  const hover = Math.sin(t * 1.15) * 4;
  ctx.save();
  ctx.translate(cx, cy + hover);
  ctx.scale(scale, scale);

  // Floating stone underside spire
  ctx.fillStyle = '#475569';
  ctx.fillRect(-66, 12, 132, 24);
  ctx.fillStyle = '#334155';
  ctx.fillRect(-50, 34, 100, 24);
  ctx.fillRect(-32, 56, 64, 22);
  ctx.fillRect(-16, 76, 32, 18);

  // Top grass rim on sky island
  ctx.fillStyle = '#4cb244';
  ctx.fillRect(-72, 0, 144, 14);
  ctx.fillStyle = '#2e8b32';
  ctx.fillRect(-72, 10, 144, 6);

  // Voxel Castle Tower on Sky Island
  ctx.fillStyle = '#64748b';
  ctx.fillRect(-34, -76, 68, 76);
  ctx.fillStyle = '#94a3b8';
  ctx.fillRect(-20, -118, 40, 56);
  // Battlements & Roof spires
  ctx.fillStyle = '#475569';
  ctx.fillRect(-38, -84, 14, 12);
  ctx.fillRect(24, -84, 14, 12);
  ctx.fillStyle = '#4338ca';
  ctx.fillRect(-24, -132, 48, 16);
  ctx.fillRect(-14, -150, 28, 18);
  ctx.fillRect(-5, -166, 10, 16);

  // Warm Castle Windows
  ctx.fillStyle = '#fde047';
  ctx.fillRect(-8, -104, 10, 14);
  ctx.fillRect(-24, -60, 10, 14);
  ctx.fillRect(14, -60, 10, 14);

  // Glowing Purple Crystal Portal Arch
  const portalGlow = ctx.createRadialGradient(0, -18, 4, 0, -18, 36);
  portalGlow.addColorStop(0, 'rgba(216, 180, 254, 0.85)');
  portalGlow.addColorStop(1, 'rgba(126, 34, 206, 0)');
  ctx.fillStyle = portalGlow;
  ctx.beginPath();
  ctx.arc(0, -18, 36, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#1e1b4b';
  ctx.fillRect(-14, -36, 28, 36);
  const pulse = 0.72 + 0.28 * Math.sin(t * 4.5);
  ctx.fillStyle = `rgba(192, 132, 252, ${pulse})`;
  ctx.fillRect(-9, -31, 18, 31);
  ctx.fillStyle = '#f5d0fe';
  ctx.fillRect(-4, -26, 8, 20);

  // Cascading waterfall off the sky island
  const flowOffset = (t * 48) % 16;
  ctx.fillStyle = '#38bdf8';
  ctx.fillRect(16, 12, 24, 125);
  ctx.fillStyle = '#bae6fd';
  for (let fy = 12 + flowOffset; fy < 130; fy += 18) {
    ctx.fillRect(20, fy, 5, 10);
    ctx.fillRect(30, fy - 6, 4, 9);
  }
  // Mist at base of sky waterfall
  ctx.fillStyle = 'rgba(224, 242, 254, 0.55)';
  ctx.fillRect(8, 128, 40, 10);

  ctx.restore();
}

export const MenuWorldBackdrop: React.FC = () => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    let width = window.innerWidth;
    let height = window.innerHeight;
    let stars: Star[] = [];
    let clouds: CloudBand[] = [];
    let embers: Ember[] = [];

    const rebuildScenery = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      let seed = 7331;
      const rand = () => {
        seed = (seed * 16807) % 2147483647;
        return (seed - 1) / 2147483646;
      };

      stars = Array.from({ length: 28 }, () => ({
        rx: rand(),
        ry: 0.02 + rand() * 0.2,
        size: rand() > 0.7 ? 3 : 2,
        phase: rand() * Math.PI * 2,
      }));

      clouds = Array.from({ length: 6 }, (_, i) => ({
        x: (i / 6) * width + rand() * 70,
        yRatio: 0.1 + rand() * 0.24,
        w: 84 + rand() * 88,
        h: 16 + rand() * 10,
        speed: 6 + rand() * 7,
        tint: i % 2 === 0 ? '#f4a29e' : '#c4b5fd',
        alpha: 0.28 + rand() * 0.16,
      }));

      embers = Array.from({ length: 30 }, () => ({
        x: rand() * width,
        y: rand() * height,
        vx: (rand() - 0.5) * 12,
        vy: -10 - rand() * 16,
        size: rand() > 0.65 ? 4 : 3,
        color: rand() > 0.35 ? '#fde047' : '#fb923c',
        phase: rand() * Math.PI * 2,
        alpha: 0.4 + rand() * 0.5,
      }));
    };

    rebuildScenery();
    window.addEventListener('resize', rebuildScenery);

    let raf = 0;
    const startTime = performance.now();

    const drawFrame = (now: number) => {
      const t = (now - startTime) * 0.001;
      const dt = 0.016;
      const isNarrow = width < 640;

      // 1. Rich Twilight-to-Golden Sunset Sky Gradient
      const skyGrad = ctx.createLinearGradient(0, 0, 0, height * 0.7);
      skyGrad.addColorStop(0, '#1e1b66');
      skyGrad.addColorStop(0.28, '#53338e');
      skyGrad.addColorStop(0.55, '#b64d7d');
      skyGrad.addColorStop(0.8, '#f07c39');
      skyGrad.addColorStop(1, '#fde047');
      ctx.fillStyle = skyGrad;
      ctx.fillRect(0, 0, width, height);

      // 2. Subtle top twilight stars
      for (const s of stars) {
        const tw = reducedMotion ? 0.65 : 0.35 + 0.65 * Math.sin(t * 2.4 + s.phase);
        ctx.fillStyle = '#fef9c3';
        ctx.globalAlpha = tw * 0.7;
        ctx.fillRect(Math.round(s.rx * width), Math.round(s.ry * height), s.size, s.size);
      }
      ctx.globalAlpha = 1;

      // 3. Horizon Square Sunset Sun + Radial Golden Rays
      const sunX = width * 0.5;
      const sunY = height * 0.49;
      const sunGlow = ctx.createRadialGradient(sunX, sunY, 12, sunX, sunY, Math.max(width, height) * 0.5);
      sunGlow.addColorStop(0, 'rgba(255, 251, 235, 0.92)');
      sunGlow.addColorStop(0.25, 'rgba(253, 224, 71, 0.5)');
      sunGlow.addColorStop(0.6, 'rgba(249, 115, 22, 0.16)');
      sunGlow.addColorStop(1, 'rgba(249, 115, 22, 0)');
      ctx.fillStyle = sunGlow;
      ctx.fillRect(0, 0, width, height);

      const sunSz = isNarrow ? 34 : 52;
      ctx.fillStyle = '#fef9c3';
      ctx.fillRect(sunX - sunSz / 2, sunY - sunSz / 2, sunSz, sunSz);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(sunX - sunSz * 0.32, sunY - sunSz * 0.32, sunSz * 0.64, sunSz * 0.64);

      // 4. Drifting Sunset Voxel Clouds
      for (const c of clouds) {
        if (!reducedMotion) {
          c.x += c.speed * dt;
          if (c.x - c.w > width + 50) c.x = -c.w - 50;
        }
        const cy = Math.round(c.yRatio * height);
        ctx.fillStyle = c.tint;
        ctx.globalAlpha = c.alpha;
        ctx.fillRect(Math.round(c.x), cy, Math.round(c.w), Math.round(c.h));
        ctx.fillRect(Math.round(c.x + c.w * 0.18), cy - 10, Math.round(c.w * 0.58), 12);
      }
      ctx.globalAlpha = 1;

      // 5. Distant Mountain Ridge & Horizon Citadel
      const horizonY = height * 0.54;
      ctx.fillStyle = '#3b2b68';
      ctx.beginPath();
      ctx.moveTo(0, horizonY + 80);
      ctx.lineTo(0, horizonY);
      ctx.lineTo(width * 0.16, horizonY - 54);
      ctx.lineTo(width * 0.34, horizonY - 12);
      ctx.lineTo(width * 0.52, horizonY - 26);
      ctx.lineTo(width * 0.68, horizonY - 62);
      ctx.lineTo(width * 0.86, horizonY - 18);
      ctx.lineTo(width, horizonY - 44);
      ctx.lineTo(width, horizonY + 80);
      ctx.closePath();
      ctx.fill();

      // Distant background castle spires right-center
      ctx.fillStyle = '#473672';
      const castX = width * 0.72;
      ctx.fillRect(castX - 24, horizonY - 58, 48, 60);
      ctx.fillRect(castX - 36, horizonY - 40, 16, 42);
      ctx.fillRect(castX + 20, horizonY - 72, 16, 74);
      ctx.fillStyle = '#fbbf24';
      ctx.fillRect(castX - 4, horizonY - 42, 6, 8);
      ctx.fillRect(castX + 25, horizonY - 56, 6, 8);

      // 6. Animated Voxel Shadow Dragon (Upper-Left Sky)
      drawShadowDragon(
        ctx,
        width * (isNarrow ? 0.17 : 0.16),
        height * (isNarrow ? 0.2 : 0.22),
        isNarrow ? 0.65 : 0.96,
        reducedMotion ? 0 : t
      );

      // 7. Upper-Right Floating Castle & Glowing Portal Sky Island
      drawFloatingCastleIsland(
        ctx,
        width * (isNarrow ? 0.85 : 0.87),
        height * (isNarrow ? 0.25 : 0.27),
        isNarrow ? 0.56 : 0.92,
        reducedMotion ? 0 : t
      );

      // 8. Midground Lush Sunset Meadow & Shimmering River
      const valleyTop = height * 0.54;
      const valleyGrad = ctx.createLinearGradient(0, valleyTop, 0, height);
      valleyGrad.addColorStop(0, '#3a8c32');
      valleyGrad.addColorStop(0.5, '#2b6d29');
      valleyGrad.addColorStop(1, '#1b471e');
      ctx.fillStyle = valleyGrad;
      ctx.fillRect(0, valleyTop, width, height - valleyTop);

      // Golden River Pool Center-Right
      const riverGrad = ctx.createLinearGradient(0, valleyTop, 0, height);
      riverGrad.addColorStop(0, '#fde047');
      riverGrad.addColorStop(0.45, '#38bdf8');
      riverGrad.addColorStop(1, '#0284c7');
      ctx.fillStyle = riverGrad;
      ctx.fillRect(width * 0.58, height * 0.62, width * 0.42, height * 0.26);

      // Cozy Left Timber Cottage with Glowing Window
      const cotX = width * (isNarrow ? 0.04 : 0.08);
      const cotY = height * 0.49;
      const cotS = isNarrow ? 0.68 : 1.0;
      ctx.save();
      ctx.translate(cotX, cotY);
      ctx.scale(cotS, cotS);
      ctx.fillStyle = '#5c381d';
      ctx.fillRect(-38, -28, 76, 52);
      ctx.fillStyle = '#9a5b25';
      ctx.fillRect(-44, -44, 88, 18);
      ctx.fillRect(-30, -56, 60, 14);
      ctx.fillStyle = '#fde047';
      ctx.fillRect(-16, -12, 16, 16);
      ctx.fillRect(10, -12, 14, 14);
      ctx.restore();

      // 9. Foreground Stepped Grassy Cliffs (Left Platform + Right Waterfall Bank)
      // Left Cliff & Stone Blocks
      const leftCliffW = width * (isNarrow ? 0.36 : 0.32);
      const leftCliffY = height * 0.68;
      ctx.fillStyle = '#4c301b';
      ctx.fillRect(0, leftCliffY, leftCliffW, height - leftCliffY);
      ctx.fillStyle = '#6c4427';
      ctx.fillRect(0, leftCliffY + 12, leftCliffW - 14, height - leftCliffY);
      // Grass cap
      ctx.fillStyle = '#4cb244';
      ctx.fillRect(0, leftCliffY - 12, leftCliffW + 8, 16);
      ctx.fillStyle = '#84e865';
      ctx.fillRect(0, leftCliffY - 12, leftCliffW - 16, 6);

      // Right Mossy Cliff + Foreground Waterfall
      const rightCliffX = width * (isNarrow ? 0.68 : 0.72);
      const rightCliffY = height * 0.66;
      ctx.fillStyle = '#4c301b';
      ctx.fillRect(rightCliffX, rightCliffY, width - rightCliffX, height - rightCliffY);
      ctx.fillStyle = '#4cb244';
      ctx.fillRect(rightCliffX - 8, rightCliffY - 10, width - rightCliffX + 12, 15);

      // Foreground animated waterfall on right
      const wfX = width * (isNarrow ? 0.8 : 0.83);
      const wfW = isNarrow ? 34 : 52;
      const wfTop = rightCliffY + 2;
      const wfH = height * 0.24;
      ctx.fillStyle = '#0ea5e9';
      ctx.fillRect(wfX, wfTop, wfW, wfH);
      ctx.fillStyle = '#7dd3fc';
      const streamOff = reducedMotion ? 0 : (t * 64) % 20;
      for (let sy = wfTop + streamOff; sy < wfTop + wfH - 8; sy += 20) {
        ctx.fillRect(wfX + 6, sy, 6, 12);
        ctx.fillRect(wfX + wfW * 0.56, sy - 8, 5, 11);
      }
      // Foam pool at bottom
      ctx.fillStyle = 'rgba(224, 242, 254, 0.78)';
      ctx.fillRect(wfX - 10, wfTop + wfH - 8, wfW + 20, 14);

      // Wooden Fences on Foreground Cliffs
      ctx.fillStyle = '#7c4c29';
      for (let fx = width * 0.11; fx < width * 0.3; fx += 24) {
        ctx.fillRect(fx, height * 0.85, 7, 26);
      }
      ctx.fillRect(width * 0.1, height * 0.87, width * 0.2, 5);
      ctx.fillRect(width * 0.1, height * 0.92, width * 0.2, 5);

      for (let fx = width * 0.74; fx < width * 0.94; fx += 24) {
        ctx.fillRect(fx, height * 0.85, 7, 26);
      }
      ctx.fillRect(width * 0.73, height * 0.87, width * 0.22, 5);
      ctx.fillRect(width * 0.73, height * 0.92, width * 0.22, 5);

      // 10. Trees + Hanging Glowing Lanterns
      const swayA = reducedMotion ? 0 : Math.sin(t * 1.4) * 3;
      const swayB = reducedMotion ? 0 : Math.sin(t * 1.3 + 1.5) * 3;
      const tScale = isNarrow ? 0.62 : 0.96;

      drawVoxelOakTree(ctx, width * 0.05, height * 0.44, tScale * 0.95, swayA, true);
      drawVoxelOakTree(ctx, width * 0.94, height * 0.56, tScale * 1.05, swayB, true);
      drawVoxelOakTree(ctx, width * 0.24, height * 0.48, tScale * 0.68, swayB, true);

      const pulse = reducedMotion ? 0.5 : 0.5 + 0.5 * Math.sin(t * 3.8);
      drawHangingLantern(ctx, width * 0.06, height * 0.65, isNarrow ? 0.8 : 1.05, pulse);
      drawHangingLantern(ctx, width * 0.92, height * 0.61, isNarrow ? 0.75 : 0.95, 1 - pulse);

      // 11. Swaying Foreground Wildflowers
      for (const f of FLOWERS) {
        const fx = f.rx * width;
        const fy = f.ry * height;
        const sway = reducedMotion ? 0 : Math.sin(t * 2.1 + f.phase) * 2;
        ctx.save();
        ctx.translate(fx, fy);
        ctx.fillStyle = '#14532d';
        ctx.fillRect(-1, -4, 2, 7);
        ctx.translate(sway, 0);
        ctx.fillStyle = f.petal;
        ctx.fillRect(-5, -8, 4, 4);
        ctx.fillRect(1, -8, 4, 4);
        ctx.fillRect(-5, -2, 4, 4);
        ctx.fillRect(1, -2, 4, 4);
        ctx.fillStyle = f.center;
        ctx.fillRect(-2, -5, 4, 4);
        ctx.restore();
      }

      // 12. Rising Golden Sunset Fireflies / Embers
      for (const e of embers) {
        if (!reducedMotion) {
          e.x += e.vx * dt;
          e.y += e.vy * dt;
          if (e.y < -10) {
            e.y = height + 10;
            e.x = (e.x + width * 0.43) % width;
          }
        }
        const glowA = reducedMotion ? 0.5 : 0.4 + 0.6 * Math.sin(t * 3.2 + e.phase);
        ctx.fillStyle = e.color;
        ctx.globalAlpha = e.alpha * glowA;
        ctx.fillRect(Math.round(e.x), Math.round(e.y), e.size, e.size);
      }
      ctx.globalAlpha = 1;

      if (!reducedMotion) {
        raf = requestAnimationFrame(drawFrame);
      }
    };

    if (reducedMotion) {
      drawFrame(startTime);
    } else {
      raf = requestAnimationFrame(drawFrame);
    }

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', rebuildScenery);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="fixed inset-0 w-full h-full pointer-events-none select-none"
    />
  );
};
