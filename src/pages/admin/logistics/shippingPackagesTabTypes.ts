export interface ShipmentRow {
  id: string;
  docType: string;
  docCode: string;
  methodTitle: string;
  methodCode: string;
  feePayment: string;
  cost: number;
  fee: number;
  trackingNumber: string | null;
  shippedAt: string | null;
  supplierId: string | null;
  supplierName: string | null;
  isSettled: boolean;
}

export interface PastePreviewItem {
  trackingNumber: string;
  newCost: number;
  matched: ShipmentRow[];
  notFound: boolean;
}