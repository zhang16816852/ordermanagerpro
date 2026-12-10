export type SalesNoteItem = {
  quantity: number;
  order_item: {
    product_id: string;
    variant_id: string | null;
    unit_price: number;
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

export type PayoutRecord = {
  id: string;
  rep_id: string;
  sales_note_id: string;
  paid_date: string;
  amount: number;
  note: string | null;
};