import React, { useEffect, useState } from 'react';
import {
  X,
  Globe,
  User,
  Settings,
  Play,
  Pencil,
  Trash2,
  Plus,
  Check,
  ChevronLeft,
  ChevronRight,
  Swords,
  Box,
  Shield,
  Clock,
  BarChart3,
  Dices,
  Sparkles,
  Users,
  Volume2,
  VolumeX,
  Monitor,
  Gamepad2,
  BookOpen,
  ArrowLeft,
  Package,
} from 'lucide-react';
import { soundEngine } from '../game/audio';
import {
  ACCESSORIES,
  HAIR_COLORS,
  HAIR_STYLES,
  OUTFIT_PALETTES,
  OUTFIT_STYLES,
  SKIN_TONES,
  resolveCharacterCustomization,
} from '../game/voxel/blocks';
import {
  CharacterCustomization,
  DifficultyMode,
  GameMode,
  GraphicsPreset,
  PlayerSkinId,
  VoxelSettings,
  WorldMeta,
} from '../game/voxel/types3d';
import { applyGraphicsPresetToSettings } from '../game/voxel/worlds';
import { CharacterPlatform3D } from './CharacterPlatform3D';
import { VerdantRealmsBackdrop } from './VerdantRealmsBackdrop';
import { WorldThumbnail } from './WorldThumbnail';

interface WorldsModalProps {
  worlds: WorldMeta[];
  activeWorldId: string | null;
  activeWorldCoins?: number;
  settings: VoxelSettings;
  initialTab?: 'worlds' | 'create' | 'skins' | 'options';
  onUpdateSettings: (next: VoxelSettings) => void;
  onSelectSkin: (skin: PlayerSkinId) => void;
  onLoadWorld: (worldId: string) => void;
  onCreateWorld: (opts: {
    name: string;
    seed?: number;
    mode: GameMode;
    difficulty: DifficultyMode;
    keepInventory: boolean;
    bonusChest?: boolean;
    openMultiplayer?: boolean;
  }) => void;
  onEditWorld?: (
    worldId: string,
    updates: Partial<Pick<WorldMeta, 'name' | 'difficulty' | 'keepInventory'>>
  ) => void;
  onDeleteWorld: (worldId: string) => void;
  onReplayTutorial?: () => void;
  onClose: () => void;
}

type NavTab = 'worlds' | 'character' | 'options';

const FANTASY_WORLD_NAMES = [
  'Emerald Citadel',
  'Suncrest Valley',
  'Skyward Bastion',
  'Oakridge Kingdom',
  'Crystal Keep',
  'Verdant Frontier',
];

function formatLastPlayed(ts: number): string {
  const now = new Date();
  const d = new Date(ts);
  const startToday = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  const startTarget = new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
  const diffDays = Math.round((startToday - startTarget) / 86400000);
  if (diffDays <= 0) return 'Today';
  if (diffDays === 1) return 'Yesterday';
  return `${diffDays} Days Ago`;
}

function difficultyLabel(diff: DifficultyMode): string {
  if (diff === 'cozy') return 'Peaceful';
  if (diff === 'hardcore') return 'Challenging';
  return 'Normal';
}

