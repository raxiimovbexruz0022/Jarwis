export type InvestorSegment =
  | 'young_professional'
  | 'freelancer'
  | 'expat'
  | 'ethical_halal_esg'
  | 'retirement_planner';

export type RiskTolerance = 'conservative' | 'balanced' | 'growth' | 'aggressive';

export type PrimaryGoal =
  | 'first_home'
  | 'wealth_compounding'
  | 'sabbatical'
  | 'retirement'
  | 'emergency_buffer';

export type ShockPreset =
  | 'none'
  | 'correction_20'
  | 'bear_35'
  | 'stagflation'
  | 'rate_cut_rally';

export interface UserProfile {
  name: string;
  segment: InvestorSegment;
  primaryGoal: PrimaryGoal;
  horizonYears: number;
  riskTolerance: RiskTolerance;
  initialCapital: number;
  monthlyContribution: number;
  taxWrapper: 'tax_advantaged' | 'taxable_brokerage' | 'hybrid';
  hasEmergencyFund: boolean;
}

export interface AssetSlice {
  id: string;
  assetClass: string;
  ticker: string;
  vehicleName: string;
  targetWeight: number; // 0-100
  actualWeight: number; // simulated drifted weight 0-100
  expectedReturn: number; // decimal e.g. 0.082
  volatility: number; // decimal e.g. 0.16
  expenseRatio: number; // decimal e.g. 0.0004
  yield: number; // decimal e.g. 0.018
  color: string;
  role: string;
}

export interface StrategyRecommendation {
  id: string;
  name: string;
  subtitle: string;
  riskProfile: RiskTolerance;
  expectedAnnualReturn: number;
  annualVolatility: number;
  maxDrawdownEstimate: number;
  weightedExpenseRatio: number;
  incomeYield: number;
  sharpeEstimate: number;
  recoveryMonthsInShock: number;
  rationale: string;
  taxFramingNote: string;
  liquidityNote: string;
  allocations: AssetSlice[];
}

export interface WhatIfParams {
  monthlyDelta: number; // USD delta
  shockPreset: ShockPreset;
  horizonDeltaYears: number; // -5 to +10
  pauseMonths: number; // 0 to 24
  feeDragPercent: number; // 0.05 to 1.50
}

export interface ProjectionPoint {
  year: number;
  calendarYear: number;
  baseline: number;
  scenario: number;
  contributions: number;
  p10: number;
  p90: number;
}

export interface RebalanceAction {
  assetClass: string;
  ticker: string;
  targetWeight: number;
  actualWeight: number;
  driftPct: number;
  dollarDiff: number;
  action: 'Trim' | 'Add' | 'Hold';
  cashFlowMonthsToFix: number;
}

export interface Milestone {
  id: string;
  title: string;
  category: PrimaryGoal;
  targetAmount: number;
  allocatedSharePct: number; // share of portfolio/monthly pace or dedicated balance
  currentSaved: number;
  targetYear: number;
}

export interface MacroEventExplainer {
  id: string;
  dateLabel: string;
  headline: string;
  portfolioMovePct: number;
  plainEnglishCause: string;
  sleeveImpacts: Array<{
    assetClass: string;
    movePct: number;
    explanation: string;
  }>;
  behavioralGuidance: string;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'model';
  text: string;
  impactSummary?: string;
  scenarioPatch?: Partial<WhatIfParams>;
  shouldSuggestScenario?: boolean;
  suggestedFollowUps?: string[];
  timestamp: string;
}

export interface UnitEconomicsInputs {
  totalUsers: number;
  paidConversionPct: number;
  monthlyPriceUsd: number;
  partnerAffiliateArpuUsd: number;
  blendedCacUsd: number;
  monthlyChurnPct: number;
  aiQueriesPerPaidUserMonth: number;
  aiCostPerQueryUsd: number;
  dataInfraPerUserMonthUsd: number;
}
