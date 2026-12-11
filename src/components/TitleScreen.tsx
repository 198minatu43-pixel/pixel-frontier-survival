import React, { useEffect, useRef } from 'react';
import { soundEngine } from '../game/audio';
import { drawAnimal, drawCrop, drawFarmhouse, drawMarketStall } from '../game/sprites';
import { AnimalEntity } from '../game/types';

interface TitleScreenProps {
  onTapStart: () => void;
}

export const TitleScreen: React.FC<TitleScreenProps> = ({ onTapStart }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const demoAnimals: AnimalEntity[] = [
      {
        id: 'd1',
        type: 'cow',
        name: 'Daisy',
        x: 0.25,
        y: 0.72,
        vx: 0.025,
        vy: 0,
        dir: 'right',
        animTimer: 0,
        state: 'walk',
        stateTimer: 3,
        hunger: 100,
        produceProgress: 1,
        hasProduce: true,
        heartTimer: 0,
        hitFlash: 0,
      },
      {
        id: 'd2',
        type: 'goat',
        name: 'Pip',
        x: 0.72,
        y: 0.74,
        vx: -0.03,
        vy: 0,
        dir: 'left',
        animTimer: 1,
        state: 'walk',
        stateTimer: 3,
        hunger: 100,
        produceProgress: 0.5,
        hasProduce: false,
        heartTimer: 0,
        hitFlash: 0,
      },
      {
        id: 'd3',
        type: 'hen',
        name: 'Clover',
        x: 0.56,
        y: 0.77,
        vx: 0.035,
        vy: 0,
        dir: 'right',
        animTimer: 2,
        state: 'walk',
        stateTimer: 2,
        hunger: 100,
        produceProgress: 1,
        hasProduce: true,
        heartTimer: 0,
        hitFlash: 0,
      },
    ];

    let raf = 0;
    let last = performance.now();

    const resize = () => {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
    };
    resize();
    window.addEventListener('resize', resize);

    const loop = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      const t = now / 1000;
      const w = canvas.width;
      const h = canvas.height;

      ctx.imageSmoothingEnabled = false;

      // Twilight sunset sky gradient
      const sky = ctx.createLinearGradient(0, 0, 0, h * 0.65);
      sky.addColorStop(0, '#0f172a');
      sky.addColorStop(0.5, '#1e293b');
      sky.addColorStop(0.85, '#7c2d12');
      sky.addColorStop(1, '#d97706');
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, w, h);

      // Pixel Stars & Moon
      ctx.fillStyle = '#fef08a';
      for (let i = 0; i < 36; i++) {
        const sx = ((i * 197) % 100) * 0.01 * w;
        const sy = ((i * 89) % 45) * 0.01 * h;
        const twinkle = Math.sin(t * 2 + i) > 0.2 ? 3 : 2;
        ctx.fillRect(Math.round(sx), Math.round(sy), twinkle, twinkle);
      }
      ctx.fillStyle = '#fef9c3';
      ctx.fillRect(Math.round(w * 0.82), Math.round(h * 0.14), 38, 38);
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(Math.round(w * 0.82 + 10), Math.round(h * 0.14 + 4), 28, 28);

      // Distant Pixel Mountains & Dark Forest Silhouette
      const horizonY = Math.round(h * 0.56);
      ctx.fillStyle = '#14241b';
      for (let x = 0; x < w; x += 28) {
        const peak = Math.sin(x * 0.015) * 26 + Math.cos(x * 0.04) * 14;
        ctx.fillRect(x, horizonY - 38 - peak, 30, 60 + peak);
      }

      // Rolling Meadow Ground
      ctx.fillStyle = '#2d5a34';
      ctx.fillRect(0, horizonY, w, h - horizonY);
      ctx.fillStyle = '#3b7341';
      ctx.fillRect(0, horizonY + 18, w, h - horizonY);

      // Pixel Fence & Crop Row
      const scale = w < 640 ? 1.5 : 2.1;
      ctx.save();
      ctx.scale(scale, scale);
      const sw = w / scale;
      const sh = h / scale;
      const groundY = sh * 0.62;

      drawFarmhouse(ctx, sw * 0.28, groundY, true, t);
      drawMarketStall(ctx, sw * 0.74, groundY + 6, t);

      // Glowing Rare Crops Row
      const crops: ('wheat' | 'moonberry' | 'sunblossom' | 'crystalroot' | 'emberchili')[] = [
        'wheat',
        'moonberry',
        'sunblossom',
        'crystalroot',
        'emberchili',
      ];
      for (let i = 0; i < 5; i++) {
        const cx = sw * 0.42 + i * 26;
        const cy = sh * 0.72;
        ctx.fillStyle = '#5c3a21';
        ctx.fillRect(cx - 10, cy - 6, 20, 14);
        drawCrop(ctx, crops[i], 1, cx, cy, t);
      }

      // Wandering Animals
      for (const a of demoAnimals) {
        a.animTimer += dt;
        a.x += a.vx * dt;
        if (a.x < 0.14) {
          a.x = 0.14;
          a.vx = Math.abs(a.vx);
          a.dir = 'right';
        } else if (a.x > 0.86) {
          a.x = 0.86;
          a.vx = -Math.abs(a.vx);
          a.dir = 'left';
        }
        drawAnimal(ctx, a, sw * a.x, sh * a.y);
      }

      ctx.restore();

      // Subtle fireflies
      for (let i = 0; i < 14; i++) {
        const fx = (Math.sin(t * 0.6 + i * 2) * 0.4 + 0.5) * w;
        const fy = h * 0.52 + Math.cos(t * 0.9 + i * 3) * (h * 0.18);
        ctx.fillStyle = `rgba(253, 224, 71, ${0.4 + Math.sin(t * 4 + i) * 0.35})`;
        ctx.fillRect(Math.round(fx), Math.round(fy), 4, 4);
      }

      raf = requestAnimationFrame(loop);
    };

    raf = requestAnimationFrame(loop);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', resize);
    };
  }, []);

  const handleStart = () => {
    soundEngine.playTapStart();
    soundEngine.setMusicMode('menu');
    onTapStart();
  };

  return (
    <div
      onClick={handleStart}
      className="fixed inset-0 z-40 cursor-pointer select-none overflow-hidden"
    >
      <canvas ref={canvasRef} className="block w-full h-full pixelated" />

      {/* Top Scrim & Title Lockup */}
      <div className="absolute inset-0 bg-gradient-to-b from-black/55 via-transparent to-black/75 flex flex-col items-center justify-between py-12 sm:py-16 px-6 text-center pointer-events-none">
        <div className="mt-2 sm:mt-4">
          <p className="text-xs sm:text-sm tracking-[0.26em] uppercase text-[#fde68a] font-medium mb-2">
            Sushil Dev Presents
          </p>
          <h1 className="font-pixel text-4xl sm:text-6xl md:text-7xl text-[#fef3c7] drop-shadow-[0_4px_0_#27170e] tracking-tight text-balance">
            VERDANT BASTION
          </h1>
          <p className="mt-3 text-sm sm:text-base text-[#e2e8f0] max-w-lg mx-auto">
            Cultivate rare crops, tend cows, goats &amp; hens, trade at dawn, and defend your village when night falls.
          </p>
        </div>

        <div className="mb-4 sm:mb-6 flex flex-col items-center gap-3">
          <div className="px-7 py-3.5 border-2 border-[#fbbf24] bg-[#131a22]/85 shadow-[0_0_24px_rgba(251,191,36,0.28)] animate-pulse">
            <span className="font-pixel text-base sm:text-lg text-[#fef08a] tracking-wider">
              TAP ANYWHERE TO START
            </span>
          </div>
          <span className="text-xs text-slate-300">
            Sound effects &amp; music enabled on tap
          </span>
        </div>
      </div>
    </div>
  );
};
