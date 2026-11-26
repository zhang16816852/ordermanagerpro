import { useCallback, useMemo } from 'react';
import { Order, OrderItem } from '@/types/order';
import { AggregatedItem } from './components/AggregateTableView';
import { getDisplayProductName, getOrderShipmentStatus, getOrderTotal, isReturnLine, isDefectiveLine, isRepairLine } from './orderListUtils';
import type { AggregateFilterMode, AggregateSelectionItem, OrderViewMode } from './orderListTypes';
import { useDocumentProfit, type DocProfitInputItem } from '@/hooks/useDocumentProfit';
import { useRepStoreAssignments } from '@/hooks/useRepStoreAssignments';
import { useBusinessProfitCalculator, type BusinessProfitLineInput } from '@/hooks/useBusinessProfit';
import { sumProfit, type ProfitLine, type ProfitSummary } from '@/utils/grossProfit';
import { getPoBindStatus, type PoBindStatus } from '@/utils/poBindStatus';

export type BusinessFilter = 'all' | 'with' | 'without';

export interface OrderProfitView {
  summary: ProfitSummary | null;
  /** business=有業務門市（顯示業務利潤／估佣）；gross=無業務門市（顯示毛利／毛利率） */
  mode: 'business' | 'gross';
  commission: number | null;
  repName: string | null;
}

export interface PoProductStats {
  orderedQty: number;
  receivedQty: number;
  inTransitQty: number;
}

export interface UseOrderListDerivedParams {
  orders: Order[];
  viewMode: OrderViewMode;
  search: string;
  dateFrom: string;
  dateTo: string;
  poFilter: 'all' | 'has_po' | 'no_po';
  businessFilter: BusinessFilter;
  poLinkMap: Map<string, { poCount: number; poIds: string[] }>;
  sortField: string;
  sortDirection: 'asc' | 'desc';
  getPendingQuantity: (item: OrderItem) => number;
  purchasedByOrderKey: Map<string, number>;
  poOverByOrderKey: Set<string>;
  poProductStats: Map<string, PoProductStats>;
  aggStatus: AggregateFilterMode;
  selectedOrderIds: Set<string>;
  selectedItems: Map<string, any>;
  selectedAggregateItems: Map<string, AggregateSelectionItem>;
  isRep: boolean;
  computeRepOrder: (items: { productId: string; variantId?: string | null; unitPrice: number; quantity: number; lineType?: string }[]) => {
    totalProfit: number;
    totalCommission: number;
  };
  itemStatusLabels: Record<string, { label: string; className: string }>;
}

export interface UseOrderListDerivedResult {
  itemMatchesSearch: (item: OrderItem) => boolean | undefined;
  matchesSearch: (order: Order) => boolean;
  filteredOrders: Order[];
  sortedOrders: Order[];
  allPendingItems: any[];
  allCancelledItems: any[];
  aggregatedItems: AggregatedItem[];
  commissionByOrder: Map<string, { totalProfit: number; totalCommission: number }> | undefined;
  profitByOrderId: Map<string, OrderProfitView>;
  /** 門市是否為某業務負責（rep_store_assignments） */
  isRepStore: (storeId: string | null | undefined) => boolean;
  orderPoolGroupedItems: Record<string, { storeName: string; items: any[] }>;
  poItemsFromOrders: AggregateSelectionItem[];
  poItemsSource: AggregateSelectionItem[];
  /** 每個訂單品項（key = order_item.id）的採購綁定狀態 */
  poBindByOrderItem: Map<string, { recorded: number; status: PoBindStatus; poIds: string[] }>;
  getOrderShipmentStatus: (items: OrderItem[]) => 'waiting' | 'partial' | 'shipped';
  getItemStatusLabel: (status: string) => { label: string; className: string };
}

