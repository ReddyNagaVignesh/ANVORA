import { env } from '../../../config/env.js';

const BASE_URL = 'https://generativelanguage.googleapis.com/v1beta/models';

export const geminiProvider = {
  name: 'gemini',
  isConfigured: () => Boolean(env.ai.geminiKey),

  async complete({ system, prompt, json = false, maxTokens = 8192 }) {
    const res = await fetch(`${BASE_URL}/${env.ai.geminiModel}:generateContent`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-goog-api-key': env.ai.geminiKey },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: system }] },
        contents: [{ role: 'user', parts: [{ text: prompt }] }],
        generationConfig: {
          maxOutputTokens: maxTokens,
          ...(json ? { responseMimeType: 'application/json' } : {}),
        },
      }),
      signal: AbortSignal.timeout(90_000),
    });

    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      throw new Error(`Gemini API error ${res.status}: ${data?.error?.message || res.statusText}`);
    }
    const text = data?.candidates?.[0]?.content?.parts?.map((p) => p.text || '').join('') || '';
    if (!text) throw new Error('Gemini returned an empty response.');
    return text;
  },
};
