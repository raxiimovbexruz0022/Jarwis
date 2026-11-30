import type {
  AssetSlice,
  MacroEventExplainer,
  Milestone,
  ProjectionPoint,
  RebalanceAction,
  RiskTolerance,
  StrategyRecommendation,
  UserProfile,
  WhatIfParams,
} from '../types/jarwis';

export const SEGMENT_LABELS: Record<UserProfile['segment'], string> = {
  young_professional: 'Young Professional',
  freelancer: 'Freelancer (Irregular Income)',
  expat: 'Cross-Border Expat',
  ethical_halal_esg: 'Halal / ESG Screened',
  retirement_planner: 'Long-Term Retirement',
};

export const GOAL_LABELS: Record<UserProfile['primaryGoal'], string> = {
  first_home: 'First Home Down Payment',
  wealth_compounding: 'Long-Term Wealth Compounding',
  sabbatical: 'Sabbatical / Career Break',
  retirement: 'Financial Independence',
  emergency_buffer: 'Income Smoothing & Reserve',
};

export const SHOCK_LABELS: Record<WhatIfParams['shockPreset'], string> = {
  none: 'Normal Market Path',
  correction_20: 'Year-1 -20% Correction',
  bear_35: 'Severe -35% Bear Market',
  stagflation: 'Stagflation (+2.5% Inflation Drag)',
  rate_cut_rally: 'Rate-Cut Cycle (+1.5% Tailwind)',
};

export const DEFAULT_USER_PROFILE: UserProfile = {
  name: 'Alex',
  segment: 'freelancer',
  primaryGoal: 'first_home',
  horizonYears: 10,
  riskTolerance: 'growth',
  initialCapital: 38000,
  monthlyContribution: 1250,
  taxWrapper: 'hybrid',
  hasEmergencyFund: true,
};

export const DEFAULT_WHAT_IF: WhatIfParams = {
  monthlyDelta: 0,
  shockPreset: 'none',
  horizonDeltaYears: 0,
  pauseMonths: 0,
  feeDragPercent: 0.08,
};

export const DEFAULT_MILESTONES: Milestone[] = [
  {
    id: 'm-emergency',
    title: '6-Month Freelance Runway',
    category: 'emergency_buffer',
    targetAmount: 24000,
    allocatedSharePct: 18,
    currentSaved: 21400,
    targetYear: 2027,
  },
  {
    id: 'm-home',
    title: 'First Home Down Payment',
    category: 'first_home',
    targetAmount: 110000,
    allocatedSharePct: 52,
    currentSaved: 29500,
    targetYear: 2031,
  },
  {
    id: 'm-sabbatical',
    title: '4-Month Creative Sabbatical',
    category: 'sabbatical',
    targetAmount: 18000,
    allocatedSharePct: 12,
    currentSaved: 6200,
    targetYear: 2028,
  },
  {
    id: 'm-fi',
    title: 'Core Independence Base',
    category: 'retirement',
    targetAmount: 450000,
    allocatedSharePct: 18,
    currentSaved: 38000,
    targetYear: 2036,
  },
];

function adjustRiskForHorizon(risk: RiskTolerance, horizonYears: number): RiskTolerance {
  if (horizonYears <= 3 && (risk === 'growth' || risk === 'aggressive')) {
    return 'balanced';
  }
  if (horizonYears <= 2) {
    return 'conservative';
  }
  return risk;
}

