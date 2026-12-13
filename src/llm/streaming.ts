import { config } from '../config.js';
import { client } from './anthropic-client.js';

export const streamClaude = async (prompt: string, systemPrompt?: string): Promise<string> => {
  let fullResponse = '';

  const response = client.messages.stream({
    model: config.anthropicModel,
    max_tokens: 1024,
    ...(systemPrompt && { system: systemPrompt }),
    messages: [
      {
        role: 'user',
        content: prompt,
      },
    ],
  });

  response.on('text', (chunk) => {
    process.stdout.write(chunk);
    fullResponse += chunk;
  });

  await response.finalMessage();
  process.stdout.write('\n');

  return fullResponse;
};
