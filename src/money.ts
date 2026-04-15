import Decimal from 'decimal.js';

Decimal.set({ precision: 28, rounding: Decimal.ROUND_HALF_EVEN });

export type Money = Decimal;

export const ZERO: Money = new Decimal(0);

export function money(value: Decimal.Value): Money {
  return new Decimal(value);
}

export function sum(values: readonly Money[]): Money {
  return values.reduce<Money>((acc, v) => acc.plus(v), ZERO);
}

export function formatUSD(value: Money): string {
  return `$${value.toFixed(2)}`;
}

export function parseMoney(raw: string): Money {
  if (!/^\d+(\.\d+)?$/.test(raw)) {
    throw new Error(`invalid money value: ${raw}`);
  }
  return new Decimal(raw);
}

export class BudgetExceededError extends Error {
  constructor(budget: Money, attempted: Money) {
    super(`spend ${formatUSD(attempted)} exceeds budget ${formatUSD(budget)}`);
    this.name = 'BudgetExceededError';
  }
}

export { Decimal };
