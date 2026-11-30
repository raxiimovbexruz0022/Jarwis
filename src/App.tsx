import React, { useEffect, useMemo, useState } from 'react';
import {
  Activity,
  BarChart3,
  Bot,
  Briefcase,
  Compass,
  ShieldCheck,
  Sliders,
  X,
} from 'lucide-react';
import type { Milestone, UserProfile, WhatIfParams } from './types/jarwis';
import {
  buildStrategyForProfile,
  computeRebalancePlan,
  DEFAULT_MILESTONES,
  DEFAULT_USER_PROFILE,
  DEFAULT_WHAT_IF,
  formatCurrency,
  GOAL_LABELS,
  SEGMENT_LABELS,
  simulateProjection,
} from './engine/portfolioEngine';
import { OnboardingFlow } from './components/OnboardingFlow';
import { OverviewDashboard } from './components/OverviewDashboard';
import { StrategyComparison } from './components/StrategyComparison';
import { MarketAndBehavior } from './components/MarketAndBehavior';
import { BusinessEconomics } from './components/BusinessEconomics';
import { RoboAdvisorDock } from './components/RoboAdvisorDock';

type NavTab = 'overview' | 'strategy' | 'market' | 'economics';

const NAV_ITEMS: Array<{ id: NavTab; label: string; icon: React.ComponentType<{ className?: string }> }> = [
  { id: 'overview', label: 'Wealth Cockpit', icon: Activity },
  { id: 'strategy', label: 'Strategy Duel', icon: BarChart3 },
  { id: 'market', label: 'Macro & Impulse', icon: Compass },
  { id: 'economics', label: 'Unit Economics', icon: Briefcase },
];

const STORAGE_PROFILE_KEY = 'jarwis_user_profile_v2';
const STORAGE_MILESTONES_KEY = 'jarwis_milestones_v2';

