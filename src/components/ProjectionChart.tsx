import React, { useMemo, useState } from 'react';
import type { Milestone, ProjectionPoint } from '../types/jarwis';
import { formatCurrency } from '../engine/portfolioEngine';

interface ProjectionChartProps {
  points: ProjectionPoint[];
  milestones: Milestone[];
  hasScenarioChanges: boolean;
}

export const ProjectionChart: React.FC<ProjectionChartProps> = ({
  points,
  milestones,
  hasScenarioChanges,
}) => {
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);

  const width = 760;
  const height = 310;
  const pad = { top: 24, right: 20, bottom: 36, left: 66 };
  const plotW = width - pad.left - pad.right;
  const plotH = height - pad.top - pad.bottom;

  const { maxVal, yTicks } = useMemo(() => {
    const rawMax = Math.max(
      ...points.map((p) => Math.max(p.p90, p.baseline, p.scenario)),
      10000
    );
    const magnitude = Math.pow(10, Math.floor(Math.log10(rawMax)));
    const niceMax = Math.ceil(rawMax / (magnitude / 2)) * (magnitude / 2);
    const ticks = [0, 0.25, 0.5, 0.75, 1].map((f) => Math.round(niceMax * f));
    return { maxVal: niceMax, yTicks: ticks };
  }, [points]);

  const xForIndex = (idx: number) => {
    if (points.length <= 1) return pad.left;
    return pad.left + (idx / (points.length - 1)) * plotW;
  };

  const yForValue = (val: number) => {
    const clamped = Math.max(0, Math.min(maxVal, val));
    return pad.top + plotH - (clamped / maxVal) * plotH;
  };

  const toPolyline = (accessor: (p: ProjectionPoint) => number) =>
    points.map((p, i) => `${xForIndex(i).toFixed(1)},${yForValue(accessor(p)).toFixed(1)}`).join(' ');

  const areaUnderScenario = useMemo(() => {
    if (points.length < 2) return '';
    const line = points
      .map((p, i) => `${i === 0 ? 'M' : 'L'} ${xForIndex(i).toFixed(1)} ${yForValue(p.scenario).toFixed(1)}`)
      .join(' ');
    const lastX = xForIndex(points.length - 1).toFixed(1);
    const firstX = xForIndex(0).toFixed(1);
    const baseY = (pad.top + plotH).toFixed(1);
    return `${line} L ${lastX} ${baseY} L ${firstX} ${baseY} Z`;
  }, [points, maxVal]);

  const bandPath = useMemo(() => {
    if (points.length < 2) return '';
    const topEdge = points
      .map((p, i) => `${i === 0 ? 'M' : 'L'} ${xForIndex(i).toFixed(1)} ${yForValue(p.p90).toFixed(1)}`)
      .join(' ');
    const bottomEdge = [...points]
      .reverse()
      .map((p, revI) => {
        const origI = points.length - 1 - revI;
        return `L ${xForIndex(origI).toFixed(1)} ${yForValue(p.p10).toFixed(1)}`;
      })
      .join(' ');
    return `${topEdge} ${bottomEdge} Z`;
  }, [points, maxVal]);

  const activeIndex = hoverIdx !== null ? hoverIdx : points.length - 1;
  const activePoint = points[activeIndex] ?? points[0];
  const delta = activePoint.scenario - activePoint.baseline;

  const visibleMilestones = milestones.filter(
    (m) => m.targetAmount > 0 && m.targetAmount <= maxVal * 0.96
  );

  return (
    <div className="space-y-3">
      {/* Legend + Live Hover Readout */}
      <div className="flex flex-wrap items-center justify-between gap-4 text-xs">
        <div className="flex flex-wrap items-center gap-4 text-slate-400">
          <div className="flex items-center gap-2">
            <span className="w-4 h-0.5 bg-emerald-400 inline-block" />
            <span className="font-medium text-slate-200">
              {hasScenarioChanges ? 'What-If Path' : 'Projected Wealth'}
            </span>
          </div>
          {hasScenarioChanges && (
            <div className="flex items-center gap-2">
              <span className="w-4 h-0.5 bg-slate-500 inline-block" />
              <span>Baseline</span>
            </div>
          )}
          <div className="flex items-center gap-2">
            <span className="w-4 h-0.5 border-t border-dashed border-cyan-400/70 inline-block" />
            <span>Deposits</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="w-3 h-2.5 bg-emerald-500/15 border border-emerald-500/30 inline-block rounded-xs" />
            <span>10th–90th Band</span>
          </div>
        </div>

        <div className="font-mono tabular-nums flex items-center gap-2.5 bg-slate-900/90 border border-slate-800 px-3 py-1.5 rounded-lg">
          <span className="text-slate-400">
            {activePoint.calendarYear} (Yr {activePoint.year}):
          </span>
          <span className="font-semibold text-white">
            {formatCurrency(activePoint.scenario)}
          </span>
          {hasScenarioChanges && (
            <span className={delta >= 0 ? 'text-emerald-400 font-semibold' : 'text-rose-400 font-semibold'}>
              {delta >= 0 ? '+' : ''}
              {formatCurrency(delta)}
            </span>
          )}
        </div>
      </div>

      {/* Luminous SVG Wealth Chart */}
      <div className="relative w-full overflow-hidden">
        <svg
          viewBox={`0 0 ${width} ${height}`}
          className="w-full h-auto select-none"
          role="img"
          aria-label="Long-term portfolio projection and what-if impact chart"
          onMouseLeave={() => setHoverIdx(null)}
        >
          <defs>
            <linearGradient id="emeraldArea" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#10B981" stopOpacity="0.26" />
              <stop offset="100%" stopColor="#10B981" stopOpacity="0.0" />
            </linearGradient>
          </defs>

          {/* Horizontal Gridlines & Y-Axis Labels */}
          {yTicks.map((tick) => {
            const y = yForValue(tick);
            return (
              <g key={tick}>
                <line
                  x1={pad.left}
                  y1={y}
                  x2={width - pad.right}
                  y2={y}
                  stroke="#1E293B"
                  strokeWidth={1}
                />
                <text
                  x={pad.left - 10}
                  y={y + 4}
                  textAnchor="end"
                  className="fill-slate-400 text-[11px] font-mono tabular-nums"
                >
                  {tick >= 1000000
                    ? `$${(tick / 1000000).toFixed(1)}M`
                    : tick >= 1000
                      ? `$${Math.round(tick / 1000)}k`
                      : `$${tick}`}
                </text>
              </g>
            );
          })}

          {/* Milestone Target Reference Lines */}
          {visibleMilestones.slice(0, 2).map((m) => {
            const y = yForValue(m.targetAmount);
            return (
              <g key={m.id}>
                <line
                  x1={pad.left}
                  y1={y}
                  x2={width - pad.right}
                  y2={y}
                  stroke="#F59E0B"
                  strokeWidth={1}
                  strokeDasharray="4 4"
                  opacity={0.7}
                />
                <text
                  x={width - pad.right - 4}
                  y={y - 6}
                  textAnchor="end"
                  className="fill-amber-400 text-[10px] font-medium"
                >
                  {m.title} · {formatCurrency(m.targetAmount)}
                </text>
              </g>
            );
          })}

          {/* Confidence Band + Scenario Gradient Fill */}
          <path d={bandPath} fill="#06B6D4" fillOpacity={0.07} />
          <path d={areaUnderScenario} fill="url(#emeraldArea)" />

          {/* Contributions Cost Basis */}
          <polyline
            fill="none"
            stroke="#22D3EE"
            strokeOpacity={0.55}
            strokeWidth={1.5}
            strokeDasharray="5 4"
            points={toPolyline((p) => p.contributions)}
          />

          {/* Original Baseline */}
          {hasScenarioChanges && (
            <polyline
              fill="none"
              stroke="#64748B"
              strokeWidth={2}
              points={toPolyline((p) => p.baseline)}
            />
          )}

          {/* Active Scenario Curve */}
          <polyline
            fill="none"
            stroke="#10B981"
            strokeWidth={3}
            strokeLinejoin="round"
            points={toPolyline((p) => p.scenario)}
          />

          {/* X-Axis Labels */}
          {points.map((p, i) => {
            const stepInterval = points.length > 16 ? 4 : points.length > 9 ? 2 : 1;
            const showLabel = i === 0 || i === points.length - 1 || i % stepInterval === 0;
            if (!showLabel) return null;
            return (
              <text
                key={p.year}
                x={xForIndex(i)}
                y={height - 10}
                textAnchor="middle"
                className="fill-slate-400 text-[11px] font-mono tabular-nums"
              >
                {p.calendarYear}
              </text>
            );
          })}

          {/* Crosshair & Active Point */}
          <line
            x1={xForIndex(activeIndex)}
            y1={pad.top}
            x2={xForIndex(activeIndex)}
            y2={pad.top + plotH}
            stroke="#94A3B8"
            strokeOpacity={0.3}
            strokeWidth={1}
          />
          <circle
            cx={xForIndex(activeIndex)}
            cy={yForValue(activePoint.scenario)}
            r={7}
            fill="#10B981"
            fillOpacity={0.25}
          />
          <circle
            cx={xForIndex(activeIndex)}
            cy={yForValue(activePoint.scenario)}
            r={4.5}
            fill="#10B981"
            stroke="#070B12"
            strokeWidth={2}
          />
          {hasScenarioChanges && (
            <circle
              cx={xForIndex(activeIndex)}
              cy={yForValue(activePoint.baseline)}
              r={3.5}
              fill="#64748B"
              stroke="#070B12"
              strokeWidth={1.5}
            />
          )}

          {/* Hover Scrub Columns */}
          {points.map((p, i) => {
            const colW = plotW / Math.max(1, points.length - 1);
            return (
              <rect
                key={p.year}
                x={xForIndex(i) - colW / 2}
                y={pad.top}
                width={colW}
                height={plotH}
                fill="transparent"
                className="cursor-crosshair"
                onMouseEnter={() => setHoverIdx(i)}
              />
            );
          })}
        </svg>
      </div>
    </div>
  );
};
