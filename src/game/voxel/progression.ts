import { ITEMS3D } from './blocks';
import { InventorySlot, ItemKey, SavedWorldData, WorldMeta } from './types3d';
import { saveWorldData } from './worlds';

const DAILY_REWARD_KEY = 'sushll_3d_daily_rewards_v1';
const EXTRA_PROGRESS_KEY = 'sushll_3d_progress_meta_v1';

export interface DailyRewardTier {
  day: number;
  title: string;
  coins: number;
  items: { itemId: ItemKey; count: number }[];
}

export const DAILY_REWARD_SCHEDULE: DailyRewardTier[] = [
  {
    day: 1,
    title: 'Settler Ration',
    coins: 75,
    items: [{ itemId: 'bread', count: 6 }],
  },
  {
    day: 2,
    title: 'Miner Torch Kit',
    coins: 110,
    items: [
      { itemId: 'iron_ingot', count: 4 },
      { itemId: 'torch', count: 12 },
    ],
  },
  {
    day: 3,
    title: 'Builder Lumber',
    coins: 150,
    items: [
      { itemId: 'oak_planks', count: 16 },
      { itemId: 'cooked_beef', count: 6 },
    ],
  },
  {
    day: 4,
    title: 'Golden Harvest',
    coins: 200,
    items: [
      { itemId: 'gold_ingot', count: 2 },
      { itemId: 'carrot_seeds', count: 12 },
    ],
  },
  {
    day: 5,
    title: 'Railway Express',
    coins: 260,
    items: [
      { itemId: 'diamond', count: 2 },
      { itemId: 'minecart', count: 1 },
    ],
  },
  {
    day: 6,
    title: 'Masonry Crate',
    coins: 340,
    items: [
      { itemId: 'iron_ingot', count: 8 },
      { itemId: 'bricks', count: 16 },
    ],
  },
  {
    day: 7,
    title: 'Bastion Grand Chest',
    coins: 500,
    items: [
      { itemId: 'crystal_shard', count: 2 },
      { itemId: 'diamond', count: 3 },
    ],
  },
];

export interface DailyRewardState {
  lastClaimAt: number | null;
  streak: number;
  totalClaims: number;
}

export interface ProgressMeta {
  mpSessionsJoined: number;
}

export function loadDailyRewardState(): DailyRewardState {
  try {
    const raw = localStorage.getItem(DAILY_REWARD_KEY);
    if (!raw) return { lastClaimAt: null, streak: 0, totalClaims: 0 };
    const parsed = JSON.parse(raw);
    return {
      lastClaimAt: typeof parsed.lastClaimAt === 'number' ? parsed.lastClaimAt : null,
      streak: typeof parsed.streak === 'number' ? parsed.streak : 0,
      totalClaims: typeof parsed.totalClaims === 'number' ? parsed.totalClaims : 0,
    };
  } catch {
    return { lastClaimAt: null, streak: 0, totalClaims: 0 };
  }
}

function saveDailyRewardState(state: DailyRewardState) {
  try {
    localStorage.setItem(DAILY_REWARD_KEY, JSON.stringify(state));
  } catch {
    // ignore storage quota errors
  }
}

export function loadProgressMeta(): ProgressMeta {
  try {
    const raw = localStorage.getItem(EXTRA_PROGRESS_KEY);
    if (!raw) return { mpSessionsJoined: 0 };
    const parsed = JSON.parse(raw);
    return {
      mpSessionsJoined: typeof parsed.mpSessionsJoined === 'number' ? parsed.mpSessionsJoined : 0,
    };
  } catch {
    return { mpSessionsJoined: 0 };
  }
}

export function recordMultiplayerActivity() {
  const cur = loadProgressMeta();
  try {
    localStorage.setItem(
      EXTRA_PROGRESS_KEY,
      JSON.stringify({ ...cur, mpSessionsJoined: cur.mpSessionsJoined + 1 })
    );
  } catch {
    // ignore
  }
}

export function canClaimDailyReward(state: DailyRewardState, now = Date.now()): boolean {
  if (!state.lastClaimAt) return true;
  const lastDate = new Date(state.lastClaimAt).toDateString();
  const todayDate = new Date(now).toDateString();
  return lastDate !== todayDate;
}

export function getNextDailyRewardIndex(state: DailyRewardState, now = Date.now()): number {
  if (!state.lastClaimAt) return 0;
  const elapsedHours = (now - state.lastClaimAt) / (1000 * 60 * 60);
  if (elapsedHours > 52) return 0;
  return state.streak % DAILY_REWARD_SCHEDULE.length;
}

function giveItemToSavedWorld(world: SavedWorldData, itemId: ItemKey, count: number) {
  let remaining = count;
  const def = ITEMS3D[itemId];
  const maxStack = def?.stackSize || 64;

  const tryFill = (arr: (InventorySlot | null)[]) => {
    for (let i = 0; i < arr.length && remaining > 0; i++) {
      const s = arr[i];
      if (s && s.itemId === itemId && maxStack > 1 && s.count < maxStack) {
        const add = Math.min(remaining, maxStack - s.count);
        s.count += add;
        remaining -= add;
      }
    }
    for (let i = 0; i < arr.length && remaining > 0; i++) {
      if (!arr[i]) {
        const add = Math.min(remaining, maxStack);
        arr[i] = { itemId, count: add };
        remaining -= add;
      }
    }
  };

  tryFill(world.player.hotbar);
  if (remaining > 0) tryFill(world.player.backpack);
}

