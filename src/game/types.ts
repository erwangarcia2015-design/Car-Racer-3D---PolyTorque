export type WeatherType = 'clear' | 'rain' | 'snow' | 'dust' | 'fog';
export type SceneryStyle = 'city' | 'canyon' | 'coast' | 'alpine' | 'industrial';
export type PowerUpType = 'shield' | 'magnet' | 'slowmo';
export type GamePhase = 'menu' | 'shop' | 'playing' | 'paused' | 'crashed';
export type GameMode = 'endless' | 'time_attack' | 'zen';
export type CameraMode = 'chase' | 'low' | 'high';

export type CarBodyId =
  | 'strada'
  | 'hatch'
  | 'muscle'
  | 'nova_ev'
  | 'drift'
  | 'interceptor'
  | 'formula'
  | 'titan'
  | 'gt'
  | 'hyperion'
  | 'apex_zero'
  | 'zenith_proto';

export interface CarSpec {
  id: CarBodyId;
  name: string;
  classTag: string;
  tagline: string;
  price: number;
  speedBonus: number; // additive world speed
  handlingMult: number; // lane snap multiplier
  nitroMult: number; // nitro capacity/recharge multiplier
  coinMult: number; // coin bonus multiplier
  startsWithShield: boolean;
  stats: {
    speed: number; // 1..10
    handling: number; // 1..10
    nitro: number; // 1..10
    armor: number; // 1..10
  };
}

export interface PaintFinish {
  id: string;
  name: string;
  finishType: 'Pearl' | 'Gloss' | 'Metallic' | 'Satin' | 'Matte' | 'Candy' | 'Chrome';
  hex: string;
  metalness: number;
  roughness: number;
  price: number;
}

export interface UnderglowKit {
  id: string;
  name: string;
  hex: string;
  hex2?: string;
  price: number;
  isChroma?: boolean;
  animMode?: 'chroma' | 'pulse' | 'dual';
}

export interface RimFinish {
  id: string;
  name: string;
  finishType: 'Alloy' | 'Forged' | 'Anodized' | 'Chrome' | 'Gold';
  hex: string;
  metalness: number;
  roughness: number;
  price: number;
}

export interface NitroFxKit {
  id: string;
  name: string;
  hex: string;
  price: number;
}

export interface WheelPrize {
  id: string;
  label: string;
  shortLabel: string;
  color: string;
  type: 'coins' | 'spin' | 'shield';
  amount: number;
}

export interface AchievementDef {
  id: string;
  title: string;
  description: string;
  rewardCoins: number;
  target?: number;
}

export type TuningKey =
  | 'engine'
  | 'nitro'
  | 'magnet'
  | 'economy'
  | 'handling'
  | 'brakes'
  | 'slipstream'
  | 'armor';

export interface TuningMeta {
  key: TuningKey;
  label: string;
  effectLabel: string;
  basePrice: number;
  priceStep: number;
  maxLevel: number;
}

export interface MissionDef {
  id: string;
  title: string;
  rewardCoins: number;
  target: number;
  metric: 'coins' | 'nearMisses' | 'distance' | 'boostPads' | 'jumps';
}

export interface LeaderboardEntry {
  id: string;
  driver: string;
  carName: string;
  themeName: string;
  mode?: GameMode;
  score: number;
  distance: number;
  topSpeedKmh: number;
  date: string;
}

export interface GarageSave {
  coins: number;
  highScore: number;
  bestDistance: number;
  playerName: string;
  ownedCars: CarBodyId[];
  equippedCar: CarBodyId;
  ownedPaints: string[];
  equippedPaint: string;
  ownedGlows: string[];
  equippedGlow: string;
  ownedRims: string[];
  equippedRim: string;
  ownedFlames: string[];
  equippedFlame: string;
  tuning: Record<TuningKey, number>; // 0..8
  completedMissions: string[];
  unlockedAchievements: string[];
  lastDailyClaim: string; // YYYY-MM-DD
  dailyStreak: number;
  lastFreeSpinDate: string; // YYYY-MM-DD
  bonusSpins: number;
  spinsUsed: number;
  nextRunFreeShield: boolean;
  lifetimeCoins: number;
  lifetimeDistance: number;
  lifetimeNearMisses: number;
  lifetimeDrafts: number;
  lifetimeJumps: number;
  maxSpeedEver: number;
  leaderboard: LeaderboardEntry[];
  totalRuns: number;
}

export type UpgradeEffectType =
  | 'magnet_boost'
  | 'nitro_capacity'
  | 'start_shield'
  | 'coin_value'
  | 'slowmo_duration'
  | 'handling'
  | 'score_bonus';

export interface BiomeTheme {
  id: string;
  name: string;
  skyColor: string;
  horizonColor: string;
  fogColor: string;
  roadColor: string;
  shoulderColor: string;
  laneLineColor: string;
  accentColor: string;
  sunColor: string;
  groundColor: string;
  weather: WeatherType;
  sceneryStyle: SceneryStyle;
  trafficDensity: number;
  obstacleLabels: [string, string, string];
  vibeNote: string;
  isCustom?: boolean;
}

