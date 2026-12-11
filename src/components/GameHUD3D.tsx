import React, { useEffect, useRef, useState } from 'react';
import {
  Pause,
  Backpack,
  Camera,
  MessageSquare,
  Copy,
  Check,
  Heart,
  Utensils,
  Shield,
  Send,
  X,
  AlertTriangle,
  Sword,
  Mic,
  MicOff,
  Volume2,
  VolumeX,
  Users,
  Flag,
  Ban,
  ZoomIn,
  ZoomOut,
  Box,
  Hammer,
  Bed,
  BookOpen,
  ShoppingBag,
  Sparkles,
  Train,
  Fish,
  DoorOpen,
} from 'lucide-react';
import { soundEngine } from '../game/audio';
import { ChatMessage } from '../game/types';
import { VoiceSnapshot } from '../game/voiceChat';
import { ITEMS3D, TIER_NAMES } from '../game/voxel/blocks';
import { HudSnapshot3D, InventorySlot, VoxelSettings } from '../game/voxel/types3d';
import { MiniMapSample } from '../game/voxel/worldEngine';
import { ItemSwatch3D } from './ItemSwatch3D';
import { MiniMap3D } from './MiniMap3D';
import { useOrientation } from '../hooks/useOrientation';

const DEFAULT_JOY_DEADZONE = 0.14;

interface GameHUD3DProps {
  hud: HudSnapshot3D;
  settings: VoxelSettings;
  roomCode: string | null;
  chatMessages: ChatMessage[];
  pointerLocked: boolean;
  getMiniMapSample: (radius?: number) => MiniMapSample | null;
  onAddMarker: (name: string, x: number, z: number, color?: string) => void;
  onRemoveMarker: (id: string) => void;
  onSendChat: (text: string) => void;
  onSelectHotbar: (idx: number) => void;
  onOpenPause: () => void;
  onOpenInventory: () => void;
  onToggleCamera: () => void;
  onZoomCamera?: (delta: number) => void;
  onRespawn: () => void;
  onQuit: () => void;
  onJoystickMove: (dx: number, dz: number) => void;
  onToggleCrouch?: () => void;
  onToggleSprint?: () => void;
  onLookDelta: (dx: number, dy: number) => void;
  onJump: () => void;
  onAttackStart: () => void;
  onAttackEnd: () => void;
  onBreakStart: () => void;
  onBreakEnd: () => void;
  onUseOrPlace: () => void;
  onSwapOffhand?: () => void;
  voice?: VoiceSnapshot | null;
  onToggleMic?: () => void;
  onPushToTalkStart?: () => void;
  onPushToTalkEnd?: () => void;
  onToggleSpeaker?: () => void;
  onTogglePeerMute?: (uid: string) => void;
  onTogglePeerBlock?: (uid: string) => void;
  onReportPeer?: (uid: string, name: string, reason: string) => Promise<void>;
  onUnlockVoiceAudio?: () => void;
  onRetryVoice?: () => void;
  onRequestMicPermission?: () => void;
}

function getDurabilityInfo(slot: InventorySlot | null) {
  if (!slot) return null;
  const def = ITEMS3D[slot.itemId];
  const max = slot.maxDurability ?? def?.maxDurability;
  if (!max) return null;
  const cur = slot.durability ?? max;
  const pct = Math.max(0, Math.min(100, Math.round((cur / max) * 100)));
  const broken = cur <= 0;
  const colorClass = broken
    ? 'bg-rose-600'
    : pct > 55
      ? 'bg-emerald-400'
      : pct > 22
        ? 'bg-amber-400'
        : 'bg-rose-500';
  return { cur, max, pct, broken, colorClass };
}

