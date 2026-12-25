import { useState } from 'react';
import { ArrowLeft, Coins, Check, Lock, Play, Shield } from 'lucide-react';
import {
  CAR_CATALOG,
  NITRO_FX_KITS,
  PAINT_FINISHES,
  RIM_FINISHES,
  TUNING_META,
  UNDERGLOW_KITS,
  getTuningPrice,
  type BiomeTheme,
  type CarBodyId,
  type GarageSave,
  type TuningKey,
} from '../game/types';

interface ShopOverlayProps {
  garage: GarageSave;
  theme: BiomeTheme;
  previewCarId: CarBodyId;
  previewPaintId: string;
  previewGlowId: string;
  previewRimId: string;
  previewFlameId: string;
  onPreviewCar: (carId: CarBodyId) => void;
  onPreviewPaint: (paintId: string) => void;
  onPreviewGlow: (glowId: string) => void;
  onPreviewRim: (rimId: string) => void;
  onPreviewFlame: (flameId: string) => void;
  onBuyOrEquipCar: (carId: CarBodyId) => void;
  onBuyOrEquipPaint: (paintId: string) => void;
  onBuyOrEquipGlow: (glowId: string) => void;
  onBuyOrEquipRim: (rimId: string) => void;
  onBuyOrEquipFlame: (flameId: string) => void;
  onBuyTuning: (key: TuningKey) => void;
  onToggleFlamePreview: (active: boolean) => void;
  onClose: () => void;
  onDrive: () => void;
}

type ShopTab = 'cars' | 'paint' | 'glow' | 'rims' | 'flames' | 'tuning';

function StatBar({ label, value, color }: { label: string; value: number; color: string }) {
  return (
    <div className="flex items-center gap-2 text-[11px]">
      <span className="w-16 text-slate-400">{label}</span>
      <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-white/10">
        <div
          className="h-full transition-[width] duration-200"
          style={{ width: `${value * 10}%`, backgroundColor: color }}
        />
      </div>
      <span className="w-4 text-right font-mono-num text-slate-300">{value}</span>
    </div>
  );
}