export interface UpgradeCard {
  id: string;
  name: string;
  effectType: UpgradeEffectType;
  statLine: string;
  description: string;
  magnitude: number;
}

export interface CrashReport {
  claimNumber: string;
  adjusterName: string;
  verdict: 'DENIED' | 'PARTIAL' | 'APPROVED' | 'UNDER REVIEW';
  faultPercentage: number;
  payoutEstimate: string;
  summary: string;
  isAiGenerated: boolean;
}

export interface RunStats {
  mode: GameMode;
  distance: number;
  score: number;
  topSpeedKmh: number;
  nearMisses: number;
  coins: number;
  coinsEarnedBank: number;
  missionBonusCoins: number;
  achievementBonusCoins: number;
  completedMissionTitles: string[];
  unlockedAchievementTitles: string[];
  boostPadsHit: number;
  jumpsCleared: number;
  draftsCompleted: number;
  maxCombo: number;
  causeOfCrash: string;
  themeName: string;
  durationSec: number;
}

export interface HudSnapshot {
  phase: GamePhase;
  mode: GameMode;
  timeRemaining: number; // seconds for time_attack
  score: number;
  highScore: number;
  distance: number;
  speedKmh: number;
  nitro: number; // 0..100
  isBoosting: boolean;
  isBraking: boolean;
  isAirborne: boolean;
  isFever: boolean;
  isDrafting: boolean;
  draftProgress: number; // 0..1
  combo: number; // 1, 2, 4, 8
  comboTimer: number; // 0..1
  nearMisses: number;
  coins: number;
  bankCoins: number;
  boostPadsHit: number;
  jumpsCleared: number;
  shieldActive: boolean;
  magnetTimer: number;
  slowMoTimer: number;
  cameraMode: CameraMode;
  milestoneStage: number;
  activeUpgradeName: string | null;
}

export interface FloatingCallout {
  id: number;
  text: string;
  accent: string;
}

export const CAR_CATALOG: CarSpec[] = [
  {
    id: 'strada',
    name: 'Strada GT',
    classTag: 'Street',
    tagline: 'Balanced street coupe built for smooth weaving.',
    price: 0,
    speedBonus: 0,
    handlingMult: 1.0,
    nitroMult: 1.0,
    coinMult: 1.0,
    startsWithShield: false,
    stats: { speed: 5, handling: 6, nitro: 5, armor: 4 },
  },
  {
    id: 'hatch',
    name: 'Kuro Hatch',
    classTag: 'Tuner',
    tagline: 'Nimble widebody rally hatch built for tight gaps.',
    price: 450,
    speedBonus: 2.0,
    handlingMult: 1.12,
    nitroMult: 1.06,
    coinMult: 1.04,
    startsWithShield: false,
    stats: { speed: 6, handling: 8, nitro: 6, armor: 5 },
  },
  {
    id: 'muscle',
    name: 'Viper Muscle',
    classTag: 'Muscle',
    tagline: 'Supercharged widebody with roaring nitro punch.',
    price: 1250,
    speedBonus: 3.5,
    handlingMult: 0.98,
    nitroMult: 1.28,
    coinMult: 1.08,
    startsWithShield: false,
    stats: { speed: 7, handling: 5, nitro: 8, armor: 7 },
  },
  {
    id: 'nova_ev',
    name: 'Nova EV',
    classTag: 'Electric',
    tagline: 'Instant-torque electric wedge with silent razor speed.',
    price: 1950,
    speedBonus: 4.2,
    handlingMult: 1.2,
    nitroMult: 1.32,
    coinMult: 1.1,
    startsWithShield: false,
    stats: { speed: 8, handling: 8, nitro: 8, armor: 6 },
  },
  {
    id: 'drift',
    name: 'Ronin Drift',
    classTag: 'Drift',
    tagline: 'Low-slung coupe with razor snap and swan-neck wing.',
    price: 2600,
    speedBonus: 4.8,
    handlingMult: 1.24,
    nitroMult: 1.18,
    coinMult: 1.12,
    startsWithShield: false,
    stats: { speed: 7, handling: 9, nitro: 7, armor: 5 },
  },
  {
    id: 'interceptor',
    name: 'Aegis Interceptor',
    classTag: 'Pursuit',
    tagline: 'Reinforced patrol cruiser armed with push bumper.',
    price: 4800,
    speedBonus: 5.8,
    handlingMult: 1.08,
    nitroMult: 1.25,
    coinMult: 1.16,
    startsWithShield: false,
    stats: { speed: 8, handling: 7, nitro: 8, armor: 9 },
  },
  {
    id: 'formula',
    name: 'Apex Formula',
    classTag: 'Track',
    tagline: 'Open-wheel track weapon with instant lane snap.',
    price: 8500,
    speedBonus: 7.2,
    handlingMult: 1.36,
    nitroMult: 1.22,
    coinMult: 1.2,
    startsWithShield: false,
    stats: { speed: 9, handling: 10, nitro: 8, armor: 4 },
  },
  {
    id: 'titan',
    name: 'Titan Hauler',
    classTag: 'Heavy',
    tagline: 'Armored rig that launches with a free shield.',
    price: 14000,
    speedBonus: 5.2,
    handlingMult: 0.94,
    nitroMult: 1.28,
    coinMult: 1.24,
    startsWithShield: true,
    stats: { speed: 7, handling: 6, nitro: 8, armor: 10 },
  },
  {
    id: 'gt',
    name: 'Valkyrie LM',
    classTag: 'Le Mans',
    tagline: 'Endurance prototype with dorsal fin and aero grip.',
    price: 22500,
    speedBonus: 8.5,
    handlingMult: 1.32,
    nitroMult: 1.35,
    coinMult: 1.28,
    startsWithShield: false,
    stats: { speed: 9, handling: 9, nitro: 9, armor: 7 },
  },
  {
    id: 'hyperion',
    name: 'Hyperion X',
    classTag: 'Hypercar',
    tagline: 'Twin-fin hypercar engineered for maximum overdrive.',
    price: 38000,
    speedBonus: 9.8,
    handlingMult: 1.34,
    nitroMult: 1.44,
    coinMult: 1.32,
    startsWithShield: true,
    stats: { speed: 10, handling: 9, nitro: 9, armor: 8 },
  },
  {
    id: 'apex_zero',
    name: 'Solaris Zero',
    classTag: 'Concept',
    tagline: 'Experimental jet-wing wedge with dual rear turbines.',
    price: 65000,
    speedBonus: 11.4,
    handlingMult: 1.42,
    nitroMult: 1.55,
    coinMult: 1.38,
    startsWithShield: true,
    stats: { speed: 10, handling: 10, nitro: 10, armor: 9 },
  },
  {
    id: 'zenith_proto',
    name: 'Zenith X1',
    classTag: 'Prototype',
    tagline: 'Flagship twin-delta prototype built to break the Top 100.',
    price: 95000,
    speedBonus: 12.8,
    handlingMult: 1.48,
    nitroMult: 1.65,
    coinMult: 1.5,
    startsWithShield: true,
    stats: { speed: 10, handling: 10, nitro: 10, armor: 10 },
  },
];

