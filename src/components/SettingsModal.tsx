import React, { useRef, useState } from 'react';
import {
  X,
  User,
  Volume2,
  VolumeX,
  Gamepad2,
  RotateCcw,
  Move,
  Check,
  Play,
  LogOut,
} from 'lucide-react';
import { soundEngine } from '../game/audio';
import { DEFAULT_HUD_CONFIG } from '../game/constants';
import { GameSettings, HudConfig } from '../game/types';
import { PWAInstallButton } from './PWAInstallButton';

interface SettingsModalProps {
  settings: GameSettings;
  onChange: (next: GameSettings) => void;
  onClose: () => void;
  inGame?: boolean;
  roomCode?: string | null;
  onExitToMenu?: () => void;
}

type TabId = 'profile' | 'audio' | 'hud';

export const SettingsModal: React.FC<SettingsModalProps> = ({
  settings,
  onChange,
  onClose,
  inGame = false,
  roomCode = null,
  onExitToMenu,
}) => {
  const [tab, setTab] = useState<TabId>('profile');
  const [nameDraft, setNameDraft] = useState(settings.playerName);
  const [nameSavedFlash, setNameSavedFlash] = useState(false);

  // Dragging state for HUD customizer preview
  const previewRef = useRef<HTMLDivElement | null>(null);
  const draggingRef = useRef<{
    target: 'joystick' | 'actions' | 'hotbar';
    startX: number;
    startY: number;
    origX: number;
    origY: number;
  } | null>(null);

  const updateHud = (patch: Partial<HudConfig>) => {
    onChange({
      ...settings,
      hud: { ...settings.hud, ...patch },
    });
  };

  const handleSaveName = () => {
    const clean = nameDraft.trim().slice(0, 16) || 'Sushil';
    setNameDraft(clean);
    onChange({ ...settings, playerName: clean });
    soundEngine.playCoin();
    setNameSavedFlash(true);
    window.setTimeout(() => setNameSavedFlash(false), 1400);
  };

  const handlePreviewPointerDown = (
    target: 'joystick' | 'actions' | 'hotbar',
    e: React.PointerEvent
  ) => {
    e.stopPropagation();
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    const cur =
      target === 'joystick'
        ? settings.hud.joystickOffset
        : target === 'actions'
          ? settings.hud.actionsOffset
          : settings.hud.hotbarOffset;
    draggingRef.current = {
      target,
      startX: e.clientX,
      startY: e.clientY,
      origX: cur.x,
      origY: cur.y,
    };
  };

  const handlePreviewPointerMove = (e: React.PointerEvent) => {
    if (!draggingRef.current) return;
    const { target, startX, startY, origX, origY } = draggingRef.current;
    // Preview box is scaled ~0.45x of real screen, so amplify offset cleanly
    const dx = Math.round((e.clientX - startX) * 2.0);
    const dy = Math.round((e.clientY - startY) * 2.0);
    const clampedX = Math.max(-180, Math.min(180, origX + dx));
    const clampedY = Math.max(-160, Math.min(140, origY + dy));

    if (target === 'joystick') {
      updateHud({ joystickOffset: { x: clampedX, y: clampedY } });
    } else if (target === 'actions') {
      updateHud({ actionsOffset: { x: clampedX, y: clampedY } });
    } else {
      updateHud({ hotbarOffset: { x: clampedX, y: clampedY } });
    }
  };

  const handlePreviewPointerUp = () => {
    draggingRef.current = null;
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-xs p-3 sm:p-6">
      <div className="w-full max-w-3xl max-h-[92vh] flex flex-col bg-[#161f27] border-2 border-[#c4a46c]/55 shadow-2xl">
        {/* Modal Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-white/10">
          <div>
            <h2 className="font-pixel text-lg sm:text-xl text-[#fef3c7]">
              Settings &amp; Controls
            </h2>
            <p className="text-xs text-slate-400">
              {inGame ? 'Changes apply immediately to your active village' : 'Customize player name, sound, and HUD'}
            </p>
          </div>
          <button
            onClick={() => {
              soundEngine.playUiClick();
              onClose();
            }}
            aria-label="Close Settings"
            className="p-2 text-slate-300 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Tabs */}
        <div className="flex items-center gap-2 px-5 pt-3 border-b border-white/10 bg-[#11181f]">
          <button
            onClick={() => {
              soundEngine.playUiToggle();
              setTab('profile');
            }}
            className={`flex items-center gap-2 px-4 py-2.5 text-xs sm:text-sm font-semibold border-b-2 transition-colors whitespace-nowrap cursor-pointer ${
              tab === 'profile'
                ? 'border-[#fbbf24] text-[#fef3c7]'
                : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            <User className="w-4 h-4" />
            Name &amp; Gameplay
          </button>
          <button
            onClick={() => {
              soundEngine.playUiToggle();
              setTab('hud');
            }}
            className={`flex items-center gap-2 px-4 py-2.5 text-xs sm:text-sm font-semibold border-b-2 transition-colors whitespace-nowrap cursor-pointer ${
              tab === 'hud'
                ? 'border-[#fbbf24] text-[#fef3c7]'
                : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            <Gamepad2 className="w-4 h-4" />
            Custom HUD &amp; Joystick
          </button>
          <button
            onClick={() => {
              soundEngine.playUiToggle();
              setTab('audio');
            }}
            className={`flex items-center gap-2 px-4 py-2.5 text-xs sm:text-sm font-semibold border-b-2 transition-colors whitespace-nowrap cursor-pointer ${
              tab === 'audio'
                ? 'border-[#fbbf24] text-[#fef3c7]'
                : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            <Volume2 className="w-4 h-4" />
            Audio &amp; SFX
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-5 sm:p-6 space-y-6">
          {tab === 'profile' && (
            <div className="space-y-6">
              {/* Change Player Name */}
              <div className="space-y-2">
                <label className="block text-sm font-semibold text-[#fef3c7]">
                  Villager / Hero Name
                </label>
                <p className="text-xs text-slate-400">
                  Displayed above your character and on your village banner.
                </p>
                <div className="flex flex-col sm:flex-row gap-2.5 pt-1">
                  <input
                    type="text"
                    maxLength={16}
                    value={nameDraft}
                    onChange={(e) => setNameDraft(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') handleSaveName();
                    }}
                    placeholder="Enter hero name..."
                    className="flex-1 px-3.5 py-2.5 bg-[#0e141a] border border-white/20 focus:border-[#fbbf24] outline-none text-sm text-white font-pixel"
                  />
                  <button
                    onClick={handleSaveName}
                    className="inline-flex items-center justify-center gap-2 px-5 py-2.5 bg-[#2d6a4f] hover:bg-[#3a8463] border border-[#52b788] text-sm font-semibold text-white whitespace-nowrap cursor-pointer"
                  >
                    {nameSavedFlash ? <Check className="w-4 h-4" /> : null}
                    {nameSavedFlash ? 'Name Saved' : 'Apply Name'}
                  </button>
                </div>
              </div>

              {/* Difficulty */}
              <div className="space-y-2 pt-2 border-t border-white/10">
                <label className="block text-sm font-semibold text-[#fef3c7]">
                  Survival Difficulty
                </label>
                <div className="grid grid-cols-3 gap-2.5">
                  {(
                    [
                      { id: 'cozy', label: 'Cozy Farm', desc: 'Gentle monsters' },
                      { id: 'survival', label: 'Survival', desc: 'Balanced waves' },
                      { id: 'hardcore', label: 'Hardcore', desc: 'Fierce raids' },
                    ] as const
                  ).map((d) => (
                    <button
                      key={d.id}
                      onClick={() => {
                        soundEngine.playUiToggle();
                        onChange({ ...settings, difficulty: d.id });
                      }}
                      className={`p-3 text-left border transition-colors cursor-pointer ${
                        settings.difficulty === d.id
                          ? 'bg-[#2d6a4f]/40 border-[#4ade80] text-white'
                          : 'bg-[#10171d] border-white/10 text-slate-300 hover:border-white/25'
                      }`}
                    >
                      <div className="text-sm font-semibold">{d.label}</div>
                      <div className="text-xs text-slate-400 mt-0.5">{d.desc}</div>
                    </button>
                  ))}
                </div>
              </div>

              {/* Toggles */}
              <div className="space-y-3 pt-2 border-t border-white/10">
                <label className="block text-sm font-semibold text-[#fef3c7]">
                  Display Helpers
                </label>
                {[
                  {
                    key: 'showMinimap' as const,
                    label: 'Show Village Minimap',
                    desc: 'Displays crops, animals, market, and approaching monsters.',
                  },
                  {
                    key: 'showFloatingText' as const,
                    label: 'Floating Harvest & Combat Numbers',
                    desc: 'Shows +Gold, crop yields, and damage popups.',
                  },
                  {
                    key: 'showHints' as const,
                    label: 'Show Context Action Prompts',
                    desc: 'Displays helpful [E] prompts near stalls, wells, and cattle.',
                  },
                ].map((opt) => (
                  <label
                    key={opt.key}
                    className="flex items-center justify-between gap-4 p-3 bg-[#10171d] border border-white/10 cursor-pointer"
                  >
                    <div>
                      <div className="text-sm font-medium text-slate-100">{opt.label}</div>
                      <div className="text-xs text-slate-400">{opt.desc}</div>
                    </div>
                    <input
                      type="checkbox"
                      checked={settings[opt.key]}
                      onChange={(e) => {
                        soundEngine.playUiToggle();
                        onChange({ ...settings, [opt.key]: e.target.checked });
                      }}
                      className="w-5 h-5 accent-[#4ade80] cursor-pointer"
                    />
                  </label>
                ))}
              </div>
            </div>
          )}

          {tab === 'hud' && (
            <div className="space-y-5">
              {/* Joystick Visibility & Side */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <label className="text-xs font-semibold uppercase tracking-wider text-slate-300">
                    Virtual Joystick Visibility
                  </label>
                  <div className="grid grid-cols-3 gap-1.5">
                    {(['auto', 'always', 'off'] as const).map((m) => (
                      <button
                        key={m}
                        onClick={() => {
                          soundEngine.playUiToggle();
                          updateHud({ joystickMode: m });
                        }}
                        className={`py-2 px-2 text-xs font-semibold border capitalize cursor-pointer ${
                          settings.hud.joystickMode === m
                            ? 'bg-[#2d6a4f] border-[#4ade80] text-white'
                            : 'bg-[#10171d] border-white/10 text-slate-300'
                        }`}
                      >
                        {m === 'auto' ? 'Auto' : m === 'always' ? 'Always On' : 'Off'}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-2">
                  <label className="text-xs font-semibold uppercase tracking-wider text-slate-300">
                    Joystick Placement Side
                  </label>
                  <div className="grid grid-cols-2 gap-1.5">
                    {(['left', 'right'] as const).map((side) => (
                      <button
                        key={side}
                        onClick={() => {
                          soundEngine.playUiToggle();
                          updateHud({ joystickSide: side });
                        }}
                        className={`py-2 px-3 text-xs font-semibold border capitalize cursor-pointer ${
                          settings.hud.joystickSide === side
                            ? 'bg-[#2d6a4f] border-[#4ade80] text-white'
                            : 'bg-[#10171d] border-white/10 text-slate-300'
                        }`}
                      >
                        {side === 'left' ? 'Left Hand' : 'Right Hand'}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* Sliders */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2">
                <div className="space-y-1.5">
                  <div className="flex justify-between text-xs">
                    <span className="text-slate-300">Joystick Size</span>
                    <span className="font-mono-num text-[#fde047]">{settings.hud.joystickSize}px</span>
                  </div>
                  <input
                    type="range"
                    min={80}
                    max={150}
                    value={settings.hud.joystickSize}
                    onChange={(e) => updateHud({ joystickSize: Number(e.target.value) })}
                    className="w-full accent-[#fbbf24] cursor-pointer"
                  />
                </div>

                <div className="space-y-1.5">
                  <div className="flex justify-between text-xs">
                    <span className="text-slate-300">Action Buttons Scale</span>
                    <span className="font-mono-num text-[#fde047]">
                      {Math.round(settings.hud.actionScale * 100)}%
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0.8}
                    max={1.4}
                    step={0.05}
                    value={settings.hud.actionScale}
                    onChange={(e) => updateHud({ actionScale: Number(e.target.value) })}
                    className="w-full accent-[#fbbf24] cursor-pointer"
                  />
                </div>

                <div className="space-y-1.5">
                  <div className="flex justify-between text-xs">
                    <span className="text-slate-300">HUD Opacity</span>
                    <span className="font-mono-num text-[#fde047]">
                      {Math.round(settings.hud.hudOpacity * 100)}%
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0.35}
                    max={1.0}
                    step={0.05}
                    value={settings.hud.hudOpacity}
                    onChange={(e) => updateHud({ hudOpacity: Number(e.target.value) })}
                    className="w-full accent-[#fbbf24] cursor-pointer"
                  />
                </div>
              </div>

              {/* Hotbar Dock Position (prevents overlap with joystick/buttons) */}
              <div className="space-y-2">
                <label className="text-xs font-semibold uppercase tracking-wider text-slate-300">
                  Hotbar &amp; Options Dock (Clears Joystick Space)
                </label>
                <div className="grid grid-cols-3 gap-1.5">
                  {(['auto', 'top', 'bottom'] as const).map((dock) => (
                    <button
                      key={dock}
                      onClick={() => {
                        soundEngine.playUiToggle();
                        updateHud({ hotbarDock: dock });
                      }}
                      className={`py-2 px-2 text-xs font-semibold border cursor-pointer ${
                        settings.hud.hotbarDock === dock
                          ? 'bg-[#2d6a4f] border-[#4ade80] text-white'
                          : 'bg-[#10171d] border-white/10 text-slate-300'
                      }`}
                    >
                      {dock === 'auto' ? 'Auto (Top on Touch)' : dock === 'top' ? 'Always Top' : 'Always Bottom'}
                    </button>
                  ))}
                </div>
              </div>

              {/* Compact Top HUD Toggle */}
              <label className="flex items-center justify-between gap-4 p-3 bg-[#10171d] border border-white/10 cursor-pointer">
                <div>
                  <div className="text-sm font-medium text-slate-100">Compact Top Bar</div>
                  <div className="text-xs text-slate-400">
                    Tighter HP/Stamina meters for maximum visible farmland.
                  </div>
                </div>
                <input
                  type="checkbox"
                  checked={settings.hud.compactHud}
                  onChange={(e) => {
                    soundEngine.playUiToggle();
                    updateHud({ compactHud: e.target.checked });
                  }}
                  className="w-5 h-5 accent-[#4ade80] cursor-pointer"
                />
              </label>

              {/* Interactive Drag-to-Position HUD Sandbox */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2 text-xs font-semibold text-[#fef3c7]">
                    <Move className="w-4 h-4 text-[#fbbf24]" />
                    <span>Drag Controls to Customize HUD Positions</span>
                  </div>
                  <button
                    onClick={() => {
                      soundEngine.playUiClick();
                      onChange({ ...settings, hud: { ...DEFAULT_HUD_CONFIG } });
                    }}
                    className="inline-flex items-center gap-1 text-xs text-slate-300 hover:text-white underline cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    Reset HUD
                  </button>
                </div>

                <div
                  ref={previewRef}
                  onPointerMove={handlePreviewPointerMove}
                  onPointerUp={handlePreviewPointerUp}
                  onPointerCancel={handlePreviewPointerUp}
                  className="relative h-48 w-full bg-[#1a3322] border border-white/20 overflow-hidden select-none"
                >
                  {/* Simulated top bar */}
                  <div className="h-7 bg-black/50 border-b border-white/10 px-3 flex items-center justify-between text-[10px] text-slate-300">
                    <span>{settings.playerName} · HP 100 · Gold 120g</span>
                    <span>Day 1</span>
                  </div>

                  {/* Draggable Joystick */}
                  <div
                    onPointerDown={(e) => handlePreviewPointerDown('joystick', e)}
                    style={{
                      opacity: settings.hud.hudOpacity,
                      transform: `translate(${settings.hud.joystickOffset.x * 0.45}px, ${settings.hud.joystickOffset.y * 0.45}px)`,
                      left: settings.hud.joystickSide === 'left' ? '18px' : undefined,
                      right: settings.hud.joystickSide === 'right' ? '18px' : undefined,
                      width: `${Math.round(settings.hud.joystickSize * 0.45)}px`,
                      height: `${Math.round(settings.hud.joystickSize * 0.45)}px`,
                    }}
                    className="absolute bottom-4 rounded-full border-2 border-[#fbbf24] bg-black/45 flex items-center justify-center cursor-grab active:cursor-grabbing"
                  >
                    <div className="w-4 h-4 rounded-full bg-[#fbbf24]/80" />
                    <span className="absolute -top-4 text-[9px] font-semibold text-[#fde047] whitespace-nowrap">
                      Joystick
                    </span>
                  </div>

                  {/* Draggable Action Cluster */}
                  <div
                    onPointerDown={(e) => handlePreviewPointerDown('actions', e)}
                    style={{
                      opacity: settings.hud.hudOpacity,
                      transform: `translate(${settings.hud.actionsOffset.x * 0.45}px, ${settings.hud.actionsOffset.y * 0.45}px) scale(${settings.hud.actionScale})`,
                      right: settings.hud.joystickSide === 'left' ? '18px' : undefined,
                      left: settings.hud.joystickSide === 'right' ? '18px' : undefined,
                    }}
                    className="absolute bottom-5 flex items-center gap-1.5 p-1.5 border border-[#38bdf8] bg-black/45 cursor-grab active:cursor-grabbing"
                  >
                    <div className="w-6 h-6 rounded-full bg-rose-600/80 text-[8px] flex items-center justify-center text-white">
                      ATK
                    </div>
                    <div className="w-5 h-5 rounded-full bg-emerald-600/80 text-[8px] flex items-center justify-center text-white">
                      USE
                    </div>
                    <span className="absolute -top-4 left-0 text-[9px] font-semibold text-[#7dd3fc] whitespace-nowrap">
                      Actions
                    </span>
                  </div>

                  {/* Draggable Hotbar */}
                  <div
                    onPointerDown={(e) => handlePreviewPointerDown('hotbar', e)}
                    style={{
                      opacity: settings.hud.hudOpacity,
                      transform: `translate(calc(-50% + ${settings.hud.hotbarOffset.x * 0.45}px), ${settings.hud.hotbarOffset.y * 0.45}px)`,
                    }}
                    className={`absolute ${
                      settings.hud.hotbarDock === 'bottom' ? 'bottom-2' : 'top-9'
                    } left-1/2 px-2 py-1 border border-white/40 bg-black/60 text-[9px] text-slate-200 cursor-grab active:cursor-grabbing whitespace-nowrap`}
                  >
                    [1] [2] [3] [4] Hotbar
                  </div>
                </div>
              </div>
            </div>
          )}

          {tab === 'audio' && (
            <div className="space-y-5">
              <label className="flex items-center justify-between gap-4 p-3.5 bg-[#10171d] border border-white/10 cursor-pointer">
                <div className="flex items-center gap-3">
                  {settings.muted ? (
                    <VolumeX className="w-5 h-5 text-rose-400" />
                  ) : (
                    <Volume2 className="w-5 h-5 text-[#4ade80]" />
                  )}
                  <div>
                    <div className="text-sm font-semibold text-white">Mute All Audio</div>
                    <div className="text-xs text-slate-400">Silence sound effects and village music</div>
                  </div>
                </div>
                <input
                  type="checkbox"
                  checked={settings.muted}
                  onChange={(e) =>
                    onChange({ ...settings, muted: e.target.checked })
                  }
                  className="w-5 h-5 accent-[#4ade80] cursor-pointer"
                />
              </label>

              {[
                { key: 'masterVolume' as const, label: 'Master Volume' },
                { key: 'sfxVolume' as const, label: 'Sound Effects (Tools, Cattle, Combat)' },
                { key: 'musicVolume' as const, label: 'Village & Night Ambience Music' },
              ].map((s) => (
                <div key={s.key} className="space-y-1.5">
                  <div className="flex justify-between text-sm">
                    <span className="text-slate-200">{s.label}</span>
                    <span className="font-mono-num text-[#fde047]">
                      {Math.round(settings[s.key] * 100)}%
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={1}
                    step={0.05}
                    value={settings[s.key]}
                    onChange={(e) =>
                      onChange({ ...settings, [s.key]: Number(e.target.value) })
                    }
                    className="w-full accent-[#fbbf24] cursor-pointer"
                  />
                </div>
              ))}

              {/* Sound Tester */}
              <div className="pt-3 border-t border-white/10 space-y-2">
                <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                  Preview Game Sounds
                </p>
                <div className="flex flex-wrap gap-2">
                  <button
                    onClick={() => soundEngine.playSword()}
                    className="px-3 py-1.5 bg-[#10171d] hover:bg-[#1f2c38] border border-white/15 text-xs text-slate-200 cursor-pointer"
                  >
                    Sword Slash
                  </button>
                  <button
                    onClick={() => soundEngine.playHarvest(true)}
                    className="px-3 py-1.5 bg-[#10171d] hover:bg-[#1f2c38] border border-white/15 text-xs text-slate-200 cursor-pointer"
                  >
                    Rare Harvest
                  </button>
                  <button
                    onClick={() => soundEngine.playAnimalSound('cow')}
                    className="px-3 py-1.5 bg-[#10171d] hover:bg-[#1f2c38] border border-white/15 text-xs text-slate-200 cursor-pointer"
                  >
                    Cow Moo
                  </button>
                  <button
                    onClick={() => soundEngine.playAnimalSound('goat')}
                    className="px-3 py-1.5 bg-[#10171d] hover:bg-[#1f2c38] border border-white/15 text-xs text-slate-200 cursor-pointer"
                  >
                    Goat Bleat
                  </button>
                  <button
                    onClick={() => soundEngine.playAnimalSound('hen')}
                    className="px-3 py-1.5 bg-[#10171d] hover:bg-[#1f2c38] border border-white/15 text-xs text-slate-200 cursor-pointer"
                  >
                    Hen Cluck
                  </button>
                  <button
                    onClick={() => soundEngine.playCoin()}
                    className="px-3 py-1.5 bg-[#10171d] hover:bg-[#1f2c38] border border-white/15 text-xs text-slate-200 cursor-pointer"
                  >
                    Trade Coin
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex flex-wrap items-center justify-between gap-2.5 px-5 py-3.5 border-t border-white/10 bg-[#11181f]">
          <PWAInstallButton compact />

          <div className="flex flex-wrap items-center gap-2.5 ml-auto">
            {inGame && onExitToMenu && (
              <button
                onClick={() => {
                  soundEngine.playUiClick();
                  onExitToMenu();
                }}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 bg-rose-950/90 hover:bg-rose-900 border border-rose-500/60 text-xs sm:text-sm font-semibold text-rose-100 cursor-pointer whitespace-nowrap"
              >
                <LogOut className="w-4 h-4" />
                <span>{roomCode ? 'Leave Room & Exit' : 'Save & Exit Menu'}</span>
              </button>
            )}
            <button
              onClick={() => {
                soundEngine.playUiClick();
                onClose();
              }}
              className="inline-flex items-center gap-1.5 px-5 py-2.5 bg-[#2d6a4f] hover:bg-[#388060] border border-[#52b788] text-xs sm:text-sm font-semibold text-white cursor-pointer whitespace-nowrap"
            >
              {inGame ? <Play className="w-4 h-4 fill-current" /> : null}
              <span>{inGame ? 'Resume Game' : 'Done'}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
