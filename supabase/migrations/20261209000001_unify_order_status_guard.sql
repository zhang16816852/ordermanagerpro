-- Unify order status convergence guard across RPCs (A方案)
-- 1) ship_from_pool / revert_order_return_line / update_order_with_items:
--    補上 'out_of_stock' 到 bool_and 守門條件，與 direct_ship_orders / correct_sales_note 一致。
-- 2) sync_order_shipped_status:
--    守門改用 shipped_quantity-based（取代 status-based），避免品項 status 被標 'shipped'
--    但 shipped_quantity 不足時整單仍被收斂為 shipped。

-- Part 1: surgical replace guard in three functions (out_of_stock 缺漏)
DO $$
DECLARE
  v_fn text;
  v_old text;
  v_new text;
  v_def text;
BEGIN
  v_old := 'oi.status IN (''cancelled'', ''discontinued'')';
  v_new := 'oi.status IN (''cancelled'', ''discontinued'', ''out_of_stock'')';

  FOREACH v_fn IN ARRAY ARRAY['ship_from_pool','revert_order_return_line','update_order_with_items'] LOOP
    SELECT pg_get_functiondef(oid) INTO v_def
    FROM pg_proc WHERE proname = v_fn LIMIT 1;
    IF v_def IS NULL THEN
      RAISE EXCEPTION 'function % not found', v_fn;
    END IF;
    IF position(v_old in v_def) = 0 THEN
      RAISE EXCEPTION 'anchor not found in %', v_fn;
    END IF;
    v_def := replace(v_def, v_old, v_new);
    EXECUTE v_def;
  END LOOP;
END $$;

-- Part 2: rewrite sync_order_shipped_status guard to shipped_quantity-based
CREATE OR REPLACE FUNCTION public.sync_order_shipped_status(p_order_ids uuid[])
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_updated integer := 0;
  v_order_id uuid;
  v_all_shipped boolean;
BEGIN
  IF p_order_ids IS NULL OR array_length(p_order_ids, 1) IS NULL THEN
    RAISE EXCEPTION '未選擇訂單';
  END IF;
  FOR v_order_id IN SELECT unnest(p_order_ids) LOOP
    SELECT NOT EXISTS (
      SELECT 1 FROM public.order_items oi
      WHERE oi.order_id = v_order_id
        AND NOT (
          oi.shipped_quantity >= oi.quantity
          OR oi.status IN ('cancelled', 'discontinued', 'out_of_stock')
          OR oi.line_type IN ('return', 'defective')
        )
    ) INTO v_all_shipped;
    IF v_all_shipped AND EXISTS (
      SELECT 1 FROM public.order_items oi
      WHERE oi.order_id = v_order_id
        AND (oi.shipped_quantity > 0 OR oi.status = 'shipped')
    ) THEN
      UPDATE public.orders SET status = 'shipped', updated_at = NOW()
      WHERE id = v_order_id AND status IN ('processing', 'pending');
      IF FOUND THEN v_updated := v_updated + 1; END IF;
    END IF;
  END LOOP;
  RETURN jsonb_build_object('updated', v_updated);
END;
$$;

REVOKE ALL ON FUNCTION public.sync_order_shipped_status(uuid[]) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.sync_order_shipped_status(uuid[]) TO authenticated;