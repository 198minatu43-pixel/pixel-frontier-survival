import { useCallback, useEffect, useRef, useState } from 'react';
import { AboutModal } from './components/AboutModal';
import { AchievementsModal } from './components/AchievementsModal';
import { ExitConfirmModal } from './components/ExitConfirmModal';
import { GameHUD3D } from './components/GameHUD3D';
import { IntroScreen } from './components/IntroScreen';
import { MainMenu } from './components/MainMenu';
import { MultiplayerModal } from './components/MultiplayerModal';
import { OfflineIndicator } from './components/PWAInstallButton';
import { PauseModal3D } from './components/PauseModal3D';
import { RewardsModal } from './components/RewardsModal';
import { SettingsModal3D } from './components/SettingsModal3D';
import {
  shouldShowTutorial,
  TutorialOverlay3D,
} from './components/TutorialOverlay3D';
import { VoxelWorkstationModal, WorkstationTab } from './components/VoxelWorkstationModal';
import { WorldsModal } from './components/WorldsModal';
import { useFirebaseAuth } from './contexts/FirebaseContext';
import { soundEngine } from './game/audio';
import {
  createFirestoreRoom,
  FirestoreRoomSession,
  joinFirestoreRoom,
  normalizeRoomCode,
  RoomBootstrapData,
  submitVoiceReport,
} from './game/firebaseMultiplayer';
import { ChatMessage } from './game/types';
import {
  requestVoiceMicrophonePermission,
  VoiceChatClient,
  VoiceSnapshot,
} from './game/voiceChat';
import {
  canClaimDailyReward,
  claimDailyRewardIntoWorld,
  computeAchievements,
  loadDailyRewardState,
  recordMultiplayerActivity,
} from './game/voxel/progression';
import { CraftRecipe3D } from './game/voxel/recipes3d';
import { getInitialVillageMinecarts, getSafePlotSpawnPosition } from './game/voxel/terrain';
import {
  AppScreen3D,
  ChestData,
  DifficultyMode,
  FurnaceData,
  GameMode,
  HudSnapshot3D,
  ItemKey,
  PlayerSkinId,
  SavedWorldData,
  VoxelSettings,
  WorldMeta,
} from './game/voxel/types3d';
import { VoxelWorldEngine } from './game/voxel/worldEngine';
import {
  BASE_PLAYER_MAX_HP,
  createNewWorldData,
  createStarterInventory,
  deleteSavedWorldData,
  ensureDefaultWorldExists,
  listSavedWorlds,
  loadSavedWorldData,
  loadVoxelSettings,
  saveVoxelSettings,
  saveWorldData,
  updateSavedWorldMeta,
} from './game/voxel/worlds';

interface ToastMsg {
  id: number;
  text: string;
  tone: 'info' | 'warn' | 'good';
}

function getInviteRoomFromUrl(): string {
  try {
    const params = new URLSearchParams(window.location.search);
    return normalizeRoomCode(params.get('room') || '');
  } catch {
    return '';
  }
}

function buildSnapshotFromWorld(world: SavedWorldData): HudSnapshot3D {
  return {
    hp: world.player.hp,
    maxHp: world.player.maxHp,
    hunger: world.player.hunger,
    maxHunger: world.player.maxHunger,
    armor: world.player.armor,
    xp: world.player.xp,
    level: world.player.level,
    coins: world.player.coins,
    day: world.meta.day,
    timeOfDay: world.timeOfDay,
    weather: world.weather,
    biome: 'village',
    mode: world.meta.mode,
    coords: {
      x: Math.floor(world.player.x),
      y: Math.floor(world.player.y),
      z: Math.floor(world.player.z),
    },
    yaw: world.player.yaw,
    selectedHotbar: world.player.selectedHotbar,
    hotbar: world.player.hotbar,
    backpack: world.player.backpack,
    equippedArmor: world.player.equippedArmor,
    armorSlots: world.player.armorSlots || { chest: world.player.equippedArmor || null },
    offhandSlot: world.player.offhandSlot || null,
    spawnPoint: world.player.spawnPoint || {
      x: Math.floor(world.player.x),
      y: Math.floor(world.player.y),
      z: Math.floor(world.player.z),
    },
    markers: world.markers || [],
    ridingCartId: null,
    targetPrompt: null,
    targetActionKind: null,
    targetBlockName: null,
    targetToolHint: null,
    targetRequirementMet: true,
    breakProgress: 0,
    breakStage: 0,
    heldToolStatus: null,
    cameraMode: 'first',
    isDead: false,
    creatureCount: 0,
    attackCooldownPct: 0,
    bowCharge: 0,
    isBowEquipped: false,
    hurtFlash: 0,
    targetCreatureName: null,
  };
}

function buildWorldDataFromRoom3D(
  bootstrap: RoomBootstrapData,
  skinId: PlayerSkinId
): SavedWorldData {
  const { hotbar, backpack } = createStarterInventory(bootstrap.mode);
  const sp = getSafePlotSpawnPosition(bootstrap.homeSlot);
  const minecarts =
    bootstrap.minecarts.length > 0 ? bootstrap.minecarts : getInitialVillageMinecarts();

  return {
    meta: {
      id: `mp_${bootstrap.roomCode}`,
      name: `${bootstrap.hostName}'s Village (${bootstrap.roomCode})`,
      seed: bootstrap.seed,
      mode: bootstrap.mode,
      difficulty: bootstrap.difficulty,
      keepInventory: true,
      day: bootstrap.day,
      createdAt: Date.now(),
      updatedAt: Date.now(),
    },
    timeOfDay: bootstrap.timeOfDay,
    weather: bootstrap.weather,
    player: {
      x: sp.x,
      y: sp.y,
      z: sp.z,
      yaw: 0,
      pitch: -0.1,
      hp: BASE_PLAYER_MAX_HP,
      maxHp: BASE_PLAYER_MAX_HP,
      hunger: 20,
      maxHunger: 20,
      armor: 0,
      xp: 0,
      level: 1,
      coins: 120,
      skinId,
      selectedHotbar: 0,
      hotbar,
      backpack,
      equippedArmor: null,
      offhandSlot: null,
      spawnPoint: sp,
    },
    blockEdits: { ...bootstrap.blockEdits },
    chests: {},
    furnaces: {},
    minecarts,
  };
}

