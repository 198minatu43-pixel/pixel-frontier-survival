import React, { useEffect, useRef, useState } from 'react';
import {
  Settings,
  ShoppingBag,
  Sun,
  Moon,
  Heart,
  Zap,
  Coins,
  Sword,
  Droplets,
  Hammer,
  Wheat,
  Sprout,
  Apple,
  Axe,
  Scissors,
  Hand,
  Wind,
  Flame,
  Users,
  MessageSquare,
  Copy,
  Check,
  Send,
  Package,
} from 'lucide-react';
import { soundEngine } from '../game/audio';
import {
  BARN_TILE,
  BIOME_NAMES,
  COOP_TILE,
  CROPS,
  DEFENSE_COSTS,
  FARM_BOUNDS,
  HOME_SLOTS,
  ITEMS,
  MARKET_TILE,
  PASTURE_BOUNDS,
  PRODUCE_STALL_TILE,
  SHRINE_TILE,
  TILE_SIZE,
  TOOL_LIST,
  VILLAGE_BOUNDS,
  WAREHOUSE_TILE,
  WORKSHOP_TILE,
  WORLD_HEIGHT,
  WORLD_WIDTH,
} from '../game/constants';
import {
  ChatMessage,
  CropId,
  DefenseType,
  GameSettings,
  GameWorld,
  HudSummary,
  ItemId,
  RemotePlayer,
  ToolId,
} from '../game/types';

interface GameHUDProps {
  hud: HudSummary;
  settings: GameSettings;
  worldRef: React.MutableRefObject<GameWorld>;
  roomCode: string | null;
  remotePlayers: RemotePlayer[];
  chatMessages: ChatMessage[];
  onSendChat: (text: string) => void;
  onSelectTool: (tool: ToolId) => void;
  onSelectSeed: (seed: CropId) => void;
  onSelectDefense: (def: DefenseType) => void;
  onEatFood: (itemId: ItemId) => void;
  onSelectFood: (itemId: ItemId) => void;
  onOpenMarket: () => void;
  onOpenCraft: () => void;
  onOpenHomestead: () => void;
  onOpenMultiplayer: () => void;
  onOpenSettings: () => void;
  onPrimaryAction: () => void;
  onInteractAction: () => void;
  onDodgeAction: () => void;
  onJoystickMove: (dx: number, dy: number) => void;
}

const FOOD_OPTIONS: ItemId[] = [
  'cooked_cheese',
  'potion',
  'cooked_omelet',
  'cooked_bread',
  'prod_milk',
  'prod_goatmilk',
  'prod_egg',
  'crop_moonberry',
  'crop_sunblossom',
  'crop_emberchili',
  'crop_crystalroot',
  'crop_turnip',
  'crop_wheat',
];

function toolIcon(id: ToolId) {
  switch (id) {
    case 'sword':
      return Sword;
    case 'hoe':
      return Sprout;
    case 'water':
      return Droplets;
    case 'scythe':
      return Scissors;
    case 'axe':
      return Axe;
    case 'seeds':
      return Wheat;
    case 'feed':
      return Apple;
    case 'build':
      return Hammer;
  }
}

