import { describe, it, expect } from 'vitest';
import { buildImportMatchIndex, resolveImportItem, toManualTarget } from './importMatchPreview';

describe('buildImportMatchIndex + resolveImportItem', () => {
  const products = [
    { id: 'p1', name: '產品A', code: 'PA', variants: [{ id: 'v1', name: '變體1', sku: 'SKU1' }] },
  ] as any;

  it('SKU 命中 → variant_sku', () => {
    const index = buildImportMatchIndex([], products);
    const r = resolveImportItem({ vendor_product_id: 'X', name: 'X', sku: 'SKU1' } as any, index);
    expect(r?.via).toBe('variant_sku');
    expect(r?.variantId).toBe('v1');
  });

  it('品名命中 → product_name', () => {
    const index = buildImportMatchIndex([], products);
    const r = resolveImportItem({ vendor_product_id: 'X', name: '產品A' } as any, index);
    expect(r?.via).toBe('product_name');
    expect(r?.productId).toBe('p1');
  });

  it('完全無匹配 → unmatched', () => {
    const index = buildImportMatchIndex([], products);
    const r = resolveImportItem({ vendor_product_id: 'X', name: '不存在', sku: 'NOPE' } as any, index);
    expect(r?.status).toBe('unmatched');
  });

  it('index 為 null → null', () => {
    const r = resolveImportItem({ vendor_product_id: 'X', name: 'X' } as any, null);
    expect(r).toBeNull();
  });

  it('mapping 命中 → mapping', () => {
    const mappings = [
      { vendor_product_id: 'V1', internal_product_id: 'p1', internal_variant_id: 'v1', internal_label: '產品A-變體1', is_primary: true },
    ] as any;
    const index = buildImportMatchIndex(mappings, products);
    const r = resolveImportItem({ vendor_product_id: 'V1', name: 'X' } as any, index);
    expect(r?.via).toBe('mapping');
    expect(r?.variantId).toBe('v1');
  });

  it('mapping 多筆無 primary → ambiguous', () => {
    const mappings = [
      { vendor_product_id: 'V1', internal_product_id: 'p1', internal_variant_id: 'v1', is_primary: false },
      { vendor_product_id: 'V1', internal_product_id: 'p1', internal_variant_id: null, is_primary: false },
    ] as any;
    const index = buildImportMatchIndex(mappings, products);
    const r = resolveImportItem({ vendor_product_id: 'V1', name: 'X' } as any, index);
    expect(r?.ambiguous).toBe(true);
    expect(r?.candidateCount).toBe(2);
  });

  it('手動指定 → manual', () => {
    const target = toManualTarget('p1', 'v1', '產品A-變體1');
    const manualByCode = new Map([['V1', target]]);
    const index = buildImportMatchIndex([], products, manualByCode);
    const r = resolveImportItem({ vendor_product_id: 'V1', name: 'X' } as any, index);
    expect(r?.via).toBe('manual');
  });
});