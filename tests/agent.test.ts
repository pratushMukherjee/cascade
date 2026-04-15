import { describe, expect, it } from 'vitest';
import { Orchestrator } from '../src/agent/orchestrator.js';
import { buildToolRegistry } from '../src/agent/tools.js';
import { FakeLLMProvider } from '../src/llm/providers.js';
import { money } from '../src/money.js';
import { CRM } from '../src/tools/crm.js';
import { Calendar } from '../src/tools/calendar.js';

function buildTools() {
  const crm = new CRM();
  crm.createContact({ email: 'lead@acme.com', name: 'Acme Lead', company: 'Acme' });
  const calendar = new Calendar();
  const state = { bid: money('0'), paused: false };
  return {
    registry: buildToolRegistry({
      crm,
      calendar,
      getBudget: () => money('10000'),
      updateBid: (_id, b) => {
        state.bid = b;
      },
      pauseCampaign: () => {
        state.paused = true;
      },
    }),
    crm,
    calendar,
    state,
  };
}

describe('orchestrator', () => {
  it('executes a single tool call and returns the final answer', async () => {
    const { registry } = buildTools();
    const llm = new FakeLLMProvider([
      {
        content: 'I need to look up the contact.',
        toolCall: { name: 'callCRM', arguments: { email: 'lead@acme.com' } },
        cost: money('0.0001'),
        provider: 'fake',
        model: 'fake',
      },
      {
        content: 'Done — contact is Acme Lead.',
        cost: money('0.0001'),
        provider: 'fake',
        model: 'fake',
      },
    ]);
    const agent = new Orchestrator({ llm, tools: registry });
    const result = await agent.run('find contact');
    expect(result.iterations).toBe(2);
    expect(result.finalAnswer).toContain('Acme');
    expect(result.steps).toHaveLength(2);
    expect(result.steps[0].toolName).toBe('callCRM');
  });

  it('handles a multi-step tool loop (3 iterations)', async () => {
    const { registry, state } = buildTools();
    const llm = new FakeLLMProvider([
      {
        content: 'Check budget',
        toolCall: { name: 'getBudget', arguments: { campaignId: 1 } },
        cost: money('0.00005'),
        provider: 'fake',
        model: 'fake',
      },
      {
        content: 'Lower the bid',
        toolCall: { name: 'updateBid', arguments: { campaignId: 1, bid: '2.50' } },
        cost: money('0.00005'),
        provider: 'fake',
        model: 'fake',
      },
      {
        content: 'Pause the campaign',
        toolCall: { name: 'pauseCampaign', arguments: { campaignId: 1 } },
        cost: money('0.00005'),
        provider: 'fake',
        model: 'fake',
      },
      {
        content: 'Done.',
        cost: money('0.00005'),
        provider: 'fake',
        model: 'fake',
      },
    ]);
    const agent = new Orchestrator({ llm, tools: registry });
    const result = await agent.run('optimize campaign 1');
    expect(result.iterations).toBe(4);
    expect(result.haltedAtMax).toBe(false);
    expect(state.bid.toString()).toBe('2.5');
    expect(state.paused).toBe(true);
  });

  it('halts at maxIterations', async () => {
    const { registry } = buildTools();
    const response = {
      content: 'still thinking',
      toolCall: { name: 'getBudget', arguments: { campaignId: 1 } },
      cost: money('0.00001'),
      provider: 'fake',
      model: 'fake',
    };
    const llm = new FakeLLMProvider([response, response, response, response, response, response, response, response, response, response]);
    const agent = new Orchestrator({ llm, tools: registry, maxIterations: 3 });
    const result = await agent.run('optimize forever');
    expect(result.haltedAtMax).toBe(true);
    expect(result.iterations).toBe(3);
  });

  it('reports unknown tool gracefully', async () => {
    const { registry } = buildTools();
    const llm = new FakeLLMProvider([
      {
        content: 'use nothing',
        toolCall: { name: 'nonexistent', arguments: {} },
        cost: money('0'),
        provider: 'fake',
        model: 'fake',
      },
      { content: 'done', cost: money('0'), provider: 'fake', model: 'fake' },
    ]);
    const agent = new Orchestrator({ llm, tools: registry });
    const result = await agent.run('bad call');
    expect(result.steps[0].toolResult).toMatchObject({ error: expect.stringContaining('unknown') });
  });
});