export default function App() {
  const { user, signOutGoogle } = useFirebaseAuth();

  const [screen, setScreen] = useState<AppScreen3D>('INTRO');
  const [settings, setSettings] = useState<VoxelSettings>(() => loadVoxelSettings());
  const [worldsList, setWorldsList] = useState<WorldMeta[]>(() => listSavedWorlds());
  const [activeWorld, setActiveWorld] = useState<SavedWorldData>(() => {
    const initialSettings = loadVoxelSettings();
    return ensureDefaultWorldExists(initialSettings.skinId);
  });
  const [sessionNonce, setSessionNonce] = useState(1);
  const [dailyRewardReady, setDailyRewardReady] = useState<boolean>(() =>
    canClaimDailyReward(loadDailyRewardState())
  );

  const [hud, setHud] = useState<HudSnapshot3D>(() => buildSnapshotFromWorld(activeWorld));
  const [pointerLocked, setPointerLocked] = useState(false);

  // Modals
  const [showMultiplayer, setShowMultiplayer] = useState(false);
  const [showWorlds, setShowWorlds] = useState(false);
  const [worldsTab, setWorldsTab] = useState<'worlds' | 'create' | 'skins' | 'options'>('worlds');
  const [showSettings, setShowSettings] = useState(false);
  const [showAbout, setShowAbout] = useState(false);
  const [showRewards, setShowRewards] = useState(false);
  const [showAchievements, setShowAchievements] = useState(false);
  const [showExitModal, setShowExitModal] = useState(false);
  const [showPause, setShowPause] = useState(false);
  const [showTutorial, setShowTutorial] = useState(false);
  const [showWorkstation, setShowWorkstation] = useState(false);
  const [workstationTab, setWorkstationTab] = useState<WorkstationTab>('inventory');
  const [activeChest, setActiveChest] = useState<ChestData | null>(null);
  const [activeFurnace, setActiveFurnace] = useState<FurnaceData | null>(null);
  const [toasts, setToasts] = useState<ToastMsg[]>([]);

  // Multiplayer state
  const [inviteCode] = useState<string>(() => getInviteRoomFromUrl());
  const [roomCode, setRoomCode] = useState<string | null>(null);
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([]);
  const [voiceSnap, setVoiceSnap] = useState<VoiceSnapshot | null>(null);

  const viewportRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<VoxelWorldEngine | null>(null);
  const activeWorldRef = useRef<SavedWorldData>(activeWorld);
  const settingsRef = useRef<VoxelSettings>(settings);
  const roomCodeRef = useRef<string | null>(null);
  const mpSessionRef = useRef<FirestoreRoomSession | null>(null);
  const voiceClientRef = useRef<VoiceChatClient | null>(null);
  const keysRef = useRef<Set<string>>(new Set());
  const joyVecRef = useRef<{ x: number; z: number }>({ x: 0, z: 0 });
  const mobileCrouchRef = useRef(false);
  const mobileSprintRef = useRef(false);
  const lastWTapMsRef = useRef(0);
  const wSprintActiveRef = useRef(false);
  const pendingJoinBootstrapRef = useRef<RoomBootstrapData | null>(null);

  const anyModalOpen =
    showPause ||
    showSettings ||
    showWorkstation ||
    showMultiplayer ||
    showWorlds ||
    showAbout ||
    showRewards ||
    showAchievements ||
    showExitModal ||
    showTutorial;
  const anyModalOpenRef = useRef(anyModalOpen);

  useEffect(() => {
    activeWorldRef.current = activeWorld;
  }, [activeWorld]);

  useEffect(() => {
    settingsRef.current = settings;
    saveVoxelSettings(settings);
    soundEngine.updateSettings({
      masterVolume: settings.masterVolume,
      sfxVolume: settings.sfxVolume,
      musicVolume: settings.musicVolume,
      muted: settings.muted,
      combatVolume: settings.combat.combatVolume,
    });
    engineRef.current?.applySettings(settings);
    mpSessionRef.current?.updatePlayerName(settings.playerName);
    voiceClientRef.current?.updateSettings(settings.voice);
  }, [settings]);

  useEffect(() => {
    roomCodeRef.current = roomCode;
  }, [roomCode]);

  useEffect(() => {
    anyModalOpenRef.current = anyModalOpen;
    engineRef.current?.setPaused(anyModalOpen);
    if (anyModalOpen && document.pointerLockElement) {
      document.exitPointerLock?.();
    }
    if (anyModalOpen) {
      keysRef.current.clear();
      engineRef.current?.setMoveInput(0, 0, false);
      engineRef.current?.setBreaking(false);
      engineRef.current?.setAttackHeld(false);
      voiceClientRef.current?.setPushToTalkActive(false);
    }
  }, [anyModalOpen]);

  const pushToast = useCallback((text: string, tone: 'info' | 'warn' | 'good' = 'info') => {
    const id = Date.now() + Math.random();
    setToasts((prev) => [...prev.slice(-2), { id, text, tone }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 2800);
  }, []);

  const refreshWorldsList = useCallback(() => {
    setWorldsList(listSavedWorlds());
  }, []);

  const saveSoloWorldNow = useCallback(() => {
    if (roomCodeRef.current || !engineRef.current) return;
    const exported = engineRef.current.exportSavedWorldData();
    saveWorldData(exported);
    activeWorldRef.current = exported;
    setActiveWorld({ ...exported });
    refreshWorldsList();
  }, [refreshWorldsList]);

  const leaveMultiplayerSession = useCallback(async () => {
    if (mpSessionRef.current) {
      const session = mpSessionRef.current;
      mpSessionRef.current = null;
      await session.leaveRoom();
    }
    setRoomCode(null);
    setChatMessages([]);
  }, []);

  // Mount & Run 3D Three.js Voxel Engine when PLAYING
  useEffect(() => {
    if (screen !== 'PLAYING' || !viewportRef.current) return;

    const worldToBoot = activeWorldRef.current;
    const engine = new VoxelWorldEngine(viewportRef.current, worldToBoot, settingsRef.current, {
      onHudUpdate: (snap) => setHud(snap),
      onOpenCraft: (bench) => {
        setWorkstationTab(bench ? 'crafting' : 'inventory');
        setShowWorkstation(true);
      },
      onOpenChest: (chest) => {
        setActiveChest({ ...chest, slots: [...chest.slots] });
        setWorkstationTab('chest');
        setShowWorkstation(true);
      },
      onOpenFurnace: (furnace) => {
        setActiveFurnace({ ...furnace });
        setWorkstationTab('furnace');
        setShowWorkstation(true);
      },
      onOpenShop: () => {
        setWorkstationTab('shop');
        setShowWorkstation(true);
      },
      onToast: pushToast,
      onBlockEdited: (x, y, z, blockId) => {
        mpSessionRef.current?.syncBlockEdit(x, y, z, blockId);
      },
      onBlockBreakClaim: mpSessionRef.current
        ? (x, y, z) => mpSessionRef.current!.claimBlockBreak3D(x, y, z)
        : undefined,
      onMinecartUpdated: (cart) => {
        mpSessionRef.current?.syncMinecart(cart);
      },
    });

    engineRef.current = engine;
    soundEngine.setMusicMode('day');
    if (shouldShowTutorial()) {
      setShowTutorial(true);
    }

    // Apply any already-present remote players from multiplayer bootstrap
    if (pendingJoinBootstrapRef.current) {
      const bs = pendingJoinBootstrapRef.current;
      pendingJoinBootstrapRef.current = null;
      if (bs.players3d.length > 0) {
        engine.applyRemotePlayers(bs.players3d);
      }
    }

    const syncInterval = window.setInterval(() => {
      if (!engineRef.current) return;
      const session = mpSessionRef.current;
      if (session) {
        session.syncPlayerPosition3D(engineRef.current.getPlayerNetState());
        if (session.isHost) {
          const cw = engineRef.current.getWorldClockAndWeather();
          session.syncHostClock3D(cw.day, cw.timeOfDay, cw.weather);
        }
      }
    }, 450);

    const autoSaveInterval = window.setInterval(() => {
      if (!roomCodeRef.current && engineRef.current) {
        const exported = engineRef.current.exportSavedWorldData();
        saveWorldData(exported);
      }
    }, 10000);

    return () => {
      window.clearInterval(syncInterval);
      window.clearInterval(autoSaveInterval);
      engine.dispose();
      engineRef.current = null;
    };
  }, [screen, sessionNonce, pushToast]);

  // Pointer Lock & Desktop Mouse Look / Mining / Placing
  useEffect(() => {
    if (screen !== 'PLAYING') return;

    const onPointerLockChange = () => {
      const locked = Boolean(document.pointerLockElement);
      setPointerLocked(locked);
      if (!locked) {
        engineRef.current?.setBreaking(false);
        engineRef.current?.setAttackHeld(false);
      }
    };

    const onMouseMove = (e: MouseEvent) => {
      if (!document.pointerLockElement || anyModalOpenRef.current) return;
      engineRef.current?.addLookDelta(e.movementX, e.movementY);
    };

    const onMouseDown = (e: MouseEvent) => {
      if (!document.pointerLockElement || anyModalOpenRef.current) return;
      if (e.button === 0) {
        engineRef.current?.primaryTapAction();
      } else if (e.button === 2) {
        engineRef.current?.secondaryUseOrPlaceAction();
      }
    };

    const onMouseUp = (e: MouseEvent) => {
      if (e.button === 0) {
        engineRef.current?.setBreaking(false);
        engineRef.current?.setAttackHeld(false);
      }
    };

    const onWheel = (e: WheelEvent) => {
      if (anyModalOpenRef.current || !engineRef.current) return;
      const dir = e.deltaY > 0 ? 1 : -1;
      setHud((cur) => {
        const nextIdx = (cur.selectedHotbar + dir + 9) % 9;
        engineRef.current?.selectHotbar(nextIdx);
        return cur;
      });
    };

    document.addEventListener('pointerlockchange', onPointerLockChange);
    window.addEventListener('mousemove', onMouseMove);
    window.addEventListener('mousedown', onMouseDown);
    window.addEventListener('mouseup', onMouseUp);
    window.addEventListener('wheel', onWheel, { passive: true });

    return () => {
      document.removeEventListener('pointerlockchange', onPointerLockChange);
      window.removeEventListener('mousemove', onMouseMove);
      window.removeEventListener('mousedown', onMouseDown);
      window.removeEventListener('mouseup', onMouseUp);
      window.removeEventListener('wheel', onWheel);
      if (document.pointerLockElement) {
        document.exitPointerLock?.();
      }
    };
  }, [screen]);

  // Keyboard Controls
  useEffect(() => {
    if (screen !== 'PLAYING') return;

    const syncMoveVector = () => {
      const keys = keysRef.current;
      let kx = 0;
      let kz = 0;
      if (keys.has('KeyD') || keys.has('ArrowRight')) kx += 1;
      if (keys.has('KeyA') || keys.has('ArrowLeft')) kx -= 1;
      if (keys.has('KeyW') || keys.has('ArrowUp')) kz += 1;
      if (keys.has('KeyS') || keys.has('ArrowDown')) kz -= 1;

      const jx = joyVecRef.current.x;
      const jz = joyVecRef.current.z;
      const mx = Math.abs(jx) > 0.08 ? jx : kx;
      const mz = Math.abs(jz) > 0.08 ? jz : kz;
      const crouch = keys.has('ShiftLeft') || keys.has('ShiftRight') || keys.has('KeyC') || mobileCrouchRef.current;
      const sprint =
        !crouch &&
        (keys.has('ControlLeft') ||
          keys.has('ControlRight') ||
          keys.has('KeyR') ||
          wSprintActiveRef.current ||
          mobileSprintRef.current ||
          Math.hypot(jx, jz) > 0.92);
      engineRef.current?.setMoveInput(mx, mz, sprint, crouch);
    };

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;

      if (e.code === 'Escape') {
        e.preventDefault();
        if (showWorkstation) setShowWorkstation(false);
        else if (showSettings) setShowSettings(false);
        else if (showMultiplayer) setShowMultiplayer(false);
        else setShowPause((v) => !v);
        return;
      }

      if (anyModalOpenRef.current) return;

      if (e.code === 'KeyW' && !e.repeat) {
        const now = performance.now();
        if (now - lastWTapMsRef.current <= 280) {
          wSprintActiveRef.current = true;
        }
        lastWTapMsRef.current = now;
      }

      keysRef.current.add(e.code);
      syncMoveVector();

      if (e.code === 'Space') {
        e.preventDefault();
        engineRef.current?.jump();
      } else if (e.code === 'KeyE') {
        e.preventDefault();
        engineRef.current?.secondaryUseOrPlaceAction();
      } else if (e.code === 'KeyF') {
        e.preventDefault();
        engineRef.current?.swapHotbarWithOffhand();
      } else if (e.code === 'KeyB' || e.code === 'KeyI' || e.code === 'Tab') {
        e.preventDefault();
        soundEngine.playUiClick();
        setWorkstationTab('inventory');
        setShowWorkstation(true);
      } else if (e.code === 'KeyV') {
        e.preventDefault();
        engineRef.current?.toggleCameraMode();
      } else if (e.code === 'KeyQ') {
        e.preventDefault();
        engineRef.current?.eatHeldItem();
      } else if (e.code === 'KeyT' && settingsRef.current.voice.pushToTalk) {
        voiceClientRef.current?.setPushToTalkActive(true);
      } else if (e.key >= '1' && e.key <= '9') {
        const idx = Number(e.key) - 1;
        soundEngine.playUiToggle();
        engineRef.current?.selectHotbar(idx);
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      keysRef.current.delete(e.code);
      if (e.code === 'KeyW') {
        wSprintActiveRef.current = false;
      }
      if (e.code === 'KeyT' && settingsRef.current.voice.pushToTalk) {
        voiceClientRef.current?.setPushToTalkActive(false);
      }
      syncMoveVector();
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, [screen, showWorkstation, showSettings, showMultiplayer]);

  // Multiplayer WebRTC Voice Chat Lifecycle
  useEffect(() => {
    if (screen !== 'PLAYING' || !roomCode || !user || !settings.voice.enabled) {
      if (voiceClientRef.current) {
        voiceClientRef.current.dispose();
        voiceClientRef.current = null;
      }
      setVoiceSnap(null);
      engineRef.current?.updateRemoteVoiceStates({});
      return;
    }

    const client = new VoiceChatClient(settingsRef.current.voice, (snap) => {
      setVoiceSnap(snap);
      engineRef.current?.updateRemoteVoiceStates(snap.peerBadges);
    });
    voiceClientRef.current = client;
    void client.connect(user, roomCode, settingsRef.current.playerName, settingsRef.current.voice);

    const onGestureUnlock = () => {
      void client.unlockAudioPlayback();
    };
    window.addEventListener('pointerdown', onGestureUnlock, { passive: true });

    return () => {
      window.removeEventListener('pointerdown', onGestureUnlock);
      client.dispose();
      if (voiceClientRef.current === client) {
        voiceClientRef.current = null;
      }
      engineRef.current?.updateRemoteVoiceStates({});
    };
  }, [screen, roomCode, user, settings.voice.enabled]);

  useEffect(() => {
    return () => {
      voiceClientRef.current?.dispose();
      void mpSessionRef.current?.leaveRoom();
    };
  }, []);

  const startMultiplayerSession = useCallback(
    (bootstrap: RoomBootstrapData, uid: string) => {
      const mpWorld = buildWorldDataFromRoom3D(bootstrap, settingsRef.current.skinId);
      activeWorldRef.current = mpWorld;
      setActiveWorld(mpWorld);
      setHud(buildSnapshotFromWorld(mpWorld));
      setChatMessages(bootstrap.chat);
      setRoomCode(bootstrap.roomCode);
      pendingJoinBootstrapRef.current = bootstrap;

      const session = new FirestoreRoomSession(
        bootstrap,
        uid,
        settingsRef.current.playerName,
        {
          is3d: true,
          onRoomClock3D: (day, timeOfDay, weather) => {
            if (mpSessionRef.current?.isHost) return;
            engineRef.current?.applyRemoteClock(day, timeOfDay, weather);
          },
          onPlayers3DChange: (players) => {
            engineRef.current?.applyRemotePlayers(players);
          },
          onBlockEdit: (x, y, z, blockId) => {
            engineRef.current?.applyRemoteBlockEdit(x, y, z, blockId);
          },
          onMinecartUpdate: (cart) => {
            engineRef.current?.applyRemoteMinecart(cart);
          },
          onChatMessages: (msgs) => {
            setChatMessages(msgs);
          },
        }
      );

      mpSessionRef.current = session;
      recordMultiplayerActivity();
      setShowMultiplayer(false);
      setShowPause(false);
      setSessionNonce((n) => n + 1);
      setScreen('PLAYING');
      pushToast(
        `Joined Room ${bootstrap.roomCode}! Assigned House Plot #${bootstrap.homeSlot + 1}.`,
        'good'
      );
    },
    [pushToast]
  );

  const handleHostWorld = async (isPublic: boolean, mode: GameMode) => {
    if (!user) throw new Error('Please sign in with Google first.');
    await leaveMultiplayerSession();
    const bootstrap = await createFirestoreRoom(
      user,
      settingsRef.current.playerName,
      isPublic,
      'survival',
      mode,
      settingsRef.current.skinId
    );
    startMultiplayerSession(bootstrap, user.uid);
  };

  const handleJoinWorld = async (code: string) => {
    if (!user) throw new Error('Please sign in with Google first.');
    const clean = normalizeRoomCode(code);
    const bootstrap = await joinFirestoreRoom(
      clean,
      user,
      settingsRef.current.playerName,
      settingsRef.current.skinId
    );
    await leaveMultiplayerSession();
    startMultiplayerSession(bootstrap, user.uid);
  };

  const handlePlayActiveWorld = async () => {
    await leaveMultiplayerSession();
    const saved = loadSavedWorldData(activeWorldRef.current.meta.id);
    const worldToRun = saved || ensureDefaultWorldExists(settingsRef.current.skinId);
    worldToRun.player.skinId = settingsRef.current.skinId;
    activeWorldRef.current = worldToRun;
    setActiveWorld(worldToRun);
    setHud(buildSnapshotFromWorld(worldToRun));
    setShowPause(false);
    setSessionNonce((n) => n + 1);
    setScreen('PLAYING');
  };

  const handleCreateWorld = async (opts: {
    name: string;
    seed?: number;
    mode: GameMode;
    difficulty: DifficultyMode;
    keepInventory: boolean;
    bonusChest?: boolean;
    openMultiplayer?: boolean;
  }) => {
    await leaveMultiplayerSession();
    const created = createNewWorldData({
      ...opts,
      skinId: settingsRef.current.skinId,
    });
    activeWorldRef.current = created;
    setActiveWorld(created);
    setHud(buildSnapshotFromWorld(created));
    refreshWorldsList();
    setShowWorlds(false);

    if (opts.openMultiplayer) {
      if (user) {
        try {
          const bootstrap = await createFirestoreRoom(
            user,
            settingsRef.current.playerName,
            false,
            'survival',
            opts.mode,
            settingsRef.current.skinId
          );
          startMultiplayerSession(bootstrap, user.uid);
          return;
        } catch {
          pushToast('World created locally. Open Multiplayer to invite friends.', 'warn');
        }
      } else {
        setShowMultiplayer(true);
      }
    }

    setSessionNonce((n) => n + 1);
    setScreen('PLAYING');
  };

  const handleEditWorld = (
    worldId: string,
    updates: Partial<Pick<WorldMeta, 'name' | 'difficulty' | 'keepInventory'>>
  ) => {
    const updated = updateSavedWorldMeta(worldId, updates);
    refreshWorldsList();
    if (updated && activeWorldRef.current.meta.id === worldId) {
      activeWorldRef.current = updated;
      setActiveWorld(updated);
    }
  };

  const handleLoadWorld = (worldId: string) => {
    const loaded = loadSavedWorldData(worldId);
    if (!loaded) return;
    void leaveMultiplayerSession();
    loaded.player.skinId = settingsRef.current.skinId;
    activeWorldRef.current = loaded;
    setActiveWorld(loaded);
    setHud(buildSnapshotFromWorld(loaded));
    setShowWorlds(false);
    setSessionNonce((n) => n + 1);
    setScreen('PLAYING');
  };

  const handleDeleteWorld = (worldId: string) => {
    deleteSavedWorldData(worldId);
    const nextList = listSavedWorlds();
    setWorldsList(nextList);
    if (activeWorldRef.current.meta.id === worldId) {
      const fallback = ensureDefaultWorldExists(settingsRef.current.skinId);
      activeWorldRef.current = fallback;
      setActiveWorld(fallback);
      refreshWorldsList();
    }
  };

  const handleSaveAndQuit = () => {
    saveSoloWorldNow();
    void leaveMultiplayerSession();
    setShowPause(false);
    setShowSettings(false);
    setShowWorkstation(false);
    soundEngine.setMusicMode('menu');
    setScreen('MENU');
  };

  const handleViewportClick = () => {
    if (screen !== 'PLAYING' || anyModalOpenRef.current) return;
    const isTouch =
      window.matchMedia('(pointer: coarse)').matches || navigator.maxTouchPoints > 0;
    if (isTouch) return;
    const canvas = viewportRef.current?.querySelector('canvas');
    if (canvas && document.pointerLockElement !== canvas) {
      try {
        canvas.requestPointerLock?.();
      } catch {
        // Ignore pointer lock rejection
      }
    }
  };

  // Memoized HUD callbacks so React.memo(GameHUD3D) avoids needless re-renders on unrelated UI changes
  const hudGetMiniMapSample = useCallback(
    (r?: number) => engineRef.current?.getMiniMapSample(r) || null,
    []
  );
  const hudAddMarker = useCallback(
    (name: string, x: number, z: number, color?: string) =>
      engineRef.current?.addMapMarker(name, x, z, color),
    []
  );
  const hudRemoveMarker = useCallback(
    (id: string) => engineRef.current?.removeMapMarker(id),
    []
  );
  const hudSendChat = useCallback((txt: string) => mpSessionRef.current?.sendChat(txt), []);
  const hudSelectHotbar = useCallback((idx: number) => engineRef.current?.selectHotbar(idx), []);
  const hudOpenPause = useCallback(() => setShowPause(true), []);
  const hudOpenInventory = useCallback(() => {
    setWorkstationTab('inventory');
    setShowWorkstation(true);
  }, []);
  const hudToggleCamera = useCallback(() => engineRef.current?.toggleCameraMode(), []);
  const hudZoomCamera = useCallback((delta: number) => engineRef.current?.adjustCameraZoom(delta), []);
  const hudRespawn = useCallback(() => engineRef.current?.respawnPlayer(), []);
  const hudJoystickMove = useCallback((dx: number, dz: number) => {
    joyVecRef.current = { x: dx, z: dz };
    const crouch = mobileCrouchRef.current;
    const sprint = !crouch && (mobileSprintRef.current || Math.hypot(dx, dz) > 0.92);
    engineRef.current?.setMoveInput(dx, dz, sprint, crouch);
  }, []);
  const hudToggleCrouch = useCallback(() => {
    mobileCrouchRef.current = !mobileCrouchRef.current;
    if (mobileCrouchRef.current) mobileSprintRef.current = false;
    const { x, z } = joyVecRef.current;
    engineRef.current?.setMoveInput(x, z, !mobileCrouchRef.current && mobileSprintRef.current, mobileCrouchRef.current);
  }, []);
  const hudToggleSprint = useCallback(() => {
    mobileSprintRef.current = !mobileSprintRef.current;
    if (mobileSprintRef.current) mobileCrouchRef.current = false;
    const { x, z } = joyVecRef.current;
    engineRef.current?.setMoveInput(x, z, mobileSprintRef.current, mobileCrouchRef.current);
  }, []);
  const hudLookDelta = useCallback(
    (dx: number, dy: number) => engineRef.current?.addLookDelta(dx, dy),
    []
  );
  const hudJump = useCallback(() => engineRef.current?.jump(), []);
  const hudAttackStart = useCallback(() => engineRef.current?.setAttackHeld(true), []);
  const hudAttackEnd = useCallback(() => engineRef.current?.setAttackHeld(false), []);
  const hudBreakStart = useCallback(() => {
    engineRef.current?.primaryTapAction();
    engineRef.current?.setBreaking(true);
  }, []);
  const hudBreakEnd = useCallback(() => engineRef.current?.setBreaking(false), []);
  const hudUseOrPlace = useCallback(() => engineRef.current?.secondaryUseOrPlaceAction(), []);
  const hudSwapOffhand = useCallback(() => engineRef.current?.swapHotbarWithOffhand(), []);
  const hudToggleMic = useCallback(
    () =>
      setSettings((s) => ({
        ...s,
        voice: { ...s.voice, micEnabled: !s.voice.micEnabled },
      })),
    []
  );
  const hudPushToTalkStart = useCallback(
    () => voiceClientRef.current?.setPushToTalkActive(true),
    []
  );
  const hudPushToTalkEnd = useCallback(
    () => voiceClientRef.current?.setPushToTalkActive(false),
    []
  );
  const hudToggleSpeaker = useCallback(
    () =>
      setSettings((s) => ({
        ...s,
        voice: { ...s.voice, speakerEnabled: !s.voice.speakerEnabled },
      })),
    []
  );
  const hudTogglePeerMute = useCallback(
    (uid: string) => voiceClientRef.current?.togglePeerMute(uid),
    []
  );
  const hudTogglePeerBlock = useCallback(
    (uid: string) => voiceClientRef.current?.togglePeerBlock(uid),
    []
  );
  const hudUnlockVoiceAudio = useCallback(
    () => void voiceClientRef.current?.unlockAudioPlayback(),
    []
  );
  const hudRetryVoice = useCallback(
    () => void voiceClientRef.current?.retryMicAndConnection(),
    []
  );
  const hudRequestMicPermission = useCallback(
    () =>
      void requestVoiceMicrophonePermission().then((r) => {
        if (r.granted) {
          void voiceClientRef.current?.retryMicAndConnection();
        } else if (r.error) {
          pushToast(r.error, 'warn');
        }
      }),
    [pushToast]
  );

  return (
    <div className="relative w-full h-full overflow-hidden bg-[#0b1016]">
      {screen === 'INTRO' && (
        <IntroScreen
          onDone={() => {
            if (!settingsRef.current.muted) {
              soundEngine.setMusicMode('menu');
            }
            setScreen('MENU');
            if (inviteCode) setShowMultiplayer(true);
          }}
        />
      )}

      {screen === 'MENU' && (
        <MainMenu
          settings={settings}
          activeWorld={activeWorld}
          dailyRewardReady={dailyRewardReady}
          onContinue={() => void handlePlayActiveWorld()}
          onNewGame={() => {
            refreshWorldsList();
            setWorldsTab('create');
            setShowWorlds(true);
          }}
          onOpenMultiplayer={() => setShowMultiplayer(true)}
          onOpenWorlds={() => {
            refreshWorldsList();
            setWorldsTab('worlds');
            setShowWorlds(true);
          }}
          onOpenCharacter={() => {
            refreshWorldsList();
            setWorldsTab('skins');
            setShowWorlds(true);
          }}
          onOpenTutorial={() => setShowTutorial(true)}
          onOpenSettings={() => setShowSettings(true)}
          onOpenAbout={() => setShowAbout(true)}
          onOpenRewards={() => setShowRewards(true)}
          onOpenAchievements={() => {
            refreshWorldsList();
            setShowAchievements(true);
          }}
          onOpenExit={() => setShowExitModal(true)}
          onToggleMute={() =>
            setSettings((s) => {
              const nextMuted = !s.muted;
              if (!nextMuted) {
                soundEngine.init();
                soundEngine.setMusicMode('menu');
              }
              return { ...s, muted: nextMuted };
            })
          }
        />
      )}

      {screen === 'PLAYING' && (
        <>
          <div
            ref={viewportRef}
            onClick={handleViewportClick}
            onContextMenu={(e) => e.preventDefault()}
            className="fixed inset-0 w-full h-full cursor-crosshair"
          />

          <GameHUD3D
            hud={hud}
            settings={settings}
            roomCode={roomCode}
            chatMessages={chatMessages}
            pointerLocked={pointerLocked}
            getMiniMapSample={hudGetMiniMapSample}
            onAddMarker={hudAddMarker}
            onRemoveMarker={hudRemoveMarker}
            onSendChat={hudSendChat}
            onSelectHotbar={hudSelectHotbar}
            onOpenPause={hudOpenPause}
            onOpenInventory={hudOpenInventory}
            onToggleCamera={hudToggleCamera}
            onZoomCamera={hudZoomCamera}
            onRespawn={hudRespawn}
            onQuit={handleSaveAndQuit}
            onJoystickMove={hudJoystickMove}
            onToggleCrouch={hudToggleCrouch}
            onToggleSprint={hudToggleSprint}
            onLookDelta={hudLookDelta}
            onJump={hudJump}
            onAttackStart={hudAttackStart}
            onAttackEnd={hudAttackEnd}
            onBreakStart={hudBreakStart}
            onBreakEnd={hudBreakEnd}
            onUseOrPlace={hudUseOrPlace}
            onSwapOffhand={hudSwapOffhand}
            voice={roomCode ? voiceSnap : null}
            onToggleMic={hudToggleMic}
            onPushToTalkStart={hudPushToTalkStart}
            onPushToTalkEnd={hudPushToTalkEnd}
            onToggleSpeaker={hudToggleSpeaker}
            onTogglePeerMute={hudTogglePeerMute}
            onTogglePeerBlock={hudTogglePeerBlock}
            onReportPeer={
              roomCode && user
                ? async (uid, name, reason) => {
                    await submitVoiceReport(roomCode, user, uid, name, reason);
                    pushToast(`Voice report submitted for ${name}.`, 'info');
                  }
                : undefined
            }
            onUnlockVoiceAudio={hudUnlockVoiceAudio}
            onRetryVoice={hudRetryVoice}
            onRequestMicPermission={hudRequestMicPermission}
          />

          {/* Compact Toasts */}
          <div className="fixed top-20 left-1/2 -translate-x-1/2 z-30 flex flex-col items-center gap-1.5 pointer-events-none">
            {toasts.map((t) => (
              <div
                key={t.id}
                className={`px-3.5 py-1.5 border text-xs font-medium shadow-lg ${
                  t.tone === 'warn'
                    ? 'bg-rose-950/92 border-rose-500 text-rose-100'
                    : t.tone === 'good'
                      ? 'bg-emerald-950/92 border-emerald-500 text-emerald-100'
                      : 'bg-[#10171d]/92 border-[#c4a46c]/50 text-[#fef3c7]'
                }`}
              >
                {t.text}
              </div>
            ))}
          </div>
        </>
      )}

      {showPause && screen === 'PLAYING' && (
        <PauseModal3D
          worldName={activeWorld.meta.name}
          roomCode={roomCode}
          onResume={() => setShowPause(false)}
          onOpenSettings={() => setShowSettings(true)}
          onReplayTutorial={() => {
            setShowPause(false);
            setShowTutorial(true);
          }}
          onSaveAndQuit={handleSaveAndQuit}
        />
      )}

      {showWorkstation && screen === 'PLAYING' && (
        <VoxelWorkstationModal
          initialTab={workstationTab}
          hud={hud}
          skinId={settings.skinId}
          character={settings.character}
          activeChest={activeChest}
          activeFurnace={activeFurnace}
          getItemCount={(id: ItemKey) => engineRef.current?.getItemCount(id) || 0}
          onSwapSlots={(fa, fi, ta, ti) => engineRef.current?.swapSlots(fa, fi, ta, ti)}
          onMergeRepairToolSlots={(aA, iA, aB, iB) =>
            engineRef.current?.mergeRepairToolSlots(aA, iA, aB, iB) || false
          }
          onRepairToolSlot={(area, idx) =>
            engineRef.current?.repairToolSlot(area, idx) || false
          }
          onEquipArmor={(area, idx) => engineRef.current?.equipArmorFromSlot(area, idx)}
          onUnequipArmorSlot={(slotKind) => engineRef.current?.unequipArmorSlot(slotKind)}
          onEquipOffhand={(area, idx) => engineRef.current?.equipOffhandFromSlot(area, idx)}
          onUnequipOffhand={() => engineRef.current?.unequipOffhand()}
          onDropSlot={(area, idx) => engineRef.current?.dropInventorySlot(area, idx)}
          onSplitSlot={(area, idx) => engineRef.current?.splitInventorySlot(area, idx)}
          onSortBackpack={() => engineRef.current?.sortBackpack()}
          onCraft={(recipe: CraftRecipe3D) => engineRef.current?.craftRecipe(recipe)}
          onTakeOneFromSlot={(area, idx) => engineRef.current?.takeOneFromSlot(area, idx) ?? null}
          onConsumeOneForGrid={(itemId) => engineRef.current?.consumeOneForGrid(itemId) ?? false}
          onReturnCraftItems={(items) => engineRef.current?.returnCraftItemsToInventory(items)}
          onClaimGridCraft={(item, qty, name) =>
            engineRef.current?.claimGridCraftOutput(item, qty, name)
          }
          onStoreInChest={(key, area, idx) => {
            const next = engineRef.current?.storeItemInChest(key, area, idx);
            if (next) setActiveChest(next);
          }}
          onTakeFromChest={(key, cIdx) => {
            const next = engineRef.current?.takeItemFromChest(key, cIdx);
            if (next) setActiveChest(next);
          }}
          onSwapOrMergeChest={(key, fromKind, fromIdx, toKind, toIdx) => {
            const next = engineRef.current?.swapOrMergeContainerSlots(
              key,
              fromKind,
              fromIdx,
              toKind,
              toIdx
            );
            if (next) setActiveChest(next);
          }}
          onSplitChestSlot={(key, kind, idx) => {
            const next = engineRef.current?.splitContainerSlot(key, kind, idx);
            if (next) setActiveChest(next);
          }}
          onSortChest={(key) => {
            const next = engineRef.current?.sortChest(key);
            if (next) setActiveChest(next);
          }}
          onLoadFurnace={(key, role, area, idx) => {
            const next = engineRef.current?.loadFurnaceFromSlot(key, role, area, idx);
            if (next) setActiveFurnace(next);
          }}
          onCollectFurnace={(key, role) => {
            const next = engineRef.current?.collectFurnaceSlot(key, role);
            if (next) setActiveFurnace(next);
          }}
          onRefreshFurnace={(key) => engineRef.current?.getFurnaceSnapshot(key) || null}
          onBuyItem={(id, qty) => engineRef.current?.buyShopItem(id, qty)}
          onSellItem={(id, qty) => engineRef.current?.sellShopItem(id, qty)}
          onClose={() => {
            setShowWorkstation(false);
            setActiveChest(null);
            setActiveFurnace(null);
          }}
        />
      )}

      {showMultiplayer && (
        <MultiplayerModal
          settings={settings}
          initialRoomCode={inviteCode}
          onHostWorld={handleHostWorld}
          onJoinWorld={handleJoinWorld}
          onClose={() => setShowMultiplayer(false)}
        />
      )}

      {showWorlds && (
        <WorldsModal
          worlds={worldsList}
          activeWorldId={activeWorld.meta.id}
          activeWorldCoins={activeWorld.player.coins}
          settings={settings}
          initialTab={worldsTab}
          onUpdateSettings={setSettings}
          onSelectSkin={(skin) => setSettings((s) => ({ ...s, skinId: skin }))}
          onLoadWorld={handleLoadWorld}
          onCreateWorld={(opts) => void handleCreateWorld(opts)}
          onEditWorld={handleEditWorld}
          onDeleteWorld={handleDeleteWorld}
          onReplayTutorial={() => {
            setShowWorlds(false);
            setShowTutorial(true);
          }}
          onClose={() => setShowWorlds(false)}
        />
      )}

      {showSettings && (
        <SettingsModal3D
          settings={settings}
          onChange={setSettings}
          voiceStatus={roomCode ? voiceSnap : null}
          performanceStats={
            screen === 'PLAYING' ? engineRef.current?.getPerformanceStats() || null : null
          }
          onRetryVoice={() => void voiceClientRef.current?.retryMicAndConnection()}
          onReplayTutorial={() => {
            setShowSettings(false);
            setShowTutorial(true);
          }}
          onClose={() => setShowSettings(false)}
        />
      )}

      {showAbout && (
        <AboutModal
          onReplayTutorial={() => setShowTutorial(true)}
          onClose={() => setShowAbout(false)}
        />
      )}

      {showRewards && (
        <RewardsModal
          activeWorldName={activeWorld.meta.name}
          activeWorldCoins={activeWorld.player.coins}
          onClaimReward={() => {
            const latest = loadSavedWorldData(activeWorld.meta.id) || activeWorld;
            const res = claimDailyRewardIntoWorld(latest);
            if (!res) return null;
            activeWorldRef.current = res.updatedWorld;
            setActiveWorld(res.updatedWorld);
            setHud(buildSnapshotFromWorld(res.updatedWorld));
            setDailyRewardReady(canClaimDailyReward(res.nextState));
            refreshWorldsList();
            return { coins: res.reward.coins, title: res.reward.title };
          }}
          onClose={() => setShowRewards(false)}
        />
      )}

      {showAchievements && (
        <AchievementsModal
          achievements={computeAchievements({
            worldsList,
            activeWorld,
            hasGoogleAccount: Boolean(user),
          })}
          onClose={() => setShowAchievements(false)}
        />
      )}

      {showExitModal && (
        <ExitConfirmModal
          hasGoogleUser={Boolean(user)}
          googleName={user?.displayName || user?.email}
          muted={settings.muted}
          onReturnToIntro={() => {
            setShowExitModal(false);
            setScreen('INTRO');
          }}
          onSignOutGoogle={() => {
            void signOutGoogle();
            setShowExitModal(false);
          }}
          onMuteAndStay={() => {
            setSettings((s) => ({ ...s, muted: true }));
            setShowExitModal(false);
          }}
          onClose={() => setShowExitModal(false)}
        />
      )}

      {showTutorial && <TutorialOverlay3D onClose={() => setShowTutorial(false)} />}

      <OfflineIndicator />
    </div>
  );
}
