export type RepairOrderStatus = 'pending' | 'diagnosing' | 'quoting' | 'awaiting_approval' | 'awaiting_parts' | 'repairing' | 'ready' | 'delivered' | 'cancelled';
export type RepairItemType = 'service' | 'part';

export interface RepairOrder {
  id: string;
  code?: string | null;
  store_id?: string | null;
  device_model_id?: string | null;
  device_brand?: string | null;
  customer_name?: string | null;
  customer_phone?: string | null;
  customer_email?: string | null;
  customer_notes?: string | null;
  status?: RepairOrderStatus;
  assigned_to?: string | null;
  source_store_id?: string | null;
  order_date?: string | null;
  payment_status?: 'unpaid' | 'paid' | string | null;
  device_lock_type?: 'none' | 'numeric' | 'pattern' | string | null;
  device_passcode?: string | null;
  device_passcode_pattern?: string | null;
  discount?: number | null;
  total_cost?: number | null;
  total_price?: number | null;
  is_stock_deducted?: boolean | null;
  created_at?: string | null;
  updated_at?: string | null;
  delivered_at?: string | null;
  [key: string]: any;
}
export interface RepairOrderInsert {
  store_id?: string | null;
  device_model_id?: string | null;
  customer_name?: string | null;
  customer_phone?: string | null;
  customer_email?: string | null;
  customer_notes?: string | null;
  status?: RepairOrderStatus | string;
  assigned_to?: string | null;
  source_store_id?: string | null;
  order_date?: string | null;
  device_lock_type?: string | null;
  device_passcode?: string | null;
  device_passcode_pattern?: string | null;
  [key: string]: any;
}
export interface RepairOrderUpdate {
  status?: RepairOrderStatus | string;
  assigned_to?: string | null;
  customer_name?: string | null;
  customer_phone?: string | null;
  customer_email?: string | null;
  customer_notes?: string | null;
  device_lock_type?: string | null;
  device_passcode?: string | null;
  device_passcode_pattern?: string | null;
  payment_status?: string | null;
  [key: string]: any;
}
export interface RepairOrderItem {
  id: string;
  repair_order_id?: string | null;
  item_type?: RepairItemType | string | null;
  product_id?: string | null;
  variant_id?: string | null;
  repair_part_id?: string | null;
  part_name?: string | null;
  service_name?: string | null;
  description?: string | null;
  quantity?: number | null;
  unit_cost?: number | null;
  unit_price?: number | null;
  purchase_order_item_id?: string | null;
  is_stock_deducted?: boolean | null;
  sort_order?: number | null;
  [key: string]: any;
}
export interface RepairOrderItemInsert {
  repair_order_id?: string | null;
  item_type?: RepairItemType | string | null;
  product_id?: string | null;
  variant_id?: string | null;
  repair_part_id?: string | null;
  part_name?: string | null;
  service_name?: string | null;
  description?: string | null;
  quantity?: number | null;
  unit_cost?: number | null;
  unit_price?: number | null;
  purchase_order_item_id?: string | null;
  [key: string]: any;
}
export interface RepairOrderItemUpdate {
  item_type?: RepairItemType | string | null;
  part_name?: string | null;
  service_name?: string | null;
  description?: string | null;
  quantity?: number | null;
  unit_cost?: number | null;
  unit_price?: number | null;
  purchase_order_item_id?: string | null;
  [key: string]: any;
}
export interface RepairOrderStatusHistory { id: string; [key: string]: any; }
export type RepairOrderSummary = Record<string, any>;

export const REPAIR_ORDER_STATUS_LABELS: Record<RepairOrderStatus, string> = {
  pending: '待處理',
  diagnosing: '檢測中',
  quoting: '報價中',
  awaiting_approval: '待客戶確認',
  awaiting_parts: '待料中',
  repairing: '維修中',
  ready: '已修復/待取件',
  delivered: '已取件',
  cancelled: '已取消',
};

export const REPAIR_ORDER_STATUS_COLORS: Record<RepairOrderStatus, string> = {
  pending: 'bg-gray-100 text-gray-700',
  diagnosing: 'bg-blue-100 text-blue-700',
  quoting: 'bg-yellow-100 text-yellow-700',
  awaiting_approval: 'bg-orange-100 text-orange-700',
  awaiting_parts: 'bg-purple-100 text-purple-700',
  repairing: 'bg-indigo-100 text-indigo-700',
  ready: 'bg-green-100 text-green-700',
  delivered: 'bg-emerald-100 text-emerald-700',
  cancelled: 'bg-red-100 text-red-700',
};

export const REPAIR_ORDER_STATUS_STEPS: RepairOrderStatus[] = [
  'pending',
  'diagnosing',
  'quoting',
  'awaiting_approval',
  'awaiting_parts',
  'repairing',
  'ready',
  'delivered',
];

export const REPAIR_ORDER_WORKING_STATUSES: RepairOrderStatus[] = [
  'diagnosing',
  'quoting',
  'awaiting_approval',
  'awaiting_parts',
  'repairing',
  'ready',
];

export const REPAIR_ORDER_CLOSED_STATUSES: RepairOrderStatus[] = ['delivered', 'cancelled'];

export function isRepairOrderAcceptable(status: string | null | undefined): boolean {
  return status === 'pending';
}

export function isRepairOrderWorking(status: string | null | undefined): boolean {
  return REPAIR_ORDER_WORKING_STATUSES.includes(status as RepairOrderStatus);
}

export function isRepairOrderClosed(status: string | null | undefined): boolean {
  return REPAIR_ORDER_CLOSED_STATUSES.includes(status as RepairOrderStatus);
}

export const REPAIR_ASSIGNMENT_LABELS = {
  open: '開放待接案',
  assigned: '已指派',
} as const;

export const REPAIR_ITEM_TYPE_LABELS: Record<RepairItemType, string> = {
  service: '維修服務',
  part: '零件材料',
};

export type { DeviceBlock, RepairBlockItem } from '@/components/repair/deviceBlockTypes';
