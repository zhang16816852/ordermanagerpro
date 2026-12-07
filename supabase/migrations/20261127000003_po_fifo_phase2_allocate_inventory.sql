-- ============================================================
-- PO FIFO Phase 2：allocate_inventory(self) 回傳 PO FIFO 配對結果
-- 依賴：20261127000001_po_fifo_phase0_schema.sql, 20261127000002_po_fifo_phase1_ship_stock_movements.sql
-- 範圍：self 路徑改為回傳與 _ship_stock_movements 一致的 PO FIFO 配對（plan-only，不寫 movements）
--       supplier_consignment 路徑不變（寄賣非 PO 採購）
-- ============================================================

CREATE OR REPLACE FUNCTION public.allocate_inventory(
  p_product_id uuid,
  p_variant_id uuid,
  p_quantity integer,
  p_source text DEFAULT 'self'::text,
  p_warehouse_id uuid DEFAULT NULL::uuid,
  p_sales_note_id uuid DEFAULT NULL::uuid,
  p_order_item_id uuid DEFAULT NULL::uuid,
  p_reference_code text DEFAULT NULL::text,
  p_unit_price numeric DEFAULT 0,
  p_created_by uuid DEFAULT NULL::uuid
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public', 'extensions'
AS $function$
DECLARE
  v_own_wh_id UUID;
  v_supplier_wh_id UUID;
  v_remaining INTEGER;
  v_take INTEGER;
  v_alloc JSONB := '[]'::JSONB;
  v_batch RECORD;
  v_received INTEGER;
  v_returned INTEGER;
  v_sold INTEGER;
  -- [po-fifo:self-plan]
  v_order_id UUID;
  v_is_covered BOOLEAN := false;
  v_po RECORD;
  v_po_available INTEGER;
  v_po_take INTEGER;
  v_po_unit_cost NUMERIC(14,2);
BEGIN
-- [repair-skip-inventory:alloc]
  -- skip inventory for repair lines (exchange + is_repair)
  PERFORM 1 FROM public.order_items oi WHERE oi.id = p_order_item_id AND oi.line_type = 'exchange' AND oi.is_repair;
  IF FOUND THEN
    RETURN '[]'::jsonb; -- no allocation for repair lines
  END IF;

  IF p_source = 'self' THEN
    SELECT id INTO v_own_wh_id FROM public.warehouses WHERE code = 'own';
    v_remaining := p_quantity;

    IF p_order_item_id IS NOT NULL THEN
      SELECT oi.order_id INTO v_order_id
      FROM public.order_items oi
      WHERE oi.id = p_order_item_id;
    ELSE
      v_order_id := NULL;
    END IF;

    IF v_order_id IS NOT NULL THEN
      SELECT EXISTS (
        SELECT 1
        FROM public.purchase_order_items poi
        WHERE poi.product_id = p_product_id
          AND poi.variant_id IS NOT DISTINCT FROM p_variant_id
          AND poi.source_quantities ? v_order_id::text
      ) INTO v_is_covered;
    ELSE
      v_is_covered := false;
    END IF;

    IF v_is_covered THEN
      FOR v_po IN
        SELECT
          poi.id AS po_item_id,
          poi.purchase_order_id,
          poi.received_quantity,
          poi.returned_quantity,
          poi.consumed_quantity,
          COALESCE(poi.landed_unit_cost, poi.unit_cost, 0)::NUMERIC(14,2) AS unit_cost
        FROM public.purchase_order_items poi
        JOIN public.purchase_orders po ON po.id = poi.purchase_order_id
        WHERE poi.product_id = p_product_id
          AND poi.variant_id IS NOT DISTINCT FROM p_variant_id
          AND poi.source_quantities ? v_order_id::text
        ORDER BY po.received_date ASC NULLS LAST, po.created_at ASC, poi.id ASC
      LOOP
        EXIT WHEN v_remaining <= 0;
        v_po_available := GREATEST(0, COALESCE(v_po.received_quantity, 0) - COALESCE(v_po.returned_quantity, 0) - COALESCE(v_po.consumed_quantity, 0));
        CONTINUE WHEN v_po_available <= 0;
        v_po_take := LEAST(v_remaining, v_po_available);

        v_alloc := v_alloc || jsonb_build_object(
          'inventory_owner', 'self',
          'warehouse_id', COALESCE(p_warehouse_id, v_own_wh_id),
          'quantity', v_po_take,
          'consignment_order_id', NULL,
          'consignment_order_item_id', NULL,
          'unit_cost', v_po.unit_cost,
          'matched_po_item_id', v_po.po_item_id,
          'purchase_order_id', v_po.purchase_order_id,
          'cost_match_status', 'matched'
        );

        v_remaining := v_remaining - v_po_take;
      END LOOP;
    ELSE
      FOR v_po IN
        SELECT
          poi.id AS po_item_id,
          poi.purchase_order_id,
          poi.received_quantity,
          poi.returned_quantity,
          poi.consumed_quantity,
          COALESCE(poi.landed_unit_cost, poi.unit_cost, 0)::NUMERIC(14,2) AS unit_cost
        FROM public.purchase_order_items poi
        JOIN public.purchase_orders po ON po.id = poi.purchase_order_id
        WHERE poi.product_id = p_product_id
          AND poi.variant_id IS NOT DISTINCT FROM p_variant_id
          AND (COALESCE(poi.received_quantity, 0) - COALESCE(poi.returned_quantity, 0) - COALESCE(poi.consumed_quantity, 0)) > 0
        ORDER BY po.received_date ASC NULLS LAST, po.created_at ASC, poi.id ASC
      LOOP
        EXIT WHEN v_remaining <= 0;
        v_po_available := GREATEST(0, COALESCE(v_po.received_quantity, 0) - COALESCE(v_po.returned_quantity, 0) - COALESCE(v_po.consumed_quantity, 0));
        CONTINUE WHEN v_po_available <= 0;
        v_po_take := LEAST(v_remaining, v_po_available);

        v_alloc := v_alloc || jsonb_build_object(
          'inventory_owner', 'self',
          'warehouse_id', COALESCE(p_warehouse_id, v_own_wh_id),
          'quantity', v_po_take,
          'consignment_order_id', NULL,
          'consignment_order_item_id', NULL,
          'unit_cost', v_po.unit_cost,
          'matched_po_item_id', v_po.po_item_id,
          'purchase_order_id', v_po.purchase_order_id,
          'cost_match_status', 'matched'
        );

        v_remaining := v_remaining - v_po_take;
      END LOOP;
    END IF;

    IF v_remaining > 0 THEN
      v_alloc := v_alloc || jsonb_build_object(
        'inventory_owner', 'self',
        'warehouse_id', COALESCE(p_warehouse_id, v_own_wh_id),
        'quantity', v_remaining,
        'consignment_order_id', NULL,
        'consignment_order_item_id', NULL,
        'unit_cost', 0,
        'matched_po_item_id', NULL,
        'purchase_order_id', NULL,
        'cost_match_status', 'pending_match'
      );
    END IF;

    IF jsonb_array_length(v_alloc) = 0 THEN
      v_alloc := jsonb_build_array(jsonb_build_object(
        'inventory_owner', 'self',
        'warehouse_id', COALESCE(p_warehouse_id, v_own_wh_id),
        'quantity', p_quantity,
        'consignment_order_id', NULL,
        'consignment_order_item_id', NULL,
        'unit_cost', 0,
        'matched_po_item_id', NULL,
        'purchase_order_id', NULL,
        'cost_match_status', 'pending_match'
      ));
    END IF;

    RETURN v_alloc;
  END IF;

  IF p_source = 'supplier_consignment' THEN
    SELECT id INTO v_supplier_wh_id FROM public.warehouses WHERE code = 'supplier_consignment';
    IF v_supplier_wh_id IS NULL THEN
      RAISE EXCEPTION '找不到供應商寄賣倉';
    END IF;

    PERFORM 1
    FROM public.consignment_order_items coi_lock
    JOIN public.consignment_orders co_lock ON co_lock.id = coi_lock.consignment_order_id
    WHERE co_lock.direction = 'receive_from_supplier'
      AND co_lock.status IN ('draft', 'active')
      AND coi_lock.product_id = p_product_id
      AND coi_lock.variant_id IS NOT DISTINCT FROM p_variant_id
    FOR UPDATE OF coi_lock;

    v_remaining := p_quantity;

    FOR v_batch IN
      SELECT coi.id AS item_id, co.id AS order_id, coi.unit_cost
      FROM public.consignment_order_items coi
      JOIN public.consignment_orders co ON co.id = coi.consignment_order_id
      WHERE co.direction = 'receive_from_supplier'
        AND co.status IN ('draft', 'active')
        AND coi.product_id = p_product_id
        AND coi.variant_id IS NOT DISTINCT FROM p_variant_id
      ORDER BY coi.created_at ASC, coi.id ASC
    LOOP
      CONTINUE WHEN v_remaining <= 0;

      SELECT
        COALESCE((SELECT SUM(im.quantity_change) FROM public.inventory_movements im
                  WHERE im.consignment_order_item_id = v_batch.item_id
                    AND im.source_type = 'consignment_in_receipt'), 0),
        COALESCE(-(SELECT SUM(im.quantity_change) FROM public.inventory_movements im
                   WHERE im.consignment_order_item_id = v_batch.item_id
                     AND im.source_type = 'consignment_in_return'), 0),
        COALESCE((SELECT SUM(cs.quantity) FROM public.consignment_sales cs
                  WHERE cs.consignment_order_item_id = v_batch.item_id AND NOT cs.reversed), 0)
      INTO v_received, v_returned, v_sold;

      v_take := LEAST(v_remaining, GREATEST(0, v_received - v_returned - v_sold));
      CONTINUE WHEN v_take <= 0;

      INSERT INTO public.inventory_movements (
        product_id, variant_id, warehouse_id, quantity_change, source_type,
        sales_note_id, consignment_order_id, consignment_order_item_id,
        reference_code, inventory_owner, created_by
      )
      VALUES (
        p_product_id, p_variant_id, v_supplier_wh_id, -v_take, 'consignment_out_sale',
        p_sales_note_id, v_batch.order_id, v_batch.item_id,
        p_reference_code, 'supplier_consignment', p_created_by
      );

      INSERT INTO public.consignment_sales (
        consignment_order_id, consignment_order_item_id, direction, source_type,
        sales_note_id, order_item_id, quantity, unit_price, unit_cost, created_by
      )
      VALUES (
        v_batch.order_id, v_batch.item_id, 'receive_from_supplier', 'customer_order',
        p_sales_note_id, p_order_item_id, v_take, p_unit_price, v_batch.unit_cost, p_created_by
      );

      v_alloc := v_alloc || jsonb_build_object(
        'inventory_owner', 'supplier_consignment',
        'warehouse_id', v_supplier_wh_id,
        'quantity', v_take,
        'consignment_order_id', v_batch.order_id,
        'consignment_order_item_id', v_batch.item_id,
        'unit_cost', v_batch.unit_cost
      );

      v_remaining := v_remaining - v_take;
    END LOOP;

    IF v_remaining > 0 THEN
      RAISE EXCEPTION '供應商寄賣庫存不足（缺 % 件）', v_remaining;
    END IF;

    RETURN v_alloc;
  END IF;

  RAISE EXCEPTION '不支援的庫存來源：%', p_source;
END;
$function$;

REVOKE ALL ON FUNCTION public.allocate_inventory(uuid, uuid, integer, text, uuid, uuid, uuid, text, numeric, uuid) FROM public;
REVOKE ALL ON FUNCTION public.allocate_inventory(uuid, uuid, integer, text, uuid, uuid, uuid, text, numeric, uuid) FROM anon;
REVOKE ALL ON FUNCTION public.allocate_inventory(uuid, uuid, integer, text, uuid, uuid, uuid, text, numeric, uuid) FROM authenticated;
GRANT EXECUTE ON FUNCTION public.allocate_inventory(uuid, uuid, integer, text, uuid, uuid, uuid, text, numeric, uuid) TO postgres;
GRANT EXECUTE ON FUNCTION public.allocate_inventory(uuid, uuid, integer, text, uuid, uuid, uuid, text, numeric, uuid) TO service_role;
