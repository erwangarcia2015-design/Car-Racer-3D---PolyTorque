import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { CrashOverlay } from './components/CrashOverlay';
import { HudOverlay } from './components/HudOverlay';
import { LeaderboardOverlay } from './components/LeaderboardOverlay';
import { LuckyWheelOverlay } from './components/LuckyWheelOverlay';
import { MenuOverlay } from './components/MenuOverlay';
import { ShopOverlay } from './components/ShopOverlay';
import { OverdriveEngine } from './game/engine';
import { loadGarageSave, persistGarageSave, getTodayKey, getYesterdayKey } from './game/storage';
import {
  ACHIEVEMENTS,
  BUILTIN_THEMES,
  CAR_CATALOG,
  CRASH_QUIPS,
  DAILY_STREAK_REWARDS,
  MILESTONE_QUIPS,
  MISSIONS,
  NITRO_FX_KITS,
  PAINT_FINISHES,
  RIM_FINISHES,
  TUNING_META,
  UNDERGLOW_KITS,
  buildLocalCrashReport,
  getCarSpec,
  getTuningPrice,
  pickLocalUpgrades,
  type BiomeTheme,
  type CarBodyId,
  type CrashReport,
  type FloatingCallout,
  type GameMode,
  type GarageSave,
  type HudSnapshot,
  type RunStats,
  type TuningKey,
  type UpgradeCard,
  type WheelPrize,
} from './game/types';

const CUSTOM_THEMES_KEY = 'car_racer_3d_custom_themes';
const IS_STATIC_BUILD = import.meta.env.VITE_STATIC_BUILD === 'true';

