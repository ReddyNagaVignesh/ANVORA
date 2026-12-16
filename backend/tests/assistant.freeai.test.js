// Travel assistant with free AI (Gemini, Groq as backup). Both are replaced by stubs, so no key or network is needed.
import { test, beforeEach, afterEach } from 'node:test';
import assert from 'node:assert/strict';

process.env.NODE_ENV = 'test';
process.env.AI_PROVIDER = 'demo';
process.env.GEMINI_API_KEY = 'gemini-test-key';
process.env.GEMINI_CHAT_MODEL = 'gemini-test';
process.env.GEMINI_BASE_URL = 'https://gemini.test/v1beta';
process.env.GROQ_API_KEY = 'groq-test-key';
process.env.GROQ_MODEL = 'groq-test';
process.env.GROQ_BASE_URL = 'https://groq.test/openai/v1';

const { destinations } = await import('../data/destinations.js');
const { reply, assistantStatus, buildChatInstructions, findDestinations } = await import('../services/assistant.js');
const { aiStatus } = await import('../services/ai/index.js');

const realFetch = globalThis.fetch;
let calls;
const json = (status, body) => new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });
const geminiOk = (text) => ({ candidates: [{ content: { role: 'model', parts: [{ text }] }, finishReason: 'STOP' }] });
const groqOk = (text) => ({ choices: [{ message: { role: 'assistant', content: text }, finish_reason: 'stop' }] });

/** routes: { gemini: [status, body], groq: [status, body] } */
const stub = (routes) => {
  globalThis.fetch = async (url, init) => {
    const which = String(url).includes('gemini.test') ? 'gemini' : 'groq';
    calls.push({ which, url: String(url), init, body: JSON.parse(init.body) });
    const [status, body] = routes[which] || [500, {}];
    return json(status, body);
  };
};

beforeEach(() => {
  calls = [];
});
afterEach(() => {
  globalThis.fetch = realFetch;
});

test('status names Gemini, and the trip planner stays in demo mode', () => {
  assert.deepEqual(assistantStatus(), { mode: 'live', provider: 'gemini', label: 'Google Gemini' });
  assert.equal(aiStatus().mode, 'demo');
});

test('sends the conversation to Gemini from the server, with guide facts', async () => {
  stub({ gemini: [200, geminiOk('  Go to **Hampi** in winter.  ')] });
  const messages = [
    { role: 'user', content: 'Hi' },
    { role: 'assistant', content: 'Hello! Where are you thinking of going?' },
    { role: 'user', content: 'When should I visit Hampi?' },
  ];
  const out = await reply(messages, destinations);

  assert.equal(out.reply, 'Go to **Hampi** in winter.');
  assert.equal(out.source, 'ai');
  assert.equal(out.provider, 'gemini');
  assert.equal(out.providerLabel, 'Google Gemini');
  assert.equal(out.destination, 'hampi');

  assert.equal(calls.length, 1);
  const { url, init, body } = calls[0];
  assert.equal(url, 'https://gemini.test/v1beta/models/gemini-test:generateContent');
  assert.equal(init.headers['x-goog-api-key'], 'gemini-test-key');
  assert.deepEqual(
    body.contents.map((c) => [c.role, c.parts[0].text]),
    [['user', 'Hi'], ['model', 'Hello! Where are you thinking of going?'], ['user', 'When should I visit Hampi?']]
  );
  const instructions = body.systemInstruction.parts[0].text;
  assert.match(instructions, /Facts about Hampi/);
  assert.match(instructions, new RegExp(`covers these ${destinations.length} destinations`));
});

test('keeps the place from earlier in the conversation for follow-ups', async () => {
  stub({ gemini: [200, geminiOk('Try the kulcha.')] });
  const out = await reply(
    [
      { role: 'user', content: 'Tell me about Amritsar' },
      { role: 'assistant', content: 'Amritsar is home to the Golden Temple.' },
      { role: 'user', content: 'What should I eat there?' },
    ],
    destinations
  );
  assert.equal(out.destination, 'amritsar');
  assert.match(calls[0].body.systemInstruction.parts[0].text, /Facts about Amritsar/);
});

test('sends only the last 12 messages', async () => {
  stub({ gemini: [200, geminiOk('ok')] });
  const many = Array.from({ length: 29 }, (_, i) => ({ role: i % 2 ? 'assistant' : 'user', content: `m${i}` }));
  await reply(many, destinations);
  assert.equal(calls[0].body.contents.length, 12);
  assert.equal(calls[0].body.contents.at(-1).parts[0].text, 'm28');
});

test('uses Groq when Gemini is over its free limit', async () => {
  stub({ gemini: [429, { error: { message: 'Resource has been exhausted (e.g. check quota).' } }], groq: [200, groqOk('Groq answer')] });
  const out = await reply([{ role: 'user', content: 'Best time to visit Goa' }], destinations);
  assert.equal(out.reply, 'Groq answer');
  assert.equal(out.provider, 'groq');
  assert.deepEqual(calls.map((c) => c.which), ['gemini', 'groq']);
  const groq = calls[1];
  assert.equal(groq.url, 'https://groq.test/openai/v1/chat/completions');
  assert.equal(groq.init.headers.Authorization, 'Bearer groq-test-key');
  assert.equal(groq.body.model, 'groq-test');
  assert.equal(groq.body.messages[0].role, 'system');
  assert.match(groq.body.messages[0].content, /Facts about Goa/);
});

test('falls back to the guide, and says so, when every AI service fails', async () => {
  stub({ gemini: [403, { error: { message: 'API key not valid.' } }], groq: [503, {}] });
  const out = await reply([{ role: 'user', content: 'What to eat in Varanasi' }], destinations);
  assert.equal(out.source, 'guide');
  assert.match(out.reply, /Food to try in Varanasi/);
  assert.match(out.notice, /busy or unavailable/);
});

test('an empty Gemini answer counts as a failure', async () => {
  stub({ gemini: [200, { candidates: [{ finishReason: 'SAFETY' }] }], groq: [200, groqOk('From Groq')] });
  const out = await reply([{ role: 'user', content: 'Is Delhi safe at night?' }], destinations);
  assert.equal(out.provider, 'groq');
});

test('findDestinations picks up several places and their other names', () => {
  const found = findDestinations('Should I do Banaras or Pondicherry or Mysore?', destinations).map((d) => d.slug);
  assert.deepEqual(new Set(found), new Set(['varanasi', 'puducherry', 'mysuru']));
});

test('instructions list every guide destination', () => {
  const text = buildChatInstructions(destinations, []);
  for (const d of destinations) assert.ok(text.includes(d.name), d.name);
});
