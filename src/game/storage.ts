import {
  CAR_CATALOG,
  NITRO_FX_KITS,
  PAINT_FINISHES,
  RIM_FINISHES,
  UNDERGLOW_KITS,
  type CarBodyId,
  type GarageSave,
  type LeaderboardEntry,
} from './types';

const SAVE_KEY = 'car_racer_3d_garage_v1';
const LEGACY_HS_KEY = 'overdrive_highscore';

const DEFAULT_SAVE: GarageSave = {
  coins: 25,
  highScore: 0,
  bestDistance: 0,
  playerName: 'Driver',
  ownedCars: ['strada'],
  equippedCar: 'strada',
  ownedPaints: ['pearl', 'racing-red'],
  equippedPaint: 'pearl',
  ownedGlows: ['none', 'ice-cyan'],
  equippedGlow: 'ice-cyan',
  ownedRims: ['alloy'],
  equippedRim: 'alloy',
  ownedFlames: ['cyan-flame'],
  equippedFlame: 'cyan-flame',
  tuning: {
    engine: 0,
    nitro: 0,
    magnet: 0,
    economy: 0,
    handling: 0,
    brakes: 0,
    slipstream: 0,
    armor: 0,
  },
  completedMissions: [],
  unlockedAchievements: [],
  lastDailyClaim: '',
  dailyStreak: 0,
  lastFreeSpinDate: '',
  bonusSpins: 1, // Welcome free spin for first-time players!
  spinsUsed: 0,
  nextRunFreeShield: false,
  lifetimeCoins: 0,
  lifetimeDistance: 0,
  lifetimeNearMisses: 0,
  lifetimeDrafts: 0,
  lifetimeJumps: 0,
  maxSpeedEver: 0,
  leaderboard: [],
  totalRuns: 0,
};

