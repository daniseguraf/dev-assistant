import { InputTokens } from 'openai/resources/responses.js';
import { config } from '../config.js';
import { client } from '../llm/anthropic-client.js';
import { Message, role } from '../types.js';

const CHARS_PER_TOKEN = 4;

export class Conversation {
  private messages: Message[] = [];
  private systemPrompt: string;
  private totalInputTokens: number = 0;
  private totalOutputTokens: number = 0;

  constructor(systemPrompt: string = '') {
    this.systemPrompt = systemPrompt;
  }

  addUserMessage(text: string): void {
    this.messages.push({ role: role.user, content: text });
  }

  addAssistantMessage(text: string): void {
    this.messages.push({ role: role.assistant, content: text });
  }

  async send(): Promise<string> {
    const response = await client.messages.create({
      model: config.anthropicModel,
      max_tokens: 1024,
      ...(this.systemPrompt && { system: this.systemPrompt }),
      messages: this.messages,
    });

    this.addUsage(response.usage.input_tokens, response.usage.output_tokens);

    const textBlock = response.content.find((block) => block.type === 'text');

    if (!textBlock || textBlock.type !== 'text') {
      throw new Error('Claude no retornó un bloque de texto en la respuesta');
    }

    const responseText = textBlock.text;

    this.addAssistantMessage(responseText);

    return responseText;
  }

  addUsage(input_tokens: number, output_tokens: number) {
    this.totalInputTokens += input_tokens;
    this.totalOutputTokens += output_tokens;
  }

  clear(): void {
    this.messages = [];
    this.totalInputTokens = 0;
    this.totalOutputTokens = 0;

    console.log('Conversación reiniciada');
  }

  getCurrentTurn(): number {
    return Math.floor(this.messages.length / 2);
  }

  getEstimateCurrentTokens(): number {
    const totalChars = this.messages.reduce((sum, msg) => sum + msg.content.length, 0);

    return Math.floor(totalChars / CHARS_PER_TOKEN);
  }

  getStats(): { inputTokens: number; outTokens: number; turns: number } {
    return {
      inputTokens: this.totalInputTokens,
      outTokens: this.totalOutputTokens,
      turns: this.getCurrentTurn(),
    };
  }

  getHistory(): Message[] {
    return [...this.messages];
  }
}
