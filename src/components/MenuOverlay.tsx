import { useState, type FormEvent } from 'react';
import { Volume2, VolumeX, Wand2, Play, Loader2, Car, Coins, Target, Trophy, Gift, Sparkles, Shield } from 'lucide-react';
import type { BiomeTheme, CarSpec, GameMode, MissionDef, UpgradeCard } from '../game/types';

interface MenuOverlayProps {
  themes: BiomeTheme[];
  activeTheme: BiomeTheme;
  mode: GameMode;
  highScore: number;
  bankCoins: number;
  canClaimDaily: boolean;
  dailyRewardCoins: number;
  dailyStreak: number;
  freeSpinAvailable: boolean;
  nextRunFreeShield: boolean;
  nextCarGoal: CarSpec | null;
  equippedCarName: string;
  activeMission: MissionDef | null;
  activeUpgrade: UpgradeCard | null;
  muted: boolean;
  isGeneratingTheme: boolean;
  themeError: string | null;
  showThemeGenerator?: boolean;
  onSelectTheme: (theme: BiomeTheme) => void;
  onSelectMode: (mode: GameMode) => void;
  onGenerateTheme: (prompt: string) => void;
  onClaimDaily: () => void;
  onOpenWheel: () => void;
  onToggleMute: () => void;
  onOpenShop: () => void;
  onOpenLeaderboard: () => void;
  onStart: () => void;
}

const MODE_OPTIONS: { id: GameMode; label: string; hint: string }[] = [
  { id: 'endless', label: 'Endless', hint: 'Classic high-score run' },
  { id: 'time_attack', label: 'Time Attack', hint: '60s clock, -4s per crash' },
  { id: 'zen', label: 'Zen', hint: 'Relaxed zero-crash cruise' },
];

