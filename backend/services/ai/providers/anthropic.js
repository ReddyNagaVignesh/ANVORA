import Anthropic from '@anthropic-ai/sdk';
import { env } from '../../../config/env.js';

let client;

export const anthropicProvider = {
  name: 'anthropic',
  isConfigured: () => Boolean(env.ai.anthropicKey),

  /** Sends one system + user prompt and returns the model's text. */
  async complete({ system, prompt, maxTokens = 16000 }) {
    client ??= new Anthropic({ apiKey: env.ai.anthropicKey });
    const response = await client.beta.messages.create({
      model: env.ai.anthropicModel,
      max_tokens: maxTokens,
      system,
      messages: [{ role: 'user', content: prompt }],
      output_config: { effort: 'low' },
      // If a safety classifier declines, the API re-runs the request on a fallback model.
      betas: ['server-side-fallback-2026-07-01'],
      fallbacks: 'default',
    });

    if (response.stop_reason === 'refusal') {
      throw new Error('The AI model declined this request.');
    }
    return response.content
      .filter((block) => block.type === 'text')
      .map((block) => block.text)
      .join('');
  },
};