export function loadGarageSave(): GarageSave {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) {
      const legacyHs = Number(localStorage.getItem(LEGACY_HS_KEY) || '0') || 0;
      return { ...DEFAULT_SAVE, highScore: legacyHs };
    }
    const parsed = JSON.parse(raw) as Partial<GarageSave>;
    const validCars = new Set(CAR_CATALOG.map((c) => c.id));
    const validPaints = new Set(PAINT_FINISHES.map((p) => p.id));
    const validGlows = new Set(UNDERGLOW_KITS.map((g) => g.id));
    const validRims = new Set(RIM_FINISHES.map((r) => r.id));
    const validFlames = new Set(NITRO_FX_KITS.map((f) => f.id));

    const ownedCars: CarBodyId[] = Array.isArray(parsed.ownedCars)
      ? parsed.ownedCars.filter((id): id is CarBodyId => validCars.has(id as CarBodyId))
      : ['strada'];
    if (!ownedCars.includes('strada')) ownedCars.unshift('strada');

    const equippedCar: CarBodyId = ownedCars.includes(parsed.equippedCar as CarBodyId)
      ? (parsed.equippedCar as CarBodyId)
      : 'strada';

    const ownedPaints: string[] = Array.isArray(parsed.ownedPaints)
      ? parsed.ownedPaints.filter((id): id is string => validPaints.has(id))
      : ['pearl', 'racing-red'];
    if (!ownedPaints.includes('pearl')) ownedPaints.unshift('pearl');

    const equippedPaint = ownedPaints.includes(String(parsed.equippedPaint))
      ? String(parsed.equippedPaint)
      : 'pearl';

    const ownedGlows: string[] = Array.isArray(parsed.ownedGlows)
      ? parsed.ownedGlows.filter((id): id is string => validGlows.has(id))
      : ['none', 'ice-cyan'];
    if (!ownedGlows.includes('none')) ownedGlows.unshift('none');
    if (!ownedGlows.includes('ice-cyan')) ownedGlows.push('ice-cyan');

    const equippedGlow = ownedGlows.includes(String(parsed.equippedGlow))
      ? String(parsed.equippedGlow)
      : 'ice-cyan';

    const ownedRims: string[] = Array.isArray(parsed.ownedRims)
      ? parsed.ownedRims.filter((id): id is string => validRims.has(id))
      : ['alloy'];
    if (!ownedRims.includes('alloy')) ownedRims.unshift('alloy');

    const equippedRim = ownedRims.includes(String(parsed.equippedRim))
      ? String(parsed.equippedRim)
      : 'alloy';

    const ownedFlames: string[] = Array.isArray(parsed.ownedFlames)
      ? parsed.ownedFlames.filter((id): id is string => validFlames.has(id))
      : ['cyan-flame'];
    if (!ownedFlames.includes('cyan-flame')) ownedFlames.unshift('cyan-flame');

    const equippedFlame = ownedFlames.includes(String(parsed.equippedFlame))
      ? String(parsed.equippedFlame)
      : 'cyan-flame';

    const clampLvl = (n: unknown) => Math.max(0, Math.min(8, Math.floor(Number(n) || 0)));

    const leaderboard: LeaderboardEntry[] = Array.isArray(parsed.leaderboard)
      ? parsed.leaderboard
          .filter((e): e is LeaderboardEntry => Boolean(e && typeof e.score === 'number' && typeof e.driver === 'string'))
          .sort((a, b) => b.score - a.score)
          .slice(0, 100)
      : [];

    const playerName =
      typeof parsed.playerName === 'string' && parsed.playerName.trim()
        ? parsed.playerName.trim().slice(0, 20)
        : 'Driver';

    return {
      coins: Math.max(0, Math.floor(Number(parsed.coins) || 0)),
      highScore: Math.max(0, Math.floor(Number(parsed.highScore) || 0)),
      bestDistance: Math.max(0, Math.floor(Number(parsed.bestDistance) || 0)),
      playerName,
      ownedCars,
      equippedCar,
      ownedPaints,
      equippedPaint,
      ownedGlows,
      equippedGlow,
      ownedRims,
      equippedRim,
      ownedFlames,
      equippedFlame,
      tuning: {
        engine: clampLvl(parsed.tuning?.engine),
        nitro: clampLvl(parsed.tuning?.nitro),
        magnet: clampLvl(parsed.tuning?.magnet),
        economy: clampLvl(parsed.tuning?.economy),
        handling: clampLvl(parsed.tuning?.handling),
        brakes: clampLvl(parsed.tuning?.brakes),
        slipstream: clampLvl(parsed.tuning?.slipstream),
        armor: clampLvl(parsed.tuning?.armor),
      },
      completedMissions: Array.isArray(parsed.completedMissions)
        ? parsed.completedMissions.filter((m): m is string => typeof m === 'string')
        : [],
      unlockedAchievements: Array.isArray(parsed.unlockedAchievements)
        ? parsed.unlockedAchievements.filter((a): a is string => typeof a === 'string')
        : [],
      lastDailyClaim: typeof parsed.lastDailyClaim === 'string' ? parsed.lastDailyClaim : '',
      dailyStreak: Math.max(0, Math.min(7, Math.floor(Number(parsed.dailyStreak) || 0))),
      lastFreeSpinDate: typeof parsed.lastFreeSpinDate === 'string' ? parsed.lastFreeSpinDate : '',
      bonusSpins: Math.max(0, Math.floor(Number(parsed.bonusSpins) || 0)),
      spinsUsed: Math.max(0, Math.floor(Number(parsed.spinsUsed) || 0)),
      nextRunFreeShield: Boolean(parsed.nextRunFreeShield),
      lifetimeCoins: Math.max(0, Math.floor(Number(parsed.lifetimeCoins) || 0)),
      lifetimeDistance: Math.max(0, Math.floor(Number(parsed.lifetimeDistance) || 0)),
      lifetimeNearMisses: Math.max(0, Math.floor(Number(parsed.lifetimeNearMisses) || 0)),
      lifetimeDrafts: Math.max(0, Math.floor(Number(parsed.lifetimeDrafts) || 0)),
      lifetimeJumps: Math.max(0, Math.floor(Number(parsed.lifetimeJumps) || 0)),
      maxSpeedEver: Math.max(0, Math.floor(Number(parsed.maxSpeedEver) || 0)),
      leaderboard,
      totalRuns: Math.max(0, Math.floor(Number(parsed.totalRuns) || 0)),
    };
  } catch {
    return { ...DEFAULT_SAVE };
  }
}

export function persistGarageSave(save: GarageSave): void {
  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify(save));
  } catch {
    // ignore storage errors
  }
}

export function getTodayKey(): string {
  return new Date().toISOString().slice(0, 10);
}

export function getYesterdayKey(): string {
  const d = new Date(Date.now() - 86_400_000);
  return d.toISOString().slice(0, 10);
}
