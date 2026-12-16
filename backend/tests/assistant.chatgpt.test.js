// Travel assistant with ChatGPT: OpenAI is replaced by a stub, so no key or network is needed.
import { test, beforeEach, afterEach } from 'node:test';
import assert from 'node:assert/strict';

process.env.NODE_ENV = 'test';
process.env.AI_PROVIDER = 'demo';
process.env.OPENAI_API_KEY = 'sk-test-not-a-real-key';
process.env.OPENAI_MODEL = 'gpt-test';
process.env.OPENAI_BASE_URL = 'https://openai.test/v1';

const { destinations } = await import('../data/destinations.js');
const { reply, assistantStatus, buildChatInstructions, findDestinations } = await import('../services/assistant.js');

const realFetch = globalThis.fetch;
let calls;
const okBody = (text) => ({
  id: 'resp_1',
  status: 'completed',
  output: [
    { type: 'reasoning', summary: [] },
    { type: 'message', role: 'assistant', content: [{ type: 'output_text', text }] },
  ],
});
const stub = (status, body) => {
  globalThis.fetch = async (url, init) => {
    calls.push({ url, init, body: JSON.parse(init.body) });
    return new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });
  };
};

beforeEach(() => {
  calls = [];
});
afterEach(() => {
  globalThis.fetch = realFetch;
});

test('status says ChatGPT answers when the key is set', () => {
  assert.deepEqual(assistantStatus(), { mode: 'live', provider: 'openai', label: 'ChatGPT' });
});

test('sends the conversation to the Responses API from the server, with guide facts', async () => {
  stub(200, okBody('  Go to **Hampi** in winter.  '));
  const messages = [
    { role: 'user', content: 'Hi' },
    { role: 'assistant', content: 'Hello! Where are you thinking of going?' },
    { role: 'user', content: 'When should I visit Hampi?' },
  ];
  const out = await reply(messages, destinations);

  assert.equal(out.reply, 'Go to **Hampi** in winter.');
  assert.equal(out.source, 'ai');
  assert.equal(out.provider, 'openai');
  assert.equal(out.destination, 'hampi');

  assert.equal(calls.length, 1);
  const { url, init, body } = calls[0];
  assert.equal(url, 'https://openai.test/v1/responses');
  assert.equal(init.headers.Authorization, 'Bearer sk-test-not-a-real-key');
  assert.equal(body.model, 'gpt-test');
  assert.equal(body.store, false);
  assert.deepEqual(body.input, messages);
  assert.match(body.instructions, /Facts about Hampi/);
  assert.match(body.instructions, new RegExp(`covers these ${destinations.length} destinations`));
});

test('keeps the place from earlier in the conversation for follow-ups', async () => {
  stub(200, okBody('Try the thali.'));
  const out = await reply(
    [
      { role: 'user', content: 'Tell me about Amritsar' },
      { role: 'assistant', content: 'Amritsar is home to the Golden Temple.' },
      { role: 'user', content: 'What should I eat there?' },
    ],
    destinations
  );
  assert.equal(out.destination, 'amritsar');
  assert.match(calls[0].body.instructions, /Facts about Amritsar/);
});

test('sends only the last 12 messages', async () => {
  stub(200, okBody('ok'));
  const many = Array.from({ length: 29 }, (_, i) => ({ role: i % 2 ? 'assistant' : 'user', content: `m${i}` }));
  await reply(many, destinations);
  assert.equal(calls[0].body.input.length, 12);
  assert.equal(calls[0].body.input.at(-1).content, 'm28');
});

test('falls back to the guide, and says so, when OpenAI fails', async () => {
  stub(401, { error: { message: 'Incorrect API key provided.' } });
  const out = await reply([{ role: 'user', content: 'What to eat in Varanasi' }], destinations);
  assert.equal(out.source, 'guide');
  assert.match(out.reply, /Food to try in Varanasi/);
  assert.match(out.notice, /ChatGPT could not be reached/);
});

test('an empty OpenAI answer also falls back to the guide', async () => {
  stub(200, { status: 'incomplete', incomplete_details: { reason: 'max_output_tokens' }, output: [] });
  const out = await reply([{ role: 'user', content: 'Best time to visit Goa' }], destinations);
  assert.equal(out.source, 'guide');
  assert.ok(out.notice);
});

test('findDestinations picks up several places and their other names', () => {
  const found = findDestinations('Should I do Banaras or Pondicherry or Mysore?', destinations).map((d) => d.slug);
  assert.deepEqual(new Set(found), new Set(['varanasi', 'puducherry', 'mysuru']));
});

test('instructions list every guide destination', () => {
  const text = buildChatInstructions(destinations, []);
  for (const d of destinations) assert.ok(text.includes(d.name), d.name);
});
