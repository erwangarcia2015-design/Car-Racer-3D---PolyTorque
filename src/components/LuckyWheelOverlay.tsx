import { useState } from 'react';
import { X, Coins, Sparkles, Shield, RotateCw } from 'lucide-react';
import { WHEEL_PRIZES, type BiomeTheme, type WheelPrize } from '../game/types';

interface LuckyWheelOverlayProps {
  bankCoins: number;
  hasFreeDailySpin: boolean;
  bonusSpins: number;
  runsUntilFreeSpin: number;
  theme: BiomeTheme;
  onSpinComplete: (prize: WheelPrize, spentCoins: number, usedDaily: boolean, usedBonus: boolean) => void;
  onClose: () => void;
}

const PAID_SPIN_COST = 150;
const SLICE_DEG = 360 / WHEEL_PRIZES.length;

function describeSlicePath(index: number, total: number, radius: number): string {
  const startAngle = ((index * 360) / total - 90) * (Math.PI / 180);
  const endAngle = (((index + 1) * 360) / total - 90) * (Math.PI / 180);
  const x1 = radius + radius * Math.cos(startAngle);
  const y1 = radius + radius * Math.sin(startAngle);
  const x2 = radius + radius * Math.cos(endAngle);
  const y2 = radius + radius * Math.sin(endAngle);
  return `M ${radius} ${radius} L ${x1} ${y1} A ${radius} ${radius} 0 0 1 ${x2} ${y2} Z`;
}

