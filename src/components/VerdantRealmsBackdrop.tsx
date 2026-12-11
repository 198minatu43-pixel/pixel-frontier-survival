import React, { useEffect, useRef } from 'react';

interface Cloud {
  x: number;
  y: number;
  w: number;
  speed: number;
}

interface Bird {
  rx: number;
  ry: number;
  phase: number;
  speed: number;
}

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  phase: number;
}

function drawVoxelCloud(ctx: CanvasRenderingContext2D, x: number, y: number, w: number) {
  ctx.fillStyle = 'rgba(255, 255, 255, 0.92)';
  ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(w * 0.24));
  ctx.fillRect(Math.round(x + w * 0.16), Math.round(y - w * 0.14), Math.round(w * 0.56), Math.round(w * 0.18));
  ctx.fillRect(Math.round(x + w * 0.42), Math.round(y - w * 0.22), Math.round(w * 0.28), Math.round(w * 0.14));
  ctx.fillStyle = 'rgba(186, 230, 253, 0.65)';
  ctx.fillRect(Math.round(x + 4), Math.round(y + w * 0.18), Math.round(w - 8), Math.round(w * 0.08));
}

function drawCastle(
  ctx: CanvasRenderingContext2D,
  cx: number,
  baseY: number,
  scale: number,
  t: number
) {
  ctx.save();
  ctx.translate(cx, baseY);
  ctx.scale(scale, scale);

  // Rocky castle cliff base
  ctx.fillStyle = '#64748b';
  ctx.fillRect(-130, -24, 260, 110);
  ctx.fillStyle = '#475569';
  ctx.fillRect(-115, 0, 230, 90);
  ctx.fillStyle = '#4ade80';
  ctx.fillRect(-130, -28, 260, 10);
  ctx.fillStyle = '#22c55e';
  ctx.fillRect(-105, -20, 48, 8);
  ctx.fillRect(55, -18, 56, 8);

  const drawTower = (tx: number, tw: number, th: number, roofColor: string, flagColor?: string) => {
    // Tower body
    ctx.fillStyle = '#cbd5e1';
    ctx.fillRect(tx - tw / 2, -26 - th, tw, th);
    // Shaded right edge
    ctx.fillStyle = '#94a3b8';
    ctx.fillRect(tx + tw / 2 - tw * 0.28, -26 - th, tw * 0.28, th);
    // Stone trim bricks
    ctx.fillStyle = '#64748b';
    ctx.fillRect(tx - tw / 2 - 2, -26 - th, tw + 4, 6);
    // Window slit
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(tx - 3, -26 - th * 0.62, 6, 12);
    ctx.fillStyle = '#fde047';
    ctx.fillRect(tx - 2, -26 - th * 0.62 + 2, 4, 8);

    // Pointed roof
    ctx.fillStyle = roofColor;
    ctx.beginPath();
    ctx.moveTo(tx - tw / 2 - 5, -26 - th);
    ctx.lineTo(tx, -26 - th - tw * 0.88);
    ctx.lineTo(tx + tw / 2 + 5, -26 - th);
    ctx.closePath();
    ctx.fill();

    // Flagpole & waving banner
    if (flagColor) {
      const topY = -26 - th - tw * 0.88;
      ctx.fillStyle = '#fef3c7';
      ctx.fillRect(tx - 1, topY - 18, 2, 18);
      const wave = Math.sin(t * 4.5 + tx * 0.05) * 3;
      ctx.fillStyle = flagColor;
      ctx.fillRect(tx + 1, topY - 17, 15, 7);
      ctx.fillRect(tx + 12, topY - 17 + wave * 0.4, 6, 6);
    }
  };

  // Back outer spires
  drawTower(-76, 30, 74, '#2563eb', '#ef4444');
  drawTower(74, 30, 72, '#2563eb', '#f59e0b');
  // Grand central keep
  ctx.fillStyle = '#e2e8f0';
  ctx.fillRect(-52, -104, 104, 78);
  ctx.fillStyle = '#94a3b8';
  ctx.fillRect(22, -104, 30, 78);
  // Battlements
  for (let bx = -50; bx <= 42; bx += 14) {
    ctx.fillStyle = '#cbd5e1';
    ctx.fillRect(bx, -112, 9, 8);
  }
  // Tall center spire
  drawTower(0, 38, 128, '#1d4ed8', '#ef4444');
  // Front corner turrets
  drawTower(-46, 26, 86, '#3b82f6');
  drawTower(46, 26, 86, '#3b82f6');

  // Arched golden gatehouse
  ctx.fillStyle = '#78350f';
  ctx.fillRect(-16, -62, 32, 36);
  ctx.fillStyle = '#fbbf24';
  ctx.fillRect(-14, -64, 28, 6);
  ctx.fillStyle = '#451a03';
  ctx.fillRect(-10, -56, 20, 30);

  ctx.restore();
}