export function MenuOverlay({
  themes,
  activeTheme,
  mode,
  highScore,
  bankCoins,
  canClaimDaily,
  dailyRewardCoins,
  dailyStreak,
  freeSpinAvailable,
  nextRunFreeShield,
  nextCarGoal,
  equippedCarName,
  activeMission,
  activeUpgrade,
  muted,
  isGeneratingTheme,
  themeError,
  showThemeGenerator = true,
  onSelectTheme,
  onSelectMode,
  onGenerateTheme,
  onClaimDaily,
  onOpenWheel,
  onToggleMute,
  onOpenShop,
  onOpenLeaderboard,
  onStart,
}: MenuOverlayProps) {
  const [prompt, setPrompt] = useState('');

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const cleaned = prompt.trim();
    if (!cleaned || isGeneratingTheme) return;
    onGenerateTheme(cleaned);
    setPrompt('');
  };

  return (
    <div className="pointer-events-none absolute inset-0 z-10 flex flex-col justify-between p-5 sm:p-8">
      {/* Top bar: minimal brand + coin bank + Car Shop + mute */}
      <div className="flex items-start justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl sm:text-5xl font-bold italic tracking-tight text-white drop-shadow-[0_4px_20px_rgba(0,0,0,0.7)]">
            CAR RACER <span style={{ color: activeTheme.accentColor }}>3D</span>
          </h1>
          <div className="mt-1 flex flex-wrap items-center gap-x-2.5 gap-y-0.5 text-xs sm:text-sm text-slate-300 drop-shadow">
            <span>Made by Erwan Garcia</span>
            <span aria-hidden="true" className="text-slate-500">·</span>
            <span>{equippedCarName}</span>
            {highScore > 0 && (
              <>
                <span aria-hidden="true" className="text-slate-500">·</span>
                <span className="font-mono-num text-slate-200">Best {highScore.toLocaleString()}</span>
              </>
            )}
          </div>
          {activeMission && (
            <div className="mt-2 inline-flex items-center gap-2 text-xs text-slate-200 drop-shadow">
              <Target className="h-3.5 w-3.5 text-amber-300 shrink-0" />
              <span>Goal: {activeMission.title}</span>
              <span aria-hidden="true" className="text-slate-500">·</span>
              <span className="font-mono-num text-amber-300">+{activeMission.rewardCoins} coins</span>
            </div>
          )}
          {nextCarGoal && (
            <div className="mt-1.5 flex max-w-xs items-center gap-2 text-[11px] text-slate-300 drop-shadow">
              <div className="h-1.5 w-24 overflow-hidden rounded-full bg-white/15 shrink-0">
                <div
                  className="h-full transition-[width] duration-300"
                  style={{
                    width: `${Math.min(100, Math.round((bankCoins / nextCarGoal.price) * 100))}%`,
                    backgroundColor: activeTheme.accentColor,
                  }}
                />
              </div>
              <span className="truncate font-mono-num">
                {bankCoins >= nextCarGoal.price
                  ? `Ready to buy ${nextCarGoal.name}!`
                  : `${(nextCarGoal.price - bankCoins).toLocaleString()}c to ${nextCarGoal.name}`}
              </span>
            </div>
          )}
        </div>

        <div className="pointer-events-auto flex flex-wrap items-center justify-end gap-2">
          {canClaimDaily && (
            <button
              type="button"
              onClick={onClaimDaily}
              title={`Day ${dailyStreak + 1} Daily Bonus`}
              className="flex items-center gap-1.5 rounded-lg border border-amber-400/50 bg-amber-500/20 px-3 py-2 text-xs sm:text-sm font-semibold text-amber-200 transition-colors hover:bg-amber-500/30 cursor-pointer whitespace-nowrap"
            >
              <Gift className="h-4 w-4 text-amber-300" />
              <span className="font-mono-num">+{dailyRewardCoins}</span>
            </button>
          )}

          <button
            type="button"
            onClick={onOpenWheel}
            aria-label="Open Pit Wheel"
            className={`flex items-center gap-1.5 rounded-lg border px-3 py-2 text-xs sm:text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap ${
              freeSpinAvailable
                ? 'border-amber-400/60 bg-amber-500/20 text-amber-100 hover:bg-amber-500/30'
                : 'border-white/18 bg-[#0b101d]/86 text-slate-200 hover:border-white/40'
            }`}
          >
            <Sparkles className={`h-4 w-4 ${freeSpinAvailable ? 'text-amber-300' : 'text-slate-400'}`} />
            <span className="hidden sm:inline">{freeSpinAvailable ? 'Free Spin' : 'Wheel'}</span>
          </button>

          <div className="flex items-center gap-1.5 rounded-lg border border-white/15 bg-[#0b101d]/82 px-2.5 sm:px-3 py-2 text-xs sm:text-sm font-bold text-white">
            <Coins className="h-3.5 w-3.5 sm:h-4 sm:w-4 text-amber-400 shrink-0" />
            <span className="font-mono-num">{bankCoins.toLocaleString()}</span>
          </div>

          <button
            type="button"
            onClick={onOpenLeaderboard}
            aria-label="Open Top 100 leaderboard"
            className="flex items-center gap-1.5 rounded-lg border border-white/18 bg-[#0b101d]/86 px-3 py-2 text-xs sm:text-sm font-semibold text-white transition-colors hover:border-white/40 cursor-pointer whitespace-nowrap"
          >
            <Trophy className="h-4 w-4 text-amber-400" />
            <span className="hidden sm:inline">Top 100</span>
          </button>

          <button
            type="button"
            onClick={onOpenShop}
            className="flex items-center gap-2 rounded-lg border border-white/18 bg-[#0b101d]/86 px-3.5 py-2 text-xs sm:text-sm font-semibold text-white transition-colors hover:border-white/40 cursor-pointer whitespace-nowrap"
          >
            <Car className="h-4 w-4" style={{ color: activeTheme.accentColor }} />
            Car Shop
          </button>

          <button
            type="button"
            onClick={onToggleMute}
            aria-label={muted ? 'Unmute audio' : 'Mute audio'}
            className="flex h-10 w-10 items-center justify-center rounded-lg border border-white/15 bg-[#0b101d]/82 text-slate-200 transition-colors hover:border-white/35 hover:text-white cursor-pointer"
          >
            {muted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
          </button>
        </div>
      </div>

      {/* Bottom anchored Biome Studio & Launch Bar */}
      <div className="pointer-events-auto mx-auto w-full max-w-4xl rounded-xl border border-white/12 bg-[#090d18]/88 p-4 sm:p-5 shadow-[0_24px_64px_rgba(0,0,0,0.65)]">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <div className="min-w-0 flex-1 space-y-3">
            {/* Mode Selector + Theme Presets */}
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="inline-flex items-center gap-1 rounded-lg border border-white/10 bg-[#050811]/75 p-1">
                {MODE_OPTIONS.map((opt) => {
                  const active = mode === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => onSelectMode(opt.id)}
                      title={opt.hint}
                      className={`rounded-md px-3 py-1 text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                        active
                          ? 'bg-white/16 text-white'
                          : 'text-slate-400 hover:text-white'
                      }`}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>
              <span className="text-xs text-slate-400">
                {MODE_OPTIONS.find((m) => m.id === mode)?.hint}
              </span>
            </div>

            <div className="custom-scroll flex items-center gap-2 overflow-x-auto pb-1">
              {themes.map((t) => {
                const selected = t.id === activeTheme.id;
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => onSelectTheme(t)}
                    className={`flex items-center gap-2 rounded-lg border px-3 py-1.5 text-xs sm:text-sm font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                      selected
                        ? 'border-white/60 bg-white/12 text-white'
                        : 'border-white/10 bg-white/[0.03] text-slate-300 hover:border-white/25 hover:text-white'
                    }`}
                  >
                    <span
                      className="h-2.5 w-2.5 rounded-sm shrink-0"
                      style={{ backgroundColor: t.accentColor }}
                      aria-hidden="true"
                    />
                    {t.name}
                  </button>
                );
              })}
            </div>

            {showThemeGenerator && (
              <form onSubmit={handleSubmit} className="flex items-center gap-2">
                <input
                  type="text"
                  value={prompt}
                  onChange={(e) => setPrompt(e.target.value)}
                  maxLength={100}
                  placeholder="Describe a custom highway (e.g. icy mountain pass, neon rain)..."
                  aria-label="Custom highway biome prompt"
                  className="min-w-0 flex-1 rounded-lg border border-white/12 bg-[#050811]/90 px-3 py-2 text-sm text-white placeholder-slate-400 outline-none transition-colors focus:border-white/40"
                />
                <button
                  type="submit"
                  disabled={isGeneratingTheme || prompt.trim().length < 2}
                  className="flex shrink-0 items-center gap-1.5 rounded-lg border border-white/15 bg-white/10 px-3.5 py-2 text-sm font-medium text-white whitespace-nowrap transition-colors hover:bg-white/20 disabled:cursor-not-allowed disabled:opacity-45 cursor-pointer"
                >
                  {isGeneratingTheme ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Wand2 className="h-4 w-4" />
                  )}
                  {isGeneratingTheme ? 'Generating' : 'Generate'}
                </button>
              </form>
            )}

            {themeError ? (
              <p className="text-xs text-rose-300">{themeError}</p>
            ) : (
              <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-slate-400">
                <span>{activeTheme.vibeNote}</span>
                {activeUpgrade && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span className="text-amber-300">Equipped: {activeUpgrade.name}</span>
                  </>
                )}
                {nextRunFreeShield && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span className="inline-flex items-center gap-1 text-sky-300">
                      <Shield className="h-3 w-3" /> Free Shield Ready
                    </span>
                  </>
                )}
                <span aria-hidden="true">·</span>
                <span>A/D Steer · S Brake · Space Nitro · C Cam · H Horn</span>
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={onStart}
            className="flex w-full lg:w-auto shrink-0 items-center justify-center gap-2.5 rounded-lg px-9 py-3.5 font-display text-lg font-bold tracking-wide text-slate-950 transition-transform active:scale-[0.98] hover:brightness-110 cursor-pointer whitespace-nowrap"
            style={{ backgroundColor: activeTheme.accentColor }}
          >
            <Play className="h-5 w-5 fill-current" />
            Drive
          </button>
        </div>
      </div>
    </div>
  );
}
