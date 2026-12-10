export type SalesNoteItem = {
  quantity: number;
  order_item: {
    product_id: string;
    variant_id: string | null;
    unit_price: number;
    unit_cost: number;
    line_type: string | null;
    is_repair: boolean | null;
    product: { name: string; code: string | null } | null;
    product_variant: { name: string | null } | null;
  } | null;
};

export type SalesNoteRecord = {
  id: string;
  code: string | null;
  store_id: string;
  status: string;
  payment_status: string;
  shipped_at: string | null;
  created_at: string;
  shipping_fee: number | null;
  shipping_cost: number | null;
  store: { name: string; code: string | null } | null;
  sales_note_items: SalesNoteItem[];
};

export type PaymentEntry = {
  id: string;
  reference_id: string;
  transaction_date: string;
  paid_amount: number;
  account: { name: string } | null;
};