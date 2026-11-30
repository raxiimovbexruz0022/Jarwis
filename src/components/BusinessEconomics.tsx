import React, { useState } from 'react';
import { Layers, RotateCcw, Users } from 'lucide-react';
import type { UnitEconomicsInputs } from '../types/jarwis';
import { formatCurrency } from '../engine/portfolioEngine';

const DEFAULT_ECONOMICS: UnitEconomicsInputs = {
  totalUsers: 25000,
  paidConversionPct: 16,
  monthlyPriceUsd: 14,
  partnerAffiliateArpuUsd: 1.85,
  blendedCacUsd: 48,
  monthlyChurnPct: 2.8,
  aiQueriesPerPaidUserMonth: 28,
  aiCostPerQueryUsd: 0.014,
  dataInfraPerUserMonthUsd: 0.65,
};

export const BusinessEconomics: React.FC = () => {
  const [econ, setEcon] = useState<UnitEconomicsInputs>(DEFAULT_ECONOMICS);

  const paidUsers = Math.round(econ.totalUsers * (econ.paidConversionPct / 100));
  const freeUsers = Math.max(0, econ.totalUsers - paidUsers);
  const arpuPaid = econ.monthlyPriceUsd + econ.partnerAffiliateArpuUsd;
  const aiCostPaidUser = econ.aiQueriesPerPaidUserMonth * econ.aiCostPerQueryUsd;
  const freeTierCostPerPaidEquivalent =
    (freeUsers / Math.max(1, paidUsers)) * (4 * econ.aiCostPerQueryUsd + 0.12);

  const variableCostPerPaid = aiCostPaidUser + econ.dataInfraPerUserMonthUsd + freeTierCostPerPaidEquivalent;
  const grossMarginPerPaid = Math.max(0.5, arpuPaid - variableCostPerPaid);
  const grossMarginPct = (grossMarginPerPaid / Math.max(1, arpuPaid)) * 100;

  const avgLifetimeMonths = 1 / Math.max(0.005, econ.monthlyChurnPct / 100);
  const ltv = grossMarginPerPaid * avgLifetimeMonths;
  const paybackMonths = econ.blendedCacUsd / Math.max(0.5, grossMarginPerPaid);
  const ltvToCac = ltv / Math.max(1, econ.blendedCacUsd);

  const monthlyArrRunRate = paidUsers * arpuPaid * 12;
  const monthlyNetGrossProfit = paidUsers * grossMarginPerPaid;

  const gmWidth = Math.max(10, Math.min(95, grossMarginPct));
  const aiWidth = Math.max(1, ((aiCostPaidUser + freeTierCostPerPaidEquivalent) / arpuPaid) * 100);
  const dataWidth = Math.max(1, 100 - gmWidth - aiWidth);

  return (
    <div className="space-y-6">
      {/* Segment + Monetization Model */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-5 bg-[#0E1624] border border-slate-800/90 rounded-xl p-5 sm:p-6 space-y-4">
          <div className="flex items-center gap-2">
            <Users className="w-4 h-4 text-emerald-400" />
            <h2 className="font-display text-base font-semibold text-white">
              Target Segment: Mass-Affluent Freelancers & Young Pros
            </h2>
          </div>
          <p className="text-xs text-slate-300 leading-relaxed">
            $25k–$250k investable capital segment seeking automated goal planning, irregular-income cash smoothing, and behavioral dip protection without 1% AUM minimums.
          </p>
          <div className="divide-y divide-slate-800 border-t border-slate-800 text-xs">
            <div className="py-2.5 flex justify-between">
              <span className="text-slate-400">Primary Wedge</span>
              <span className="text-white font-medium">What-If Stress Lab & Cash Buffer</span>
            </div>
            <div className="py-2.5 flex justify-between">
              <span className="text-slate-400">Niche Sleeves</span>
              <span className="text-white font-medium">Expats · Halal / ESG · Tax-Aware</span>
            </div>
          </div>
        </div>

        <div className="lg:col-span-7 bg-[#0E1624] border border-slate-800/90 rounded-xl p-5 sm:p-6 space-y-4">
          <div className="flex items-center gap-2">
            <Layers className="w-4 h-4 text-emerald-400" />
            <h2 className="font-display text-base font-semibold text-white">
              Monetization: Freemium + Flat Advisory + Custodian Routing
            </h2>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="p-4 rounded-xl bg-slate-900/70 border border-slate-800">
              <span className="text-[11px] text-slate-400">Free Core</span>
              <div className="font-mono text-xl font-bold text-white mt-0.5">$0/mo</div>
              <p className="text-[11px] text-slate-400 mt-1.5">
                Onboarding blueprint, 1 milestone ring & drift alerts.
              </p>
            </div>
            <div className="p-4 rounded-xl bg-emerald-500/10 border border-emerald-500/40">
              <span className="text-[11px] text-emerald-300">Jarwis Plus</span>
              <div className="font-mono text-xl font-bold text-emerald-300 mt-0.5">
                ${econ.monthlyPriceUsd}/mo
              </div>
              <p className="text-[11px] text-slate-300 mt-1.5">
                Unlimited What-If simulations, Robo-Advisor & tax-aware rebalancing.
              </p>
            </div>
            <div className="p-4 rounded-xl bg-slate-900/70 border border-slate-800">
              <span className="text-[11px] text-slate-400">Partner Routing</span>
              <div className="font-mono text-xl font-bold text-cyan-300 mt-0.5">
                ${econ.partnerAffiliateArpuUsd.toFixed(2)}/mo
              </div>
              <p className="text-[11px] text-slate-400 mt-1.5">
                Optional brokerage & T-Bill account execution referral share.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Visual Unit Economics Console */}
      <section className="bg-[#0E1624] border border-slate-800/90 rounded-xl p-5 sm:p-6 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="font-display text-lg font-semibold text-white">
              Interactive Unit Economics & AI Margin Breakdown
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">
              Live sensitivity across CAC, churn, conversion, and Gemini cost per run
            </p>
          </div>
          <button
            type="button"
            onClick={() => setEcon(DEFAULT_ECONOMICS)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-300 hover:text-white bg-slate-900 border border-slate-700 rounded-lg cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Reset
          </button>
        </div>

        {/* 6 Core Unit Metrics */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4 py-4 border-y border-slate-800">
          <div>
            <span className="text-[11px] text-slate-400 block">Blended CAC</span>
            <span className="font-mono text-xl font-bold text-white tabular-nums">
              {formatCurrency(econ.blendedCacUsd)}
            </span>
          </div>
          <div>
            <span className="text-[11px] text-slate-400 block">Payback</span>
            <span className="font-mono text-xl font-bold text-cyan-300 tabular-nums">
              {paybackMonths.toFixed(1)} mo
            </span>
          </div>
          <div>
            <span className="text-[11px] text-slate-400 block">36M LTV</span>
            <span className="font-mono text-xl font-bold text-emerald-400 tabular-nums">
              {formatCurrency(Math.round(ltv))}
            </span>
          </div>
          <div>
            <span className="text-[11px] text-slate-400 block">LTV : CAC</span>
            <span
              className={`font-mono text-xl font-bold tabular-nums ${
                ltvToCac >= 3 ? 'text-emerald-400' : 'text-amber-400'
              }`}
            >
              {ltvToCac.toFixed(1)}x
            </span>
          </div>
          <div>
            <span className="text-[11px] text-slate-400 block">Gross Margin</span>
            <span className="font-mono text-xl font-bold text-white tabular-nums">
              {grossMarginPct.toFixed(1)}%
            </span>
          </div>
          <div>
            <span className="text-[11px] text-slate-400 block">AI Cost / Run</span>
            <span className="font-mono text-xl font-bold text-white tabular-nums">
              ${econ.aiCostPerQueryUsd.toFixed(3)}
            </span>
          </div>
        </div>

        {/* Visual ARPU Allocation Bar */}
        <div className="space-y-2">
          <div className="flex justify-between text-xs text-slate-400">
            <span>Unit Revenue Split (${arpuPaid.toFixed(2)} Blended ARPU)</span>
            <span className="font-mono text-emerald-400">
              ${grossMarginPerPaid.toFixed(2)} Gross Profit / Paid User
            </span>
          </div>
          <div className="h-4 w-full rounded-full overflow-hidden flex gap-0.5 bg-slate-900">
            <div style={{ width: `${gmWidth}%` }} className="bg-emerald-500" title="Gross Profit" />
            <div style={{ width: `${aiWidth}%` }} className="bg-amber-400" title="AI Inference Cost" />
            <div style={{ width: `${dataWidth}%` }} className="bg-cyan-500" title="Market Data & Infra" />
          </div>
          <div className="flex flex-wrap gap-5 text-[11px] text-slate-400">
            <span className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 inline-block" />
              Gross Profit ({grossMarginPct.toFixed(1)}%)
            </span>
            <span className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-amber-400 inline-block" />
              AI Inference (Paid + Free Subsidy)
            </span>
            <span className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-cyan-500 inline-block" />
              Market Data & Infra
            </span>
          </div>
        </div>

        {/* Sliders + ARR Output */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
          <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <div className="flex justify-between text-xs mb-1.5">
                <span className="text-slate-300">Blended CAC</span>
                <span className="font-mono font-semibold text-white tabular-nums">${econ.blendedCacUsd}</span>
              </div>
              <input
                type="range"
                min={15}
                max={150}
                step={1}
                value={econ.blendedCacUsd}
                onChange={(e) => setEcon({ ...econ, blendedCacUsd: Number(e.target.value) })}
                className="w-full fintech-slider"
              />
            </div>

            <div>
              <div className="flex justify-between text-xs mb-1.5">
                <span className="text-slate-300">Paid Conversion</span>
                <span className="font-mono font-semibold text-white tabular-nums">{econ.paidConversionPct}%</span>
              </div>
              <input
                type="range"
                min={4}
                max={35}
                step={1}
                value={econ.paidConversionPct}
                onChange={(e) => setEcon({ ...econ, paidConversionPct: Number(e.target.value) })}
                className="w-full fintech-slider"
              />
            </div>

            <div>
              <div className="flex justify-between text-xs mb-1.5">
                <span className="text-slate-300">Plus Subscription</span>
                <span className="font-mono font-semibold text-white tabular-nums">${econ.monthlyPriceUsd}/mo</span>
              </div>
              <input
                type="range"
                min={7}
                max={35}
                step={1}
                value={econ.monthlyPriceUsd}
                onChange={(e) => setEcon({ ...econ, monthlyPriceUsd: Number(e.target.value) })}
                className="w-full fintech-slider"
              />
            </div>

            <div>
              <div className="flex justify-between text-xs mb-1.5">
                <span className="text-slate-300">Monthly Churn</span>
                <span className="font-mono font-semibold text-white tabular-nums">{econ.monthlyChurnPct}%</span>
              </div>
              <input
                type="range"
                min={1.0}
                max={8.0}
                step={0.2}
                value={econ.monthlyChurnPct}
                onChange={(e) => setEcon({ ...econ, monthlyChurnPct: Number(e.target.value) })}
                className="w-full fintech-slider"
              />
            </div>
          </div>

          <div className="lg:col-span-5 p-4 rounded-xl bg-slate-900/70 border border-slate-800 space-y-2.5 text-xs">
            <div className="flex justify-between">
              <span className="text-slate-400">Active User Scale</span>
              <span className="font-mono text-white tabular-nums">{econ.totalUsers.toLocaleString()}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-400">Paid Subscribers</span>
              <span className="font-mono text-white tabular-nums">{paidUsers.toLocaleString()}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-400">Annualized ARR</span>
              <span className="font-mono font-bold text-emerald-400 tabular-nums">
                {formatCurrency(Math.round(monthlyArrRunRate))}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-400">Monthly Gross Profit</span>
              <span className="font-mono font-bold text-cyan-300 tabular-nums">
                {formatCurrency(Math.round(monthlyNetGrossProfit))}/mo
              </span>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};
