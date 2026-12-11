import type { ProfitSummary } from '@/utils/grossProfit';
import type { ProfitMode } from '@/components/shared/ProfitCell';

export interface SalesNoteItem {
  id: string;
  orderItemId?: string;
  orderCode?: string;
  /** 採購單 ID（cost_source_po_item_id → purchase_order_items → purchase_orders） */
  purchaseOrderId?: string | null;
  /** 採購單號（supplier_order_number） */
  purchaseOrderCode?: string | null;
  productId?: string | null;
  variantId?: string | null;
  quantity: number;
  productName: string;
  productSku: string;
  variantName?: string | null;
  unitPrice?: number;
  unitCost?: number | null;
  costKnown?: boolean;
  costMatchStatus?: string | null;
  sortOrder?: number;
  returnedQuantity?: number;
  lineType?: 'sale' | 'exchange' | 'return' | 'defective' | null;
  lineNote?: string | null;
  isRepair?: boolean | null;
}

export interface SalesNoteDetail {
  id: string;
  code?: string;
  store_id: string;
  storeName?: string;
  storeCode?: string;
  status: string;
  payment_status?: string;
  created_at: string;
  shipped_at?: string | null;
  received_at?: string | null;
  notes?: string | null;
  access_token?: string | null;
  items: SalesNoteItem[];
  delivery_type?: string | null;
  shipping_fee?: number | null;
  shipping_cost?: number | null;
  delivery_method_id?: string | null;
  delivery_method_title?: string | null;
  delivery_method_code?: string | null;
  profit?: ProfitSummary | null;
  profitMode?: ProfitMode;
  commission?: number | null;
  repName?: string | null;
  shipping_address?: {
    recipient?: string | null;
    phone?: string | null;
    postal_code?: string | null;
    city?: string | null;
    district?: string | null;
    address?: string | null;
  } | null;
}