export const PAINT_FINISHES: PaintFinish[] = [
  { id: 'pearl', name: 'Pearl White', finishType: 'Pearl', hex: '#eef2f7', metalness: 0.6, roughness: 0.22, price: 0 },
  { id: 'racing-red', name: 'Racing Red', finishType: 'Gloss', hex: '#e11d48', metalness: 0.62, roughness: 0.2, price: 0 },
  { id: 'cobalt', name: 'Cobalt Blue', finishType: 'Metallic', hex: '#2563eb', metalness: 0.72, roughness: 0.18, price: 180 },
  { id: 'sunset-orange', name: 'Apex Orange', finishType: 'Gloss', hex: '#f97316', metalness: 0.56, roughness: 0.2, price: 260 },
  { id: 'emerald', name: 'Jade Emerald', finishType: 'Metallic', hex: '#10b981', metalness: 0.68, roughness: 0.2, price: 340 },
  { id: 'solar-gold', name: 'Solar Gold', finishType: 'Metallic', hex: '#f59e0b', metalness: 0.85, roughness: 0.16, price: 480 },
  { id: 'midnight-violet', name: 'Ultra Violet', finishType: 'Satin', hex: '#7c3aed', metalness: 0.68, roughness: 0.26, price: 620 },
  { id: 'electric-teal', name: 'Lagoon Teal', finishType: 'Metallic', hex: '#06b6d4', metalness: 0.74, roughness: 0.17, price: 780 },
  { id: 'graphite', name: 'Stealth Matte', finishType: 'Matte', hex: '#262b36', metalness: 0.35, roughness: 0.54, price: 950 },
  { id: 'rose-gold', name: 'Rose Alloy', finishType: 'Satin', hex: '#e08b8b', metalness: 0.82, roughness: 0.22, price: 1250 },
  { id: 'acid-yellow', name: 'Volt Lime', finishType: 'Gloss', hex: '#a3e635', metalness: 0.45, roughness: 0.18, price: 1600 },
  { id: 'obsidian-red', name: 'Candy Garnet', finishType: 'Candy', hex: '#7f1d1d', metalness: 0.86, roughness: 0.12, price: 2200 },
  { id: 'cyber-teal', name: 'Cyber Mint', finishType: 'Candy', hex: '#14b8a6', metalness: 0.82, roughness: 0.14, price: 1900 },
  { id: 'liquid-silver', name: 'Liquid Chrome', finishType: 'Chrome', hex: '#e2e8f0', metalness: 0.98, roughness: 0.08, price: 3200 },
  { id: 'void-purple', name: 'Void Plum', finishType: 'Chrome', hex: '#7e22ce', metalness: 0.96, roughness: 0.09, price: 4200 },
  { id: 'aurum-chrome', name: '24K Gold', finishType: 'Chrome', hex: '#fbbf24', metalness: 0.98, roughness: 0.09, price: 5000 },
];

