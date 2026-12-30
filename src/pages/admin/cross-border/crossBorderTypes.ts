export interface LinkedPO {
  id: string;
  poCode: string;
  poDate: string;
  supplier: string;
  itemCount: number;
  totalQty: number;
  consolidationWeight: number | null;
  status: 'linked' | 'confirmed';
}

export interface ConsolidationShipment {
  id: string;
  code: string;
  name: string;
  date: string;
  status: 'draft' | 'pending' | 'shipped' | 'received' | 'cancelled';
  createdBy: string;
  createdAt: string;
  warehouseName: string;
  customsClearanceNumber: string;
  shippingType: 'sea_fast' | 'sea' | 'air';
  linkedPOs: LinkedPO[];
  note: string;
  consolidationTotalWeight: number | null;
  freightAmount: number | null;
  freightCurrency: string;
  freightExchangeRate: number;
}