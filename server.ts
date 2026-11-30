import 'dotenv/config';
import express from 'express';
import type { Request, Response } from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI, Type } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const isProduction = process.env.NODE_ENV === 'production';

function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error('GEMINI_API_KEY is not configured in environment secrets.');
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '1mb' }));

  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({ ok: true, service: 'jarwis-api' });
  });

  app.post('/api/advisor/chat', async (req: Request, res: Response) => {
    try {
      const { message, history, userProfile, activePortfolio, whatIfParams, milestones } = req.body ?? {};
      if (!message || typeof message !== 'string') {
        res.status(400).json({ error: 'A message string is required.' });
        return;
      }

      const ai = getGeminiClient();

      const systemInstruction = `You are Jarwis, an intelligent AI robo-advisor and investment strategist built for visual scenario testing and calm decision-support.
CRITICAL BOUNDARIES:
- You provide educational financial framing and quantitative scenario analysis—never licensed personal financial advice or guaranteed returns.
- Always respond in the SAME language the user writes in (e.g., if the user writes in Russian, reply in crisp natural Russian; if in English, reply in English).
- Speak clearly and concisely without hype or jargon walls. Reference the user's exact numbers and goals.
- Whenever the user asks a "what if" question (e.g., pausing contributions, market crash, changing goal horizon, changing monthly investment), quantify the trade-off and populate scenarioPatch so the user can apply that exact test directly to their Jarwis dashboard chart.
- If the user expresses panic or asks about selling during a dip, explain the historical cost of missing recovery days and suggest calm alternatives (cash-flow rebalancing, checking emergency buffer).

USER CONTEXT:
- Profile: ${JSON.stringify(userProfile ?? {})}
- Recommended Portfolio: ${JSON.stringify(activePortfolio ?? {})}
- Current What-If Controls: ${JSON.stringify(whatIfParams ?? {})}
- Active Milestones: ${JSON.stringify(milestones ?? [])}`;

      const conversationTurns = Array.isArray(history)
        ? history.slice(-8).map((item: { role: string; text: string }) => ({
            role: item.role === 'model' ? 'model' : 'user',
            parts: [{ text: String(item.text ?? '') }],
          }))
        : [];

      const contents = [
        ...conversationTurns,
        { role: 'user', parts: [{ text: message }] },
      ];

      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents,
        config: {
          systemInstruction,
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              reply: {
                type: Type.STRING,
                description: 'Clear, plain-English strategic response tailored to the user portfolio and numbers (120-240 words).',
              },
              impactSummary: {
                type: Type.STRING,
                description: 'Concise 1-sentence quantified bottom line of this decision or scenario.',
              },
              shouldSuggestScenario: {
                type: Type.BOOLEAN,
                description: 'True if the user asked a what-if question that maps to dashboard controls.',
              },
              scenarioPatch: {
                type: Type.OBJECT,
                description: 'Optional what-if parameters to test on the dashboard chart.',
                properties: {
                  monthlyDelta: {
                    type: Type.NUMBER,
                    description: 'Change to monthly contribution in USD (e.g., -500, 300, 0).',
                  },
                  shockPreset: {
                    type: Type.STRING,
                    description: 'One of: none, correction_20, bear_35, stagflation, rate_cut_rally',
                  },
                  horizonDeltaYears: {
                    type: Type.INTEGER,
                    description: 'Shift in time horizon in years (e.g., -2, 0, 5).',
                  },
                  pauseMonths: {
                    type: Type.INTEGER,
                    description: 'Number of months contributions are paused (0 to 24).',
                  },
                  feeDragPercent: {
                    type: Type.NUMBER,
                    description: 'Annual advisory/fund fee drag percent (e.g., 0.08 or 1.0).',
                  },
                },
              },
              suggestedFollowUps: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
                description: '2 to 3 short follow-up what-if prompts.',
              },
            },
            required: ['reply', 'impactSummary', 'shouldSuggestScenario', 'suggestedFollowUps'],
          },
        },
      });

      const rawText = response.text?.trim() || '{}';
      const parsed = JSON.parse(rawText);
      res.json(parsed);
    } catch (error) {
      console.error('Jarwis /api/advisor/chat error:', error);
      const errMessage = error instanceof Error ? error.message : 'Unable to reach Jarwis AI Advisor.';
      const status = errMessage.includes('403') || errMessage.includes('API_KEY') ? 403 : 500;
      res.status(status).json({ error: errMessage });
    }
  });

  app.post('/api/advisor/explain-event', async (req: Request, res: Response) => {
    try {
      const { eventHeadline, userProfile, activePortfolio } = req.body ?? {};
      if (!eventHeadline || typeof eventHeadline !== 'string') {
        res.status(400).json({ error: 'An event headline or question is required.' });
        return;
      }

      const ai = getGeminiClient();

      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: `Explain how this market or macro event affects the user's specific portfolio in plain English:
Event: "${eventHeadline}"
User Profile: ${JSON.stringify(userProfile ?? {})}
Portfolio Sleeves: ${JSON.stringify(activePortfolio?.allocations ?? [])}`,
        config: {
          systemInstruction:
            'You are Jarwis, an educational investment strategist. Translate macro headlines into calm, plain-English cause-and-effect for each asset sleeve in the user portfolio. Avoid jargon and panic language.',
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              headlineSummary: { type: Type.STRING },
              plainEnglishCause: { type: Type.STRING },
              sleeveImpacts: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    assetClass: { type: Type.STRING },
                    direction: { type: Type.STRING },
                    explanation: { type: Type.STRING },
                  },
                  required: ['assetClass', 'direction', 'explanation'],
                },
              },
              behavioralGuidance: { type: Type.STRING },
            },
            required: ['headlineSummary', 'plainEnglishCause', 'sleeveImpacts', 'behavioralGuidance'],
          },
        },
      });

      const parsed = JSON.parse(response.text?.trim() || '{}');
      res.json(parsed);
    } catch (error) {
      console.error('Jarwis /api/advisor/explain-event error:', error);
      const errMessage = error instanceof Error ? error.message : 'Unable to analyze market event.';
      res.status(500).json({ error: errMessage });
    }
  });

  if (!isProduction) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Jarwis server listening on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start Jarwis server:', err);
  process.exit(1);
});