export const UNDERGLOW_KITS: UnderglowKit[] = [
  { id: 'none', name: 'Factory Off', hex: '#000000', price: 0 },
  { id: 'ice-cyan', name: 'Ice Cyan', hex: '#22d3ee', price: 0 },
  { id: 'crimson', name: 'Crimson', hex: '#ff2a5f', price: 160 },
  { id: 'acid-lime', name: 'Acid Lime', hex: '#4ade80', price: 240 },
  { id: 'solar-amber', name: 'Solar Amber', hex: '#f59e0b', price: 320 },
  { id: 'hot-pink', name: 'Sakura Pink', hex: '#f472b6', price: 440 },
  { id: 'cobalt-blue', name: 'Electric Blue', hex: '#3b82f6', price: 560 },
  { id: 'royal-violet', name: 'Royal Violet', hex: '#a855f7', price: 720 },
  { id: 'ghost-white', name: 'Pure Xenon', hex: '#f8fafc', price: 900 },
  { id: 'emerald-pulse', name: 'Jade Pulse', hex: '#10b981', price: 1200, animMode: 'pulse' },
  { id: 'arctic-pulse', name: 'Arctic Pulse', hex: '#bae6fd', price: 1550, animMode: 'pulse' },
  { id: 'sunset-fade', name: 'Sunset Fade', hex: '#ff512f', hex2: '#dd2476', price: 1850, animMode: 'dual' },
  { id: 'cyber-fade', name: 'Cyber Dual', hex: '#00f0ff', hex2: '#a855f7', price: 2400, animMode: 'dual' },
  { id: 'inferno-fade', name: 'Inferno Fade', hex: '#f97316', hex2: '#dc2626', price: 2800, animMode: 'dual' },
  { id: 'plasma-pulse', name: 'Plasma Core', hex: '#fbbf24', hex2: '#ff2a5f', price: 3200, animMode: 'dual' },
  { id: 'chroma', name: 'Hyper Chroma', hex: '#38bdf8', price: 4800, isChroma: true, animMode: 'chroma' },
];

export const RIM_FINISHES: RimFinish[] = [
  { id: 'alloy', name: 'Stock Alloy', finishType: 'Alloy', hex: '#c8d0db', metalness: 0.92, roughness: 0.2, price: 0 },
  { id: 'graphite-rim', name: 'Graphite Forged', finishType: 'Forged', hex: '#374151', metalness: 0.78, roughness: 0.34, price: 320 },
  { id: 'bronze-rim', name: 'Apex Bronze', finishType: 'Forged', hex: '#b45309', metalness: 0.88, roughness: 0.22, price: 680 },
  { id: 'crimson-rim', name: 'Crimson Rim', finishType: 'Anodized', hex: '#e11d48', metalness: 0.84, roughness: 0.2, price: 1150 },
  { id: 'ice-rim', name: 'Glacier Chrome', finishType: 'Chrome', hex: '#e0f2fe', metalness: 0.98, roughness: 0.08, price: 1950 },
  { id: 'gold-rim', name: '24K Gold Dish', finishType: 'Gold', hex: '#fbbf24', metalness: 0.98, roughness: 0.1, price: 3600 },
];

export const NITRO_FX_KITS: NitroFxKit[] = [
  { id: 'cyan-flame', name: 'Factory Cyan', hex: '#38e8ff', price: 0 },
  { id: 'amber-flame', name: 'Solar Jet', hex: '#fb923c', price: 280 },
  { id: 'violet-flame', name: 'Plasma Violet', hex: '#c084fc', price: 640 },
  { id: 'emerald-flame', name: 'Acid Burn', hex: '#4ade80', price: 1100 },
  { id: 'crimson-flame', name: 'Blood Flare', hex: '#ff2a5f', price: 1850 },
  { id: 'white-flame', name: 'Hyper Xenon', hex: '#f8fafc', price: 3100 },
];

export const DAILY_STREAK_REWARDS: number[] = [25, 35, 50, 65, 85, 110, 150];