export const GameHUD3D: React.FC<GameHUD3DProps> = React.memo(({
  hud,
  settings,
  roomCode,
  chatMessages,
  pointerLocked,
  getMiniMapSample,
  onAddMarker,
  onRemoveMarker,
  onSendChat,
  onSelectHotbar,
  onOpenPause,
  onOpenInventory,
  onToggleCamera,
  onZoomCamera,
  onRespawn,
  onQuit,
  onJoystickMove,
  onToggleCrouch,
  onToggleSprint,
  onLookDelta,
  onJump,
  onAttackStart,
  onAttackEnd,
  onBreakStart,
  onBreakEnd,
  onUseOrPlace,
  onSwapOffhand,
  voice,
  onToggleMic,
  onPushToTalkStart,
  onPushToTalkEnd,
  onToggleSpeaker,
  onTogglePeerMute,
  onTogglePeerBlock,
  onReportPeer,
  onUnlockVoiceAudio,
  onRetryVoice,
  onRequestMicPermission,
}) => {
  const { isLandscape, isCompactHeight, width } = useOrientation();
  const compactLandscape = isLandscape && isCompactHeight;
  const [isTouchDevice, setIsTouchDevice] = useState(false);
  const [chatOpen, setChatOpen] = useState(false);
  const [chatInput, setChatInput] = useState('');
  const [copiedRoom, setCopiedRoom] = useState(false);
  const [voiceOpen, setVoiceOpen] = useState(false);
  const [reportedUid, setReportedUid] = useState<string | null>(null);

  // Independent Multi-Touch Pointer Tracking Refs (protected against React re-render capture loss)
  const joyBaseRef = useRef<HTMLDivElement | null>(null);
  const joyPointerIdRef = useRef<number | null>(null);
  const [joyKnob, setJoyKnob] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [joyActive, setJoyActive] = useState(false);

  const lookPointerRef = useRef<{ id: number; lastX: number; lastY: number } | null>(null);
  const minePointerIdRef = useRef<number | null>(null);
  const attackPointerIdRef = useRef<number | null>(null);
  const [mineHeld, setMineHeld] = useState(false);
  const [attackHeld, setAttackHeld] = useState(false);

  const callbacksRef = useRef({
    onJoystickMove,
    onLookDelta,
    onAttackEnd,
    onBreakEnd,
  });
  callbacksRef.current = {
    onJoystickMove,
    onLookDelta,
    onAttackEnd,
    onBreakEnd,
  };

  useEffect(() => {
    const checkTouch = () => {
      const coarse =
        typeof window !== 'undefined' &&
        (window.matchMedia('(pointer: coarse)').matches || navigator.maxTouchPoints > 0);
      setIsTouchDevice(coarse);
    };
    checkTouch();
    window.addEventListener('resize', checkTouch);
    return () => window.removeEventListener('resize', checkTouch);
  }, []);

  const showMobileControls =
    settings.hud.joystickMode === 'always' ||
    (settings.hud.joystickMode === 'auto' && isTouchDevice);

  const joyDeadzone = Math.max(
    0.05,
    Math.min(0.32, settings.hud.joystickDeadzone ?? DEFAULT_JOY_DEADZONE)
  );
  const rawJoySize = settings.hud.joystickSize;
  const joySize = compactLandscape ? Math.min(rawJoySize, 98) : width < 400 ? Math.min(rawJoySize, 102) : rawJoySize;
  const maxJoyRadius = joySize * 0.37;
  const rawBtnScale = settings.hud.buttonScale || 1;
  const btnScale = compactLandscape ? Math.min(rawBtnScale, 0.88) : width < 400 ? Math.min(rawBtnScale, 0.9) : rawBtnScale;
  const attackScale = Math.max(0.75, Math.min(1.35, settings.combat?.attackButtonSize ?? 1));
  const attackPx = Math.round((compactLandscape ? 56 : 64) * attackScale);

  const updateJoystick = (clientX: number, clientY: number) => {
    const el = joyBaseRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    let dx = clientX - cx;
    let dy = clientY - cy;
    const dist = Math.hypot(dx, dy);
    if (dist > maxJoyRadius) {
      dx = (dx / dist) * maxJoyRadius;
      dy = (dy / dist) * maxJoyRadius;
    }
    setJoyKnob({ x: dx, y: dy });

    const norm = Math.min(1, dist / maxJoyRadius);
    if (norm <= joyDeadzone || dist < 0.001) {
      callbacksRef.current.onJoystickMove(0, 0);
      return;
    }
    const calibrated = (norm - joyDeadzone) / (1 - joyDeadzone);
    const ux = dx / Math.min(dist, maxJoyRadius);
    const uy = dy / Math.min(dist, maxJoyRadius);
    callbacksRef.current.onJoystickMove(ux * calibrated, -uy * calibrated);
  };

  const updateJoyRef = useRef(updateJoystick);
  updateJoyRef.current = updateJoystick;

  // Global pointerId safety net: ensures Attack, Mine, Look, and Joystick never drop mid-hold during Android Chrome re-renders
  useEffect(() => {
    const onWinPointerMove = (e: PointerEvent) => {
      if (joyPointerIdRef.current === e.pointerId) {
        updateJoyRef.current(e.clientX, e.clientY);
      } else if (lookPointerRef.current && lookPointerRef.current.id === e.pointerId) {
        const dx = e.clientX - lookPointerRef.current.lastX;
        const dy = e.clientY - lookPointerRef.current.lastY;
        lookPointerRef.current.lastX = e.clientX;
        lookPointerRef.current.lastY = e.clientY;
        callbacksRef.current.onLookDelta(dx * 1.4, dy * 1.4);
      }
    };

    const onWinPointerRelease = (e: PointerEvent) => {
      if (joyPointerIdRef.current === e.pointerId) {
        joyPointerIdRef.current = null;
        setJoyActive(false);
        setJoyKnob({ x: 0, y: 0 });
        callbacksRef.current.onJoystickMove(0, 0);
      }
      if (lookPointerRef.current && lookPointerRef.current.id === e.pointerId) {
        lookPointerRef.current = null;
      }
      if (minePointerIdRef.current === e.pointerId) {
        minePointerIdRef.current = null;
        setMineHeld(false);
        callbacksRef.current.onBreakEnd();
      }
      if (attackPointerIdRef.current === e.pointerId) {
        attackPointerIdRef.current = null;
        setAttackHeld(false);
        callbacksRef.current.onAttackEnd();
      }
    };

    const onWinBlur = () => {
      if (joyPointerIdRef.current !== null) {
        joyPointerIdRef.current = null;
        setJoyActive(false);
        setJoyKnob({ x: 0, y: 0 });
        callbacksRef.current.onJoystickMove(0, 0);
      }
      lookPointerRef.current = null;
      if (minePointerIdRef.current !== null) {
        minePointerIdRef.current = null;
        setMineHeld(false);
        callbacksRef.current.onBreakEnd();
      }
      if (attackPointerIdRef.current !== null) {
        attackPointerIdRef.current = null;
        setAttackHeld(false);
        callbacksRef.current.onAttackEnd();
      }
    };

    window.addEventListener('pointermove', onWinPointerMove);
    window.addEventListener('pointerup', onWinPointerRelease);
    window.addEventListener('pointercancel', onWinPointerRelease);
    window.addEventListener('blur', onWinBlur);
    return () => {
      window.removeEventListener('pointermove', onWinPointerMove);
      window.removeEventListener('pointerup', onWinPointerRelease);
      window.removeEventListener('pointercancel', onWinPointerRelease);
      window.removeEventListener('blur', onWinBlur);
    };
  }, []);

  const handleJoyDown = (e: React.PointerEvent) => {
    if (joyPointerIdRef.current !== null) return;
    e.stopPropagation();
    try {
      (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    } catch {
      // Window fallback still tracks move/release by pointerId
    }
    joyPointerIdRef.current = e.pointerId;
    setJoyActive(true);
    updateJoystick(e.clientX, e.clientY);
  };

  const handleJoyMove = (e: React.PointerEvent) => {
    if (joyPointerIdRef.current !== e.pointerId) return;
    e.stopPropagation();
    updateJoystick(e.clientX, e.clientY);
  };

  const handleJoyUp = (e: React.PointerEvent) => {
    if (joyPointerIdRef.current !== e.pointerId) return;
    e.stopPropagation();
    joyPointerIdRef.current = null;
    setJoyActive(false);
    setJoyKnob({ x: 0, y: 0 });
    onJoystickMove(0, 0);
  };

  const handleLookDown = (e: React.PointerEvent) => {
    if (lookPointerRef.current !== null) return;
    if (
      e.pointerId === joyPointerIdRef.current ||
      e.pointerId === minePointerIdRef.current ||
      e.pointerId === attackPointerIdRef.current
    ) {
      return;
    }
    e.stopPropagation();
    try {
      (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    } catch {
      // Window fallback tracks by pointerId
    }
    lookPointerRef.current = { id: e.pointerId, lastX: e.clientX, lastY: e.clientY };
  };

  const handleLookMove = (e: React.PointerEvent) => {
    if (!lookPointerRef.current || lookPointerRef.current.id !== e.pointerId) return;
    e.stopPropagation();
    const dx = e.clientX - lookPointerRef.current.lastX;
    const dy = e.clientY - lookPointerRef.current.lastY;
    lookPointerRef.current.lastX = e.clientX;
    lookPointerRef.current.lastY = e.clientY;
    onLookDelta(dx * 1.4, dy * 1.4);
  };

  const handleLookUp = (e: React.PointerEvent) => {
    if (!lookPointerRef.current || lookPointerRef.current.id !== e.pointerId) return;
    e.stopPropagation();
    lookPointerRef.current = null;
  };

  const handleMineDown = (e: React.PointerEvent) => {
    e.stopPropagation();
    if (minePointerIdRef.current !== null) return;
    try {
      (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    } catch {
      // Window fallback still tracks pointerup/cancel
    }
    minePointerIdRef.current = e.pointerId;
    setMineHeld(true);
    onBreakStart();
  };

  const handleMineEnd = (e: React.PointerEvent) => {
    if (minePointerIdRef.current !== e.pointerId) return;
    e.stopPropagation();
    minePointerIdRef.current = null;
    setMineHeld(false);
    onBreakEnd();
  };

  const handleAttackDown = (e: React.PointerEvent) => {
    e.stopPropagation();
    if (attackPointerIdRef.current !== null) return;
    try {
      (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    } catch {
      // Window fallback still tracks pointerup/cancel
    }
    attackPointerIdRef.current = e.pointerId;
    setAttackHeld(true);
    onAttackStart();
  };

  const handleAttackEnd = (e: React.PointerEvent) => {
    if (attackPointerIdRef.current !== e.pointerId) return;
    e.stopPropagation();
    attackPointerIdRef.current = null;
    setAttackHeld(false);
    onAttackEnd();
  };

  const handleCopyRoom = () => {
    if (!roomCode) return;
    navigator.clipboard?.writeText(roomCode).catch(() => {});
    setCopiedRoom(true);
    soundEngine.playUiClick();
    window.setTimeout(() => setCopiedRoom(false), 1600);
  };

  const selectedSlot = hud.hotbar[hud.selectedHotbar];
  const selectedName = selectedSlot ? ITEMS3D[selectedSlot.itemId].name : '';
  const selectedDur = getDurabilityInfo(selectedSlot);

  const hour = Math.floor(((hud.timeOfDay + 0.25) % 1) * 24);
  const timeLabel = `${hour.toString().padStart(2, '0')}:00`;

  const hurtIntensity = Math.max(0, Math.min(1, hud.hurtFlash ?? 0));
  const bowCharge = Math.max(0, Math.min(1, hud.bowCharge ?? 0));
  const cooldownPct = Math.max(0, Math.min(1, hud.attackCooldownPct ?? 0));
  const micActive = Boolean(
    settings.voice?.enabled &&
      settings.voice?.micEnabled &&
      (!settings.voice?.pushToTalk || voice?.pttActive)
  );
  const speakerActive = Boolean(
    settings.voice?.enabled && settings.voice?.speakerEnabled && !settings.voice?.muteAll
  );

  return (
    <div className="fixed inset-0 z-20 pointer-events-none select-none">
      {/* Player Damage Red Vignette */}
      {hurtIntensity > 0.01 && (
        <div
          style={{
            opacity: Math.min(0.85, hurtIntensity * 0.9),
            boxShadow: `inset 0 0 ${Math.round(52 + hurtIntensity * 70)}px rgba(220, 38, 38, 0.92)`,
          }}
          className="fixed inset-0 border-4 border-rose-600/80 pointer-events-none transition-opacity duration-75"
        />
      )}

      {/* Mobile Right Look Drag Zone (independent touch ID, sits cleanly behind buttons) */}
      {showMobileControls && (
        <div
          onPointerDown={handleLookDown}
          onPointerMove={handleLookMove}
          onPointerUp={handleLookUp}
          onPointerCancel={handleLookUp}
          className="fixed inset-y-12 right-0 left-[34%] pointer-events-auto touch-none"
        />
      )}

      {/* Top Left: Compact Stats & World Coordinates (auto-scales cleanly for Portrait vs Landscape) */}
      <div
        style={{ opacity: settings.hud.hudOpacity }}
        className={`fixed flex flex-col gap-1 pointer-events-auto ${
          compactLandscape ? 'top-2 left-2.5' : 'top-3 left-3'
        }`}
      >
        <div
          className={`flex items-center bg-[#0e141a]/90 border border-white/15 ${
            compactLandscape
              ? 'gap-2.5 px-2.5 py-1 text-[11px]'
              : 'gap-2.5 sm:gap-3 px-2.5 sm:px-3 py-1.5 sm:py-2 text-xs'
          }`}
        >
          <div className="flex items-center gap-1.5">
            <Heart className="w-3.5 h-3.5 text-rose-400 fill-rose-400 shrink-0" />
            {hud.mode === 'creative' ? (
              <span className="font-mono-num font-bold text-white">∞</span>
            ) : (
              <div className="flex items-center gap-1.5">
                <div className="hidden xs:block sm:block w-14 h-2 bg-black/70 border border-rose-500/40 overflow-hidden">
                  <div
                    className={`h-full transition-all duration-150 ${
                      hud.hp / Math.max(1, hud.maxHp) > 0.5
                        ? 'bg-emerald-400'
                        : hud.hp / Math.max(1, hud.maxHp) > 0.25
                          ? 'bg-amber-400'
                          : 'bg-rose-500'
                    }`}
                    style={{
                      width: `${Math.max(0, Math.min(100, Math.round((hud.hp / Math.max(1, hud.maxHp)) * 100)))}%`,
                    }}
                  />
                </div>
                <span className="font-mono-num font-bold text-white">
                  {hud.hp}/{hud.maxHp}
                </span>
              </div>
            )}
          </div>
          <div className="flex items-center gap-1">
            <Utensils className="w-3.5 h-3.5 text-amber-400" />
            <span className="font-mono-num font-bold text-white">
              {hud.mode === 'creative' ? '∞' : `${hud.hunger}/${hud.maxHunger}`}
            </span>
          </div>
          {hud.armor > 0 && (
            <div className="flex items-center gap-1">
              <Shield className="w-3.5 h-3.5 text-[#38bdf8]" />
              <span className="font-mono-num font-bold text-[#7dd3fc]">{hud.armor}</span>
            </div>
          )}
          <div className="text-[#fde047] font-mono-num font-bold">
            Lv.{hud.level} · {hud.coins}c
          </div>
        </div>

        <div
          className={`bg-[#0e141a]/82 border border-white/10 font-mono-num text-slate-300 w-fit ${
            compactLandscape ? 'px-2 py-0.5 text-[10px]' : 'px-2.5 py-1 text-[11px]'
          }`}
        >
          Day {hud.day} ({timeLabel}) · <span className="capitalize text-[#4ade80]">{hud.biome}</span> ·{' '}
          {hud.coords.x}, {hud.coords.y}, {hud.coords.z}
        </div>

        {(hud.inWater || (hud.oxygen !== undefined && hud.oxygen < (hud.maxOxygen ?? 10))) && (
          <div className="flex items-center gap-2 bg-[#082f49]/90 border border-cyan-400/50 px-2.5 py-1 w-fit text-[11px] font-mono-num text-cyan-100">
            <span className="text-cyan-300 font-bold">O₂</span>
            <div className="w-20 h-1.5 bg-black/70 border border-cyan-400/40 overflow-hidden">
              <div
                className="h-full bg-cyan-400 transition-all duration-150"
                style={{
                  width: `${Math.max(0, Math.min(100, Math.round(((hud.oxygen ?? 10) / Math.max(1, hud.maxOxygen ?? 10)) * 100)))}%`,
                }}
              />
            </div>
            <span>
              {hud.oxygen ?? 10}/{hud.maxOxygen ?? 10}
            </span>
          </div>
        )}
      </div>

      {/* Top Right: Quick Actions & Room Code */}
      <div
        style={{ opacity: settings.hud.hudOpacity }}
        className={`fixed flex items-center gap-1.5 pointer-events-auto ${
          compactLandscape ? 'top-2 right-2.5' : 'top-3 right-3'
        }`}
      >
        {roomCode && (
          <>
            <button
              onClick={handleCopyRoom}
              className={`flex items-center gap-1 bg-[#0e141a]/90 hover:bg-[#17212b] border border-[#38bdf8]/50 font-mono-num text-[#7dd3fc] cursor-pointer ${
                compactLandscape ? 'px-2 py-1.5 text-[11px]' : 'px-2.5 py-2 text-xs'
              }`}
            >
              {copiedRoom ? <Check className="w-3.5 h-3.5 text-[#4ade80]" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{roomCode}</span>
            </button>
            <button
              onClick={() => {
                soundEngine.playUiClick();
                setChatOpen((v) => !v);
                setVoiceOpen(false);
              }}
              aria-label="Toggle Room Chat"
              className={`bg-[#0e141a]/90 hover:bg-[#17212b] border border-white/15 text-slate-200 cursor-pointer ${
                compactLandscape ? 'p-1.5' : 'p-2'
              }`}
            >
              <MessageSquare className="w-4 h-4" />
            </button>
            {settings.voice?.enabled && voice && (
              <>
                <button
                  type="button"
                  onPointerDown={(e) => {
                    e.stopPropagation();
                    if (settings.voice.pushToTalk) onPushToTalkStart?.();
                  }}
                  onPointerUp={(e) => {
                    e.stopPropagation();
                    if (settings.voice.pushToTalk) onPushToTalkEnd?.();
                  }}
                  onPointerCancel={() => {
                    if (settings.voice.pushToTalk) onPushToTalkEnd?.();
                  }}
                  onClick={() => {
                    if (!settings.voice.pushToTalk) {
                      soundEngine.playUiToggle();
                      onToggleMic?.();
                    }
                  }}
                  title={
                    settings.voice.pushToTalk
                      ? 'Hold to Talk (T)'
                      : micActive
                        ? 'Mute Microphone'
                        : 'Unmute Microphone'
                  }
                  className={`border cursor-pointer flex items-center gap-1 ${
                    compactLandscape ? 'p-1.5 text-[11px]' : 'p-2 text-xs'
                  } ${
                    micActive
                      ? voice.localSpeaking
                        ? 'bg-emerald-700/95 border-[#4ade80] text-white'
                        : 'bg-[#1a2e22]/90 border-emerald-400/60 text-emerald-200'
                      : 'bg-[#0e141a]/90 border-white/15 text-slate-300'
                  }`}
                >
                  {micActive ? <Mic className="w-4 h-4" /> : <MicOff className="w-4 h-4 text-rose-400" />}
                  {settings.voice.pushToTalk && <span className="hidden md:inline font-mono-num">PTT</span>}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    soundEngine.playUiToggle();
                    onToggleSpeaker?.();
                  }}
                  title={speakerActive ? 'Mute Voice Output' : 'Enable Voice Output'}
                  className={`bg-[#0e141a]/90 hover:bg-[#17212b] border border-white/15 cursor-pointer ${
                    compactLandscape ? 'p-1.5' : 'p-2'
                  } ${speakerActive ? 'text-[#7dd3fc]' : 'text-rose-400'}`}
                >
                  {speakerActive ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    soundEngine.playUiClick();
                    setVoiceOpen((v) => !v);
                    setChatOpen(false);
                  }}
                  title="Voice Peers & Moderation"
                  className={`flex items-center gap-1 bg-[#0e141a]/90 hover:bg-[#17212b] border cursor-pointer ${
                    compactLandscape ? 'px-2 py-1.5 text-[11px]' : 'px-2 py-2 text-xs'
                  } ${
                    voice.status === 'connected'
                      ? 'border-emerald-400/50 text-emerald-200'
                      : voice.status === 'error'
                        ? 'border-rose-500/60 text-rose-200'
                        : 'border-white/15 text-slate-300'
                  }`}
                >
                  <Users className="w-3.5 h-3.5" />
                  <span className="font-mono-num">{voice.peers.length + 1}</span>
                </button>
              </>
            )}
          </>
        )}

        <button
          onClick={() => {
            soundEngine.playUiToggle();
            onToggleCamera();
          }}
          title="Switch 1st / 3rd / Front Camera (V)"
          className={`bg-[#0e141a]/90 hover:bg-[#17212b] border border-white/15 text-xs text-slate-200 flex items-center gap-1 cursor-pointer ${
            compactLandscape ? 'px-2 py-1.5' : 'px-2.5 py-2'
          }`}
        >
          <Camera className="w-4 h-4 text-[#fbbf24]" />
          <span className="hidden sm:inline">
            {hud.cameraMode === 'first' ? '1st' : hud.cameraMode === 'third_rear' ? '3rd' : 'Front'}
          </span>
        </button>

        {hud.cameraMode !== 'first' && onZoomCamera && (
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => {
                soundEngine.playUiToggle();
                onZoomCamera(-0.6);
              }}
              title="Zoom Camera In"
              className={`bg-[#0e141a]/90 hover:bg-[#17212b] border border-white/15 text-slate-200 cursor-pointer ${
                compactLandscape ? 'p-1.5' : 'p-2'
              }`}
            >
              <ZoomIn className="w-3.5 h-3.5 text-sky-300" />
            </button>
            <button
              type="button"
              onClick={() => {
                soundEngine.playUiToggle();
                onZoomCamera(0.6);
              }}
              title="Zoom Camera Out"
              className={`bg-[#0e141a]/90 hover:bg-[#17212b] border border-white/15 text-slate-200 cursor-pointer ${
                compactLandscape ? 'p-1.5' : 'p-2'
              }`}
            >
              <ZoomOut className="w-3.5 h-3.5 text-sky-300" />
            </button>
          </div>
        )}

        <button
          onClick={() => {
            soundEngine.playUiClick();
            onOpenInventory();
          }}
          title="Inventory, Armor & Repair (B)"
          className={`bg-[#0e141a]/90 hover:bg-[#17212b] border border-white/15 text-xs text-slate-200 flex items-center gap-1 cursor-pointer ${
            compactLandscape ? 'px-2 py-1.5' : 'px-2.5 py-2'
          }`}
        >
          <Backpack className="w-4 h-4 text-[#4ade80]" />
          <span className="hidden sm:inline">Craft</span>
        </button>

        <button
          onClick={() => {
            soundEngine.playUiClick();
            onOpenPause();
          }}
          title="Pause Menu (Esc)"
          className={`bg-[#0e141a]/90 hover:bg-[#17212b] border border-white/20 text-white cursor-pointer ${
            compactLandscape ? 'p-1.5' : 'p-2'
          }`}
        >
          <Pause className="w-4 h-4" />
        </button>
      </div>

      {/* Live Mini-Map & Expandable Waypoint Map */}
      <MiniMap3D
        hud={hud}
        getMiniMapSample={getMiniMapSample}
        onAddMarker={onAddMarker}
        onRemoveMarker={onRemoveMarker}
        opacity={settings.hud.hudOpacity}
        compactLandscape={compactLandscape}
      />

      {/* Collapsible Multiplayer Chat Drawer */}
      {roomCode && chatOpen && (
        <div
          className={`fixed right-3 w-72 z-30 flex flex-col bg-[#0e141a]/95 border border-[#38bdf8]/45 pointer-events-auto ${
            compactLandscape ? 'top-28 max-h-44' : 'top-44 max-h-60'
          }`}
        >
          <div className="flex items-center justify-between px-3 py-1.5 border-b border-white/10 text-xs text-[#7dd3fc]">
            <span>Room {roomCode} Chat</span>
            <button onClick={() => setChatOpen(false)} className="text-slate-400 hover:text-white cursor-pointer">
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
          <div className="flex-1 overflow-y-auto p-2 space-y-1 text-xs">
            {chatMessages.map((m) => (
              <div key={m.id} className={m.system ? 'text-amber-300/90' : 'text-slate-200'}>
                {!m.system && <strong className="text-[#4ade80]">{m.sender}: </strong>}
                <span>{m.text}</span>
              </div>
            ))}
          </div>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!chatInput.trim()) return;
              onSendChat(chatInput);
              setChatInput('');
            }}
            className="flex border-t border-white/10"
          >
            <input
              type="text"
              maxLength={140}
              value={chatInput}
              onChange={(e) => setChatInput(e.target.value)}
              placeholder="Message friends..."
              className="flex-1 px-2.5 py-1.5 bg-transparent text-xs text-white outline-none"
            />
            <button type="submit" className="px-2.5 text-[#38bdf8] hover:text-white cursor-pointer">
              <Send className="w-3.5 h-3.5" />
            </button>
          </form>
        </div>
      )}

      {/* Collapsible Voice Chat Peers & Moderation Drawer */}
      {roomCode && voiceOpen && voice && (
        <div
          className={`fixed right-3 w-76 z-30 flex flex-col bg-[#0e141a]/95 border border-emerald-400/45 pointer-events-auto shadow-xl ${
            compactLandscape ? 'top-28 max-h-56' : 'top-44 max-h-80'
          }`}
        >
          <div className="flex items-center justify-between px-3 py-1.5 border-b border-white/10 text-xs text-emerald-300">
            <span className="truncate">
              Voice · {voice.status.toUpperCase()}
              {voice.diagnostics.transportMode !== 'none'
                ? ` (${voice.diagnostics.transportMode})`
                : ''}
              {voice.rttMs ? ` · ${voice.rttMs}ms` : ''}
            </span>
            <button onClick={() => setVoiceOpen(false)} className="text-slate-400 hover:text-white cursor-pointer">
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
          {(voice.error || voice.micPermissionError) && (
            <div className="px-3 py-1.5 bg-rose-950/90 border-b border-rose-500/50 text-[11px] text-rose-200 flex items-center justify-between gap-2">
              <span className="leading-tight">{voice.micPermissionError || voice.error}</span>
              <button
                type="button"
                onClick={() => {
                  onRequestMicPermission?.();
                  onRetryVoice?.();
                }}
                className="shrink-0 px-2 py-0.5 bg-rose-700 hover:bg-rose-600 border border-rose-300/60 text-[10px] font-semibold text-white cursor-pointer"
              >
                Grant Mic
              </button>
            </div>
          )}
          {voice.audioPlaybackBlocked && (
            <button
              type="button"
              onClick={() => onUnlockVoiceAudio?.()}
              className="mx-2 mt-2 px-2.5 py-1.5 bg-amber-700 hover:bg-amber-600 border border-amber-300 text-[11px] font-semibold text-white cursor-pointer"
            >
              Tap to Enable Incoming Voice Audio
            </button>
          )}
          <div className="px-3 py-1.5 border-b border-white/10 flex items-center gap-2">
            <span className="text-[10px] text-slate-400 uppercase">Mic</span>
            <div className="flex-1 h-1.5 bg-black/70 overflow-hidden">
              <div
                className={`h-full transition-all duration-75 ${
                  voice.localSpeaking ? 'bg-[#4ade80]' : 'bg-sky-400'
                }`}
                style={{ width: `${Math.round((voice.micLevel || 0) * 100)}%` }}
              />
            </div>
            <span className="text-[10px] font-mono-num text-slate-400">
              {voice.diagnostics.localTrackState}
            </span>
          </div>
          <div className="flex-1 overflow-y-auto p-2 space-y-1.5 text-xs">
            {voice.peers.length === 0 ? (
              <div className="text-slate-400 text-[11px] py-2 text-center">
                No other players in voice yet.
              </div>
            ) : (
              voice.peers.map((p) => (
                <div
                  key={p.uid}
                  className="flex items-center justify-between gap-2 px-2 py-1.5 bg-[#131c24] border border-white/10"
                >
                  <div className="min-w-0 flex items-center gap-1.5">
                    <span
                      className={`w-2 h-2 rounded-full shrink-0 ${
                        p.speaking
                          ? 'bg-[#4ade80]'
                          : p.micEnabled
                            ? 'bg-amber-300'
                            : 'bg-slate-600'
                      }`}
                    />
                    <span className="truncate font-medium text-white">{p.name}</span>
                    <span className="text-[9px] font-mono-num px-1 bg-black/40 border border-white/10 text-sky-300 shrink-0">
                      {p.transport}
                    </span>
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => onTogglePeerMute?.(p.uid)}
                      title={p.mutedByMe ? 'Unmute Player' : 'Mute Player'}
                      className={`p-1 border cursor-pointer ${
                        p.mutedByMe
                          ? 'bg-amber-900/60 border-amber-400 text-amber-200'
                          : 'bg-[#0e141a] border-white/15 text-slate-300 hover:text-white'
                      }`}
                    >
                      {p.mutedByMe ? <VolumeX className="w-3 h-3" /> : <Volume2 className="w-3 h-3" />}
                    </button>
                    <button
                      type="button"
                      onClick={() => onTogglePeerBlock?.(p.uid)}
                      title={p.blocked ? 'Unblock Player' : 'Block Player Audio'}
                      className={`p-1 border cursor-pointer ${
                        p.blocked
                          ? 'bg-rose-900/70 border-rose-400 text-rose-200'
                          : 'bg-[#0e141a] border-white/15 text-slate-300 hover:text-rose-300'
                      }`}
                    >
                      <Ban className="w-3 h-3" />
                    </button>
                    {onReportPeer && (
                      <button
                        type="button"
                        disabled={reportedUid === p.uid}
                        onClick={() => {
                          setReportedUid(p.uid);
                          void onReportPeer(p.uid, p.name, 'Voice chat misconduct').catch(() => {});
                        }}
                        title="Report Misconduct"
                        className="p-1 bg-[#0e141a] border border-white/15 text-slate-400 hover:text-amber-300 cursor-pointer disabled:opacity-40"
                      >
                        <Flag className="w-3 h-3" />
                      </button>
                    )}
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* Center Crosshair, Hardness Break Bar, Bow Draw & Creature Target */}
      <div className="fixed inset-0 flex items-center justify-center pointer-events-none">
        <div className="relative flex flex-col items-center">
          {hud.targetCreatureName && (
            <div className="mb-3 px-2 py-0.5 bg-[#0e141a]/88 border border-rose-400/55 text-[10px] font-semibold text-rose-200 shadow">
              {hud.targetCreatureName}
            </div>
          )}
          <div className={`w-4 h-0.5 shadow ${hud.targetCreatureName ? 'bg-rose-400' : 'bg-white/85'}`} />
          <div className={`w-0.5 h-4 shadow -mt-2.25 ${hud.targetCreatureName ? 'bg-rose-400' : 'bg-white/85'}`} />

          {hud.isBowEquipped && bowCharge > 0.02 && (
            <div className="mt-4 flex flex-col items-center gap-0.5">
              <div className="w-20 h-1.5 bg-black/75 border border-amber-300/60 overflow-hidden">
                <div
                  className={`h-full transition-all duration-75 ${
                    bowCharge >= 0.85 ? 'bg-emerald-400' : 'bg-amber-400'
                  }`}
                  style={{ width: `${Math.round(bowCharge * 100)}%` }}
                />
              </div>
              <span className="text-[9px] font-mono-num text-amber-200 drop-shadow">
                {bowCharge >= 0.85 ? 'FULL DRAW' : `${Math.round(bowCharge * 100)}%`}
              </span>
            </div>
          )}

          {hud.breakProgress > 0.01 && (
            <div className="mt-4 flex flex-col items-center">
              <div className="w-20 h-1.5 bg-black/75 border border-white/30 overflow-hidden">
                <div
                  className={`h-full transition-all duration-75 ${
                    hud.targetRequirementMet ? 'bg-[#fbbf24]' : 'bg-rose-500'
                  }`}
                  style={{ width: `${Math.min(100, Math.round(hud.breakProgress * 100))}%` }}
                />
              </div>
            </div>
          )}

          {hud.targetBlockName && !hud.targetRequirementMet && hud.targetToolHint && (
            <div className="mt-3 flex items-center gap-1.5 px-2.5 py-1 bg-rose-950/90 border border-rose-500/70 text-[11px] text-rose-100 shadow">
              <AlertTriangle className="w-3.5 h-3.5 text-amber-300 shrink-0" />
              <span>
                {hud.targetBlockName}: {hud.targetToolHint}
              </span>
            </div>
          )}
        </div>
      </div>

      {/* Desktop Click-to-Lock Hint */}
      {!showMobileControls && !pointerLocked && !hud.isDead && (
        <div className="fixed top-16 left-1/2 -translate-x-1/2 px-3 py-1 bg-[#0e141a]/88 border border-white/15 text-[11px] text-slate-300 whitespace-nowrap">
          Click scene to look with mouse · WASD Move · E Interact · F Off-Hand · B Craft/Repair · Esc Pause
        </div>
      )}

      {/* Clean Contextual Interaction Prompt */}
      {hud.targetPrompt && (
        <button
          type="button"
          onPointerDown={(e) => {
            e.stopPropagation();
            onUseOrPlace();
          }}
          className={`fixed left-1/2 -translate-x-1/2 flex items-center gap-1.5 px-3 py-1.5 bg-[#0e141a]/92 hover:bg-[#1b2733] border border-[#fbbf24]/65 text-xs font-pixel text-[#fef3c7] pointer-events-auto cursor-pointer shadow-lg whitespace-nowrap ${
            compactLandscape ? 'bottom-[70px]' : showMobileControls ? 'bottom-24' : 'bottom-20'
          }`}
        >
          {hud.targetActionKind === 'chest' ? (
            <Box className="w-3.5 h-3.5 text-[#fbbf24]" />
          ) : hud.targetActionKind === 'crafting_table' ? (
            <Hammer className="w-3.5 h-3.5 text-[#4ade80]" />
          ) : hud.targetActionKind === 'bed' ? (
            <Bed className="w-3.5 h-3.5 text-rose-300" />
          ) : hud.targetActionKind === 'sign' ? (
            <BookOpen className="w-3.5 h-3.5 text-amber-200" />
          ) : hud.targetActionKind === 'shop' ? (
            <ShoppingBag className="w-3.5 h-3.5 text-[#fbbf24]" />
          ) : hud.targetActionKind === 'minecart' ? (
            <Train className="w-3.5 h-3.5 text-sky-300" />
          ) : hud.targetActionKind === 'fishing' ? (
            <Fish className="w-3.5 h-3.5 text-cyan-300" />
          ) : hud.targetActionKind === 'door' || hud.targetActionKind === 'gate' ? (
            <DoorOpen className="w-3.5 h-3.5 text-amber-300" />
          ) : (
            <Sparkles className="w-3.5 h-3.5 text-orange-300" />
          )}
          <span>{hud.targetActionLabel || hud.targetPrompt}</span>
          {!showMobileControls && (
            <span className="text-[10px] font-mono-num text-slate-400">[E]</span>
          )}
        </button>
      )}

      {/* Held Item Name + Tier/Durability & 9-Slot Bottom Hotbar */}
      <div
        style={{ opacity: settings.hud.hudOpacity }}
        className={`fixed left-1/2 -translate-x-1/2 flex flex-col items-center gap-1 pointer-events-auto ${
          compactLandscape ? 'bottom-1.5' : 'bottom-2.5'
        }`}
      >
        {selectedName && (
          <div className="flex items-center gap-2 px-2.5 py-0.5 bg-[#0e141a]/88 border border-white/10 text-[10px] sm:text-[11px] text-[#fef3c7]">
            <span>{selectedName}</span>
            {hud.heldToolStatus && hud.heldToolStatus.tier > 0 && (
              <span className="text-[10px] text-[#7dd3fc]">
                T{hud.heldToolStatus.tier} {TIER_NAMES[hud.heldToolStatus.tier]}
              </span>
            )}
            {selectedDur && (
              <span
                className={`font-mono-num text-[10px] ${
                  selectedDur.broken ? 'text-rose-400 font-bold' : 'text-emerald-300'
                }`}
              >
                {selectedDur.broken ? 'BROKEN' : `${selectedDur.cur}/${selectedDur.max}`}
              </span>
            )}
          </div>
        )}

        <div className="flex items-center gap-1.5">
          {/* Off-Hand Quick Slot (Shield / Torch / Secondary) */}
          {(() => {
            const offSlot = hud.offhandSlot || null;
            const offDur = getDurabilityInfo(offSlot);
            const offName = offSlot ? ITEMS3D[offSlot.itemId]?.name : null;
            return (
              <button
                type="button"
                onClick={() => {
                  soundEngine.playUiToggle();
                  onSwapOffhand?.();
                }}
                title={
                  offName
                    ? `Off-Hand: ${offName} — Tap or press [F] to swap`
                    : 'Off-Hand Slot — Tap or press [F] to swap held item'
                }
                className={`relative flex items-center justify-center border p-1 bg-[#0e141a]/92 cursor-pointer transition-colors ${
                  compactLandscape
                    ? 'w-11 h-11'
                    : width < 400
                      ? 'w-[43px] h-[43px]'
                      : 'w-12 h-12 sm:w-[52px] sm:h-[52px]'
                } ${
                  offSlot
                    ? 'border-[#38bdf8]/65 hover:border-[#fbbf24]'
                    : 'border-white/20 hover:border-white/45'
                }`}
              >
                {offSlot ? (
                  <>
                    <ItemSwatch3D itemId={offSlot.itemId} size={compactLandscape || width < 400 ? 20 : 24} />
                    {offSlot.count > 1 && (
                      <span className="absolute bottom-1 right-1 text-[10px] font-mono-num font-bold text-white drop-shadow-[0_1px_1px_#000]">
                        {offSlot.count}
                      </span>
                    )}
                    {offDur && (
                      <div className="absolute bottom-1 left-1.5 right-1.5 h-1 bg-black/80">
                        <div
                          className={`h-full ${offDur.colorClass}`}
                          style={{ width: `${offDur.pct}%` }}
                        />
                      </div>
                    )}
                  </>
                ) : (
                  <Shield className="w-4 h-4 text-slate-500/75" />
                )}
              </button>
            );
          })()}

          <div className="flex items-center gap-0.5 sm:gap-1 p-1 bg-[#0e141a]/92 border border-[#c4a46c]/45">
            {hud.hotbar.map((slot, idx) => {
              const active = idx === hud.selectedHotbar;
              const dur = getDurabilityInfo(slot);
              return (
                <button
                  key={`hb_${idx}`}
                  onClick={() => {
                    soundEngine.playUiToggle();
                    onSelectHotbar(idx);
                  }}
                  className={`relative flex items-center justify-center border cursor-pointer ${
                    compactLandscape
                      ? 'w-9 h-9'
                      : width < 400
                        ? 'w-[35px] h-[35px]'
                        : 'w-10 h-10 sm:w-11 sm:h-11'
                  } ${
                    active
                      ? 'bg-[#2d6a4f]/65 border-[#fbbf24]'
                      : dur?.broken
                        ? 'bg-rose-950/50 border-rose-500/60'
                        : 'bg-[#141d26] border-white/15 hover:border-white/35'
                  }`}
                >
                  {slot ? (
                    <>
                      <ItemSwatch3D itemId={slot.itemId} size={compactLandscape || width < 400 ? 20 : 24} />
                      {slot.count > 1 && (
                        <span className="absolute bottom-0.5 right-0.5 text-[10px] font-mono-num font-bold text-white drop-shadow-[0_1px_1px_#000]">
                          {slot.count}
                        </span>
                      )}
                      {dur && (
                        <>
                          {dur.broken && (
                            <span className="absolute top-0 right-0.5 text-[9px] font-bold text-rose-400">
                              ✕
                            </span>
                          )}
                          <div className="absolute bottom-0.5 left-1 right-1 h-1 bg-black/80">
                            <div
                              className={`h-full ${dur.colorClass}`}
                              style={{ width: `${dur.pct}%` }}
                            />
                          </div>
                        </>
                      )}
                    </>
                  ) : (
                    <span className="text-[10px] text-slate-600 font-mono-num">{idx + 1}</span>
                  )}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Mobile Left Virtual Joystick + Sneak / Run Toggles */}
      {showMobileControls && (
        <div
          style={{ opacity: settings.hud.hudOpacity }}
          className={`fixed flex flex-col items-start gap-2 pointer-events-none ${
            compactLandscape ? 'bottom-3 left-3' : 'bottom-24 left-3'
          }`}
        >
          <div className="flex items-center gap-1.5 pointer-events-auto">
            {onToggleCrouch && (
              <button
                type="button"
                onPointerDown={(e) => {
                  e.stopPropagation();
                  soundEngine.playUiToggle();
                  onToggleCrouch();
                }}
                className={`px-2.5 py-1 border text-[10px] font-bold tracking-wide cursor-pointer touch-none ${
                  hud.crouching
                    ? 'bg-amber-600/95 border-amber-200 text-white'
                    : 'bg-[#0e141a]/82 border-white/25 text-slate-200'
                }`}
              >
                {hud.crouching ? 'SNEAKING' : 'SNEAK'}
              </button>
            )}
            {onToggleSprint && (
              <button
                type="button"
                onPointerDown={(e) => {
                  e.stopPropagation();
                  soundEngine.playUiToggle();
                  onToggleSprint();
                }}
                className={`px-2.5 py-1 border text-[10px] font-bold tracking-wide cursor-pointer touch-none ${
                  hud.sprinting
                    ? 'bg-emerald-600/95 border-emerald-200 text-white'
                    : 'bg-[#0e141a]/82 border-white/25 text-slate-200'
                }`}
              >
                {hud.sprinting ? 'RUNNING' : 'RUN'}
              </button>
            )}
          </div>

          <div
            ref={joyBaseRef}
            onPointerDown={handleJoyDown}
            onPointerMove={handleJoyMove}
            onPointerUp={handleJoyUp}
            onPointerCancel={handleJoyUp}
            style={{
              width: joySize,
              height: joySize,
            }}
            className={`relative rounded-full bg-[#0e141a]/72 border-2 flex items-center justify-center pointer-events-auto touch-none transition-colors ${
              joyActive
                ? 'border-[#fbbf24]/85 shadow-[0_0_16px_rgba(251,191,36,0.28)]'
                : 'border-white/25'
            }`}
          >
            {/* Dead-zone guide ring */}
            <div
              style={{
                width: Math.round(joySize * joyDeadzone * 2),
                height: Math.round(joySize * joyDeadzone * 2),
              }}
              className="rounded-full border border-white/15 pointer-events-none absolute"
            />
            {/* Directional ticks */}
            <span className="absolute top-1.5 w-1 h-1.5 bg-white/35 pointer-events-none" />
            <span className="absolute bottom-1.5 w-1 h-1.5 bg-white/35 pointer-events-none" />
            <span className="absolute left-1.5 w-1.5 h-1 bg-white/35 pointer-events-none" />
            <span className="absolute right-1.5 w-1.5 h-1 bg-white/35 pointer-events-none" />

            <div
              style={{
                transform: `translate(${joyKnob.x}px, ${joyKnob.y}px)`,
                width: Math.round(joySize * 0.42),
                height: Math.round(joySize * 0.42),
              }}
              className={`rounded-full border pointer-events-none transition-shadow ${
                joyActive
                  ? 'bg-[#fbbf24]/95 border-white shadow-[0_0_12px_rgba(251,191,36,0.65)]'
                  : 'bg-[#fbbf24]/78 border-white/60'
              }`}
            />
          </div>
        </div>
      )}

      {/* Mobile Right Action & Combat Cluster (Independent Multi-Touch Pointer Tracking) */}
      {showMobileControls && (
        <div
          style={{
            opacity: settings.hud.hudOpacity,
            transform: `scale(${btnScale})`,
            transformOrigin: 'bottom right',
          }}
          className={`fixed flex flex-col items-end pointer-events-auto touch-none ${
            compactLandscape ? 'bottom-2.5 right-3 gap-1.5' : 'bottom-24 right-3 gap-2.5'
          }`}
        >
          {/* Secondary Utility Row: MINE & USE */}
          <div className="flex items-center gap-2">
            <button
              type="button"
              onPointerDown={handleMineDown}
              onPointerUp={handleMineEnd}
              onPointerCancel={handleMineEnd}
              className={`rounded-full border-2 text-[11px] font-bold text-white shadow-lg touch-none transition-transform ${
                compactLandscape ? 'w-12 h-12' : 'w-13 h-13'
              } ${
                mineHeld
                  ? 'bg-amber-600 border-amber-200 scale-95'
                  : 'bg-[#7c2d12]/90 border-amber-300/75'
              }`}
            >
              MINE
            </button>
            <button
              type="button"
              onPointerDown={(e) => {
                e.stopPropagation();
                onUseOrPlace();
              }}
              className={`rounded-full bg-emerald-700/90 active:bg-emerald-500 active:scale-95 border-2 border-emerald-300/75 text-[11px] font-bold text-white shadow-lg touch-none transition-transform ${
                compactLandscape ? 'w-12 h-12' : 'w-13 h-13'
              }`}
            >
              USE
            </button>
          </div>

          {/* Primary Combat & Jump Row: Glowing 3D ATTACK + JUMP */}
          <div className="flex items-end gap-2.5">
            <button
              type="button"
              aria-label="Attack"
              onPointerDown={handleAttackDown}
              onPointerUp={handleAttackEnd}
              onPointerCancel={handleAttackEnd}
              style={{
                width: attackPx,
                height: attackPx,
              }}
              className={`relative rounded-full flex flex-col items-center justify-center border-2 text-white touch-none transition-transform ${
                attackHeld
                  ? 'bg-gradient-to-b from-orange-500 via-red-600 to-rose-800 border-amber-200 scale-95 translate-y-0.5 shadow-[0_2px_0_#7f1d1d,0_0_22px_rgba(249,115,22,0.8)]'
                  : 'bg-gradient-to-b from-orange-500 via-red-600 to-rose-700 border-amber-300/85 shadow-[0_5px_0_#7f1d1d,0_0_16px_rgba(239,68,68,0.55)]'
              }`}
            >
              {/* Cooldown or Bow Charge Progress Ring (kept mounted to preserve pointer capture) */}
              <svg
                viewBox="0 0 36 36"
                style={{ opacity: cooldownPct > 0.02 || bowCharge > 0.02 ? 1 : 0 }}
                className="absolute inset-0 w-full h-full -rotate-90 pointer-events-none transition-opacity duration-75"
              >
                <circle
                  cx="18"
                  cy="18"
                  r="16"
                  fill="none"
                  stroke={bowCharge > 0.02 ? '#4ade80' : '#fef08a'}
                  strokeWidth="2.6"
                  strokeDasharray="100"
                  strokeDashoffset={Math.round(
                    100 * (1 - (bowCharge > 0.02 ? bowCharge : cooldownPct))
                  )}
                />
              </svg>
              <Sword className={`${compactLandscape ? 'w-5 h-5' : 'w-6 h-6'} drop-shadow pointer-events-none`} />
              <span className="text-[9px] font-bold tracking-wide leading-none mt-0.5 pointer-events-none">
                {hud.isBowEquipped ? 'BOW' : 'ATK'}
              </span>
            </button>

            <button
              type="button"
              onPointerDown={(e) => {
                e.stopPropagation();
                onJump();
              }}
              className={`rounded-full bg-[#1e293b]/92 active:bg-[#0284c7] active:scale-95 border-2 border-[#38bdf8]/75 text-xs font-bold text-white shadow-[0_4px_0_#0f172a] touch-none transition-transform ${
                compactLandscape ? 'w-14 h-12' : 'w-16 h-14'
              }`}
            >
              JUMP
            </button>
          </div>
        </div>
      )}

      {/* Survival Respawn Overlay */}
      {hud.isDead && (
        <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/80 p-6 pointer-events-auto">
          <div className="w-full max-w-sm bg-[#151e27] border-2 border-rose-500/70 p-6 text-center space-y-4 shadow-2xl">
            <h2 className="font-pixel text-2xl text-rose-300">You Fell!</h2>
            <p className="text-xs text-slate-300">
              {settings.playerName} ran out of health on Day {hud.day}.
            </p>
            <div className="flex flex-col gap-2.5 pt-2">
              <button
                onClick={onRespawn}
                className="w-full py-3 bg-[#2d6a4f] hover:bg-[#388060] border border-[#52b788] font-pixel text-sm text-white cursor-pointer"
              >
                Respawn at Home Bed
              </button>
              <button
                onClick={onQuit}
                className="w-full py-2.5 bg-[#1f2c38] hover:bg-[#2a3b4b] border border-white/20 text-xs font-semibold text-slate-200 cursor-pointer"
              >
                Save &amp; Quit
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
});
