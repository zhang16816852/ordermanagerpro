/**
 * 維修單品項顯示輔助：統一「零件/服務」判定與品項名稱顯示慣例。
 * 名稱慣例（全站統一）：有變體時只顯示變體名，無變體才回退產品名。
 */

export function isRepairPart(item: any): boolean {
  if (!item) return false;
  if (item.item_type === 'part') return true;
  if (item.item_type === 'service') return false;
  // 舊資料可能缺少 item_type，以 product/variant/repair_part 連結推斷
  return !!(
    item.product_id ||
    item.variant_id ||
    item.repair_part?.repair_part_variants?.length
  );
}

export function repairItemName(item: any): string {
  if (!item) return '未命名項目';
  const isPart = isRepairPart(item);
  if (isPart) {
    return (
      item.part_name ||
      item.variant?.name ||
      item.product?.name ||
      item.service_name ||
      '未命名項目'
    );
  }
  return item.service_name || item.part_name || '未命名項目';
}