export const WHEEL_PRIZES: WheelPrize[] = [
  { id: 'wp-35', label: '35 Coins', shortLabel: '+35', color: '#1e3a5f', type: 'coins', amount: 35 },
  { id: 'wp-125', label: '125 Coins', shortLabel: '+125', color: '#0f766e', type: 'coins', amount: 125 },
  { id: 'wp-shield', label: 'Free Start Shield', shortLabel: 'SHIELD', color: '#0369a1', type: 'shield', amount: 1 },
  { id: 'wp-75', label: '75 Coins', shortLabel: '+75', color: '#4338ca', type: 'coins', amount: 75 },
  { id: 'wp-250', label: '250 Coins', shortLabel: '+250', color: '#b45309', type: 'coins', amount: 250 },
  { id: 'wp-spin', label: 'Bonus Spin!', shortLabel: '+1 SPIN', color: '#7e22ce', type: 'spin', amount: 1 },
  { id: 'wp-500', label: '500 Coins', shortLabel: '+500', color: '#be123c', type: 'coins', amount: 500 },
  { id: 'wp-1000', label: '1,000 JACKPOT', shortLabel: '1,000!', color: '#ca8a04', type: 'coins', amount: 1000 },
];

export const TUNING_META: TuningMeta[] = [
  { key: 'engine', label: 'Engine Tune', effectLabel: '+5 km/h speed / lvl', basePrice: 150, priceStep: 210, maxLevel: 8 },
  { key: 'nitro', label: 'Nitro Tank', effectLabel: '+12% nitro / lvl', basePrice: 170, priceStep: 230, maxLevel: 8 },
  { key: 'magnet', label: 'Magnet Range', effectLabel: '+18% pull radius / lvl', basePrice: 190, priceStep: 250, maxLevel: 8 },
  { key: 'economy', label: 'Coin Bonus', effectLabel: '+12% bank coins / lvl', basePrice: 260, priceStep: 340, maxLevel: 8 },
  { key: 'handling', label: 'Suspension', effectLabel: '+8% lane snap / lvl', basePrice: 160, priceStep: 200, maxLevel: 8 },
  { key: 'brakes', label: 'Carbon Brakes', effectLabel: '+12% brake grip / lvl', basePrice: 140, priceStep: 180, maxLevel: 8 },
  { key: 'slipstream', label: 'Aero Kit', effectLabel: '+12% draft boost / lvl', basePrice: 210, priceStep: 270, maxLevel: 8 },
  { key: 'armor', label: 'Chassis Armor', effectLabel: 'Shield Lv3 · +1s / 500m', basePrice: 320, priceStep: 420, maxLevel: 8 },
];

export const MISSIONS: MissionDef[] = [
  { id: 'm-coins-12', title: 'Collect 12 coins in one run', rewardCoins: 20, target: 12, metric: 'coins' },
  { id: 'm-near-4', title: 'Pull off 4 near-misses', rewardCoins: 25, target: 4, metric: 'nearMisses' },
  { id: 'm-dist-800', title: 'Drive 800m without crashing', rewardCoins: 30, target: 800, metric: 'distance' },
  { id: 'm-pad-2', title: 'Hit 2 highway boost pads', rewardCoins: 30, target: 2, metric: 'boostPads' },
  { id: 'm-jump-2', title: 'Launch off 2 jump ramps', rewardCoins: 35, target: 2, metric: 'jumps' },
  { id: 'm-dist-1800', title: 'Reach 1,800m overdrive', rewardCoins: 45, target: 1800, metric: 'distance' },
  { id: 'm-near-10', title: 'Chain 10 near-misses in one run', rewardCoins: 55, target: 10, metric: 'nearMisses' },
  { id: 'm-coins-30', title: 'Collect 30 coins in one run', rewardCoins: 60, target: 30, metric: 'coins' },
  { id: 'm-dist-3000', title: 'Drive 3,000m in one run', rewardCoins: 75, target: 3000, metric: 'distance' },
  { id: 'm-pad-5', title: 'Hit 5 highway boost pads', rewardCoins: 70, target: 5, metric: 'boostPads' },
  { id: 'm-jump-5', title: 'Launch off 5 jump ramps', rewardCoins: 80, target: 5, metric: 'jumps' },
  { id: 'm-near-18', title: 'Pull off 18 near-misses', rewardCoins: 95, target: 18, metric: 'nearMisses' },
];

