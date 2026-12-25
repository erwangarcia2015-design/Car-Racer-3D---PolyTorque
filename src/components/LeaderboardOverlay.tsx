import { useMemo, useState } from 'react';
import { Trophy, X, Trash2, Award, Check, Lock, Search } from 'lucide-react';
import { ACHIEVEMENTS, type BiomeTheme, type GarageSave, type LeaderboardEntry } from '../game/types';

interface LeaderboardOverlayProps {
  entries: LeaderboardEntry[];
  garage: GarageSave;
  theme: BiomeTheme;
  onChangePlayerName: (name: string) => void;
  onClearLeaderboard: () => void;
  onClose: () => void;
}

type BoardTab = 'scores' | 'trophies';

function getAchievementProgress(id: string, g: GarageSave): number {
  const totalTuneLvls = Object.values(g.tuning).reduce((acc, v) => acc + v, 0);
  const maxTuneLvl = Math.max(0, ...Object.values(g.tuning));
  const hasStylePurchase =
    g.ownedPaints.length > 2 ||
    g.ownedGlows.length > 2 ||
    g.ownedRims.length > 1 ||
    g.ownedFlames.length > 1;

  switch (id) {
    case 'ach-first-run':
    case 'ach-runs-10':
    case 'ach-runs-50':
      return g.totalRuns;
    case 'ach-1000m':
    case 'ach-dist-3000':
    case 'ach-dist-6000':
      return g.bestDistance;
    case 'ach-score-5k':
    case 'ach-score-25k':
    case 'ach-score-100k':
      return g.highScore;
    case 'ach-speed-280':
    case 'ach-speed-340':
      return g.maxSpeedEver;
    case 'ach-streak-3':
      return g.dailyStreak;
    case 'ach-spinner':
      return g.spinsUsed;
    case 'ach-style':
      return hasStylePurchase ? 1 : 0;
    case 'ach-tuner':
      return totalTuneLvls;
    case 'ach-full-tune':
      return maxTuneLvl;
    case 'ach-collector':
    case 'ach-mogul':
      return g.ownedCars.length;
    default:
      return 0;
  }
}

