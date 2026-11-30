import React, { useMemo, useState } from 'react';
import { Loader2, Search, ShieldAlert, TrendingUp } from 'lucide-react';
import type { StrategyRecommendation, UserProfile } from '../types/jarwis';
import {
  computePanicSellComparison,
  formatCurrency,
  MACRO_EVENT_LIBRARY,
} from '../engine/portfolioEngine';

interface MarketAndBehaviorProps {
  profile: UserProfile;
  strategy: StrategyRecommendation;
  onOpenAiWithPrompt: (prompt: string) => void;
}

interface CustomEventAnalysis {
  headlineSummary: string;
  plainEnglishCause: string;
  sleeveImpacts: Array<{
    assetClass: string;
    direction: string;
    explanation: string;
  }>;
  behavioralGuidance: string;
}

export const MarketAndBehavior: React.FC<MarketAndBehaviorProps> = ({
  profile,
  strategy,
  onOpenAiWithPrompt,
}) => {
  const [selectedEventId, setSelectedEventId] = useState(MACRO_EVENT_LIBRARY[0].id);
  const [customHeadline, setCustomHeadline] = useState('');
  const [customResult, setCustomResult] = useState<CustomEventAnalysis | null>(null);
  const [loadingHeadline, setLoadingHeadline] = useState(false);
  const [headlineError, setHeadlineError] = useState<string | null>(null);
  const [impulseChoice, setImpulseChoice] = useState<'stay' | 'panic' | 'overtrade'>('panic');

  const activePreset =
    MACRO_EVENT_LIBRARY.find((e) => e.id === selectedEventId) ?? MACRO_EVENT_LIBRARY[0];

  const panicSim = useMemo(
    () =>
      computePanicSellComparison(
        Math.max(10000, profile.initialCapital),
        profile.monthlyContribution,
        strategy.expectedAnnualReturn
      ),
    [profile.initialCapital, profile.monthlyContribution, strategy.expectedAnnualReturn]
  );

  const handleExplainHeadline = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!customHeadline.trim() || loadingHeadline) return;
    setLoadingHeadline(true);
    setHeadlineError(null);
    try {
      const res = await fetch('/api/advisor/explain-event', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          eventHeadline: customHeadline.trim(),
          userProfile: profile,
          activePortfolio: strategy,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Could not analyze headline.');
      }
      setCustomResult(data);
    } catch (err) {
      setHeadlineError(err instanceof Error ? err.message : 'Unable to reach Jarwis AI.');
    } finally {
      setLoadingHeadline(false);
    }
  };

  const width = 660;
  const height = 240;
  const pad = { top: 20, right: 20, bottom: 32, left: 64 };
  const plotW = width - pad.left - pad.right;
  const plotH = height - pad.top - pad.bottom;

  const maxY = Math.max(...panicSim.stayInvested, ...panicSim.panicToCash, 10000);
  const minY = Math.min(...panicSim.panicToCash, ...panicSim.stayInvested) * 0.88;
  const spanY = Math.max(1, maxY - minY);

  const xPos = (i: number) => pad.left + (i / (panicSim.labels.length - 1)) * plotW;
  const yPos = (val: number) => pad.top + plotH - ((val - minY) / spanY) * plotH;
  const toLine = (arr: number[]) =>
    arr.map((v, i) => `${xPos(i).toFixed(1)},${yPos(v).toFixed(1)}`).join(' ');

  return (
    <div className="space-y-6">
      {/* Macro Attribution */}
      <section className="bg-[#0E1624] border border-slate-800/90 rounded-xl p-5 sm:p-6 space-y-5">
        <div className="flex items-center gap-2">
          <TrendingUp className="w-4 h-4 text-emerald-400" />
          <div>
            <h2 className="font-display text-lg font-semibold text-white">
              Why Did My Portfolio Move?
            </h2>
            <p className="text-xs text-slate-400">
              Visual driver attribution & plain-English translation of macro headlines
            </p>
          </div>
        </div>

        <form onSubmit={handleExplainHeadline} className="flex flex-col sm:flex-row gap-2.5">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={customHeadline}
              onChange={(e) => setCustomHeadline(e.target.value)}
              placeholder="Test any news headline (e.g. 'Fed holds rates steady' or 'Oil jumps 12%')..."
              className="w-full pl-10 pr-4 py-2.5 text-xs bg-slate-950 border border-slate-700 rounded-lg text-white placeholder:text-slate-500 focus:outline-none focus:border-emerald-500"
            />
          </div>
          <button
            type="submit"
            disabled={loadingHeadline || !customHeadline.trim()}
            className="inline-flex items-center justify-center gap-2 px-5 py-2.5 text-xs font-semibold text-slate-950 bg-emerald-400 hover:bg-emerald-300 disabled:opacity-40 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            {loadingHeadline && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
            Explain Impact
          </button>
        </form>

        {headlineError && (
          <div className="p-3 rounded-lg border border-rose-500/40 bg-rose-500/10 text-xs text-rose-200">
            {headlineError}
          </div>
        )}

        {customResult && (
          <div className="p-4 rounded-xl border border-emerald-500/40 bg-emerald-500/10 space-y-3">
            <div className="flex items-center justify-between gap-4">
              <h3 className="font-display text-sm font-semibold text-white">
                {customResult.headlineSummary}
              </h3>
              <button
                type="button"
                onClick={() => setCustomResult(null)}
                className="text-xs text-slate-400 hover:text-white cursor-pointer"
              >
                Dismiss
              </button>
            </div>
            <p className="text-xs text-slate-200 leading-relaxed">{customResult.plainEnglishCause}</p>
            <div className="divide-y divide-emerald-500/20 border-t border-emerald-500/20">
              {customResult.sleeveImpacts.map((s, idx) => (
                <div key={idx} className="py-2 flex items-center justify-between gap-4 text-xs">
                  <span className="font-semibold text-white">{s.assetClass}</span>
                  <span className="text-slate-300 flex-1">{s.explanation}</span>
                  <span className="font-mono text-emerald-300 shrink-0">{s.direction}</span>
                </div>
              ))}
            </div>
            <p className="text-xs text-emerald-200 font-medium">{customResult.behavioralGuidance}</p>
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <div className="lg:col-span-5 space-y-2">
            {MACRO_EVENT_LIBRARY.map((evt) => {
              const active = evt.id === activePreset.id;
              return (
                <button
                  key={evt.id}
                  type="button"
                  onClick={() => setSelectedEventId(evt.id)}
                  className={`w-full p-3.5 rounded-xl border text-left transition-colors cursor-pointer ${
                    active
                      ? 'bg-slate-900 border-emerald-500/60 text-white'
                      : 'bg-slate-950/50 border-slate-800 text-slate-300 hover:border-slate-700'
                  }`}
                >
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="text-slate-400">{evt.dateLabel}</span>
                    <span
                      className={`font-mono font-semibold tabular-nums ${
                        evt.portfolioMovePct >= 0 ? 'text-emerald-400' : 'text-amber-400'
                      }`}
                    >
                      {evt.portfolioMovePct >= 0 ? '+' : ''}
                      {evt.portfolioMovePct.toFixed(1)}% move
                    </span>
                  </div>
                  <div className="mt-1 text-xs font-medium leading-snug">{evt.headline}</div>
                </button>
              );
            })}
          </div>

          <div className="lg:col-span-7 bg-slate-900/60 border border-slate-800 rounded-xl p-5 space-y-4">
            <div>
              <h3 className="font-display text-base font-semibold text-white">
                {activePreset.headline}
              </h3>
              <p className="mt-1.5 text-xs text-slate-300 leading-relaxed">
                {activePreset.plainEnglishCause}
              </p>
            </div>

            {/* Visual Driver Waterfall Bars */}
            <div className="space-y-3 pt-1">
              {activePreset.sleeveImpacts.map((item) => {
                const barWidth = Math.min(100, Math.abs(item.movePct) * 16);
                const pos = item.movePct >= 0;
                return (
                  <div key={item.assetClass} className="space-y-1">
                    <div className="flex justify-between text-xs">
                      <span className="font-medium text-white">{item.assetClass}</span>
                      <span
                        className={`font-mono font-semibold tabular-nums ${
                          pos ? 'text-emerald-400' : 'text-rose-400'
                        }`}
                      >
                        {pos ? '+' : ''}
                        {item.movePct.toFixed(1)}%
                      </span>
                    </div>
                    <div className="h-2 bg-slate-950 rounded-full overflow-hidden">
                      <div
                        className={`h-full rounded-full ${pos ? 'bg-emerald-400' : 'bg-rose-400'}`}
                        style={{ width: `${barWidth}%` }}
                      />
                    </div>
                    <p className="text-[11px] text-slate-400">{item.explanation}</p>
                  </div>
                );
              })}
            </div>

            <div className="pt-2 border-t border-slate-800 text-xs text-emerald-300">
              {activePreset.behavioralGuidance}
            </div>
          </div>
        </div>
      </section>

      {/* Behavioral Guardrail: Panic-Sell Simulator */}
      <section className="bg-[#0E1624] border border-slate-800/90 rounded-xl p-5 sm:p-6 space-y-5">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="flex items-center gap-2">
            <ShieldAlert className="w-4 h-4 text-amber-400" />
            <div>
              <h2 className="font-display text-lg font-semibold text-white">
                Behavioral Impulse Simulator: Cost of Panic-Selling
              </h2>
              <p className="text-xs text-slate-400">
                5-year recovery trade-off after a sudden -20% market sell-off
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() =>
              onOpenAiWithPrompt(
                'Markets dropped 20% and I feel like selling everything to cash until things stabilize. Walk me through the exact 5-year trade-off.'
              )
            }
            className="px-3.5 py-2 text-xs font-semibold text-emerald-300 bg-emerald-500/10 hover:bg-emerald-500/20 border border-emerald-500/30 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Coach Me Through a Dip
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-1.5 p-1 bg-slate-900 border border-slate-800 rounded-lg w-fit">
          {[
            { id: 'stay', label: 'Stay Invested' },
            { id: 'panic', label: 'Panic-Sell 12m' },
            { id: 'overtrade', label: 'Overtrade / Chase' },
          ].map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() => setImpulseChoice(opt.id as typeof impulseChoice)}
              className={`px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                impulseChoice === opt.id
                  ? 'bg-emerald-500 text-slate-950 font-semibold'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
          <div className="lg:col-span-7">
            <svg viewBox={`0 0 ${width} ${height}`} className="w-full h-auto" role="img" aria-label="5 year recovery comparison">
              {[0, 0.33, 0.66, 1].map((f) => {
                const tick = Math.round(minY + spanY * f);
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
                      ${Math.round(tick / 1000)}k
                    </text>
                  </g>
                );
              })}

              <polyline
                fill="none"
                stroke="#10B981"
                strokeWidth={impulseChoice === 'stay' ? 3.5 : 2.25}
                points={toLine(panicSim.stayInvested)}
              />
              <polyline
                fill="none"
                stroke="#F59E0B"
                strokeWidth={impulseChoice === 'overtrade' ? 3 : 1.75}
                strokeDasharray="4 4"
                points={toLine(panicSim.overtrader)}
              />
              <polyline
                fill="none"
                stroke="#F43F5E"
                strokeWidth={impulseChoice === 'panic' ? 3.5 : 2}
                points={toLine(panicSim.panicToCash)}
              />

              {panicSim.labels.map((lbl, i) => (
                <text
                  key={lbl}
                  x={xPos(i)}
                  y={height - 8}
                  textAnchor="middle"
                  className="fill-slate-400 text-[10px] font-mono"
                >
                  {lbl}
                </text>
              ))}
            </svg>
          </div>

          <div className="lg:col-span-5 space-y-4">
            <div className="p-4 rounded-xl bg-rose-500/10 border border-rose-500/30">
              <span className="text-xs text-rose-200 block">5-Year Cost of Emotional Exit</span>
              <span className="font-mono text-3xl font-bold text-rose-400 tabular-nums mt-1 block">
                -{formatCurrency(panicSim.fiveYearPanicCost)}
              </span>
            </div>

            <div className="p-4 rounded-xl bg-slate-900/70 border border-slate-800 space-y-2.5 text-xs">
              <div className="flex justify-between">
                <span className="text-slate-400">Stay Invested (5Y)</span>
                <span className="font-mono font-semibold text-emerald-400 tabular-nums">
                  {formatCurrency(panicSim.stayInvested[panicSim.stayInvested.length - 1])}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Overtrading (5Y)</span>
                <span className="font-mono font-semibold text-amber-400 tabular-nums">
                  {formatCurrency(panicSim.overtrader[panicSim.overtrader.length - 1])}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Panic-Sell to Cash (5Y)</span>
                <span className="font-mono font-semibold text-rose-400 tabular-nums">
                  {formatCurrency(panicSim.panicToCash[panicSim.panicToCash.length - 1])}
                </span>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};
