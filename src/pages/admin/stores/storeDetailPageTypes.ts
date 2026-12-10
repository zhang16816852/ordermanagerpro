export interface SalesNoteItemRow {
  id: string;
  quantity: number;
  returned_quantity?: number;
  sort_order?: number;
  order_items: {
    id: string;
    product_id: string | null;
    variant_id: string | null;
    unit_price: number | null;
    unit_cost: number | null;
    line_type: string | null;
    is_repair?: boolean | null;
  } | null;
}

export interface SalesNoteRow {
  id: string;
  code: string | null;
  store_id: string;
  status: string;
  payment_status: string | null;
  shipped_at: string | null;
  created_at: string;
  shipping_fee: number | null;
  shipping_cost: number | null;
  sales_note_items: SalesNoteItemRow[];
}

export interface StoreRow {
  id: string;
  name: string;
  code: string | null;
  brand: string | null;
  phone: string | null;
  recipient: string | null;
  tax_id: string | null;
  address: string | null;
  city: string | null;
  district: string | null;
  postal_code: string | null;
  store_users?: { count: number }[];
}

export type RangeMode = 'thisMonth' | 'lastMonth' | 'thisQuarter' | 'thisYear' | 'all' | 'custom';