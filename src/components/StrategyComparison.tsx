import React, { useMemo, useState } from 'react';
import { ArrowLeftRight, Info } from 'lucide-react';
import type { RiskTolerance, StrategyRecommendation, UserProfile } from '../types/jarwis';
import {
  DEFAULT_WHAT_IF,
  formatCurrency,
  formatPercent,
  getBenchmarkStrategies,
  SEGMENT_LABELS,
  simulateProjection,
} from '../engine/portfolioEngine';

interface StrategyComparisonProps {
  profile: UserProfile;
  strategy: StrategyRecommendation;
  onEditOnboarding: () => void;
}

const SLEEVE_PALETTE = ['#10B981', '#06B6D4', '#6366F1', '#F59E0B', '#EC4899'];

export const StrategyComparison: React.FC<StrategyComparisonProps> = ({
  profile,
  strategy,
  onEditOnboarding,
}) => {
  const benchmarks = useMemo(() => getBenchmarkStrategies(profile), [profile]);
  const [profileA, setProfileA] = useState<RiskTolerance>('conservative');
  const [profileB, setProfileB] = useState<RiskTolerance>('growth');

  const stratA = benchmarks.find((s) => s.riskProfile === profileA) ?? benchmarks[0];
  const stratB = benchmarks.find((s) => s.riskProfile === profileB) ?? benchmarks[2];

  const simA = useMemo(() => simulateProjection(profile, stratA, DEFAULT_WHAT_IF), [profile, stratA]);
  const simB = useMemo(() => simulateProjection(profile, stratB, DEFAULT_WHAT_IF), [profile, stratB]);

  const width = 660;
  const height = 240;
  const pad = { top: 20, right: 20, bottom: 32, left: 64 };
  const plotW = width - pad.left - pad.right;
  const plotH = height - pad.top - pad.bottom;

  const maxY = Math.max(
    ...simA.map((p) => p.baseline),
    ...simB.map((p) => p.baseline),
    10000
  );

  const xPos = (i: number, len: number) => pad.left + (i / Math.max(1, len - 1)) * plotW;
  const yPos = (val: number) => pad.top + plotH - (val / maxY) * plotH;

  const pathA = simA.map((p, i) => `${xPos(i, simA.length).toFixed(1)},${yPos(p.baseline).toFixed(1)}`).join(' ');
  const pathB = simB.map((p, i) => `${xPos(i, simB.length).toFixed(1)},${yPos(p.baseline).toFixed(1)}`).join(' ');

  const endA = simA[simA.length - 1]?.baseline ?? 0;
  const endB = simB[simB.length - 1]?.baseline ?? 0;

  return (
    <div className="space-y-6">
      {/* Recommended Strategy + Visual Risk Frontier */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 bg-[#0E1624] border border-slate-800/90 rounded-xl p-5 sm:p-6 space-y-5">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <p className="text-xs font-medium text-emerald-400">
                {SEGMENT_LABELS[profile.segment]} · {profile.horizonYears}-Year Horizon
              </p>
              <h2 className="font-display text-xl font-semibold text-white mt-0.5">
                {strategy.name}
              </h2>
              <p className="text-xs text-slate-400 mt-1">{strategy.subtitle}</p>
            </div>
            <button
              type="button"
              onClick={onEditOnboarding}
              className="px-3.5 py-2 text-xs font-medium text-slate-200 hover:text-white bg-slate-900 border border-slate-700 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Tune Goals
            </button>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 py-3.5 border-y border-slate-800">
            <div>
              <span className="text-[11px] text-slate-400 block">Exp. Return</span>
              <span className="font-mono text-lg font-bold text-emerald-400 tabular-nums">
                {formatPercent(strategy.expectedAnnualReturn)}
              </span>
            </div>
            <div>
              <span className="text-[11px] text-slate-400 block">Volatility</span>
              <span className="font-mono text-lg font-bold text-white tabular-nums">
                {formatPercent(strategy.annualVolatility)}
              </span>
            </div>
            <div>
              <span className="text-[11px] text-slate-400 block">Max Dip Est.</span>
              <span className="font-mono text-lg font-bold text-rose-400 tabular-nums">
                -{formatPercent(strategy.maxDrawdownEstimate)}
              </span>
            </div>
            <div>
              <span className="text-[11px] text-slate-400 block">Blended Fee</span>
              <span className="font-mono text-lg font-bold text-cyan-400 tabular-nums">
                {formatPercent(strategy.weightedExpenseRatio, 2)}
              </span>
            </div>
          </div>

          <div className="space-y-3 text-xs text-slate-300 leading-relaxed">
            <p><strong className="text-white">Why it fits:</strong> {strategy.rationale}</p>
            <p><strong className="text-white">Tax framing:</strong> {strategy.taxFramingNote}</p>
          </div>
        </div>

        {/* Visual Risk vs Return Frontier Map */}
        <div className="lg:col-span-5 bg-[#0E1624] border border-slate-800/90 rounded-xl p-5 sm:p-6 flex flex-col justify-between">
          <div>
            <h3 className="font-display text-base font-semibold text-white">
              Risk-Return Efficient Frontier
            </h3>
            <p className="text-xs text-slate-400 mt-0.5">
              Where your active strategy sits across risk postures
            </p>
          </div>

          <svg viewBox="0 0 360 210" className="w-full h-auto my-2" role="img" aria-label="Risk versus return frontier chart">
            <line x1={46} y1={175} x2={340} y2={175} stroke="#334155" />
            <line x1={46} y1={20} x2={46} y2={175} stroke="#334155" />
            <text x={193} y={198} textAnchor="middle" className="fill-slate-400 text-[10px]">
              Annualized Volatility (%)
            </text>
            <text
              x={16}
              y={98}
              textAnchor="middle"
              transform="rotate(-90 16 98)"
              className="fill-slate-400 text-[10px]"
            >
              Expected Return (%)
            </text>

            {/* Frontier Curve */}
            <polyline
              fill="none"
              stroke="#334155"
              strokeWidth={1.5}
              strokeDasharray="4 3"
              points={benchmarks
                .map((b) => {
                  const cx = 46 + (b.annualVolatility / 0.19) * 270;
                  const cy = 175 - ((b.expectedAnnualReturn - 0.04) / 0.06) * 140;
                  return `${cx.toFixed(1)},${cy.toFixed(1)}`;
                })
                .join(' ')}
            />

            {benchmarks.map((b) => {
              const cx = 46 + (b.annualVolatility / 0.19) * 270;
              const cy = 175 - ((b.expectedAnnualReturn - 0.04) / 0.06) * 140;
              const isCurrent = b.riskProfile === strategy.riskProfile;
              return (
                <g key={b.riskProfile}>
                  {isCurrent && (
                    <circle cx={cx} cy={cy} r={12} fill="#10B981" fillOpacity={0.2} />
                  )}
                  <circle
                    cx={cx}
                    cy={cy}
                    r={isCurrent ? 6 : 4.5}
                    fill={isCurrent ? '#10B981' : '#06B6D4'}
                    stroke="#070B12"
                    strokeWidth={1.5}
                  />
                  <text
                    x={cx}
                    y={cy - 10}
                    textAnchor="middle"
                    className={`text-[10px] font-medium capitalize ${
                      isCurrent ? 'fill-emerald-300 font-semibold' : 'fill-slate-400'
                    }`}
                  >
                    {b.riskProfile}
                  </text>
                </g>
              );
            })}
          </svg>
        </div>
      </section>

      {/* ETF Allocation Breakdown */}
      <section className="bg-[#0E1624] border border-slate-800/90 rounded-xl p-5 sm:p-6 space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="font-display text-base font-semibold text-white">
            ETF & Asset Sleeve Architecture
          </h3>
          <span className="font-mono text-xs text-slate-400 tabular-nums">
            Initial {formatCurrency(profile.initialCapital)}
          </span>
        </div>

        <div className="h-3 w-full rounded-full overflow-hidden flex gap-0.5 bg-slate-900">
          {strategy.allocations.map((s, idx) => (
            <div
              key={s.id}
              style={{
                width: `${s.targetWeight}%`,
                backgroundColor: SLEEVE_PALETTE[idx % SLEEVE_PALETTE.length],
              }}
            />
          ))}
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-slate-800 text-slate-400">
                <th className="py-2.5 pr-3">Sleeve</th>
                <th className="py-2.5 px-3">Role</th>
                <th className="py-2.5 px-3 text-right">Weight</th>
                <th className="py-2.5 px-3 text-right">Capital</th>
                <th className="py-2.5 px-3 text-right">Exp. Return</th>
                <th className="py-2.5 pl-3 text-right">ER</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/70">
              {strategy.allocations.map((s, idx) => (
                <tr key={s.id} className="hover:bg-slate-900/60">
                  <td className="py-3 pr-3">
                    <div className="flex items-center gap-2">
                      <span
                        className="w-2.5 h-2.5 rounded-full shrink-0"
                        style={{ backgroundColor: SLEEVE_PALETTE[idx % SLEEVE_PALETTE.length] }}
                      />
                      <span className="font-semibold text-white">{s.assetClass}</span>
                      <span className="font-mono text-slate-400">{s.ticker}</span>
                    </div>
                  </td>
                  <td className="py-3 px-3 text-slate-400">{s.role}</td>
                  <td className="py-3 px-3 text-right font-mono font-semibold text-white tabular-nums">
                    {s.targetWeight}%
                  </td>
                  <td className="py-3 px-3 text-right font-mono text-slate-300 tabular-nums">
                    {formatCurrency((s.targetWeight / 100) * profile.initialCapital)}
                  </td>
                  <td className="py-3 px-3 text-right font-mono text-emerald-400 tabular-nums">
                    {formatPercent(s.expectedReturn)}
                  </td>
                  <td className="py-3 pl-3 text-right font-mono text-slate-400 tabular-nums">
                    {formatPercent(s.expenseRatio, 2)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Two-Strategy Comparison Duel */}
      <section className="bg-[#0E1624] border border-slate-800/90 rounded-xl p-5 sm:p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <ArrowLeftRight className="w-4 h-4 text-emerald-400" />
            <div>
              <h2 className="font-display text-base font-semibold text-white">
                Strategy Duel: Profile A vs. Profile B
              </h2>
              <p className="text-xs text-slate-400">
                Compare compounding upside against drawdown depth over {profile.horizonYears} years
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <select
              aria-label="Strategy Profile A"
              value={profileA}
              onChange={(e) => setProfileA(e.target.value as RiskTolerance)}
              className="px-3 py-1.5 text-xs font-medium bg-slate-900 border border-slate-700 rounded-lg text-cyan-300"
            >
              <option value="conservative">A: Conservative</option>
              <option value="balanced">A: Balanced</option>
              <option value="growth">A: Growth</option>
              <option value="aggressive">A: Aggressive</option>
            </select>
            <span className="text-xs text-slate-500">vs</span>
            <select
              aria-label="Strategy Profile B"
              value={profileB}
              onChange={(e) => setProfileB(e.target.value as RiskTolerance)}
              className="px-3 py-1.5 text-xs font-medium bg-slate-900 border border-slate-700 rounded-lg text-emerald-300"
            >
              <option value="conservative">B: Conservative</option>
              <option value="balanced">B: Balanced</option>
              <option value="growth">B: Growth</option>
              <option value="aggressive">B: Aggressive</option>
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
          <div className="lg:col-span-7">
            <svg viewBox={`0 0 ${width} ${height}`} className="w-full h-auto" role="img" aria-label="Dual strategy comparison curves">
              {[0, 0.25, 0.5, 0.75, 1].map((f) => {
                const tick = Math.round(maxY * f);
                const y = yPos(tick);
                return (
                  <g key={f}>
                    <line x1={pad.left} y1={y} x2={width - pad.right} y2={y} stroke="#1E293B" />
                    <text
                      x={pad.left - 8}
                      y={y + 4}
                      textAnchor="end"
                      className="fill-slate-400 text-[10px] font-mono tabular-nums"
                    >
                      {tick >= 1000000
                        ? `$${(tick / 1000000).toFixed(1)}M`
                        : `$${Math.round(tick / 1000)}k`}
                    </text>
                  </g>
                );
              })}
              <polyline fill="none" stroke="#06B6D4" strokeWidth={2.25} strokeDasharray="6 4" points={pathA} />
              <polyline fill="none" stroke="#10B981" strokeWidth={3} points={pathB} />
              {simA.map((p, i) => {
                if (i !== 0 && i !== simA.length - 1 && i % Math.max(1, Math.floor(simA.length / 5)) !== 0) {
                  return null;
                }
                return (
                  <text
                    key={p.year}
                    x={xPos(i, simA.length)}
                    y={height - 8}
                    textAnchor="middle"
                    className="fill-slate-400 text-[10px] font-mono tabular-nums"
                  >
                    {p.calendarYear}
                  </text>
                );
              })}
            </svg>
          </div>

          <div className="lg:col-span-5 space-y-3">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-slate-800 text-slate-400">
                  <th className="py-2 pr-2 font-medium">Metric</th>
                  <th className="py-2 px-2 text-right text-cyan-300 capitalize">A: {profileA}</th>
                  <th className="py-2 pl-2 text-right text-emerald-300 capitalize">B: {profileB}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/70">
                <tr>
                  <td className="py-2.5 pr-2 text-slate-400">{profile.horizonYears}Y Projected</td>
                  <td className="py-2.5 px-2 text-right font-mono font-semibold text-white tabular-nums">
                    {formatCurrency(endA)}
                  </td>
                  <td className="py-2.5 pl-2 text-right font-mono font-semibold text-emerald-400 tabular-nums">
                    {formatCurrency(endB)}
                  </td>
                </tr>
                <tr>
                  <td className="py-2.5 pr-2 text-slate-400">Expected CAGR</td>
                  <td className="py-2.5 px-2 text-right font-mono tabular-nums">{formatPercent(stratA.expectedAnnualReturn)}</td>
                  <td className="py-2.5 pl-2 text-right font-mono tabular-nums">{formatPercent(stratB.expectedAnnualReturn)}</td>
                </tr>
                <tr>
                  <td className="py-2.5 pr-2 text-slate-400">Max Drawdown</td>
                  <td className="py-2.5 px-2 text-right font-mono text-rose-400 tabular-nums">-{formatPercent(stratA.maxDrawdownEstimate)}</td>
                  <td className="py-2.5 pl-2 text-right font-mono text-rose-400 tabular-nums">-{formatPercent(stratB.maxDrawdownEstimate)}</td>
                </tr>
                <tr>
                  <td className="py-2.5 pr-2 text-slate-400">Shock Recovery</td>
                  <td className="py-2.5 px-2 text-right font-mono tabular-nums">{stratA.recoveryMonthsInShock} mo</td>
                  <td className="py-2.5 pl-2 text-right font-mono tabular-nums">{stratB.recoveryMonthsInShock} mo</td>
                </tr>
              </tbody>
            </table>
            <div className="pt-2 flex items-start gap-2 text-xs text-slate-400">
              <Info className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
              <span>
                Net spread:{' '}
                <strong className="font-mono text-white">
                  {endB >= endA ? '+' : ''}
                  {formatCurrency(endB - endA)}
                </strong>
              </span>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};