export function useOrderListDerived(params: UseOrderListDerivedParams): UseOrderListDerivedResult {
  const {
    orders,
    viewMode,
    search,
    dateFrom,
    dateTo,
    poFilter,
    businessFilter,
    poLinkMap,
    sortField,
    sortDirection,
    getPendingQuantity,
    purchasedByOrderKey,
    poOverByOrderKey,
    poProductStats,
    aggStatus,
    selectedOrderIds,
    selectedItems,
    selectedAggregateItems,
    isRep,
    computeRepOrder,
    itemStatusLabels,
  } = params;

  // 業務佣金換算
  const commissionByOrder = useMemo(() => {
    if (!isRep) return undefined;
    const map = new Map<string, { totalProfit: number; totalCommission: number }>();
    for (const order of orders) {
      map.set(order.id, computeRepOrder(
        order.order_items.map(i => ({
          productId: i.product_id,
          variantId: i.variant_id,
          unitPrice: i.unit_price,
          quantity: i.quantity,
          lineType: i.line_type,
          isRepair: i.is_repair,
        }))
      ));
    }
    return map;
  }, [isRep, orders, computeRepOrder]);

  // 真實成本毛利／業務利潤（單一批量成本查詢後分組，避免每張訂單各打一次）
  const { assignments, isRepStore } = useRepStoreAssignments();
  const { calcForStore } = useBusinessProfitCalculator(assignments.map((a) => a.rep_id));

  const profitInput = useMemo<DocProfitInputItem[]>(() => {
    const rows: DocProfitInputItem[] = [];
    for (const order of orders || []) {
      for (const item of order.order_items || []) {
        const sign = (isReturnLine(item) || isDefectiveLine(item)) ? -1 : 1;
        rows.push({
          key: `${order.id}:${item.id}`,
          productId: item.product_id,
          variantId: item.variant_id ?? null,
          quantity: sign * (item.quantity || 0),
          unitPrice: item.unit_price || 0,
          snapshotCost: item.unit_cost ?? null,
          lineType: item.line_type ?? null,
        });
      }
    }
    return rows;
  }, [orders]);

  const orderProfit = useDocumentProfit(profitInput);

const profitByOrderId = useMemo(() => {
    const linesByOrder = new Map<string, ProfitLine[]>();
    const inputByOrder = new Map<string, BusinessProfitLineInput[]>();
    for (const row of profitInput) {
      const orderId = row.key.slice(0, row.key.lastIndexOf(':'));
      const line = orderProfit.byKey.get(row.key);
      if (line) {
        const list = linesByOrder.get(orderId);
        if (list) list.push(line);
        else linesByOrder.set(orderId, [line]);
      }
      const input = {
        productId: row.productId,
        variantId: row.variantId,
        quantity: row.quantity,
        unitPrice: row.unitPrice,
        snapshotCost: row.snapshotCost,
        lineType: row.lineType,
      };
      const ilist = inputByOrder.get(orderId);
      if (ilist) ilist.push(input);
      else inputByOrder.set(orderId, [input]);
    }

    const out = new Map<string, OrderProfitView>();
    for (const order of orders || []) {
      const lines = linesByOrder.get(order.id);
      if (!lines || lines.length === 0) continue;
      const gross = sumProfit(lines);
      const biz = calcForStore(order.store_id, inputByOrder.get(order.id) ?? [], order.shipping_fee, order.shipping_cost);
      if (biz) {
        const revenue = gross.revenue;
        out.set(order.id, {
          summary: {
            revenue,
            costAmount: revenue - biz.profit,
            knownRevenue: revenue - biz.unknownRevenue,
            profit: biz.profit,
            marginRate: revenue !== 0 ? biz.profit / revenue : null,
            unknownCount: biz.unknownCount,
            unknownRevenue: biz.unknownRevenue,
            complete: biz.unknownCount === 0 && !biz.fullyUnknown,
          },
          mode: 'business',
          commission: biz.commission,
          repName: biz.repName,
        });
      } else {
        out.set(order.id, { summary: gross, mode: 'gross', commission: null, repName: null });
      }
    }
    return out;
  }, [orders, profitInput, orderProfit.byKey, calcForStore]);

  // Filtering Logic (Orders)
  const itemMatchesSearch = useCallback((item: OrderItem) => {
    if (!search) return true;
    const searchLower = search.toLowerCase();
    return (
      item.product?.name?.toLowerCase().includes(searchLower) ||
      item.product?.code?.toLowerCase().includes(searchLower) ||
      item.product_variant?.name?.toLowerCase().includes(searchLower)
    );
  }, [search]);

  const matchesSearch = useCallback((order: Order) => {
    if (!search) return true;
    const searchLower = search.toLowerCase();
    const matchesDirect = (
      order.stores?.name.toLowerCase().includes(searchLower) ||
      order.stores?.code?.toLowerCase().includes(searchLower) ||
      order.id.toLowerCase().includes(searchLower) ||
      (order.code && order.code.toLowerCase().includes(searchLower))
    );
    if (matchesDirect) return true;
    // 同時搜尋訂單內的商品（名稱/代碼/變體值），讓「商品搜尋 → 訂單」跨模式一致
    return (order.order_items || []).some(item => itemMatchesSearch(item));
  }, [search, itemMatchesSearch]);

  const filteredOrders = useMemo(() => {
    return orders?.filter((order) => {
      if (viewMode !== 'orders') return true;
      if (!matchesSearch(order)) return false;
      // 日期範圍篩選
      if (dateFrom) {
        const d = new Date(order.created_at);
        const from = new Date(dateFrom + 'T00:00:00');
        if (d < from) return false;
      }
      if (dateTo) {
        const d = new Date(order.created_at);
        const to = new Date(dateTo + 'T23:59:59');
        if (d > to) return false;
      }
      // 採購狀態篩選
      if (poFilter !== 'all') {
        const hasPO = poLinkMap.has(order.id);
        if (poFilter === 'has_po' && !hasPO) return false;
        if (poFilter === 'no_po' && hasPO) return false;
      }
      // 有業務／無業務篩選（以 rep_store_assignments 判定，非 orders.sales_rep_id）
      if (businessFilter !== 'all') {
        const hasRep = isRepStore(order.store_id);
        if (businessFilter === 'with' && !hasRep) return false;
        if (businessFilter === 'without' && hasRep) return false;
      }
      return true;
    }) || [];
  }, [orders, viewMode, matchesSearch, dateFrom, dateTo, poFilter, poLinkMap, businessFilter, isRepStore]);

  const sortedOrders = useMemo(() => {
    const arr = [...filteredOrders];
    arr.sort((a, b) => {
      let cmp = 0;
      switch (sortField) {
        case 'code':
          cmp = (a.code || a.id).localeCompare(b.code || b.id);
          break;
        case 'store_name':
          cmp = (a.stores?.name || '').localeCompare(b.stores?.name || '');
          break;
        case 'item_count':
          cmp = a.order_items.length - b.order_items.length;
          break;
        case 'total_amount':
          cmp = getOrderTotal(a.order_items, a.shipping_fee) - getOrderTotal(b.order_items, b.shipping_fee);
          break;
        case 'profit':
          cmp = (profitByOrderId.get(a.id)?.summary?.profit ?? 0) - (profitByOrderId.get(b.id)?.summary?.profit ?? 0);
          break;
        default:
          cmp = new Date(a.created_at).getTime() - new Date(b.created_at).getTime();
      }
      return sortDirection === 'asc' ? cmp : -cmp;
    });
    return arr;
  }, [filteredOrders, sortField, sortDirection, profitByOrderId]);

  // Filtering Logic (Items - Flattened)
  const allPendingItems = useMemo(() => {
    if (viewMode !== 'items') return [];
    return orders?.flatMap(order =>
      order.order_items
        .filter(item => getPendingQuantity(item) > 0 && item.status !== 'cancelled' && item.status !== 'discontinued' && item.status !== 'out_of_stock')
        .filter(item => itemMatchesSearch(item))
        .map(item => ({
          ...item,
          orderId: order.id,
          orderCode: order.code,
          orderStatus: order.status,
          orderCreatedAt: order.created_at,
          storeName: order.stores?.name || '',
          storeCode: order.stores?.code || '',
          storeId: order.store_id,
          pendingQuantity: getPendingQuantity(item),
        }))
    ) || [];
  }, [orders, viewMode, getPendingQuantity, itemMatchesSearch]);

  const allCancelledItems = useMemo(() => {
    if (viewMode !== 'items') return [];
    return orders?.flatMap(order =>
      order.order_items
        .filter(item => item.status === 'cancelled' || item.status === 'discontinued' || item.status === 'out_of_stock')
        .filter(item => itemMatchesSearch(item))
        .map(item => ({
          ...item,
          orderId: order.id,
          orderCode: order.code,
          orderStatus: order.status,
          orderCreatedAt: order.created_at,
          storeName: order.stores?.name || '',
          storeCode: order.stores?.code || '',
          storeId: order.store_id,
          pendingQuantity: 0,
        }))
    ) || [];
  }, [orders, viewMode, itemMatchesSearch]);

  // Aggregation logic: group pending items by product_id + variant_id across all stores
  const aggregatedItems = useMemo((): AggregatedItem[] => {
    if (viewMode !== 'aggregate') return [];

    const allItems = orders?.flatMap(order =>
      order.order_items
        .filter(item => !isReturnLine(item) && !isDefectiveLine(item) && !isRepairLine(item) && getPendingQuantity(item) > 0 && item.status !== 'cancelled' && item.status !== 'discontinued' && item.status !== 'out_of_stock')
        .filter(item => itemMatchesSearch(item))
        .map(item => ({
          ...item,
          orderId: order.id,
          storeName: order.stores?.name || '',
          storeCode: order.stores?.code || '',
          storeId: order.store_id,
          pendingQuantity: getPendingQuantity(item),
        }))
    ) || [];

    const grouped = new Map<string, AggregatedItem>();
    for (const item of allItems) {
      const key = `${item.product_id}_${item.variant_id || 'null'}`;
      if (grouped.has(key)) {
        const existing = grouped.get(key)!;
        existing.totalDemand += item.pendingQuantity;
        if (!existing.sourceOrderIds.includes(item.orderId)) {
          existing.sourceOrderIds.push(item.orderId);
        }
        existing.sourceQuantities[item.orderId] = (existing.sourceQuantities[item.orderId] || 0) + item.pendingQuantity;
        const existingStore = existing.storeBreakdown.find(s => s.storeId === item.storeId);
        if (existingStore) {
          existingStore.quantity += item.pendingQuantity;
        } else {
          existing.storeBreakdown.push({
            storeId: item.storeId,
            storeName: item.storeName,
            storeCode: item.storeCode,
            quantity: item.pendingQuantity,
          });
        }
      } else {
        grouped.set(key, {
          productId: item.product_id,
          variantId: item.variant_id || null,
          productName: getDisplayProductName(item.product?.name, item.product_variant?.name),
          variantName: item.product_variant?.name || null,
          sku: item.product?.code || '',
          totalPendingQuantity: 0,
          totalDemand: item.pendingQuantity,
          orderedQty: 0,
          receivedQty: 0,
          inTransitQty: 0,
          outstandingQty: 0,
          sourceOrderIds: [item.orderId],
          sourceQuantities: { [item.orderId]: item.pendingQuantity },
          storeBreakdown: [{
            storeId: item.storeId,
            storeName: item.storeName,
            storeCode: item.storeCode,
            quantity: item.pendingQuantity,
          }],
        });
      }
    }

    for (const agg of grouped.values()) {
      const stats = poProductStats.get(`${agg.productId}_${agg.variantId || 'null'}`) ||
        { orderedQty: 0, receivedQty: 0, inTransitQty: 0 };
      agg.orderedQty = stats.orderedQty;
      agg.receivedQty = stats.receivedQty;
      agg.inTransitQty = stats.inTransitQty;
      agg.outstandingQty = Math.max(0, agg.totalDemand - stats.orderedQty);
      agg.totalPendingQuantity = agg.outstandingQty;
    }

    let result = Array.from(grouped.values());
    if (aggStatus === 'outstanding') {
      result = result.filter(a => a.outstandingQty > 0);
    } else if (aggStatus === 'ordered') {
      result = result.filter(a => a.inTransitQty > 0);
    }
    return result.sort((a, b) => a.productName.localeCompare(b.productName));
  }, [orders, viewMode, getPendingQuantity, itemMatchesSearch, poProductStats, aggStatus]);

  // 從選取的訂單彙整品項，供「轉採購單」使用（扣除已採購量，避免重複採購）
  const poItemsFromOrders = useMemo(() => {
    if (viewMode !== 'orders') return [] as AggregateSelectionItem[];
    const grouped = new Map<string, AggregateSelectionItem>();
    for (const order of orders.filter(o => selectedOrderIds.has(o.id))) {
      for (const item of order.order_items) {
        if (item.status === 'cancelled' || item.status === 'discontinued' || item.status === 'out_of_stock') continue;
        if (isReturnLine(item)) continue;
        if (isDefectiveLine(item)) continue;
        if (isRepairLine(item)) continue;
        const pending = item.quantity - item.shipped_quantity;
        if (pending <= 0) continue;
        const purchasedKey = `${order.id}|${item.product_id}|${item.variant_id || 'null'}`;
        const alreadyPurchased = purchasedByOrderKey.get(purchasedKey) || 0;
        const remaining = Math.max(0, pending - alreadyPurchased);
        if (remaining <= 0) continue;
        const key = `${item.product_id}_${item.variant_id || 'null'}`;
        if (grouped.has(key)) {
          const g = grouped.get(key)!;
          g.quantity += remaining;
          g.maxQuantity += remaining;
          if (!g.sourceOrderIds.includes(order.id)) g.sourceOrderIds.push(order.id);
          g.sourceQuantities[order.id] = (g.sourceQuantities[order.id] || 0) + remaining;
        } else {
          grouped.set(key, {
            productId: item.product_id,
            variantId: item.variant_id || null,
            quantity: remaining,
            maxQuantity: remaining,
            productName: getDisplayProductName(item.product?.name, item.product_variant?.name),
            variantName: (item as any).product_variant?.name || null,
            sku: (item as any).product?.code || '',
            sourceOrderIds: [order.id],
            sourceQuantities: { [order.id]: remaining },
          });
        }
      }
    }
    return Array.from(grouped.values());
  }, [orders, selectedOrderIds, viewMode, purchasedByOrderKey]);

  // 決定傳給 AggregateToPODialog 的品項來源
  const poItemsSource = useMemo((): AggregateSelectionItem[] => {
    if (viewMode === 'orders') return poItemsFromOrders;
    if (viewMode === 'aggregate') return Array.from(selectedAggregateItems.values());
    // 商品（items）tab：從選取的單筆品項彙整成採購明細，扣除已採購量避免重複採購
    const grouped = new Map<string, AggregateSelectionItem>();
    for (const sel of selectedItems.values()) {
      const order = orders.find(o => o.id === sel.orderId);
      const item = order?.order_items.find(i => i.id === sel.itemId);
      if (!item) continue;
      if (isReturnLine(item)) continue;
      if (isDefectiveLine(item)) continue;
      if (isRepairLine(item)) continue;
      const purchasedKey = `${sel.orderId}|${item.product_id}|${item.variant_id || 'null'}`;
      const alreadyPurchased = purchasedByOrderKey.get(purchasedKey) || 0;
      const remaining = Math.max(0, sel.quantity - alreadyPurchased);
      if (remaining <= 0) continue;
      const key = `${item.product_id}_${item.variant_id || 'null'}`;
      if (grouped.has(key)) {
        const g = grouped.get(key)!;
        g.quantity += remaining;
        g.maxQuantity += remaining;
        if (!g.sourceOrderIds.includes(sel.orderId)) g.sourceOrderIds.push(sel.orderId);
        g.sourceQuantities[sel.orderId] = (g.sourceQuantities[sel.orderId] || 0) + remaining;
      } else {
        grouped.set(key, {
          productId: item.product_id,
          variantId: item.variant_id || null,
          quantity: remaining,
          maxQuantity: remaining,
          productName: getDisplayProductName(item.product?.name, item.product_variant?.name),
          variantName: item.product_variant?.name || null,
          sku: item.product?.code || '',
          sourceOrderIds: [sel.orderId],
          sourceQuantities: { [sel.orderId]: remaining },
        });
      }
    }
    return Array.from(grouped.values());
  }, [viewMode, poItemsFromOrders, selectedAggregateItems, selectedItems, orders, purchasedByOrderKey]);

  // 出貨池整單轉移用的 grouped（依店家分組）
  const orderPoolGroupedItems = useMemo(() => {
    const grouped: Record<string, { storeName: string; items: any[] }> = {};
    for (const order of orders) {
      if (!selectedOrderIds.has(order.id)) continue;
      for (const item of order.order_items) {
        const pending = getPendingQuantity(item);
        if (pending <= 0) continue;
        if (item.status === 'cancelled' || item.status === 'discontinued' || item.status === 'out_of_stock') continue;
        if (!grouped[order.store_id]) {
          grouped[order.store_id] = { storeName: order.stores?.name || '', items: [] };
        }
        grouped[order.store_id].items.push({
          itemId: item.id,
          productName: getDisplayProductName(item.product?.name, item.product_variant?.name),
          sku: item.product?.code || '',
          quantity: pending,
          maxQuantity: pending,
          storeId: order.store_id,
          storeName: order.stores?.name || '',
          orderId: order.id,
        });
      }
    }
    return grouped;
  }, [orders, selectedOrderIds, getPendingQuantity]);

  // 每個訂單品項的採購綁定狀態（recorded=source_quantities 累計、over=來源 PO 品項超量）
  const poBindByOrderItem = useMemo(() => {
    const map = new Map<string, { recorded: number; status: PoBindStatus; poIds: string[] }>();
    for (const order of orders) {
      const poIds = poLinkMap.get(order.id)?.poIds || [];
      for (const item of order.order_items) {
        const key = `${order.id}|${item.product_id}|${item.variant_id || 'null'}`;
        const recorded = purchasedByOrderKey.get(key) || 0;
        const over = poOverByOrderKey.has(key);
        if (recorded <= 0 && !over) continue;
        map.set(item.id, {
          recorded,
          status: getPoBindStatus(item.quantity - item.shipped_quantity, recorded, over),
          poIds,
        });
      }
    }
    return map;
  }, [orders, poLinkMap, purchasedByOrderKey, poOverByOrderKey]);

  return {
    itemMatchesSearch,
    matchesSearch,
    filteredOrders,
    sortedOrders,
    allPendingItems,
    allCancelledItems,
    aggregatedItems,
    commissionByOrder,
    profitByOrderId,
    isRepStore,
    orderPoolGroupedItems,
    poItemsFromOrders,
    poItemsSource,
    poBindByOrderItem,
    getOrderShipmentStatus,
    getItemStatusLabel: (status: string) => itemStatusLabels[status],
  };
}