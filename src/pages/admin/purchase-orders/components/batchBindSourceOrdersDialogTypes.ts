import type { PurchaseOrderItem } from '@/pages/admin/purchase-orders/types';

export interface BatchBindSourceOrdersDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  items: PurchaseOrderItem[];
  sourceOrderMap: Record<string, string>;
  sourceOrderStoreMap?: Record<string, string>;
  sourceOrderDateMap?: Record<string, string>;
  onSubmit: (newItems: PurchaseOrderItem[]) => Promise<void>;
  isLoading: boolean;
}

export interface CandidateItem {
  _id: string;
  order_id: string;
  order_code: string;
  store_id: string;
  store_name: string;
  order_date: string;
  order_status: string;
  quantity: number;
}

export type ItemBindState = {
  selected: Set<string>;
  quantities: Record<string, number>;
  existingQtys: Record<string, number>;
};