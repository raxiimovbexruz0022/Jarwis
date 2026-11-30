import React, { useState } from 'react';
import {
  AlertTriangle,
  ArrowUpRight,
  CheckCircle2,
  Plus,
  RotateCcw,
  SlidersHorizontal,
  Sparkles,
  Zap,
} from 'lucide-react';
import type {
  Milestone,
  PrimaryGoal,
  ProjectionPoint,
  RebalanceAction,
  ShockPreset,
  StrategyRecommendation,
  UserProfile,
  WhatIfParams,
} from '../types/jarwis';
import {
  DEFAULT_WHAT_IF,
  formatCurrency,
  formatPercent,
  GOAL_LABELS,
  SHOCK_LABELS,
} from '../engine/portfolioEngine';
import { ProjectionChart } from './ProjectionChart';
import { AllocationRing } from './AllocationRing';

interface OverviewDashboardProps {
  profile: UserProfile;
  strategy: StrategyRecommendation;
  whatIf: WhatIfParams;
  onChangeWhatIf: (next: WhatIfParams) => void;
  projection: ProjectionPoint[];
  rebalanceActions: RebalanceAction[];
  onSimulateRebalance: () => void;
  isRebalanced: boolean;
  milestones: Milestone[];
  onAddMilestone: (m: Milestone) => void;
  onRemoveMilestone: (id: string) => void;
  onOpenAiWithPrompt: (prompt: string) => void;
}

const QUICK_SCENARIOS: Array<{ label: string; patch: WhatIfParams }> = [
  { label: 'Baseline Plan', patch: DEFAULT_WHAT_IF },
  {
    label: '+$500/mo Boost',
    patch: { ...DEFAULT_WHAT_IF, monthlyDelta: 500 },
  },
  {
    label: '-20% Market Dip',
    patch: { ...DEFAULT_WHAT_IF, shockPreset: 'correction_20' },
  },
  {
    label: '6-Mo Sabbatical Pause',
    patch: { ...DEFAULT_WHAT_IF, pauseMonths: 6 },
  },
  {
    label: '-35% Bear Crash',
    patch: { ...DEFAULT_WHAT_IF, shockPreset: 'bear_35' },
  },
];

