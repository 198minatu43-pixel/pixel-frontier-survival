import React, { useEffect, useRef, useState } from 'react';
import { Compass, Map as MapIcon, MapPin, Plus, Trash2, X, ZoomIn, ZoomOut } from 'lucide-react';
import { soundEngine } from '../game/audio';
import { HudSnapshot3D } from '../game/voxel/types3d';
import { MiniMapSample } from '../game/voxel/worldEngine';

interface MiniMap3DProps {
  hud: HudSnapshot3D;
  getMiniMapSample: (radius?: number) => MiniMapSample | null;
  onAddMarker: (name: string, x: number, z: number, color?: string) => void;
  onRemoveMarker: (id: string) => void;
  opacity?: number;
  compactLandscape?: boolean;
}

const MARKER_COLORS = ['#f43f5e', '#fbbf24', '#38bdf8', '#4ade80', '#c084fc'];

export const MiniMap3D: React.FC<MiniMap3DProps> = React.memo(({
  hud,
  getMiniMapSample,
  onAddMarker,
  onRemoveMarker,
  opacity = 1,
  compactLandscape = false,
}) => {
  const miniCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const fullCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const offscreenCanvasRef = useRef<HTMLCanvasElement | null>(null);

  const [expanded, setExpanded] = useState(false);
  const [zoomRadius, setZoomRadius] = useState<number>(34);
  const [fullRadius, setFullRadius] = useState<number>(64);
  const [markerName, setMarkerName] = useState('');
  const [markerX, setMarkerX] = useState<string>(String(hud.coords.x));
  const [markerZ, setMarkerZ] = useState<string>(String(hud.coords.z));
  const [markerColor, setMarkerColor] = useState<string>(MARKER_COLORS[0]);
  const [sample, setSample] = useState<MiniMapSample | null>(null);

  useEffect(() => {
    const refresh = () => {
      const s = getMiniMapSample(expanded ? fullRadius : zoomRadius);
      if (s) setSample(s);
    };
    refresh();
    const timer = window.setInterval(refresh, expanded ? 400 : 350);
    return () => window.clearInterval(timer);
  }, [expanded, zoomRadius, fullRadius, getMiniMapSample]);

  useEffect(() => {
    if (expanded) {
      setMarkerX(String(hud.coords.x));
      setMarkerZ(String(hud.coords.z));
    }
  }, [expanded, hud.coords.x, hud.coords.z]);

  const drawMapToCanvas = (
    canvas: HTMLCanvasElement | null,
    data: MiniMapSample | null,
    pixelSize: number,
    isFull: boolean
  ) => {
    if (!canvas || !data) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    if (!offscreenCanvasRef.current) {
      offscreenCanvasRef.current = document.createElement('canvas');
    }
    const off = offscreenCanvasRef.current;
    if (off.width !== data.size || off.height !== data.size) {
      off.width = data.size;
      off.height = data.size;
    }
    const octx = off.getContext('2d');
    if (!octx) return;

    const img = octx.createImageData(data.size, data.size);
    img.data.set(data.colors);
    octx.putImageData(img, 0, 0);

    ctx.clearRect(0, 0, pixelSize, pixelSize);
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(off, 0, 0, pixelSize, pixelSize);

    const toCanvas = (wx: number, wz: number) => {
      const gx = ((wx - (data.centerX - data.radius)) / data.size) * pixelSize;
      const gz = ((wz - (data.centerZ - data.radius)) / data.size) * pixelSize;
      return { x: gx, y: gz };
    };

    // Grid lines lightly on full map
    if (isFull) {
      ctx.strokeStyle = 'rgba(255,255,255,0.08)';
      ctx.lineWidth = 1;
      for (let i = 1; i < 4; i++) {
        const p = (pixelSize / 4) * i;
        ctx.beginPath();
        ctx.moveTo(p, 0);
        ctx.lineTo(p, pixelSize);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(0, p);
        ctx.lineTo(pixelSize, p);
        ctx.stroke();
      }
    }

    // Spawn Point (Home Beacon)
    const sp = toCanvas(hud.spawnPoint.x, hud.spawnPoint.z);
    if (sp.x >= 0 && sp.x <= pixelSize && sp.y >= 0 && sp.y <= pixelSize) {
      ctx.fillStyle = '#fbbf24';
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.rect(sp.x - 3.5, sp.y - 3.5, 7, 7);
      ctx.fill();
      ctx.stroke();
      if (isFull) {
        ctx.font = 'bold 10px monospace';
        ctx.fillStyle = '#fef3c7';
        ctx.fillText('Home', sp.x + 6, sp.y + 3);
      }
    }

    // Creatures
    for (const c of data.creatures) {
      const pt = toCanvas(c.x, c.z);
      if (pt.x < 0 || pt.x > pixelSize || pt.y < 0 || pt.y > pixelSize) continue;
      ctx.fillStyle = c.hostile ? '#ef4444' : '#f8fafc';
      ctx.fillRect(pt.x - 1.5, pt.y - 1.5, 3, 3);
    }

    // Remote Multiplayer Friends
    for (const rp of data.remotePlayers) {
      const pt = toCanvas(rp.x, rp.z);
      if (pt.x < 0 || pt.x > pixelSize || pt.y < 0 || pt.y > pixelSize) continue;
      ctx.fillStyle = '#38bdf8';
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, isFull ? 4.5 : 3.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      if (isFull) {
        ctx.font = 'bold 10px sans-serif';
        ctx.fillStyle = '#bae6fd';
        ctx.fillText(rp.name, pt.x + 6, pt.y + 3);
      }
    }

    // Custom Waypoint Markers
    for (const mk of hud.markers) {
      const pt = toCanvas(mk.x, mk.z);
      if (pt.x < -8 || pt.x > pixelSize + 8 || pt.y < -8 || pt.y > pixelSize + 8) continue;
      const cx = Math.max(5, Math.min(pixelSize - 5, pt.x));
      const cy = Math.max(5, Math.min(pixelSize - 5, pt.y));
      ctx.fillStyle = mk.color || '#f43f5e';
      ctx.strokeStyle = '#090d12';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(cx, cy - 5);
      ctx.lineTo(cx + 4.5, cy);
      ctx.lineTo(cx, cy + 5);
      ctx.lineTo(cx - 4.5, cy);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      if (isFull) {
        ctx.font = 'bold 10px sans-serif';
        ctx.fillStyle = '#ffffff';
        ctx.fillText(mk.name, cx + 6, cy + 3);
      }
    }

    // Player Directional Arrow at Center
    const center = pixelSize / 2;
    const fx = -Math.sin(hud.yaw);
    const fz = -Math.cos(hud.yaw);
    const angle = Math.atan2(fz, fx);
    ctx.save();
    ctx.translate(center, center);
    ctx.rotate(angle);
    ctx.fillStyle = '#4ade80';
    ctx.strokeStyle = '#052e16';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(6.5, 0);
    ctx.lineTo(-4.5, 4.2);
    ctx.lineTo(-2.2, 0);
    ctx.lineTo(-4.5, -4.2);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  };

  useEffect(() => {
    drawMapToCanvas(miniCanvasRef.current, sample, 108, false);
    if (expanded) {
      drawMapToCanvas(fullCanvasRef.current, sample, 360, true);
    }
  });

  const handleFullMapClick = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (!sample) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const nx = (e.clientX - rect.left) / rect.width;
    const ny = (e.clientY - rect.top) / rect.height;
    const wx = Math.round(sample.centerX - sample.radius + nx * sample.size);
    const wz = Math.round(sample.centerZ - sample.radius + ny * sample.size);
    setMarkerX(String(wx));
    setMarkerZ(String(wz));
    soundEngine.playUiToggle();
  };

  return (
    <>
      {/* Compact Top-Right Mini-Map Widget */}
      <div
        style={{ opacity }}
        className={`fixed z-20 flex flex-col items-end gap-1 pointer-events-auto ${
          compactLandscape ? 'top-11 right-2.5' : 'top-14 right-3'
        }`}
      >
        <div className="relative bg-[#0e141a]/92 border border-[#c4a46c]/55 p-1 shadow-lg">
          <canvas
            ref={miniCanvasRef}
            width={108}
            height={108}
            onClick={() => {
              soundEngine.playUiClick();
              setExpanded(true);
            }}
            title="Click to open Full World Map & Waypoints"
            className={`block pixelated cursor-pointer border border-black/60 ${
              compactLandscape ? 'w-[74px] h-[74px]' : 'w-20 h-20 sm:w-[104px] sm:h-[104px]'
            }`}
          />

          <span className="absolute top-1.5 left-1/2 -translate-x-1/2 px-1 bg-black/70 text-[9px] font-bold text-[#fde047] pointer-events-none">
            N
          </span>

          <div className="absolute bottom-1.5 left-1.5 flex gap-1">
            <button
              type="button"
              onClick={() => setZoomRadius((r) => Math.max(18, r - 10))}
              title="Zoom In"
              className="w-5 h-5 bg-[#0e141a]/90 border border-white/20 text-[11px] font-bold text-slate-200 hover:text-white flex items-center justify-center cursor-pointer"
            >
              +
            </button>
            <button
              type="button"
              onClick={() => setZoomRadius((r) => Math.min(64, r + 10))}
              title="Zoom Out"
              className="w-5 h-5 bg-[#0e141a]/90 border border-white/20 text-[11px] font-bold text-slate-200 hover:text-white flex items-center justify-center cursor-pointer"
            >
              -
            </button>
          </div>

          <button
            type="button"
            onClick={() => {
              soundEngine.playUiClick();
              setExpanded(true);
            }}
            title="Expand World Map"
            className="absolute bottom-1.5 right-1.5 p-1 bg-[#0e141a]/90 border border-white/20 text-[#fbbf24] hover:text-white cursor-pointer"
          >
            <MapIcon className="w-3 h-3" />
          </button>
        </div>
      </div>

      {/* Expandable Full World Map & Waypoint Manager */}
      {expanded && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/82 p-3 sm:p-6 pointer-events-auto">
          <div className="w-full max-w-3xl max-h-[92vh] flex flex-col bg-[#151e27] border-2 border-[#c4a46c]/60 shadow-2xl">
            <div className="flex items-center justify-between px-5 py-3.5 border-b border-white/10 bg-[#10171e]">
              <div className="flex items-center gap-2.5">
                <Compass className="w-5 h-5 text-[#fbbf24]" />
                <div>
                  <h2 className="font-pixel text-base sm:text-lg text-[#fef3c7]">
                    World Map &amp; Waypoints
                  </h2>
                  <p className="text-[11px] text-slate-400">
                    Click anywhere on the map to pick coordinates · Biome:{' '}
                    <span className="capitalize text-[#4ade80]">{hud.biome}</span>
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  soundEngine.playUiClick();
                  setExpanded(false);
                }}
                aria-label="Close Full Map"
                className="p-2 text-slate-300 hover:text-white hover:bg-white/10 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-4 sm:p-5 grid grid-cols-1 md:grid-cols-12 gap-5">
              {/* Left: Map Canvas */}
              <div className="md:col-span-7 flex flex-col items-center gap-3">
                <div className="relative p-1.5 bg-[#0b1016] border border-white/15">
                  <canvas
                    ref={fullCanvasRef}
                    width={360}
                    height={360}
                    onClick={handleFullMapClick}
                    className="w-full max-w-[360px] aspect-square pixelated cursor-crosshair block"
                  />
                  <span className="absolute top-3 left-1/2 -translate-x-1/2 px-1.5 py-0.5 bg-black/75 text-[10px] font-bold text-[#fde047]">
                    NORTH
                  </span>
                </div>

                <div className="flex flex-wrap items-center justify-between w-full max-w-[360px] gap-2 text-xs">
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => setFullRadius((r) => Math.max(24, r - 16))}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 bg-[#10171d] border border-white/15 text-slate-200 hover:border-white/40 cursor-pointer"
                    >
                      <ZoomIn className="w-3.5 h-3.5" /> Zoom In
                    </button>
                    <button
                      type="button"
                      onClick={() => setFullRadius((r) => Math.min(112, r + 16))}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 bg-[#10171d] border border-white/15 text-slate-200 hover:border-white/40 cursor-pointer"
                    >
                      <ZoomOut className="w-3.5 h-3.5" /> Zoom Out
                    </button>
                  </div>
                  <span className="font-mono-num text-slate-300">
                    Pos: {hud.coords.x}, {hud.coords.y}, {hud.coords.z}
                  </span>
                </div>

                <div className="flex flex-wrap items-center justify-center gap-3 text-[11px] text-slate-300">
                  <span className="flex items-center gap-1">
                    <span className="w-2.5 h-2.5 bg-[#4ade80] inline-block" /> You
                  </span>
                  <span className="flex items-center gap-1">
                    <span className="w-2.5 h-2.5 bg-[#38bdf8] rounded-full inline-block" /> Friends
                  </span>
                  <span className="flex items-center gap-1">
                    <span className="w-2.5 h-2.5 bg-[#fbbf24] inline-block" /> Home Bed
                  </span>
                  <span className="flex items-center gap-1">
                    <span className="w-2.5 h-2.5 bg-[#f8fafc] inline-block" /> Animals
                  </span>
                  <span className="flex items-center gap-1">
                    <span className="w-2.5 h-2.5 bg-[#ef4444] inline-block" /> Hostiles
                  </span>
                </div>
              </div>

              {/* Right: Add & Manage Markers */}
              <div className="md:col-span-5 flex flex-col gap-4">
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    const x = Number(markerX);
                    const z = Number(markerZ);
                    if (Number.isNaN(x) || Number.isNaN(z)) return;
                    onAddMarker(markerName || 'Outpost', x, z, markerColor);
                    setMarkerName('');
                  }}
                  className="p-3.5 bg-[#10171d] border border-white/15 space-y-3"
                >
                  <div className="flex items-center gap-1.5 text-xs font-semibold text-[#fef3c7]">
                    <MapPin className="w-4 h-4 text-[#fbbf24]" />
                    Pin New Waypoint
                  </div>
                  <input
                    type="text"
                    maxLength={20}
                    value={markerName}
                    onChange={(e) => setMarkerName(e.target.value)}
                    placeholder="e.g. Diamond Mine, Farm..."
                    className="w-full px-3 py-2 bg-[#0b1016] border border-white/15 text-xs text-white outline-none focus:border-[#fbbf24]"
                  />
                  <div className="grid grid-cols-2 gap-2">
                    <label className="text-[11px] text-slate-400">
                      X
                      <input
                        type="number"
                        value={markerX}
                        onChange={(e) => setMarkerX(e.target.value)}
                        className="mt-1 w-full px-2 py-1.5 bg-[#0b1016] border border-white/15 text-xs font-mono-num text-white outline-none"
                      />
                    </label>
                    <label className="text-[11px] text-slate-400">
                      Z
                      <input
                        type="number"
                        value={markerZ}
                        onChange={(e) => setMarkerZ(e.target.value)}
                        className="mt-1 w-full px-2 py-1.5 bg-[#0b1016] border border-white/15 text-xs font-mono-num text-white outline-none"
                      />
                    </label>
                  </div>
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-1.5">
                      {MARKER_COLORS.map((col) => (
                        <button
                          key={col}
                          type="button"
                          onClick={() => setMarkerColor(col)}
                          style={{ backgroundColor: col }}
                          className={`w-5 h-5 border-2 cursor-pointer ${
                            markerColor === col ? 'border-white scale-110' : 'border-transparent'
                          }`}
                        />
                      ))}
                    </div>
                    <button
                      type="submit"
                      className="inline-flex items-center gap-1 px-3 py-1.5 bg-[#2d6a4f] hover:bg-[#388060] border border-[#52b788] text-xs font-semibold text-white cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" /> Add Pin
                    </button>
                  </div>
                </form>

                <div className="flex-1 bg-[#10171d] border border-white/15 p-3.5 space-y-2 max-h-60 overflow-y-auto">
                  <div className="text-xs font-semibold text-slate-300">
                    Saved Markers ({hud.markers.length})
                  </div>
                  {hud.markers.length === 0 ? (
                    <p className="text-xs text-slate-500">
                      No custom pins yet. Click anywhere on the map and add one!
                    </p>
                  ) : (
                    hud.markers.map((mk) => (
                      <div
                        key={mk.id}
                        className="flex items-center justify-between gap-2 px-2.5 py-2 bg-[#151e27] border border-white/10 text-xs"
                      >
                        <div className="flex items-center gap-2 min-w-0">
                          <span
                            className="w-3 h-3 shrink-0"
                            style={{ backgroundColor: mk.color }}
                          />
                          <div className="truncate">
                            <div className="font-semibold text-white truncate">{mk.name}</div>
                            <div className="text-[10px] font-mono-num text-slate-400">
                              X: {mk.x} · Z: {mk.z}
                            </div>
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => onRemoveMarker(mk.id)}
                          aria-label={`Remove ${mk.name}`}
                          className="p-1 text-slate-400 hover:text-rose-400 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
});