export const GameHUD: React.FC<GameHUDProps> = ({
  hud,
  settings,
  worldRef,
  roomCode,
  remotePlayers,
  chatMessages,
  onSendChat,
  onSelectTool,
  onSelectSeed,
  onSelectDefense,
  onEatFood,
  onSelectFood,
  onOpenMarket,
  onOpenCraft,
  onOpenHomestead,
  onOpenMultiplayer,
  onOpenSettings,
  onPrimaryAction,
  onInteractAction,
  onDodgeAction,
  onJoystickMove,
}) => {
  const [isTouchDevice, setIsTouchDevice] = useState(false);
  const [showChat, setShowChat] = useState(false);
  const [chatInput, setChatInput] = useState('');
  const [copiedRoom, setCopiedRoom] = useState(false);

  const minimapRef = useRef<HTMLCanvasElement | null>(null);
  const joyBaseRef = useRef<HTMLDivElement | null>(null);
  const [joyKnob, setJoyKnob] = useState({ x: 0, y: 0 });
  const joyPointerId = useRef<number | null>(null);

  useEffect(() => {
    const checkTouch = () => {
      const hasTouch =
        'ontouchstart' in window || navigator.maxTouchPoints > 0 || window.innerWidth < 960;
      setIsTouchDevice(hasTouch);
    };
    checkTouch();
    window.addEventListener('resize', checkTouch);
    return () => window.removeEventListener('resize', checkTouch);
  }, []);

  useEffect(() => {
    if (!settings.showMinimap) return;
    const interval = window.setInterval(() => {
      const canvas = minimapRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;
      const w = worldRef.current;

      // Biome backdrop quadrants
      ctx.fillStyle = '#1f4928'; // forest
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.fillStyle = '#5c5852'; // quarry east
      ctx.fillRect(Math.round(canvas.width * 0.69), 0, canvas.width, canvas.height);
      ctx.fillStyle = '#252842'; // mire south
      ctx.fillRect(0, Math.round(canvas.height * 0.71), canvas.width, canvas.height);
      ctx.fillStyle = '#4e7b31'; // plains SW
      ctx.fillRect(0, Math.round(canvas.height * 0.55), Math.round(canvas.width * 0.32), Math.round(canvas.height * 0.16));

      const sx = canvas.width / WORLD_WIDTH;
      const sy = canvas.height / WORLD_HEIGHT;

      // Planned Village District, Roads, Pasture & Farm Plots
      const vx = Math.round(VILLAGE_BOUNDS.minTx * TILE_SIZE * sx);
      const vy = Math.round(VILLAGE_BOUNDS.minTy * TILE_SIZE * sy);
      const vw = Math.round((VILLAGE_BOUNDS.maxTx - VILLAGE_BOUNDS.minTx + 1) * TILE_SIZE * sx);
      const vh = Math.round((VILLAGE_BOUNDS.maxTy - VILLAGE_BOUNDS.minTy + 1) * TILE_SIZE * sy);
      ctx.fillStyle = '#3b7a3d';
      ctx.fillRect(vx, vy, vw, vh);
      ctx.strokeStyle = '#92400e';
      ctx.lineWidth = 1;
      ctx.strokeRect(vx, vy, vw, vh);

      // Pasture & Farm zones
      ctx.fillStyle = '#4d8b3e';
      ctx.fillRect(
        Math.round(PASTURE_BOUNDS.minTx * TILE_SIZE * sx),
        Math.round(PASTURE_BOUNDS.minTy * TILE_SIZE * sy),
        Math.round((PASTURE_BOUNDS.maxTx - PASTURE_BOUNDS.minTx + 1) * TILE_SIZE * sx),
        Math.round((PASTURE_BOUNDS.maxTy - PASTURE_BOUNDS.minTy + 1) * TILE_SIZE * sy)
      );
      ctx.fillStyle = '#5c4028';
      ctx.fillRect(
        Math.round(FARM_BOUNDS.minTx * TILE_SIZE * sx),
        Math.round(FARM_BOUNDS.minTy * TILE_SIZE * sy),
        Math.round((FARM_BOUNDS.maxTx - FARM_BOUNDS.minTx + 1) * TILE_SIZE * sx),
        Math.round((FARM_BOUNDS.maxTy - FARM_BOUNDS.minTy + 1) * TILE_SIZE * sy)
      );

      // Roads
      ctx.fillStyle = '#c2a273';
      ctx.fillRect(Math.round(57 * TILE_SIZE * sx), Math.round(28 * TILE_SIZE * sy), Math.max(2, Math.round(3 * TILE_SIZE * sx)), Math.round(38 * TILE_SIZE * sy));
      ctx.fillRect(Math.round(36 * TILE_SIZE * sx), Math.round(41 * TILE_SIZE * sy), Math.round(48 * TILE_SIZE * sx), Math.max(2, Math.round(3 * TILE_SIZE * sy)));

      for (const k of Object.keys(w.plots)) {
        const pl = w.plots[k];
        ctx.fillStyle = pl.cropId ? (pl.growth >= 1 ? '#fde047' : '#4ade80') : '#78350f';
        ctx.fillRect(Math.round(pl.tx * TILE_SIZE * sx), Math.round(pl.ty * TILE_SIZE * sy), 2, 2);
      }

      ctx.fillStyle = '#fbbf24';
      for (const d of w.defenses) {
        ctx.fillRect(Math.round(d.x * sx), Math.round(d.y * sy), 2, 2);
      }

      ctx.fillStyle = '#f8fafc';
      for (const a of w.animals) {
        ctx.fillRect(Math.round(a.x * sx), Math.round(a.y * sy), 2, 2);
      }

      ctx.fillStyle = '#ef4444';
      for (const m of w.monsters) {
        ctx.fillRect(Math.round(m.x * sx) - 1, Math.round(m.y * sy) - 1, 3, 3);
      }

      // Village Landmarks
      ctx.fillStyle = '#f97316';
      for (const slot of HOME_SLOTS) {
        ctx.fillRect(Math.round(slot.tx * TILE_SIZE * sx) - 1, Math.round(slot.ty * TILE_SIZE * sy) - 1, 3, 3);
      }
      ctx.fillStyle = '#38bdf8';
      ctx.fillRect(Math.round(MARKET_TILE.tx * TILE_SIZE * sx) - 1, Math.round(MARKET_TILE.ty * TILE_SIZE * sy) - 1, 3, 3);
      ctx.fillRect(Math.round(PRODUCE_STALL_TILE.tx * TILE_SIZE * sx) - 1, Math.round(PRODUCE_STALL_TILE.ty * TILE_SIZE * sy) - 1, 3, 3);
      ctx.fillStyle = '#cbd5e1';
      ctx.fillRect(Math.round(WORKSHOP_TILE.tx * TILE_SIZE * sx) - 1, Math.round(WORKSHOP_TILE.ty * TILE_SIZE * sy) - 1, 3, 3);
      ctx.fillRect(Math.round(WAREHOUSE_TILE.tx * TILE_SIZE * sx) - 1, Math.round(WAREHOUSE_TILE.ty * TILE_SIZE * sy) - 1, 3, 3);
      ctx.fillStyle = '#dc2626';
      ctx.fillRect(Math.round(BARN_TILE.tx * TILE_SIZE * sx) - 1, Math.round(BARN_TILE.ty * TILE_SIZE * sy) - 1, 3, 3);
      ctx.fillRect(Math.round(COOP_TILE.tx * TILE_SIZE * sx) - 1, Math.round(COOP_TILE.ty * TILE_SIZE * sy) - 1, 3, 3);

      ctx.fillStyle = '#c084fc';
      ctx.fillRect(Math.round(SHRINE_TILE.tx * TILE_SIZE * sx) - 1, Math.round(SHRINE_TILE.ty * TILE_SIZE * sy) - 1, 3, 3);

      ctx.fillStyle = '#38bdf8';
      for (const rp of remotePlayers) {
        ctx.fillRect(Math.round(rp.x * sx) - 1, Math.round(rp.y * sy) - 1, 4, 4);
      }

      ctx.fillStyle = '#fde047';
      ctx.fillRect(Math.round(w.player.x * sx) - 2, Math.round(w.player.y * sy) - 2, 4, 4);
    }, 140);
    return () => window.clearInterval(interval);
  }, [settings.showMinimap, worldRef, remotePlayers]);

  const showJoystick =
    settings.hud.joystickMode === 'always' ||
    (settings.hud.joystickMode === 'auto' && isTouchDevice);

  const dockTop =
    settings.hud.hotbarDock === 'top' ||
    (settings.hud.hotbarDock === 'auto' && showJoystick);

  const joySize = settings.hud.joystickSize;
  const maxRadius = joySize * 0.38;

  const updateJoystickFromPointer = (clientX: number, clientY: number) => {
    const el = joyBaseRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    let dx = clientX - cx;
    let dy = clientY - cy;
    const dist = Math.hypot(dx, dy);
    if (dist > maxRadius) {
      dx = (dx / dist) * maxRadius;
      dy = (dy / dist) * maxRadius;
    }
    setJoyKnob({ x: dx, y: dy });
    onJoystickMove(dx / maxRadius, dy / maxRadius);
  };

  const handleJoyDown = (e: React.PointerEvent) => {
    e.stopPropagation();
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    joyPointerId.current = e.pointerId;
    updateJoystickFromPointer(e.clientX, e.clientY);
  };

  const handleJoyMove = (e: React.PointerEvent) => {
    if (joyPointerId.current !== e.pointerId) return;
    updateJoystickFromPointer(e.clientX, e.clientY);
  };

  const handleJoyUp = (e: React.PointerEvent) => {
    if (joyPointerId.current !== e.pointerId) return;
    joyPointerId.current = null;
    setJoyKnob({ x: 0, y: 0 });
    onJoystickMove(0, 0);
  };

  const availableFoods = FOOD_OPTIONS.filter((f) => (hud.inventory[f] || 0) > 0);
  const activeFood =
    (hud.inventory[hud.selectedFood] || 0) > 0
      ? hud.selectedFood
      : availableFoods[0] || hud.selectedFood;
  const activeFoodCount = hud.inventory[activeFood] || 0;

  const copyRoomInvite = async () => {
    if (!roomCode) return;
    soundEngine.playUiClick();
    const link = `${window.location.origin}/?room=${roomCode}`;
    if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
      try {
        await navigator.share({
          title: 'Verdant Bastion — Join My Village',
          text: `Join my Verdant Bastion world! Room Code: ${roomCode}`,
          url: link,
        });
        setCopiedRoom(true);
        window.setTimeout(() => setCopiedRoom(false), 1800);
        return;
      } catch {
        // user cancelled or share unavailable; fall back to clipboard copy
      }
    }
    try {
      await navigator.clipboard.writeText(link);
      setCopiedRoom(true);
      window.setTimeout(() => setCopiedRoom(false), 1800);
      return;
    } catch {
      // fallback copy for restricted iframe contexts
    }
    try {
      const ta = document.createElement('textarea');
      ta.value = link;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.focus();
      ta.select();
      document.execCommand('copy');
      document.body.removeChild(ta);
      setCopiedRoom(true);
      window.setTimeout(() => setCopiedRoom(false), 1800);
    } catch {
      // ignore if browser blocks all copy methods
    }
  };

  const submitChat = (e: React.FormEvent) => {
    e.preventDefault();
    const txt = chatInput.trim();
    if (!txt) return;
    onSendChat(txt);
    setChatInput('');
  };

  // Shared Hotbar + Sub-Options block (placed either top-under-bar or bottom-center, NEVER colliding with joystick!)
  const renderHotbarAndSubOptions = () => (
    <div
      style={
        dockTop
          ? undefined
          : {
              transform: `translate(${settings.hud.hotbarOffset.x}px, ${settings.hud.hotbarOffset.y}px)`,
            }
      }
      className="pointer-events-auto flex flex-col items-center gap-1.5 max-w-[98vw]"
    >
      {/* Context Prompt */}
      {settings.showHints && hud.nearPrompt && (
        <button
          onClick={onInteractAction}
          className="flex items-center gap-2 px-3.5 py-1.5 bg-[#131c24]/92 hover:bg-[#1c2833] border border-[#fbbf24] text-xs font-semibold text-[#fef3c7] shadow-lg cursor-pointer whitespace-nowrap"
        >
          <Hand className="w-3.5 h-3.5 text-[#fbbf24]" />
          <span>{hud.nearPrompt}</span>
        </button>
      )}

      {/* Sub-options when Seeds or Build is selected */}
      {hud.selectedTool === 'seeds' && (
        <div className="flex items-center gap-1 px-2 py-1 bg-[#10171d]/92 border border-[#4ade80]/40 overflow-x-auto max-w-[96vw]">
          {(Object.keys(CROPS) as CropId[]).map((cid) => {
            const c = CROPS[cid];
            const cnt = hud.inventory[c.seedId] || 0;
            const active = hud.selectedSeed === cid;
            return (
              <button
                key={cid}
                onClick={() => {
                  soundEngine.playUiToggle();
                  onSelectSeed(cid);
                }}
                className={`px-2 py-1 text-[11px] font-medium border whitespace-nowrap cursor-pointer ${
                  active
                    ? 'bg-[#2d6a4f] border-[#4ade80] text-white'
                    : 'bg-[#0b1015] border-white/10 text-slate-300'
                }`}
              >
                {c.name} ({cnt})
              </button>
            );
          })}
        </div>
      )}

      {hud.selectedTool === 'build' && (
        <div className="flex items-center gap-1 px-2 py-1 bg-[#10171d]/92 border border-[#fbbf24]/40 overflow-x-auto max-w-[96vw]">
          {(
            ['wood_wall', 'stone_wall', 'wood_floor', 'torch', 'fence', 'lantern', 'tower'] as DefenseType[]
          ).map((dtype) => {
            const cost = DEFENSE_COSTS[dtype];
            const active = hud.selectedDefense === dtype;
            return (
              <button
                key={dtype}
                onClick={() => {
                  soundEngine.playUiToggle();
                  onSelectDefense(dtype);
                }}
                className={`px-2 py-1 text-[11px] font-medium border whitespace-nowrap cursor-pointer ${
                  active
                    ? 'bg-[#92400e] border-[#fbbf24] text-white'
                    : 'bg-[#0b1015] border-white/10 text-slate-300'
                }`}
              >
                {cost.name} ({cost.wood ? `${cost.wood}W ` : ''}
                {cost.stone ? `${cost.stone}S ` : ''}
                {cost.coal ? `${cost.coal}C ` : ''}
                {cost.gold ? `${cost.gold}g` : ''})
              </button>
            );
          })}
        </div>
      )}

      {/* Main Hotbar */}
      <div className="flex items-center gap-1 p-1 bg-[#10171d]/92 border-2 border-[#c4a46c]/55 shadow-xl max-w-[96vw] overflow-x-auto">
        {TOOL_LIST.map((t) => {
          const Icon = toolIcon(t.id);
          const active = hud.selectedTool === t.id;
          return (
            <button
              key={t.id}
              onClick={() => {
                soundEngine.playUiToggle();
                onSelectTool(t.id);
              }}
              title={`${t.label} (${t.key}) — ${t.hint}`}
              className={`relative flex flex-col items-center justify-center w-10 h-10 sm:w-12 sm:h-12 border transition-colors shrink-0 cursor-pointer ${
                active
                  ? 'bg-[#2d6a4f] border-[#fde047] text-white'
                  : 'bg-[#0b1015] border-white/10 text-slate-300 hover:border-white/30'
              }`}
            >
              <Icon className="w-4 h-4 sm:w-5 sm:h-5" />
              <span className="text-[9px] mt-0.5 leading-none">{t.label}</span>
              <span className="hidden sm:inline absolute top-0.5 left-1 text-[8px] text-slate-400 font-mono-num">
                {t.key}
              </span>
            </button>
          );
        })}

        <button
          onClick={() => {
            if (activeFoodCount > 0) {
              onEatFood(activeFood);
            } else {
              soundEngine.playUiClick();
              onSelectFood(activeFood);
            }
          }}
          title={`Eat ${ITEMS[activeFood].name} [Q]`}
          className="relative flex flex-col items-center justify-center w-11 h-10 sm:w-13 sm:h-12 border border-emerald-500/40 bg-[#0d1f18] hover:bg-[#143326] text-emerald-200 shrink-0 cursor-pointer ml-0.5"
        >
          <Heart className="w-4 h-4 text-emerald-400" />
          <span className="text-[9px] mt-0.5 leading-none truncate max-w-[42px]">
            Eat ({activeFoodCount})
          </span>
        </button>
      </div>
    </div>
  );

  return (
    <div
      className="fixed inset-0 z-20 pointer-events-none select-none"
      style={{ opacity: settings.hud.hudOpacity }}
    >
      {/* TOP BAR */}
      <div
        className={`pointer-events-auto flex flex-wrap items-center justify-between gap-2 px-2.5 sm:px-5 ${
          settings.hud.compactHud ? 'py-1.5' : 'py-2'
        } bg-[#10171d]/90 border-b border-[#c4a46c]/35 backdrop-blur-xs`}
      >
        <div className="flex flex-wrap items-center gap-2.5 sm:gap-4">
          <div className="flex items-center gap-1.5">
            <span className="font-pixel text-xs sm:text-sm text-[#fef3c7] max-w-[96px] truncate">
              {settings.playerName}
            </span>
            <span className="font-mono-num text-[11px] text-[#4ade80]">
              Lv.{hud.level}
            </span>
          </div>

          <div className="flex items-center gap-1">
            <Heart className="w-3.5 h-3.5 text-rose-400 fill-rose-500 shrink-0" />
            <div className="w-16 sm:w-24 h-2.5 bg-[#090d12] border border-white/15 overflow-hidden">
              <div
                className="h-full bg-rose-500 transition-all duration-150"
                style={{ width: `${Math.max(0, (hud.hp / hud.maxHp) * 100)}%` }}
              />
            </div>
            <span className="font-mono-num text-[11px] text-slate-200">
              {hud.hp}
            </span>
          </div>

          <div className="hidden sm:flex items-center gap-1">
            <Zap className="w-3.5 h-3.5 text-amber-400 fill-amber-400 shrink-0" />
            <div className="w-20 h-2.5 bg-[#090d12] border border-white/15 overflow-hidden">
              <div
                className="h-full bg-amber-400 transition-all duration-150"
                style={{ width: `${Math.max(0, (hud.stamina / hud.maxStamina) * 100)}%` }}
              />
            </div>
          </div>

          <span className="hidden lg:inline text-xs text-emerald-300">
            ·{' '}
            {hud.sceneMode === 'house_interior'
              ? 'Inside Cottage'
              : hud.sceneMode === 'shop_interior'
                ? "Inside Eldrin's Shop"
                : BIOME_NAMES[hud.biome]}
          </span>
        </div>

        <div className="flex items-center gap-1.5 sm:gap-2.5">
          <div className="flex items-center gap-1 px-2 py-1 bg-[#0a0f14] border border-white/10 text-[11px]">
            {hud.isNight ? (
              <Moon className="w-3.5 h-3.5 text-[#818cf8]" />
            ) : (
              <Sun className="w-3.5 h-3.5 text-[#fbbf24]" />
            )}
            <span className="font-mono-num font-semibold text-white">D{hud.day}</span>
          </div>

          <div className="flex items-center gap-1 px-2 py-1 bg-[#0a0f14] border border-[#fbbf24]/35 text-[11px]">
            <Coins className="w-3.5 h-3.5 text-[#fbbf24]" />
            <span className="font-mono-num font-bold text-[#fde047]">{hud.gold}g</span>
          </div>

          {roomCode ? (
            <button
              onClick={copyRoomInvite}
              title="Copy Multiplayer Invite Link"
              className="flex items-center gap-1 px-2 py-1 bg-[#0c4a6e] hover:bg-[#0284c7] border border-[#38bdf8]/60 text-[11px] font-mono-num text-white cursor-pointer"
            >
              <Users className="w-3 h-3" />
              <span>{remotePlayers.length + 1}</span>
              <span>· {roomCode}</span>
              {copiedRoom ? <Check className="w-3 h-3 text-[#4ade80]" /> : <Copy className="w-3 h-3" />}
            </button>
          ) : (
            <button
              onClick={() => {
                soundEngine.playUiClick();
                onOpenMultiplayer();
              }}
              title="Play with Online Friends"
              className="flex items-center gap-1 px-2 py-1.5 bg-[#0c4a6e]/85 hover:bg-[#0284c7] border border-[#38bdf8]/50 text-[11px] font-semibold text-[#e0f2fe] cursor-pointer whitespace-nowrap"
            >
              <Users className="w-3.5 h-3.5" />
              <span className="hidden md:inline">Multiplayer</span>
            </button>
          )}

          {roomCode && (
            <button
              onClick={() => {
                soundEngine.playUiClick();
                setShowChat((v) => !v);
              }}
              aria-label="Toggle Chat"
              className="p-1.5 bg-[#1b252e] hover:bg-[#273440] border border-[#38bdf8]/40 text-[#7dd3fc] cursor-pointer"
            >
              <MessageSquare className="w-3.5 h-3.5" />
            </button>
          )}

          <button
            onClick={() => {
              soundEngine.playUiClick();
              onOpenHomestead();
            }}
            title="Inventory, Warehouse, Farm & Livestock [I]"
            className="flex items-center gap-1 px-2 py-1.5 bg-[#1b2d26] hover:bg-[#253f35] border border-[#52b788]/55 text-[11px] font-semibold text-[#d1fae5] cursor-pointer whitespace-nowrap"
          >
            <Package className="w-3.5 h-3.5 text-[#4ade80]" />
            <span className="hidden sm:inline">Pack</span>
          </button>

          <button
            onClick={() => {
              soundEngine.playUiClick();
              onOpenCraft();
            }}
            title="Craft & Cook [B]"
            className="flex items-center gap-1 px-2 py-1.5 bg-[#431407] hover:bg-[#7c2d12] border border-[#fb923c]/60 text-[11px] font-semibold text-[#ffedd5] cursor-pointer whitespace-nowrap"
          >
            <Flame className="w-3.5 h-3.5 text-[#fb923c]" />
            <span className="hidden sm:inline">Craft</span>
          </button>

          <button
            onClick={() => {
              soundEngine.playUiClick();
              onOpenMarket();
            }}
            title="Village Store & Market"
            className="flex items-center gap-1 px-2 py-1.5 bg-[#24323f] hover:bg-[#314454] border border-[#c4a46c]/50 text-[11px] font-semibold text-[#fef3c7] cursor-pointer whitespace-nowrap"
          >
            <ShoppingBag className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Market</span>
          </button>

          <button
            onClick={() => {
              soundEngine.playUiClick();
              onOpenSettings();
            }}
            aria-label="Open Settings"
            className="p-1.5 bg-[#1b252e] hover:bg-[#273440] border border-white/15 text-slate-200 cursor-pointer"
          >
            <Settings className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Resource Strip + Minimap + Top-Docked Hotbar */}
      <div className="flex flex-col items-center px-2.5 sm:px-5 pt-1.5 gap-1.5">
        <div className="w-full flex items-start justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2 sm:gap-3 text-[10px] sm:text-xs text-slate-200 bg-[#0e141a]/82 px-2.5 py-1 border border-white/10">
            <span className="font-mono-num">Timber {hud.inventory.wood}</span>
            <span className="text-slate-600">·</span>
            <span className="font-mono-num">Stone {hud.inventory.stone}</span>
            <span className="text-slate-600 hidden sm:inline">·</span>
            <span className="font-mono-num hidden sm:inline">Ore {hud.inventory.iron_ore}</span>
            <span className="text-slate-600">·</span>
            <span className="font-mono-num">Feed {hud.inventory.fodder}</span>
            <span className="text-slate-600">·</span>
            <span className="font-mono-num text-[#38bdf8]">
              Water {hud.water}/{hud.maxWater}
            </span>
          </div>

          {settings.showMinimap && (
            <div className="border border-[#c4a46c]/50 bg-[#0d141a] p-0.5 shadow-lg shrink-0">
              <canvas
                ref={minimapRef}
                width={isTouchDevice ? 84 : 120}
                height={isTouchDevice ? 62 : 90}
                className="block pixelated"
              />
            </div>
          )}
        </div>

        {/* When dockTop is true (default on touch/joystick), render Hotbar + Seeds/Build options cleanly at TOP so bottom stays 100% open for Joystick & Action Buttons! */}
        {dockTop && renderHotbarAndSubOptions()}
      </div>

      {/* Multiplayer Chat Drawer */}
      {roomCode && showChat && (
        <div className="pointer-events-auto absolute top-28 right-3 w-64 sm:w-72 bg-[#10171d]/92 border border-[#38bdf8]/45 p-2.5 shadow-xl space-y-2">
          <div className="max-h-36 overflow-y-auto space-y-1 text-xs">
            {chatMessages.map((m) => (
              <div key={m.id} className={m.system ? 'text-amber-300/90 italic' : 'text-slate-200'}>
                {!m.system && <span className="font-semibold text-[#7dd3fc]">{m.sender}: </span>}
                <span>{m.text}</span>
              </div>
            ))}
          </div>
          <form onSubmit={submitChat} className="flex gap-1">
            <input
              type="text"
              maxLength={120}
              value={chatInput}
              onChange={(e) => setChatInput(e.target.value)}
              placeholder="Message friends..."
              className="flex-1 px-2 py-1 bg-[#090d12] border border-white/15 text-xs text-white outline-none"
            />
            <button
              type="submit"
              className="px-2 py-1 bg-[#0284c7] text-white cursor-pointer"
              aria-label="Send message"
            >
              <Send className="w-3.5 h-3.5" />
            </button>
          </form>
        </div>
      )}

      {/* Bottom Hotbar ONLY when joystick is off / desktop mode */}
      {!dockTop && (
        <div className="absolute bottom-3 left-1/2 -translate-x-1/2">
          {renderHotbarAndSubOptions()}
        </div>
      )}

      {/* VIRTUAL JOYSTICK (Exclusive Bottom-Left / Right Corner, Zero Overlap) */}
      {showJoystick && (
        <div
          ref={joyBaseRef}
          onPointerDown={handleJoyDown}
          onPointerMove={handleJoyMove}
          onPointerUp={handleJoyUp}
          onPointerCancel={handleJoyUp}
          style={{
            width: `${joySize}px`,
            height: `${joySize}px`,
            left: settings.hud.joystickSide === 'left' ? '18px' : undefined,
            right: settings.hud.joystickSide === 'right' ? '18px' : undefined,
            transform: `translate(${settings.hud.joystickOffset.x}px, ${settings.hud.joystickOffset.y}px)`,
          }}
          className="pointer-events-auto fixed bottom-5 rounded-full border-2 border-[#fbbf24]/65 bg-[#0e141a]/60 backdrop-blur-xs flex items-center justify-center touch-none cursor-grab active:cursor-grabbing"
        >
          <div className="absolute inset-3 rounded-full border border-white/10 pointer-events-none" />
          <div
            style={{
              width: `${Math.round(joySize * 0.4)}px`,
              height: `${Math.round(joySize * 0.4)}px`,
              transform: `translate(${joyKnob.x}px, ${joyKnob.y}px)`,
            }}
            className="rounded-full bg-[#fbbf24]/85 border-2 border-[#fef3c7] shadow-lg pointer-events-none"
          />
        </div>
      )}

      {/* ACTION CLUSTER (Exclusive Opposite Corner, Zero Overlap) */}
      {(showJoystick || isTouchDevice) && (
        <div
          style={{
            right: settings.hud.joystickSide === 'left' ? '18px' : undefined,
            left: settings.hud.joystickSide === 'right' ? '18px' : undefined,
            transform: `translate(${settings.hud.actionsOffset.x}px, ${settings.hud.actionsOffset.y}px) scale(${settings.hud.actionScale})`,
            transformOrigin:
              settings.hud.joystickSide === 'left' ? 'bottom right' : 'bottom left',
          }}
          className="pointer-events-auto fixed bottom-5 flex items-end gap-3"
        >
          <div className="flex flex-col gap-2.5 items-center">
            <button
              onPointerDown={(e) => {
                e.stopPropagation();
                onDodgeAction();
              }}
              className="w-12 h-12 rounded-full bg-[#1e293b]/85 active:scale-95 border-2 border-[#38bdf8] text-[#e0f2fe] flex flex-col items-center justify-center shadow-lg cursor-pointer"
            >
              <Wind className="w-4 h-4" />
              <span className="text-[9px] font-semibold">Dash</span>
            </button>
            <button
              onPointerDown={(e) => {
                e.stopPropagation();
                onInteractAction();
              }}
              className="w-13 h-13 rounded-full bg-[#b45309]/90 active:scale-95 border-2 border-[#fde047] text-white flex flex-col items-center justify-center shadow-lg cursor-pointer"
            >
              <Hand className="w-4 h-4" />
              <span className="text-[9px] font-semibold">Act</span>
            </button>
          </div>

          <button
            onPointerDown={(e) => {
              e.stopPropagation();
              onPrimaryAction();
            }}
            className="w-16 h-16 rounded-full bg-[#2d6a4f]/92 active:scale-95 border-2 border-[#4ade80] text-white flex flex-col items-center justify-center shadow-xl cursor-pointer"
          >
            <Sword className="w-6 h-6" />
            <span className="text-[10px] font-bold uppercase mt-0.5">
              {TOOL_LIST.find((t) => t.id === hud.selectedTool)?.label}
            </span>
          </button>
        </div>
      )}
    </div>
  );
};
