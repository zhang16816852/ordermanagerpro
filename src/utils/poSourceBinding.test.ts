import { describe, it, expect } from 'vitest';
import { resolveItemUnitCost, mergeItemsForExistingPO, toCreatePayloadItems } from './poSourceBinding';

describe('resolveItemUnitCost', () => {
  it('mapping 命中且有 vendor_unit_cost → 用 mapping 成本', () => {
    const mappings = [{ internal_product_id: 'p1', internal_variant_id: 'v1', vendor_unit_cost: 50 }] as any;
    expect(resolveItemUnitCost('p1', 'v1', 99, mappings)).toBe(50);
  });
  it('mapping 命中但 vendor_unit_cost null → fallback', () => {
    const mappings = [{ internal_product_id: 'p1', internal_variant_id: 'v1', vendor_unit_cost: null }] as any;
    expect(resolveItemUnitCost('p1', 'v1', 99, mappings)).toBe(99);
  });
  it('無 mapping → fallback', () => {
    expect(resolveItemUnitCost('p1', 'v1', 99, [])).toBe(99);
  });
  it('variantId null 匹配 internal_variant_id null', () => {
    const mappings = [{ internal_product_id: 'p1', internal_variant_id: null, vendor_unit_cost: 40 }] as any;
    expect(resolveItemUnitCost('p1', null, 99, mappings)).toBe(40);
  });
});

describe('mergeItemsForExistingPO', () => {
  it('既有品項 + 新品項同 key → 數量相加、source 聯集', () => {
    const existing = [{ id: 'e1', product_id: 'p1', variant_id: 'v1', quantity: 5, unit_cost: 10, source_order_ids: ['o1'], source_quantities: { o1: 5 } }] as any;
    const newItems = [{ productId: 'p1', variantId: 'v1', quantity: 3, unitCost: 12, sourceOrderIds: ['o2'], sourceQuantities: { o2: 3 } }];
    const r = mergeItemsForExistingPO(existing, newItems);
    expect(r).toHaveLength(1);
    expect(r[0].quantity).toBe(8);
    expect(r[0].source_order_ids).toContain('o1');
    expect(r[0].source_order_ids).toContain('o2');
    expect(r[0].source_quantities).toEqual({ o1: 5, o2: 3 });
    // unit_cost 既有 >0 保留（新 >0 不覆寫）
    expect(r[0].unit_cost).toBe(10);
  });
  it('新 item unitCost>0 且既有<=0 → 採用新成本', () => {
    const existing = [{ id: 'e1', product_id: 'p1', variant_id: 'v1', quantity: 5, unit_cost: 0 }] as any;
    const newItems = [{ productId: 'p1', variantId: 'v1', quantity: 3, unitCost: 12 }];
    const r = mergeItemsForExistingPO(existing, newItems);
    expect(r[0].unit_cost).toBe(12);
  });
  it('新品項不同 key → 新列 id=null', () => {
    const existing = [{ id: 'e1', product_id: 'p1', variant_id: 'v1', quantity: 5, unit_cost: 10 }] as any;
    const newItems = [{ productId: 'p2', variantId: null, quantity: 2, unitCost: 20 }];
    const r = mergeItemsForExistingPO(existing, newItems);
    expect(r).toHaveLength(2);
    const newItem = r.find((x) => x.product_id === 'p2');
    expect(newItem?.id).toBeNull();
  });
});

describe('toCreatePayloadItems', () => {
  it('轉換為 create payload', () => {
    const items = [{ productId: 'p1', variantId: 'v1', quantity: 2, unitCost: 10, sourceOrderIds: ['o1'], sourceQuantities: { o1: 2 } }];
    const r = toCreatePayloadItems(items);
    expect(r[0].product_id).toBe('p1');
    expect(r[0].source_order_ids).toEqual(['o1']);
    expect(r[0].source_quantities).toEqual({ o1: 2 });
  });
  it('空 source → null', () => {
    const items = [{ productId: 'p1', variantId: null, quantity: 2, unitCost: 10 }];
    const r = toCreatePayloadItems(items);
    expect(r[0].source_order_ids).toBeNull();
    expect(r[0].source_quantities).toBeNull();
  });
});