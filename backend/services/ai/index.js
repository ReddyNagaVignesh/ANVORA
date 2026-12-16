import { env } from '../../config/env.js';
import { anthropicProvider } from './providers/anthropic.js';
import { geminiProvider } from './providers/gemini.js';
import { TRIP_SYSTEM_PROMPT, buildTripPrompt } from './prompts.js';
import { buildDemoTripPlan } from './demo/tripPlanner.js';
import { ApiError } from '../../utils/ApiError.js';

const PROVIDERS = { anthropic: anthropicProvider, gemini: geminiProvider };

/** The provider to use, or null for demo mode. */
export function activeProvider() {
  const p = PROVIDERS[env.ai.provider];
  return p && p.isConfigured() ? p : null;
}

export function aiStatus() {
  const p = activeProvider();
  return {
    mode: p ? 'live' : 'demo',
    provider: p ? p.name : 'demo',
    requested: env.ai.provider,
    note: p
      ? `Live AI responses from ${p.name}.`
      : env.ai.provider !== 'demo'
        ? `AI_PROVIDER is "${env.ai.provider}" but its API key is missing, so demo mode is active.`
        : 'Demo mode: plans are built from curated destination data, not a live AI model.',
  };
}

/** Pulls the first JSON object out of a model response. */
export function parseJsonObject(text) {
  const cleaned = text.replace(/```(?:json)?/gi, '').trim();
  const start = cleaned.indexOf('{');
  const end = cleaned.lastIndexOf('}');
  if (start === -1 || end <= start) throw new Error('AI response did not contain JSON.');
  return JSON.parse(cleaned.slice(start, end + 1));
}

const str = (v, max = 500) => (typeof v === 'string' ? v.trim().slice(0, max) : '');
const num = (v) => (Number.isFinite(Number(v)) && Number(v) >= 0 ? Number(v) : 0);
const strList = (v, max = 12) => (Array.isArray(v) ? v.map((x) => str(x, 300)).filter(Boolean).slice(0, max) : []);

function normalizeActivities(list) {
  if (!Array.isArray(list)) return [];
  return list
    .filter((a) => a && str(a.title))
    .slice(0, 4)
    .map((a) => ({
      time: str(a.time, 10),
      title: str(a.title, 140),
      description: str(a.description),
      location: str(a.location, 120),
      durationHours: num(a.durationHours),
      estimatedCost: num(a.estimatedCost),
      ...(a.feeUnconfirmed === true ? { feeUnconfirmed: true } : {}),
      travelTip: str(a.travelTip, 300),
    }));
}

/** Validates and cleans an AI plan so the rest of the app can trust its shape. */
export function normalizePlan(raw, { days, startDate }) {
  if (!raw || !Array.isArray(raw.days) || raw.days.length === 0) {
    throw new Error('AI plan is missing its days.');
  }
  const planDays = raw.days.slice(0, days).map((d, i) => {
    const date = new Date(startDate);
    date.setDate(date.getDate() + i);
    return {
      day: i + 1,
      date: date.toISOString().slice(0, 10),
      theme: str(d.theme, 140),
      morning: normalizeActivities(d.morning),
      afternoon: normalizeActivities(d.afternoon),
      evening: normalizeActivities(d.evening),
    };
  });
  return {
    summary: str(raw.summary, 1000),
    highlights: strList(raw.highlights, 8),
    days: planDays,
    tips: strList(raw.tips, 10),
    packingList: strList(raw.packingList, 14),
    bestTimeNote: str(raw.bestTimeNote, 400),
  };
}

/**
 * Generates a trip plan. Returns { plan, source: 'ai'|'demo', provider, notice? }.
 * Falls back to the demo planner when no provider is configured or the provider fails.
 */
export async function generateTripPlan(input) {
  const provider = activeProvider();

  if (provider) {
    try {
      const text = await provider.complete({
        system: TRIP_SYSTEM_PROMPT,
        prompt: buildTripPrompt(input),
        json: true,
      });
      const plan = normalizePlan(parseJsonObject(text), input);
      return { plan, source: 'ai', provider: provider.name };
    } catch (err) {
      console.warn(`[ai] ${provider.name} failed, falling back to demo plan:`, err.message);
      if (!input.destination) {
        throw new ApiError(502, `The AI service is unavailable right now (${err.message}). Please try again shortly.`);
      }
      return {
        plan: buildDemoTripPlan(input),
        source: 'demo',
        provider: 'demo',
        notice: 'The AI service could not be reached, so this is a demo plan built from curated destination data.',
      };
    }
  }

  if (!input.destination) {
    throw ApiError.badRequest(
      `Demo mode only covers the listed destinations. Configure an AI provider in backend/.env to plan a trip to ${input.destinationName}.`
    );
  }
  return {
    plan: buildDemoTripPlan(input),
    source: 'demo',
    provider: 'demo',
    notice: 'Demo mode: this plan is built from curated destination data, not a live AI model.',
  };
}
