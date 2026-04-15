import { describe, expect, it } from 'vitest';
import Decimal from 'decimal.js';
import { BudgetExceededError, formatUSD, money, parseMoney, sum, ZERO } from '../src/money.js';

describe('money helpers', () => {
  it('money() returns a Decimal instance — never a JS number', () => {
    const m = money('10.00');
    expect(m).toBeInstanceOf(Decimal);
    expect(typeof m).not.toBe('number');
  });

  it('sum() aggregates Decimals with exact precision (0.1 + 0.2 == 0.3)', () => {
    const total = sum([money('0.1'), money('0.2')]);
    expect(total.toString()).toBe('0.3');
    expect(total.equals(new Decimal('0.3'))).toBe(true);
  });

  it('parseMoney rejects non-numeric strings', () => {
    expect(() => parseMoney('abc')).toThrow();
    expect(() => parseMoney('1.2.3')).toThrow();
  });

  it('formatUSD formats to 2 decimal places', () => {
    expect(formatUSD(money('1'))).toBe('$1.00');
    expect(formatUSD(money('1234.5'))).toBe('$1234.50');
  });

  it('ZERO is Decimal(0)', () => {
    expect(ZERO).toBeInstanceOf(Decimal);
    expect(ZERO.toString()).toBe('0');
  });

  it('BudgetExceededError carries budget + attempted values', () => {
    const err = new BudgetExceededError(money('100'), money('150'));
    expect(err.name).toBe('BudgetExceededError');
    expect(err.message).toContain('$150.00');
    expect(err.message).toContain('$100.00');
  });
});
