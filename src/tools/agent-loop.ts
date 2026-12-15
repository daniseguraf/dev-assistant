import Anthropic from '@anthropic-ai/sdk';
import type { ToolDefinition } from '../types.js';
import { TOOL_DEFINITIONS } from './definitions.js';
import { client } from '../llm/anthropic-client.js';
import { config } from '../config.js';
import { executeTool } from './executor.js';

const MAX_ITERATIONS = 10;

export const runWithTools = async (
  prompt: string,
  systemPrompt?: string,
  tools?: ToolDefinition[],
): Promise<string> => {
  const messages: Anthropic.Messages.MessageParam[] = [{ role: 'user', content: prompt }];

  const sdkTools = (tools ?? TOOL_DEFINITIONS) as Anthropic.Messages.Tool[];

  for (let i = 0; i < MAX_ITERATIONS; i++) {
    const response = await client.messages.create({
      model: config.anthropicModel,
      max_tokens: 4096,
      ...(systemPrompt && { system: systemPrompt }),
      tools: sdkTools,
      messages,
    });

    if (response.stop_reason === 'end_turn') {
      const finalText = response.content
        .filter((content) => content.type === 'text')
        .map((content) => content.text)
        .join('\n');

      console.log('Respuesta final generada');
      return finalText;
    }

    if (response.stop_reason === 'tool_use') {
      messages.push({ role: 'assistant', content: response.content });

      const toolUseBlocks = response.content.filter((content) => content.type === 'tool_use');

      const results = await Promise.all(
        toolUseBlocks.map(async (content) => {
          console.log(`Ejecutando tool: ${content.name} con parametros: ${JSON.stringify(content.input)}`);

          const toolOutput = await executeTool(content.name, content.input as Record<string, unknown>);

          console.log(`Herramienta completada: ${content.name}`);

          return toolOutput;
        }),
      );

      const toolResultContent: Anthropic.Messages.ToolResultBlockParam[] = toolUseBlocks.map((content, i) => {
        return {
          type: 'tool_result' as const,
          tool_use_id: content.id,
          content: results[i] ?? 'Error: resultado vacio',
        };
      });

      messages.push({ role: 'user', content: toolResultContent });
      continue;
    }

    console.warn(`Stop reason no esperado: ${response.stop_reason ?? 'no especificado'}`);

    const consolidateMessageText = response.content
      .filter((content): content is Anthropic.Messages.TextBlock => content.type === 'text')
      .map((content) => content.text)
      .join('\n');

    return consolidateMessageText || `Sesion terminada: ${response.stop_reason ?? 'no especificado'}`;
  }

  console.warn(`Maximo de ${MAX_ITERATIONS} iteraciones alcanzado`);
  return `Maximo de ${MAX_ITERATIONS} iteraciones alcanzado, intenta nuevamente con un prompt mas especifico`;
};
