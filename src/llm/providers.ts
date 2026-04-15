import { Money, money } from '../money.js';

export interface ToolCall {
  name: string;
  arguments: Record<string, unknown>;
}

export interface LLMResult {
  content: string;
  toolCall?: ToolCall;
  cost: Money;
  provider: string;
  model: string;
}

export interface LLMProvider {
  readonly name: string;
  complete(prompt: string, options?: { tools?: readonly string[] }): Promise<LLMResult>;
}

export class FakeLLMProvider implements LLMProvider {
  readonly name = 'fake';

  private responses: LLMResult[];
  private index = 0;

  constructor(responses: readonly LLMResult[]) {
    if (responses.length === 0) {
      throw new Error('FakeLLMProvider requires at least one scripted response');
    }
    this.responses = [...responses];
  }

  async complete(_prompt: string, _options?: { tools?: readonly string[] }): Promise<LLMResult> {
    const response = this.responses[Math.min(this.index, this.responses.length - 1)];
    this.index += 1;
    return response;
  }
}

export class OpenAIStubProvider implements LLMProvider {
  readonly name = 'openai';

  constructor(private readonly _apiKey: string = '') {}

  async complete(prompt: string): Promise<LLMResult> {
    return {
      content: `[gpt-4o stub] ${prompt.slice(0, 60)}`,
      cost: money('0.0002'),
      provider: 'openai',
      model: 'gpt-4o',
    };
  }
}

export class AnthropicStubProvider implements LLMProvider {
  readonly name = 'anthropic';

  constructor(private readonly _apiKey: string = '') {}

  async complete(prompt: string): Promise<LLMResult> {
    return {
      content: `[claude-sonnet-4-5 stub] ${prompt.slice(0, 60)}`,
      cost: money('0.0004'),
      provider: 'anthropic',
      model: 'claude-sonnet-4-5',
    };
  }
}

export class GoogleStubProvider implements LLMProvider {
  readonly name = 'google';

  constructor(private readonly _apiKey: string = '') {}

  async complete(prompt: string): Promise<LLMResult> {
    return {
      content: `[gemini-1.5-flash stub] ${prompt.slice(0, 60)}`,
      cost: money('0.00005'),
      provider: 'google',
      model: 'gemini-1.5-flash',
    };
  }
}

export function llmHelper(name: string, result: string, cost: string): LLMResult {
  return { content: result, cost: money(cost), provider: name, model: `${name}-stub` };
}