export function LeaderboardOverlay({
  entries,
  garage,
  theme,
  onChangePlayerName,
  onClearLeaderboard,
  onClose,
}: LeaderboardOverlayProps) {
  const [tab, setTab] = useState<BoardTab>('scores');
  const [query, setQuery] = useState('');

  const unlockedAchievements = garage.unlockedAchievements;

  const rankedEntries = useMemo(() => {
    const q = query.trim().toLowerCase();
    return entries
      .map((entry, idx) => ({ entry, rank: idx + 1 }))
      .filter(({ entry }) => {
        if (!q) return true;
        return (
          entry.driver.toLowerCase().includes(q) ||
          entry.carName.toLowerCase().includes(q) ||
          entry.themeName.toLowerCase().includes(q)
        );
      });
  }, [entries, query]);

  return (
    <div className="absolute inset-0 z-30 flex items-center justify-center bg-[#060912]/78 p-4 overflow-y-auto">
      <div className="w-full max-w-3xl rounded-xl border border-white/15 bg-[#0b101d]/96 p-5 sm:p-7 shadow-[0_32px_80px_rgba(0,0,0,0.75)] my-auto">
        {/* Header */}
        <div className="flex items-start justify-between gap-4 border-b border-white/10 pb-4">
          <div className="flex items-center gap-3">
            {tab === 'scores' ? (
              <Trophy className="h-6 w-6 text-amber-400 shrink-0" />
            ) : (
              <Award className="h-6 w-6 text-amber-400 shrink-0" />
            )}
            <div>
              <h2 className="font-display text-2xl sm:text-3xl font-bold text-white">
                {tab === 'scores' ? 'Top 100 Leaderboard' : 'Trophies'}
              </h2>
              <p className="text-xs text-slate-400 font-mono-num">
                {tab === 'scores'
                  ? `${entries.length}/100 runs saved on this device · ${garage.totalRuns} total drives`
                  : `${unlockedAchievements.length} of ${ACHIEVEMENTS.length} unlocked · ${garage.lifetimeDistance.toLocaleString()}m lifetime`}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close leaderboard"
            className="flex h-9 w-9 items-center justify-center rounded-lg border border-white/15 bg-white/5 text-slate-300 hover:border-white/35 hover:text-white cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Tabs */}
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
          <div className="inline-flex items-center gap-1 rounded-lg bg-white/[0.04] p-1">
            <button
              type="button"
              onClick={() => setTab('scores')}
              className={`rounded-md px-3.5 py-1.5 text-xs sm:text-sm font-medium transition-colors cursor-pointer ${
                tab === 'scores' ? 'bg-white/15 text-white' : 'text-slate-400 hover:text-white'
              }`}
            >
              Top 100 ({entries.length})
            </button>
            <button
              type="button"
              onClick={() => setTab('trophies')}
              className={`rounded-md px-3.5 py-1.5 text-xs sm:text-sm font-medium transition-colors cursor-pointer ${
                tab === 'trophies' ? 'bg-white/15 text-white' : 'text-slate-400 hover:text-white'
              }`}
            >
              Trophies ({unlockedAchievements.length}/{ACHIEVEMENTS.length})
            </button>
          </div>

          {tab === 'scores' && entries.length > 0 && (
            <button
              type="button"
              onClick={onClearLeaderboard}
              className="flex items-center gap-1.5 text-xs text-slate-400 hover:text-rose-300 transition-colors cursor-pointer"
            >
              <Trash2 className="h-3.5 w-3.5" />
              Clear scores
            </button>
          )}
        </div>

        {tab === 'scores' ? (
          <>
            {/* Driver Name + Search Filter */}
            <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
              <label className="flex items-center gap-2 text-xs sm:text-sm text-slate-300">
                <span>Driver</span>
                <input
                  type="text"
                  value={garage.playerName}
                  maxLength={20}
                  onChange={(e) => onChangePlayerName(e.target.value)}
                  placeholder="Your name"
                  className="w-36 sm:w-44 rounded-lg border border-white/15 bg-[#060a14] px-3 py-1.5 text-sm text-white outline-none focus:border-white/40"
                />
              </label>

              {entries.length > 0 && (
                <div className="relative flex-1 min-w-[160px] max-w-[230px]">
                  <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-500" />
                  <input
                    type="text"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder="Filter driver, car, biome..."
                    className="w-full rounded-lg border border-white/12 bg-[#060a14] pl-8 pr-3 py-1.5 text-xs text-white placeholder-slate-500 outline-none focus:border-white/35"
                  />
                </div>
              )}
            </div>

            {/* Scores Table (Scrollable up to 100 entries) */}
            <div className="custom-scroll mt-4 max-h-[48vh] overflow-y-auto overflow-x-auto pr-1">
              {entries.length === 0 ? (
                <div className="rounded-lg border border-white/10 bg-[#070b14] py-10 text-center text-sm text-slate-400">
                  No runs recorded yet. Hit Drive to claim #1 of the Top 100!
                </div>
              ) : rankedEntries.length === 0 ? (
                <div className="rounded-lg border border-white/10 bg-[#070b14] py-8 text-center text-sm text-slate-400">
                  No runs match &ldquo;{query}&rdquo;.
                </div>
              ) : (
                <table className="w-full text-left text-sm">
                  <thead className="sticky top-0 bg-[#0b101d]">
                    <tr className="border-b border-white/10 text-xs text-slate-400">
                      <th className="py-2 pr-3 font-medium">Rank</th>
                      <th className="py-2 pr-3 font-medium">Driver</th>
                      <th className="py-2 pr-3 font-medium hidden sm:table-cell">Car</th>
                      <th className="py-2 pr-3 font-medium text-right">Distance</th>
                      <th className="py-2 pr-3 font-medium text-right hidden md:table-cell">Speed</th>
                      <th className="py-2 font-medium text-right">Score</th>
                    </tr>
                  </thead>
                  <tbody>
                    {rankedEntries.map(({ entry, rank }) => {
                      const isPodium = rank <= 3;
                      const isTop10 = rank <= 10;
                      const rankColor =
                        rank === 1
                          ? '#fbbf24'
                          : rank === 2
                            ? '#e2e8f0'
                            : rank === 3
                              ? '#fb923c'
                              : isTop10
                                ? '#38bdf8'
                                : '#64748b';
                      return (
                        <tr
                          key={entry.id}
                          className={`border-b border-white/[0.06] last:border-b-0 hover:bg-white/[0.04] ${
                            isPodium ? 'bg-white/[0.025]' : ''
                          }`}
                        >
                          <td className="py-2.5 pr-3 font-mono-num font-bold whitespace-nowrap" style={{ color: rankColor }}>
                            #{rank}
                          </td>
                          <td className="py-2.5 pr-3">
                            <div className="flex items-center gap-1.5">
                              <span className="font-medium text-white truncate max-w-[130px]">{entry.driver}</span>
                              {entry.mode === 'time_attack' && (
                                <span className="rounded bg-amber-500/20 px-1.5 py-0.5 text-[9px] font-bold text-amber-300">
                                  60s
                                </span>
                              )}
                            </div>
                            <div className="text-[11px] text-slate-500 truncate max-w-[150px]">{entry.themeName}</div>
                          </td>
                          <td className="py-2.5 pr-3 text-slate-300 hidden sm:table-cell truncate max-w-[120px]">
                            {entry.carName}
                          </td>
                          <td className="py-2.5 pr-3 text-right font-mono-num text-slate-300 whitespace-nowrap">
                            {entry.distance.toLocaleString()} m
                          </td>
                          <td className="py-2.5 pr-3 text-right font-mono-num text-slate-400 hidden md:table-cell whitespace-nowrap">
                            {entry.topSpeedKmh} km/h
                          </td>
                          <td
                            className="py-2.5 text-right font-mono-num font-bold whitespace-nowrap"
                            style={{ color: rank === 1 ? theme.accentColor : '#ffffff' }}
                          >
                            {entry.score.toLocaleString()}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              )}
            </div>
          </>
        ) : (
          <div className="custom-scroll mt-4 grid max-h-[54vh] grid-cols-1 gap-2.5 overflow-y-auto pr-1 sm:grid-cols-2">
            {ACHIEVEMENTS.map((ach) => {
              const unlocked = unlockedAchievements.includes(ach.id);
              const progressVal = getAchievementProgress(ach.id, garage);
              const hasTrackableBar = !unlocked && ach.target && progressVal > 0;
              const pct = ach.target ? Math.min(100, Math.round((progressVal / ach.target) * 100)) : 0;

              return (
                <div
                  key={ach.id}
                  className={`flex flex-col justify-between gap-2 rounded-lg border p-3.5 ${
                    unlocked
                      ? 'border-amber-400/40 bg-amber-500/10'
                      : 'border-white/10 bg-white/[0.02] opacity-85'
                  }`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-start gap-2.5">
                      {unlocked ? (
                        <Check className="mt-0.5 h-4 w-4 shrink-0 text-amber-300" />
                      ) : (
                        <Lock className="mt-0.5 h-4 w-4 shrink-0 text-slate-500" />
                      )}
                      <div>
                        <div className="font-display text-sm font-bold text-white">{ach.title}</div>
                        <div className="mt-0.5 text-xs text-slate-400">{ach.description}</div>
                      </div>
                    </div>
                    <span
                      className={`shrink-0 font-mono-num text-xs font-semibold ${
                        unlocked ? 'text-amber-300' : 'text-slate-400'
                      }`}
                    >
                      +{ach.rewardCoins}
                    </span>
                  </div>
                  {hasTrackableBar && ach.target && (
                    <div className="flex items-center gap-2 pl-6">
                      <div className="h-1 flex-1 overflow-hidden rounded-full bg-white/10">
                        <div className="h-full bg-amber-400/80" style={{ width: `${pct}%` }} />
                      </div>
                      <span className="font-mono-num text-[10px] text-slate-400">
                        {Math.min(progressVal, ach.target).toLocaleString()}/{ach.target.toLocaleString()}
                      </span>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}

