-- ============================================================
-- PO FIFO Phase 3：_backfill_match_po_items（新 PO 進貨時配對 pending_match movements）
-- 依賴：20261127000001_po_fifo_phase0_schema.sql, 20261127000002_po_fifo_phase1_ship_stock_movements.sql
-- 範圍：建立 PO-based backfill 函式，對應 _backfill_match_batches 的 batch-based 邏輯
-- ============================================================

CREATE OR REPLACE FUNCTION public._backfill_match_po_items(
  p_purchase_order_item_id uuid,
  p_available_qty integer DEFAULT NULL
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public', 'extensions'
AS $function$
DECLARE
  v_product_id UUID;
  v_variant_id UUID;
  v_po_source_orders JSONB;
  v_directed_order_ids UUID[];
  v_batch_unit_cost NUMERIC(14,2);
  v_available_qty INTEGER;
  v_remaining_qty INTEGER;
  v_matched_count INTEGER := 0;
  v_matched_qty INTEGER := 0;
  v_movement RECORD;
  v_match_qty INTEGER;
  v_details JSONB := '[]'::JSONB;
BEGIN
  -- Get PO item details
  SELECT
    poi.product_id,
    poi.variant_id,
    poi.source_quantities,
    COALESCE(poi.landed_unit_cost, poi.unit_cost, 0)::NUMERIC(14,2)
  INTO
    v_product_id,
    v_variant_id,
    v_po_source_orders,
    v_batch_unit_cost
  FROM public.purchase_order_items poi
  WHERE poi.id = p_purchase_order_item_id;

  IF v_product_id IS NULL THEN
    RETURN jsonb_build_object('ok', false, 'reason', 'PO item not found');
  END IF;

  -- Compute available qty if not provided
  IF p_available_qty IS NULL THEN
    SELECT COALESCE(poi.received_quantity, 0) - COALESCE(poi.returned_quantity, 0) - COALESCE(poi.consumed_quantity, 0)
    INTO v_available_qty
    FROM public.purchase_order_items poi
    WHERE poi.id = p_purchase_order_item_id;
  ELSE
    v_available_qty := p_available_qty;
  END IF;

  IF v_available_qty IS NULL OR v_available_qty <= 0 THEN
    RETURN jsonb_build_object('ok', true, 'matched_count', 0, 'matched_qty', 0, 'remaining_qty', 0, 'reason', 'no available qty');
  END IF;

  v_remaining_qty := v_available_qty;

  -- Directed matching: movements whose order is covered by this PO item
  IF v_po_source_orders IS NOT NULL AND jsonb_typeof(v_po_source_orders) = 'object' THEN
    v_directed_order_ids := ARRAY(
      SELECT (key)::UUID FROM jsonb_object_keys(v_po_source_orders) AS key
    );

    FOR v_movement IN
      SELECT im.id, im.quantity_change, im.order_item_id, im.created_at
      FROM public.inventory_movements im
      WHERE im.cost_match_status = 'pending_match'
        AND im.matched_po_item_id IS NULL
        AND im.product_id = v_product_id
        AND (im.variant_id IS NOT DISTINCT FROM v_variant_id)
        AND im.order_item_id IN (
          SELECT oi.id FROM public.order_items oi
          WHERE oi.order_id = ANY(v_directed_order_ids)
            AND (oi.variant_id IS NOT DISTINCT FROM v_variant_id)
        )
      ORDER BY im.created_at ASC
      FOR UPDATE
    LOOP
      EXIT WHEN v_remaining_qty <= 0;
      v_match_qty := LEAST(v_remaining_qty, ABS(v_movement.quantity_change));
      IF v_match_qty <= 0 THEN CONTINUE; END IF;

      UPDATE public.inventory_movements
      SET matched_po_item_id = p_purchase_order_item_id,
          cost_match_status = 'matched',
          unit_cost = v_batch_unit_cost,
          original_cost_status = COALESCE(original_cost_status, cost_match_status)
      WHERE id = v_movement.id;

      INSERT INTO public.inventory_movement_po_allocations (movement_id, po_item_id, matched_quantity, unit_cost, matched_by)
      VALUES (v_movement.id, p_purchase_order_item_id, v_match_qty, v_batch_unit_cost, NULL)
      ON CONFLICT (movement_id, po_item_id) DO UPDATE
        SET matched_quantity = inventory_movement_po_allocations.matched_quantity + EXCLUDED.matched_quantity;

      IF v_movement.order_item_id IS NOT NULL THEN
        UPDATE public.order_items
        SET cost_source_po_item_id = p_purchase_order_item_id,
            cost_recalculated_at = NOW()
        WHERE id = v_movement.order_item_id;
      END IF;

      UPDATE public.purchase_order_items
      SET consumed_quantity = COALESCE(consumed_quantity, 0) + v_match_qty
      WHERE id = p_purchase_order_item_id;

      v_remaining_qty := v_remaining_qty - v_match_qty;
      v_matched_count := v_matched_count + 1;
      v_matched_qty := v_matched_qty + v_match_qty;

      v_details := v_details || jsonb_build_object(
        'movement_id', v_movement.id,
        'matched_qty', v_match_qty,
        'directed', true
      );
    END LOOP;
  END IF;

  -- General matching: remaining pending movements (not covered)
  IF v_remaining_qty > 0 THEN
    FOR v_movement IN
      SELECT im.id, im.quantity_change, im.order_item_id, im.created_at
      FROM public.inventory_movements im
      WHERE im.cost_match_status = 'pending_match'
        AND im.matched_po_item_id IS NULL
        AND im.product_id = v_product_id
        AND (im.variant_id IS NOT DISTINCT FROM v_variant_id)
      ORDER BY im.created_at ASC
      FOR UPDATE
    LOOP
      EXIT WHEN v_remaining_qty <= 0;
      v_match_qty := LEAST(v_remaining_qty, ABS(v_movement.quantity_change));
      IF v_match_qty <= 0 THEN CONTINUE; END IF;

      UPDATE public.inventory_movements
      SET matched_po_item_id = p_purchase_order_item_id,
          cost_match_status = 'matched',
          unit_cost = v_batch_unit_cost,
          original_cost_status = COALESCE(original_cost_status, cost_match_status)
      WHERE id = v_movement.id;

      INSERT INTO public.inventory_movement_po_allocations (movement_id, po_item_id, matched_quantity, unit_cost, matched_by)
      VALUES (v_movement.id, p_purchase_order_item_id, v_match_qty, v_batch_unit_cost, NULL)
      ON CONFLICT (movement_id, po_item_id) DO UPDATE
        SET matched_quantity = inventory_movement_po_allocations.matched_quantity + EXCLUDED.matched_quantity;

      IF v_movement.order_item_id IS NOT NULL THEN
        UPDATE public.order_items
        SET cost_source_po_item_id = p_purchase_order_item_id,
            cost_recalculated_at = NOW()
        WHERE id = v_movement.order_item_id;
      END IF;

      UPDATE public.purchase_order_items
      SET consumed_quantity = COALESCE(consumed_quantity, 0) + v_match_qty
      WHERE id = p_purchase_order_item_id;

      v_remaining_qty := v_remaining_qty - v_match_qty;
      v_matched_count := v_matched_count + 1;
      v_matched_qty := v_matched_qty + v_match_qty;

      v_details := v_details || jsonb_build_object(
        'movement_id', v_movement.id,
        'matched_qty', v_match_qty,
        'directed', false
      );
    END LOOP;
  END IF;

  RETURN jsonb_build_object(
    'ok', true,
    'matched_count', v_matched_count,
    'matched_qty', v_matched_qty,
    'remaining_qty', v_remaining_qty,
    'po_item_unit_cost', v_batch_unit_cost,
    'details', v_details
  );
END;
$function$;

REVOKE ALL ON FUNCTION public._backfill_match_po_items(uuid, integer) FROM public;
REVOKE ALL ON FUNCTION public._backfill_match_po_items(uuid, integer) FROM anon;
REVOKE ALL ON FUNCTION public._backfill_match_po_items(uuid, integer) FROM authenticated;
GRANT EXECUTE ON FUNCTION public._backfill_match_po_items(uuid, integer) TO postgres;
GRANT EXECUTE ON FUNCTION public._backfill_match_po_items(uuid, integer) TO service_role;