export const WorldsModal: React.FC<WorldsModalProps> = ({
  worlds,
  activeWorldId,
  activeWorldCoins = 120,
  settings,
  initialTab = 'worlds',
  onUpdateSettings,
  onSelectSkin,
  onLoadWorld,
  onCreateWorld,
  onEditWorld,
  onDeleteWorld,
  onReplayTutorial,
  onClose,
}) => {
  const [navTab, setNavTab] = useState<NavTab>(
    initialTab === 'skins' ? 'character' : initialTab === 'options' ? 'options' : 'worlds'
  );
  const [showCreateView, setShowCreateView] = useState<boolean>(initialTab === 'create');
  const [selectedWorldId, setSelectedWorldId] = useState<string | null>(
    activeWorldId || worlds[0]?.id || null
  );
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [editingWorld, setEditingWorld] = useState<WorldMeta | null>(null);
  const [editName, setEditName] = useState('');
  const [editDiff, setEditDiff] = useState<DifficultyMode>('survival');
  const [editKeepInv, setEditKeepInv] = useState(false);

  // Character draft state (updates 3D preview live; APPLY CHANGES persists to settings)
  const [charDraft, setCharDraft] = useState<CharacterCustomization>(() =>
    resolveCharacterCustomization(settings.skinId, settings.character)
  );
  const [nameDraft, setNameDraft] = useState<string>(settings.playerName);
  const [appliedFlash, setAppliedFlash] = useState(false);
  const [coinHintOpen, setCoinHintOpen] = useState(false);

  // Create New World state
  const [worldName, setWorldName] = useState('My Survival World');
  const [seedInput, setSeedInput] = useState('');
  const [createMode, setCreateMode] = useState<GameMode>('survival');
  const [createDiff, setCreateDiff] = useState<DifficultyMode>('survival');
  const [keepInventory, setKeepInventory] = useState(false);
  const [bonusChest, setBonusChest] = useState(true);
  const [openMultiplayer, setOpenMultiplayer] = useState(false);

  useEffect(() => {
    setShowCreateView(initialTab === 'create');
    if (initialTab === 'skins') setNavTab('character');
    else if (initialTab === 'options') setNavTab('options');
    else setNavTab('worlds');
  }, [initialTab]);

  useEffect(() => {
    setCharDraft(resolveCharacterCustomization(settings.skinId, settings.character));
    setNameDraft(settings.playerName);
  }, [settings.skinId, settings.character, settings.playerName]);

  const cycleIndex = <T,>(arr: T[], currentIdx: number, delta: number): T => {
    const next = (currentIdx + delta + arr.length) % arr.length;
    return arr[next];
  };

  const handleCycleHair = (delta: number) => {
    soundEngine.playUiToggle();
    const curStyleIdx = Math.max(
      0,
      HAIR_STYLES.findIndex((h) => h.id === charDraft.hairStyle)
    );
    const curColIdx = Math.max(
      0,
      HAIR_COLORS.findIndex((c) => c.color.toLowerCase() === charDraft.hairColor.toLowerCase())
    );
    if (delta > 0 && curColIdx === HAIR_COLORS.length - 1) {
      const nextStyle = cycleIndex(HAIR_STYLES, curStyleIdx, 1);
      setCharDraft((d) => ({ ...d, hairStyle: nextStyle.id, hairColor: HAIR_COLORS[0].color }));
    } else if (delta < 0 && curColIdx === 0) {
      const nextStyle = cycleIndex(HAIR_STYLES, curStyleIdx, -1);
      setCharDraft((d) => ({
        ...d,
        hairStyle: nextStyle.id,
        hairColor: HAIR_COLORS[HAIR_COLORS.length - 1].color,
      }));
    } else {
      const nextCol = cycleIndex(HAIR_COLORS, curColIdx, delta);
      setCharDraft((d) => ({ ...d, hairColor: nextCol.color }));
    }
  };

  const handleCycleSkinTone = (delta: number) => {
    soundEngine.playUiToggle();
    const idx = Math.max(
      0,
      SKIN_TONES.findIndex((s) => s.color.toLowerCase() === charDraft.skinTone.toLowerCase())
    );
    const next = cycleIndex(SKIN_TONES, idx, delta);
    setCharDraft((d) => ({ ...d, skinTone: next.color }));
  };

  const handleCycleOutfit = (delta: number) => {
    soundEngine.playUiToggle();
    const idx = Math.max(
      0,
      OUTFIT_STYLES.findIndex((o) => o.id === charDraft.outfitStyle)
    );
    const next = cycleIndex(OUTFIT_STYLES, idx, delta);
    setCharDraft((d) => ({ ...d, outfitStyle: next.id }));
  };

  const handleCyclePalette = (delta: number) => {
    soundEngine.playUiToggle();
    const idx = Math.max(
      0,
      OUTFIT_PALETTES.findIndex(
        (p) =>
          p.primary.toLowerCase() === charDraft.primaryColor.toLowerCase() &&
          p.accent.toLowerCase() === charDraft.accentColor.toLowerCase()
      )
    );
    const next = cycleIndex(OUTFIT_PALETTES, idx, delta);
    setCharDraft((d) => ({
      ...d,
      primaryColor: next.primary,
      pantsColor: next.pants,
      accentColor: next.accent,
    }));
  };

  const handleCycleAccessory = (delta: number) => {
    soundEngine.playUiToggle();
    const idx = Math.max(
      0,
      ACCESSORIES.findIndex((a) => a.id === charDraft.accessory)
    );
    const next = cycleIndex(ACCESSORIES, idx, delta);
    setCharDraft((d) => ({ ...d, accessory: next.id }));
  };

  const handleApplyCharacter = () => {
    const cleanName = nameDraft.trim().slice(0, 16) || 'Sushil';
    setNameDraft(cleanName);
    const outfitMatch = OUTFIT_STYLES.find((o) => o.id === charDraft.outfitStyle);
    const nextSkinId = outfitMatch?.skinId || settings.skinId;
    onSelectSkin(nextSkinId);
    onUpdateSettings({
      ...settings,
      playerName: cleanName,
      skinId: nextSkinId,
      character: charDraft,
    });
    soundEngine.playCoin();
    setAppliedFlash(true);
    window.setTimeout(() => setAppliedFlash(false), 1500);
  };

  const handleOpenEdit = (w: WorldMeta) => {
    soundEngine.playUiClick();
    setEditingWorld(w);
    setEditName(w.name);
    setEditDiff(w.difficulty);
    setEditKeepInv(w.keepInventory);
  };

  const handleSaveEdit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingWorld) return;
    soundEngine.playCoin();
    onEditWorld?.(editingWorld.id, {
      name: editName.trim() || editingWorld.name,
      difficulty: editDiff,
      keepInventory: editKeepInv,
    });
    setEditingWorld(null);
  };

  const handleCreateSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    soundEngine.playTapStart();
    const parsedSeed = seedInput.trim()
      ? Number(seedInput.trim().replace(/[^0-9]/g, ''))
      : undefined;
    onCreateWorld({
      name: worldName.trim() || 'Verdant Realms',
      seed: parsedSeed && !Number.isNaN(parsedSeed) ? parsedSeed : undefined,
      mode: createMode,
      difficulty: createDiff,
      keepInventory,
      bonusChest,
      openMultiplayer,
    });
  };

  const currentHairLabel = `${HAIR_STYLES.find((h) => h.id === charDraft.hairStyle)?.label || 'Swept'} · ${
    HAIR_COLORS.find((c) => c.color.toLowerCase() === charDraft.hairColor.toLowerCase())?.label || 'Custom'
  }`;
  const currentSkinLabel =
    SKIN_TONES.find((s) => s.color.toLowerCase() === charDraft.skinTone.toLowerCase())?.label || 'Sand';
  const currentOutfitLabel =
    OUTFIT_STYLES.find((o) => o.id === charDraft.outfitStyle)?.label || 'S-Hero Hoodie';
  const currentPaletteLabel =
    OUTFIT_PALETTES.find((p) => p.accent.toLowerCase() === charDraft.accentColor.toLowerCase())?.label ||
    'Cyber Cyan';
  const currentAccessoryLabel =
    ACCESSORIES.find((a) => a.id === charDraft.accessory)?.label || 'None';

  return (
    <div className="fixed inset-0 z-50 flex flex-col overflow-hidden select-none">
      {/* Full-Screen 3D-Feel Animated Voxel Castle Scenery */}
      <VerdantRealmsBackdrop />

      {/* TOP GAME NAVIGATION BAR */}
      <header className="relative z-20 flex flex-wrap items-center justify-between gap-2 px-3 py-2.5 sm:px-5 sm:py-3 bg-gradient-to-b from-[#0b192c]/95 via-[#10243e]/92 to-[#0b192c]/85 border-b-2 border-[#38bdf8]/40 shadow-lg">
        {/* Branding Logo */}
        <div className="flex items-center gap-2.5 shrink-0">
          <div className="w-9 h-9 sm:w-10 sm:h-10 flex items-center justify-center bg-gradient-to-b from-[#fbbf24] to-[#b45309] border-2 border-[#fef08a] rounded-lg shadow-[0_3px_0_#78350f]">
            <svg viewBox="0 0 16 16" className="w-6 h-6 pixelated" aria-hidden="true">
              <rect x="2" y="5" width="2" height="6" fill="#fef08a" />
              <rect x="7" y="3" width="2" height="8" fill="#fef08a" />
              <rect x="12" y="5" width="2" height="6" fill="#fef08a" />
              <rect x="2" y="10" width="12" height="3" fill="#fde047" />
              <rect x="7" y="10" width="2" height="2" fill="#06b6d4" />
            </svg>
          </div>
          <div className="leading-none">
            <div className="font-pixel text-sm sm:text-lg text-[#fde047] drop-shadow-[0_2px_0_#1e1b4b] tracking-wide">
              SUSHLL DEV
            </div>
            <div className="font-pixel text-[9px] sm:text-[11px] text-white tracking-[0.16em] mt-0.5 drop-shadow-[0_1px_0_#0f172a]">
              VERDANT REALMS
            </div>
          </div>
        </div>

        {/* Center Navigation Tabs */}
        <nav
          aria-label="Realms Navigation"
          className="order-3 sm:order-2 w-full sm:w-auto flex items-center justify-center gap-1.5 sm:gap-2.5 pt-1 sm:pt-0"
        >
          {(
            [
              { id: 'worlds' as const, label: 'WORLDS', icon: Globe },
              { id: 'character' as const, label: 'CHARACTER', icon: User },
              { id: 'options' as const, label: 'OPTIONS', icon: Settings },
            ]
          ).map((t) => {
            const Icon = t.icon;
            const active = !showCreateView && navTab === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => {
                  soundEngine.playUiToggle();
                  setShowCreateView(false);
                  setNavTab(t.id);
                }}
                className={`relative flex-1 sm:flex-none min-h-[40px] sm:min-h-[42px] px-3 sm:px-5 py-1.5 flex items-center justify-center gap-1.5 sm:gap-2 rounded-lg border-2 font-pixel text-[11px] sm:text-xs tracking-wide transition-all cursor-pointer ${
                  active
                    ? 'bg-gradient-to-b from-[#22c55e] to-[#15803d] border-[#86efac] text-white shadow-[0_0_14px_rgba(74,222,128,0.65)] scale-[1.03]'
                    : 'bg-[#172840]/90 hover:bg-[#1e3554] border-[#475569] text-slate-200'
                }`}
              >
                <Icon className={`w-4 h-4 shrink-0 ${active ? 'text-white' : 'text-[#7dd3fc]'}`} />
                <span>{t.label}</span>
                {active && (
                  <span className="absolute -bottom-1 left-3 right-3 h-1 rounded-full bg-[#bbf7d0]" />
                )}
              </button>
            );
          })}
        </nav>

        {/* Right Coins + Close */}
        <div className="order-2 sm:order-3 flex items-center gap-2 shrink-0 relative">
          <div className="flex items-center gap-1.5 px-2.5 py-1 bg-[#0f1d32] border-2 border-[#334155] rounded-lg shadow-inner">
            <span className="w-4 h-4 rounded-full bg-[#facc15] border border-[#fef08a] inline-flex items-center justify-center text-[9px] font-black text-[#78350f]">
              $
            </span>
            <span className="font-mono-num text-xs sm:text-sm font-bold text-white">
              {activeWorldCoins}
            </span>
            <button
              type="button"
              onClick={() => {
                soundEngine.playUiClick();
                setCoinHintOpen((v) => !v);
              }}
              aria-label="Village Coins Info"
              className="ml-0.5 w-6 h-6 flex items-center justify-center bg-[#22c55e] hover:bg-[#16a34a] border border-[#86efac] rounded text-white font-bold cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
            </button>
          </div>

          {coinHintOpen && (
            <div className="absolute right-0 top-12 w-60 p-3 bg-[#0f1d32] border-2 border-[#fbbf24] rounded-lg shadow-2xl text-xs text-slate-200 z-30">
              <div className="font-pixel text-[11px] text-[#fde047] mb-1">Village Gold Coins</div>
              Earn more coins by harvesting crops, smelting ores, and selling goods at the Village Store!
            </div>
          )}

          <button
            type="button"
            onClick={() => {
              soundEngine.playUiClick();
              onClose();
            }}
            aria-label="Close Worlds and Character"
            className="w-9 h-9 sm:w-10 sm:h-10 flex items-center justify-center bg-gradient-to-b from-[#ef4444] to-[#b91c1c] hover:brightness-110 border-2 border-[#fca5a5] rounded-lg shadow-[0_3px_0_#7f1d1d] active:translate-y-0.5 text-white cursor-pointer"
          >
            <X className="w-5 h-5 stroke-[3]" />
          </button>
        </div>
      </header>

      {/* MAIN RESPONSIVE BODY */}
      <main className="relative z-10 flex-1 overflow-y-auto overflow-x-hidden p-3 sm:p-5 lg:px-6 lg:py-4">
        {/* CREATE NEW WORLD EXPERIENCE */}
        {showCreateView ? (
          <div className="max-w-3xl mx-auto bg-[#0f1d30]/95 border-2 border-[#64748b] rounded-xl shadow-2xl overflow-hidden">
            {/* Wood Header */}
            <div className="flex items-center justify-between px-4 py-3 sm:px-6 bg-gradient-to-b from-[#74421d] to-[#4a2810] border-b-4 border-[#2b1506]">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 flex items-center justify-center bg-[#facc15] border-2 border-[#fef08a] rounded-lg text-[#78350f]">
                  <Sparkles className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="font-pixel text-base sm:text-lg text-white drop-shadow-[0_2px_0_#1c1008]">
                    Create New World
                  </h2>
                  <p className="text-[11px] text-[#fde68a]">
                    Configure terrain, survival rules, and start your adventure!
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  soundEngine.playUiClick();
                  setShowCreateView(false);
                }}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#1e293b] hover:bg-[#334155] border border-white/25 rounded-lg text-xs font-semibold text-white cursor-pointer"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                Back
              </button>
            </div>

            <form onSubmit={handleCreateSubmit} className="p-4 sm:p-6 space-y-5">
              {/* Name + Seed Row */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="p-3.5 bg-[#16273f] border-2 border-[#334155] rounded-xl space-y-2">
                  <label className="text-xs font-pixel text-[#fde047]">WORLD NAME</label>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      maxLength={28}
                      value={worldName}
                      onChange={(e) => setWorldName(e.target.value)}
                      placeholder="My Survival World..."
                      className="flex-1 min-w-0 px-3 py-2 bg-[#0b1420] border-2 border-[#475569] focus:border-[#facc15] rounded-lg outline-none text-sm font-semibold text-white"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        soundEngine.playUiToggle();
                        const pick =
                          FANTASY_WORLD_NAMES[
                            Math.floor(Math.random() * FANTASY_WORLD_NAMES.length)
                          ];
                        setWorldName(pick);
                      }}
                      title="Random World Name"
                      className="px-2.5 bg-[#2563eb] hover:bg-[#1d4ed8] border-2 border-[#60a5fa] rounded-lg text-white cursor-pointer"
                    >
                      <Dices className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                <div className="p-3.5 bg-[#16273f] border-2 border-[#334155] rounded-xl space-y-2">
                  <label className="text-xs font-pixel text-[#7dd3fc]">TERRAIN SEED</label>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      maxLength={9}
                      value={seedInput}
                      onChange={(e) => setSeedInput(e.target.value.replace(/[^0-9]/g, ''))}
                      placeholder="Random if blank"
                      className="flex-1 min-w-0 px-3 py-2 bg-[#0b1420] border-2 border-[#475569] focus:border-[#38bdf8] rounded-lg outline-none text-sm font-mono-num text-white"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        soundEngine.playUiToggle();
                        setSeedInput(String(Math.floor(100000 + Math.random() * 899999)));
                      }}
                      title="Generate Random Seed"
                      className="px-2.5 bg-[#0284c7] hover:bg-[#0369a1] border-2 border-[#7dd3fc] rounded-lg text-white cursor-pointer"
                    >
                      <Dices className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </div>

              {/* Game Mode Illustrated Cards */}
              <div className="space-y-2">
                <div className="text-xs font-pixel text-slate-200">SELECT GAME MODE</div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {(
                    [
                      {
                        id: 'survival' as const,
                        title: 'SURVIVAL',
                        desc: 'Mine ores, farm crops, raise livestock, craft tools & defend your village at night.',
                        icon: Swords,
                        activeClass:
                          'bg-gradient-to-br from-[#14532d]/90 to-[#0f291e] border-[#4ade80] shadow-[0_0_16px_rgba(74,222,128,0.35)]',
                        badgeClass: 'bg-[#22c55e] text-white',
                      },
                      {
                        id: 'creative' as const,
                        title: 'CREATIVE',
                        desc: 'Full stacks of building blocks, crystal tools, instant mining, and unlimited railway kits.',
                        icon: Box,
                        activeClass:
                          'bg-gradient-to-br from-[#4c1d95]/90 to-[#1e1038] border-[#c084fc] shadow-[0_0_16px_rgba(192,132,252,0.35)]',
                        badgeClass: 'bg-[#7c3aed] text-white',
                      },
                    ]
                  ).map((m) => {
                    const Icon = m.icon;
                    const selected = createMode === m.id;
                    return (
                      <button
                        key={m.id}
                        type="button"
                        onClick={() => {
                          soundEngine.playUiToggle();
                          setCreateMode(m.id);
                        }}
                        className={`flex items-start gap-3 p-3.5 rounded-xl border-2 text-left transition-all cursor-pointer ${
                          selected
                            ? m.activeClass
                            : 'bg-[#16273f]/80 border-[#334155] hover:border-slate-400'
                        }`}
                      >
                        <div className={`p-2.5 rounded-lg shrink-0 ${m.badgeClass}`}>
                          <Icon className="w-5 h-5" />
                        </div>
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <span className="font-pixel text-sm text-white">{m.title}</span>
                            {selected && <Check className="w-4 h-4 text-[#4ade80]" />}
                          </div>
                          <p className="text-xs text-slate-300 mt-1 leading-relaxed">{m.desc}</p>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Difficulty Illustrated Cards */}
              <div className="space-y-2">
                <div className="text-xs font-pixel text-slate-200">DIFFICULTY</div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  {(
                    [
                      {
                        id: 'cozy' as const,
                        label: 'Peaceful',
                        desc: 'Cozy exploration & wildlife',
                        accent: 'border-[#38bdf8] bg-[#0c4a6e]/60',
                      },
                      {
                        id: 'survival' as const,
                        label: 'Normal',
                        desc: 'Balanced village survival',
                        accent: 'border-[#fbbf24] bg-[#78350f]/55',
                      },
                      {
                        id: 'hardcore' as const,
                        label: 'Challenging',
                        desc: 'Fiercer caves & night mobs',
                        accent: 'border-[#f43f5e] bg-[#881337]/55',
                      },
                    ]
                  ).map((d) => {
                    const selected = createDiff === d.id;
                    return (
                      <button
                        key={d.id}
                        type="button"
                        onClick={() => {
                          soundEngine.playUiToggle();
                          setCreateDiff(d.id);
                        }}
                        className={`p-3 rounded-xl border-2 text-left transition-all cursor-pointer ${
                          selected
                            ? d.accent
                            : 'bg-[#16273f]/80 border-[#334155] hover:border-slate-400'
                        }`}
                      >
                        <div className="flex items-center justify-between">
                          <span className="font-pixel text-xs text-white">{d.label}</span>
                          {selected && <Check className="w-4 h-4 text-[#fde047]" />}
                        </div>
                        <p className="text-[11px] text-slate-300 mt-1">{d.desc}</p>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* World Rules & Options */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                <label className="flex items-center justify-between gap-2 p-3 bg-[#16273f] border-2 border-[#334155] rounded-xl cursor-pointer">
                  <div className="flex items-center gap-2 min-w-0">
                    <Shield className="w-4 h-4 text-[#fbbf24] shrink-0" />
                    <div className="min-w-0">
                      <div className="text-xs font-bold text-white">Keep Inventory</div>
                      <div className="text-[10px] text-slate-400">Keep gear on respawn</div>
                    </div>
                  </div>
                  <input
                    type="checkbox"
                    checked={keepInventory}
                    onChange={(e) => setKeepInventory(e.target.checked)}
                    className="w-5 h-5 accent-[#22c55e] cursor-pointer"
                  />
                </label>

                <label className="flex items-center justify-between gap-2 p-3 bg-[#16273f] border-2 border-[#334155] rounded-xl cursor-pointer">
                  <div className="flex items-center gap-2 min-w-0">
                    <Package className="w-4 h-4 text-[#4ade80] shrink-0" />
                    <div className="min-w-0">
                      <div className="text-xs font-bold text-white">Bonus Supplies</div>
                      <div className="text-[10px] text-slate-400">Extra wood, iron &amp; food</div>
                    </div>
                  </div>
                  <input
                    type="checkbox"
                    checked={bonusChest}
                    onChange={(e) => setBonusChest(e.target.checked)}
                    className="w-5 h-5 accent-[#22c55e] cursor-pointer"
                  />
                </label>

                <label className="flex items-center justify-between gap-2 p-3 bg-[#16273f] border-2 border-[#334155] rounded-xl cursor-pointer">
                  <div className="flex items-center gap-2 min-w-0">
                    <Users className="w-4 h-4 text-[#38bdf8] shrink-0" />
                    <div className="min-w-0">
                      <div className="text-xs font-bold text-white">Co-Op Room Ready</div>
                      <div className="text-[10px] text-slate-400">Host online on launch</div>
                    </div>
                  </div>
                  <input
                    type="checkbox"
                    checked={openMultiplayer}
                    onChange={(e) => setOpenMultiplayer(e.target.checked)}
                    className="w-5 h-5 accent-[#38bdf8] cursor-pointer"
                  />
                </label>
              </div>

              <button
                type="submit"
                className="w-full min-h-[52px] flex items-center justify-center gap-2.5 bg-gradient-to-b from-[#22c55e] to-[#15803d] hover:brightness-105 active:translate-y-0.5 border-2 border-[#86efac] border-b-[5px] border-b-[#14532d] rounded-xl font-pixel text-sm sm:text-base text-white shadow-[0_6px_18px_rgba(34,197,94,0.45)] cursor-pointer"
              >
                <Plus className="w-5 h-5 stroke-[3]" />
                <span>CREATE WORLD</span>
              </button>
            </form>
          </div>
        ) : navTab === 'options' ? (
          /* EMBEDDED OPTIONS VIEW */
          <div className="max-w-3xl mx-auto bg-[#0f1d30]/95 border-2 border-[#64748b] rounded-xl shadow-2xl overflow-hidden">
            <div className="flex items-center justify-between px-4 py-3 sm:px-6 bg-gradient-to-b from-[#74421d] to-[#4a2810] border-b-4 border-[#2b1506]">
              <div className="flex items-center gap-2.5">
                <Settings className="w-6 h-6 text-[#fde047]" />
                <div>
                  <h2 className="font-pixel text-base sm:text-lg text-white">Game Options</h2>
                  <p className="text-[11px] text-[#fde68a]">
                    Graphics, sound, mobile controls &amp; camera preferences
                  </p>
                </div>
              </div>
              {onReplayTutorial && (
                <button
                  type="button"
                  onClick={() => {
                    soundEngine.playUiClick();
                    onReplayTutorial();
                  }}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#0284c7] hover:bg-[#0ea5e9] border border-[#7dd3fc] rounded-lg text-xs font-semibold text-white cursor-pointer"
                >
                  <BookOpen className="w-3.5 h-3.5" />
                  Tutorial
                </button>
              )}
            </div>

            <div className="p-4 sm:p-6 grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* Graphics Card */}
              <div className="p-4 bg-[#16273f] border-2 border-[#334155] rounded-xl space-y-3.5">
                <div className="flex items-center gap-2 font-pixel text-xs text-[#fde047]">
                  <Monitor className="w-4 h-4" />
                  <span>3D GRAPHICS</span>
                </div>

                <div className="space-y-1.5">
                  <div className="text-xs text-slate-300 font-semibold">Quality Preset</div>
                  <div className="grid grid-cols-4 gap-1.5">
                    {(['low', 'medium', 'high', 'ultra'] as GraphicsPreset[]).map((preset) => (
                      <button
                        key={preset}
                        type="button"
                        onClick={() => {
                          soundEngine.playUiToggle();
                          onUpdateSettings(applyGraphicsPresetToSettings(settings, preset));
                        }}
                        className={`py-1.5 rounded-lg text-xs font-bold border-2 capitalize cursor-pointer ${
                          (settings.graphicsPreset || 'high') === preset
                            ? 'bg-[#b45309] border-[#fde047] text-white'
                            : 'bg-[#0b1420] border-[#334155] text-slate-300'
                        }`}
                      >
                        {preset}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-1.5">
                  <div className="text-xs text-slate-300 font-semibold">Render Distance</div>
                  <div className="grid grid-cols-3 gap-2">
                    {([2, 3, 4] as const).map((rd) => (
                      <button
                        key={rd}
                        type="button"
                        onClick={() => {
                          soundEngine.playUiToggle();
                          onUpdateSettings({ ...settings, renderDistance: rd });
                        }}
                        className={`py-2 rounded-lg text-xs font-bold border-2 cursor-pointer ${
                          settings.renderDistance === rd
                            ? 'bg-[#22c55e] border-[#86efac] text-white'
                            : 'bg-[#0b1420] border-[#334155] text-slate-300'
                        }`}
                      >
                        {rd === 2 ? 'Fast' : rd === 3 ? 'Balanced' : 'Far'}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-1">
                  <div className="flex justify-between text-xs">
                    <span className="text-slate-300">Field of View (FOV)</span>
                    <span className="font-mono-num text-[#fde047]">{settings.fov}°</span>
                  </div>
                  <input
                    type="range"
                    min={58}
                    max={92}
                    value={settings.fov}
                    onChange={(e) => onUpdateSettings({ ...settings, fov: Number(e.target.value) })}
                    className="w-full accent-[#22c55e] cursor-pointer"
                  />
                </div>

                {[
                  { key: 'shadows' as const, label: 'Dynamic Sun Shadows' },
                  { key: 'clouds' as const, label: 'Drifting Voxel Clouds' },
                  { key: 'weatherEffects' as const, label: 'Dynamic Rain Effects' },
                ].map((opt) => (
                  <label
                    key={opt.key}
                    className="flex items-center justify-between p-2.5 bg-[#0b1420] border border-[#334155] rounded-lg cursor-pointer"
                  >
                    <span className="text-xs font-semibold text-white">{opt.label}</span>
                    <input
                      type="checkbox"
                      checked={settings[opt.key]}
                      onChange={(e) => {
                        soundEngine.playUiToggle();
                        onUpdateSettings({ ...settings, [opt.key]: e.target.checked });
                      }}
                      className="w-5 h-5 accent-[#22c55e] cursor-pointer"
                    />
                  </label>
                ))}
              </div>

              {/* Audio & Controls Card */}
              <div className="p-4 bg-[#16273f] border-2 border-[#334155] rounded-xl space-y-3.5">
                <div className="flex items-center gap-2 font-pixel text-xs text-[#7dd3fc]">
                  <Gamepad2 className="w-4 h-4" />
                  <span>AUDIO &amp; CONTROLS</span>
                </div>

                <label className="flex items-center justify-between p-2.5 bg-[#0b1420] border border-[#334155] rounded-lg cursor-pointer">
                  <span className="flex items-center gap-2 text-xs font-semibold text-white">
                    {settings.muted ? (
                      <VolumeX className="w-4 h-4 text-rose-400" />
                    ) : (
                      <Volume2 className="w-4 h-4 text-[#4ade80]" />
                    )}
                    Mute All Audio
                  </span>
                  <input
                    type="checkbox"
                    checked={settings.muted}
                    onChange={(e) =>
                      onUpdateSettings({ ...settings, muted: e.target.checked })
                    }
                    className="w-5 h-5 accent-[#22c55e] cursor-pointer"
                  />
                </label>

                {[
                  { key: 'masterVolume' as const, label: 'Master Volume' },
                  { key: 'sfxVolume' as const, label: 'Sound Effects' },
                  { key: 'musicVolume' as const, label: 'Ambient Music' },
                ].map((s) => (
                  <div key={s.key} className="space-y-1">
                    <div className="flex justify-between text-xs">
                      <span className="text-slate-300">{s.label}</span>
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
                        onUpdateSettings({ ...settings, [s.key]: Number(e.target.value) })
                      }
                      className="w-full accent-[#38bdf8] cursor-pointer"
                    />
                  </div>
                ))}

                <div className="space-y-1.5 pt-1">
                  <div className="text-xs text-slate-300 font-semibold">Mobile Joystick Mode</div>
                  <div className="grid grid-cols-3 gap-2">
                    {(['auto', 'always', 'off'] as const).map((jm) => (
                      <button
                        key={jm}
                        type="button"
                        onClick={() => {
                          soundEngine.playUiToggle();
                          onUpdateSettings({
                            ...settings,
                            hud: { ...settings.hud, joystickMode: jm },
                          });
                        }}
                        className={`py-2 rounded-lg text-xs font-bold border-2 capitalize cursor-pointer ${
                          settings.hud.joystickMode === jm
                            ? 'bg-[#0284c7] border-[#7dd3fc] text-white'
                            : 'bg-[#0b1420] border-[#334155] text-slate-300'
                        }`}
                      >
                        {jm}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </div>
        ) : (
          /* PC 3-SECTION LOBBY (LEFT: MY WORLDS | CENTER: CASTLE SCENERY | RIGHT: CHARACTER)
             MOBILE (<lg): DEDICATED WORLDS OR CHARACTER TAB */
          <div className="max-w-[1440px] mx-auto h-full flex flex-col lg:flex-row lg:items-stretch lg:justify-between gap-4">
            {/* LEFT PANEL: MY WORLDS */}
            <section
              aria-label="My Worlds"
              className={`${
                navTab === 'worlds' ? 'flex' : 'hidden lg:flex'
              } flex-col w-full lg:w-[400px] xl:w-[435px] shrink-0 bg-[#0d1b2c]/92 border-2 border-[#475569] rounded-xl shadow-2xl overflow-hidden lg:max-h-[calc(100vh-96px)]`}
            >
              {/* Wood Plank Header with Chest Icon */}
              <div className="flex items-center justify-between px-4 py-2.5 bg-gradient-to-b from-[#7b4720] to-[#4a2810] border-b-4 border-[#2a1506] shrink-0">
                <div className="flex items-center gap-2.5">
                  <div className="w-8 h-8 flex items-center justify-center bg-[#92400e] border-2 border-[#fde047] rounded-md shadow">
                    <svg viewBox="0 0 16 16" className="w-5 h-5 pixelated" aria-hidden="true">
                      <rect x="2" y="4" width="12" height="9" fill="#b45309" />
                      <rect x="2" y="4" width="12" height="3" fill="#d97706" />
                      <rect x="2" y="7" width="12" height="1" fill="#451a03" />
                      <rect x="7" y="6" width="2" height="3" fill="#fde047" />
                    </svg>
                  </div>
                  <h2 className="font-pixel text-base sm:text-lg text-white drop-shadow-[0_2px_0_#1e1008]">
                    My Worlds
                  </h2>
                </div>
                <span className="font-pixel text-xs text-[#fde047] drop-shadow-[0_1px_0_#1e1008]">
                  {worlds.length} {worlds.length === 1 ? 'World' : 'Worlds'}
                </span>
              </div>

              {/* World Cards List */}
              <div className="flex-1 overflow-y-auto p-3 space-y-2.5">
                {worlds.map((w) => {
                  const isHighlighted = (selectedWorldId || activeWorldId) === w.id;
                  return (
                    <div
                      key={w.id}
                      onClick={() => setSelectedWorldId(w.id)}
                      className={`p-2.5 rounded-xl border-2 transition-all cursor-pointer ${
                        isHighlighted
                          ? 'bg-[#162c44] border-[#facc15] shadow-[0_0_16px_rgba(250,204,21,0.45)]'
                          : 'bg-[#112136]/95 border-[#334155] hover:border-[#64748b]'
                      }`}
                    >
                      <div className="flex items-center gap-2.5">
                        <WorldThumbnail seed={w.seed} mode={w.mode} difficulty={w.difficulty} />

                        <div className="flex-1 min-w-0 space-y-1">
                          <div className="font-bold text-sm sm:text-base text-white truncate">
                            {w.name}
                          </div>

                          <div className="flex items-center gap-1.5">
                            <span
                              className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-bold ${
                                w.mode === 'creative'
                                  ? 'bg-[#6d28d9] text-[#f3e8ff] border border-[#c084fc]/60'
                                  : 'bg-[#16a34a] text-[#ecfdf5] border border-[#86efac]/60'
                              }`}
                            >
                              {w.mode === 'creative' ? (
                                <Box className="w-3 h-3" />
                              ) : (
                                <Swords className="w-3 h-3" />
                              )}
                              <span className="capitalize">{w.mode}</span>
                            </span>
                          </div>

                          <div className="flex items-center gap-1.5 text-[11px] text-slate-300">
                            <BarChart3 className="w-3 h-3 text-[#fde047] shrink-0" />
                            <span>{difficultyLabel(w.difficulty)}</span>
                          </div>

                          <div className="flex items-center gap-1.5 text-[11px] text-slate-400">
                            <Clock className="w-3 h-3 text-[#7dd3fc] shrink-0" />
                            <span className="truncate">Last Played: {formatLastPlayed(w.updatedAt)}</span>
                          </div>
                        </div>

                        {/* Action Buttons: Big Green Play + Blue Edit + Red Delete */}
                        <div
                          className="flex flex-col items-center gap-1.5 shrink-0"
                          onClick={(e) => e.stopPropagation()}
                        >
                          <button
                            type="button"
                            onClick={() => {
                              soundEngine.playTapStart();
                              onLoadWorld(w.id);
                            }}
                            aria-label={`Play ${w.name}`}
                            className="w-full min-w-[68px] h-10 flex items-center justify-center bg-gradient-to-b from-[#22c55e] to-[#15803d] hover:brightness-110 active:translate-y-0.5 border-2 border-[#86efac] border-b-4 border-b-[#14532d] rounded-lg text-white shadow cursor-pointer"
                          >
                            <Play className="w-5 h-5 fill-current" />
                          </button>

                          {confirmDeleteId === w.id ? (
                            <div className="flex items-center gap-1">
                              <button
                                type="button"
                                onClick={() => {
                                  soundEngine.playUiClick();
                                  onDeleteWorld(w.id);
                                  setConfirmDeleteId(null);
                                }}
                                className="px-2 h-8 bg-[#dc2626] hover:bg-[#b91c1c] border border-[#fca5a5] rounded text-[10px] font-bold text-white cursor-pointer"
                              >
                                Yes
                              </button>
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteId(null)}
                                className="px-2 h-8 bg-[#334155] rounded text-[10px] font-semibold text-slate-200 cursor-pointer"
                              >
                                No
                              </button>
                            </div>
                          ) : (
                            <div className="flex items-center gap-1.5">
                              <button
                                type="button"
                                onClick={() => handleOpenEdit(w)}
                                aria-label={`Edit ${w.name}`}
                                title="Edit World"
                                className="w-8 h-8 flex items-center justify-center bg-[#2563eb] hover:bg-[#1d4ed8] border-2 border-[#60a5fa] border-b-3 border-b-[#1e3a8a] rounded-lg text-white cursor-pointer"
                              >
                                <Pencil className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  soundEngine.playUiClick();
                                  setConfirmDeleteId(w.id);
                                }}
                                aria-label={`Delete ${w.name}`}
                                title="Delete World"
                                className="w-8 h-8 flex items-center justify-center bg-[#dc2626] hover:bg-[#b91c1c] border-2 border-[#fca5a5] border-b-3 border-b-[#7f1d1d] rounded-lg text-white cursor-pointer"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Large CREATE NEW WORLD Card at Bottom */}
              <div className="p-3 pt-1 shrink-0">
                <button
                  type="button"
                  onClick={() => {
                    soundEngine.playUiClick();
                    setShowCreateView(true);
                  }}
                  className="w-full p-3 flex items-center gap-3.5 bg-gradient-to-r from-[#101c2c] via-[#172840] to-[#101c2c] hover:brightness-110 active:translate-y-0.5 border-2 border-[#475569] hover:border-[#facc15] rounded-xl text-left transition-all cursor-pointer shadow-lg"
                >
                  <div className="w-12 h-12 rounded-full bg-[#facc15]/20 border-2 border-[#fde047] flex items-center justify-center shadow-[0_0_16px_rgba(250,204,21,0.55)] shrink-0">
                    <Plus className="w-7 h-7 text-[#fde047] stroke-[3]" />
                  </div>
                  <div>
                    <div className="font-pixel text-sm sm:text-base text-[#fde047]">
                      Create New World
                    </div>
                    <div className="text-xs text-slate-300 mt-0.5">Start your new adventure!</div>
                  </div>
                </button>
              </div>
            </section>

            {/* CENTER SCENERY SPACER ON DESKTOP (Shows Castle, Waterfall, Forest, Signpost, Stone Path) */}
            <div className="hidden lg:flex flex-1 min-w-[200px] pointer-events-none" />

            {/* RIGHT PANEL: CHARACTER CUSTOMIZATION */}
            <section
              aria-label="Character Customization"
              className={`${
                navTab === 'character' ? 'flex' : 'hidden lg:flex'
              } flex-col w-full lg:w-[400px] xl:w-[435px] shrink-0 bg-[#0d1b2c]/92 border-2 border-[#475569] rounded-xl shadow-2xl overflow-hidden lg:max-h-[calc(100vh-96px)]`}
            >
              {/* Wood Plank Header */}
              <div className="flex items-center justify-between px-4 py-2.5 bg-gradient-to-b from-[#7b4720] to-[#4a2810] border-b-4 border-[#2a1506] shrink-0">
                <div className="flex items-center gap-2.5">
                  <div
                    className="w-8 h-8 flex items-center justify-center border-2 border-[#fde047] rounded-md shadow"
                    style={{ backgroundColor: charDraft.skinTone }}
                  >
                    <div className="w-4 h-1.5 bg-[#1e293b] -mt-2" />
                  </div>
                  <h2 className="font-pixel text-base sm:text-lg text-white drop-shadow-[0_2px_0_#1e1008]">
                    Character Customization
                  </h2>
                </div>
              </div>

              {/* Body: 3D Stone-Pedestal Hero + Customization Steppers */}
              <div className="flex-1 overflow-y-auto p-3.5 space-y-3">
                <div className="flex flex-col sm:flex-row lg:flex-row items-center gap-3">
                  {/* Large Animated 3D Hero on Stone Pedestal */}
                  <div className="w-full sm:w-[44%] flex flex-col items-center justify-center bg-gradient-to-b from-[#1e3a5f]/55 via-[#0f233b]/55 to-[#163623]/60 border-2 border-[#38bdf8]/35 rounded-xl p-1">
                    <CharacterPlatform3D
                      skinId={settings.skinId}
                      character={charDraft}
                      className="w-full h-56 sm:h-64"
                    />
                    <span className="text-[10px] text-[#bae6fd]/85 pb-1">
                      Drag to spin · Tap to wave
                    </span>
                  </div>

                  {/* 5 Category Steppers (Hair, Skin, Outfit, Colors, Accessories) */}
                  <div className="w-full sm:w-[56%] space-y-2">
                    {[
                      {
                        label: 'Hair',
                        value: currentHairLabel,
                        swatch: charDraft.hairColor,
                        onPrev: () => handleCycleHair(-1),
                        onNext: () => handleCycleHair(1),
                      },
                      {
                        label: 'Skin',
                        value: currentSkinLabel,
                        swatch: charDraft.skinTone,
                        onPrev: () => handleCycleSkinTone(-1),
                        onNext: () => handleCycleSkinTone(1),
                      },
                      {
                        label: 'Outfit',
                        value: currentOutfitLabel,
                        swatch: charDraft.primaryColor,
                        onPrev: () => handleCycleOutfit(-1),
                        onNext: () => handleCycleOutfit(1),
                      },
                      {
                        label: 'Colors',
                        value: currentPaletteLabel,
                        swatch: charDraft.accentColor,
                        onPrev: () => handleCyclePalette(-1),
                        onNext: () => handleCyclePalette(1),
                      },
                      {
                        label: 'Accessories',
                        value: currentAccessoryLabel,
                        swatch: charDraft.accessory === 'crown' ? '#facc15' : '#38bdf8',
                        onPrev: () => handleCycleAccessory(-1),
                        onNext: () => handleCycleAccessory(1),
                      },
                    ].map((row) => (
                      <div
                        key={row.label}
                        className="flex items-center justify-between gap-1.5 p-1.5 bg-[#112136] border-2 border-[#334155] rounded-lg"
                      >
                        <button
                          type="button"
                          onClick={row.onPrev}
                          aria-label={`Previous ${row.label}`}
                          className="w-8 h-9 flex items-center justify-center bg-[#233956] hover:bg-[#2f4b70] active:translate-y-0.5 border border-[#64748b] rounded text-white cursor-pointer shrink-0"
                        >
                          <ChevronLeft className="w-4 h-4" />
                        </button>

                        <div className="flex-1 min-w-0 flex items-center gap-2 px-1">
                          <span
                            className="w-5 h-5 rounded border border-white/45 shrink-0 shadow-inner"
                            style={{ backgroundColor: row.swatch }}
                          />
                          <div className="min-w-0">
                            <div className="text-xs font-bold text-white leading-tight">
                              {row.label}
                            </div>
                            <div className="text-[10px] text-[#7dd3fc] truncate leading-tight">
                              {row.value}
                            </div>
                          </div>
                        </div>

                        <button
                          type="button"
                          onClick={row.onNext}
                          aria-label={`Next ${row.label}`}
                          className="w-8 h-9 flex items-center justify-center bg-[#233956] hover:bg-[#2f4b70] active:translate-y-0.5 border border-[#64748b] rounded text-white cursor-pointer shrink-0"
                        >
                          <ChevronRight className="w-4 h-4" />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Quick Color & Style Swatch Bar */}
                <div className="flex flex-wrap items-center justify-between gap-2 px-2.5 py-2 bg-[#101e31] border border-[#334155] rounded-lg">
                  <span className="text-[10px] font-pixel text-slate-300">QUICK PALETTE</span>
                  <div className="flex items-center gap-1.5">
                    {OUTFIT_PALETTES.map((p) => {
                      const active =
                        p.accent.toLowerCase() === charDraft.accentColor.toLowerCase();
                      return (
                        <button
                          key={p.id}
                          type="button"
                          title={p.label}
                          onClick={() => {
                            soundEngine.playUiToggle();
                            setCharDraft((d) => ({
                              ...d,
                              primaryColor: p.primary,
                              pantsColor: p.pants,
                              accentColor: p.accent,
                            }));
                          }}
                          className={`w-6 h-6 rounded border-2 cursor-pointer transition-transform ${
                            active ? 'border-white scale-110' : 'border-slate-600'
                          }`}
                          style={{
                            background: `linear-gradient(135deg, ${p.primary} 50%, ${p.accent} 50%)`,
                          }}
                        />
                      );
                    })}
                  </div>
                </div>

                {/* Player Name Box */}
                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-200">Player Name:</label>
                  <div className="flex items-center gap-2">
                    <input
                      type="text"
                      maxLength={16}
                      value={nameDraft}
                      onChange={(e) => setNameDraft(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') handleApplyCharacter();
                      }}
                      className="flex-1 min-w-0 px-3 py-2 bg-[#09121e] border-2 border-[#475569] focus:border-[#4ade80] rounded-lg outline-none font-pixel text-sm text-white uppercase tracking-wider"
                    />
                    <div className="w-10 h-10 flex items-center justify-center bg-[#2563eb] border-2 border-[#60a5fa] rounded-lg text-white shrink-0">
                      <Pencil className="w-4 h-4" />
                    </div>
                  </div>
                </div>

                {/* Prominent Green APPLY CHANGES Button */}
                <button
                  type="button"
                  onClick={handleApplyCharacter}
                  className="w-full min-h-[50px] flex items-center justify-center gap-2 bg-gradient-to-b from-[#22c55e] to-[#15803d] hover:brightness-105 active:translate-y-0.5 border-2 border-[#86efac] border-b-[5px] border-b-[#14532d] rounded-xl font-pixel text-sm sm:text-base text-white shadow-[0_6px_18px_rgba(34,197,94,0.45)] cursor-pointer"
                >
                  <Check className="w-5 h-5 stroke-[3]" />
                  <span>{appliedFlash ? 'CHANGES APPLIED!' : 'APPLY CHANGES'}</span>
                </button>
              </div>
            </section>
          </div>
        )}
      </main>

      {/* EDIT WORLD MODAL DIALOG */}
      {editingWorld && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4">
          <form
            onSubmit={handleSaveEdit}
            className="w-full max-w-md bg-[#0f1d30] border-2 border-[#60a5fa] rounded-xl shadow-2xl overflow-hidden"
          >
            <div className="flex items-center justify-between px-4 py-3 bg-gradient-to-b from-[#74421d] to-[#4a2810] border-b-4 border-[#2b1506]">
              <div className="flex items-center gap-2">
                <Pencil className="w-4 h-4 text-[#fde047]" />
                <h3 className="font-pixel text-sm text-white">Edit World</h3>
              </div>
              <button
                type="button"
                onClick={() => setEditingWorld(null)}
                className="text-slate-300 hover:text-white cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-4 space-y-4">
              <div className="space-y-1">
                <label className="text-xs font-pixel text-[#fde047]">WORLD NAME</label>
                <input
                  type="text"
                  maxLength={28}
                  value={editName}
                  onChange={(e) => setEditName(e.target.value)}
                  className="w-full px-3 py-2 bg-[#09121e] border-2 border-[#475569] focus:border-[#60a5fa] rounded-lg outline-none text-sm font-semibold text-white"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-pixel text-slate-200">DIFFICULTY</label>
                <div className="grid grid-cols-3 gap-2">
                  {(
                    [
                      { id: 'cozy' as const, label: 'Peaceful' },
                      { id: 'survival' as const, label: 'Normal' },
                      { id: 'hardcore' as const, label: 'Challenging' },
                    ]
                  ).map((d) => (
                    <button
                      key={d.id}
                      type="button"
                      onClick={() => {
                        soundEngine.playUiToggle();
                        setEditDiff(d.id);
                      }}
                      className={`py-2 rounded-lg text-xs font-bold border-2 cursor-pointer ${
                        editDiff === d.id
                          ? 'bg-[#2563eb] border-[#93c5fd] text-white'
                          : 'bg-[#16273f] border-[#334155] text-slate-300'
                      }`}
                    >
                      {d.label}
                    </button>
                  ))}
                </div>
              </div>

              <label className="flex items-center justify-between p-3 bg-[#16273f] border-2 border-[#334155] rounded-xl cursor-pointer">
                <span className="flex items-center gap-2 text-xs font-bold text-white">
                  <Shield className="w-4 h-4 text-[#fbbf24]" />
                  Keep Inventory on Respawn
                </span>
                <input
                  type="checkbox"
                  checked={editKeepInv}
                  onChange={(e) => setEditKeepInv(e.target.checked)}
                  className="w-5 h-5 accent-[#22c55e] cursor-pointer"
                />
              </label>

              <div className="text-[11px] font-mono-num text-slate-400">
                Mode: <span className="capitalize text-slate-200">{editingWorld.mode}</span> · Seed #
                {editingWorld.seed} · Day {editingWorld.day}
              </div>

              <div className="flex gap-2.5 pt-1">
                <button
                  type="button"
                  onClick={() => setEditingWorld(null)}
                  className="flex-1 py-2.5 bg-[#1e293b] hover:bg-[#334155] border border-white/20 rounded-lg text-xs font-bold text-slate-200 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="flex-1 py-2.5 bg-[#22c55e] hover:bg-[#16a34a] border-2 border-[#86efac] rounded-lg font-pixel text-xs text-white cursor-pointer"
                >
                  Save World
                </button>
              </div>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
