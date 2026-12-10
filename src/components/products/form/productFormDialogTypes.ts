import type { Tables } from '@/integrations/supabase/types';
import type { UseFormReturn } from 'react-hook-form';

export type Product = Tables<'products'>;

export interface ProductFormBodyProps {
  active: boolean;
  initialData: Product & { category_ids?: string[] } | null;
  onSubmit: (data: any) => void;
  isLoading?: boolean;
  onClose: () => void;
  registerForm?: (form: UseFormReturn<any>) => void;
}

export interface ProductFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSubmit: (data: any) => void;
  initialData: Product & { category_ids?: string[] } | null;
  isLoading?: boolean;
}