export const ACHIEVEMENTS: AchievementDef[] = [
  { id: 'ach-first-run', title: 'Green Flag', description: 'Complete your first run.', rewardCoins: 15, target: 1 },
  { id: 'ach-runs-10', title: 'Addicted', description: 'Complete 10 total runs.', rewardCoins: 45, target: 10 },
  { id: 'ach-runs-50', title: 'Road Warrior', description: 'Complete 50 total runs.', rewardCoins: 180, target: 50 },
  { id: 'ach-1000m', title: 'Highway Regular', description: 'Drive 1,000m in a single run.', rewardCoins: 25, target: 1000 },
  { id: 'ach-dist-3000', title: 'Marathon Driver', description: 'Drive 3,000m in a single run.', rewardCoins: 65, target: 3000 },
  { id: 'ach-dist-6000', title: 'Cross Country', description: 'Drive 6,000m in a single run.', rewardCoins: 160, target: 6000 },
  { id: 'ach-score-5k', title: 'Rising Star', description: 'Score 5,000 points in one run.', rewardCoins: 40, target: 5000 },
  { id: 'ach-score-25k', title: 'Highway Legend', description: 'Score 25,000 points in one run.', rewardCoins: 120, target: 25000 },
  { id: 'ach-score-100k', title: 'Untouchable', description: 'Score 100,000 points in one run.', rewardCoins: 350, target: 100000 },
  { id: 'ach-speed-280', title: 'Speed Demon', description: 'Reach 280 km/h top speed.', rewardCoins: 35, target: 280 },
  { id: 'ach-speed-340', title: 'Mach One', description: 'Reach 340 km/h top speed.', rewardCoins: 95, target: 340 },
  { id: 'ach-stunt', title: 'Stunt Driver', description: 'Clear 2 jump ramps in one run.', rewardCoins: 30, target: 2 },
  { id: 'ach-draft', title: 'Slipstream Ace', description: 'Complete 2 drafts behind traffic.', rewardCoins: 30, target: 2 },
  { id: 'ach-fever', title: 'Overdrive Fever', description: 'Hit an 8x combo multiplier.', rewardCoins: 40, target: 8 },
  { id: 'ach-near-12', title: 'Thread the Needle', description: 'Score 12 near-misses in one run.', rewardCoins: 50, target: 12 },
  { id: 'ach-near-20', title: 'Ghost Weaver', description: 'Score 20 near-misses in one run.', rewardCoins: 85, target: 20 },
  { id: 'ach-coins-100', title: 'Coin Vacuum', description: 'Grab 100 coins in one run.', rewardCoins: 110, target: 100 },
  { id: 'ach-streak-3', title: 'Dedicated Driver', description: 'Hit a 3-day daily bonus streak.', rewardCoins: 75, target: 3 },
  { id: 'ach-spinner', title: 'Lucky Roller', description: 'Spin the Pit Wheel once.', rewardCoins: 30, target: 1 },
  { id: 'ach-style', title: 'Showroom Ready', description: 'Buy a paint, glow, rim, or nitro FX.', rewardCoins: 45, target: 1 },
  { id: 'ach-tuner', title: 'Pit Crew', description: 'Install 5 tuning upgrades.', rewardCoins: 45, target: 5 },
  { id: 'ach-full-tune', title: 'Max Spec', description: 'Max out any tuning upgrade to Lv 8.', rewardCoins: 220, target: 8 },
  { id: 'ach-collector', title: 'Garage Collector', description: 'Own 3 or more cars.', rewardCoins: 60, target: 3 },
  { id: 'ach-mogul', title: 'Fleet Owner', description: 'Own 6 or more cars.', rewardCoins: 140, target: 6 },
];

