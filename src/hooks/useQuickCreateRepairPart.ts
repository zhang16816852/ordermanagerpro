import { useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';
import { getErrorMessage } from '@/lib/errorMessages';

export interface QuickCreateRepairPartInput {
  device_model_id: string | null;
  device_model_ids?: string[];
  name: string;
  description: string | null;
  supplier_id: string | null;
  default_unit_cost: number;
  default_unit_price: number;
  is_active: boolean;
  sort_order: number;
  version: string | null;
  category_ids: string[];
  spec_values: Record<string, string[]>;
  create_product: boolean;
  links: { product_id: string; variant_id: string | null; spec_label: string | null; is_default: boolean }[];
  variants?: { name?: string; sku?: string; wholesale_price?: number; retail_price?: number; spec_label?: string | null; is_default?: boolean; sort_order?: number }[] | null;
}

export function useQuickCreateRepairPart() {
  const queryClient = useQueryClient();

  const createMutation = useMutation({
    mutationFn: async (input: QuickCreateRepairPartInput) => {
      const db = supabase as any;
      const specValuesJson: Record<string, string[]> = {};
      for (const [k, v] of Object.entries(input.spec_values || {})) {
        if (v && v.length > 0) specValuesJson[k] = v;
      }

      const { data, error } = await db.rpc('create_repair_part_with_product', {
        p_device_model_id: input.device_model_id || null,
        p_device_model_ids: input.device_model_ids && input.device_model_ids.length > 0 ? input.device_model_ids : null,
        p_name: input.name.trim(),
        p_description: input.description || null,
        p_supplier_id: input.supplier_id || null,
        p_default_unit_cost: input.default_unit_cost,
        p_default_unit_price: input.default_unit_price,
        p_is_active: input.is_active,
        p_sort_order: input.sort_order,
        p_version: input.version || null,
        p_category_ids: input.category_ids && input.category_ids.length > 0 ? input.category_ids : null,
        p_spec_values: Object.keys(specValuesJson).length > 0 ? specValuesJson : null,
        p_create_product: input.create_product,
        p_links: input.links && input.links.length > 0 ? input.links : null,
        p_variants: input.variants && input.variants.length > 0 ? input.variants : null,
      });
      if (error) throw error;
      const result = data as { ok?: boolean; reason?: string; partId?: string; productId?: string | null; variantId?: string | null; name?: string; specWarning?: string | null; default_unit_cost?: number; default_unit_price?: number } | null;
      if (result && result.ok === false) {
        throw new Error(result.reason || '建立失敗');
      }

      queryClient.invalidateQueries({ queryKey: ['repair-parts-catalog'] });
      queryClient.invalidateQueries({ queryKey: ['repair-part-product-options'] });

      return {
        partId: result?.partId,
        productId: result?.productId,
        variantId: result?.variantId,
        name: result?.name || input.name.trim(),
        specWarning: result?.specWarning || null,
        defaultUnitCost: result?.default_unit_cost ?? input.default_unit_cost ?? 0,
        defaultUnitPrice: result?.default_unit_price ?? input.default_unit_price ?? 0,
      };
    },
    onSuccess: (result) => {
      toast.success('零件已建立' + (result.productId ? '，庫存商品已同步建立' : ''));
      if (result.specWarning) {
        toast.warning('規格同步失敗：' + result.specWarning);
      }
    },
    onError: (err: any) => toast.error('建立失敗：' + getErrorMessage(err)),
  });

  return { createMutation };
}