export function buildStrategyForProfile(profile: UserProfile, driftOffset = 0): StrategyRecommendation {
  const effectiveRisk = adjustRiskForHorizon(profile.riskTolerance, profile.horizonYears);
  const isEthical = profile.segment === 'ethical_halal_esg';
  const isFreelancer = profile.segment === 'freelancer';
  const isExpat = profile.segment === 'expat';

  const baseTemplates: Record<
    RiskTolerance,
    {
      name: string;
      subtitle: string;
      eqUs: number;
      eqIntl: number;
      bonds: number;
      tbills: number;
      realAssets: number;
    }
  > = {
    conservative: {
      name: 'Capital Shield & Income',
      subtitle: 'Short-horizon ballast with inflation-indexed treasury protection',
      eqUs: 24,
      eqIntl: 11,
      bonds: 35,
      tbills: 22,
      realAssets: 8,
    },
    balanced: {
      name: 'Balanced Resilience Core',
      subtitle: '60/40 global equity-to-ballast framework tuned for steady milestones',
      eqUs: 38,
      eqIntl: 18,
      bonds: 26,
      tbills: 10,
      realAssets: 8,
    },
    growth: {
      name: 'Global Growth Compounder',
      subtitle: 'Broad low-cost equity engine cushioned by liquid short-duration reserves',
      eqUs: 48,
      eqIntl: 22,
      bonds: 15,
      tbills: 8,
      realAssets: 7,
    },
    aggressive: {
      name: 'Asymmetric Long-Horizon Equity',
      subtitle: 'Maximum compounding orientation with minimal cash drag for 12+ year goals',
      eqUs: 56,
      eqIntl: 27,
      bonds: 7,
      tbills: 3,
      realAssets: 7,
    },
  };

  const t = { ...baseTemplates[effectiveRisk] };

  // Freelancer liquidity buffer shift
  if (isFreelancer && !profile.hasEmergencyFund) {
    t.tbills += 8;
    t.eqUs -= 5;
    t.eqIntl -= 3;
  } else if (isFreelancer) {
    t.tbills += 3;
    t.bonds -= 3;
  }

  // Horizon guardrail adjustment
  const horizonAdjustedNote =
    effectiveRisk !== profile.riskTolerance
      ? ` Because your horizon is ${profile.horizonYears} years, Jarwis moderated your target equity exposure from ${profile.riskTolerance} to ${effectiveRisk} to reduce sequence-of-returns risk near your goal date.`
      : '';

  const allocations: AssetSlice[] = [
    {
      id: 'us-eq',
      assetClass: isEthical ? 'Shariah / ESG US Equities' : 'US Total Market Equities',
      ticker: isEthical ? 'SPUS / ESGV' : isExpat ? 'CSPX (UCITS)' : 'VTI',
      vehicleName: isEthical
        ? 'SP Funds S&P 500 Sharia / ESG Screened ETF'
        : isExpat
          ? 'iShares Core S&P 500 UCITS ETF (Accumulating)'
          : 'Vanguard Total Stock Market ETF',
      targetWeight: t.eqUs,
      actualWeight: Math.max(0, Number((t.eqUs + 4.4 + driftOffset).toFixed(1))),
      expectedReturn: 0.088,
      volatility: 0.165,
      expenseRatio: isEthical ? 0.0045 : 0.0003,
      yield: 0.014,
      color: '#0F766E',
      role: 'Primary long-term purchasing-power engine',
    },
    {
      id: 'intl-eq',
      assetClass: isEthical ? 'Global ESG Developed & EM' : 'International Developed & EM',
      ticker: isEthical ? 'VSGX' : isExpat ? 'VWRA (UCITS)' : 'VXUS',
      vehicleName: isEthical
        ? 'Vanguard ESG International Stock ETF'
        : isExpat
          ? 'Vanguard FTSE All-World ex-US UCITS'
          : 'Vanguard Total International Stock ETF',
      targetWeight: t.eqIntl,
      actualWeight: Math.max(0, Number((t.eqIntl - 1.8 - driftOffset * 0.4).toFixed(1))),
      expectedReturn: 0.082,
      volatility: 0.175,
      expenseRatio: isEthical ? 0.0012 : 0.0007,
      yield: 0.028,
      color: '#0F4C81',
      role: 'Currency and geographic diversification beyond home market',
    },
    {
      id: 'bonds',
      assetClass: isEthical ? 'Global Sukuk / Green Bonds' : 'Investment-Grade Core Bonds',
      ticker: isEthical ? 'SPSK / BGRN' : 'BND',
      vehicleName: isEthical
        ? 'SP Funds Dow Jones Global Sukuk / Green Bond ETF'
        : 'Vanguard Total Bond Market ETF',
      targetWeight: t.bonds,
      actualWeight: Math.max(0, Number((t.bonds - 2.9 - driftOffset * 0.6).toFixed(1))),
      expectedReturn: 0.047,
      volatility: 0.058,
      expenseRatio: isEthical ? 0.0055 : 0.0003,
      yield: 0.044,
      color: '#64748B',
      role: 'Equity drawdown dampener and steady coupon flow',
    },
    {
      id: 'tbills',
      assetClass: isEthical ? 'Murabaha / Liquid Cash Reserve' : 'Short-Term Treasury Bills',
      ticker: isEthical ? 'CASH-S' : 'SGOV',
      vehicleName: isEthical
        ? 'High-Yield Ethical Liquid Money Market'
        : 'iShares 0-3 Month Treasury Bond ETF',
      targetWeight: t.tbills,
      actualWeight: Math.max(0, Number((t.tbills - 0.5).toFixed(1))),
      expectedReturn: 0.041,
      volatility: 0.008,
      expenseRatio: 0.0007,
      yield: 0.043,
      color: '#0D9488',
      role: isFreelancer
        ? 'Irregular-income dry powder & opportunistic rebalance reserve'
        : 'Near-term milestone certainty & liquidity buffer',
    },
    {
      id: 'real-assets',
      assetClass: isEthical ? 'Global Real Estate & Gold' : 'TIPS & Real Assets',
      ticker: isEthical ? 'GLDM / SPRE' : 'SCHP / VNQ',
      vehicleName: isEthical
        ? 'Low-Cost Physical Gold & Screened REIT Sleeve'
        : 'Schwab US TIPS & Diversified Real Assets',
      targetWeight: t.realAssets,
      actualWeight: Math.max(0, Number((t.realAssets + 0.8).toFixed(1))),
      expectedReturn: 0.062,
      volatility: 0.125,
      expenseRatio: 0.001,
      yield: 0.031,
      color: '#D97706',
      role: 'Inflation shock hedge when equities and nominal bonds co-fall',
    },
  ];

  // Normalize actual weights to sum cleanly to 100
  const actualSum = allocations.reduce((acc, s) => acc + s.actualWeight, 0);
  if (Math.abs(actualSum - 100) > 0.05) {
    allocations[0].actualWeight = Number((allocations[0].actualWeight + (100 - actualSum)).toFixed(1));
  }

  const expectedAnnualReturn = allocations.reduce(
    (sum, s) => sum + (s.targetWeight / 100) * s.expectedReturn,
    0
  );
  const annualVolatility = Math.sqrt(
    allocations.reduce((sum, s) => sum + Math.pow((s.targetWeight / 100) * s.volatility, 2), 0) * 1.38
  );
  const weightedExpenseRatio = allocations.reduce(
    (sum, s) => sum + (s.targetWeight / 100) * s.expenseRatio,
    0
  );
  const incomeYield = allocations.reduce(
    (sum, s) => sum + (s.targetWeight / 100) * s.yield,
    0
  );

  const riskFree = 0.038;
  const sharpeEstimate = (expectedAnnualReturn - riskFree) / Math.max(0.03, annualVolatility);
  const maxDrawdownEstimate = Math.min(0.52, annualVolatility * 2.15);
  const recoveryMonthsInShock = Math.round(6 + annualVolatility * 145);

  const segmentFraming = {
    young_professional:
      'Designed around high human-capital runway: keeps fee drag near 0.05% while automating monthly dollar-cost averaging.',
    freelancer:
      'Built for variable cash flows: maintains an explicit T-Bill smoothing sleeve so dry months never force selling equities in a dip.',
    expat:
      'Structured for cross-border mobility: emphasizes accumulating UCITS-style global sleeves to reduce dividend withholding friction and single-currency risk.',
    ethical_halal_esg:
      'Screened for Shariah / ESG alignment: replaces interest-bearing conventional bonds with global Sukuk and green fixed-income instruments.',
    retirement_planner:
      'Engineered for multi-decade compounding and sequence-of-returns defense via diversified fixed-income ballast.',
  }[profile.segment];

  const taxFramingNote =
    profile.taxWrapper === 'tax_advantaged'
      ? 'Tax-Advantaged Priority: Place higher-yield bond and REIT sleeves inside IRA/401(k)/ISA wrappers first; auto-reinvest dividends tax-free.'
      : profile.taxWrapper === 'taxable_brokerage'
        ? 'Taxable Asset Location: Favor low-turnover broad index ETFs and use incoming monthly contributions to rebalance instead of realizing capital gains.'
        : 'Hybrid Asset Location: Hold T-Bills and high-yield fixed income in tax-sheltered accounts while keeping low-yield broad equity ETFs in taxable brokerage.';

  const liquidityNote = profile.hasEmergencyFund
    ? 'With an existing emergency fund confirmed, your portfolio avoids unnecessary cash drag and puts 90%+ of capital to productive work.'
    : 'Because you flagged an incomplete emergency reserve, Jarwis elevated your liquid short-term treasury sleeve to protect against forced liquidation.';

  return {
    id: `${effectiveRisk}-${profile.segment}`,
    name: t.name,
    subtitle: t.subtitle,
    riskProfile: effectiveRisk,
    expectedAnnualReturn,
    annualVolatility,
    maxDrawdownEstimate,
    weightedExpenseRatio,
    incomeYield,
    sharpeEstimate,
    recoveryMonthsInShock,
    rationale: `${segmentFraming}${horizonAdjustedNote}`,
    taxFramingNote,
    liquidityNote,
    allocations,
  };
}

