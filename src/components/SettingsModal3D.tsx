import React, { useEffect, useRef, useState } from 'react';
import {
  X,
  User,
  Monitor,
  Volume2,
  VolumeX,
  Gamepad2,
  Check,
  Play,
  BookOpen,
  Mic,
  MicOff,
  Sword,
  Square,
} from 'lucide-react';
import { soundEngine } from '../game/audio';
import {
  AudioOutputDeviceInfo,
  createVoiceMicTester,
  inspectVoiceEnvironment,
  listAudioOutputDevices,
  MicTesterController,
  openAndroidVoiceAppSettings,
  requestVoiceMicrophonePermission,
  unlockVoiceAudio,
  VoiceEnvironmentReport,
  VoiceSnapshot,
} from '../game/voiceChat';
import { PLAYER_SKINS } from '../game/voxel/blocks';
import { GraphicsPreset, VoxelSettings } from '../game/voxel/types3d';
import {
  applyGraphicsPresetToSettings,
  detectRecommendedGraphicsPreset,
} from '../game/voxel/worlds';

export interface PerformanceStatsSummary {
  fps: number;
  avgFps: number;
  frameMs: number;
  activeChunks: number;
  drawCalls?: number;
}

interface SettingsModal3DProps {
  settings: VoxelSettings;
  onChange: (next: VoxelSettings) => void;
  onReplayTutorial?: () => void;
  voiceStatus?: VoiceSnapshot | null;
  performanceStats?: PerformanceStatsSummary | null;
  onRetryVoice?: () => void;
  onClose: () => void;
}

type Tab3D = 'profile' | 'graphics' | 'controls' | 'audio' | 'voice';

