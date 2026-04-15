import { describe, expect, it } from 'vitest';
import Decimal from 'decimal.js';
import {
  AnthropicStubProvider,
  FakeLLMProvider,
  GoogleStubProvider,
  OpenAIStubProvider,
} from '../src/llm/providers.js';
import { money } from '../src/money.js';

describe('LLM providers', () => {
  it('FakeLLMProvider replays scripted responses in order', async () => {
    const fake = new FakeLLMProvider([
      { content: 'first', cost: money('0.0001'), provider: 'fake', model: 'f' },
      { content: 'second', cost: money('0.0002'), provider: 'fake', model: 'f' },
    ]);
    expect((await fake.complete('x')).content).toBe('first');
    expect((await fake.complete('x')).content).toBe('second');
  });

  it('FakeLLMProvider rejects empty script', () => {
    expect(() => new FakeLLMProvider([])).toThrow();
  });

  it('Stub providers emit Decimal cost (never JS number)', async () => {
    const stubs = [
      new OpenAIStubProvider(),
      new AnthropicStubProvider(),
      new GoogleStubProvider(),
    ];
    for (const s of stubs) {
      const res = await s.complete('test prompt');
      expect(res.cost).toBeInstanceOf(Decimal);
      expect(typeof res.cost).not.toBe('number');
      expect(res.provider).toBeTruthy();
    }
  });
});
