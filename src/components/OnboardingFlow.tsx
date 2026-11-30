import React, { useState } from 'react';
import { Check, ShieldCheck, X } from 'lucide-react';
import type {
  InvestorSegment,
  PrimaryGoal,
  RiskTolerance,
  UserProfile,
} from '../types/jarwis';
import {
  buildStrategyForProfile,
  formatCurrency,
  GOAL_LABELS,
  SEGMENT_LABELS,
} from '../engine/portfolioEngine';
import { AllocationRing } from './AllocationRing';

interface OnboardingFlowProps {
  initialProfile: UserProfile;
  onComplete: (profile: UserProfile) => void;
  onCancel?: () => void;
}

export const OnboardingFlow: React.FC<OnboardingFlowProps> = ({
  initialProfile,
  onComplete,
  onCancel,
}) => {
  const [draft, setDraft] = useState<UserProfile>(initialProfile);
  const previewStrategy = buildStrategyForProfile(draft);

  const projectedValue = Math.round(
    draft.initialCapital * Math.pow(1 + previewStrategy.expectedAnnualReturn, draft.horizonYears) +
      draft.monthlyContribution *
        12 *
        ((Math.pow(1 + previewStrategy.expectedAnnualReturn, draft.horizonYears) - 1) /
          Math.max(0.01, previewStrategy.expectedAnnualReturn))
  );

  return (
    <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
      <div className="max-w-5xl w-full bg-[#0E1624] border border-slate-800 rounded-2xl overflow-hidden my-auto">
        <div className="px-6 py-4 border-b border-slate-800 flex items-center justify-between gap-4">
          <div>
            <h2 className="font-display text-lg font-semibold text-white">
              Goal & Portfolio Calibration Studio
            </h2>
            <p className="text-xs text-slate-400">
              Tune your persona, goal horizon, risk posture, and capital — watch the allocation ring update live
            </p>
          </div>
          {onCancel && (
            <button
              type="button"
              onClick={onCancel}
              aria-label="Close calibration studio"
              className="p-2 text-slate-400 hover:text-white rounded-lg hover:bg-slate-800 transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          )}
        </div>

        <div className="p-6 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Left Interactive Controls */}
          <div className="lg:col-span-7 space-y-5">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1.5">
                  Profile Name
                </label>
                <input
                  type="text"
                  value={draft.name}
                  onChange={(e) => setDraft({ ...draft, name: e.target.value })}
                  className="w-full px-3.5 py-2 text-sm bg-slate-950 border border-slate-700 rounded-lg text-white focus:outline-none focus:border-emerald-500"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1.5">
                  Primary Financial Goal
                </label>
                <select
                  value={draft.primaryGoal}
                  onChange={(e) =>
                    setDraft({ ...draft, primaryGoal: e.target.value as PrimaryGoal })
                  }
                  className="w-full px-3.5 py-2 text-sm bg-slate-950 border border-slate-700 rounded-lg text-white focus:outline-none focus:border-emerald-500"
                >
                  {(Object.keys(GOAL_LABELS) as PrimaryGoal[]).map((g) => (
                    <option key={g} value={g}>
                      {GOAL_LABELS[g]}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <span className="block text-xs font-medium text-slate-300 mb-2">
                Investor Segment
              </span>
              <div className="flex flex-wrap gap-2">
                {(Object.keys(SEGMENT_LABELS) as InvestorSegment[]).map((seg) => {
                  const active = draft.segment === seg;
                  return (
                    <button
                      key={seg}
                      type="button"
                      onClick={() => setDraft({ ...draft, segment: seg })}
                      className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors cursor-pointer ${
                        active
                          ? 'bg-emerald-500/15 border-emerald-400 text-emerald-300'
                          : 'bg-slate-900 border-slate-800 text-slate-300 hover:border-slate-700'
                      }`}
                    >
                      {active && <Check className="w-3.5 h-3.5" />}
                      {SEGMENT_LABELS[seg]}
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <span className="block text-xs font-medium text-slate-300 mb-2">
                Risk Posture
              </span>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {(['conservative', 'balanced', 'growth', 'aggressive'] as RiskTolerance[]).map(
                  (risk) => {
                    const active = draft.riskTolerance === risk;
                    return (
                      <button
                        key={risk}
                        type="button"
                        onClick={() => setDraft({ ...draft, riskTolerance: risk })}
                        className={`px-3 py-2 text-xs font-semibold capitalize rounded-lg border transition-colors cursor-pointer ${
                          active
                            ? 'bg-emerald-500 text-slate-950 border-emerald-400'
                            : 'bg-slate-900 border-slate-800 text-slate-300 hover:border-slate-700'
                        }`}
                      >
                        {risk}
                      </button>
                    );
                  }
                )}
              </div>
            </div>

            <div className="p-4 rounded-xl bg-slate-900/80 border border-slate-800 space-y-4">
              <div>
                <div className="flex justify-between text-xs mb-1.5">
                  <span className="text-slate-300">Horizon</span>
                  <span className="font-mono font-semibold text-emerald-400 tabular-nums">
                    {draft.horizonYears} years ({2026 + draft.horizonYears})
                  </span>
                </div>
                <input
                  type="range"
                  min={2}
                  max={30}
                  step={1}
                  value={draft.horizonYears}
                  onChange={(e) => setDraft({ ...draft, horizonYears: Number(e.target.value) })}
                  className="w-full fintech-slider"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs text-slate-400 mb-1">Initial Capital ($)</label>
                  <input
                    type="number"
                    min={0}
                    step={500}
                    value={draft.initialCapital}
                    onChange={(e) =>
                      setDraft({ ...draft, initialCapital: Math.max(0, Number(e.target.value)) })
                    }
                    className="w-full px-3 py-2 text-sm font-mono tabular-nums bg-slate-950 border border-slate-700 rounded-lg text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs text-slate-400 mb-1">Monthly Contribution ($)</label>
                  <input
                    type="number"
                    min={0}
                    step={50}
                    value={draft.monthlyContribution}
                    onChange={(e) =>
                      setDraft({
                        ...draft,
                        monthlyContribution: Math.max(0, Number(e.target.value)),
                      })
                    }
                    className="w-full px-3 py-2 text-sm font-mono tabular-nums bg-slate-950 border border-slate-700 rounded-lg text-white"
                  />
                </div>
              </div>
            </div>

            <label className="flex items-center gap-3 text-xs text-slate-300 cursor-pointer">
              <input
                type="checkbox"
                checked={draft.hasEmergencyFund}
                onChange={(e) => setDraft({ ...draft, hasEmergencyFund: e.target.checked })}
                className="h-4 w-4 accent-emerald-500 rounded cursor-pointer"
              />
              <span>I already hold a separate 3–6 month cash emergency reserve</span>
            </label>
          </div>

          {/* Right Live Ring Preview */}
          <div className="lg:col-span-5 bg-slate-900/70 border border-slate-800 rounded-xl p-5 space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <span className="text-[11px] text-slate-400 block">Live Strategy Output</span>
                <h3 className="font-display text-base font-semibold text-white">
                  {previewStrategy.name}
                </h3>
              </div>
              <div className="text-right">
                <span className="text-[11px] text-slate-400 block">Est. {draft.horizonYears}Y</span>
                <span className="font-mono text-sm font-bold text-emerald-400 tabular-nums">
                  {formatCurrency(projectedValue)}
                </span>
              </div>
            </div>

            <AllocationRing strategy={previewStrategy} initialCapital={draft.initialCapital} />

            <div className="pt-2 flex items-center justify-between gap-3">
              <span className="text-[11px] text-slate-500 flex items-center gap-1.5">
                <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
                Educational simulation
              </span>
              <button
                type="button"
                onClick={() => onComplete({ ...draft, name: draft.name.trim() || 'Investor' })}
                className="px-5 py-2.5 text-xs font-semibold text-slate-950 bg-emerald-400 hover:bg-emerald-300 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                Apply to Workspace
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
