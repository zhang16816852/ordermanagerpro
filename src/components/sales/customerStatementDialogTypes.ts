export interface CustomerStatementDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export interface PreviewNote {
  id: string;
  code?: string | null;
  status?: string | null;
  payment_status?: string | null;
  shipped_at?: string | null;
  shipping_fee?: number | null;
  delivery_method_title?: string | null;
  sales_note_items?:
    | { quantity?: number | null; order_item?: { unit_price?: number | null; line_type?: string | null } | null }[]
    | null;
}