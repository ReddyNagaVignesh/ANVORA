import { env } from '../../config/env.js';

// Free AI services for the travel assistant chat only. Each takes the same input and returns the reply text.
// Keys stay on the server: the browser only ever talks to our own /api/assistant/chat.
// messages: [{ role: 'user'|'assistant', content }], oldest first.

async function readJson(res) {
  return res.json().catch(() => ({}));
}

/** Google Gemini through AI Studio. The free tier needs only a Google account, no card. */
export const geminiChat = {
  name: 'gemini',
  label: 'Google Gemini',
  isConfigured: () => Boolean(env.ai.geminiKey),

  async chat({ instructions, messages, maxTokens = 2000, timeoutMs = 45_000, json = false }) {
    const res = await fetch(`${env.ai.geminiBaseUrl}/models/${encodeURIComponent(env.ai.geminiChatModel)}:generateContent`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-goog-api-key': env.ai.geminiKey },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: instructions }] },
        contents: messages.map((m) => ({ role: m.role === 'assistant' ? 'model' : 'user', parts: [{ text: m.content }] })),
        generationConfig: { maxOutputTokens: maxTokens, ...(json ? { responseMimeType: 'application/json' } : {}) },
      }),
      signal: AbortSignal.timeout(timeoutMs),
    });
    const data = await readJson(res);
    if (!res.ok) throw new Error(`Gemini API error ${res.status}: ${data?.error?.message || res.statusText}`);
    const text = (data?.candidates?.[0]?.content?.parts || [])
      .filter((p) => typeof p.text === 'string' && !p.thought)
      .map((p) => p.text)
      .join('')
      .trim();
    if (!text) throw new Error(`Gemini returned no text (${data?.candidates?.[0]?.finishReason || data?.promptFeedback?.blockReason || 'empty'}).`);
    return text;
  },
};

/** Groq (open models such as gpt-oss). The free plan needs only an account, no card. Used as a backup. */
export const groqChat = {
  name: 'groq',
  label: 'Groq',
  isConfigured: () => Boolean(env.ai.groqKey),

  async chat({ instructions, messages, maxTokens = 2000, timeoutMs = 45_000, json = false }) {
    const res = await fetch(`${env.ai.groqBaseUrl}/chat/completions`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${env.ai.groqKey}` },
      body: JSON.stringify({
        model: env.ai.groqModel,
        messages: [{ role: 'system', content: instructions }, ...messages.map((m) => ({ role: m.role, content: m.content }))],
        max_completion_tokens: maxTokens,
        ...(json ? { response_format: { type: 'json_object' } } : {}),
      }),
      signal: AbortSignal.timeout(timeoutMs),
    });
    const data = await readJson(res);
    if (!res.ok) throw new Error(`Groq API error ${res.status}: ${data?.error?.message || res.statusText}`);
    const text = (data?.choices?.[0]?.message?.content || '').trim();
    if (!text) throw new Error(`Groq returned no text (${data?.choices?.[0]?.finish_reason || 'empty'}).`);
    return text;
  },
};

/** The free services that have a key set, in the order to try them. */
export function chatProviders() {
  return [geminiChat, groqChat].filter((p) => p.isConfigured());
}
