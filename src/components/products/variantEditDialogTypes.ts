import type { Tables } from '@/integrations/supabase/types';

export type Product = Tables<'products'>;
export type ProductVariant = Tables<'product_variants'>;

export interface VariantEditDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  product: Product | null;
  variant: ProductVariant | null;
  onSuccess?: () => void;
}