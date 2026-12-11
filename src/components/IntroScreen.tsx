import React, { useEffect, useRef, useState } from 'react';
import { soundEngine } from '../game/audio';

interface IntroScreenProps {
  onDone: () => void;
}

interface FloatingCube {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  alpha: number;
}

const CUBE_COLORS = ['#4d9b3b', '#7b5233', '#7d8590', '#facc15', '#22d3ee', '#c084fc'];

export const IntroScreen: React.FC<IntroScreenProps> = ({ onDone }) => {
  const [phase, setPhase] = useState<'enter' | 'hold' | 'exit'>('enter');
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const t1 = window.setTimeout(() => setPhase('hold'), 100);
    const t2 = window.setTimeout(() => setPhase('exit'), 2300);
    const t3 = window.setTimeout(() => onDone(), 2750);
    return () => {
      window.clearTimeout(t1);
      window.clearTimeout(t2);
      window.clearTimeout(t3);
    };
  }, [onDone]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const resize = () => {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
    };
    resize();
    window.addEventListener('resize', resize);

    const cubes: FloatingCube[] = Array.from({ length: 28 }, () => ({
      x: Math.random() * canvas.width,
      y: Math.random() * canvas.height,
      vx: (Math.random() - 0.5) * 0.45,
      vy: -0.4 - Math.random() * 0.9,
      size: 10 + Math.floor(Math.random() * 14),
      color: CUBE_COLORS[Math.floor(Math.random() * CUBE_COLORS.length)],
      alpha: 0.14 + Math.random() * 0.25,
    }));

    let raf = 0;
    const step = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      for (const c of cubes) {
        c.x += c.vx;
        c.y += c.vy;
        if (c.y < -30) {
          c.y = canvas.height + 20;
          c.x = Math.random() * canvas.width;
        }
        ctx.save();
        ctx.globalAlpha = c.alpha;
        ctx.fillStyle = c.color;
        ctx.fillRect(Math.round(c.x), Math.round(c.y), c.size, c.size);
        ctx.fillStyle = 'rgba(255,255,255,0.22)';
        ctx.fillRect(Math.round(c.x), Math.round(c.y), c.size, Math.max(2, Math.round(c.size * 0.22)));
        ctx.restore();
      }
      raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', resize);
    };
  }, []);

  const handleSkip = () => {
    soundEngine.playIntroLogo();
    onDone();
  };

  return (
    <div
      onClick={handleSkip}
      className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-[#090d12] cursor-pointer select-none overflow-hidden"
    >
      <canvas ref={canvasRef} className="absolute inset-0 pointer-events-none" />

      <div
        className="absolute inset-0 opacity-25 pointer-events-none"
        style={{
          backgroundImage:
            'radial-gradient(circle at 50% 45%, rgba(251, 191, 36, 0.28), transparent 58%)',
        }}
      />

      <div
        className={`relative z-10 flex flex-col items-center transition-all duration-700 ${
          phase === 'enter'
            ? 'opacity-0 scale-95 translate-y-3'
            : phase === 'hold'
              ? 'opacity-100 scale-100 translate-y-0'
              : 'opacity-0 scale-105'
        }`}
      >
        <div className="mb-6 p-4 border-2 border-[#c4a46c]/55 bg-[#131a22] shadow-[0_0_45px_rgba(251,191,36,0.18)]">
          <svg
            width="68"
            height="68"
            viewBox="0 0 16 16"
            className="pixelated"
            aria-hidden="true"
          >
            <rect x="3" y="5" width="10" height="8" fill="#5b3a29" />
            <rect x="3" y="4" width="10" height="3" fill="#4ade80" />
            <rect x="4" y="4" width="8" height="1" fill="#86efac" />
            <rect x="7" y="1" width="2" height="11" fill="#78350f" />
            <rect x="4" y="1" width="8" height="2" fill="#38bdf8" />
            <rect x="5" y="1" width="6" height="1" fill="#bae6fd" />
          </svg>
        </div>

        <h1 className="font-pixel text-3xl sm:text-5xl tracking-wider text-[#fef3c7] drop-shadow-[0_3px_0_#3e2723]">
          SUSHLL DEV
        </h1>
        <div className="mt-3 h-0.5 w-44 bg-gradient-to-r from-transparent via-[#fbbf24] to-transparent" />
        <p className="mt-3 text-xs sm:text-sm tracking-[0.28em] uppercase text-[#a3b1c2]">
          3D Open-World Survival
        </p>
      </div>

      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          handleSkip();
        }}
        className="relative z-10 mt-10 px-5 py-2 bg-[#141c24] hover:bg-[#1e2934] border border-[#c4a46c]/40 text-xs text-[#fef3c7] tracking-wide cursor-pointer"
      >
        Skip Intro
      </button>
    </div>
  );
};
