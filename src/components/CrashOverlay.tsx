import { Shield, Flame, Magnet, Gauge, Coins, Clock, Trophy, RotateCcw, Loader2, Check, Car, Sparkles } from 'lucide-react';
import type { BiomeTheme, CarSpec, CrashReport, RunStats, UpgradeCard } from '../game/types';

interface CrashOverlayProps {
  stats: RunStats;
  highScore: number;
  bankCoins: number;
  isNewBest: boolean;
  lastRunRank: number | null;
  freeSpinReady: boolean;
  runsUntilFreeSpin: number;
  nextCarGoal: CarSpec | null;
  theme: BiomeTheme;
  report: CrashReport;
  isLoadingReport: boolean;
  copilotMessage: string | null;
  upgrades: UpgradeCard[];
  selectedUpgradeId: string | null;
  onSelectUpgrade: (upgrade: UpgradeCard) => void;
  onOpenShop: () => void;
  onOpenLeaderboard: () => void;
  onOpenWheel: () => void;
  onDriveAgain: () => void;
  onReturnMenu: () => void;
}

function getUpgradeIcon(effectType: UpgradeCard['effectType']) {
  switch (effectType) {
    case 'start_shield':
      return <Shield className="h-4 w-4 text-sky-300" />;
    case 'nitro_capacity':
      return <Flame className="h-4 w-4 text-amber-300" />;
    case 'magnet_boost':
      return <Magnet className="h-4 w-4 text-rose-300" />;
    case 'handling':
      return <Gauge className="h-4 w-4 text-emerald-300" />;
    case 'coin_value':
      return <Coins className="h-4 w-4 text-yellow-300" />;
    case 'slowmo_duration':
      return <Clock className="h-4 w-4 text-violet-300" />;
    default:
      return <Trophy className="h-4 w-4 text-cyan-300" />;
  }
}