function loadSavedThemes(): BiomeTheme[] {
  try {
    const raw = localStorage.getItem(CUSTOM_THEMES_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.slice(0, 3);
  } catch {
    return [];
  }
}

const INITIAL_HUD: HudSnapshot = {
  phase: 'menu',
  mode: 'endless',
  timeRemaining: 60,
  score: 0,
  highScore: 0,
  distance: 0,
  speedKmh: 100,
  nitro: 70,
  isBoosting: false,
  isBraking: false,
  isAirborne: false,
  isFever: false,
  isDrafting: false,
  draftProgress: 0,
  combo: 1,
  comboTimer: 0,
  nearMisses: 0,
  coins: 0,
  bankCoins: 25,
  boostPadsHit: 0,
  jumpsCleared: 0,
  shieldActive: false,
  magnetTimer: 0,
  slowMoTimer: 0,
  cameraMode: 'chase',
  milestoneStage: 0,
  activeUpgradeName: null,
};

export default function App() {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<OverdriveEngine | null>(null);
  const activeThemeRef = useRef<BiomeTheme>(BUILTIN_THEMES[0]!);
  const copilotTimeoutRef = useRef<number | null>(null);
  const lastRemoteCallRef = useRef<number>(0);
  const calloutIdRef = useRef(1);

  const initialGarage = useMemo(() => loadGarageSave(), []);
  const garageRef = useRef<GarageSave>(initialGarage);

  const [garage, setGarage] = useState<GarageSave>(initialGarage);
  const [previewCarId, setPreviewCarId] = useState<CarBodyId>(initialGarage.equippedCar);
  const [previewPaintId, setPreviewPaintId] = useState<string>(initialGarage.equippedPaint);
  const [previewGlowId, setPreviewGlowId] = useState<string>(initialGarage.equippedGlow);
  const [previewRimId, setPreviewRimId] = useState<string>(initialGarage.equippedRim);
  const [previewFlameId, setPreviewFlameId] = useState<string>(initialGarage.equippedFlame);
  const [gameMode, setGameMode] = useState<GameMode>('endless');

  const [customThemes, setCustomThemes] = useState<BiomeTheme[]>(() => loadSavedThemes());
  const [activeTheme, setActiveTheme] = useState<BiomeTheme>(BUILTIN_THEMES[0]!);
  const [hud, setHud] = useState<HudSnapshot>({
    ...INITIAL_HUD,
    highScore: initialGarage.highScore,
    bankCoins: initialGarage.coins,
  });
  const [muted, setMuted] = useState(false);
  const [isGeneratingTheme, setIsGeneratingTheme] = useState(false);
  const [themeError, setThemeError] = useState<string | null>(null);
  const [contextLost, setContextLost] = useState(false);
  const [showLeaderboard, setShowLeaderboard] = useState(false);
  const [showWheel, setShowWheel] = useState(false);
  const [hasBackend, setHasBackend] = useState(false);
  const hasBackendRef = useRef(false);

  const [copilotMessage, setCopilotMessage] = useState<string | null>(null);
  const [floatingCallouts, setFloatingCallouts] = useState<FloatingCallout[]>([]);

  const [lastRunStats, setLastRunStats] = useState<RunStats | null>(null);
  const [lastRunRank, setLastRunRank] = useState<number | null>(null);
  const [isNewBest, setIsNewBest] = useState(false);
  const [crashReport, setCrashReport] = useState<CrashReport | null>(null);
  const [isLoadingReport, setIsLoadingReport] = useState(false);
  const [upgradeOffers, setUpgradeOffers] = useState<UpgradeCard[]>([]);
  const [selectedUpgrade, setSelectedUpgrade] = useState<UpgradeCard | null>(null);

  const commitGarage = useCallback((updater: (prev: GarageSave) => GarageSave) => {
    setGarage((prev) => {
      const next = updater(prev);
      garageRef.current = next;
      persistGarageSave(next);
      engineRef.current?.syncGarage(next.tuning, next.coins, next.highScore, next.bestDistance);
      return next;
    });
  }, []);

  const showCopilot = useCallback((msg: string, durationMs = 4400) => {
    setCopilotMessage(msg);
    if (copilotTimeoutRef.current !== null) {
      window.clearTimeout(copilotTimeoutRef.current);
    }
    if (durationMs > 0) {
      copilotTimeoutRef.current = window.setTimeout(() => {
        setCopilotMessage(null);
      }, durationMs);
    }
  }, []);

  const pushFloatingCallout = useCallback((text: string, accent: string) => {
    const id = calloutIdRef.current++;
    setFloatingCallouts((prev) => [...prev.slice(-3), { id, text, accent }]);
    window.setTimeout(() => {
      setFloatingCallouts((prev) => prev.filter((item) => item.id !== id));
    }, 1080);
  }, []);

  const requestMilestoneQuip = useCallback(
    async (distance: number, speedKmh: number, nearMisses: number, combo: number) => {
      const localQuip = MILESTONE_QUIPS[Math.floor(distance / 500) % MILESTONE_QUIPS.length]!;
      showCopilot(localQuip, 4400);

      if (!hasBackendRef.current) return;

      // Throttle remote callouts so quick runs don't hit API rate limits
      const now = Date.now();
      if (now - lastRemoteCallRef.current < 25_000) return;
      lastRemoteCallRef.current = now;

      try {
        const res = await fetch('/api/copilot', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            event: 'milestone',
            distance,
            speedKmh,
            nearMisses,
            combo,
            themeName: activeThemeRef.current.name,
          }),
        });
        if (!res.ok) return;
        const data = (await res.json()) as { callout?: string; fallback?: boolean };
        if (!data.fallback && data.callout && engineRef.current) {
          showCopilot(data.callout, 4400);
        }
      } catch {
        // Keep local quip seamlessly
      }
    },
    [showCopilot],
  );

  const handleCrash = useCallback(
    async (rawStats: RunStats) => {
      const currentGarage = garageRef.current;
      const newBest = rawStats.score > currentGarage.highScore && rawStats.score > 0;

      // Evaluate missions completed on this run
      const completedTitles: string[] = [];
      const newlyCompletedIds: string[] = [];
      let missionBonus = 0;

      for (const m of MISSIONS) {
        if (currentGarage.completedMissions.includes(m.id)) continue;
        const val =
          m.metric === 'coins'
            ? rawStats.coins
            : m.metric === 'nearMisses'
              ? rawStats.nearMisses
              : m.metric === 'distance'
                ? rawStats.distance
                : m.metric === 'boostPads'
                  ? rawStats.boostPadsHit
                  : rawStats.jumpsCleared;
        if (val >= m.target) {
          newlyCompletedIds.push(m.id);
          completedTitles.push(m.title);
          missionBonus += m.rewardCoins;
        }
      }

      // Evaluate achievements unlocked on this run
      const unlockedTitles: string[] = [];
      const newlyUnlockedAchIds: string[] = [];
      let achievementBonus = 0;

      const ownedCarCount = currentGarage.ownedCars.length;
      const totalTuneLevels = Object.values(currentGarage.tuning).reduce((acc, v) => acc + v, 0);
      const maxTuneLvl = Math.max(0, ...Object.values(currentGarage.tuning));
      const nextTotalRuns = currentGarage.totalRuns + 1;
      const hasStylePurchase =
        currentGarage.ownedPaints.length > 2 ||
        currentGarage.ownedGlows.length > 2 ||
        currentGarage.ownedRims.length > 1 ||
        currentGarage.ownedFlames.length > 1;

      for (const ach of ACHIEVEMENTS) {
        if (currentGarage.unlockedAchievements.includes(ach.id)) continue;
        let met = false;
        if (ach.id === 'ach-first-run') met = true;
        else if (ach.id === 'ach-runs-10') met = nextTotalRuns >= 10;
        else if (ach.id === 'ach-runs-50') met = nextTotalRuns >= 50;
        else if (ach.id === 'ach-1000m') met = rawStats.distance >= 1000;
        else if (ach.id === 'ach-dist-3000') met = rawStats.distance >= 3000;
        else if (ach.id === 'ach-dist-6000') met = rawStats.distance >= 6000;
        else if (ach.id === 'ach-score-5k') met = rawStats.score >= 5000;
        else if (ach.id === 'ach-score-25k') met = rawStats.score >= 25000;
        else if (ach.id === 'ach-score-100k') met = rawStats.score >= 100000;
        else if (ach.id === 'ach-speed-280') met = rawStats.topSpeedKmh >= 280;
        else if (ach.id === 'ach-speed-340') met = rawStats.topSpeedKmh >= 340;
        else if (ach.id === 'ach-stunt') met = rawStats.jumpsCleared >= 2;
        else if (ach.id === 'ach-draft') met = rawStats.draftsCompleted >= 2;
        else if (ach.id === 'ach-fever') met = rawStats.maxCombo >= 8;
        else if (ach.id === 'ach-near-12') met = rawStats.nearMisses >= 12;
        else if (ach.id === 'ach-near-20') met = rawStats.nearMisses >= 20;
        else if (ach.id === 'ach-coins-100') met = rawStats.coins >= 100;
        else if (ach.id === 'ach-streak-3') met = currentGarage.dailyStreak >= 3;
        else if (ach.id === 'ach-spinner') met = currentGarage.spinsUsed >= 1;
        else if (ach.id === 'ach-style') met = hasStylePurchase;
        else if (ach.id === 'ach-tuner') met = totalTuneLevels >= 5;
        else if (ach.id === 'ach-full-tune') met = maxTuneLvl >= 8;
        else if (ach.id === 'ach-collector') met = ownedCarCount >= 3;
        else if (ach.id === 'ach-mogul') met = ownedCarCount >= 6;
        if (met) {
          newlyUnlockedAchIds.push(ach.id);
          unlockedTitles.push(ach.title);
          achievementBonus += ach.rewardCoins;
        }
      }

      const earnedBonusSpin = nextTotalRuns % 3 === 0;
      const runEntryId = `run-${Date.now()}`;
      let computedRank: number | null = null;

      if (rawStats.mode !== 'zen') {
        const carName = getCarSpec(currentGarage.equippedCar).name;
        const previewBoard = [
          ...currentGarage.leaderboard,
          {
            id: runEntryId,
            driver: currentGarage.playerName || 'Driver',
            carName,
            themeName: rawStats.themeName,
            mode: rawStats.mode,
            score: rawStats.score,
            distance: rawStats.distance,
            topSpeedKmh: rawStats.topSpeedKmh,
            date: new Date().toISOString().slice(0, 10),
          },
        ]
          .sort((a, b) => b.score - a.score)
          .slice(0, 100);
        const foundIdx = previewBoard.findIndex((e) => e.id === runEntryId);
        computedRank = foundIdx >= 0 ? foundIdx + 1 : null;
      }

      const enrichedStats: RunStats = {
        ...rawStats,
        missionBonusCoins: missionBonus,
        achievementBonusCoins: achievementBonus,
        completedMissionTitles: completedTitles,
        unlockedAchievementTitles: unlockedTitles,
      };

      commitGarage((prev) => {
        const carName = getCarSpec(prev.equippedCar).name;
        const shouldRecordBoard = rawStats.mode !== 'zen';
        const nextBoard = shouldRecordBoard
          ? [
              ...prev.leaderboard,
              {
                id: runEntryId,
                driver: prev.playerName || 'Driver',
                carName,
                themeName: rawStats.themeName,
                mode: rawStats.mode,
                score: rawStats.score,
                distance: rawStats.distance,
                topSpeedKmh: rawStats.topSpeedKmh,
                date: new Date().toISOString().slice(0, 10),
              },
            ]
              .sort((a, b) => b.score - a.score)
              .slice(0, 100)
          : prev.leaderboard;

        return {
          ...prev,
          coins: prev.coins + rawStats.coinsEarnedBank + missionBonus + achievementBonus,
          highScore: shouldRecordBoard ? Math.max(prev.highScore, rawStats.score) : prev.highScore,
          bestDistance: Math.max(prev.bestDistance, rawStats.distance),
          completedMissions: [...prev.completedMissions, ...newlyCompletedIds],
          unlockedAchievements: [...prev.unlockedAchievements, ...newlyUnlockedAchIds],
          leaderboard: nextBoard,
          totalRuns: prev.totalRuns + 1,
          bonusSpins: prev.bonusSpins + (earnedBonusSpin ? 1 : 0),
          lifetimeCoins: prev.lifetimeCoins + rawStats.coins,
          lifetimeDistance: prev.lifetimeDistance + rawStats.distance,
          lifetimeNearMisses: prev.lifetimeNearMisses + rawStats.nearMisses,
          lifetimeDrafts: prev.lifetimeDrafts + rawStats.draftsCompleted,
          lifetimeJumps: prev.lifetimeJumps + rawStats.jumpsCleared,
          maxSpeedEver: Math.max(prev.maxSpeedEver, rawStats.topSpeedKmh),
        };
      });

      if (earnedBonusSpin) {
        pushFloatingCallout('+1 Free Pit Wheel Spin!', '#fbbf24');
      }

      setLastRunStats(enrichedStats);
      setLastRunRank(computedRank);
      setIsNewBest(rawStats.mode !== 'zen' && newBest);

      const fallbackReport = buildLocalCrashReport(enrichedStats);
      const fallbackOffers = pickLocalUpgrades(enrichedStats.distance + enrichedStats.score);
      setCrashReport(fallbackReport);
      setUpgradeOffers(fallbackOffers);
      setIsLoadingReport(true);

      const isCleanEnd =
        enrichedStats.causeOfCrash === 'Checkered Flag' || enrichedStats.causeOfCrash === 'Clean Finish';

      const localCrashQuip =
        enrichedStats.causeOfCrash === 'Checkered Flag'
          ? 'Time expired! Nice pace out there — squeeze a bit more nitro next run.'
          : enrichedStats.causeOfCrash === 'Clean Finish'
            ? 'Clean pit stop! Your run coins have been banked.'
            : CRASH_QUIPS[Math.floor(enrichedStats.score + enrichedStats.nearMisses) % CRASH_QUIPS.length]!;
      showCopilot(localCrashQuip, 0);

      // Skip remote report on static builds, clean finishes, or within cooldown window
      const now = Date.now();
      if (!hasBackendRef.current || isCleanEnd || now - lastRemoteCallRef.current < 15_000) {
        setIsLoadingReport(false);
        return;
      }
      lastRemoteCallRef.current = now;

      try {
        const res = await fetch('/api/crash-report', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            distance: enrichedStats.distance,
            score: enrichedStats.score,
            topSpeedKmh: enrichedStats.topSpeedKmh,
            nearMisses: enrichedStats.nearMisses,
            coins: enrichedStats.coins,
            causeOfCrash: enrichedStats.causeOfCrash,
            themeName: enrichedStats.themeName,
          }),
        });
        if (res.ok) {
          const data = (await res.json()) as {
            report?: CrashReport;
            upgrades?: UpgradeCard[];
            fallback?: boolean;
          };
          if (!data.fallback) {
            if (data.report) setCrashReport(data.report);
            if (Array.isArray(data.upgrades) && data.upgrades.length === 3) {
              setUpgradeOffers(data.upgrades);
            }
          }
        }
      } catch {
        // Fallback already shown
      } finally {
        setIsLoadingReport(false);
      }
    },
    [commitGarage, pushFloatingCallout, showCopilot],
  );

  // Probe backend availability once so static hosts (e.g. itch.io) skip server calls seamlessly
  useEffect(() => {
    if (IS_STATIC_BUILD) return;
    let active = true;
    fetch('./api/health')
      .then(async (res) => {
        if (!active || !res.ok) return;
        const contentType = res.headers.get('content-type') || '';
        if (!contentType.includes('application/json')) return;
        const data = (await res.json()) as { ok?: boolean; aiConfigured?: boolean };
        const available = Boolean(data.ok && data.aiConfigured);
        if (active) {
          hasBackendRef.current = available;
          setHasBackend(available);
        }
      })
      .catch(() => {
        // Static hosting with no backend — stay in offline mode quietly
      });
    return () => {
      active = false;
    };
  }, []);

  // Mount Three.js engine once
  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const engine = new OverdriveEngine(
      container,
      activeThemeRef.current,
      {
        carId: garageRef.current.equippedCar,
        paintId: garageRef.current.equippedPaint,
        glowId: garageRef.current.equippedGlow,
        rimId: garageRef.current.equippedRim,
        flameId: garageRef.current.equippedFlame,
        nextRunFreeShield: garageRef.current.nextRunFreeShield,
        tuning: garageRef.current.tuning,
        highScore: garageRef.current.highScore,
        bestDistance: garageRef.current.bestDistance,
        bankCoins: garageRef.current.coins,
      },
      {
        onHudUpdate: setHud,
        onBonusCallout: pushFloatingCallout,
        onMilestone: (dist, spd, nm, combo) => {
          void requestMilestoneQuip(dist, spd, nm, combo);
        },
        onCrash: (stats) => {
          void handleCrash(stats);
        },
        onContextLost: () => setContextLost(true),
        onMuteChange: (isMuted) => setMuted(isMuted),
      },
    );

    engineRef.current = engine;
    setMuted(engine.isMuted());

    return () => {
      if (copilotTimeoutRef.current !== null) {
        window.clearTimeout(copilotTimeoutRef.current);
      }
      engine.dispose();
      engineRef.current = null;
    };
  }, [handleCrash, pushFloatingCallout, requestMilestoneQuip]);

  const handleSelectTheme = useCallback((theme: BiomeTheme) => {
    activeThemeRef.current = theme;
    setActiveTheme(theme);
    setThemeError(null);
    engineRef.current?.applyTheme(theme);
  }, []);

  const handleGenerateTheme = useCallback(async (prompt: string) => {
    if (!hasBackendRef.current) return;
    setIsGeneratingTheme(true);
    setThemeError(null);
    try {
      const res = await fetch('/api/theme', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ prompt }),
      });
      const data = (await res.json()) as { theme?: BiomeTheme; error?: string };
      if (!res.ok || !data.theme) {
        setThemeError(data.error || 'Could not generate biome. Try a preset theme.');
        return;
      }
      const generated = data.theme;
      setCustomThemes((prev) => {
        const next = [generated, ...prev.filter((t) => t.id !== generated.id)].slice(0, 3);
        try {
          localStorage.setItem(CUSTOM_THEMES_KEY, JSON.stringify(next));
        } catch {
          // ignore
        }
        return next;
      });
      activeThemeRef.current = generated;
      setActiveTheme(generated);
      engineRef.current?.applyTheme(generated);
    } catch {
      setThemeError('Connection failed. Pick a built-in highway or try again.');
    } finally {
      setIsGeneratingTheme(false);
    }
  }, []);

  const handleSelectMode = useCallback((nextMode: GameMode) => {
    setGameMode(nextMode);
    engineRef.current?.setMode(nextMode);
  }, []);

  const handleClaimDaily = useCallback(() => {
    const today = getTodayKey();
    const yesterday = getYesterdayKey();
    const g = garageRef.current;
    if (g.lastDailyClaim === today) return;

    const nextStreak =
      g.lastDailyClaim === yesterday ? Math.min(7, g.dailyStreak + 1) : 1;
    const reward = DAILY_STREAK_REWARDS[nextStreak - 1] ?? 25;
    const unlockedStreakAch = nextStreak >= 3 && !g.unlockedAchievements.includes('ach-streak-3');
    const achBonus = unlockedStreakAch ? 75 : 0;

    commitGarage((prev) => ({
      ...prev,
      coins: prev.coins + reward + achBonus,
      lastDailyClaim: today,
      dailyStreak: nextStreak,
      unlockedAchievements: unlockedStreakAch
        ? [...prev.unlockedAchievements, 'ach-streak-3']
        : prev.unlockedAchievements,
    }));
    engineRef.current?.playPurchaseSound();
    pushFloatingCallout(
      unlockedStreakAch
        ? `Day ${nextStreak} +${reward} & Trophy +${achBonus}!`
        : `Day ${nextStreak} Streak: +${reward} coins!`,
      '#fbbf24',
    );
  }, [commitGarage, pushFloatingCallout]);

  const handleSpinComplete = useCallback(
    (prize: WheelPrize, spentCoins: number, usedDaily: boolean, usedBonus: boolean) => {
      const today = getTodayKey();
      const g = garageRef.current;
      const unlockedSpinAch = !g.unlockedAchievements.includes('ach-spinner');
      const achBonus = unlockedSpinAch ? 30 : 0;

      const coinGain = prize.type === 'coins' ? prize.amount : 0;
      const spinGain = prize.type === 'spin' ? prize.amount : 0;
      const gotShield = prize.type === 'shield';

      commitGarage((prev) => ({
        ...prev,
        coins: Math.max(0, prev.coins - spentCoins) + coinGain + achBonus,
        lastFreeSpinDate: usedDaily ? today : prev.lastFreeSpinDate,
        bonusSpins: Math.max(0, prev.bonusSpins - (usedBonus ? 1 : 0)) + spinGain,
        spinsUsed: prev.spinsUsed + 1,
        nextRunFreeShield: prev.nextRunFreeShield || gotShield,
        unlockedAchievements: unlockedSpinAch
          ? [...prev.unlockedAchievements, 'ach-spinner']
          : prev.unlockedAchievements,
      }));
      if (gotShield) {
        engineRef.current?.setNextRunFreeShield(true);
      }
      engineRef.current?.playPurchaseSound();
      if (unlockedSpinAch) {
        pushFloatingCallout(`Won ${prize.label} + Trophy (+30c)!`, '#fbbf24');
      } else {
        pushFloatingCallout(`Pit Wheel: ${prize.label}!`, prize.type === 'shield' ? '#38bdf8' : '#fbbf24');
      }
    },
    [commitGarage, pushFloatingCallout],
  );

  const handleOpenShop = useCallback(() => {
    const g = garageRef.current;
    setPreviewCarId(g.equippedCar);
    setPreviewPaintId(g.equippedPaint);
    setPreviewGlowId(g.equippedGlow);
    setPreviewRimId(g.equippedRim);
    setPreviewFlameId(g.equippedFlame);
    engineRef.current?.setShopFlamePreview(false);
    engineRef.current?.setCarAndPaint(
      g.equippedCar,
      g.equippedPaint,
      g.equippedGlow,
      g.equippedRim,
      g.equippedFlame,
    );
    engineRef.current?.openShop();
  }, []);

  const handleCloseShop = useCallback(() => {
    const g = garageRef.current;
    engineRef.current?.setShopFlamePreview(false);
    engineRef.current?.setCarAndPaint(
      g.equippedCar,
      g.equippedPaint,
      g.equippedGlow,
      g.equippedRim,
      g.equippedFlame,
    );
    engineRef.current?.closeShop();
  }, []);

  const handlePreviewCar = useCallback(
    (carId: CarBodyId) => {
      setPreviewCarId(carId);
      engineRef.current?.setCarAndPaint(carId, previewPaintId, previewGlowId, previewRimId, previewFlameId);
    },
    [previewPaintId, previewGlowId, previewRimId, previewFlameId],
  );

  const handlePreviewPaint = useCallback(
    (paintId: string) => {
      setPreviewPaintId(paintId);
      engineRef.current?.setCarAndPaint(previewCarId, paintId, previewGlowId, previewRimId, previewFlameId);
    },
    [previewCarId, previewGlowId, previewRimId, previewFlameId],
  );

  const handlePreviewGlow = useCallback(
    (glowId: string) => {
      setPreviewGlowId(glowId);
      engineRef.current?.setCarAndPaint(previewCarId, previewPaintId, glowId, previewRimId, previewFlameId);
    },
    [previewCarId, previewPaintId, previewRimId, previewFlameId],
  );

  const handlePreviewRim = useCallback(
    (rimId: string) => {
      setPreviewRimId(rimId);
      engineRef.current?.setCarAndPaint(previewCarId, previewPaintId, previewGlowId, rimId, previewFlameId);
    },
    [previewCarId, previewPaintId, previewGlowId, previewFlameId],
  );

  const handlePreviewFlame = useCallback(
    (flameId: string) => {
      setPreviewFlameId(flameId);
      engineRef.current?.setCarAndPaint(previewCarId, previewPaintId, previewGlowId, previewRimId, flameId);
    },
    [previewCarId, previewPaintId, previewGlowId, previewRimId],
  );

  const handleBuyOrEquipCar = useCallback(
    (carId: CarBodyId) => {
      const car = CAR_CATALOG.find((c) => c.id === carId);
      if (!car) return;
      const g = garageRef.current;
      const keptPaint = g.ownedPaints.includes(previewPaintId) ? previewPaintId : g.equippedPaint;
      const keptGlow = g.ownedGlows.includes(previewGlowId) ? previewGlowId : g.equippedGlow;
      const keptRim = g.ownedRims.includes(previewRimId) ? previewRimId : g.equippedRim;
      const keptFlame = g.ownedFlames.includes(previewFlameId) ? previewFlameId : g.equippedFlame;

      if (g.ownedCars.includes(carId)) {
        commitGarage((prev) => ({
          ...prev,
          equippedCar: carId,
          equippedPaint: keptPaint,
          equippedGlow: keptGlow,
          equippedRim: keptRim,
          equippedFlame: keptFlame,
        }));
        setPreviewPaintId(keptPaint);
        setPreviewGlowId(keptGlow);
        setPreviewRimId(keptRim);
        setPreviewFlameId(keptFlame);
        engineRef.current?.setCarAndPaint(carId, keptPaint, keptGlow, keptRim, keptFlame);
        return;
      }
      if (g.coins < car.price) return;
      const nextOwnedCars = [...g.ownedCars, carId];
      const newUnlocks: string[] = [];
      let bonusCoins = 0;
      if (nextOwnedCars.length >= 3 && !g.unlockedAchievements.includes('ach-collector')) {
        newUnlocks.push('ach-collector');
        bonusCoins += 60;
      }
      if (nextOwnedCars.length >= 6 && !g.unlockedAchievements.includes('ach-mogul')) {
        newUnlocks.push('ach-mogul');
        bonusCoins += 140;
      }

      commitGarage((prev) => ({
        ...prev,
        coins: prev.coins - car.price + bonusCoins,
        ownedCars: nextOwnedCars,
        equippedCar: carId,
        equippedPaint: keptPaint,
        equippedGlow: keptGlow,
        equippedRim: keptRim,
        equippedFlame: keptFlame,
        unlockedAchievements:
          newUnlocks.length > 0 ? [...prev.unlockedAchievements, ...newUnlocks] : prev.unlockedAchievements,
      }));
      setPreviewPaintId(keptPaint);
      setPreviewGlowId(keptGlow);
      setPreviewRimId(keptRim);
      setPreviewFlameId(keptFlame);
      engineRef.current?.setCarAndPaint(carId, keptPaint, keptGlow, keptRim, keptFlame);
      engineRef.current?.playPurchaseSound();
      if (newUnlocks.length > 0) {
        pushFloatingCallout(`Trophy Unlocked! +${bonusCoins} coins`, '#fbbf24');
      } else {
        pushFloatingCallout(`Unlocked ${car.name}!`, '#34d399');
      }
    },
    [commitGarage, previewPaintId, previewGlowId, previewRimId, previewFlameId, pushFloatingCallout],
  );

  const handleBuyOrEquipPaint = useCallback(
    (paintId: string) => {
      const paint = PAINT_FINISHES.find((p) => p.id === paintId);
      if (!paint) return;
      const g = garageRef.current;
      if (g.ownedPaints.includes(paintId)) {
        commitGarage((prev) => ({ ...prev, equippedPaint: paintId }));
        engineRef.current?.setCarAndPaint(previewCarId, paintId, previewGlowId, previewRimId, previewFlameId);
        return;
      }
      if (g.coins < paint.price) return;
      const unlockedStyle = !g.unlockedAchievements.includes('ach-style');
      const bonus = unlockedStyle ? 45 : 0;
      commitGarage((prev) => ({
        ...prev,
        coins: prev.coins - paint.price + bonus,
        ownedPaints: [...prev.ownedPaints, paintId],
        equippedPaint: paintId,
        unlockedAchievements: unlockedStyle ? [...prev.unlockedAchievements, 'ach-style'] : prev.unlockedAchievements,
      }));
      engineRef.current?.setCarAndPaint(previewCarId, paintId, previewGlowId, previewRimId, previewFlameId);
      engineRef.current?.playPurchaseSound();
      pushFloatingCallout(
        unlockedStyle ? `${paint.name} + Trophy (+45c)!` : `Unlocked ${paint.name}!`,
        unlockedStyle ? '#fbbf24' : '#34d399',
      );
    },
    [commitGarage, previewCarId, previewGlowId, previewRimId, previewFlameId, pushFloatingCallout],
  );

  const handleBuyOrEquipGlow = useCallback(
    (glowId: string) => {
      const kit = UNDERGLOW_KITS.find((k) => k.id === glowId);
      if (!kit) return;
      const g = garageRef.current;
      if (g.ownedGlows.includes(glowId)) {
        commitGarage((prev) => ({ ...prev, equippedGlow: glowId }));
        engineRef.current?.setCarAndPaint(previewCarId, previewPaintId, glowId, previewRimId, previewFlameId);
        return;
      }
      if (g.coins < kit.price) return;
      const unlockedStyle = !g.unlockedAchievements.includes('ach-style');
      const bonus = unlockedStyle ? 45 : 0;
      commitGarage((prev) => ({
        ...prev,
        coins: prev.coins - kit.price + bonus,
        ownedGlows: [...prev.ownedGlows, glowId],
        equippedGlow: glowId,
        unlockedAchievements: unlockedStyle ? [...prev.unlockedAchievements, 'ach-style'] : prev.unlockedAchievements,
      }));
      engineRef.current?.setCarAndPaint(previewCarId, previewPaintId, glowId, previewRimId, previewFlameId);
      engineRef.current?.playPurchaseSound();
      pushFloatingCallout(
        unlockedStyle ? `${kit.name} + Trophy (+45c)!` : `Unlocked ${kit.name}!`,
        unlockedStyle ? '#fbbf24' : '#34d399',
      );
    },
    [commitGarage, previewCarId, previewPaintId, previewRimId, previewFlameId, pushFloatingCallout],
  );

  const handleBuyOrEquipRim = useCallback(
    (rimId: string) => {
      const rim = RIM_FINISHES.find((r) => r.id === rimId);
      if (!rim) return;
      const g = garageRef.current;
      if (g.ownedRims.includes(rimId)) {
        commitGarage((prev) => ({ ...prev, equippedRim: rimId }));
        engineRef.current?.setCarAndPaint(previewCarId, previewPaintId, previewGlowId, rimId, previewFlameId);
        return;
      }
      if (g.coins < rim.price) return;
      const unlockedStyle = !g.unlockedAchievements.includes('ach-style');
      const bonus = unlockedStyle ? 45 : 0;
      commitGarage((prev) => ({
        ...prev,
        coins: prev.coins - rim.price + bonus,
        ownedRims: [...prev.ownedRims, rimId],
        equippedRim: rimId,
        unlockedAchievements: unlockedStyle ? [...prev.unlockedAchievements, 'ach-style'] : prev.unlockedAchievements,
      }));
      engineRef.current?.setCarAndPaint(previewCarId, previewPaintId, previewGlowId, rimId, previewFlameId);
      engineRef.current?.playPurchaseSound();
      pushFloatingCallout(
        unlockedStyle ? `${rim.name} + Trophy (+45c)!` : `Unlocked ${rim.name}!`,
        unlockedStyle ? '#fbbf24' : '#34d399',
      );
    },
    [commitGarage, previewCarId, previewPaintId, previewGlowId, previewFlameId, pushFloatingCallout],
  );

  const handleBuyOrEquipFlame = useCallback(
    (flameId: string) => {
      const fx = NITRO_FX_KITS.find((f) => f.id === flameId);
      if (!fx) return;
      const g = garageRef.current;
      if (g.ownedFlames.includes(flameId)) {
        commitGarage((prev) => ({ ...prev, equippedFlame: flameId }));
        engineRef.current?.setCarAndPaint(previewCarId, previewPaintId, previewGlowId, previewRimId, flameId);
        return;
      }
      if (g.coins < fx.price) return;
      const unlockedStyle = !g.unlockedAchievements.includes('ach-style');
      const bonus = unlockedStyle ? 45 : 0;
      commitGarage((prev) => ({
        ...prev,
        coins: prev.coins - fx.price + bonus,
        ownedFlames: [...prev.ownedFlames, flameId],
        equippedFlame: flameId,
        unlockedAchievements: unlockedStyle ? [...prev.unlockedAchievements, 'ach-style'] : prev.unlockedAchievements,
      }));
      engineRef.current?.setCarAndPaint(previewCarId, previewPaintId, previewGlowId, previewRimId, flameId);
      engineRef.current?.playPurchaseSound();
      pushFloatingCallout(
        unlockedStyle ? `${fx.name} + Trophy (+45c)!` : `Unlocked ${fx.name}!`,
        unlockedStyle ? '#fbbf24' : '#34d399',
      );
    },
    [commitGarage, previewCarId, previewPaintId, previewGlowId, previewRimId, pushFloatingCallout],
  );

  const handleBuyTuning = useCallback(
    (key: TuningKey) => {
      const meta = TUNING_META.find((m) => m.key === key);
      if (!meta) return;
      const g = garageRef.current;
      const lvl = g.tuning[key];
      if (lvl >= meta.maxLevel) return;
      const price = getTuningPrice(meta, lvl);
      if (g.coins < price) return;
      const nextTuning = { ...g.tuning, [key]: g.tuning[key] + 1 };
      const totalLvls = Object.values(nextTuning).reduce((acc, v) => acc + v, 0);
      const maxLvl = Math.max(0, ...Object.values(nextTuning));
      const newUnlocks: string[] = [];
      let bonusCoins = 0;
      if (totalLvls >= 5 && !g.unlockedAchievements.includes('ach-tuner')) {
        newUnlocks.push('ach-tuner');
        bonusCoins += 45;
      }
      if (maxLvl >= 8 && !g.unlockedAchievements.includes('ach-full-tune')) {
        newUnlocks.push('ach-full-tune');
        bonusCoins += 220;
      }

      commitGarage((prev) => ({
        ...prev,
        coins: prev.coins - price + bonusCoins,
        tuning: nextTuning,
        unlockedAchievements:
          newUnlocks.length > 0 ? [...prev.unlockedAchievements, ...newUnlocks] : prev.unlockedAchievements,
      }));
      engineRef.current?.playPurchaseSound();
      if (newUnlocks.length > 0) {
        pushFloatingCallout(`Trophy Unlocked! +${bonusCoins} coins`, '#fbbf24');
      }
    },
    [commitGarage, pushFloatingCallout],
  );

  const handleToggleMute = useCallback(() => {
    const next = engineRef.current?.toggleMute();
    if (typeof next === 'boolean') setMuted(next);
  }, []);

  const handleStart = useCallback(() => {
    if (copilotTimeoutRef.current !== null) {
      window.clearTimeout(copilotTimeoutRef.current);
    }
    setCopilotMessage(null);
    setFloatingCallouts([]);
    setLastRunStats(null);
    setLastRunRank(null);
    setCrashReport(null);
    const g = garageRef.current;
    engineRef.current?.setShopFlamePreview(false);
    engineRef.current?.setMode(gameMode);
    engineRef.current?.setCarAndPaint(
      g.equippedCar,
      g.equippedPaint,
      g.equippedGlow,
      g.equippedRim,
      g.equippedFlame,
    );
    engineRef.current?.setNextRunFreeShield(gameMode !== 'zen' && g.nextRunFreeShield);
    engineRef.current?.setUpgrade(selectedUpgrade);
    engineRef.current?.startRun();
    if (gameMode !== 'zen' && g.nextRunFreeShield) {
      commitGarage((prev) => ({ ...prev, nextRunFreeShield: false }));
      engineRef.current?.setNextRunFreeShield(false);
    }
  }, [selectedUpgrade, gameMode, commitGarage]);

  const handleReturnMenu = useCallback(() => {
    if (copilotTimeoutRef.current !== null) {
      window.clearTimeout(copilotTimeoutRef.current);
    }
    setCopilotMessage(null);
    setFloatingCallouts([]);
    const g = garageRef.current;
    engineRef.current?.setShopFlamePreview(false);
    engineRef.current?.setCarAndPaint(
      g.equippedCar,
      g.equippedPaint,
      g.equippedGlow,
      g.equippedRim,
      g.equippedFlame,
    );
    engineRef.current?.returnToMenu();
  }, []);

  const handleSelectUpgrade = useCallback((upg: UpgradeCard) => {
    setSelectedUpgrade(upg);
    engineRef.current?.setUpgrade(upg);
  }, []);

  const allThemes = [...BUILTIN_THEMES, ...customThemes];
  const equippedCarSpec = getCarSpec(garage.equippedCar);
  const activeMission = MISSIONS.find((m) => !garage.completedMissions.includes(m.id)) ?? null;
  const todayKey = getTodayKey();
  const yesterdayKey = getYesterdayKey();
  const canClaimDaily = garage.lastDailyClaim !== todayKey;
  const projectedStreak = garage.lastDailyClaim === yesterdayKey ? Math.min(7, garage.dailyStreak + 1) : 1;
  const dailyRewardCoins = DAILY_STREAK_REWARDS[projectedStreak - 1] ?? 25;
  const hasFreeDailySpin = garage.lastFreeSpinDate !== todayKey;
  const freeSpinAvailable = hasFreeDailySpin || garage.bonusSpins > 0;
  const runsUntilFreeSpin = 3 - (garage.totalRuns % 3);

  const nextCarGoal = useMemo(() => {
    const unowned = CAR_CATALOG.filter((c) => !garage.ownedCars.includes(c.id)).sort(
      (a, b) => a.price - b.price,
    );
    return unowned[0] ?? null;
  }, [garage.ownedCars]);

  return (
    <div className="relative h-screen w-screen overflow-hidden bg-[#090c14]">
      <div ref={mountRef} className="absolute inset-0 h-full w-full" />

      {contextLost && (
        <div className="absolute inset-0 z-30 flex items-center justify-center bg-[#090c14] p-6 text-center">
          <div className="max-w-sm space-y-3">
            <h2 className="font-display text-2xl font-bold text-white">Display context lost</h2>
            <p className="text-sm text-slate-400">Your graphics driver reset the WebGL canvas. Reload to keep driving.</p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="rounded-lg bg-white px-5 py-2 text-sm font-semibold text-slate-950 cursor-pointer"
            >
              Reload Game
            </button>
          </div>
        </div>
      )}

      {hud.phase === 'menu' && (
        <MenuOverlay
          themes={allThemes}
          activeTheme={activeTheme}
          mode={gameMode}
          highScore={garage.highScore}
          bankCoins={garage.coins}
          canClaimDaily={canClaimDaily}
          dailyRewardCoins={dailyRewardCoins}
          dailyStreak={garage.dailyStreak}
          freeSpinAvailable={freeSpinAvailable}
          nextRunFreeShield={garage.nextRunFreeShield}
          nextCarGoal={nextCarGoal}
          equippedCarName={equippedCarSpec.name}
          activeMission={activeMission}
          activeUpgrade={selectedUpgrade}
          muted={muted}
          isGeneratingTheme={isGeneratingTheme}
          themeError={themeError}
          showThemeGenerator={hasBackend}
          onSelectTheme={handleSelectTheme}
          onSelectMode={handleSelectMode}
          onGenerateTheme={(p) => void handleGenerateTheme(p)}
          onClaimDaily={handleClaimDaily}
          onOpenWheel={() => setShowWheel(true)}
          onToggleMute={handleToggleMute}
          onOpenShop={handleOpenShop}
          onOpenLeaderboard={() => setShowLeaderboard(true)}
          onStart={handleStart}
        />
      )}

      {hud.phase === 'shop' && (
        <ShopOverlay
          garage={garage}
          theme={activeTheme}
          previewCarId={previewCarId}
          previewPaintId={previewPaintId}
          previewGlowId={previewGlowId}
          previewRimId={previewRimId}
          previewFlameId={previewFlameId}
          onPreviewCar={handlePreviewCar}
          onPreviewPaint={handlePreviewPaint}
          onPreviewGlow={handlePreviewGlow}
          onPreviewRim={handlePreviewRim}
          onPreviewFlame={handlePreviewFlame}
          onBuyOrEquipCar={handleBuyOrEquipCar}
          onBuyOrEquipPaint={handleBuyOrEquipPaint}
          onBuyOrEquipGlow={handleBuyOrEquipGlow}
          onBuyOrEquipRim={handleBuyOrEquipRim}
          onBuyOrEquipFlame={handleBuyOrEquipFlame}
          onBuyTuning={handleBuyTuning}
          onToggleFlamePreview={(active) => engineRef.current?.setShopFlamePreview(active)}
          onClose={handleCloseShop}
          onDrive={handleStart}
        />
      )}

      {(hud.phase === 'playing' || hud.phase === 'paused') && (
        <HudOverlay
          hud={hud}
          theme={activeTheme}
          muted={muted}
          copilotMessage={copilotMessage}
          floatingCallouts={floatingCallouts}
          onTogglePause={() => engineRef.current?.togglePause()}
          onToggleMute={handleToggleMute}
          onCycleCamera={() => engineRef.current?.cycleCamera()}
          onHorn={() => engineRef.current?.triggerHorn()}
          onReturnMenu={handleReturnMenu}
          onFinishRun={() => engineRef.current?.finishRun()}
          onRestart={handleStart}
          onMoveLeft={() => engineRef.current?.moveLane(-1)}
          onMoveRight={() => engineRef.current?.moveLane(1)}
          onBoostStart={() => engineRef.current?.setTouchBoost(true)}
          onBoostEnd={() => engineRef.current?.setTouchBoost(false)}
          onBrakeStart={() => engineRef.current?.setTouchBrake(true)}
          onBrakeEnd={() => engineRef.current?.setTouchBrake(false)}
        />
      )}

      {hud.phase === 'crashed' && lastRunStats && crashReport && (
        <CrashOverlay
          stats={lastRunStats}
          highScore={garage.highScore}
          bankCoins={garage.coins}
          isNewBest={isNewBest}
          lastRunRank={lastRunRank}
          freeSpinReady={freeSpinAvailable}
          runsUntilFreeSpin={runsUntilFreeSpin}
          nextCarGoal={nextCarGoal}
          theme={activeTheme}
          report={crashReport}
          isLoadingReport={isLoadingReport}
          copilotMessage={copilotMessage}
          upgrades={upgradeOffers}
          selectedUpgradeId={selectedUpgrade?.id ?? null}
          onSelectUpgrade={handleSelectUpgrade}
          onOpenShop={handleOpenShop}
          onOpenLeaderboard={() => setShowLeaderboard(true)}
          onOpenWheel={() => setShowWheel(true)}
          onDriveAgain={handleStart}
          onReturnMenu={handleReturnMenu}
        />
      )}

      {showLeaderboard && (
        <LeaderboardOverlay
          entries={garage.leaderboard}
          garage={garage}
          theme={activeTheme}
          onChangePlayerName={(name) =>
            commitGarage((prev) => ({ ...prev, playerName: name.slice(0, 20) }))
          }
          onClearLeaderboard={() =>
            commitGarage((prev) => ({ ...prev, leaderboard: [] }))
          }
          onClose={() => setShowLeaderboard(false)}
        />
      )}

      {showWheel && (
        <LuckyWheelOverlay
          bankCoins={garage.coins}
          hasFreeDailySpin={hasFreeDailySpin}
          bonusSpins={garage.bonusSpins}
          runsUntilFreeSpin={runsUntilFreeSpin}
          theme={activeTheme}
          onSpinComplete={handleSpinComplete}
          onClose={() => setShowWheel(false)}
        />
      )}

      {/* Global floating toast feedback visible on Menu, Shop, Wheel, and Crash screens */}
      {(hud.phase === 'menu' || hud.phase === 'shop' || hud.phase === 'crashed' || showWheel) &&
        floatingCallouts.length > 0 && (
          <div className="pointer-events-none fixed inset-x-0 top-16 z-40 flex flex-col items-center gap-2">
            {floatingCallouts.map((item) => (
              <div
                key={item.id}
                className="animate-toast-fade whitespace-nowrap rounded-lg border border-white/15 bg-[#090d18]/92 px-4 py-1.5 font-display text-base sm:text-lg font-bold shadow-xl"
                style={{ color: item.accent }}
              >
                {item.text}
              </div>
            ))}
          </div>
        )}
    </div>
  );
}
