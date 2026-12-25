import 'dotenv/config';
import express from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { GoogleGenAI } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const isProd = process.env.NODE_ENV === 'production';

function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error('GEMINI_API_KEY is not configured');
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
  });
}

function sanitizeHex(value: unknown, fallback: string): string {
  if (typeof value === 'string' && /^#[0-9a-fA-F]{6}$/.test(value.trim())) {
    return value.trim().toLowerCase();
  }
  return fallback;
}

function clampNum(value: unknown, min: number, max: number, fallback: number): number {
  const n = Number(value);
  if (!Number.isFinite(n)) return fallback;
  return Math.min(max, Math.max(min, n));
}

function safeStr(value: unknown, maxLen: number, fallback: string): string {
  if (typeof value !== 'string') return fallback;
  const trimmed = value.trim().slice(0, maxLen);
  return trimmed || fallback;
}

const VALID_WEATHER = new Set(['clear', 'rain', 'snow', 'dust', 'fog']);
const VALID_SCENERY = new Set(['city', 'canyon', 'coast', 'alpine', 'industrial']);
const VALID_EFFECTS = new Set([
  'magnet_boost',
  'nitro_capacity',
  'start_shield',
  'coin_value',
  'slowmo_duration',
  'handling',
  'score_bonus',
]);

let rateLimitUntilMs = 0;

function isRateLimitError(err: unknown): boolean {
  if (err && typeof err === 'object') {
    const status = (err as { status?: number; statusCode?: number }).status ??
      (err as { statusCode?: number }).statusCode;
    if (status === 429) return true;
  }
  const raw = err instanceof Error ? err.message : String(err);
  return /RESOURCE_EXHAUSTED|RateLimitError|rate limit|429/i.test(raw);
}

function parseRetryDelayMs(err: unknown): number {
  const raw = err instanceof Error ? err.message : String(err);
  const secMatch = /retry in\s+(\d+(?:\.\d+)?)s/i.exec(raw);
  if (secMatch) {
    const secs = Number(secMatch[1]);
    if (Number.isFinite(secs) && secs > 0) {
      return Math.min(120_000, Math.ceil(secs * 1000) + 1500);
    }
  }
  return 60_000;
}

function activateRateLimitCooldown(err: unknown): number {
  const delayMs = parseRetryDelayMs(err);
  rateLimitUntilMs = Math.max(rateLimitUntilMs, Date.now() + delayMs);
  return Math.ceil(delayMs / 1000);
}

function getRemainingCooldownSec(): number {
  const remaining = rateLimitUntilMs - Date.now();
  return remaining > 0 ? Math.ceil(remaining / 1000) : 0;
}

function extractApiStatus(err: unknown): { status: number; message: string } {
  const raw = err instanceof Error ? err.message : String(err);
  if (/API_KEY_INVALID|PERMISSION_DENIED|403/i.test(raw)) {
    return { status: 403, message: 'Service key is invalid or missing permissions.' };
  }
  if (isRateLimitError(err)) {
    const retrySec = activateRateLimitCooldown(err);
    return { status: 429, message: `Too many theme requests right now. Try again in ${retrySec}s.` };
  }
  if (/not configured/i.test(raw)) {
    return { status: 503, message: 'Custom theme generator is not configured right now.' };
  }
  return { status: 502, message: 'Could not generate a custom theme. Try a preset.' };
}