export const SettingsModal3D: React.FC<SettingsModal3DProps> = ({
  settings,
  onChange,
  onReplayTutorial,
  voiceStatus,
  performanceStats,
  onRetryVoice,
  onClose,
}) => {
  const [tab, setTab] = useState<Tab3D>('profile');
  const [nameDraft, setNameDraft] = useState(settings.playerName);
  const [savedFlash, setSavedFlash] = useState(false);
  const [autoPresetNote, setAutoPresetNote] = useState<string | null>(null);
  const [outputDevices, setOutputDevices] = useState<AudioOutputDeviceInfo[]>([]);
  const [voiceEnv, setVoiceEnv] = useState<VoiceEnvironmentReport | null>(null);
  const [micTesting, setMicTesting] = useState(false);
  const [micLoopback, setMicLoopback] = useState(false);
  const [testLevel, setTestLevel] = useState(0);
  const [testError, setTestError] = useState<string | null>(null);
  const testerRef = useRef<MicTesterController | null>(null);

  const refreshVoiceDiagnostics = () => {
    void inspectVoiceEnvironment().then(setVoiceEnv);
    void listAudioOutputDevices().then(setOutputDevices);
  };

  useEffect(() => {
    if (tab !== 'voice') {
      testerRef.current?.stop();
      setMicTesting(false);
      setTestLevel(0);
      return;
    }
    refreshVoiceDiagnostics();
  }, [tab]);

  useEffect(() => {
    return () => {
      testerRef.current?.stop();
      testerRef.current = null;
    };
  }, []);

  const handleRequestMic = async () => {
    const res = await requestVoiceMicrophonePermission();
    if (!res.granted && res.error) {
      setTestError(res.error);
    } else {
      setTestError(null);
    }
    refreshVoiceDiagnostics();
    onRetryVoice?.();
  };

  const toggleMicTest = async () => {
    if (micTesting) {
      testerRef.current?.stop();
      setMicTesting(false);
      setTestLevel(0);
      return;
    }
    if (!testerRef.current) {
      testerRef.current = createVoiceMicTester();
    }
    setMicTesting(true);
    await testerRef.current.start(
      (lvl) => setTestLevel(lvl),
      micLoopback,
      (err) => {
        setTestError(err);
        if (err) setMicTesting(false);
      }
    );
  };

  const applyName = () => {
    const clean = nameDraft.trim().slice(0, 16) || 'Sushil';
    setNameDraft(clean);
    onChange({ ...settings, playerName: clean });
    soundEngine.playCoin();
    setSavedFlash(true);
    window.setTimeout(() => setSavedFlash(false), 1200);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-2 sm:p-6">
      <div className="w-full max-w-2xl max-h-[94vh] flex flex-col bg-[#151e27] border-2 border-[#c4a46c]/55 shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between px-4 sm:px-5 py-3 sm:py-4 border-b border-white/10 bg-[#10171e]">
          <div>
            <h2 className="font-pixel text-base sm:text-lg text-[#fef3c7]">Settings</h2>
            <p className="text-xs text-slate-400">
              Profile, graphics, controls, and sound preferences
            </p>
          </div>
          <button
            onClick={() => {
              soundEngine.playUiClick();
              onClose();
            }}
            aria-label="Close Settings"
            className="p-2 text-slate-300 hover:text-white hover:bg-white/10 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Tabs */}
        <div className="flex items-center gap-1.5 px-4 sm:px-5 pt-2.5 border-b border-white/10 bg-[#10171e] overflow-x-auto">
          {[
            { id: 'profile' as const, label: 'Profile & Skin', icon: User },
            { id: 'graphics' as const, label: '3D Graphics', icon: Monitor },
            { id: 'controls' as const, label: 'Controls & HUD', icon: Gamepad2 },
            { id: 'audio' as const, label: 'Audio', icon: Volume2 },
            { id: 'voice' as const, label: 'Voice Chat', icon: Mic },
          ].map((t) => {
            const Icon = t.icon;
            return (
              <button
                key={t.id}
                onClick={() => {
                  soundEngine.playUiToggle();
                  setTab(t.id);
                }}
                className={`flex items-center gap-1.5 px-3.5 py-2 text-xs sm:text-sm font-semibold border-b-2 whitespace-nowrap cursor-pointer ${
                  tab === t.id
                    ? 'border-[#fbbf24] text-[#fef3c7]'
                    : 'border-transparent text-slate-400 hover:text-slate-200'
                }`}
              >
                <Icon className="w-4 h-4" />
                {t.label}
              </button>
            );
          })}
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-5">
          {tab === 'profile' && (
            <div className="space-y-5">
              <div className="space-y-2">
                <label className="text-sm font-semibold text-[#fef3c7]">Player Name</label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    maxLength={16}
                    value={nameDraft}
                    onChange={(e) => setNameDraft(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') applyName();
                    }}
                    className="flex-1 px-3.5 py-2.5 bg-[#0d1319] border border-white/20 focus:border-[#fbbf24] outline-none text-sm font-pixel text-white"
                  />
                  <button
                    onClick={applyName}
                    className="inline-flex items-center gap-1.5 px-4 py-2.5 bg-[#2d6a4f] hover:bg-[#388060] border border-[#52b788] text-xs font-semibold text-white cursor-pointer"
                  >
                    {savedFlash && <Check className="w-4 h-4" />}
                    {savedFlash ? 'Saved' : 'Apply'}
                  </button>
                </div>
              </div>

              <div className="space-y-2">
                <label className="text-sm font-semibold text-[#fef3c7]">Voxel Character Skin</label>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                  {PLAYER_SKINS.map((s) => (
                    <button
                      key={s.id}
                      onClick={() => {
                        soundEngine.playUiToggle();
                        onChange({ ...settings, skinId: s.id });
                      }}
                      className={`flex items-center gap-2.5 p-2.5 border text-left cursor-pointer ${
                        settings.skinId === s.id
                          ? 'bg-[#2d6a4f]/40 border-[#4ade80] text-white'
                          : 'bg-[#10171d] border-white/10 text-slate-300'
                      }`}
                    >
                      <span
                        className="w-5 h-5 border border-white/25 shrink-0"
                        style={{ backgroundColor: s.shirtColor }}
                      />
                      <div className="min-w-0">
                        <div className="text-xs font-semibold truncate">{s.name}</div>
                        <div className="text-[10px] text-slate-400 truncate">{s.title}</div>
                      </div>
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}

          {tab === 'graphics' && (
            <div className="space-y-4">
              {performanceStats && (
                <div className="grid grid-cols-4 gap-2 p-2.5 bg-[#0f161d] border border-emerald-400/25 text-center text-[11px]">
                  <div>
                    <div className="text-slate-400 uppercase text-[9px]">FPS</div>
                    <div className="font-mono-num font-bold text-[#4ade80]">
                      {performanceStats.fps}
                    </div>
                  </div>
                  <div>
                    <div className="text-slate-400 uppercase text-[9px]">Avg FPS</div>
                    <div className="font-mono-num font-bold text-[#fde047]">
                      {performanceStats.avgFps}
                    </div>
                  </div>
                  <div>
                    <div className="text-slate-400 uppercase text-[9px]">Frame</div>
                    <div className="font-mono-num font-bold text-sky-300">
                      {performanceStats.frameMs}ms
                    </div>
                  </div>
                  <div>
                    <div className="text-slate-400 uppercase text-[9px]">Chunks</div>
                    <div className="font-mono-num font-bold text-white">
                      {performanceStats.activeChunks}
                    </div>
                  </div>
                </div>
              )}

              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <label className="text-xs font-semibold uppercase tracking-wider text-slate-300">
                    Quality Preset
                  </label>
                  <button
                    type="button"
                    onClick={() => {
                      soundEngine.playUiClick();
                      const rec = detectRecommendedGraphicsPreset();
                      onChange(applyGraphicsPresetToSettings(settings, rec.preset));
                      setAutoPresetNote(
                        `Applied ${rec.preset.toUpperCase()} (${rec.reason})`
                      );
                    }}
                    className="px-2.5 py-1 bg-[#1b2836] hover:bg-[#243648] border border-sky-400/45 text-[11px] font-semibold text-sky-200 cursor-pointer"
                  >
                    Auto-Detect Best Preset
                  </button>
                </div>
                {autoPresetNote && (
                  <p className="text-[11px] text-emerald-300">{autoPresetNote}</p>
                )}
                <div className="grid grid-cols-4 gap-2">
                  {(['low', 'medium', 'high', 'ultra'] as GraphicsPreset[]).map((preset) => (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => {
                        soundEngine.playUiToggle();
                        setAutoPresetNote(null);
                        onChange(applyGraphicsPresetToSettings(settings, preset));
                      }}
                      className={`py-2 text-xs font-bold border capitalize cursor-pointer ${
                        (settings.graphicsPreset || 'high') === preset
                          ? 'bg-[#b45309] border-[#fbbf24] text-white'
                          : 'bg-[#10171d] border-white/10 text-slate-300 hover:border-white/30'
                      }`}
                    >
                      {preset}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-2">
                <label className="text-xs font-semibold uppercase tracking-wider text-slate-300">
                  Chunk Render Distance
                </label>
                <div className="grid grid-cols-3 gap-2">
                  {([2, 3, 4] as const).map((rd) => (
                    <button
                      key={rd}
                      onClick={() => {
                        soundEngine.playUiToggle();
                        onChange({ ...settings, renderDistance: rd });
                      }}
                      className={`py-2.5 text-xs font-semibold border cursor-pointer ${
                        settings.renderDistance === rd
                          ? 'bg-[#2d6a4f] border-[#4ade80] text-white'
                          : 'bg-[#10171d] border-white/10 text-slate-300'
                      }`}
                    >
                      {rd === 2 ? 'Fast (2 Chunks)' : rd === 3 ? 'Balanced (3 Chunks)' : 'Far (4 Chunks)'}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-1.5">
                <div className="flex justify-between text-xs">
                  <span className="text-slate-300">Camera Field of View (FOV)</span>
                  <span className="font-mono-num text-[#fde047]">{settings.fov}°</span>
                </div>
                <input
                  type="range"
                  min={58}
                  max={92}
                  value={settings.fov}
                  onChange={(e) => onChange({ ...settings, fov: Number(e.target.value) })}
                  className="w-full accent-[#fbbf24] cursor-pointer"
                />
              </div>

              {[
                { key: 'shadows' as const, label: 'Dynamic Sun Shadows', desc: 'Cast crisp block & entity shadows' },
                { key: 'clouds' as const, label: 'Drifting Sky Clouds', desc: 'Voxel cloud layer high overhead' },
                { key: 'weatherEffects' as const, label: 'Dynamic Rain & Weather', desc: 'Occasional atmospheric rainfall' },
              ].map((opt) => (
                <label
                  key={opt.key}
                  className="flex items-center justify-between gap-4 p-3 bg-[#10171d] border border-white/10 cursor-pointer"
                >
                  <div>
                    <div className="text-sm font-medium text-white">{opt.label}</div>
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
          )}

          {tab === 'controls' && (
            <div className="space-y-4">
              <div className="space-y-1.5">
                <div className="flex justify-between text-xs">
                  <span className="text-slate-300">Look Sensitivity</span>
                  <span className="font-mono-num text-[#fde047]">
                    {Math.round(settings.lookSensitivity * 100)}%
                  </span>
                </div>
                <input
                  type="range"
                  min={0.4}
                  max={2.2}
                  step={0.1}
                  value={settings.lookSensitivity}
                  onChange={(e) =>
                    onChange({ ...settings, lookSensitivity: Number(e.target.value) })
                  }
                  className="w-full accent-[#fbbf24] cursor-pointer"
                />
              </div>

              <div className="space-y-2">
                <label className="text-xs font-semibold uppercase tracking-wider text-slate-300">
                  Mobile Virtual Joystick
                </label>
                <div className="grid grid-cols-3 gap-2">
                  {(['auto', 'always', 'off'] as const).map((jm) => (
                    <button
                      key={jm}
                      onClick={() => {
                        soundEngine.playUiToggle();
                        onChange({
                          ...settings,
                          hud: { ...settings.hud, joystickMode: jm },
                        });
                      }}
                      className={`py-2 text-xs font-semibold border capitalize cursor-pointer ${
                        settings.hud.joystickMode === jm
                          ? 'bg-[#2d6a4f] border-[#4ade80] text-white'
                          : 'bg-[#10171d] border-white/10 text-slate-300'
                      }`}
                    >
                      {jm === 'auto' ? 'Auto (Touch)' : jm === 'always' ? 'Always On' : 'Off'}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-1.5">
                <div className="flex justify-between text-xs">
                  <span className="text-slate-300">Joystick Size</span>
                  <span className="font-mono-num text-[#fde047]">{settings.hud.joystickSize}px</span>
                </div>
                <input
                  type="range"
                  min={84}
                  max={148}
                  value={settings.hud.joystickSize}
                  onChange={(e) =>
                    onChange({
                      ...settings,
                      hud: { ...settings.hud, joystickSize: Number(e.target.value) },
                    })
                  }
                  className="w-full accent-[#fbbf24] cursor-pointer"
                />
              </div>

              <div className="space-y-1.5">
                <div className="flex justify-between text-xs">
                  <span className="text-slate-300">Action Button Scale</span>
                  <span className="font-mono-num text-[#fde047]">
                    {Math.round(settings.hud.buttonScale * 100)}%
                  </span>
                </div>
                <input
                  type="range"
                  min={0.8}
                  max={1.3}
                  step={0.05}
                  value={settings.hud.buttonScale}
                  onChange={(e) =>
                    onChange({
                      ...settings,
                      hud: { ...settings.hud, buttonScale: Number(e.target.value) },
                    })
                  }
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
                  min={0.45}
                  max={1}
                  step={0.05}
                  value={settings.hud.hudOpacity}
                  onChange={(e) =>
                    onChange({
                      ...settings,
                      hud: { ...settings.hud, hudOpacity: Number(e.target.value) },
                    })
                  }
                  className="w-full accent-[#fbbf24] cursor-pointer"
                />
              </div>

              <div className="pt-2 border-t border-white/10 space-y-3.5">
                <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-rose-300">
                  <Sword className="w-3.5 h-3.5" />
                  <span>Combat &amp; Joystick Tuning</span>
                </div>

                <div className="space-y-1.5">
                  <div className="flex justify-between text-xs">
                    <span className="text-slate-300">Attack Button Size</span>
                    <span className="font-mono-num text-[#fde047]">
                      {Math.round(settings.combat.attackButtonSize * 100)}%
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0.75}
                    max={1.35}
                    step={0.05}
                    value={settings.combat.attackButtonSize}
                    onChange={(e) =>
                      onChange({
                        ...settings,
                        combat: { ...settings.combat, attackButtonSize: Number(e.target.value) },
                      })
                    }
                    className="w-full accent-[#fbbf24] cursor-pointer"
                  />
                </div>

                <div className="space-y-1.5">
                  <div className="flex justify-between text-xs">
                    <span className="text-slate-300">Joystick Movement Sensitivity</span>
                    <span className="font-mono-num text-[#fde047]">
                      {Math.round(settings.combat.joystickSensitivity * 100)}%
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0.6}
                    max={1.5}
                    step={0.05}
                    value={settings.combat.joystickSensitivity}
                    onChange={(e) =>
                      onChange({
                        ...settings,
                        combat: {
                          ...settings.combat,
                          joystickSensitivity: Number(e.target.value),
                        },
                      })
                    }
                    className="w-full accent-[#fbbf24] cursor-pointer"
                  />
                </div>

                <div className="space-y-1.5">
                  <div className="flex justify-between text-xs">
                    <span className="text-slate-300">Joystick Dead-Zone</span>
                    <span className="font-mono-num text-[#fde047]">
                      {Math.round((settings.hud.joystickDeadzone ?? 0.14) * 100)}%
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0.05}
                    max={0.3}
                    step={0.01}
                    value={settings.hud.joystickDeadzone ?? 0.14}
                    onChange={(e) =>
                      onChange({
                        ...settings,
                        hud: { ...settings.hud, joystickDeadzone: Number(e.target.value) },
                      })
                    }
                    className="w-full accent-[#fbbf24] cursor-pointer"
                  />
                </div>

                <label className="flex items-center justify-between gap-4 p-3 bg-[#10171d] border border-white/10 cursor-pointer">
                  <div>
                    <div className="text-sm font-medium text-white">Combat Aim Assist</div>
                    <div className="text-xs text-slate-400">
                      Help lock onto nearby enemies inside the crosshair cone during melee attacks
                    </div>
                  </div>
                  <input
                    type="checkbox"
                    checked={settings.combat.aimAssist !== false}
                    onChange={(e) => {
                      soundEngine.playUiToggle();
                      onChange({
                        ...settings,
                        combat: { ...settings.combat, aimAssist: e.target.checked },
                      });
                    }}
                    className="w-5 h-5 accent-[#4ade80] cursor-pointer"
                  />
                </label>

                <label className="flex items-center justify-between gap-4 p-3 bg-[#10171d] border border-white/10 cursor-pointer">
                  <div>
                    <div className="text-sm font-medium text-white">Auto-Attack on Hold</div>
                    <div className="text-xs text-slate-400">
                      Keep swinging melee weapons while holding the Attack button
                    </div>
                  </div>
                  <input
                    type="checkbox"
                    checked={settings.combat.autoAttack}
                    onChange={(e) => {
                      soundEngine.playUiToggle();
                      onChange({
                        ...settings,
                        combat: { ...settings.combat, autoAttack: e.target.checked },
                      });
                    }}
                    className="w-5 h-5 accent-[#4ade80] cursor-pointer"
                  />
                </label>

                <label className="flex items-center justify-between gap-4 p-3 bg-[#10171d] border border-white/10 cursor-pointer">
                  <div>
                    <div className="text-sm font-medium text-white">Combat Haptic Vibration</div>
                    <div className="text-xs text-slate-400">
                      Subtle mobile vibration on weapon strikes and hits taken
                    </div>
                  </div>
                  <input
                    type="checkbox"
                    checked={settings.combat.vibration}
                    onChange={(e) => {
                      soundEngine.playUiToggle();
                      onChange({
                        ...settings,
                        combat: { ...settings.combat, vibration: e.target.checked },
                      });
                    }}
                    className="w-5 h-5 accent-[#4ade80] cursor-pointer"
                  />
                </label>
              </div>

              {onReplayTutorial && (
                <button
                  type="button"
                  onClick={() => {
                    soundEngine.playUiClick();
                    onReplayTutorial();
                  }}
                  className="flex items-center justify-center gap-2 w-full py-2.5 bg-[#10171d] hover:bg-[#1a2632] border border-[#38bdf8]/40 text-xs font-semibold text-[#bae6fd] cursor-pointer"
                >
                  <BookOpen className="w-4 h-4 text-[#38bdf8]" />
                  Replay Interactive Beginner Tutorial
                </button>
              )}
            </div>
          )}

          {tab === 'audio' && (
            <div className="space-y-4">
              <label className="flex items-center justify-between gap-4 p-3 bg-[#10171d] border border-white/10 cursor-pointer">
                <div className="flex items-center gap-3">
                  {settings.muted ? (
                    <VolumeX className="w-5 h-5 text-rose-400" />
                  ) : (
                    <Volume2 className="w-5 h-5 text-[#4ade80]" />
                  )}
                  <div>
                    <div className="text-sm font-semibold text-white">Mute All Audio</div>
                    <div className="text-xs text-slate-400">Silence sound effects and music</div>
                  </div>
                </div>
                <input
                  type="checkbox"
                  checked={settings.muted}
                  onChange={(e) => onChange({ ...settings, muted: e.target.checked })}
                  className="w-5 h-5 accent-[#4ade80] cursor-pointer"
                />
              </label>

              {[
                { key: 'masterVolume' as const, label: 'Master Volume' },
                { key: 'sfxVolume' as const, label: 'Sound Effects' },
                { key: 'musicVolume' as const, label: 'Ambient Music' },
              ].map((s) => (
                <div key={s.key} className="space-y-1.5">
                  <div className="flex justify-between text-xs">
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
                    onChange={(e) => onChange({ ...settings, [s.key]: Number(e.target.value) })}
                    className="w-full accent-[#fbbf24] cursor-pointer"
                  />
                </div>
              ))}

              <div className="space-y-1.5">
                <div className="flex justify-between text-xs">
                  <span className="text-slate-200">Combat &amp; Weapon Volume</span>
                  <span className="font-mono-num text-[#fde047]">
                    {Math.round(settings.combat.combatVolume * 100)}%
                  </span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={1}
                  step={0.05}
                  value={settings.combat.combatVolume}
                  onChange={(e) =>
                    onChange({
                      ...settings,
                      combat: { ...settings.combat, combatVolume: Number(e.target.value) },
                    })
                  }
                  className="w-full accent-[#fbbf24] cursor-pointer"
                />
              </div>

              <div className="grid grid-cols-3 gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => soundEngine.playPreview('sfx')}
                  className="flex items-center justify-center gap-1.5 py-2 bg-[#10171d] hover:bg-[#1a2530] border border-white/15 text-xs font-semibold text-[#fef3c7] cursor-pointer"
                >
                  <Play className="w-3.5 h-3.5 text-[#4ade80]" /> Test SFX
                </button>
                <button
                  type="button"
                  onClick={() => soundEngine.playSwordSwing(3)}
                  className="flex items-center justify-center gap-1.5 py-2 bg-[#10171d] hover:bg-[#1a2530] border border-white/15 text-xs font-semibold text-[#fef3c7] cursor-pointer"
                >
                  <Sword className="w-3.5 h-3.5 text-rose-400" /> Test Combat
                </button>
                <button
                  type="button"
                  onClick={() => soundEngine.playPreview('music')}
                  className="flex items-center justify-center gap-1.5 py-2 bg-[#10171d] hover:bg-[#1a2530] border border-white/15 text-xs font-semibold text-[#fef3c7] cursor-pointer"
                >
                  <Play className="w-3.5 h-3.5 text-[#38bdf8]" /> Test Music
                </button>
              </div>
            </div>
          )}

          {tab === 'voice' && (
            <div className="space-y-4">
              {voiceStatus && (
                <div className="flex items-center justify-between px-3 py-2 bg-[#10171d] border border-emerald-400/35 text-xs">
                  <span className="text-slate-300">
                    Room Voice:{' '}
                    <strong
                      className={`uppercase ${
                        voiceStatus.status === 'connected'
                          ? 'text-emerald-300'
                          : voiceStatus.status === 'error'
                            ? 'text-rose-300'
                            : 'text-amber-300'
                      }`}
                    >
                      {voiceStatus.status}
                    </strong>
                    {voiceStatus.diagnostics.transportMode !== 'none' && (
                      <span className="ml-2 text-[10px] text-sky-300 font-mono-num">
                        [{voiceStatus.diagnostics.transportMode.toUpperCase()}]
                      </span>
                    )}
                  </span>
                  <span className="font-mono-num text-slate-400">
                    {voiceStatus.peers.length} peer(s)
                    {voiceStatus.rttMs ? ` · ${voiceStatus.rttMs}ms` : ''}
                  </span>
                </div>
              )}

              {/* Live Voice Diagnostics & Permission Controls */}
              <div className="p-3 bg-[#0f161d] border border-sky-400/30 space-y-2.5 text-xs">
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-[#bae6fd]">Voice Diagnostics</span>
                  <button
                    type="button"
                    onClick={() => {
                      refreshVoiceDiagnostics();
                      onRetryVoice?.();
                    }}
                    className="px-2 py-0.5 bg-[#162330] hover:bg-[#1e3142] border border-white/15 text-[11px] text-slate-200 cursor-pointer"
                  >
                    Refresh / Retry
                  </button>
                </div>
                <div className="grid grid-cols-2 gap-1.5 text-[11px]">
                  <div className="px-2 py-1 bg-[#141e28] border border-white/10 text-slate-300">
                    Mic Permission:{' '}
                    <strong
                      className={
                        (voiceStatus?.diagnostics.permissionState || voiceEnv?.permissionState) === 'granted'
                          ? 'text-emerald-300'
                          : 'text-amber-300'
                      }
                    >
                      {voiceStatus?.diagnostics.permissionState || voiceEnv?.permissionState || 'checking'}
                    </strong>
                  </div>
                  <div className="px-2 py-1 bg-[#141e28] border border-white/10 text-slate-300">
                    Mics Found:{' '}
                    <strong className="text-white font-mono-num">
                      {voiceStatus?.diagnostics.inputDeviceCount ?? voiceEnv?.inputDeviceCount ?? 0}
                    </strong>
                  </div>
                  <div className="px-2 py-1 bg-[#141e28] border border-white/10 text-slate-300">
                    Local Track:{' '}
                    <strong className="text-sky-300">
                      {voiceStatus?.diagnostics.localTrackState || (micTesting ? 'testing' : 'idle')}
                    </strong>
                  </div>
                  <div className="px-2 py-1 bg-[#141e28] border border-white/10 text-slate-300">
                    Audio Playback:{' '}
                    <strong
                      className={
                        voiceStatus?.audioPlaybackBlocked ? 'text-rose-300' : 'text-emerald-300'
                      }
                    >
                      {voiceStatus?.audioPlaybackBlocked ? 'Blocked (Tap)' : 'Ready'}
                    </strong>
                  </div>
                  <div className="px-2 py-1 bg-[#141e28] border border-white/10 text-slate-300">
                    Outgoing TX:{' '}
                    <strong
                      className={
                        voiceStatus?.diagnostics.outgoingAudioActive
                          ? 'text-emerald-300'
                          : 'text-slate-400'
                      }
                    >
                      {voiceStatus?.diagnostics.outgoingAudioActive ? 'Active' : 'Idle'}
                    </strong>
                    {voiceStatus && (
                      <span className="ml-1 font-mono-num text-[10px] text-slate-400">
                        ({voiceStatus.diagnostics.txPackets}p ·{' '}
                        {Math.round(voiceStatus.diagnostics.txBytes / 1024)}KB)
                      </span>
                    )}
                  </div>
                  <div className="px-2 py-1 bg-[#141e28] border border-white/10 text-slate-300">
                    Incoming RX:{' '}
                    <strong
                      className={
                        voiceStatus?.diagnostics.incomingAudioActive
                          ? 'text-emerald-300'
                          : 'text-slate-400'
                      }
                    >
                      {voiceStatus?.diagnostics.incomingAudioActive ? 'Active' : 'Idle'}
                    </strong>
                    {voiceStatus && (
                      <span className="ml-1 font-mono-num text-[10px] text-slate-400">
                        ({voiceStatus.diagnostics.rxPackets}p ·{' '}
                        {Math.round(voiceStatus.diagnostics.rxBytes / 1024)}KB)
                      </span>
                    )}
                  </div>
                  <div className="px-2 py-1 bg-[#141e28] border border-white/10 text-slate-300">
                    AudioCtx:{' '}
                    <strong className="text-sky-300">
                      {voiceStatus?.diagnostics.audioContextState || 'idle'}
                    </strong>
                  </div>
                  <div className="px-2 py-1 bg-[#141e28] border border-white/10 text-slate-300">
                    Network Quality:{' '}
                    <strong
                      className={`uppercase ${
                        voiceStatus?.diagnostics.networkQuality === 'good'
                          ? 'text-emerald-300'
                          : voiceStatus?.diagnostics.networkQuality === 'fair'
                            ? 'text-amber-300'
                            : voiceStatus?.diagnostics.networkQuality === 'poor'
                              ? 'text-rose-300'
                              : 'text-slate-400'
                      }`}
                    >
                      {voiceStatus?.diagnostics.networkQuality || 'offline'}
                    </strong>
                  </div>
                </div>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => void handleRequestMic()}
                    className="px-3 py-1.5 bg-[#2d6a4f] hover:bg-[#388060] border border-[#52b788] text-[11px] font-semibold text-white cursor-pointer"
                  >
                    Grant Microphone Permission
                  </button>
                  {(voiceStatus?.diagnostics.androidBridgePresent || voiceEnv?.androidBridgePresent) && (
                    <button
                      type="button"
                      onClick={() => openAndroidVoiceAppSettings()}
                      className="px-3 py-1.5 bg-[#1b2936] hover:bg-[#243748] border border-sky-400/40 text-[11px] font-semibold text-sky-200 cursor-pointer"
                    >
                      Open Android App Settings
                    </button>
                  )}
                  {voiceStatus?.audioPlaybackBlocked && (
                    <button
                      type="button"
                      onClick={() => void unlockVoiceAudio()}
                      className="px-3 py-1.5 bg-amber-700 hover:bg-amber-600 border border-amber-300 text-[11px] font-semibold text-white cursor-pointer"
                    >
                      Tap to Enable Voice Audio
                    </button>
                  )}
                </div>
              </div>

              {[
                {
                  key: 'enabled' as const,
                  label: 'Enable Multiplayer Voice Chat',
                  desc: 'Connect to WebRTC peer voice in multiplayer rooms (Google Sign-In required)',
                },
                {
                  key: 'micEnabled' as const,
                  label: 'Microphone Active',
                  desc: 'Capture audio from your microphone when unmuted or holding Push-to-Talk',
                },
                {
                  key: 'speakerEnabled' as const,
                  label: 'Speaker Output',
                  desc: 'Hear nearby teammates speaking in your multiplayer room',
                },
                {
                  key: 'pushToTalk' as const,
                  label: 'Push-to-Talk Mode [T]',
                  desc: 'Transmit only while holding T on keyboard or the HUD PTT button',
                },
                {
                  key: 'muteAll' as const,
                  label: 'Mute All Remote Players',
                  desc: 'Silence all incoming voice audio immediately',
                },
              ].map((opt) => (
                <label
                  key={opt.key}
                  className="flex items-center justify-between gap-4 p-3 bg-[#10171d] border border-white/10 cursor-pointer"
                >
                  <div>
                    <div className="text-sm font-medium text-white">{opt.label}</div>
                    <div className="text-xs text-slate-400">{opt.desc}</div>
                  </div>
                  <input
                    type="checkbox"
                    checked={settings.voice[opt.key]}
                    onChange={(e) => {
                      soundEngine.playUiToggle();
                      onChange({
                        ...settings,
                        voice: { ...settings.voice, [opt.key]: e.target.checked },
                      });
                    }}
                    className="w-5 h-5 accent-[#4ade80] cursor-pointer"
                  />
                </label>
              ))}

              <div className="space-y-1.5">
                <div className="flex justify-between text-xs">
                  <span className="text-slate-200">Voice Activity (Mic Sensitivity)</span>
                  <span className="font-mono-num text-[#fde047]">
                    {Math.round(settings.voice.micSensitivity * 100)}%
                  </span>
                </div>
                <input
                  type="range"
                  min={0.05}
                  max={0.95}
                  step={0.05}
                  value={settings.voice.micSensitivity}
                  onChange={(e) =>
                    onChange({
                      ...settings,
                      voice: { ...settings.voice, micSensitivity: Number(e.target.value) },
                    })
                  }
                  className="w-full accent-[#fbbf24] cursor-pointer"
                />
              </div>

              <div className="space-y-1.5">
                <div className="flex justify-between text-xs">
                  <span className="text-slate-200">Incoming Voice Volume</span>
                  <span className="font-mono-num text-[#fde047]">
                    {Math.round(settings.voice.voiceVolume * 100)}%
                  </span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={1}
                  step={0.05}
                  value={settings.voice.voiceVolume}
                  onChange={(e) =>
                    onChange({
                      ...settings,
                      voice: { ...settings.voice, voiceVolume: Number(e.target.value) },
                    })
                  }
                  className="w-full accent-[#fbbf24] cursor-pointer"
                />
              </div>

              {outputDevices.length > 0 && (
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-slate-300">
                    Output Audio Device
                  </label>
                  <select
                    value={settings.voice.outputDeviceId}
                    onChange={(e) =>
                      onChange({
                        ...settings,
                        voice: { ...settings.voice, outputDeviceId: e.target.value },
                      })
                    }
                    className="w-full px-3 py-2 bg-[#0d1319] border border-white/20 text-xs text-white outline-none"
                  >
                    <option value="">System Default Speaker</option>
                    {outputDevices.map((d) => (
                      <option key={d.deviceId} value={d.deviceId}>
                        {d.label}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              {/* Live Mic Test Box */}
              <div className="p-3 bg-[#10171d] border border-white/10 space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-[#fef3c7]">Microphone Test</span>
                  <div className="flex items-center gap-2">
                    <label className="flex items-center gap-1.5 text-[11px] text-slate-300 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={micLoopback}
                        onChange={(e) => {
                          const next = e.target.checked;
                          setMicLoopback(next);
                          testerRef.current?.setLoopback(next);
                        }}
                        className="accent-[#38bdf8]"
                      />
                      Hear Yourself
                    </label>
                    <button
                      type="button"
                      onClick={() => void toggleMicTest()}
                      className={`inline-flex items-center gap-1.5 px-3 py-1.5 border text-xs font-semibold cursor-pointer ${
                        micTesting
                          ? 'bg-rose-700 border-rose-400 text-white'
                          : 'bg-[#2d6a4f] border-[#52b788] text-white'
                      }`}
                    >
                      {micTesting ? (
                        <>
                          <Square className="w-3 h-3" /> Stop Test
                        </>
                      ) : (
                        <>
                          <MicOff className="w-3.5 h-3.5" /> Start Mic Test
                        </>
                      )}
                    </button>
                  </div>
                </div>
                <div className="w-full h-2 bg-black/80 border border-white/10 overflow-hidden">
                  <div
                    className="h-full bg-[#4ade80] transition-all duration-75"
                    style={{ width: `${Math.round(testLevel * 100)}%` }}
                  />
                </div>
                {(testError || voiceStatus?.micPermissionError) && (
                  <p className="text-[11px] text-rose-300">
                    {testError || voiceStatus?.micPermissionError}
                  </p>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex justify-end px-5 py-3.5 border-t border-white/10 bg-[#10171e]">
          <button
            onClick={() => {
              soundEngine.playUiClick();
              onClose();
            }}
            className="px-5 py-2.5 bg-[#2d6a4f] hover:bg-[#388060] border border-[#52b788] text-xs sm:text-sm font-semibold text-white cursor-pointer"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
};
