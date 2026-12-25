import {
  Pause,
  Play,
  Volume2,
  VolumeX,
  Shield,
  Magnet,
  Clock,
  Flame,
  ChevronLeft,
  ChevronRight,
  Camera,
  Megaphone,
} from 'lucide-react';
import type { BiomeTheme, FloatingCallout, HudSnapshot } from '../game/types';

interface HudOverlayProps {
  hud: HudSnapshot;
  theme: BiomeTheme;
  muted: boolean;
  copilotMessage: string | null;
  floatingCallouts: FloatingCallout[];
  onTogglePause: () => void;
  onToggleMute: () => void;
  onCycleCamera: () => void;
  onHorn: () => void;
  onReturnMenu: () => void;
  onFinishRun: () => void;
  onRestart: () => void;
  onMoveLeft: () => void;
  onMoveRight: () => void;
  onBoostStart: () => void;
  onBoostEnd: () => void;
  onBrakeStart: () => void;
  onBrakeEnd: () => void;
}

export function HudOverlay({
  hud,
  theme,
  muted,
  copilotMessage,
  floatingCallouts,
  onTogglePause,
  onToggleMute,
  onCycleCamera,
  onHorn,
  onReturnMenu,
  onFinishRun,
  onRestart,
  onMoveLeft,
  onMoveRight,
  onBoostStart,
  onBoostEnd,
  onBrakeStart,
  onBrakeEnd,
}: HudOverlayProps) {
  const isPaused = hud.phase === 'paused';

  return (
    <div className="pointer-events-none absolute inset-0 z-10 flex flex-col justify-between p-4 sm:p-6">
      {/* Top Corners + Non-blocking Co-Pilot Callout */}
      <div className="flex items-start justify-between gap-4">
        <div className="rounded-lg border border-white/10 bg-[#090d18]/80 px-4 py-2.5 min-w-[164px]">
          <div className="font-mono-num text-2xl sm:text-3xl font-bold leading-none text-white">
            {hud.score.toLocaleString()}
          </div>
          <div className="mt-1.5 flex items-center gap-2 text-xs text-slate-300">
            <span className="font-mono-num">{hud.distance.toLocaleString()} m</span>
            <span aria-hidden="true" className="text-slate-600">·</span>
            <span className="font-mono-num text-amber-300">+{hud.coins} coins</span>
            {hud.mode === 'zen' && (
              <>
                <span aria-hidden="true" className="text-slate-600">·</span>
                <span className="text-emerald-300 font-medium">Zen</span>
              </>
            )}
          </div>

          {hud.mode === 'time_attack' && (
            <div
              className={`mt-2 flex items-center justify-between border-t border-white/10 pt-1.5 text-xs font-semibold ${
                hud.timeRemaining < 10 ? 'text-rose-400' : 'text-amber-300'
              }`}
            >
              <span>Time Left</span>
              <span className="font-mono-num text-base font-bold">
                {Math.floor(Math.max(0, hud.timeRemaining) / 60)}:
                {String(Math.floor(Math.max(0, hud.timeRemaining) % 60)).padStart(2, '0')}
              </span>
            </div>
          )}

          {hud.combo > 1 && (
            <div className="mt-2">
              <div
                className="flex items-center justify-between text-xs font-semibold"
                style={{ color: hud.isFever ? '#22d3ee' : theme.accentColor }}
              >
                <span>{hud.isFever ? '8x FEVER' : `${hud.combo}x Combo`}</span>
                <span className="font-mono-num text-slate-300">{hud.nearMisses} near</span>
              </div>
              <div className="mt-1 h-1 w-full overflow-hidden rounded-full bg-white/10">
                <div
                  className="h-full transition-[width] duration-75"
                  style={{
                    width: `${Math.round(hud.comboTimer * 100)}%`,
                    backgroundColor: hud.isFever ? '#22d3ee' : theme.accentColor,
                  }}
                />
              </div>
            </div>
          )}

          {(hud.shieldActive || hud.magnetTimer > 0 || hud.slowMoTimer > 0) && (
            <div className="mt-2 flex flex-wrap items-center gap-2.5 text-xs font-medium">
              {hud.shieldActive && (
                <span className="flex items-center gap-1 text-sky-300">
                  <Shield className="h-3.5 w-3.5" /> Shield
                </span>
              )}
              {hud.magnetTimer > 0 && (
                <span className="flex items-center gap-1 text-rose-300 font-mono-num">
                  <Magnet className="h-3.5 w-3.5" /> {hud.magnetTimer.toFixed(1)}s
                </span>
              )}
              {hud.slowMoTimer > 0 && (
                <span className="flex items-center gap-1 text-violet-300 font-mono-num">
                  <Clock className="h-3.5 w-3.5" /> {hud.slowMoTimer.toFixed(1)}s
                </span>
              )}
            </div>
          )}
        </div>

        {copilotMessage && !isPaused && (
          <div className="hidden md:block max-w-md rounded-lg border border-white/12 bg-[#090d18]/86 px-4 py-2 text-center shadow-lg">
            <div className="text-[11px] font-medium tracking-wide text-slate-400">Co-Pilot</div>
            <p className="mt-0.5 text-sm font-medium text-slate-100">{copilotMessage}</p>
          </div>
        )}

        <div className="flex items-start gap-2">
          <div className="rounded-lg border border-white/10 bg-[#090d18]/80 px-4 py-2.5 text-right">
            <div className="flex items-baseline justify-end gap-1.5 leading-none">
              <span
                className="font-display font-mono-num text-3xl sm:text-4xl font-bold"
                style={{ color: hud.isBoosting ? theme.laneLineColor : '#ffffff' }}
              >
                {hud.speedKmh}
              </span>
              <span className="text-xs font-medium text-slate-400">km/h</span>
            </div>
            <div className="mt-1.5 text-xs text-slate-400 truncate max-w-[140px]">
              {hud.isAirborne ? 'Airborne!' : `${hud.cameraMode} cam`}
            </div>
          </div>

          <div className="pointer-events-auto flex flex-col gap-1.5">
            <button
              type="button"
              onClick={onTogglePause}
              aria-label={isPaused ? 'Resume game' : 'Pause game'}
              className="flex h-8 w-8 items-center justify-center rounded-lg border border-white/12 bg-[#090d18]/80 text-slate-200 hover:border-white/35 hover:text-white cursor-pointer"
            >
              {isPaused ? <Play className="h-3.5 w-3.5" /> : <Pause className="h-3.5 w-3.5" />}
            </button>
            <button
              type="button"
              onClick={onCycleCamera}
              aria-label="Switch camera view"
              title="Switch camera (C)"
              className="flex h-8 w-8 items-center justify-center rounded-lg border border-white/12 bg-[#090d18]/80 text-slate-200 hover:border-white/35 hover:text-white cursor-pointer"
            >
              <Camera className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={onHorn}
              aria-label="Honk horn"
              title="Horn (H)"
              className="flex h-8 w-8 items-center justify-center rounded-lg border border-white/12 bg-[#090d18]/80 text-slate-200 hover:border-white/35 hover:text-white cursor-pointer"
            >
              <Megaphone className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={onToggleMute}
              aria-label={muted ? 'Unmute audio' : 'Mute audio'}
              className="flex h-8 w-8 items-center justify-center rounded-lg border border-white/12 bg-[#090d18]/80 text-slate-200 hover:border-white/35 hover:text-white cursor-pointer"
            >
              {muted ? <VolumeX className="h-3.5 w-3.5" /> : <Volume2 className="h-3.5 w-3.5" />}
            </button>
          </div>
        </div>
      </div>

      {copilotMessage && !isPaused && (
        <div className="md:hidden mx-auto max-w-xs rounded-lg border border-white/12 bg-[#090d18]/88 px-3.5 py-2 text-center text-xs text-slate-100">
          {copilotMessage}
        </div>
      )}

      <div className="relative flex-1">
        {floatingCallouts.map((item) => (
          <div
            key={item.id}
            className="animate-float-callout absolute left-1/2 top-[22%] whitespace-nowrap font-display text-xl sm:text-2xl font-bold italic tracking-wide drop-shadow-[0_3px_12px_rgba(0,0,0,0.85)]"
            style={{ color: item.accent }}
          >
            {item.text}
          </div>
        ))}

        {hud.isDrafting && !isPaused && (
          <div className="absolute bottom-2 left-1/2 w-48 -translate-x-1/2 rounded-lg border border-cyan-400/40 bg-[#090d18]/86 px-3 py-1.5 text-center">
            <div className="font-display text-[11px] font-bold tracking-wider text-cyan-300">
              SLIPSTREAM
            </div>
            <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-white/10">
              <div
                className="h-full bg-cyan-400 transition-[width] duration-75"
                style={{ width: `${Math.round(hud.draftProgress * 100)}%` }}
              />
            </div>
          </div>
        )}
      </div>

      <div className="flex items-end justify-between gap-3">
        <button
          type="button"
          onClick={onMoveLeft}
          aria-label="Steer left"
          className="pointer-events-auto flex md:hidden h-14 w-14 items-center justify-center rounded-xl border border-white/15 bg-[#090d18]/82 text-white active:scale-95"
        >
          <ChevronLeft className="h-7 w-7" />
        </button>

        <div className="mx-auto flex items-stretch gap-2 w-full max-w-md justify-center">
          {/* Brake Pedal Button */}
          <button
            type="button"
            onPointerDown={(e) => {
              e.preventDefault();
              onBrakeStart();
            }}
            onPointerUp={onBrakeEnd}
            onPointerLeave={onBrakeEnd}
            onPointerCancel={onBrakeEnd}
            onContextMenu={(e) => e.preventDefault()}
            aria-label="Hold to brake"
            className={`pointer-events-auto select-none flex flex-col items-center justify-center rounded-lg border px-4 py-2 text-xs font-bold transition-colors cursor-pointer whitespace-nowrap ${
              hud.isBraking
                ? 'border-rose-400 bg-rose-500/35 text-white'
                : 'border-white/15 bg-[#090d18]/80 text-rose-300 hover:border-rose-400/50'
            }`}
          >
            <span>BRAKE</span>
            <span className="text-[10px] font-normal text-slate-400">S / ↓</span>
          </button>

          {/* Center Nitro Gauge */}
          <div className="flex flex-1 max-w-[240px] flex-col items-center justify-center gap-1.5 rounded-lg border border-white/10 bg-[#090d18]/80 px-4 py-2">
            <div className="flex w-full items-center justify-between text-xs">
              <span className="flex items-center gap-1 font-medium text-slate-200">
                <Flame className="h-3.5 w-3.5" style={{ color: hud.isBoosting ? theme.laneLineColor : theme.accentColor }} />
                Nitro
              </span>
              <span className="font-mono-num text-slate-300">{hud.nitro}%</span>
            </div>
            <div className="h-2 w-full overflow-hidden rounded-full bg-white/10">
              <div
                className="h-full transition-[width] duration-75"
                style={{
                  width: `${hud.nitro}%`,
                  backgroundColor: hud.isBoosting ? theme.laneLineColor : theme.accentColor,
                }}
              />
            </div>
            <div className="pointer-events-auto flex w-full items-center justify-between text-[11px] text-slate-400">
              <span className="hidden sm:inline mx-auto whitespace-nowrap">A/D · S Brake · Space Nitro</span>
              <button
                type="button"
                onPointerDown={(e) => {
                  e.preventDefault();
                  onBoostStart();
                }}
                onPointerUp={onBoostEnd}
                onPointerLeave={onBoostEnd}
                onPointerCancel={onBoostEnd}
                onContextMenu={(e) => e.preventDefault()}
                className="sm:hidden select-none mx-auto text-xs font-semibold text-white cursor-pointer"
              >
                Hold to Boost
              </button>
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={onMoveRight}
          aria-label="Steer right"
          className="pointer-events-auto flex md:hidden h-14 w-14 items-center justify-center rounded-xl border border-white/15 bg-[#090d18]/82 text-white active:scale-95"
        >
          <ChevronRight className="h-7 w-7" />
        </button>
      </div>

      {isPaused && (
        <div className="pointer-events-auto fixed inset-0 z-20 flex items-center justify-center bg-black/55 p-4">
          <div className="w-full max-w-sm rounded-xl border border-white/15 bg-[#0b101d] p-6 text-center shadow-2xl">
            <h2 className="font-display text-3xl font-bold text-white">Paused</h2>
            <p className="mt-1 text-sm text-slate-400">
              {hud.distance.toLocaleString()} m · {hud.score.toLocaleString()} pts
            </p>
            <div className="mt-5 flex flex-col gap-2.5">
              <button
                type="button"
                onClick={onTogglePause}
                className="w-full rounded-lg py-2.5 font-display text-base font-bold text-slate-950 cursor-pointer"
                style={{ backgroundColor: theme.accentColor }}
              >
                Resume
              </button>
              <button
                type="button"
                onClick={onFinishRun}
                className="w-full rounded-lg border border-amber-400/35 bg-amber-500/15 py-2.5 text-sm font-semibold text-amber-200 hover:bg-amber-500/25 cursor-pointer"
              >
                Finish &amp; Bank Coins
              </button>
              <button
                type="button"
                onClick={onRestart}
                className="w-full rounded-lg border border-white/15 bg-white/8 py-2.5 text-sm font-medium text-white hover:bg-white/14 cursor-pointer"
              >
                Restart Run
              </button>
              <button
                type="button"
                onClick={onReturnMenu}
                className="w-full rounded-lg py-2 text-sm text-slate-400 hover:text-white cursor-pointer"
              >
                Discard &amp; Menu
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