export function LuckyWheelOverlay({
  bankCoins,
  hasFreeDailySpin,
  bonusSpins,
  runsUntilFreeSpin,
  theme,
  onSpinComplete,
  onClose,
}: LuckyWheelOverlayProps) {
  const [rotation, setRotation] = useState(0);
  const [isSpinning, setIsSpinning] = useState(false);
  const [lastPrize, setLastPrize] = useState<WheelPrize | null>(null);

  const hasFreeSpin = hasFreeDailySpin || bonusSpins > 0;
  const canSpin = hasFreeSpin || bankCoins >= PAID_SPIN_COST;

  const handleSpin = () => {
    if (isSpinning || !canSpin) return;

    const usedDaily = hasFreeDailySpin;
    const usedBonus = !usedDaily && bonusSpins > 0;
    const spentCoins = !usedDaily && !usedBonus ? PAID_SPIN_COST : 0;

    // Weighted prize pick so jackpots feel thrilling and fair
    const weights = [24, 16, 12, 22, 10, 10, 4, 2];
    const totalWeight = weights.reduce((a, b) => a + b, 0);
    let roll = Math.random() * totalWeight;
    let targetIndex = 0;
    for (let i = 0; i < weights.length; i++) {
      roll -= weights[i]!;
      if (roll <= 0) {
        targetIndex = i;
        break;
      }
    }

    const prize = WHEEL_PRIZES[targetIndex]!;
    // Align target slice center under top pointer (0 deg)
    const sliceCenter = targetIndex * SLICE_DEG + SLICE_DEG / 2;
    const desiredMod = (360 - sliceCenter) % 360;
    const currentMod = ((rotation % 360) + 360) % 360;
    const deltaToDesired = (desiredMod - currentMod + 360) % 360;
    const jitter = (Math.random() - 0.5) * (SLICE_DEG * 0.45);
    const nextRotation = rotation + 360 * 6 + deltaToDesired + jitter;

    setLastPrize(null);
    setIsSpinning(true);
    setRotation(nextRotation);

    window.setTimeout(() => {
      setIsSpinning(false);
      setLastPrize(prize);
      onSpinComplete(prize, spentCoins, usedDaily, usedBonus);
    }, 3900);
  };

  return (
    <div className="absolute inset-0 z-30 flex items-center justify-center bg-[#060912]/80 p-4 overflow-y-auto">
      <div className="w-full max-w-md rounded-xl border border-white/15 bg-[#0b101d]/96 p-5 sm:p-6 shadow-[0_32px_80px_rgba(0,0,0,0.8)] my-auto text-center">
        <div className="flex items-start justify-between gap-3">
          <div className="text-left">
            <div className="flex items-center gap-2">
              <Sparkles className="h-5 w-5 text-amber-400" />
              <h2 className="font-display text-2xl font-bold text-white">Pit Wheel</h2>
            </div>
            <p className="mt-0.5 text-xs text-slate-400">
              {hasFreeDailySpin
                ? '1 free daily spin ready!'
                : bonusSpins > 0
                  ? `${bonusSpins} bonus spin${bonusSpins === 1 ? '' : 's'} ready!`
                  : `Next free spin in ${runsUntilFreeSpin} run${runsUntilFreeSpin === 1 ? '' : 's'}`}
            </p>
          </div>
          <button
            type="button"
            disabled={isSpinning}
            onClick={onClose}
            aria-label="Close pit wheel"
            className="flex h-9 w-9 items-center justify-center rounded-lg border border-white/15 bg-white/5 text-slate-300 hover:border-white/35 hover:text-white cursor-pointer disabled:opacity-40"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Wheel + Pointer */}
        <div className="relative mx-auto mt-5 flex h-64 w-64 items-center justify-center">
          {/* Top Pointer */}
          <div
            className="absolute -top-2 left-1/2 z-20 -translate-x-1/2 h-0 w-0 border-l-[12px] border-r-[12px] border-t-[20px] border-l-transparent border-r-transparent border-t-amber-300 drop-shadow-[0_4px_10px_rgba(0,0,0,0.75)]"
            aria-hidden="true"
          />

          <div
            className="h-60 w-60 rounded-full border-4 border-white/25 shadow-[0_0_40px_rgba(0,0,0,0.65)]"
            style={{
              transform: `rotate(${rotation}deg)`,
              transition: isSpinning ? 'transform 3.85s cubic-bezier(0.14, 0.85, 0.18, 1)' : 'none',
            }}
          >
            <svg viewBox="0 0 240 240" className="h-full w-full">
              {WHEEL_PRIZES.map((slice, idx) => {
                const midAngle = idx * SLICE_DEG + SLICE_DEG / 2 - 90;
                const rad = (midAngle * Math.PI) / 180;
                const tx = 120 + 76 * Math.cos(rad);
                const ty = 120 + 76 * Math.sin(rad);
                return (
                  <g key={slice.id}>
                    <path
                      d={describeSlicePath(idx, WHEEL_PRIZES.length, 120)}
                      fill={slice.color}
                      stroke="rgba(255,255,255,0.22)"
                      strokeWidth="1.5"
                    />
                    <text
                      x={tx}
                      y={ty}
                      fill="#ffffff"
                      fontSize="12"
                      fontWeight="700"
                      textAnchor="middle"
                      dominantBaseline="middle"
                      transform={`rotate(${midAngle + 90}, ${tx}, ${ty})`}
                      style={{ fontFamily: 'Chakra Petch, sans-serif' }}
                    >
                      {slice.shortLabel}
                    </text>
                  </g>
                );
              })}
              <circle cx="120" cy="120" r="22" fill="#090d18" stroke="#fbbf24" strokeWidth="3" />
              <circle cx="120" cy="120" r="6" fill="#fbbf24" />
            </svg>
          </div>
        </div>

        {/* Last Prize Banner */}
        <div className="mt-4 flex h-12 items-center justify-center rounded-lg border border-white/10 bg-[#060a14] px-4">
          {isSpinning ? (
            <span className="font-display text-sm font-semibold tracking-wider text-slate-300">
              Spinning the wheel...
            </span>
          ) : lastPrize ? (
            <div className="flex items-center gap-2 font-display text-base font-bold text-amber-300">
              {lastPrize.type === 'shield' ? (
                <Shield className="h-5 w-5 text-sky-300" />
              ) : lastPrize.type === 'spin' ? (
                <RotateCw className="h-5 w-5 text-violet-300" />
              ) : (
                <Coins className="h-5 w-5 text-amber-300" />
              )}
              <span>Won {lastPrize.label}!</span>
            </div>
          ) : (
            <div className="flex items-center gap-2 text-xs text-slate-400">
              <Coins className="h-4 w-4 text-amber-400" />
              <span className="font-mono-num">Balance: {bankCoins.toLocaleString()} coins</span>
            </div>
          )}
        </div>

        {/* Action Button */}
        <button
          type="button"
          disabled={isSpinning || !canSpin}
          onClick={handleSpin}
          className="mt-4 flex w-full items-center justify-center gap-2 rounded-lg py-3 font-display text-base font-bold text-slate-950 transition-transform active:scale-[0.98] hover:brightness-110 cursor-pointer disabled:cursor-not-allowed disabled:opacity-45"
          style={{ backgroundColor: hasFreeSpin ? '#fbbf24' : theme.accentColor }}
        >
          <RotateCw className={`h-4 w-4 ${isSpinning ? 'animate-spin' : ''}`} />
          {isSpinning
            ? 'Spinning...'
            : hasFreeDailySpin
              ? 'Spin Free (Daily)'
              : bonusSpins > 0
                ? `Use Bonus Spin (${bonusSpins})`
                : canSpin
                  ? `Spin · ${PAID_SPIN_COST} coins`
                  : `Need ${PAID_SPIN_COST - bankCoins} more coins`}
        </button>

        <p className="mt-2.5 text-[11px] text-slate-500">
          Earn 1 free Bonus Spin every 3 runs completed.
        </p>
      </div>
    </div>
  );
}