async function createServer() {
  const app = express();
  app.use(express.json({ limit: '64kb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, aiConfigured: Boolean(process.env.GEMINI_API_KEY) });
  });

  // 1. Pre-Run Theme Generator (Strict JSON Schema)
  app.post('/api/theme', async (req, res) => {
    const prompt = safeStr(req.body?.prompt, 120, '');
    if (prompt.length < 2) {
      res.status(400).json({ error: 'Please enter a short highway vibe prompt.' });
      return;
    }

    const cooldownSec = getRemainingCooldownSec();
    if (cooldownSec > 0) {
      res.status(429).json({ error: `Too many theme requests right now. Try again in ${cooldownSec}s.` });
      return;
    }

    try {
      const ai = getGeminiClient();
      const interaction = await ai.interactions.create({
        model: 'gemini-helium',
        store: false,
        system_instruction:
          'You design cohesive, high-contrast 3D endless highway biome palettes for an arcade car runner called Car Racer 3D. ' +
          'Ensure strong readability between roadColor (darker neutral asphalt), laneLineColor (bright visible lane markings), and accentColor (vivid neon/sun highlight). ' +
          'Keep skyColor and horizonColor harmonious with fogColor so distant objects blend smoothly. ' +
          'Return valid JSON matching the schema.',
        input: `Design a 3D highway biome inspired by: "${prompt}". Pick weather from clear|rain|snow|dust|fog, sceneryStyle from city|canyon|coast|alpine|industrial, trafficDensity between 0.45 and 0.9, and exactly 3 concise obstacleLabels (e.g. Hover-Cab, Barrier, Cargo Drone).`,
        generation_config: {
          thinking_level: 'low',
        },
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: {
            type: 'object',
            properties: {
              name: { type: 'string', description: 'Short punchy biome title (2-3 words).' },
              skyColor: { type: 'string', description: 'Upper sky hex color #RRGGBB.' },
              horizonColor: { type: 'string', description: 'Horizon glow hex color #RRGGBB.' },
              fogColor: { type: 'string', description: 'Atmospheric fog hex color #RRGGBB.' },
              roadColor: { type: 'string', description: 'Asphalt surface hex color #RRGGBB.' },
              shoulderColor: { type: 'string', description: 'Roadside shoulder hex color #RRGGBB.' },
              laneLineColor: { type: 'string', description: 'High-contrast lane marking hex color #RRGGBB.' },
              accentColor: { type: 'string', description: 'Primary UI/sun/light accent hex color #RRGGBB.' },
              sunColor: { type: 'string', description: 'Celestial disc hex color #RRGGBB.' },
              groundColor: { type: 'string', description: 'Terrain outside road hex color #RRGGBB.' },
              weather: { type: 'string', enum: ['clear', 'rain', 'snow', 'dust', 'fog'] },
              sceneryStyle: { type: 'string', enum: ['city', 'canyon', 'coast', 'alpine', 'industrial'] },
              trafficDensity: { type: 'number', description: 'Between 0.45 and 0.9.' },
              obstacleLabels: {
                type: 'array',
                items: { type: 'string' },
                description: 'Exactly 3 obstacle names.',
              },
              vibeNote: { type: 'string', description: 'Short atmospheric subtitle (max 10 words).' },
            },
            required: [
              'name',
              'skyColor',
              'horizonColor',
              'fogColor',
              'roadColor',
              'shoulderColor',
              'laneLineColor',
              'accentColor',
              'sunColor',
              'groundColor',
              'weather',
              'sceneryStyle',
              'trafficDensity',
              'obstacleLabels',
              'vibeNote',
            ],
          },
        },
      });

      const rawText = interaction.output_text?.trim();
      if (!rawText) {
        res.status(502).json({ error: 'Empty response from theme designer.' });
        return;
      }

      const parsed = JSON.parse(rawText) as Record<string, unknown>;
      const labelsRaw = Array.isArray(parsed.obstacleLabels) ? parsed.obstacleLabels : [];
      const obstacleLabels: [string, string, string] = [
        safeStr(labelsRaw[0], 22, 'Traffic Car'),
        safeStr(labelsRaw[1], 22, 'Barrier'),
        safeStr(labelsRaw[2], 22, 'Cargo Drone'),
      ];
      const weather = VALID_WEATHER.has(String(parsed.weather))
        ? (String(parsed.weather) as 'clear' | 'rain' | 'snow' | 'dust' | 'fog')
        : 'clear';
      const sceneryStyle = VALID_SCENERY.has(String(parsed.sceneryStyle))
        ? (String(parsed.sceneryStyle) as 'city' | 'canyon' | 'coast' | 'alpine' | 'industrial')
        : 'city';

      const id = `ai-${Date.now()}`;
      res.json({
        theme: {
          id,
          name: safeStr(parsed.name, 28, prompt.slice(0, 26)),
          skyColor: sanitizeHex(parsed.skyColor, '#0b1021'),
          horizonColor: sanitizeHex(parsed.horizonColor, '#263459'),
          fogColor: sanitizeHex(parsed.fogColor, '#172038'),
          roadColor: sanitizeHex(parsed.roadColor, '#1c1f28'),
          shoulderColor: sanitizeHex(parsed.shoulderColor, '#2c3140'),
          laneLineColor: sanitizeHex(parsed.laneLineColor, '#38e8ff'),
          accentColor: sanitizeHex(parsed.accentColor, '#ff4d6d'),
          sunColor: sanitizeHex(parsed.sunColor, '#ffbe55'),
          groundColor: sanitizeHex(parsed.groundColor, '#101624'),
          weather,
          sceneryStyle,
          trafficDensity: clampNum(parsed.trafficDensity, 0.45, 0.9, 0.65),
          obstacleLabels,
          vibeNote: safeStr(parsed.vibeNote, 64, 'Custom highway corridor'),
          isCustom: true,
        },
      });
    } catch (err) {
      const { status, message } = extractApiStatus(err);
      if (status !== 429) {
        console.warn('[/api/theme]', err instanceof Error ? err.message : String(err));
      }
      res.status(status).json({ error: message });
    }
  });

  // 2. Non-Blocking Co-Pilot Callout (Milestone or Crash)
  app.post('/api/copilot', async (req, res) => {
    const event = req.body?.event === 'crash' ? 'crash' : 'milestone';
    const distance = clampNum(req.body?.distance, 0, 500000, 500);
    const speedKmh = clampNum(req.body?.speedKmh, 0, 999, 180);
    const nearMisses = clampNum(req.body?.nearMisses, 0, 9999, 0);
    const combo = clampNum(req.body?.combo, 1, 8, 1);
    const themeName = safeStr(req.body?.themeName, 40, 'Highway');
    const causeOfCrash = safeStr(req.body?.causeOfCrash, 48, 'Traffic Sedan');

    if (getRemainingCooldownSec() > 0) {
      res.json({ fallback: true });
      return;
    }

    try {
      const ai = getGeminiClient();
      const prompt =
        event === 'crash'
          ? `The driver just crashed into a ${causeOfCrash} on "${themeName}" at ${Math.round(distance)}m (${Math.round(speedKmh)} km/h, ${nearMisses} near-misses). Deliver a sharp, witty 1-sentence sarcastic co-pilot remark (max 18 words).`
          : `Milestone! The driver just cleared ${Math.round(distance)}m on "${themeName}" at ${Math.round(speedKmh)} km/h (${nearMisses} near-misses, ${combo}x combo). Drop a snappy, sarcastic 1-sentence co-pilot callout (max 16 words).`;

      const interaction = await ai.interactions.create({
        model: 'gemini-helium',
        store: false,
        system_instruction:
          'You are a dry, witty, sarcastic rally co-pilot sitting in the passenger seat of Car Racer 3D. ' +
          'Keep it PG-13, punchy, clever, and under 18 words. No emojis, no hashtags, no quotation marks.',
        input: prompt,
        generation_config: {
          thinking_level: 'minimal',
        },
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: {
            type: 'object',
            properties: {
              callout: { type: 'string', description: 'One punchy sarcastic sentence under 18 words.' },
              tone: { type: 'string', enum: ['smug', 'impressed', 'panicked', 'deadpan'] },
            },
            required: ['callout', 'tone'],
          },
        },
      });

      const rawText = interaction.output_text?.trim();
      if (!rawText) {
        res.status(502).json({ error: 'Empty co-pilot response.' });
        return;
      }

      const parsed = JSON.parse(rawText) as { callout?: string; tone?: string };
      res.json({
        callout: safeStr(parsed.callout, 140, 'Keep your eyes on the asphalt.'),
        tone: safeStr(parsed.tone, 16, 'deadpan'),
      });
    } catch (err) {
      if (isRateLimitError(err)) {
        activateRateLimitCooldown(err);
        res.json({ fallback: true });
        return;
      }
      console.warn('[/api/copilot]', err instanceof Error ? err.message : String(err));
      res.json({ fallback: true });
    }
  });

  // 3. Post-Run Insurance Claim + 3 Balanced Upgrade Cards
  app.post('/api/crash-report', async (req, res) => {
    const distance = clampNum(req.body?.distance, 0, 500000, 0);
    const score = clampNum(req.body?.score, 0, 9999999, 0);
    const topSpeedKmh = clampNum(req.body?.topSpeedKmh, 0, 999, 120);
    const nearMisses = clampNum(req.body?.nearMisses, 0, 9999, 0);
    const coins = clampNum(req.body?.coins, 0, 99999, 0);
    const themeName = safeStr(req.body?.themeName, 40, 'Highway');
    const causeOfCrash = safeStr(req.body?.causeOfCrash, 48, 'Traffic Vehicle');

    if (getRemainingCooldownSec() > 0) {
      res.json({ fallback: true });
      return;
    }

    try {
      const ai = getGeminiClient();
      const interaction = await ai.interactions.create({
        model: 'gemini-helium',
        store: false,
        system_instruction:
          'You write hilarious, deadpan auto-insurance crash reports and balanced arcade car upgrade cards for Car Racer 3D. ' +
          'Keep descriptions crisp, funny, and PG-13. Return strict JSON matching the schema.',
        input:
          `Generate a crash insurance claim and exactly 3 upgrade cards for the next run.\n` +
          `Stats: biome="${themeName}", distance=${Math.round(distance)}m, score=${Math.round(score)}, ` +
          `topSpeed=${Math.round(topSpeedKmh)} km/h, nearMisses=${Math.round(nearMisses)}, ` +
          `coins=${Math.round(coins)}, causeOfCrash="${causeOfCrash}".\n` +
          `Each upgrade card must choose a unique effectType from: magnet_boost, nitro_capacity, start_shield, coin_value, slowmo_duration, handling, score_bonus.`,
        generation_config: {
          thinking_level: 'low',
        },
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: {
            type: 'object',
            properties: {
              claimNumber: { type: 'string', description: 'Fake claim code like CLM-8492-OD.' },
              adjusterName: { type: 'string', description: 'Realistic funny claims adjuster name.' },
              verdict: { type: 'string', enum: ['DENIED', 'PARTIAL', 'APPROVED', 'UNDER REVIEW'] },
              faultPercentage: { type: 'number', description: 'Integer 50 to 100.' },
              payoutEstimate: { type: 'string', description: 'Comedic payout like $4.12 & a coupon.' },
              summary: { type: 'string', description: '2 crisp funny sentences analyzing the crash.' },
              upgrades: {
                type: 'array',
                items: {
                  type: 'object',
                  properties: {
                    id: { type: 'string' },
                    name: { type: 'string', description: 'Short punchy upgrade name (2-3 words).' },
                    effectType: {
                      type: 'string',
                      enum: [
                        'magnet_boost',
                        'nitro_capacity',
                        'start_shield',
                        'coin_value',
                        'slowmo_duration',
                        'handling',
                        'score_bonus',
                      ],
                    },
                    statLine: { type: 'string', description: 'Concise buff label like +40% Magnet Time.' },
                    description: { type: 'string', description: 'One short witty line (max 12 words).' },
                    magnitude: { type: 'number', description: 'Multiplier or bonus between 1 and 2.' },
                  },
                  required: ['id', 'name', 'effectType', 'statLine', 'description', 'magnitude'],
                },
              },
            },
            required: [
              'claimNumber',
              'adjusterName',
              'verdict',
              'faultPercentage',
              'payoutEstimate',
              'summary',
              'upgrades',
            ],
          },
        },
      });

      const rawText = interaction.output_text?.trim();
      if (!rawText) {
        res.status(502).json({ error: 'Empty crash report response.' });
        return;
      }

      const parsed = JSON.parse(rawText) as Record<string, unknown>;
      const rawUpgrades = Array.isArray(parsed.upgrades) ? parsed.upgrades : [];
      const upgrades = rawUpgrades.slice(0, 3).map((item, idx) => {
        const u = (item ?? {}) as Record<string, unknown>;
        const effectType = VALID_EFFECTS.has(String(u.effectType))
          ? String(u.effectType)
          : ['start_shield', 'nitro_capacity', 'magnet_boost'][idx]!;
        return {
          id: safeStr(u.id, 24, `upg-${Date.now()}-${idx}`),
          name: safeStr(u.name, 26, ['Heavy Bumper', 'Nitro Coil', 'Magnet Array'][idx]!),
          effectType,
          statLine: safeStr(u.statLine, 32, '+30% Performance'),
          description: safeStr(u.description, 80, 'Bolted on with confidence and zip ties.'),
          magnitude: clampNum(u.magnitude, 1, 2.2, 1.35),
        };
      });

      res.json({
        report: {
          claimNumber: safeStr(parsed.claimNumber, 20, `CLM-${Math.floor(1000 + Math.random() * 8999)}`),
          adjusterName: safeStr(parsed.adjusterName, 32, 'M. Kowalski'),
          verdict: ['DENIED', 'PARTIAL', 'APPROVED', 'UNDER REVIEW'].includes(String(parsed.verdict))
            ? String(parsed.verdict)
            : 'DENIED',
          faultPercentage: Math.round(clampNum(parsed.faultPercentage, 50, 100, 96)),
          payoutEstimate: safeStr(parsed.payoutEstimate, 36, '$3.50 & a bus pass'),
          summary: safeStr(
            parsed.summary,
            280,
            `Insured attempted to occupy the same lane as a ${causeOfCrash} at ${Math.round(topSpeedKmh)} km/h.`,
          ),
          isAiGenerated: true,
        },
        upgrades: upgrades.length === 3 ? upgrades : undefined,
      });
    } catch (err) {
      if (isRateLimitError(err)) {
        activateRateLimitCooldown(err);
        res.json({ fallback: true });
        return;
      }
      console.warn('[/api/crash-report]', err instanceof Error ? err.message : String(err));
      res.json({ fallback: true });
    }
  });

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    if (fs.existsSync(distPath)) {
      app.use(express.static(distPath));
      app.get('*', (_req, res) => {
        res.sendFile(path.join(distPath, 'index.html'));
      });
    }
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Car Racer 3D server listening on http://localhost:${PORT}`);
  });
}

createServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
