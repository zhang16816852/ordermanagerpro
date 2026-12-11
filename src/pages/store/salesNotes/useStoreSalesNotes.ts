import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import type { SalesNoteWithItems } from './salesNotesTypes';

export function useStoreSalesNotes(storeId: string | undefined) {
  return useQuery({
    queryKey: ['store-sales-notes', storeId],
    queryFn: async () => {
      if (!storeId) return [] as SalesNoteWithItems[];
      const { data, error } = await (supabase
        .from('sales_notes') as any)
        .select(`
          id,
          code,
          store_id,
          status,
          payment_status,
          shipped_at,
          received_at,
          notes,
          created_at,
          delivery_type,
          shipping_fee,
          shipping_cost,
          delivery_method_id,
          delivery_method_title,
          delivery_method_code,
          shipping_address,
          sales_note_items (
            id,
            quantity,
            returned_quantity,
            sort_order,
            order_items (
              id,
              order_id,
              order:orders (code),
              sort_order,
              product_id,
              variant_id,
              unit_price,
              unit_cost,
              line_type,
              line_note,
              cost_match_status,
              cost_source_po_item_id,
              cost_source_po:purchase_order_items!cost_source_po_item_id(
                id,
                purchase_order_id,
                purchase_orders:purchase_order_id(id, supplier_order_number)
              ),
              product:products (name, code),
              product_variant:product_variants (name)
            )
          )
        `)
        .eq('store_id', storeId)
        .order('created_at', { ascending: false })
        .order('sort_order', { foreignTable: 'sales_note_items', ascending: true });
      if (error) throw error;
      return (data || []) as SalesNoteWithItems[];
    },
    enabled: !!storeId,
  });
}