export function claimDailyRewardIntoWorld(world: SavedWorldData): {
  reward: DailyRewardTier;
  updatedWorld: SavedWorldData;
  nextState: DailyRewardState;
} | null {
  const now = Date.now();
  const state = loadDailyRewardState();
  if (!canClaimDailyReward(state, now)) return null;

  const idx = getNextDailyRewardIndex(state, now);
  const reward = DAILY_REWARD_SCHEDULE[idx];

  const cloned: SavedWorldData = {
    ...world,
    meta: { ...world.meta },
    player: {
      ...world.player,
      coins: world.player.coins + reward.coins,
      hotbar: world.player.hotbar.map((s) => (s ? { ...s } : null)),
      backpack: world.player.backpack.map((s) => (s ? { ...s } : null)),
    },
  };

  for (const item of reward.items) {
    giveItemToSavedWorld(cloned, item.itemId, item.count);
  }
  saveWorldData(cloned);

  const nextStreak = idx + 1;
  const nextState: DailyRewardState = {
    lastClaimAt: now,
    streak: nextStreak,
    totalClaims: state.totalClaims + 1,
  };
  saveDailyRewardState(nextState);

  return { reward, updatedWorld: cloned, nextState };
}

export interface AchievementItem {
  id: string;
  title: string;
  description: string;
  progressLabel: string;
  unlocked: boolean;
  progressPct: number;
  rewardHint: string;
}

export function computeAchievements(opts: {
  worldsList: WorldMeta[];
  activeWorld: SavedWorldData;
  hasGoogleAccount: boolean;
}): AchievementItem[] {
  const { worldsList, activeWorld, hasGoogleAccount } = opts;
  const dailyState = loadDailyRewardState();
  const extraMeta = loadProgressMeta();

  const maxDay = Math.max(
    activeWorld.meta.day,
    ...worldsList.map((w) => w.day || 1)
  );
  const totalBlockEdits = Object.keys(activeWorld.blockEdits || {}).length;
  const allSlots = [...activeWorld.player.hotbar, ...activeWorld.player.backpack];
  const hasRareGem = allSlots.some(
    (s) =>
      s &&
      (s.itemId === 'diamond' ||
        s.itemId === 'crystal_shard' ||
        s.itemId === 'diamond_sword' ||
        s.itemId === 'diamond_pickaxe' ||
        s.itemId === 'crystal_pickaxe' ||
        s.itemId === 'crystal_sword')
  );
  const hasArmorEquipped =
    activeWorld.player.armor > 0 ||
    Boolean(activeWorld.player.equippedArmor) ||
    Object.values(activeWorld.player.armorSlots || {}).some(Boolean);

  return [
    {
      id: 'founder',
      title: 'Bastion Founder',
      description: 'Establish your first saved voxel village world.',
      progressLabel: `${Math.max(1, worldsList.length)} / 1 World`,
      unlocked: worldsList.length >= 1,
      progressPct: worldsList.length >= 1 ? 100 : 0,
      rewardHint: 'Village Starter Seal',
    },
    {
      id: 'sunrise',
      title: 'Dawn Survivor',
      description: 'Survive through the night into Day 2 or beyond.',
      progressLabel: `Day ${maxDay} / 2`,
      unlocked: maxDay >= 2,
      progressPct: Math.min(100, Math.round((maxDay / 2) * 100)),
      rewardHint: 'Sunrise Emblem',
    },
    {
      id: 'merchant',
      title: 'Village Merchant',
      description: 'Accumulate 200+ Village Gold Coins in your active world.',
      progressLabel: `${activeWorld.player.coins} / 200c`,
      unlocked: activeWorld.player.coins >= 200,
      progressPct: Math.min(100, Math.round((activeWorld.player.coins / 200) * 100)),
      rewardHint: 'Golden Ledger',
    },
    {
      id: 'architect',
      title: 'Master Builder',
      description: 'Mine or place at least 25 voxel blocks in your frontier.',
      progressLabel: `${Math.min(25, totalBlockEdits)} / 25 Blocks`,
      unlocked: totalBlockEdits >= 25,
      progressPct: Math.min(100, Math.round((totalBlockEdits / 25) * 100)),
      rewardHint: 'Mason Badge',
    },
    {
      id: 'defender',
      title: 'Ironclad Bastion',
      description: 'Craft or equip protective armor for your explorer.',
      progressLabel: hasArmorEquipped ? '1 / 1 Equipped' : '0 / 1 Equipped',
      unlocked: hasArmorEquipped,
      progressPct: hasArmorEquipped ? 100 : 0,
      rewardHint: 'Shield Crest',
    },
    {
      id: 'gem_seeker',
      title: 'Crystal & Diamond Miner',
      description: 'Obtain a Diamond or Crystal Shard in your inventory.',
      progressLabel: hasRareGem ? 'Acquired' : 'Not yet found',
      unlocked: hasRareGem,
      progressPct: hasRareGem ? 100 : 0,
      rewardHint: 'Azure Prism',
    },
    {
      id: 'patron',
      title: 'Daily Crate Collector',
      description: 'Claim a Daily Supply Crate from the Rewards menu.',
      progressLabel: `${dailyState.totalClaims} / 1 Claimed`,
      unlocked: dailyState.totalClaims >= 1,
      progressPct: dailyState.totalClaims >= 1 ? 100 : 0,
      rewardHint: '7-Day Streak Ready',
    },
    {
      id: 'coop',
      title: 'Multiplayer Pioneer',
      description: 'Sign in with Google or host/join a co-op village room.',
      progressLabel:
        hasGoogleAccount || extraMeta.mpSessionsJoined > 0 ? 'Connected' : 'Ready to connect',
      unlocked: hasGoogleAccount || extraMeta.mpSessionsJoined > 0,
      progressPct: hasGoogleAccount || extraMeta.mpSessionsJoined > 0 ? 100 : 0,
      rewardHint: 'Co-Op Banner',
    },
  ];
}
