-- ============================================================
-- get_po_codes_for_order_items：庫存明細顯示出貨扣減所涵蓋的採購單號
-- 用途：MovementsDialog「採購單號」欄對 sales_shipment / sales_note_deletion
--       顯示全部涵蓋的 PO code（陣列），不再只顯示 '-'
-- 根因：sales_shipment movement 的 batch_id/matched_batch_id/purchase_order_id
--       皆為 NULL（shipping RPC 只扣 product_inventory 總量），唯一間接連結為
--       inventory_movements.order_item_id → order_items.order_id →
--       purchase_order_items.source_quantities (jsonb {orderId: qty}) →
--       purchase_orders.supplier_order_number
-- ============================================================

CREATE OR REPLACE FUNCTION public.get_po_codes_for_order_items(p_order_item_ids uuid[])
RETURNS TABLE(order_item_id uuid, po_codes text[])
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT oi.id AS order_item_id,
    COALESCE(
      ARRAY_AGG(DISTINCT COALESCE(po.supplier_order_number, po.id::text)
                ORDER BY COALESCE(po.supplier_order_number, po.id::text)),
      ARRAY[]::text[]
    ) AS po_codes
  FROM order_items oi
  JOIN purchase_order_items poi
    ON poi.source_quantities ? oi.order_id::text
  JOIN purchase_orders po ON po.id = poi.purchase_order_id
  WHERE oi.id = ANY(p_order_item_ids)
  GROUP BY oi.id;
$$;

REVOKE ALL ON FUNCTION public.get_po_codes_for_order_items(uuid[]) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.get_po_codes_for_order_items(uuid[]) TO authenticated;