export const OverviewDashboard: React.FC<OverviewDashboardProps> = ({
  profile,
  strategy,
  whatIf,
  onChangeWhatIf,
  projection,
  rebalanceActions,
  onSimulateRebalance,
  isRebalanced,
  milestones,
  onAddMilestone,
  onRemoveMilestone,
  onOpenAiWithPrompt,
}) => {
  const [showNewMilestone, setShowNewMilestone] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [newTarget, setNewTarget] = useState(50000);
  const [newSaved, setNewSaved] = useState(8000);
  const [newCategory, setNewCategory] = useState<PrimaryGoal>('first_home');

  const finalPoint = projection[projection.length - 1];
  const scenarioDelta = finalPoint.scenario - finalPoint.baseline;
  const hasScenarioChanges =
    whatIf.monthlyDelta !== 0 ||
    whatIf.shockPreset !== 'none' ||
    whatIf.horizonDeltaYears !== 0 ||
    whatIf.pauseMonths !== 0 ||
    Math.abs(whatIf.feeDragPercent - 0.08) > 0.01;

  const maxDrift = Math.max(...rebalanceActions.map((a) => Math.abs(a.driftPct)));
  const driftExceeded = maxDrift >= 3.0;
  const effectiveMonthly = Math.max(0, profile.monthlyContribution + whatIf.monthlyDelta);

  const handleCreateMilestone = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim()) return;
    const monthsLeft = Math.max(
      1,
      Math.ceil((newTarget - newSaved) / Math.max(250, effectiveMonthly * 0.4))
    );
    onAddMilestone({
      id: `m-${Date.now()}`,
      title: newTitle.trim(),
      category: newCategory,
      targetAmount: Math.max(1000, newTarget),
      currentSaved: Math.max(0, newSaved),
      allocatedSharePct: 25,
      targetYear: 2026 + Math.max(1, Math.round(monthsLeft / 12)),
    });
    setNewTitle('');
    setShowNewMilestone(false);
  };

  return (
    <div className="space-y-6">
      {/* Interactive Quick-Scenario Bar */}
      <section className="flex flex-wrap items-center justify-between gap-3 bg-[#0E1624] border border-slate-800/90 rounded-xl px-4 py-3">
        <div className="flex items-center gap-2 text-xs font-medium text-slate-300">
          <Zap className="w-4 h-4 text-emerald-400 shrink-0" />
          <span className="whitespace-nowrap">Instant Stress Test:</span>
        </div>
        <div className="flex flex-wrap items-center gap-1.5">
          {QUICK_SCENARIOS.map((item) => {
            const isActive =
              item.patch.monthlyDelta === whatIf.monthlyDelta &&
              item.patch.shockPreset === whatIf.shockPreset &&
              item.patch.pauseMonths === whatIf.pauseMonths &&
              item.patch.horizonDeltaYears === whatIf.horizonDeltaYears;
            return (
              <button
                key={item.label}
                type="button"
                onClick={() => onChangeWhatIf(item.patch)}
                className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  isActive
                    ? 'bg-emerald-500 text-slate-950 font-semibold'
                    : 'bg-slate-900 text-slate-300 hover:bg-slate-800 hover:text-white border border-slate-800'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </div>
      </section>

      {/* Top 4-KPI Strip */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-[#0E1624] border border-slate-800/90 rounded-xl p-4 sm:p-5">
          <span className="text-xs font-medium text-slate-400 block">
            Projected Wealth ({finalPoint.calendarYear})
          </span>
          <div className="mt-1.5 font-mono text-2xl font-bold text-white tabular-nums">
            {formatCurrency(finalPoint.scenario)}
          </div>
          <div className="mt-1 text-xs text-slate-400 tabular-nums">
            {formatCurrency(finalPoint.contributions)} contributed · {formatPercent(strategy.expectedAnnualReturn)} CAGR
          </div>
        </div>

        <div className="bg-[#0E1624] border border-slate-800/90 rounded-xl p-4 sm:p-5">
          <span className="text-xs font-medium text-slate-400 block">
            Scenario Impact
          </span>
          <div
            className={`mt-1.5 font-mono text-2xl font-bold tabular-nums ${
              scenarioDelta > 0
                ? 'text-emerald-400'
                : scenarioDelta < 0
                  ? 'text-rose-400'
                  : 'text-slate-100'
            }`}
          >
            {scenarioDelta >= 0 ? '+' : ''}
            {formatCurrency(scenarioDelta)}
          </div>
          <div className="mt-1 text-xs text-slate-400 truncate">
            {hasScenarioChanges ? SHOCK_LABELS[whatIf.shockPreset] : 'Aligned to baseline plan'}
          </div>
        </div>

        <div className="bg-[#0E1624] border border-slate-800/90 rounded-xl p-4 sm:p-5">
          <span className="text-xs font-medium text-slate-400 block">
            Monthly Pace
          </span>
          <div className="mt-1.5 font-mono text-2xl font-bold text-white tabular-nums">
            {formatCurrency(effectiveMonthly)}/mo
          </div>
          <div className="mt-1 text-xs text-slate-400 tabular-nums">
            {whatIf.pauseMonths > 0
              ? `Paused ${whatIf.pauseMonths} mo upfront`
              : `Base ${formatCurrency(profile.initialCapital)}`}
          </div>
        </div>

        <div className="bg-[#0E1624] border border-slate-800/90 rounded-xl p-4 sm:p-5">
          <span className="text-xs font-medium text-slate-400 block">
            Portfolio Drift
          </span>
          <div className="mt-1.5 flex items-center gap-2">
            {driftExceeded ? (
              <>
                <AlertTriangle className="w-5 h-5 text-amber-400 shrink-0" />
                <span className="font-mono text-2xl font-bold text-amber-400 tabular-nums">
                  +{maxDrift.toFixed(1)}%
                </span>
              </>
            ) : (
              <>
                <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0" />
                <span className="font-mono text-2xl font-bold text-emerald-400 tabular-nums">
                  {maxDrift.toFixed(1)}%
                </span>
              </>
            )}
          </div>
          <div className="mt-1 text-xs text-slate-400">
            {driftExceeded ? 'Threshold 3.0% exceeded' : 'Within 3.0% guardrail'}
          </div>
        </div>
      </section>

      {/* Hero Visual Grid: Wealth Horizon Chart + Interactive Radial Allocation Ring */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        <div className="lg:col-span-8 bg-[#0E1624] border border-slate-800/90 rounded-xl p-5 sm:p-6 flex flex-col justify-between space-y-5">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <h2 className="font-display text-lg font-semibold text-white">
                Wealth Trajectory & Stress Horizon
              </h2>
              <p className="text-xs text-slate-400 mt-0.5">
                {strategy.name} · {profile.horizonYears + whatIf.horizonDeltaYears}-year compounding path
              </p>
            </div>
            <button
              type="button"
              onClick={() =>
                onOpenAiWithPrompt(
                  `Analyze my live scenario: ${formatCurrency(effectiveMonthly)}/mo contribution, shock "${SHOCK_LABELS[whatIf.shockPreset]}", pause ${whatIf.pauseMonths} months. What is the smartest next move?`
                )
              }
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-emerald-300 bg-emerald-500/10 hover:bg-emerald-500/20 border border-emerald-500/30 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Sparkles className="w-3.5 h-3.5" />
              Test With Robo-Advisor
            </button>
          </div>

          <ProjectionChart
            points={projection}
            milestones={milestones}
            hasScenarioChanges={hasScenarioChanges}
          />

          {/* Inline Interactive What-If Sliders */}
          <div className="pt-4 border-t border-slate-800/80 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-xs font-semibold text-slate-200">
                <SlidersHorizontal className="w-3.5 h-3.5 text-emerald-400" />
                <span>Live What-If Controls</span>
              </div>
              {hasScenarioChanges && (
                <button
                  type="button"
                  onClick={() => onChangeWhatIf(DEFAULT_WHAT_IF)}
                  className="inline-flex items-center gap-1 text-xs text-slate-400 hover:text-white cursor-pointer"
                >
                  <RotateCcw className="w-3 h-3" />
                  Reset
                </button>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
              <div>
                <div className="flex justify-between text-[11px] mb-1.5">
                  <span className="text-slate-400">Monthly Shift</span>
                  <span className="font-mono font-semibold text-emerald-400 tabular-nums">
                    {whatIf.monthlyDelta >= 0 ? '+' : ''}
                    {formatCurrency(whatIf.monthlyDelta)}
                  </span>
                </div>
                <input
                  type="range"
                  aria-label="Monthly Contribution Shift"
                  min={-Math.min(1000, profile.monthlyContribution)}
                  max={2500}
                  step={50}
                  value={whatIf.monthlyDelta}
                  onChange={(e) =>
                    onChangeWhatIf({ ...whatIf, monthlyDelta: Number(e.target.value) })
                  }
                  className="w-full fintech-slider"
                />
              </div>

              <div>
                <div className="flex justify-between text-[11px] mb-1.5">
                  <span className="text-slate-400">Income Pause</span>
                  <span className="font-mono font-semibold text-amber-400 tabular-nums">
                    {whatIf.pauseMonths} mo
                  </span>
                </div>
                <input
                  type="range"
                  aria-label="Contribution Pause Months"
                  min={0}
                  max={24}
                  step={1}
                  value={whatIf.pauseMonths}
                  onChange={(e) =>
                    onChangeWhatIf({ ...whatIf, pauseMonths: Number(e.target.value) })
                  }
                  className="w-full fintech-slider"
                />
              </div>

              <div>
                <div className="flex justify-between text-[11px] mb-1.5">
                  <span className="text-slate-400">Deadline Shift</span>
                  <span className="font-mono font-semibold text-cyan-400 tabular-nums">
                    {whatIf.horizonDeltaYears >= 0 ? '+' : ''}
                    {whatIf.horizonDeltaYears} yrs
                  </span>
                </div>
                <input
                  type="range"
                  aria-label="Goal Deadline Shift"
                  min={-4}
                  max={10}
                  step={1}
                  value={whatIf.horizonDeltaYears}
                  onChange={(e) =>
                    onChangeWhatIf({ ...whatIf, horizonDeltaYears: Number(e.target.value) })
                  }
                  className="w-full fintech-slider"
                />
              </div>

              <div>
                <label className="block text-[11px] text-slate-400 mb-1">
                  Market Shock Preset
                </label>
                <select
                  aria-label="Market Shock Preset"
                  value={whatIf.shockPreset}
                  onChange={(e) =>
                    onChangeWhatIf({
                      ...whatIf,
                      shockPreset: e.target.value as ShockPreset,
                    })
                  }
                  className="w-full px-2.5 py-1.5 text-xs bg-slate-900 border border-slate-700 rounded-lg text-slate-200 focus:outline-none focus:border-emerald-500"
                >
                  {(Object.keys(SHOCK_LABELS) as ShockPreset[]).map((key) => (
                    <option key={key} value={key}>
                      {SHOCK_LABELS[key]}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>
        </div>

        {/* Right: Interactive Radial Portfolio Ring */}
        <div className="lg:col-span-4 bg-[#0E1624] border border-slate-800/90 rounded-xl p-5 sm:p-6 flex flex-col">
          <div className="mb-3">
            <h3 className="font-display text-base font-semibold text-white">
              Target Allocation Mix
            </h3>
            <p className="text-xs text-slate-400 mt-0.5">
              Hover any sleeve to inspect yield & capital weight
            </p>
          </div>
          <AllocationRing strategy={strategy} initialCapital={profile.initialCapital} />
        </div>
      </section>

      {/* Visual Milestones (Radial Gauges) + Diverging Drift Radar */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Visual Milestone Rings */}
        <div className="lg:col-span-6 bg-[#0E1624] border border-slate-800/90 rounded-xl p-5 sm:p-6 space-y-5">
          <div className="flex items-center justify-between gap-4">
            <div>
              <h3 className="font-display text-base font-semibold text-white">
                Life Milestone Gauges
              </h3>
              <p className="text-xs text-slate-400 mt-0.5">
                Live progress & projected completion dates
              </p>
            </div>
            <button
              type="button"
              onClick={() => setShowNewMilestone(!showNewMilestone)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-200 bg-slate-900 hover:bg-slate-800 border border-slate-700 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              Add Goal
            </button>
          </div>

          {showNewMilestone && (
            <form
              onSubmit={handleCreateMilestone}
              className="p-4 border border-slate-800 rounded-lg bg-slate-900/80 space-y-3"
            >
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <input
                  type="text"
                  placeholder="Goal title (e.g. Tokyo Sabbatical)"
                  value={newTitle}
                  onChange={(e) => setNewTitle(e.target.value)}
                  className="px-3 py-2 text-xs bg-slate-950 border border-slate-700 rounded-lg text-white"
                  required
                />
                <select
                  value={newCategory}
                  onChange={(e) => setNewCategory(e.target.value as PrimaryGoal)}
                  className="px-3 py-2 text-xs bg-slate-950 border border-slate-700 rounded-lg text-white"
                >
                  {(Object.keys(GOAL_LABELS) as PrimaryGoal[]).map((g) => (
                    <option key={g} value={g}>
                      {GOAL_LABELS[g]}
                    </option>
                  ))}
                </select>
                <div>
                  <label className="block text-[11px] text-slate-400 mb-1">Target ($)</label>
                  <input
                    type="number"
                    min={1000}
                    step={500}
                    value={newTarget}
                    onChange={(e) => setNewTarget(Number(e.target.value))}
                    className="w-full px-3 py-1.5 text-xs font-mono bg-slate-950 border border-slate-700 rounded-lg text-white"
                  />
                </div>
                <div>
                  <label className="block text-[11px] text-slate-400 mb-1">Saved ($)</label>
                  <input
                    type="number"
                    min={0}
                    step={500}
                    value={newSaved}
                    onChange={(e) => setNewSaved(Number(e.target.value))}
                    className="w-full px-3 py-1.5 text-xs font-mono bg-slate-950 border border-slate-700 rounded-lg text-white"
                  />
                </div>
              </div>
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowNewMilestone(false)}
                  className="px-3 py-1.5 text-xs text-slate-400 hover:text-white cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-3.5 py-1.5 text-xs font-semibold text-slate-950 bg-emerald-400 hover:bg-emerald-300 rounded-lg cursor-pointer"
                >
                  Add Milestone
                </button>
              </div>
            </form>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            {milestones.map((m) => {
              const pct = Math.min(100, Math.round((m.currentSaved / m.targetAmount) * 100));
              const remaining = Math.max(0, m.targetAmount - m.currentSaved);
              const pacePerMonth = Math.max(120, effectiveMonthly * (m.allocatedSharePct / 100));
              const estMonths = Math.ceil(remaining / pacePerMonth);
              const estYear = 2026 + Math.floor(estMonths / 12);
              const r = 22;
              const circ = 2 * Math.PI * r;
              const strokeDashoffset = circ - (pct / 100) * circ;

              return (
                <div
                  key={m.id}
                  className="p-4 rounded-xl bg-slate-900/70 border border-slate-800/90 flex items-center gap-3.5"
                >
                  <div className="relative w-14 h-14 shrink-0 flex items-center justify-center">
                    <svg className="w-14 h-14 -rotate-90" viewBox="0 0 56 56">
                      <circle
                        cx={28}
                        cy={28}
                        r={r}
                        fill="transparent"
                        stroke="#1E293B"
                        strokeWidth={5}
                      />
                      <circle
                        cx={28}
                        cy={28}
                        r={r}
                        fill="transparent"
                        stroke={pct >= 80 ? '#10B981' : '#06B6D4'}
                        strokeWidth={5}
                        strokeDasharray={circ}
                        strokeDashoffset={strokeDashoffset}
                        strokeLinecap="round"
                      />
                    </svg>
                    <span className="absolute font-mono text-[11px] font-bold text-white tabular-nums">
                      {pct}%
                    </span>
                  </div>

                  <div className="min-w-0 flex-1">
                    <div className="text-sm font-semibold text-white truncate">{m.title}</div>
                    <div className="font-mono text-xs text-slate-300 tabular-nums mt-0.5">
                      {formatCurrency(m.currentSaved)} / {formatCurrency(m.targetAmount)}
                    </div>
                    <div className="flex items-center justify-between gap-2 mt-1 text-[11px] text-slate-400">
                      <span>Est. {estYear} ({estMonths}m)</span>
                      {milestones.length > 1 && (
                        <button
                          type="button"
                          onClick={() => onRemoveMilestone(m.id)}
                          className="text-slate-500 hover:text-rose-400 cursor-pointer"
                        >
                          Remove
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Visual Diverging Drift Radar + Smart Rebalance */}
        <div className="lg:col-span-6 bg-[#0E1624] border border-slate-800/90 rounded-xl p-5 sm:p-6 space-y-5">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h3 className="font-display text-base font-semibold text-white">
                Drift Radar & Rebalancing Nudge
              </h3>
              <p className="text-xs text-slate-400 mt-0.5">
                {driftExceeded
                  ? 'Equity rally created drift above 3.0% band — cash-flow rebalance ready'
                  : 'All sleeves balanced inside ±3.0% tolerance corridor'}
              </p>
            </div>
            <button
              type="button"
              onClick={onSimulateRebalance}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                isRebalanced
                  ? 'bg-slate-800 text-slate-200 hover:bg-slate-700'
                  : 'bg-emerald-500 text-slate-950 hover:bg-emerald-400'
              }`}
            >
              {isRebalanced ? 'Simulate Market Drift' : 'Execute Rebalance'}
              <ArrowUpRight className="w-3.5 h-3.5" />
            </button>
          </div>

          {/* Diverging Visual Bars */}
          <div className="space-y-3">
            {rebalanceActions.map((row) => {
              const clamped = Math.max(-7, Math.min(7, row.driftPct));
              const barPct = (Math.abs(clamped) / 7) * 50; // max 50% of half-bar
              const isOver = row.driftPct > 0;
              const isAlert = Math.abs(row.driftPct) >= 2.5;

              return (
                <div key={row.ticker} className="space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="font-medium text-slate-200 truncate">{row.assetClass}</span>
                      <span className="font-mono text-[11px] text-slate-500">{row.ticker}</span>
                    </div>
                    <div className="flex items-center gap-3 font-mono tabular-nums shrink-0">
                      <span
                        className={
                          isAlert
                            ? 'text-amber-400 font-semibold'
                            : 'text-slate-400'
                        }
                      >
                        {row.driftPct >= 0 ? '+' : ''}
                        {row.driftPct.toFixed(1)}%
                      </span>
                      <span className="w-24 text-right text-[11px]">
                        {row.action === 'Hold' ? (
                          <span className="text-slate-500">On target</span>
                        ) : row.action === 'Trim' ? (
                          <span className="text-amber-400">Trim {formatCurrency(Math.abs(row.dollarDiff))}</span>
                        ) : (
                          <span className="text-emerald-400">Add {formatCurrency(row.dollarDiff)}</span>
                        )}
                      </span>
                    </div>
                  </div>

                  {/* Diverging Bar Track */}
                  <div className="relative h-2.5 bg-slate-900 rounded-full overflow-hidden border border-slate-800">
                    {/* Centerline */}
                    <div className="absolute left-1/2 top-0 bottom-0 w-px bg-slate-600 z-10" />
                    <div
                      className={`absolute top-0 bottom-0 transition-all duration-300 ${
                        isOver
                          ? isAlert
                            ? 'bg-amber-400'
                            : 'bg-cyan-400'
                          : isAlert
                            ? 'bg-emerald-400'
                            : 'bg-emerald-500/70'
                      }`}
                      style={{
                        left: isOver ? '50%' : `${50 - barPct}%`,
                        width: `${barPct}%`,
                      }}
                    />
                  </div>
                </div>
              );
            })}
          </div>

          <div className="pt-3 border-t border-slate-800/80 text-xs text-slate-400 leading-relaxed">
            <strong className="text-slate-200">Tax-Aware Routing:</strong> Direct your next monthly deposits ({formatCurrency(effectiveMonthly)}/mo) into underweight sleeves first to fix drift without selling gains.
          </div>
        </div>
      </section>
    </div>
  );
};