function drawTree(ctx: CanvasRenderingContext2D, x: number, y: number, scale: number, sway: number) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);

  // Shadow
  ctx.fillStyle = 'rgba(15, 50, 18, 0.28)';
  ctx.fillRect(-26, 20, 52, 12);

  // Trunk
  ctx.fillStyle = '#5c3a21';
  ctx.fillRect(-7, -10, 14, 34);
  ctx.fillStyle = '#7c4f2d';
  ctx.fillRect(-4, -10, 5, 32);

  // Canopy
  ctx.translate(sway, 0);
  ctx.fillStyle = '#1f6e27';
  ctx.fillRect(-28, -42, 56, 36);
  ctx.fillStyle = '#2f9137';
  ctx.fillRect(-22, -58, 44, 30);
  ctx.fillStyle = '#52c445';
  ctx.fillRect(-16, -54, 20, 12);
  ctx.fillRect(4, -38, 16, 10);

  ctx.restore();
}

export const VerdantRealmsBackdrop: React.FC = () => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    let w = window.innerWidth;
    let h = window.innerHeight;
    let clouds: Cloud[] = [];
    let particles: Particle[] = [];
    const birds: Bird[] = [
      { rx: 0.56, ry: 0.14, phase: 0.2, speed: 1.5 },
      { rx: 0.59, ry: 0.17, phase: 1.4, speed: 1.7 },
    ];

    const rebuild = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = window.innerWidth;
      h = window.innerHeight;
      canvas.width = Math.floor(w * dpr);
      canvas.height = Math.floor(h * dpr);
      canvas.style.width = `${w}px`;
      canvas.style.height = `${h}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      clouds = [
        { x: w * 0.14, y: h * 0.13, w: 120, speed: 7 },
        { x: w * 0.42, y: h * 0.09, w: 145, speed: 5 },
        { x: w * 0.72, y: h * 0.15, w: 115, speed: 8 },
      ];

      particles = Array.from({ length: 28 }, (_, i) => ({
        x: ((i * 97) % w),
        y: ((i * 53) % h),
        vx: ((i % 5) - 2) * 5,
        vy: -7 - (i % 4) * 3,
        size: 3 + (i % 3),
        color: i % 3 === 0 ? '#fef08a' : i % 3 === 1 ? '#bae6fd' : '#bbf7d0',
        phase: i * 0.7,
      }));
    };

    rebuild();
    window.addEventListener('resize', rebuild);

    let raf = 0;
    const start = performance.now();

    const render = (now: number) => {
      const t = (now - start) * 0.001;
      const dt = 0.016;

      // 1. Bright daytime sky gradient
      const skyGrad = ctx.createLinearGradient(0, 0, 0, h * 0.58);
      skyGrad.addColorStop(0, '#1d4ed8');
      skyGrad.addColorStop(0.5, '#38bdf8');
      skyGrad.addColorStop(1, '#bae6fd');
      ctx.fillStyle = skyGrad;
      ctx.fillRect(0, 0, w, h * 0.62);

      // Sunburst behind castle
      const sunGrad = ctx.createRadialGradient(w * 0.5, h * 0.34, 15, w * 0.5, h * 0.34, Math.max(w, h) * 0.38);
      sunGrad.addColorStop(0, 'rgba(254, 249, 195, 0.58)');
      sunGrad.addColorStop(1, 'rgba(254, 249, 195, 0)');
      ctx.fillStyle = sunGrad;
      ctx.fillRect(0, 0, w, h * 0.65);

      // 2. Fluffy voxel clouds
      for (const c of clouds) {
        if (!reducedMotion) {
          c.x += c.speed * dt;
          if (c.x - 40 > w) c.x = -c.w - 40;
        }
        drawVoxelCloud(ctx, c.x, c.y, c.w);
      }

      // 3. Distant voxel mountain ridges
      ctx.fillStyle = '#60a5fa';
      ctx.fillRect(0, h * 0.44, w, h * 0.2);
      const peaks = [0.08, 0.24, 0.4, 0.62, 0.78, 0.93];
      for (let i = 0; i < peaks.length; i++) {
        const px = peaks[i] * w;
        const pw = w * 0.24;
        const ph = h * (0.1 + (i % 2) * 0.05);
        ctx.fillStyle = i % 2 === 0 ? '#4f7fc4' : '#3b6cb5';
        ctx.fillRect(px - pw * 0.5, h * 0.46 - ph, pw, ph + 40);
        ctx.fillStyle = '#e0f2fe';
        ctx.fillRect(px - pw * 0.16, h * 0.46 - ph, pw * 0.32, 10);
      }

      // 4. Grand Central Voxel Castle on Cliff
      const castleScale = w < 640 ? 0.72 : Math.min(1.15, w / 1150);
      drawCastle(ctx, w * 0.5, h * 0.48, castleScale, reducedMotion ? 0 : t);

      // 5. Lush Green Meadow & Rolling Hills
      const grassGrad = ctx.createLinearGradient(0, h * 0.52, 0, h);
      grassGrad.addColorStop(0, '#58bd44');
      grassGrad.addColorStop(0.45, '#46a336');
      grassGrad.addColorStop(1, '#317b24');
      ctx.fillStyle = grassGrad;
      ctx.fillRect(0, h * 0.52, w, h * 0.48);

      // Waterfall & sparkling river right beside castle cliff
      const wfX = w * 0.5 + 78 * castleScale;
      const wfTop = h * 0.45;
      const wfW = Math.max(24, 34 * castleScale);
      const wfH = h * 0.2;
      ctx.fillStyle = '#0ea5e9';
      ctx.fillRect(wfX, wfTop, wfW, wfH);
      ctx.fillStyle = '#7dd3fc';
      for (let row = 0; row < 6; row++) {
        const ry = wfTop + ((row * 18 + (reducedMotion ? 0 : t * 48)) % wfH);
        ctx.fillRect(wfX + 4 + (row % 2) * 8, ry, wfW * 0.42, 7);
      }
      // Pond / river basin
      ctx.fillStyle = '#0284c7';
      ctx.fillRect(wfX - 38, wfTop + wfH - 6, wfW + 130, 26);
      ctx.fillStyle = '#bae6fd';
      ctx.fillRect(wfX - 18, wfTop + wfH - 4, wfW + 30, 6);

      // 6. Central Cobblestone Stone Pathway leading toward Castle
      const pathTopY = h * 0.62;
      const pathBotY = h;
      ctx.fillStyle = '#2d6820';
      ctx.beginPath();
      ctx.moveTo(w * 0.5 - 48, pathTopY);
      ctx.lineTo(w * 0.5 + 48, pathTopY);
      ctx.lineTo(w * 0.5 + 150, pathBotY);
      ctx.lineTo(w * 0.5 - 150, pathBotY);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = '#c4a47c';
      ctx.beginPath();
      ctx.moveTo(w * 0.5 - 38, pathTopY);
      ctx.lineTo(w * 0.5 + 38, pathTopY);
      ctx.lineTo(w * 0.5 + 134, pathBotY);
      ctx.lineTo(w * 0.5 - 134, pathBotY);
      ctx.closePath();
      ctx.fill();

      // Cobble stepping stones along the path
      for (let row = 0; row < 8; row++) {
        const py = pathTopY + 12 + row * ((pathBotY - pathTopY) / 8);
        const spread = 24 + row * 12;
        ctx.fillStyle = row % 2 === 0 ? '#94a3b8' : '#cbd5e1';
        ctx.fillRect(w * 0.5 - spread * 0.7, py, 22 + row * 3, 12);
        ctx.fillRect(w * 0.5 + spread * 0.1, py + 4, 24 + row * 3, 12);
      }

      // 7. Voxel Trees framing center valley
      const treeScale = w < 640 ? 0.65 : 0.98;
      const sway1 = reducedMotion ? 0 : Math.sin(t * 1.4) * 2.5;
      const sway2 = reducedMotion ? 0 : Math.sin(t * 1.3 + 1.7) * 2.5;
      drawTree(ctx, w * 0.36, h * 0.6, treeScale * 0.9, sway1);
      drawTree(ctx, w * 0.64, h * 0.61, treeScale * 0.95, sway2);
      drawTree(ctx, w * 0.08, h * 0.65, treeScale * 1.05, sway2);
      drawTree(ctx, w * 0.92, h * 0.66, treeScale * 1.05, sway1);

      // Wooden fence & warm lanterns flanking center signpost
      const signY = h * 0.66;
      const signScale = w < 640 ? 0.76 : 1;
      ctx.save();
      ctx.translate(w * 0.5, signY);
      ctx.scale(signScale, signScale);

      // Fence posts
      ctx.fillStyle = '#78350f';
      ctx.fillRect(-130, 8, 260, 6);
      ctx.fillRect(-130, 22, 260, 6);
      for (const fx of [-120, -82, 82, 120]) {
        ctx.fillStyle = '#92400e';
        ctx.fillRect(fx - 5, -2, 10, 42);
      }

      // Lanterns with warm glow
      const flicker = reducedMotion ? 1 : 0.85 + 0.15 * Math.sin(t * 6);
      for (const lx of [-102, 102]) {
        const lg = ctx.createRadialGradient(lx, 12, 2, lx, 12, 34 * flicker);
        lg.addColorStop(0, 'rgba(253, 224, 71, 0.75)');
        lg.addColorStop(1, 'rgba(253, 224, 71, 0)');
        ctx.fillStyle = lg;
        ctx.fillRect(lx - 34, -22, 68, 68);
        ctx.fillStyle = '#334155';
        ctx.fillRect(lx - 6, 4, 12, 16);
        ctx.fillStyle = '#fef08a';
        ctx.fillRect(lx - 4, 7, 8, 10);
      }

      // Wooden "Explore / Build / Survive" Signboard
      ctx.fillStyle = '#5c3416';
      ctx.fillRect(-8, 16, 16, 36);
      ctx.fillStyle = '#9a5422';
      ctx.fillRect(-62, -32, 124, 56);
      ctx.strokeStyle = '#451a03';
      ctx.lineWidth = 3;
      ctx.strokeRect(-62, -32, 124, 56);
      ctx.fillStyle = '#fde68a';
      ctx.font = 'bold 13px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('Explore', 0, -14);
      ctx.fillText('Build', 0, 2);
      ctx.fillText('Survive', 0, 18);
      ctx.restore();

      // 8. Soaring white birds near castle sky
      for (const b of birds) {
        const bx = b.rx * w + (reducedMotion ? 0 : Math.sin(t * 0.4 + b.phase) * 28);
        const by = b.ry * h + (reducedMotion ? 0 : Math.cos(t * 0.7 + b.phase) * 9);
        const wing = reducedMotion ? 3 : Math.sin(t * 7 + b.phase) * 4;
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.moveTo(bx - 7, by - wing);
        ctx.lineTo(bx, by);
        ctx.lineTo(bx + 7, by - wing);
        ctx.stroke();
      }

      // 9. Wildflowers in foreground grass
      const flowerColors = ['#fef08a', '#fb7185', '#f472b6', '#60a5fa'];
      for (let i = 0; i < 12; i++) {
        const fx = ((i * 0.085 + 0.05) % 0.92) * w;
        const fy = h * (0.74 + ((i * 7) % 5) * 0.05);
        if (Math.abs(fx - w * 0.5) < 95) continue;
        ctx.fillStyle = flowerColors[i % flowerColors.length];
        ctx.fillRect(fx - 3, fy - 3, 6, 6);
        ctx.fillStyle = '#fef9c3';
        ctx.fillRect(fx - 1, fy - 1, 2, 2);
      }

      // 10. Floating sunlit sparkles
      for (const p of particles) {
        if (!reducedMotion) {
          p.x += p.vx * dt;
          p.y += p.vy * dt;
          if (p.y < -10) {
            p.y = h + 10;
            p.x = (p.x + w * 0.23) % w;
          }
        }
        ctx.globalAlpha = reducedMotion ? 0.45 : 0.35 + 0.5 * Math.abs(Math.sin(t * 2.4 + p.phase));
        ctx.fillStyle = p.color;
        ctx.fillRect(Math.round(p.x), Math.round(p.y), p.size, p.size);
      }
      ctx.globalAlpha = 1;

      if (!reducedMotion) {
        raf = requestAnimationFrame(render);
      }
    };

    if (reducedMotion) {
      render(start);
    } else {
      raf = requestAnimationFrame(render);
    }

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', rebuild);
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
