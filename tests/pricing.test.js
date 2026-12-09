import { describe, it, expect } from 'vitest';
import { calculatePricing } from '../src/engines/pricing.js';
import { validatePricingInput, validateExpense } from '../src/core/validation.js';

const base = { hoursPerJob: 2, hourlyRate: 30, jobsPerMonth: 10, targetMarginPct: 20, chosenPrice: '', expenses: [] };

describe('pricing engine — formulas', () => {
  it('time value only: price = time value ÷ (1 − margin)', () => {
    const r = calculatePricing(base);
    expect(r.timeValue).toBe(60); expect(r.expensesPerJob).toBe(0); expect(r.baseCost).toBe(60);
    expect(r.proposedPrice).toBe(75);          // 60 / 0.8
    expect(r.netReturnPerJob).toBe(75);        // no cash expenses
    expect(r.effectiveHourly).toBe(37.5); expect(r.monthlyNet).toBe(750);
  });
  it('adds per-job costs and spreads monthly costs over jobs per month', () => {
    const r = calculatePricing({ ...base, expenses: [{ kind: 'per-job', amount: 10 }, { kind: 'per-job', amount: 5.5 }, { kind: 'monthly', amount: 50 }] });
    expect(r.directCosts).toBe(15.5); expect(r.overheadPerJob).toBe(5); expect(r.expensesPerJob).toBe(20.5);
    expect(r.baseCost).toBe(80.5);
    expect(r.proposedPrice).toBe(100.63);      // 80.5 / 0.8 = 100.625 → round half up in sen
    expect(r.netReturnPerJob).toBe(80.13);     // 100.63 − 20.5
    expect(r.breakEvenPrice).toBe(20.5);
  });
  it('zero margin gives price = base cost', () => expect(calculatePricing({ ...base, targetMarginPct: 0 }).proposedPrice).toBe(60));
  it('zero hourly rate: price covers expenses only', () => {
    const r = calculatePricing({ ...base, hourlyRate: 0, expenses: [{ kind: 'per-job', amount: 8 }], targetMarginPct: 0 });
    expect(r.proposedPrice).toBe(8); expect(r.netReturnPerJob).toBe(0);
  });
  it('avoids floating-point drift (0.1 + 0.2 style sums)', () => {
    const r = calculatePricing({ ...base, hoursPerJob: 1, hourlyRate: 0, targetMarginPct: 0, expenses: [{ kind: 'per-job', amount: 0.1 }, { kind: 'per-job', amount: 0.2 }] });
    expect(r.directCosts).toBe(0.3); expect(r.proposedPrice).toBe(0.3);
  });
  it('a chosen price overrides the proposal and drives net return', () => {
    const r = calculatePricing({ ...base, chosenPrice: 100, expenses: [{ kind: 'per-job', amount: 10 }] });
    expect(r.usingChosenPrice).toBe(true); expect(r.finalPrice).toBe(100); expect(r.netReturnPerJob).toBe(90);
    expect(r.warnings).toEqual([]);
  });
  it('warns when price is below time value or below expenses (loss)', () => {
    const exp = [{ kind: 'per-job', amount: 20 }];
    expect(calculatePricing({ ...base, chosenPrice: 50, expenses: exp }).warnings).toEqual(['belowTimeValue']);
    const loss = calculatePricing({ ...base, chosenPrice: 10, expenses: exp });
    expect(loss.warnings).toEqual(['belowExpenses']); expect(loss.netReturnPerJob).toBe(-10);
  });
  it('returns transparent steps whose last values match the summary', () => {
    const r = calculatePricing({ ...base, expenses: [{ kind: 'monthly', amount: 100 }] });
    const by = Object.fromEntries(r.steps.map((s) => [s.key, s]));
    expect(by.timeValue.params).toEqual({ hours: 2, rate: 30 });
    expect(by.overhead.value).toBe(10); expect(by.proposed.value).toBe(r.proposedPrice); expect(by.monthly.value).toBe(r.monthlyNet);
  });
  it('handles a single job a month (full overhead on one job)', () => {
    expect(calculatePricing({ ...base, jobsPerMonth: 1, expenses: [{ kind: 'monthly', amount: 40 }] }).overheadPerJob).toBe(40);
  });
});

describe('pricing validation', () => {
  const ok = { hoursPerJob: '2', hourlyRate: '30', jobsPerMonth: '10', targetMarginPct: '20', chosenPrice: '' };
  it('accepts valid input and optional chosen price', () => { const r = validatePricingInput(ok); expect(r.ok).toBe(true); expect(r.value.hoursPerJob).toBe(2); expect(r.value.chosenPrice).toBe(''); });
  it('rejects zero/negative hours, negative rate, jobs < 1, margin out of 0–90', () => {
    expect(validatePricingInput({ ...ok, hoursPerJob: '0' }).errors.hoursPerJob).toBe('range');
    expect(validatePricingInput({ ...ok, hourlyRate: '-1' }).errors.hourlyRate).toBe('range');
    expect(validatePricingInput({ ...ok, jobsPerMonth: '0' }).errors.jobsPerMonth).toBe('range');
    expect(validatePricingInput({ ...ok, targetMarginPct: '95' }).errors.targetMarginPct).toBe('range');
    expect(validatePricingInput({ ...ok, targetMarginPct: '-5' }).errors.targetMarginPct).toBe('range');
  });
  it('requires numbers, rejects text', () => {
    expect(validatePricingInput({ ...ok, hourlyRate: '' }).errors.hourlyRate).toBe('required');
    expect(validatePricingInput({ ...ok, hourlyRate: 'abc' }).errors.hourlyRate).toBe('range');
    expect(validatePricingInput({ ...ok, chosenPrice: '-3' }).errors.chosenPrice).toBe('range');
  });
  it('validates expenses', () => {
    expect(validateExpense({ name: 'Canva', amount: '55.5', kind: 'monthly' }).ok).toBe(true);
    expect(validateExpense({ name: '', amount: '1', kind: 'monthly' }).errors.name).toBe('required');
    expect(validateExpense({ name: 'x', amount: '-1', kind: 'monthly' }).errors.amount).toBe('range');
    expect(validateExpense({ name: 'x', amount: '1', kind: 'weekly' }).errors.kind).toBe('required');
  });
});

import { rmFmt } from '../src/modules/pricing/index.js';
describe('money formatting', () => {
  it('formats RM with 2 dp and puts the minus sign before RM', () => {
    expect(rmFmt(75)).toBe('RM75.00'); expect(rmFmt(-1)).toBe('-RM1.00'); expect(rmFmt(1234.5)).toMatch(/^RM1.?234[.,]50$/);
  });
});
