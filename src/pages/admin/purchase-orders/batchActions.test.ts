import { describe, it, expect } from 'vitest';
import {
  isBatchReceivableStatus,
  isBatchReceivable,
  isBatchOrderable,
  poOrderSkipReason,
  poReceiveSkipReason,
  poPaymentDocLine,
  isBatchPayable,
  poBatchPaymentPlan,
  canSubmitBatchPayment,
} from './batchActions';

describe('isBatchReceivableStatus', () => {
  it('接受 draft/ordered/partial_received', () => {
    expect(isBatchReceivableStatus('draft')).toBe(true);
    expect(isBatchReceivableStatus('ordered')).toBe(true);
    expect(isBatchReceivableStatus('partial_received')).toBe(true);
  });
  it('拒絕 cancelled/received/其他', () => {
    expect(isBatchReceivableStatus('cancelled')).toBe(false);
    expect(isBatchReceivableStatus('received')).toBe(false);
    expect(isBatchReceivableStatus('foo')).toBe(false);
  });
});

describe('isBatchReceivable', () => {
  it('purchase_return 不可收貨', () => {
    expect(isBatchReceivable({ status: 'draft', purpose: 'purchase_return' })).toBe(false);
  });
  it('一般草稿可收貨', () => {
    expect(isBatchReceivable({ status: 'draft', purpose: 'general' })).toBe(true);
  });
});

describe('isBatchOrderable', () => {
  it('僅 draft 可下單', () => {
    expect(isBatchOrderable({ status: 'draft' })).toBe(true);
    expect(isBatchOrderable({ status: 'ordered' })).toBe(false);
  });
});

describe('poOrderSkipReason', () => {
  it('cancelled → cancelled', () => expect(poOrderSkipReason({ status: 'cancelled' })).toBe('cancelled'));
  it('received → received', () => expect(poOrderSkipReason({ status: 'received' })).toBe('received'));
  it('purchase_return → purchase_return', () => expect(poOrderSkipReason({ status: 'draft', purpose: 'purchase_return' })).toBe('purchase_return'));
  it('draft 一般 → null', () => expect(poOrderSkipReason({ status: 'draft', purpose: 'general' })).toBeNull());
});

describe('poReceiveSkipReason', () => {
  it('已收貨完畢', () => expect(poReceiveSkipReason({ quantity: 5, received_quantity: 5 })).toBe('already_received'));
  it('部分收貨', () => expect(poReceiveSkipReason({ quantity: 5, received_quantity: 2 })).toBe('partial_received'));
  it('serial 追蹤', () => expect(poReceiveSkipReason({ quantity: 5, received_quantity: 0, tracking_mode: 'serial' })).toBe('tracked_serial'));
  it('batch 追蹤', () => expect(poReceiveSkipReason({ quantity: 5, received_quantity: 0, tracking_mode: 'batch' })).toBe('tracked_batch'));
  it('數量為 0', () => expect(poReceiveSkipReason({ quantity: 0, received_quantity: 0 })).toBe('zero_quantity'));
  it('正常 → null', () => expect(poReceiveSkipReason({ quantity: 5, received_quantity: 0, tracking_mode: 'none' })).toBeNull());
});

describe('poPaymentDocLine', () => {
  it('已付清回 null', () => {
    const order = { id: 'o1', supplier_order_number: 'PO1', total_amount: 100 };
    expect(poPaymentDocLine(order, 100)).toBeNull();
  });
  it('未付回 doc line', () => {
    const order = { id: 'o1', supplier_order_number: 'PO1', total_amount: 100 };
    const line = poPaymentDocLine(order, 30);
    expect(line).not.toBeNull();
    expect(line!.unpaid).toBe(70);
    expect(line!.amountApplied).toBe(-70);
  });
});

describe('poBatchPaymentPlan', () => {
  it('混供應商 → otherSuppliers 非空', () => {
    const orders = [
      { id: 'o1', supplier_id: 's1', supplier: { name: 'A' }, supplier_order_number: 'PO1', total_amount: 100 },
      { id: 'o2', supplier_id: 's2', supplier: { name: 'B' }, supplier_order_number: 'PO2', total_amount: 50 },
    ] as any;
    const plan = poBatchPaymentPlan(orders, { o1: 0, o2: 0 });
    expect(plan.otherSuppliers).toContain('B');
    expect(canSubmitBatchPayment(plan)).toBe(false);
  });
  it('同供應商可送出', () => {
    const orders = [
      { id: 'o1', supplier_id: 's1', supplier: { name: 'A' }, supplier_order_number: 'PO1', total_amount: 100 },
      { id: 'o2', supplier_id: 's1', supplier: { name: 'A' }, supplier_order_number: 'PO2', total_amount: 50 },
    ] as any;
    const plan = poBatchPaymentPlan(orders, { o1: 0, o2: 0 });
    expect(plan.otherSuppliers).toHaveLength(0);
    expect(canSubmitBatchPayment(plan)).toBe(true);
  });
});