export function CrashOverlay({
  stats,
  highScore,
  bankCoins,
  isNewBest,
  lastRunRank,
  freeSpinReady,
  runsUntilFreeSpin,
  nextCarGoal,
  theme,
  report,
  isLoadingReport,
  copilotMessage,
  upgrades,
  selectedUpgradeId,
  onSelectUpgrade,
  onOpenShop,
  onOpenLeaderboard,
  onOpenWheel,
  onDriveAgain,
  onReturnMenu,
}: CrashOverlayProps) {
  const verdictTone =
    report.verdict === 'APPROVED'
      ? 'text-emerald-300'
      : report.verdict === 'PARTIAL'
        ? 'text-amber-300'
        : report.verdict === 'UNDER REVIEW'
          ? 'text-sky-300'
          : 'text-rose-300';

  const totalEarned = stats.coinsEarnedBank + stats.missionBonusCoins + stats.achievementBonusCoins;
  const isTimeUp = stats.causeOfCrash === 'Checkered Flag';
  const isCleanFinish = stats.causeOfCrash === 'Clean Finish';
  const isCleanEnd = isTimeUp || isCleanFinish;

  return (
    <div className="absolute inset-0 z-20 flex items-center justify-center bg-[#060912]/78 p-4 overflow-y-auto">
      <div className="w-full max-w-3xl rounded-xl border border-white/15 bg-[#0b101d]/96 p-5 sm:p-7 shadow-[0_32px_80px_rgba(0,0,0,0.75)] my-auto">
        <div className="flex flex-wrap items-start justify-between gap-3 border-b border-white/10 pb-4">
          <div>
            <h2 className="font-display text-3xl sm:text-4xl font-bold italic tracking-tight text-white">
              {isTimeUp ? "Time's Up!" : isCleanFinish ? 'Run Complete!' : `Wrecked by ${stats.causeOfCrash}`}
            </h2>
            {copilotMessage && (
              <p className="mt-1 text-sm text-slate-300">{copilotMessage}</p>
            )}
          </div>
          <div className="text-right">
            <div className="text-xs text-slate-400">
              {isNewBest ? 'New Best Score!' : 'Best Score'}
              {lastRunRank !== null && (
                <span className="ml-2 font-mono-num text-amber-300">· Rank #{lastRunRank}</span>
              )}
            </div>
            <div className="font-mono-num text-xl font-bold" style={{ color: isNewBest ? theme.accentColor : '#e2e8f0' }}>
              {highScore.toLocaleString()}
            </div>
          </div>
        </div>

        {/* Stats Row */}
        <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-5 border-b border-white/10 pb-4">
          <div>
            <div className="text-xs text-slate-400">Score</div>
            <div className="font-mono-num text-lg font-bold text-white">{stats.score.toLocaleString()}</div>
          </div>
          <div>
            <div className="text-xs text-slate-400">Distance</div>
            <div className="font-mono-num text-lg font-bold text-white">{stats.distance.toLocaleString()} m</div>
          </div>
          <div>
            <div className="text-xs text-slate-400">Top Speed</div>
            <div className="font-mono-num text-lg font-bold text-white">{stats.topSpeedKmh} km/h</div>
          </div>
          <div>
            <div className="text-xs text-slate-400">Near Misses</div>
            <div className="font-mono-num text-lg font-bold text-white">{stats.nearMisses}</div>
          </div>
          <div>
            <div className="text-xs text-slate-400">Coins Banked</div>
            <div className="font-mono-num text-lg font-bold text-amber-300">+{totalEarned.toLocaleString()}</div>
            {(stats.missionBonusCoins > 0 || stats.achievementBonusCoins > 0) && (
              <div className="font-mono-num text-[10px] text-slate-400">
                {stats.coinsEarnedBank} run
                {stats.missionBonusCoins > 0 ? ` · ${stats.missionBonusCoins} goal` : ''}
                {stats.achievementBonusCoins > 0 ? ` · ${stats.achievementBonusCoins} trophy` : ''}
              </div>
            )}
          </div>
        </div>

        {/* Completed Missions Highlight */}
        {stats.completedMissionTitles.length > 0 && (
          <div className="mt-3 rounded-lg border border-emerald-400/25 bg-emerald-500/10 px-4 py-2 text-xs text-emerald-200">
            <span className="font-semibold">Goal completed:</span>{' '}
            {stats.completedMissionTitles.join(' · ')}{' '}
            <span className="font-mono-num text-amber-300">(+{stats.missionBonusCoins} bonus coins)</span>
          </div>
        )}

        {/* Unlocked Achievements Highlight */}
        {stats.unlockedAchievementTitles.length > 0 && (
          <div className="mt-2 rounded-lg border border-amber-400/30 bg-amber-500/10 px-4 py-2 text-xs text-amber-100">
            <span className="font-semibold">Trophy unlocked:</span>{' '}
            {stats.unlockedAchievementTitles.join(' · ')}{' '}
            <span className="font-mono-num text-amber-300">(+{stats.achievementBonusCoins} bonus coins)</span>
          </div>
        )}

        {/* Insurance Claim Report */}
        <div className="mt-4 rounded-lg border border-white/10 bg-[#070b14] p-4">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <div className="flex items-center gap-2 text-slate-400">
              <span className="font-mono-num text-slate-200">{report.claimNumber}</span>
              <span aria-hidden="true">·</span>
              <span>{isCleanEnd ? report.adjusterName : `Adjuster: ${report.adjusterName}`}</span>
              {isLoadingReport && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="inline-flex items-center gap-1 text-slate-300">
                    <Loader2 className="h-3 w-3 animate-spin" /> Reviewing claim
                  </span>
                </>
              )}
            </div>
            <div className={`font-display text-sm font-bold tracking-wide ${verdictTone}`}>
              {isCleanEnd ? 'CLEAN FINISH' : `${report.verdict} · ${report.faultPercentage}% Fault`}
            </div>
          </div>

          <p className="mt-2.5 text-sm leading-relaxed text-slate-200">{report.summary}</p>
          <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-400">
            <div>
              Estimated payout: <span className="font-medium text-slate-200">{report.payoutEstimate}</span>
              <span aria-hidden="true" className="mx-2">·</span>
              Garage balance: <span className="font-mono-num text-amber-300">{bankCoins.toLocaleString()} coins</span>
            </div>
            <span className="font-mono-num text-slate-300">
              {freeSpinReady
                ? 'Free Pit Spin ready!'
                : `${runsUntilFreeSpin} run${runsUntilFreeSpin === 1 ? '' : 's'} to free spin`}
            </span>
          </div>
          {nextCarGoal && (
            <div className="mt-2.5 flex items-center gap-2.5 border-t border-white/10 pt-2.5 text-xs">
              <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-white/10">
                <div
                  className="h-full transition-[width] duration-300"
                  style={{
                    width: `${Math.min(100, Math.round((bankCoins / nextCarGoal.price) * 100))}%`,
                    backgroundColor: theme.accentColor,
                  }}
                />
              </div>
              <span className="font-mono-num text-slate-300 shrink-0">
                {bankCoins >= nextCarGoal.price
                  ? `Can buy ${nextCarGoal.name}!`
                  : `${(nextCarGoal.price - bankCoins).toLocaleString()}c to ${nextCarGoal.name}`}
              </span>
            </div>
          )}
        </div>

        {/* 3 Upgrade Cards */}
        <div className="mt-5">
          <div className="text-xs font-medium text-slate-400">Choose 1 upgrade for your next run</div>
          <div className="mt-2.5 grid grid-cols-1 gap-3 sm:grid-cols-3">
            {upgrades.map((upg) => {
              const selected = upg.id === selectedUpgradeId;
              return (
                <button
                  key={upg.id}
                  type="button"
                  onClick={() => onSelectUpgrade(upg)}
                  className={`flex flex-col items-start rounded-lg border p-3.5 text-left transition-colors cursor-pointer ${
                    selected
                      ? 'border-white/70 bg-white/12'
                      : 'border-white/10 bg-white/[0.03] hover:border-white/30 hover:bg-white/[0.06]'
                  }`}
                >
                  <div className="flex w-full items-center justify-between gap-2">
                    <span className="flex items-center gap-2 font-display text-base font-bold text-white">
                      {getUpgradeIcon(upg.effectType)}
                      {upg.name}
                    </span>
                    {selected && <Check className="h-4 w-4 shrink-0 text-white" />}
                  </div>
                  <div className="mt-1.5 text-xs font-semibold" style={{ color: theme.laneLineColor }}>
                    {upg.statLine}
                  </div>
                  <p className="mt-1 text-xs leading-snug text-slate-400">{upg.description}</p>
                </button>
              );
            })}
          </div>
        </div>

        {/* Actions */}
        <div className="mt-6 flex flex-col-reverse gap-2.5 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={onReturnMenu}
              className="rounded-lg border border-white/15 bg-white/5 px-4 py-2.5 text-sm font-medium text-slate-200 transition-colors hover:bg-white/12 cursor-pointer"
            >
              Change Biome
            </button>
            <button
              type="button"
              onClick={onOpenShop}
              className="flex items-center gap-1.5 rounded-lg border border-white/15 bg-white/8 px-4 py-2.5 text-sm font-medium text-white transition-colors hover:bg-white/15 cursor-pointer"
            >
              <Car className="h-4 w-4" style={{ color: theme.accentColor }} />
              Car Shop
            </button>
            <button
              type="button"
              onClick={onOpenLeaderboard}
              className="flex items-center gap-1.5 rounded-lg border border-white/15 bg-white/8 px-3.5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-white/15 cursor-pointer"
            >
              <Trophy className="h-4 w-4 text-amber-400" />
              Top 100
            </button>
            <button
              type="button"
              onClick={onOpenWheel}
              className={`flex items-center gap-1.5 rounded-lg border px-3.5 py-2.5 text-sm font-medium transition-colors cursor-pointer ${
                freeSpinReady
                  ? 'border-amber-400/55 bg-amber-500/20 text-amber-100 hover:bg-amber-500/30'
                  : 'border-white/15 bg-white/8 text-white hover:bg-white/15'
              }`}
            >
              <Sparkles className="h-4 w-4 text-amber-300" />
              {freeSpinReady ? 'Free Spin' : 'Wheel'}
            </button>
          </div>

          <button
            type="button"
            onClick={onDriveAgain}
            className="flex items-center justify-center gap-2 rounded-lg px-8 py-3 font-display text-base font-bold tracking-wide text-slate-950 transition-transform active:scale-[0.98] hover:brightness-110 cursor-pointer"
            style={{ backgroundColor: theme.accentColor }}
          >
            <RotateCcw className="h-4 w-4" />
            Drive Again
          </button>
        </div>
      </div>
    </div>
  );
}