export function ShopOverlay({
  garage,
  theme,
  previewCarId,
  previewPaintId,
  previewGlowId,
  previewRimId,
  previewFlameId,
  onPreviewCar,
  onPreviewPaint,
  onPreviewGlow,
  onPreviewRim,
  onPreviewFlame,
  onBuyOrEquipCar,
  onBuyOrEquipPaint,
  onBuyOrEquipGlow,
  onBuyOrEquipRim,
  onBuyOrEquipFlame,
  onBuyTuning,
  onToggleFlamePreview,
  onClose,
  onDrive,
}: ShopOverlayProps) {
  const [tab, setTab] = useState<ShopTab>('cars');

  const switchTab = (next: ShopTab) => {
    setTab(next);
    onToggleFlamePreview(next === 'flames');
  };

  const previewCar = CAR_CATALOG.find((c) => c.id === previewCarId) ?? CAR_CATALOG[0]!;
  const previewCarOwned = garage.ownedCars.includes(previewCar.id);
  const previewCarEquipped = garage.equippedCar === previewCar.id;
  const canAffordCar = garage.coins >= previewCar.price;

  const previewPaint = PAINT_FINISHES.find((p) => p.id === previewPaintId) ?? PAINT_FINISHES[0]!;
  const previewPaintOwned = garage.ownedPaints.includes(previewPaint.id);
  const previewPaintEquipped = garage.equippedPaint === previewPaint.id;
  const canAffordPaint = garage.coins >= previewPaint.price;

  const previewGlow = UNDERGLOW_KITS.find((k) => k.id === previewGlowId) ?? UNDERGLOW_KITS[1]!;
  const previewGlowOwned = garage.ownedGlows.includes(previewGlow.id);
  const previewGlowEquipped = garage.equippedGlow === previewGlow.id;
  const canAffordGlow = garage.coins >= previewGlow.price;

  const previewRim = RIM_FINISHES.find((r) => r.id === previewRimId) ?? RIM_FINISHES[0]!;
  const previewRimOwned = garage.ownedRims.includes(previewRim.id);
  const previewRimEquipped = garage.equippedRim === previewRim.id;
  const canAffordRim = garage.coins >= previewRim.price;

  const previewFlame = NITRO_FX_KITS.find((f) => f.id === previewFlameId) ?? NITRO_FX_KITS[0]!;
  const previewFlameOwned = garage.ownedFlames.includes(previewFlame.id);
  const previewFlameEquipped = garage.equippedFlame === previewFlame.id;
  const canAffordFlame = garage.coins >= previewFlame.price;

  const totalTuningLvls = Object.values(garage.tuning).reduce((acc, v) => acc + v, 0);
  const maxTuningLvls = TUNING_META.reduce((acc, m) => acc + m.maxLevel, 0);

  return (
    <div className="pointer-events-none absolute inset-0 z-20 flex flex-col justify-between p-4 sm:p-6">
      {/* Top Bar: Back + Garage Progress + Coin Bank + Drive */}
      <div className="flex items-center justify-between gap-3">
        <button
          type="button"
          onClick={onClose}
          className="pointer-events-auto flex items-center gap-2 rounded-lg border border-white/15 bg-[#090d18]/88 px-3.5 py-2 text-sm font-medium text-slate-200 hover:border-white/35 hover:text-white cursor-pointer"
        >
          <ArrowLeft className="h-4 w-4" />
          Back
        </button>

        <div className="hidden lg:flex items-center gap-2.5 rounded-lg border border-white/10 bg-[#090d18]/78 px-3.5 py-2 text-xs text-slate-300 font-mono-num">
          <span>Cars {garage.ownedCars.length}/{CAR_CATALOG.length}</span>
          <span className="text-slate-600">·</span>
          <span>Paint {garage.ownedPaints.length}/{PAINT_FINISHES.length}</span>
          <span className="text-slate-600">·</span>
          <span>Glow {garage.ownedGlows.length}/{UNDERGLOW_KITS.length}</span>
          <span className="text-slate-600">·</span>
          <span>Rims {garage.ownedRims.length}/{RIM_FINISHES.length}</span>
          <span className="text-slate-600">·</span>
          <span>FX {garage.ownedFlames.length}/{NITRO_FX_KITS.length}</span>
          <span className="text-slate-600">·</span>
          <span>Tune {totalTuningLvls}/{maxTuningLvls}</span>
        </div>

        <div className="flex items-center gap-2.5">
          <div className="flex items-center gap-2 rounded-lg border border-white/15 bg-[#090d18]/88 px-4 py-2">
            <Coins className="h-4 w-4 text-amber-400" />
            <span className="font-mono-num text-base font-bold text-white">
              {garage.coins.toLocaleString()}
            </span>
          </div>

          <button
            type="button"
            onClick={onDrive}
            className="pointer-events-auto flex items-center gap-1.5 rounded-lg px-5 py-2 font-display text-sm font-bold text-slate-950 transition-transform active:scale-[0.98] hover:brightness-110 cursor-pointer"
            style={{ backgroundColor: theme.accentColor }}
          >
            <Play className="h-4 w-4 fill-current" />
            Drive
          </button>
        </div>
      </div>

      {/* Center Viewport completely open for the live orbiting 3D car */}

      {/* Bottom Anchored Garage Dock */}
      <div className="pointer-events-auto mx-auto w-full max-w-5xl rounded-xl border border-white/14 bg-[#090d18]/94 p-4 sm:p-5 shadow-[0_24px_64px_rgba(0,0,0,0.75)]">
        {/* Tabs + Selected Car Title */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-3">
          <div className="custom-scroll flex items-center gap-1 overflow-x-auto rounded-lg bg-white/[0.04] p-1">
            {([
              { id: 'cars', label: `Cars (${CAR_CATALOG.length})` },
              { id: 'paint', label: `Paint (${PAINT_FINISHES.length})` },
              { id: 'glow', label: `Glow (${UNDERGLOW_KITS.length})` },
              { id: 'rims', label: `Rims (${RIM_FINISHES.length})` },
              { id: 'flames', label: `Nitro FX (${NITRO_FX_KITS.length})` },
              { id: 'tuning', label: `Tuning (${TUNING_META.length})` },
            ] as const).map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => switchTab(t.id)}
                className={`rounded-md px-3 py-1.5 text-xs sm:text-sm font-medium whitespace-nowrap transition-colors cursor-pointer ${
                  tab === t.id ? 'bg-white/16 text-white' : 'text-slate-400 hover:text-white'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>

          <div className="text-right">
            <div className="flex items-center justify-end gap-2">
              <span className="text-[11px] font-medium uppercase tracking-wider text-slate-400">
                {previewCar.classTag}
              </span>
              <span className="text-slate-600">·</span>
              <span className="font-display text-base font-bold text-white leading-tight">
                {previewCar.name}
              </span>
            </div>
            <div className="flex items-center justify-end gap-2 text-xs text-slate-400">
              <span>{previewCar.tagline}</span>
              {previewCar.startsWithShield && (
                <span className="inline-flex items-center gap-1 text-sky-300">
                  <Shield className="h-3 w-3" /> Free Shield
                </span>
              )}
            </div>
          </div>
        </div>

        {/* Cars Tab */}
        {tab === 'cars' && (
          <div className="mt-3.5 flex flex-col gap-4 lg:flex-row lg:items-center">
            <div className="custom-scroll grid flex-1 grid-cols-2 gap-2 sm:grid-cols-5 max-h-[156px] overflow-y-auto pr-1">
              {CAR_CATALOG.map((car) => {
                const owned = garage.ownedCars.includes(car.id);
                const equipped = garage.equippedCar === car.id;
                const selected = previewCarId === car.id;
                return (
                  <button
                    key={car.id}
                    type="button"
                    onClick={() => onPreviewCar(car.id)}
                    className={`flex flex-col items-start rounded-lg border p-2.5 text-left transition-colors cursor-pointer ${
                      selected
                        ? 'border-white/75 bg-white/14'
                        : 'border-white/10 bg-white/[0.03] hover:border-white/30'
                    }`}
                  >
                    <div className="flex w-full items-center justify-between gap-1">
                      <span className="text-[10px] uppercase tracking-wider text-slate-400">
                        {car.classTag}
                      </span>
                      {equipped ? (
                        <Check className="h-3.5 w-3.5 shrink-0 text-emerald-400" />
                      ) : !owned ? (
                        <Lock className="h-3 w-3 shrink-0 text-slate-500" />
                      ) : null}
                    </div>
                    <div className="mt-0.5 w-full truncate font-display text-xs font-bold text-white">
                      {car.name}
                    </div>
                    <div className="mt-1 font-mono-num text-[11px] text-amber-300/90">
                      {equipped ? (
                        <span className="text-emerald-300">Equipped</span>
                      ) : owned ? (
                        <span className="text-slate-300">Owned</span>
                      ) : (
                        `${car.price.toLocaleString()} c`
                      )}
                    </div>
                  </button>
                );
              })}
            </div>

            <div className="flex flex-col gap-3 sm:flex-row sm:items-center lg:w-72 lg:flex-col lg:items-stretch shrink-0">
              <div className="flex-1 space-y-1">
                <StatBar label="Speed" value={previewCar.stats.speed} color={theme.accentColor} />
                <StatBar label="Handling" value={previewCar.stats.handling} color={theme.laneLineColor} />
                <StatBar label="Nitro" value={previewCar.stats.nitro} color="#fbbf24" />
                <StatBar label="Armor" value={previewCar.stats.armor} color="#34d399" />
              </div>

              <button
                type="button"
                disabled={!previewCarOwned && !canAffordCar}
                onClick={() => onBuyOrEquipCar(previewCar.id)}
                className={`rounded-lg px-4 py-2.5 font-display text-sm font-bold transition-colors whitespace-nowrap cursor-pointer disabled:cursor-not-allowed disabled:opacity-45 ${
                  previewCarEquipped
                    ? 'border border-white/20 bg-white/10 text-emerald-300'
                    : 'text-slate-950 hover:brightness-110'
                }`}
                style={previewCarEquipped ? undefined : { backgroundColor: previewCarOwned ? '#ffffff' : '#fbbf24' }}
              >
                {previewCarEquipped
                  ? 'Equipped'
                  : previewCarOwned
                    ? 'Equip Car'
                    : canAffordCar
                      ? `Buy · ${previewCar.price.toLocaleString()} coins`
                      : `Need ${(previewCar.price - garage.coins).toLocaleString()} more`}
              </button>
            </div>
          </div>
        )}

        {/* Paint Tab */}
        {tab === 'paint' && (
          <div className="mt-3 space-y-3">
            <div className="custom-scroll grid max-h-[144px] grid-cols-2 gap-2 overflow-y-auto pr-1 sm:grid-cols-4 lg:grid-cols-7">
              {PAINT_FINISHES.map((paint) => {
                const owned = garage.ownedPaints.includes(paint.id);
                const equipped = garage.equippedPaint === paint.id;
                const selected = previewPaintId === paint.id;
                const swatchBg =
                  paint.finishType === 'Chrome'
                    ? `linear-gradient(135deg, #ffffff 0%, ${paint.hex} 48%, #334155 100%)`
                    : paint.finishType === 'Candy' || paint.finishType === 'Metallic'
                      ? `linear-gradient(135deg, ${paint.hex} 0%, ${paint.hex}cc 55%, #ffffff44 100%)`
                      : paint.hex;

                return (
                  <button
                    key={paint.id}
                    type="button"
                    onClick={() => {
                      onPreviewPaint(paint.id);
                      if (owned && !equipped) {
                        onBuyOrEquipPaint(paint.id);
                      }
                    }}
                    className={`flex flex-col items-start rounded-lg border p-2 text-left transition-colors cursor-pointer ${
                      selected
                        ? 'border-white/75 bg-white/14'
                        : 'border-white/10 bg-white/[0.03] hover:border-white/30'
                    }`}
                  >
                    <span
                      className="h-5 w-full rounded-md border border-white/20"
                      style={{ background: swatchBg }}
                    />
                    <div className="mt-1.5 w-full truncate font-display text-xs font-bold text-white">
                      {paint.name}
                    </div>
                    <div className="flex w-full items-center justify-between text-[10px] text-slate-400">
                      <span>{paint.finishType}</span>
                      <span className="font-mono-num">
                        {equipped ? (
                          <span className="text-emerald-300">On</span>
                        ) : owned ? (
                          <span className="text-slate-300">Owned</span>
                        ) : (
                          <span className="text-amber-300/90">{paint.price.toLocaleString()}</span>
                        )}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-white/10 pt-2.5 text-xs">
              <div className="text-slate-300">
                Previewing <span className="font-display font-bold text-white">{previewPaint.name}</span>{' '}
                <span className="text-slate-400">({previewPaint.finishType})</span>
              </div>
              <button
                type="button"
                disabled={previewPaintEquipped || (!previewPaintOwned && !canAffordPaint)}
                onClick={() => onBuyOrEquipPaint(previewPaint.id)}
                className={`rounded-lg px-4 py-1.5 font-display text-xs sm:text-sm font-bold transition-colors whitespace-nowrap cursor-pointer disabled:cursor-not-allowed disabled:opacity-45 ${
                  previewPaintEquipped
                    ? 'border border-white/20 bg-white/10 text-emerald-300'
                    : 'text-slate-950 hover:brightness-110'
                }`}
                style={previewPaintEquipped ? undefined : { backgroundColor: previewPaintOwned ? '#ffffff' : '#fbbf24' }}
              >
                {previewPaintEquipped
                  ? 'Equipped'
                  : previewPaintOwned
                    ? 'Equip Paint'
                    : canAffordPaint
                      ? `Buy Paint · ${previewPaint.price.toLocaleString()} coins`
                      : `Need ${(previewPaint.price - garage.coins).toLocaleString()} more`}
              </button>
            </div>
          </div>
        )}

        {/* Glow Tab */}
        {tab === 'glow' && (
          <div className="mt-3 space-y-3">
            <div className="custom-scroll grid max-h-[144px] grid-cols-2 gap-2 overflow-y-auto pr-1 sm:grid-cols-4 lg:grid-cols-7">
              {UNDERGLOW_KITS.map((kit) => {
                const owned = garage.ownedGlows.includes(kit.id);
                const equipped = garage.equippedGlow === kit.id;
                const selected = previewGlowId === kit.id;
                const swatchStyle = kit.isChroma
                  ? { backgroundImage: 'linear-gradient(90deg, #ff3b6b, #fbbf24, #4ade80, #22d3ee, #a855f7)' }
                  : kit.animMode === 'dual' && kit.hex2
                    ? { backgroundImage: `linear-gradient(90deg, ${kit.hex}, ${kit.hex2})` }
                    : kit.id === 'none'
                      ? { backgroundColor: '#111827' }
                      : { backgroundColor: kit.hex, boxShadow: `0 0 12px ${kit.hex}77` };

                const modeLabel =
                  kit.isChroma
                    ? 'Chroma'
                    : kit.animMode === 'dual'
                      ? 'Dual'
                      : kit.animMode === 'pulse'
                        ? 'Pulse'
                        : 'Solid';

                return (
                  <button
                    key={kit.id}
                    type="button"
                    onClick={() => {
                      onPreviewGlow(kit.id);
                      if (owned && !equipped) {
                        onBuyOrEquipGlow(kit.id);
                      }
                    }}
                    className={`flex flex-col items-start rounded-lg border p-2 text-left transition-colors cursor-pointer ${
                      selected
                        ? 'border-white/75 bg-white/14'
                        : 'border-white/10 bg-white/[0.03] hover:border-white/30'
                    }`}
                  >
                    <span className="h-5 w-full rounded-md border border-white/20" style={swatchStyle} />
                    <div className="mt-1.5 w-full truncate font-display text-xs font-bold text-white">
                      {kit.name}
                    </div>
                    <div className="flex w-full items-center justify-between text-[10px] text-slate-400">
                      <span>{kit.id === 'none' ? 'Off' : modeLabel}</span>
                      <span className="font-mono-num">
                        {equipped ? (
                          <span className="text-emerald-300">On</span>
                        ) : owned ? (
                          <span className="text-slate-300">Owned</span>
                        ) : (
                          <span className="text-amber-300/90">{kit.price.toLocaleString()}</span>
                        )}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-white/10 pt-2.5 text-xs">
              <div className="text-slate-300">
                Previewing <span className="font-display font-bold text-white">{previewGlow.name}</span>
              </div>
              <button
                type="button"
                disabled={previewGlowEquipped || (!previewGlowOwned && !canAffordGlow)}
                onClick={() => onBuyOrEquipGlow(previewGlow.id)}
                className={`rounded-lg px-4 py-1.5 font-display text-xs sm:text-sm font-bold transition-colors whitespace-nowrap cursor-pointer disabled:cursor-not-allowed disabled:opacity-45 ${
                  previewGlowEquipped
                    ? 'border border-white/20 bg-white/10 text-emerald-300'
                    : 'text-slate-950 hover:brightness-110'
                }`}
                style={previewGlowEquipped ? undefined : { backgroundColor: previewGlowOwned ? '#ffffff' : '#fbbf24' }}
              >
                {previewGlowEquipped
                  ? 'Equipped'
                  : previewGlowOwned
                    ? 'Equip Glow'
                    : canAffordGlow
                      ? `Buy Glow · ${previewGlow.price.toLocaleString()} coins`
                      : `Need ${(previewGlow.price - garage.coins).toLocaleString()} more`}
              </button>
            </div>
          </div>
        )}

        {/* Rims Tab */}
        {tab === 'rims' && (
          <div className="mt-3 space-y-3">
            <div className="custom-scroll grid max-h-[144px] grid-cols-2 gap-2 overflow-y-auto pr-1 sm:grid-cols-3 lg:grid-cols-6">
              {RIM_FINISHES.map((rim) => {
                const owned = garage.ownedRims.includes(rim.id);
                const equipped = garage.equippedRim === rim.id;
                const selected = previewRimId === rim.id;
                const swatchBg =
                  rim.finishType === 'Chrome' || rim.finishType === 'Gold'
                    ? `linear-gradient(135deg, #ffffff 0%, ${rim.hex} 48%, #334155 100%)`
                    : rim.hex;
                return (
                  <button
                    key={rim.id}
                    type="button"
                    onClick={() => {
                      onPreviewRim(rim.id);
                      if (owned && !equipped) {
                        onBuyOrEquipRim(rim.id);
                      }
                    }}
                    className={`flex flex-col items-start rounded-lg border p-2 text-left transition-colors cursor-pointer ${
                      selected
                        ? 'border-white/75 bg-white/14'
                        : 'border-white/10 bg-white/[0.03] hover:border-white/30'
                    }`}
                  >
                    <div className="flex w-full items-center justify-center py-0.5">
                      <span
                        className="h-7 w-7 rounded-full border-4 border-slate-900 shadow-inner"
                        style={{ background: swatchBg }}
                      />
                    </div>
                    <div className="mt-1 w-full truncate font-display text-xs font-bold text-white">
                      {rim.name}
                    </div>
                    <div className="flex w-full items-center justify-between text-[10px] text-slate-400">
                      <span>{rim.finishType}</span>
                      <span className="font-mono-num">
                        {equipped ? (
                          <span className="text-emerald-300">On</span>
                        ) : owned ? (
                          <span className="text-slate-300">Owned</span>
                        ) : (
                          <span className="text-amber-300/90">{rim.price.toLocaleString()}</span>
                        )}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-white/10 pt-2.5 text-xs">
              <div className="text-slate-300">
                Previewing <span className="font-display font-bold text-white">{previewRim.name}</span>{' '}
                <span className="text-slate-400">({previewRim.finishType})</span>
              </div>
              <button
                type="button"
                disabled={previewRimEquipped || (!previewRimOwned && !canAffordRim)}
                onClick={() => onBuyOrEquipRim(previewRim.id)}
                className={`rounded-lg px-4 py-1.5 font-display text-xs sm:text-sm font-bold transition-colors whitespace-nowrap cursor-pointer disabled:cursor-not-allowed disabled:opacity-45 ${
                  previewRimEquipped
                    ? 'border border-white/20 bg-white/10 text-emerald-300'
                    : 'text-slate-950 hover:brightness-110'
                }`}
                style={previewRimEquipped ? undefined : { backgroundColor: previewRimOwned ? '#ffffff' : '#fbbf24' }}
              >
                {previewRimEquipped
                  ? 'Equipped'
                  : previewRimOwned
                    ? 'Equip Rims'
                    : canAffordRim
                      ? `Buy Rims · ${previewRim.price.toLocaleString()} coins`
                      : `Need ${(previewRim.price - garage.coins).toLocaleString()} more`}
              </button>
            </div>
          </div>
        )}

        {/* Nitro FX Tab */}
        {tab === 'flames' && (
          <div className="mt-3 space-y-3">
            <div className="custom-scroll grid max-h-[144px] grid-cols-2 gap-2 overflow-y-auto pr-1 sm:grid-cols-3 lg:grid-cols-6">
              {NITRO_FX_KITS.map((fx) => {
                const owned = garage.ownedFlames.includes(fx.id);
                const equipped = garage.equippedFlame === fx.id;
                const selected = previewFlameId === fx.id;
                return (
                  <button
                    key={fx.id}
                    type="button"
                    onClick={() => {
                      onPreviewFlame(fx.id);
                      if (owned && !equipped) {
                        onBuyOrEquipFlame(fx.id);
                      }
                    }}
                    className={`flex flex-col items-start rounded-lg border p-2 text-left transition-colors cursor-pointer ${
                      selected
                        ? 'border-white/75 bg-white/14'
                        : 'border-white/10 bg-white/[0.03] hover:border-white/30'
                    }`}
                  >
                    <span
                      className="h-5 w-full rounded-md border border-white/20"
                      style={{
                        background: `linear-gradient(90deg, ${fx.hex} 0%, ${fx.hex}cc 60%, #ffffff 100%)`,
                        boxShadow: `0 0 12px ${fx.hex}66`,
                      }}
                    />
                    <div className="mt-1.5 w-full truncate font-display text-xs font-bold text-white">
                      {fx.name}
                    </div>
                    <div className="flex w-full items-center justify-between text-[10px] text-slate-400">
                      <span>Exhaust</span>
                      <span className="font-mono-num">
                        {equipped ? (
                          <span className="text-emerald-300">On</span>
                        ) : owned ? (
                          <span className="text-slate-300">Owned</span>
                        ) : (
                          <span className="text-amber-300/90">{fx.price.toLocaleString()}</span>
                        )}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-white/10 pt-2.5 text-xs">
              <div className="text-slate-300">
                Live firing <span className="font-display font-bold text-white">{previewFlame.name}</span>
              </div>
              <button
                type="button"
                disabled={previewFlameEquipped || (!previewFlameOwned && !canAffordFlame)}
                onClick={() => onBuyOrEquipFlame(previewFlame.id)}
                className={`rounded-lg px-4 py-1.5 font-display text-xs sm:text-sm font-bold transition-colors whitespace-nowrap cursor-pointer disabled:cursor-not-allowed disabled:opacity-45 ${
                  previewFlameEquipped
                    ? 'border border-white/20 bg-white/10 text-emerald-300'
                    : 'text-slate-950 hover:brightness-110'
                }`}
                style={previewFlameEquipped ? undefined : { backgroundColor: previewFlameOwned ? '#ffffff' : '#fbbf24' }}
              >
                {previewFlameEquipped
                  ? 'Equipped'
                  : previewFlameOwned
                    ? 'Equip Nitro FX'
                    : canAffordFlame
                      ? `Buy Nitro FX · ${previewFlame.price.toLocaleString()} coins`
                      : `Need ${(previewFlame.price - garage.coins).toLocaleString()} more`}
              </button>
            </div>
          </div>
        )}

        {/* Tuning Tab */}
        {tab === 'tuning' && (
          <div className="custom-scroll mt-3.5 grid max-h-[214px] grid-cols-1 gap-2 overflow-y-auto pr-1 sm:grid-cols-2 lg:grid-cols-4">
            {TUNING_META.map((meta) => {
              const lvl = garage.tuning[meta.key];
              const isMax = lvl >= meta.maxLevel;
              const price = getTuningPrice(meta, lvl);
              const canAfford = garage.coins >= price;
              return (
                <div
                  key={meta.key}
                  className="flex flex-col justify-between rounded-lg border border-white/10 bg-white/[0.03] p-2.5"
                >
                  <div>
                    <div className="flex items-center justify-between">
                      <span className="font-display text-sm font-bold text-white">{meta.label}</span>
                      <span className="font-mono-num text-[11px] text-slate-300">
                        Lv {lvl}/{meta.maxLevel}
                      </span>
                    </div>
                    <div className="mt-0.5 text-[11px] text-slate-400">{meta.effectLabel}</div>
                    <div className="mt-2 flex gap-0.5">
                      {Array.from({ length: meta.maxLevel }).map((_, i) => (
                        <span
                          key={i}
                          className="h-1.5 flex-1 rounded-full"
                          style={{
                            backgroundColor: i < lvl ? theme.laneLineColor : 'rgba(255,255,255,0.12)',
                          }}
                        />
                      ))}
                    </div>
                  </div>
                  <button
                    type="button"
                    disabled={isMax || !canAfford}
                    onClick={() => onBuyTuning(meta.key)}
                    className="mt-2.5 w-full rounded-md py-1.5 text-xs font-bold font-mono-num transition-colors cursor-pointer disabled:cursor-not-allowed disabled:opacity-40"
                    style={{
                      backgroundColor: isMax ? 'rgba(255,255,255,0.08)' : '#fbbf24',
                      color: isMax ? '#cbd5e1' : '#090d18',
                    }}
                  >
                    {isMax ? 'Maxed' : `Upgrade · ${price.toLocaleString()}`}
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
