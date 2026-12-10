import { describe, it, expect } from 'vitest';
import { resolveUnitCost, computeProfitLine, sumProfit, formatMarginRate } from './grossProfit';

describe('resolveUnitCost', () => {
  const lookup = () => undefined;

  it('snapshot > 0 優先', () => {
    const r = resolveUnitCost({ quantity: 1, unitPrice: 100, snapshotCost: 50 }, lookup);
    expect(r).toEqual({ cost: 50, source: 'snapshot' });
  });

  it('snapshot 為 0/NaN/null 時 fallback lookup', () => {
    const lookupHit = () => ({ cost: 30, source: 'mapping' as const });
    expect(resolveUnitCost({ quantity: 1, unitPrice: 100, snapshotCost: 0 }, lookupHit)).toEqual({ cost: 30, source: 'mapping' });
    expect(resolveUnitCost({ quantity: 1, unitPrice: 100, snapshotCost: null }, lookupHit)).toEqual({ cost: 30, source: 'mapping' });
  });

  it('都取不到回 null', () => {
    expect(resolveUnitCost({ quantity: 1, unitPrice: 100, snapshotCost: null }, lookup)).toEqual({ cost: null, source: null });
  });
});

describe('computeProfitLine', () => {
  it('計算 revenue/cost/profit/margin', () => {
    const line = computeProfitLine({ quantity: 2, unitPrice: 100, snapshotCost: 40 }, () => undefined);
    expect(line.revenue).toBe(200);
    expect(line.cost).toBe(40);
    expect(line.costAmount).toBe(80);
    expect(line.profit).toBe(120);
    expect(line.marginRate).toBeCloseTo(0.6);
    expect(line.costKnown).toBe(true);
  });

  it('成本未知時 profit/margin 為 null', () => {
    const line = computeProfitLine({ quantity: 2, unitPrice: 100 }, () => undefined);
    expect(line.cost).toBeNull();
    expect(line.profit).toBeNull();
    expect(line.marginRate).toBeNull();
    expect(line.costKnown).toBe(false);
    expect(line.costAmount).toBe(0);
  });

  it('revenue 為 0 時 marginRate 為 0（非 null）', () => {
    const line = computeProfitLine({ quantity: 0, unitPrice: 100, snapshotCost: 40 }, () => undefined);
    expect(line.marginRate).toBe(0);
  });
});

describe('sumProfit', () => {
  it('彙總多列 + 運費', () => {
    const lines = [
      computeProfitLine({ quantity: 2, unitPrice: 100, snapshotCost: 40 }, () => undefined),
      computeProfitLine({ quantity: 1, unitPrice: 50 }, () => undefined),
    ];
    const s = sumProfit(lines, 10, 5);
    expect(s.revenue).toBe(200 + 50 + 10);
    expect(s.costAmount).toBe(80 + 5);
    expect(s.unknownCount).toBe(1);
    expect(s.unknownRevenue).toBe(50);
    expect(s.complete).toBe(false);
    // 有成本列 profit=120, 未知成本列 profit=0, 運費 profit=5 → 125
    expect(s.profit).toBe(125);
  });

  it('全部有成本時 complete=true', () => {
    const lines = [computeProfitLine({ quantity: 1, unitPrice: 100, snapshotCost: 40 }, () => undefined)];
    const s = sumProfit(lines);
    expect(s.complete).toBe(true);
    expect(s.marginRate).toBeCloseTo(0.6);
  });
});

describe('formatMarginRate', () => {
  it('null → —', () => expect(formatMarginRate(null)).toBe('—'));
  it('0.123 → 12.3%', () => expect(formatMarginRate(0.123)).toBe('12.3%'));
  it('NaN → —', () => expect(formatMarginRate(NaN)).toBe('—'));
});