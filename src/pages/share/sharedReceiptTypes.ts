export interface ReceiptTotals {
  itemCount: number;
  totalQty: number;
  totalAmount: number;
}

export interface ReceiptItem {
  name: string;
  variant?: string | null;
  quantity: number;
  unit_price: number | null;
  note?: string | null;
}

export interface SharedReceiptProps {
  items: ReceiptItem[];
  title: string;
  docTitleLabel: string;
  storeName: string;
  code?: string;
  createdAt: string;
  status: string;
  notes?: string;
  qrValue?: string;
  filenamePrefix: string;
  canViewPrice: boolean;
  printButtonLabel?: string;
  printMode?: boolean;
  webPreview?: boolean;
  pagination?: boolean;
  defaultPaperSize?: 'a4' | 'middle-cut';
  webShowPrice?: boolean;
  webShowQR?: boolean;
  shippingFee?: number | null;
  deliveryMethodTitle?: string | null;
  deliveryType?: string | null;
  trackingNumbers?: string[];
}