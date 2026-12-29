import type { ImportItemRow, ImportDateIssue } from '@/utils/docImport';
import { formatCurrency } from '@/lib/formatters';
import { DATE_ISSUE_LABELS, EDITABLE_DATE_FIELDS, parseIsoLocal } from '@/utils/docImport';
export { DATE_ISSUE_LABELS, EDITABLE_DATE_FIELDS, parseIsoLocal };

export const DATE_OVERRIDE_KEY: Record<ImportDateIssue['field'], 'orderDate' | 'expectedDate' | 'shippedDate'> = {
  order_date: 'orderDate',
  expected_date: 'expectedDate',
  shipped_date: 'shippedDate',
};

export const STATUS_OPTIONS = [
  { value: 'draft', label: '草稿（draft）' },
  { value: 'ordered', label: '已下單（ordered）' },
  { value: 'cancelled', label: '已取消（cancelled）' },
];

export const PURPOSE_OPTIONS = [
  { value: 'general', label: '一般進貨' },
  { value: 'repair_parts', label: '維修叫料' },
];

export const STATUS_LABELS: Record<string, string> = {
  draft: '草稿',
  ordered: '已下單',
  cancelled: '已取消',
};

export function toNumberOrUndef(value: string): number | undefined {
  if (value.trim() === '') return undefined;
  const n = Number(value);
  return Number.isFinite(n) ? n : undefined;
}

export function toIntOrUndef(value: string): number | undefined {
  const n = toNumberOrUndef(value);
  return n === undefined ? undefined : Math.trunc(n);
}

export function itemAmount(item: ImportItemRow): number {
  return (item.quantity || 0) * (item.unit_cost || 0);
}

export function groupAmount(items: ImportItemRow[]): number {
  return items.reduce((sum, it) => sum + itemAmount(it), 0);
}

export function itemLabel(item: ImportItemRow): string {
  return item.vendor_product_id?.trim() || item.sku?.trim() || item.name?.trim() || '（未命名品項）';
}

export function itemErrors(item: ImportItemRow, rowIndex: number): string[] {
  const errs: string[] = [];
  const label = item.vendor_product_id?.trim() || item.vendor_product_name?.trim() || item.sku?.trim() || item.name?.trim();
  if (!label) errs.push(`第 ${rowIndex + 1} 個品項未填 SKU／品名／廠商料號／廠商品名，無法對應商品`);
  const qty = item.quantity;
  if (qty === undefined || qty === null || !Number.isFinite(qty)) {
    errs.push(`「${label ?? rowIndex + 1}」缺少數量`);
  } else if (!Number.isInteger(qty)) {
    errs.push(`「${label ?? rowIndex + 1}」數量 ${qty} 必須是整數`);
  } else if (qty <= 0) {
    errs.push(`「${label ?? rowIndex + 1}」數量必須大於 0`);
  }
  const cost = item.unit_cost;
  if (cost !== undefined && cost !== null && (!Number.isFinite(cost) || cost < 0)) {
    errs.push(`「${label ?? rowIndex + 1}」單價不可為負數`);
  }
  return errs;
}

export type MappingCodeStat = { total: number; primaryCount: number };

export const MATCH_VIA_LABEL: Record<string, string> = {
  manual: '手動指定',
  mapping: '供應商對照',
  variant_sku: '變體 SKU',
  product_code_or_name: '產品代碼／名稱',
  variant_name: '變體名稱',
  product_name: '產品名稱',
};

export function ambiguousCodesOf(
  items: ImportItemRow[],
  stats: Map<string, MappingCodeStat>,
): string[] {
  const hits = new Set<string>();
  for (const it of items) {
    const code = it.vendor_product_id?.trim();
    if (!code) continue;
    const stat = stats.get(code);
    if (stat && stat.total > 1 && stat.primaryCount === 0) hits.add(code);
  }
  return Array.from(hits);
}