export const BUILTIN_THEMES: BiomeTheme[] = [
  {
    id: 'midnight-synthwave',
    name: 'Midnight Synthwave',
    skyColor: '#090d1f',
    horizonColor: '#36194a',
    fogColor: '#191432',
    roadColor: '#181a24',
    shoulderColor: '#25283a',
    laneLineColor: '#22d3ee',
    accentColor: '#ff3b6b',
    sunColor: '#ff784f',
    groundColor: '#100e20',
    weather: 'rain',
    sceneryStyle: 'city',
    trafficDensity: 0.68,
    obstacleLabels: ['Intercept Sedan', 'Laser Barrier', 'Cargo Drone'],
    vibeNote: 'Wet midnight expressway under neon towers',
  },
  {
    id: 'sunset-canyon',
    name: 'Sunset Canyon',
    skyColor: '#1e1c3a',
    horizonColor: '#d96b38',
    fogColor: '#8f4734',
    roadColor: '#262221',
    shoulderColor: '#5c4033',
    laneLineColor: '#f5b942',
    accentColor: '#f97316',
    sunColor: '#ffd275',
    groundColor: '#693626',
    weather: 'dust',
    sceneryStyle: 'canyon',
    trafficDensity: 0.62,
    obstacleLabels: ['Desert Coupe', 'Roadblock', 'Dust Hauler'],
    vibeNote: 'Amber sandstone corridor at last light',
  },
  {
    id: 'coastal-highway',
    name: 'Coastal Highway',
    skyColor: '#11253a',
    horizonColor: '#4fa3b8',
    fogColor: '#2f6579',
    roadColor: '#20262e',
    shoulderColor: '#3f4b56',
    laneLineColor: '#e2f4f7',
    accentColor: '#38bdf8',
    sunColor: '#f5ebd1',
    groundColor: '#1b3e4f',
    weather: 'fog',
    sceneryStyle: 'coast',
    trafficDensity: 0.58,
    obstacleLabels: ['Coastal GT', 'Detour Barrier', 'Surf Van'],
    vibeNote: 'Cool twilight ocean cliffside straightaway',
  },
  {
    id: 'tokyo-neon-rain',
    name: 'Tokyo Neon Rain',
    skyColor: '#070914',
    horizonColor: '#1b2a52',
    fogColor: '#0f162d',
    roadColor: '#12151f',
    shoulderColor: '#23293b',
    laneLineColor: '#f472b6',
    accentColor: '#38e8ff',
    sunColor: '#ff5186',
    groundColor: '#0b0e18',
    weather: 'rain',
    sceneryStyle: 'city',
    trafficDensity: 0.78,
    obstacleLabels: ['Kei Taxi', 'Neon Gate', 'Delivery Drone'],
    vibeNote: 'Dense rain-slicked expressway framed by cyan towers',
  },
  {
    id: 'alpine-glacier',
    name: 'Alpine Glacier',
    skyColor: '#0f2035',
    horizonColor: '#8fbcd4',
    fogColor: '#568099',
    roadColor: '#222a33',
    shoulderColor: '#8fa3b0',
    laneLineColor: '#e0f2fe',
    accentColor: '#60a5fa',
    sunColor: '#ffffff',
    groundColor: '#b9d1de',
    weather: 'snow',
    sceneryStyle: 'alpine',
    trafficDensity: 0.6,
    obstacleLabels: ['Snow Rover', 'Ice Barrier', 'Cargo Lift'],
    vibeNote: 'High-altitude pine pass through falling snow',
  },
  {
    id: 'solar-desert',
    name: 'Solar Desert',
    skyColor: '#2b1829',
    horizonColor: '#f59e0b',
    fogColor: '#b45309',
    roadColor: '#28211d',
    shoulderColor: '#784828',
    laneLineColor: '#fef08a',
    accentColor: '#fb7185',
    sunColor: '#fde047',
    groundColor: '#8a4f25',
    weather: 'clear',
    sceneryStyle: 'canyon',
    trafficDensity: 0.66,
    obstacleLabels: ['Dune Buggy', 'Blast Gate', 'Solar Hauler'],
    vibeNote: 'Blazing high-noon salt flats and red rock mesas',
  },
  {
    id: 'emerald-coastline',
    name: 'Emerald Palms',
    skyColor: '#0c2426',
    horizonColor: '#1f8a70',
    fogColor: '#145850',
    roadColor: '#1d2424',
    shoulderColor: '#36544f',
    laneLineColor: '#a7f3d0',
    accentColor: '#34d399',
    sunColor: '#fde68a',
    groundColor: '#134039',
    weather: 'clear',
    sceneryStyle: 'coast',
    trafficDensity: 0.56,
    obstacleLabels: ['Lagoon Coupe', 'Palm Gate', 'Island Van'],
    vibeNote: 'Breezy tropical causeway lined with green palms',
  },
  {
    id: 'iron-foundry',
    name: 'Iron Foundry',
    skyColor: '#181111',
    horizonColor: '#7c2d12',
    fogColor: '#431a12',
    roadColor: '#1a191a',
    shoulderColor: '#382e2b',
    laneLineColor: '#fb923c',
    accentColor: '#ef4444',
    sunColor: '#fdba74',
    groundColor: '#2a1c19',
    weather: 'dust',
    sceneryStyle: 'industrial',
    trafficDensity: 0.74,
    obstacleLabels: ['Steel Rig', 'Hazard Wall', 'Smelter Drone'],
    vibeNote: 'Ember-lit steel corridor beneath industrial stacks',
  },
];

export const FALLBACK_UPGRADES: UpgradeCard[] = [
  {
    id: 'upg-bumper',
    name: 'Heavy Bumper',
    effectType: 'start_shield',
    statLine: 'Start With 1 Shield',
    description: 'Reinforced carbon frame eats your first mistake.',
    magnitude: 1,
  },
  {
    id: 'upg-nitro',
    name: 'Nitro Burst',
    effectType: 'nitro_capacity',
    statLine: '+40% Nitro Charge',
    description: 'Faster recharge from near-misses and extra punch.',
    magnitude: 1.4,
  },
  {
    id: 'upg-magnet',
    name: 'Magnet Coil',
    effectType: 'magnet_boost',
    statLine: '+50% Magnet Time',
    description: 'Sweeps coins across all three lanes for longer.',
    magnitude: 1.5,
  },
  {
    id: 'upg-tires',
    name: 'Drift Tires',
    effectType: 'handling',
    statLine: '+35% Lane Snap',
    description: 'Sharper lateral bite for late lane swaps.',
    magnitude: 1.35,
  },
  {
    id: 'upg-coins',
    name: 'Coin Overclock',
    effectType: 'coin_value',
    statLine: '2x Coin Points',
    description: 'Every fuel token hits twice as hard on the scoreboard.',
    magnitude: 2,
  },
  {
    id: 'upg-chrono',
    name: 'Chrono Capacitor',
    effectType: 'slowmo_duration',
    statLine: '+50% Slow-Mo Time',
    description: 'Stretches traffic slowdown windows when chaos peaks.',
    magnitude: 1.5,
  },
];