export default function App() {
  const [showCalibrationModal, setShowCalibrationModal] = useState(false);
  const [mobileAdvisorOpen, setMobileAdvisorOpen] = useState(false);

  const [profile, setProfile] = useState<UserProfile>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_PROFILE_KEY);
      return saved ? (JSON.parse(saved) as UserProfile) : DEFAULT_USER_PROFILE;
    } catch {
      return DEFAULT_USER_PROFILE;
    }
  });

  const [milestones, setMilestones] = useState<Milestone[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_MILESTONES_KEY);
      return saved ? (JSON.parse(saved) as Milestone[]) : DEFAULT_MILESTONES;
    } catch {
      return DEFAULT_MILESTONES;
    }
  });

  const [activeTab, setActiveTab] = useState<NavTab>('overview');
  const [whatIf, setWhatIf] = useState<WhatIfParams>(DEFAULT_WHAT_IF);
  const [isRebalanced, setIsRebalanced] = useState(false);
  const [queuedAiPrompt, setQueuedAiPrompt] = useState<string | null>(null);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_PROFILE_KEY, JSON.stringify(profile));
      localStorage.setItem(STORAGE_MILESTONES_KEY, JSON.stringify(milestones));
    } catch {
      // Ignore storage quota errors
    }
  }, [profile, milestones]);

  const strategy = useMemo(() => {
    const base = buildStrategyForProfile(profile, isRebalanced ? -4.4 : 0);
    if (isRebalanced) {
      return {
        ...base,
        allocations: base.allocations.map((s) => ({ ...s, actualWeight: s.targetWeight })),
      };
    }
    return base;
  }, [profile, isRebalanced]);

  const projection = useMemo(
    () => simulateProjection(profile, strategy, whatIf),
    [profile, strategy, whatIf]
  );

  const rebalanceActions = useMemo(
    () =>
      computeRebalancePlan(
        strategy,
        Math.max(10000, profile.initialCapital),
        Math.max(250, profile.monthlyContribution + whatIf.monthlyDelta)
      ),
    [strategy, profile.initialCapital, profile.monthlyContribution, whatIf.monthlyDelta]
  );

  const handleCompleteCalibration = (nextProfile: UserProfile) => {
    setProfile(nextProfile);
    setShowCalibrationModal(false);
    setWhatIf(DEFAULT_WHAT_IF);
  };

  const handleOpenAiWithPrompt = (prompt: string) => {
    setQueuedAiPrompt(prompt);
    setMobileAdvisorOpen(true);
  };

  const handleApplyWhatIfPatch = (patch: Partial<WhatIfParams>) => {
    setWhatIf((prev) => ({
      monthlyDelta:
        typeof patch.monthlyDelta === 'number' ? patch.monthlyDelta : prev.monthlyDelta,
      shockPreset: patch.shockPreset ?? prev.shockPreset,
      horizonDeltaYears:
        typeof patch.horizonDeltaYears === 'number'
          ? patch.horizonDeltaYears
          : prev.horizonDeltaYears,
      pauseMonths:
        typeof patch.pauseMonths === 'number' ? patch.pauseMonths : prev.pauseMonths,
      feeDragPercent:
        typeof patch.feeDragPercent === 'number' ? patch.feeDragPercent : prev.feeDragPercent,
    }));
    setActiveTab('overview');
  };

  return (
    <div className="min-h-screen bg-[#070B12] fintech-grid-bg text-slate-100 flex flex-col">
      {/* Top Bar Contract: Brand — Single-Line Nav Links — Primary Action */}
      <header className="sticky top-0 z-30 bg-[#070B12]/90 backdrop-blur-md border-b border-slate-800/90">
        <div className="max-w-[1600px] mx-auto px-4 sm:px-6 py-3 flex items-center justify-between gap-8">
          <span className="font-display text-xl font-bold tracking-tight text-white whitespace-nowrap shrink-0">
            Jarwis
          </span>

          <nav className="hidden md:flex items-center gap-6" aria-label="Primary Navigation">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.id)}
                  className={`inline-flex items-center gap-2 py-1.5 text-sm font-medium border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    active
                      ? 'border-emerald-400 text-white'
                      : 'border-transparent text-slate-400 hover:text-slate-200'
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>

          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => setShowCalibrationModal(true)}
              className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-slate-950 bg-emerald-400 hover:bg-emerald-300 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Sliders className="w-3.5 h-3.5" />
              Calibrate Goals
            </button>
          </div>
        </div>

        {/* Mobile Nav Strip */}
        <div className="md:hidden border-t border-slate-800/80 px-4 py-2 flex items-center gap-2 overflow-x-auto">
          {NAV_ITEMS.map((item) => {
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`px-3 py-1.5 text-xs font-medium rounded-lg whitespace-nowrap shrink-0 cursor-pointer ${
                  active ? 'bg-emerald-500 text-slate-950 font-semibold' : 'bg-slate-900 text-slate-400'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </div>
      </header>

      {/* Main Fintech Cockpit + Persistent Live Robo-Advisor Dock */}
      <div className="flex-1 max-w-[1600px] w-full mx-auto px-4 sm:px-6 py-6 grid grid-cols-1 xl:grid-cols-[1fr_360px] gap-6 items-start">
        <main className="min-w-0 space-y-6">
          {/* Compact Profile Context Line */}
          <div className="flex flex-wrap items-center justify-between gap-3 text-xs text-slate-400">
            <div>
              <span className="text-white font-semibold">{profile.name}</span>
              <span className="mx-2" aria-hidden="true">·</span>
              <span>{SEGMENT_LABELS[profile.segment]}</span>
              <span className="mx-2" aria-hidden="true">·</span>
              <span>Goal: {GOAL_LABELS[profile.primaryGoal]} ({profile.horizonYears} yrs)</span>
            </div>
            <div className="font-mono tabular-nums text-slate-300">
              {formatCurrency(profile.initialCapital)} base · {formatCurrency(profile.monthlyContribution)}/mo
            </div>
          </div>

          {activeTab === 'overview' && (
            <OverviewDashboard
              profile={profile}
              strategy={strategy}
              whatIf={whatIf}
              onChangeWhatIf={setWhatIf}
              projection={projection}
              rebalanceActions={rebalanceActions}
              onSimulateRebalance={() => setIsRebalanced((prev) => !prev)}
              isRebalanced={isRebalanced}
              milestones={milestones}
              onAddMilestone={(m) => setMilestones((prev) => [...prev, m])}
              onRemoveMilestone={(id) =>
                setMilestones((prev) => prev.filter((item) => item.id !== id))
              }
              onOpenAiWithPrompt={handleOpenAiWithPrompt}
            />
          )}

          {activeTab === 'strategy' && (
            <StrategyComparison
              profile={profile}
              strategy={strategy}
              onEditOnboarding={() => setShowCalibrationModal(true)}
            />
          )}

          {activeTab === 'market' && (
            <MarketAndBehavior
              profile={profile}
              strategy={strategy}
              onOpenAiWithPrompt={handleOpenAiWithPrompt}
            />
          )}

          {activeTab === 'economics' && <BusinessEconomics />}
        </main>

        {/* Desktop Always-On Live Robo-Advisor Dock */}
        <aside className="hidden xl:block sticky top-[76px] h-[calc(100vh-104px)]">
          <RoboAdvisorDock
            profile={profile}
            strategy={strategy}
            whatIf={whatIf}
            milestones={milestones}
            onApplyWhatIfPatch={handleApplyWhatIfPatch}
            queuedPrompt={queuedAiPrompt}
            onConsumeQueuedPrompt={() => setQueuedAiPrompt(null)}
          />
        </aside>
      </div>

      {/* Mobile / Tablet Floating Robo-Advisor Button & Drawer */}
      <div className="xl:hidden">
        {!mobileAdvisorOpen && (
          <button
            type="button"
            onClick={() => setMobileAdvisorOpen(true)}
            className="fixed bottom-5 right-5 z-40 inline-flex items-center gap-2 px-4 py-3 rounded-full bg-emerald-400 hover:bg-emerald-300 text-slate-950 font-semibold text-xs shadow-lg shadow-emerald-950/50 cursor-pointer"
          >
            <Bot className="w-4 h-4" />
            Jarwis Robo-Advisor
          </button>
        )}

        {mobileAdvisorOpen && (
          <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-xs flex justify-end">
            <div className="w-full max-w-md h-full bg-[#0B121E] p-3 flex flex-col">
              <div className="flex justify-end pb-2">
                <button
                  type="button"
                  onClick={() => setMobileAdvisorOpen(false)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs text-slate-300 bg-slate-900 border border-slate-700 rounded-lg cursor-pointer"
                >
                  <X className="w-4 h-4" />
                  Close Advisor
                </button>
              </div>
              <div className="flex-1 min-h-0">
                <RoboAdvisorDock
                  profile={profile}
                  strategy={strategy}
                  whatIf={whatIf}
                  milestones={milestones}
                  onApplyWhatIfPatch={(patch) => {
                    handleApplyWhatIfPatch(patch);
                    setMobileAdvisorOpen(false);
                  }}
                  queuedPrompt={queuedAiPrompt}
                  onConsumeQueuedPrompt={() => setQueuedAiPrompt(null)}
                />
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Calibration Studio Modal */}
      {showCalibrationModal && (
        <OnboardingFlow
          initialProfile={profile}
          onComplete={handleCompleteCalibration}
          onCancel={() => setShowCalibrationModal(false)}
        />
      )}

      {/* Transparent Disclaimer Footer */}
      <footer className="border-t border-slate-800/80 bg-[#070B12] mt-auto">
        <div className="max-w-[1600px] mx-auto px-4 sm:px-6 py-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 text-xs text-slate-500">
          <span className="flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-slate-500 shrink-0" />
            <span>
              <strong>Educational Decision-Support Only:</strong> Jarwis is not a licensed financial advisor, fiduciary, or broker-dealer.
            </span>
          </span>
          <span className="shrink-0">Simulated projections do not guarantee future performance.</span>
        </div>
      </footer>
    </div>
  );
}
