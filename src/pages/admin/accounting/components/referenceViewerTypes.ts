export interface ReferenceViewerProps {
  referenceType: string | null;
  referenceId: string | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export interface PurchaseOrderItemView {
  id: string;
  quantity: number;
  received_quantity: number;
  unit_cost: number;
  product?: { name: string; code: string } | null;
  variant?: { name: string; sku: string } | null;
}

export interface PurchaseOrderView {
  id: string;
  supplier_id: string | null;
  status: string;
  order_date: string;
  expected_date: string | null;
  received_date: string | null;
  total_amount: number;
  notes: string | null;
  supplier_order_number: string | null;
  created_at: string;
  supplier?: { name: string } | null;
  items?: PurchaseOrderItemView[];
}

export interface RepairOrderItemView {
  id: string;
  item_type: string;
  service_name: string | null;
  part_name: string | null;
  quantity: number;
  unit_price: number;
  unit_cost: number;
  description: string | null;
  product?: { name: string } | null;
  variant?: { name: string } | null;
  repair_part?: { id: string; name: string } | null;
}

export interface RepairOrderView {
  id: string;
  code: string | null;
  status: string;
  created_at: string;
  customer_name: string | null;
  customer_phone: string | null;
  reported_issue: string | null;
  diagnostic_result: string | null;
  total_price: number;
  total_cost: number;
  labor_fee: number;
  discount: number;
  deposit: number;
  store?: { name: string } | null;
  device_model?: { name: string } | null;
  items?: RepairOrderItemView[];
}