export function getBenchmarkStrategies(profile: UserProfile): StrategyRecommendation[] {
  const risks: RiskTolerance[] = ['conservative', 'balanced', 'growth', 'aggressive'];
  return risks.map((risk) =>
    buildStrategyForProfile({
      ...profile,
      riskTolerance: risk,
      horizonYears: risk === 'aggressive' ? Math.max(12, profile.horizonYears) : profile.horizonYears,
    })
  );
}

export function simulateProjection(
  profile: UserProfile,
  strategy: StrategyRecommendation,
  whatIf: WhatIfParams
): ProjectionPoint[] {
  const startCalendarYear = 2026;
  const totalYears = Math.max(2, Math.min(35, profile.horizonYears + whatIf.horizonDeltaYears));
  const baseAnnualReturn = strategy.expectedAnnualReturn - 0.0008;
  const scenarioFee = whatIf.feeDragPercent / 100;
  const baseVol = strategy.annualVolatility;

  let scenarioRateAdjustment = 0;
  let year1ShockMultiplier = 1;

  switch (whatIf.shockPreset) {
    case 'correction_20':
      year1ShockMultiplier = 0.8;
      break;
    case 'bear_35':
      year1ShockMultiplier = 0.65;
      break;
    case 'stagflation':
      scenarioRateAdjustment = -0.025;
      year1ShockMultiplier = 0.91;
      break;
    case 'rate_cut_rally':
      scenarioRateAdjustment = 0.015;
      year1ShockMultiplier = 1.04;
      break;
    default:
      break;
  }

  const baseMonthlyRate = Math.pow(1 + baseAnnualReturn, 1 / 12) - 1;
  const scenarioAnnualReturn = Math.max(0.005, strategy.expectedAnnualReturn + scenarioRateAdjustment - scenarioFee);
  const scenarioMonthlyRate = Math.pow(1 + scenarioAnnualReturn, 1 / 12) - 1;

  const baseMonthlyContrib = Math.max(0, profile.monthlyContribution);
  const scenarioMonthlyContrib = Math.max(0, profile.monthlyContribution + whatIf.monthlyDelta);

  let baseBal = profile.initialCapital;
  let scenBal = profile.initialCapital;
  let contribTotal = profile.initialCapital;

  const points: ProjectionPoint[] = [
    {
      year: 0,
      calendarYear: startCalendarYear,
      baseline: Math.round(baseBal),
      scenario: Math.round(scenBal),
      contributions: Math.round(contribTotal),
      p10: Math.round(scenBal),
      p90: Math.round(scenBal),
    },
  ];

  for (let yr = 1; yr <= totalYears; yr++) {
    for (let m = 1; m <= 12; m++) {
      const globalMonth = (yr - 1) * 12 + m;
      baseBal = baseBal * (1 + baseMonthlyRate) + baseMonthlyContrib;

      const isPaused = globalMonth <= whatIf.pauseMonths;
      const activeContrib = isPaused ? 0 : scenarioMonthlyContrib;
      scenBal = scenBal * (1 + scenarioMonthlyRate) + activeContrib;
      contribTotal += activeContrib;

      if (yr === 1 && m === 6 && year1ShockMultiplier !== 1) {
        scenBal *= year1ShockMultiplier;
      }
    }

    // Lognormal-inspired dispersion bands around the scenario curve
    const dispersion = baseVol * Math.sqrt(yr) * 1.15;
    const p10 = Math.max(contribTotal * 0.55, scenBal * Math.exp(-dispersion));
    const p90 = scenBal * Math.exp(dispersion * 0.92);

    points.push({
      year: yr,
      calendarYear: startCalendarYear + yr,
      baseline: Math.round(baseBal),
      scenario: Math.round(scenBal),
      contributions: Math.round(contribTotal),
      p10: Math.round(p10),
      p90: Math.round(p90),
    });
  }

  return points;
}

