import type { PurchaseOrderItem } from '../types';

export interface ByStoreRow {
  store: string;
  item: PurchaseOrderItem;
  quantity: number;
  received: number;
  /** 該列所屬店家的來源訂單 id 清單 */
  sourceOrderIds: string[];
}

export function buildByStoreRows(
  items: PurchaseOrderItem[],
  sourceOrderStoreMap: Record<string, string>,
): ByStoreRow[] {
  const rows: ByStoreRow[] = [];
  for (const item of items) {
    const sources = item.source_order_ids || [];
    if (sources.length === 0) {
      rows.push({ store: '無來源訂單', item, quantity: item.quantity, received: item.received_quantity, sourceOrderIds: [] });
      continue;
    }
    // 各店家數量（同店家多張來源訂單合併加總）
    const storeQty: Record<string, number> = {};
    const storeOrder: string[] = [];
    const sq = item.source_quantities;
    const hasQty = !!sq && sources.some((sid) => sq[sid] != null);
    if (hasQty) {
      for (const sid of sources) {
        const store = sourceOrderStoreMap[sid] || '未指定店家';
        if (!(store in storeQty)) storeOrder.push(store);
        storeQty[store] = (storeQty[store] || 0) + (sq![sid] ?? 0);
      }
    } else {
      // 舊資料無 source_quantities：依不重複店家數平均拆分，餘數給第一個店家
      const seen = new Set<string>();
      for (const sid of sources) {
        const store = sourceOrderStoreMap[sid] || '未指定店家';
        if (seen.has(store)) continue;
        seen.add(store);
        storeOrder.push(store);
      }
      const n = storeOrder.length || 1;
      const base = Math.floor(item.quantity / n);
      let rem = item.quantity - base * n;
      for (const store of storeOrder) {
        storeQty[store] = base + (rem > 0 ? 1 : 0);
        if (rem > 0) rem -= 1;
      }
    }
    // 已收依數量占比拆分（餘數補給第一個店家）
    const total = Object.values(storeQty).reduce((a, b) => a + b, 0);
    const receivedByStore: Record<string, number> = {};
    if (total > 0 && item.received_quantity > 0) {
      let allocated = 0;
      for (const store of storeOrder) {
        const q = storeQty[store] || 0;
        const r = Math.floor((item.received_quantity * q) / total);
        receivedByStore[store] = r;
        allocated += r;
      }
      let remR = item.received_quantity - allocated;
      for (const store of storeOrder) {
        if (remR <= 0) break;
        receivedByStore[store] += 1;
        remR -= 1;
      }
    } else {
      for (const store of storeOrder) receivedByStore[store] = 0;
      if (storeOrder.length > 0) receivedByStore[storeOrder[0]] = item.received_quantity;
    }
    for (const store of storeOrder) {
      // 該店家所屬的來源訂單 id（依 sourceOrderStoreMap 歸屬）
      const storeSourceIds = sources.filter((sid) => (sourceOrderStoreMap[sid] || '未指定店家') === store);
      rows.push({
        store,
        item,
        quantity: storeQty[store] || 0,
        received: receivedByStore[store] || 0,
        sourceOrderIds: storeSourceIds,
      });
    }
    // 庫存虛擬行：PO 品項數量高於所有來源訂單已採購總和時，差額歸屬「庫存」
    const sourceQtyTotal = Object.values(storeQty).reduce((a, b) => a + b, 0);
    const inventoryQty = Math.max(0, item.quantity - sourceQtyTotal);
    if (inventoryQty > 0) {
      rows.push({
        store: '庫存',
        item,
        quantity: inventoryQty,
        received: 0,
        sourceOrderIds: [],
      });
    }
  }
  return rows;
}