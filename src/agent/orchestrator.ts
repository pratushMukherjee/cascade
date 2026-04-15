import type { LLMProvider, LLMResult } from '../llm/providers.js';
import { Money, ZERO } from '../money.js';
import type { Tool } from './tools.js';

export interface AgentStep {
  iteration: number;
  thought: string;
  toolName?: string;
  toolArgs?: Record<string, unknown>;
  toolResult?: unknown;
  cost: string;
}

export interface AgentRunResult {
  finalAnswer: string;
  steps: AgentStep[];
  totalCost: Money;
  iterations: number;
  haltedAtMax: boolean;
}

export interface OrchestratorOptions {
  llm: LLMProvider;
  tools: Record<string, Tool>;
  maxIterations?: number;
}

export class Orchestrator {
  private readonly llm: LLMProvider;
  private readonly tools: Record<string, Tool>;
  private readonly maxIterations: number;

  constructor(opts: OrchestratorOptions) {
    this.llm = opts.llm;
    this.tools = opts.tools;
    this.maxIterations = opts.maxIterations ?? 5;
  }

  async run(goal: string): Promise<AgentRunResult> {
    const steps: AgentStep[] = [];
    let totalCost: Money = ZERO;
    let haltedAtMax = false;
    let finalAnswer = '';

    for (let i = 0; i < this.maxIterations; i++) {
      const toolNames = Object.keys(this.tools);
      const result: LLMResult = await this.llm.complete(
        `Goal: ${goal}\nStep ${i + 1}. Available tools: ${toolNames.join(', ')}`,
        { tools: toolNames },
      );
      totalCost = totalCost.plus(result.cost);

      if (result.toolCall) {
        const tool = this.tools[result.toolCall.name];
        if (!tool) {
          steps.push({
            iteration: i + 1,
            thought: result.content,
            toolName: result.toolCall.name,
            toolArgs: result.toolCall.arguments,
            toolResult: { error: `unknown tool: ${result.toolCall.name}` },
            cost: result.cost.toString(),
          });
          continue;
        }
        const parsed = tool.schema.safeParse(result.toolCall.arguments);
        if (!parsed.success) {
          steps.push({
            iteration: i + 1,
            thought: result.content,
            toolName: tool.name,
            toolArgs: result.toolCall.arguments,
            toolResult: { error: 'invalid arguments', issues: parsed.error.issues },
            cost: result.cost.toString(),
          });
          continue;
        }
        const toolResult = await tool.execute(parsed.data);
        steps.push({
          iteration: i + 1,
          thought: result.content,
          toolName: tool.name,
          toolArgs: parsed.data,
          toolResult,
          cost: result.cost.toString(),
        });
        continue;
      }

      finalAnswer = result.content;
      steps.push({
        iteration: i + 1,
        thought: result.content,
        cost: result.cost.toString(),
      });
      return {
        finalAnswer,
        steps,
        totalCost,
        iterations: i + 1,
        haltedAtMax: false,
      };
    }

    haltedAtMax = true;
    return {
      finalAnswer: finalAnswer || '(halted at max iterations)',
      steps,
      totalCost,
      iterations: this.maxIterations,
      haltedAtMax,
    };
  }
}
