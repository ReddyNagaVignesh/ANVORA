import { env } from '../../../config/env.js';

// OpenAI (ChatGPT) through the Responses API. Used only by the travel assistant chat.
// The key stays on the server: the browser only ever talks to our own /api/assistant/chat.
export const openaiProvider = {
  name: 'openai',
  label: 'ChatGPT',
  isConfigured: () => Boolean(env.ai.openaiKey),

  /**
   * Sends instructions plus a conversation and returns the model's text.
   * messages: [{ role: 'user'|'assistant', content }], oldest first.
   */
  async chat({ instructions, messages, maxTokens = 2000, timeoutMs = 45_000 }) {
    const res = await fetch(`${env.ai.openaiBaseUrl}/responses`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${env.ai.openaiKey}` },
      body: JSON.stringify({
        model: env.ai.openaiModel,
        instructions,
        input: messages.map((m) => ({ role: m.role, content: m.content })),
        max_output_tokens: maxTokens,
        store: false,
      }),
      signal: AbortSignal.timeout(timeoutMs),
    });

    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      throw new Error(`OpenAI API error ${res.status}: ${data?.error?.message || res.statusText}`);
    }
    const text = (data.output || [])
      .filter((item) => item?.type === 'message')
      .flatMap((item) => item.content || [])
      .filter((c) => c?.type === 'output_text' && typeof c.text === 'string')
      .map((c) => c.text)
      .join('')
      .trim();
    if (!text) {
      const why = data?.incomplete_details?.reason || data?.status || 'empty response';
      throw new Error(`OpenAI returned no text (${why}).`);
    }
    return text;
  },
};