export function computeRebalancePlan(
  strategy: StrategyRecommendation,
  portfolioValue: number,
  monthlyContribution: number
): RebalanceAction[] {
  const safeMonthly = Math.max(250, monthlyContribution);
  return strategy.allocations.map((slice) => {
    const driftPct = Number((slice.actualWeight - slice.targetWeight).toFixed(1));
    const dollarDiff = Math.round(((slice.targetWeight - slice.actualWeight) / 100) * portfolioValue);
    let action: RebalanceAction['action'] = 'Hold';
    if (driftPct >= 2.0) action = 'Trim';
    else if (driftPct <= -2.0) action = 'Add';

    const cashFlowMonthsToFix =
      dollarDiff > 0 ? Math.max(1, Math.ceil(dollarDiff / safeMonthly)) : 0;

    return {
      assetClass: slice.assetClass,
      ticker: slice.ticker,
      targetWeight: slice.targetWeight,
      actualWeight: slice.actualWeight,
      driftPct,
      dollarDiff,
      action,
      cashFlowMonthsToFix,
    };
  });
}

export function computePanicSellComparison(
  portfolioValue: number,
  monthlyContribution: number,
  expectedReturn: number
) {
  // 5-year (60-month) simulation following an immediate -20% market dip
  const dipValue = portfolioValue * 0.8;
  const cashYieldMonthly = Math.pow(1.036, 1 / 12) - 1;
  const recoveryReturnAnnual = Math.min(0.145, expectedReturn + 0.045); // post-dip rebound
  const reboundMonthly = Math.pow(1 + recoveryReturnAnnual, 1 / 12) - 1;
  const normalMonthly = Math.pow(1 + expectedReturn, 1 / 12) - 1;

  const stayInvested: number[] = [Math.round(dipValue)];
  const panicToCash: number[] = [Math.round(dipValue)];
  const overtrader: number[] = [Math.round(dipValue)];

  let stayBal = dipValue;
  let panicBal = dipValue;
  let overBal = dipValue;

  for (let m = 1; m <= 60; m++) {
    const r = m <= 24 ? reboundMonthly : normalMonthly;
    stayBal = stayBal * (1 + r) + monthlyContribution;

    // Panic seller locks in -20% loss, sits in cash 12 months, misses first half of rebound, re-enters late
    if (m <= 12) {
      panicBal = panicBal * (1 + cashYieldMonthly) + monthlyContribution * 0.5;
    } else {
      panicBal = panicBal * (1 + normalMonthly) + monthlyContribution;
    }

    // Overtrader suffers ~1.8% annual timing & spread drag
    const overRate = Math.max(0.001, r - 0.0016);
    overBal = overBal * (1 + overRate) + monthlyContribution;

    if (m % 6 === 0) {
      stayInvested.push(Math.round(stayBal));
      panicToCash.push(Math.round(panicBal));
      overtrader.push(Math.round(overBal));
    }
  }

  return {
    labels: ['Dip', '6m', '1y', '1.5y', '2y', '2.5y', '3y', '3.5y', '4y', '4.5y', '5y'],
    stayInvested,
    panicToCash,
    overtrader,
    fiveYearPanicCost: Math.round(stayBal - panicBal),
    fiveYearOvertradeCost: Math.round(stayBal - overBal),
  };
}

