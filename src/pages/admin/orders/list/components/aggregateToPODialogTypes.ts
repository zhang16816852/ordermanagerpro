export interface EditableItem {
  key: string;
  productId: string;
  variantId: string | null;
  quantity: number;
  maxQuantity: number;
  unitCost: number;
  productName: string;
  variantName?: string | null;
  sku: string;
  sourceOrderIds: string[];
  sourceQuantities: Record<string, number>;
}

export interface AggregateToPODialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  selectedItems: { productId: string; variantId: string | null; quantity: number; maxQuantity?: number; productName: string; variantName?: string | null; sku: string; sourceOrderIds: string[]; sourceQuantities?: Record<string, number> }[];
  onCreated: () => void;
  purchasedByOrderKey?: Map<string, number>;
  poOverByOrderKey?: Set<string>;
}