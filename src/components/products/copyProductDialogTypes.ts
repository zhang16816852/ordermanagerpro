import type { Tables } from '@/integrations/supabase/types';

export type Product = Tables<'products'>;

export interface CopyProductDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  product: Product | null;
  onCopied: (newProductId: string) => void;
}