export const MACRO_EVENT_LIBRARY: MacroEventExplainer[] = [
  {
    id: 'evt-cpi',
    dateLabel: 'Last 7 Days',
    headline: 'Sticky Services Inflation Delays Expected Rate Cut by One Quarter',
    portfolioMovePct: -1.4,
    plainEnglishCause:
      'When inflation cools slower than bond markets hoped, interest rates stay higher for longer. That pushes bond prices down slightly in the short term while offering higher yields on your T-Bill reserve.',
    sleeveImpacts: [
      {
        assetClass: 'US Equities',
        movePct: -1.9,
        explanation: 'Growth stocks repriced slightly lower as discount rates stayed elevated.',
      },
      {
        assetClass: 'Core Bonds',
        movePct: -1.3,
        explanation: 'Existing bond prices dipped modestly as 10-year Treasury yields rose +14 bps.',
      },
      {
        assetClass: 'Short-Term T-Bills',
        movePct: 0.1,
        explanation: 'Cash-equivalent yields remained anchored above 4.1%, cushioning the dip.',
      },
    ],
    behavioralGuidance:
      'Higher yields actually improve future expected returns on your bond and cash sleeves. Stay on your monthly contribution schedule.',
  },
  {
    id: 'evt-tech-earnings',
    dateLabel: 'Last 30 Days',
    headline: 'Broad Equity Rally on Resilient Corporate Cash Flows & Industrial Capex',
    portfolioMovePct: 3.8,
    plainEnglishCause:
      'Stronger-than-expected earnings across technology and industrials lifted broad market indices, pushing your equity weight above its target band.',
    sleeveImpacts: [
      {
        assetClass: 'US Equities',
        movePct: 5.2,
        explanation: 'Large-cap earnings beats drove most of the portfolio gain.',
      },
      {
        assetClass: 'International Equities',
        movePct: 2.9,
        explanation: 'European and Asian exporters gained on stabilizing manufacturing orders.',
      },
      {
        assetClass: 'Real Assets / TIPS',
        movePct: 1.1,
        explanation: 'Steady inflation-hedged rent and commodity demand added modest support.',
      },
    ],
    behavioralGuidance:
      'Rallies cause equity drift. Rather than chasing momentum, let Jarwis route your next monthly deposits into underweight bonds.',
  },
  {
    id: 'evt-fx-volatility',
    dateLabel: 'Last 60 Days',
    headline: 'Dollar Strength Creates Headwind for Unhedged International Stocks',
    portfolioMovePct: -0.6,
    plainEnglishCause:
      'A stronger US dollar reduces the translated USD value of European and Asian equities temporarily, even when local overseas companies perform well.',
    sleeveImpacts: [
      {
        assetClass: 'International Equities',
        movePct: -2.4,
        explanation: 'Currency translation subtracted ~1.9% from otherwise flat local stock returns.',
      },
      {
        assetClass: 'US Equities',
        movePct: 0.7,
        explanation: 'Domestic US revenues offset softer overseas currency translation.',
      },
    ],
    behavioralGuidance:
      'Currency cycles mean-revert over 3–7 year windows. Keeping international exposure prevents over-concentration in a single economy.',
  },
];

export function formatCurrency(value: number): string {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    maximumFractionDigits: 0,
  }).format(value);
}

export function formatPercent(decimal: number, digits = 1): string {
  return `${(decimal * 100).toFixed(digits)}%`;
}
