export interface SalesNoteWithItems {
  id: string;
  code?: string;
  store_id: string;
  status: 'draft' | 'shipped' | 'received';
  payment_status?: string;
  shipped_at: string | null;
  received_at: string | null;
  notes: string | null;
  created_at: string;
  delivery_type?: string | null;
  shipping_fee?: number | null;
  shipping_cost?: number | null;
  delivery_method_id?: string | null;
  delivery_method_title?: string | null;
  delivery_method_code?: string | null;
  shipping_address?: Record<string, string | null> | null;
  sales_note_items: {
    id: string;
    quantity: number;
    returned_quantity?: number;
    sort_order?: number;
    order_items: {
      id: string;
      order_id: string;
      unit_price?: number;
      order: { code: string | null } | null;
      product: { name: string; code: string } | null;
      product_variant: { name: string } | null;
    } | null;
  }[];
}

export interface SalesNoteSummary {
  id: string;
  code?: string;
  status: string;
  itemCount: number;
  created_at: string;
  shipped_at?: string | null;
  received_at?: string | null;
}

export interface SummaryRow {
  consignment_order_item_id: string;
  consignment_order_id: string;
  shipped_quantity: number;
  sold_quantity: number;
  returned_from_store: number;
  remaining_quantity: number;
}

export interface ConsignmentItem {
  id: string;
  consignment_order_id: string;
  quantity: number;
  unit_price: number;
  product: { id?: string; name: string; code: string };
  product_variant?: { id?: string; name: string };
}

export interface ConsignmentOrderRow {
  id: string;
  code: string;
  status: string;
  note: string | null;
  created_at: string;
  shipped_at: string | null;
  received_at: string | null;
  items: ConsignmentItem[];
}