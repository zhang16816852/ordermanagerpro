import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import type { ConsignmentOrderRow, SummaryRow } from './salesNotesTypes';

export function useStoreConsignment(storeId: string | undefined) {
  return useQuery({
    queryKey: ['store-consignment', storeId],
    queryFn: async () => {
      if (!storeId) return { orders: [] as ConsignmentOrderRow[], summaries: {} as Record<string, SummaryRow> };
      const { data: orderData, error: orderError } = await (supabase
        .from('consignment_orders') as any)
        .select(`
          id, code, status, note, created_at, shipped_at, received_at,
          items:consignment_order_items(
            id,
            quantity,
            unit_price,
            product:products(id, name, code),
            product_variant:product_variants(id, name)
          )
        `)
        .eq('direction', 'send_to_store')
        .eq('store_id', storeId)
        .in('status', ['draft', 'active'])
        .order('created_at', { ascending: false });
      if (orderError) throw orderError;

      const orders = (orderData || []) as ConsignmentOrderRow[];
      const summaries: Record<string, SummaryRow> = {};
      if (orders.length > 0) {
        const { data: summaryData, error: summaryError } = await (supabase
          .from('consignment_order_item_summary') as any)
          .select('*')
          .in('consignment_order_id', orders.map(o => o.id));
        if (summaryError) throw summaryError;
        (summaryData || []).forEach((s: SummaryRow) => { summaries[s.consignment_order_item_id] = s; });
      }

      return { orders, summaries };
    },
    enabled: !!storeId,
  });
}