export const MILESTONE_QUIPS: string[] = [
  'Five hundred more meters survived. Your insurer just spilled their coffee.',
  'Nice weaving. Almost looks like you know where the brakes are.',
  'Speed rising, common sense falling. Optimal racing telemetry.',
  'That gap was tighter than our maintenance budget. Keep pushing.',
  'Highway patrol has stopped chasing and started taking notes.',
  'Smooth lane change. The paint on the guardrail is relieved.',
];

export const CRASH_QUIPS: string[] = [
  'Bold choice using the front bumper as a brake pad.',
  'Good news: the horn still works. Bad news: literally everything else.',
  'I called left. You chose modern art instead.',
  'Parking rating: zero out of ten. Dramatic flair: immaculate.',
  'At least you stayed inside the highway lines when you stopped.',
  'That obstacle was stationary and you still gave it a hug.',
];

export function buildLocalCrashReport(stats: RunStats): CrashReport {
  if (stats.causeOfCrash === 'Checkered Flag') {
    return {
      claimNumber: `TA-${String(Math.floor(1000 + (stats.score % 8999)))}`,
      adjusterName: 'Race Control',
      verdict: 'APPROVED',
      faultPercentage: 0,
      payoutEstimate: 'Full run coins banked',
      summary: `Clock expired after ${Math.round(stats.distance)}m at up to ${Math.round(stats.topSpeedKmh)} km/h with ${stats.nearMisses} near-misses and ${stats.draftsCompleted} slipstream drafts. Solid pace on ${stats.themeName}.`,
      isAiGenerated: false,
    };
  }
  if (stats.causeOfCrash === 'Clean Finish') {
    return {
      claimNumber: `FIN-${String(Math.floor(1000 + (stats.score % 8999)))}`,
      adjusterName: 'Race Control',
      verdict: 'APPROVED',
      faultPercentage: 0,
      payoutEstimate: 'No damage recorded',
      summary: `Pulled cleanly into the pits on ${stats.themeName} after ${Math.round(stats.distance)}m and ${stats.coins} coins collected. Car returned in one piece.`,
      isAiGenerated: false,
    };
  }

  const claimId = `CLM-${String(Math.floor(1000 + (stats.score % 8999)))}`;
  const fault = stats.nearMisses >= 5 ? 92 : 99;
  const payouts = [
    '$4.12 and a warm pretzel',
    'One bus token and sympathy',
    '$0.00 (nitro voided warranty)',
    'A coupon for driving school',
  ];
  const payoutEstimate = payouts[Math.floor(stats.distance) % payouts.length]!;
  const verdict = stats.distance > 1800 ? 'PARTIAL' : stats.nearMisses > 6 ? 'UNDER REVIEW' : 'DENIED';

  return {
    claimNumber: claimId,
    adjusterName: 'D. Mercer',
    verdict,
    faultPercentage: fault,
    payoutEstimate,
    summary: `Driver encountered a ${stats.causeOfCrash} at ${Math.round(stats.distance)}m doing ${Math.round(stats.topSpeedKmh)} km/h after ${stats.nearMisses} questionable near-misses. Policy excludes aerodynamic experiments in heavy traffic.`,
    isAiGenerated: false,
  };
}

export function pickLocalUpgrades(seed: number): UpgradeCard[] {
  const pool = [...FALLBACK_UPGRADES];
  const out: UpgradeCard[] = [];
  let idx = Math.abs(Math.floor(seed)) % pool.length;
  while (out.length < 3 && pool.length > 0) {
    out.push(pool.splice(idx % pool.length, 1)[0]!);
    idx += 2;
  }
  return out;
}

export function getCarSpec(id: CarBodyId): CarSpec {
  return CAR_CATALOG.find((c) => c.id === id) ?? CAR_CATALOG[0]!;
}

export function getPaintFinish(id: string): PaintFinish {
  return PAINT_FINISHES.find((p) => p.id === id) ?? PAINT_FINISHES[0]!;
}

export function getUnderglowKit(id: string): UnderglowKit {
  return UNDERGLOW_KITS.find((g) => g.id === id) ?? UNDERGLOW_KITS[1]!;
}

export function getRimFinish(id: string): RimFinish {
  return RIM_FINISHES.find((r) => r.id === id) ?? RIM_FINISHES[0]!;
}

export function getNitroFxKit(id: string): NitroFxKit {
  return NITRO_FX_KITS.find((f) => f.id === id) ?? NITRO_FX_KITS[0]!;
}

export function getTuningPrice(meta: TuningMeta, currentLevel: number): number {
  return Math.round((meta.basePrice + currentLevel * meta.priceStep) * Math.pow(1.42, currentLevel));
}
