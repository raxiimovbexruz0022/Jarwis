import React, { useEffect, useRef, useState } from 'react';
import { ArrowRight, Bot, Loader2, Send, Sparkles } from 'lucide-react';
import type {
  ChatMessage,
  Milestone,
  StrategyRecommendation,
  UserProfile,
  WhatIfParams,
} from '../types/jarwis';
import { formatCurrency } from '../engine/portfolioEngine';

interface RoboAdvisorDockProps {
  profile: UserProfile;
  strategy: StrategyRecommendation;
  whatIf: WhatIfParams;
  milestones: Milestone[];
  onApplyWhatIfPatch: (patch: Partial<WhatIfParams>) => void;
  queuedPrompt: string | null;
  onConsumeQueuedPrompt: () => void;
}

const QUICK_PROMPTS = [
  {
    label: 'Pause 6 mo',
    prompt: 'What if I pause monthly contributions for 6 months during a sabbatical?',
  },
  {
    label: '-20% Crash',
    prompt: 'What if the market drops 20% next quarter before my home purchase?',
  },
  {
    label: '+$400/mo',
    prompt: 'What if I add $400/month and keep fees near 0.08%?',
  },
];

export const RoboAdvisorDock: React.FC<RoboAdvisorDockProps> = ({
  profile,
  strategy,
  whatIf,
  milestones,
  onApplyWhatIfPatch,
  queuedPrompt,
  onConsumeQueuedPrompt,
}) => {
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 'welcome',
      role: 'model',
      text: `Jarwis Robo-Advisor online. I'm tracking your ${strategy.name} portfolio (${formatCurrency(profile.initialCapital)} base + ${formatCurrency(profile.monthlyContribution)}/mo). Tap any "What if" scenario below or ask me in English or Russian to test a financial decision live on your charts.`,
      suggestedFollowUps: [
        'What if I pull my home goal 2 years earlier?',
        'Should I rebalance now or with monthly deposits?',
      ],
      timestamp: 'Live',
    },
  ]);
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const bottomRef = useRef<HTMLDivElement | null>(null);

  const sendMessage = async (textToSend: string) => {
    const trimmed = textToSend.trim();
    if (!trimmed || sending) return;

    const userMsg: ChatMessage = {
      id: `u-${Date.now()}`,
      role: 'user',
      text: trimmed,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };

    const nextHistory = [...messages, userMsg];
    setMessages(nextHistory);
    setInput('');
    setSending(true);
    setError(null);

    try {
      const response = await fetch('/api/advisor/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: trimmed,
          history: nextHistory
            .filter((m) => m.id !== 'welcome')
            .map((m) => ({ role: m.role, text: m.text })),
          userProfile: profile,
          activePortfolio: strategy,
          whatIfParams: whatIf,
          milestones,
        }),
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || 'Advisor request failed.');
      }

      const modelMsg: ChatMessage = {
        id: `m-${Date.now()}`,
        role: 'model',
        text: data.reply || 'Here is your scenario breakdown.',
        impactSummary: data.impactSummary,
        shouldSuggestScenario: Boolean(data.shouldSuggestScenario),
        scenarioPatch: data.scenarioPatch,
        suggestedFollowUps: Array.isArray(data.suggestedFollowUps) ? data.suggestedFollowUps : [],
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      };

      setMessages((prev) => [...prev, modelMsg]);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Unable to reach Jarwis Robo-Advisor. Verify GEMINI_API_KEY in Settings > Secrets.'
      );
    } finally {
      setSending(false);
    }
  };

  useEffect(() => {
    if (queuedPrompt) {
      void sendMessage(queuedPrompt);
      onConsumeQueuedPrompt();
    }
  }, [queuedPrompt]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, sending]);

  return (
    <div className="flex flex-col h-full bg-[#0B121E] border border-slate-800/90 rounded-xl overflow-hidden">
      {/* Header */}
      <div className="px-4 py-3.5 border-b border-slate-800/90 flex items-center justify-between gap-2 bg-[#0E1624]">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center">
            <Bot className="w-4 h-4 text-emerald-400" />
          </div>
          <div>
            <h2 className="font-display text-sm font-semibold text-white leading-tight">
              Jarwis Robo-Advisor
            </h2>
            <p className="text-[11px] text-slate-400">Interactive What-If Copilot</p>
          </div>
        </div>
        <Sparkles className="w-4 h-4 text-emerald-400/80 shrink-0" />
      </div>

      {/* 1-Click What-If Test Chips */}
      <div className="px-4 py-2.5 border-b border-slate-800/70 bg-[#0A101B] flex items-center gap-1.5 overflow-x-auto">
        {QUICK_PROMPTS.map((qp) => (
          <button
            key={qp.label}
            type="button"
            disabled={sending}
            onClick={() => void sendMessage(qp.prompt)}
            className="px-2.5 py-1 text-[11px] font-medium text-emerald-300 bg-emerald-500/10 hover:bg-emerald-500/20 border border-emerald-500/25 rounded-md whitespace-nowrap shrink-0 transition-colors cursor-pointer disabled:opacity-50"
          >
            {qp.label}
          </button>
        ))}
      </div>

      {/* Chat Thread */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {messages.map((msg) => (
          <div
            key={msg.id}
            className={`flex flex-col ${msg.role === 'user' ? 'items-end' : 'items-start'}`}
          >
            <div
              className={`max-w-[92%] rounded-xl px-3.5 py-2.5 text-xs leading-relaxed ${
                msg.role === 'user'
                  ? 'bg-emerald-500 text-slate-950 font-medium'
                  : 'bg-[#121C2D] border border-slate-800 text-slate-200'
              }`}
            >
              <p className="whitespace-pre-line">{msg.text}</p>

              {msg.impactSummary && (
                <div className="mt-2.5 pt-2 border-t border-slate-700/80 text-[11px] font-medium text-emerald-300">
                  {msg.impactSummary}
                </div>
              )}

              {msg.shouldSuggestScenario && msg.scenarioPatch && (
                <button
                  type="button"
                  onClick={() => onApplyWhatIfPatch(msg.scenarioPatch!)}
                  className="mt-2.5 w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 text-[11px] font-semibold text-slate-950 bg-emerald-400 hover:bg-emerald-300 rounded-lg transition-colors cursor-pointer"
                >
                  Apply Scenario to Chart
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            {msg.suggestedFollowUps && msg.suggestedFollowUps.length > 0 && (
              <div className="mt-2 flex flex-wrap gap-1.5">
                {msg.suggestedFollowUps.map((q) => (
                  <button
                    key={q}
                    type="button"
                    disabled={sending}
                    onClick={() => void sendMessage(q)}
                    className="px-2.5 py-1 text-[11px] text-slate-300 hover:text-white bg-slate-900 border border-slate-800 hover:border-slate-700 rounded-md transition-colors text-left cursor-pointer"
                  >
                    {q}
                  </button>
                ))}
              </div>
            )}
          </div>
        ))}

        {sending && (
          <div className="flex items-center gap-2 text-xs text-slate-400">
            <Loader2 className="w-3.5 h-3.5 animate-spin text-emerald-400" />
            <span>Running scenario simulation...</span>
          </div>
        )}

        {error && (
          <div className="p-3 rounded-lg border border-rose-500/40 bg-rose-500/10 text-xs text-rose-200">
            {error}
          </div>
        )}

        <div ref={bottomRef} />
      </div>

      {/* Input Form */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          void sendMessage(input);
        }}
        className="p-3 border-t border-slate-800/90 bg-[#0E1624] flex items-center gap-2"
      >
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Ask 'What if...' (EN / RU)..."
          className="flex-1 px-3 py-2 text-xs bg-slate-950 border border-slate-700 rounded-lg text-white placeholder:text-slate-500 focus:outline-none focus:border-emerald-500"
        />
        <button
          type="submit"
          disabled={sending || !input.trim()}
          aria-label="Send message to Jarwis Robo-Advisor"
          className="p-2 text-slate-950 bg-emerald-400 hover:bg-emerald-300 disabled:opacity-40 rounded-lg transition-colors shrink-0 cursor-pointer"
        >
          <Send className="w-4 h-4" />
        </button>
      </form>
    </div>
  );
};
