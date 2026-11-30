import React, { useState } from 'react';
import type { AssetSlice, StrategyRecommendation } from '../types/jarwis';
import { formatCurrency, formatPercent } from '../engine/portfolioEngine';

interface AllocationRingProps {
  strategy: StrategyRecommendation;
  initialCapital: number;
}

const SLEEVE_PALETTE = ['#10B981', '#06B6D4', '#6366F1', '#F59E0B', '#EC4899'];

export const AllocationRing: React.FC<AllocationRingProps> = ({
  strategy,
  initialCapital,
}) => {
  const [hoveredId, setHoveredId] = useState<string | null>(null);

  const size = 210;
  const cx = size / 2;
  const cy = size / 2;
  const radius = 78;
  const strokeWidth = 22;
  const circumference = 2 * Math.PI * radius;

  let cumulativePct = 0;
  const segments = strategy.allocations.map((slice, idx) => {
    const dash = (slice.targetWeight / 100) * circumference;
    const offset = -((cumulativePct / 100) * circumference);
    cumulativePct += slice.targetWeight;
    return {
      slice,
      color: SLEEVE_PALETTE[idx % SLEEVE_PALETTE.length],
      dash,
      offset,
    };
  });

  const activeSlice: AssetSlice | null = hoveredId
    ? strategy.allocations.find((a) => a.id === hoveredId) ?? null
    : null;

  return (
    <div className="flex flex-col justify-between h-full space-y-5">
      <div className="flex items-center justify-center relative py-2">
        <svg
          width={size}
          height={size}
          viewBox={`0 0 ${size} ${size}`}
          className="-rotate-90"
          role="img"
          aria-label="Interactive target portfolio allocation ring"
        >
          <circle
            cx={cx}
            cy={cy}
            r={radius}
            fill="transparent"
            stroke="#1E293B"
            strokeWidth={strokeWidth}
          />
          {segments.map(({ slice, color, dash, offset }) => {
            const isActive = hoveredId === slice.id;
            return (
              <circle
                key={slice.id}
                cx={cx}
                cy={cy}
                r={radius}
                fill="transparent"
                stroke={color}
                strokeWidth={isActive ? strokeWidth + 5 : strokeWidth}
                strokeDasharray={`${Math.max(0, dash - 3)} ${circumference}`}
                strokeDashoffset={offset}
                strokeLinecap="butt"
                className="transition-all duration-200 cursor-pointer"
                opacity={hoveredId && !isActive ? 0.45 : 1}
                onMouseEnter={() => setHoveredId(slice.id)}
                onMouseLeave={() => setHoveredId(null)}
              />
            );
          })}
        </svg>

        {/* Center Live Readout */}
        <div className="absolute inset-0 flex flex-col items-center justify-center text-center pointer-events-none px-8">
          {activeSlice ? (
            <>
              <span className="text-[11px] font-medium text-slate-400 truncate max-w-[110px]">
                {activeSlice.ticker}
              </span>
              <span className="font-mono text-2xl font-bold text-white tabular-nums mt-0.5">
                {activeSlice.targetWeight}%
              </span>
              <span className="font-mono text-[11px] text-emerald-400 tabular-nums">
                {formatPercent(activeSlice.expectedReturn)} exp.
              </span>
            </>
          ) : (
            <>
              <span className="text-[11px] font-medium text-slate-400">Exp. Return</span>
              <span className="font-mono text-2xl font-bold text-white tabular-nums mt-0.5">
                {formatPercent(strategy.expectedAnnualReturn)}
              </span>
              <span className="font-mono text-[11px] text-slate-400 tabular-nums">
                Vol {formatPercent(strategy.annualVolatility)}
              </span>
            </>
          )}
        </div>
      </div>

      {/* Interactive Sleeve List */}
      <div className="space-y-1.5">
        {segments.map(({ slice, color }) => {
          const isActive = hoveredId === slice.id;
          return (
            <button
              key={slice.id}
              type="button"
              onMouseEnter={() => setHoveredId(slice.id)}
              onMouseLeave={() => setHoveredId(null)}
              onClick={() => setHoveredId(isActive ? null : slice.id)}
              className={`w-full px-3 py-2 rounded-lg flex items-center justify-between gap-2 text-xs transition-colors cursor-pointer ${
                isActive
                  ? 'bg-slate-800/90 text-white'
                  : 'bg-slate-900/50 hover:bg-slate-800/60 text-slate-300'
              }`}
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <span
                  className="w-2.5 h-2.5 rounded-full shrink-0"
                  style={{ backgroundColor: color }}
                />
                <span className="truncate font-medium">{slice.assetClass}</span>
                <span className="font-mono text-[11px] text-slate-500 shrink-0">
                  {slice.ticker}
                </span>
              </div>
              <div className="flex items-center gap-2.5 shrink-0 font-mono tabular-nums">
                <span className="text-slate-400">
                  {formatCurrency((slice.targetWeight / 100) * initialCapital)}
                </span>
                <span className="font-semibold text-white w-9 text-right">
                  {slice.targetWeight}%
                </span>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
};
