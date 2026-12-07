-- ============================================================
-- PO FIFO Phase 1：_ship_stock_movements none-tracking 路徑改為 FIFO PO 配對
-- 依賴：20261127000001_po_fifo_phase0_schema.sql
-- 範圍：僅 tracking_mode='none'/NULL；serial/batch 追蹤路徑不變（雙軌並存）
-- ============================================================

CREATE OR REPLACE FUNCTION public._ship_stock_movements(
  p_product_id uuid,
  p_variant_id uuid,
  p_warehouse_id uuid,
  p_quantity integer,
  p_source_type text,
  p_sales_note_id uuid DEFAULT NULL::uuid,
  p_consignment_order_id uuid DEFAULT NULL::uuid,
  p_consignment_order_item_id uuid DEFAULT NULL::uuid,
  p_order_item_id uuid DEFAULT NULL::uuid,
  p_reference_code text DEFAULT NULL::text,
  p_created_by uuid DEFAULT NULL::uuid,
  p_inventory_owner text DEFAULT 'self'::text
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public', 'extensions'
AS $function$
DECLARE
  v_mode TEXT;
  v_batch RECORD;
  v_to_go INTEGER;
  v_take INTEGER;
  -- [ship-mandatory-lots:base-decl]
  v_lots_raw TEXT;
  v_lots JSONB;
  v_i INTEGER;
  v_elem JSONB;
  v_qty INTEGER;
  v_bid UUID;
  v_avail INTEGER;
  v_alloc INTEGER;
  -- [po-fifo:none-path]
  v_order_id UUID;
  v_is_covered BOOLEAN := false;
  v_po RECORD;
  v_po_available INTEGER;
  v_po_take INTEGER;
  v_po_unit_cost NUMERIC(14,2);
  v_movement_id UUID;
BEGIN
-- [repair-skip-inventory:ship]
  -- skip inventory for repair lines (exchange + is_repair)
  PERFORM 1 FROM public.order_items oi WHERE oi.id = p_order_item_id AND oi.line_type = 'exchange' AND oi.is_repair;
  IF FOUND THEN
    RETURN; -- no inventory movements for repair lines
  END IF;
  v_mode := NULL;
  IF p_variant_id IS NOT NULL THEN
    SELECT tracking_mode INTO v_mode FROM public.product_variants WHERE id = p_variant_id;
  END IF;

  IF v_mode IS NULL OR v_mode = 'none' THEN
    -- [po-fifo:none-path] Resolve order coverage and FIFO-match PO items.
    v_to_go := p_quantity;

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
      -- Covered: FIFO only from PO items that cover this order. Never steal other PO stock.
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
        FOR UPDATE OF poi
      LOOP
        EXIT WHEN v_to_go <= 0;
        v_po_available := GREATEST(0, COALESCE(v_po.received_quantity, 0) - COALESCE(v_po.returned_quantity, 0) - COALESCE(v_po.consumed_quantity, 0));
        CONTINUE WHEN v_po_available <= 0;
        v_po_take := LEAST(v_to_go, v_po_available);

        INSERT INTO public.inventory_movements (
          product_id, variant_id, warehouse_id, quantity_change, source_type,
          sales_note_id, consignment_order_id, consignment_order_item_id, order_item_id,
          reference_code, inventory_owner, created_by,
          matched_po_item_id, unit_cost, cost_match_status
        )
        VALUES (
          p_product_id, p_variant_id, p_warehouse_id, -v_po_take, p_source_type,
          p_sales_note_id, p_consignment_order_id, p_consignment_order_item_id, p_order_item_id,
          p_reference_code, p_inventory_owner, p_created_by,
          v_po.po_item_id, v_po.unit_cost, 'matched'
        )
        RETURNING id INTO v_movement_id;

        INSERT INTO public.inventory_movement_po_allocations (
          movement_id, po_item_id, matched_quantity, unit_cost, matched_by
        )
        VALUES (
          v_movement_id, v_po.po_item_id, v_po_take, v_po.unit_cost, p_created_by
        )
        ON CONFLICT (movement_id, po_item_id) DO UPDATE
          SET matched_quantity = public.inventory_movement_po_allocations.matched_quantity + EXCLUDED.matched_quantity;

        UPDATE public.purchase_order_items
        SET consumed_quantity = COALESCE(consumed_quantity, 0) + v_po_take
        WHERE id = v_po.po_item_id;

        v_to_go := v_to_go - v_po_take;
      END LOOP;
    ELSE
      -- Uncovered: general FIFO across all received PO stock for this product/variant.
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
        FOR UPDATE OF poi
      LOOP
        EXIT WHEN v_to_go <= 0;
        v_po_available := GREATEST(0, COALESCE(v_po.received_quantity, 0) - COALESCE(v_po.returned_quantity, 0) - COALESCE(v_po.consumed_quantity, 0));
        CONTINUE WHEN v_po_available <= 0;
        v_po_take := LEAST(v_to_go, v_po_available);

        INSERT INTO public.inventory_movements (
          product_id, variant_id, warehouse_id, quantity_change, source_type,
          sales_note_id, consignment_order_id, consignment_order_item_id, order_item_id,
          reference_code, inventory_owner, created_by,
          matched_po_item_id, unit_cost, cost_match_status
        )
        VALUES (
          p_product_id, p_variant_id, p_warehouse_id, -v_po_take, p_source_type,
          p_sales_note_id, p_consignment_order_id, p_consignment_order_item_id, p_order_item_id,
          p_reference_code, p_inventory_owner, p_created_by,
          v_po.po_item_id, v_po.unit_cost, 'matched'
        )
        RETURNING id INTO v_movement_id;

        INSERT INTO public.inventory_movement_po_allocations (
          movement_id, po_item_id, matched_quantity, unit_cost, matched_by
        )
        VALUES (
          v_movement_id, v_po.po_item_id, v_po_take, v_po.unit_cost, p_created_by
        )
        ON CONFLICT (movement_id, po_item_id) DO UPDATE
          SET matched_quantity = public.inventory_movement_po_allocations.matched_quantity + EXCLUDED.matched_quantity;

        UPDATE public.purchase_order_items
        SET consumed_quantity = COALESCE(consumed_quantity, 0) + v_po_take
        WHERE id = v_po.po_item_id;

        v_to_go := v_to_go - v_po_take;
      END LOOP;
    END IF;

    -- Insufficient stock: suspense (do not steal from other PO stock when covered)
    IF v_to_go > 0 THEN
      INSERT INTO public.inventory_movements (
        product_id, variant_id, warehouse_id, quantity_change, source_type,
        sales_note_id, consignment_order_id, consignment_order_item_id, order_item_id,
        reference_code, inventory_owner, created_by,
        matched_po_item_id, unit_cost, cost_match_status
      )
      VALUES (
        p_product_id, p_variant_id, p_warehouse_id, -v_to_go, p_source_type,
        p_sales_note_id, p_consignment_order_id, p_consignment_order_item_id, p_order_item_id,
        p_reference_code, p_inventory_owner, p_created_by,
        NULL, NULL, 'pending_match'
      );

      UPDATE public.product_inventory
      SET suspense_quantity = COALESCE(suspense_quantity, 0) + v_to_go,
          updated_at = NOW()
      WHERE product_id = p_product_id
        AND variant_id IS NOT DISTINCT FROM p_variant_id
        AND warehouse_id = p_warehouse_id;
    END IF;

    RETURN;
  END IF;

  -- [ship-mandatory-lots:base-body]
  v_lots_raw := current_setting('app.ship_lots', true);
  IF v_lots_raw IS NOT NULL THEN
    v_lots := NULLIF(v_lots_raw, '')::jsonb;
    IF v_lots IS NULL THEN
      v_lots := '[]'::jsonb;
    END IF;

    IF NOT EXISTS (
      SELECT 1 FROM jsonb_array_elements(v_lots) AS e
      WHERE p_order_item_id IS NOT NULL AND e->>'ref' = p_order_item_id::text
    ) THEN
      RAISE EXCEPTION '此商品需指定批號/序號才能出貨';
    END IF;

    v_alloc := 0;
    FOR v_i IN 0 .. jsonb_array_length(v_lots) - 1 LOOP
      v_elem := v_lots->v_i;
      IF p_order_item_id IS NULL OR v_elem->>'ref' IS DISTINCT FROM p_order_item_id::text THEN
        CONTINUE;
      END IF;

      v_bid := NULL;
      IF NULLIF(v_elem->>'batch_id', '') IS NOT NULL THEN
        v_bid := (v_elem->>'batch_id')::uuid;
      ELSIF NULLIF(v_elem->>'serial_number', '') IS NOT NULL THEN
        SELECT pb.id INTO v_bid
        FROM public.product_batches pb
        WHERE pb.variant_id = p_variant_id
          AND pb.tracking_mode = v_mode
          AND pb.status = 'active'
          AND pb.serial_number = v_elem->>'serial_number'
        ORDER BY pb.created_at ASC, pb.id ASC
        LIMIT 1;
      END IF;

      IF v_bid IS NULL THEN
        RAISE EXCEPTION '此商品需指定批號/序號才能出貨';
      END IF;

      v_qty := 1;
      IF NULLIF(v_elem->>'quantity', '') IS NOT NULL THEN
        v_qty := GREATEST((v_elem->>'quantity')::int, 1);
      END IF;
      IF v_mode = 'serial' THEN
        v_qty := 1;
      END IF;

      SELECT COALESCE(SUM(pbi.quantity), 0) INTO v_avail
      FROM public.product_batch_inventory pbi
      WHERE pbi.batch_id = v_bid AND pbi.warehouse_id = p_warehouse_id;

      IF v_avail < v_qty THEN
        RAISE EXCEPTION '批號/序號庫存不足，無法出貨';
      END IF;

      INSERT INTO public.inventory_movements (
        product_id, variant_id, warehouse_id, quantity_change, source_type,
        sales_note_id, consignment_order_id, consignment_order_item_id, order_item_id,
        reference_code, inventory_owner, created_by, batch_id
      )
      VALUES (
        p_product_id, p_variant_id, p_warehouse_id, -v_qty, p_source_type,
        p_sales_note_id, p_consignment_order_id, p_consignment_order_item_id, p_order_item_id,
        p_reference_code, p_inventory_owner, p_created_by, v_bid
      );

      v_alloc := v_alloc + v_qty;
    END LOOP;

    IF v_alloc <> p_quantity THEN
      RAISE EXCEPTION '批號/序號數量與出貨數量不符';
    END IF;

    RETURN;
  END IF;

  v_to_go := p_quantity;

  -- FIFO：received_at 最早優先（同批內則依序號/批次碼）
  FOR v_batch IN
    SELECT pb.id,
           pbi.quantity AS avail,
           pb.serial_number,
           pb.batch_number
    FROM public.product_batches pb
    JOIN public.product_batch_inventory pbi ON pbi.batch_id = pb.id
    WHERE pb.variant_id = p_variant_id
      AND pb.tracking_mode = v_mode
      AND pb.status = 'active'
      AND pbi.warehouse_id = p_warehouse_id
      AND pbi.quantity > 0
    ORDER BY pb.received_at ASC, pb.created_at ASC, pb.id ASC
    FOR UPDATE OF pb, pbi
  LOOP
    EXIT WHEN v_to_go <= 0;

    IF v_mode = 'serial' THEN
      INSERT INTO public.inventory_movements (
        product_id, variant_id, warehouse_id, quantity_change, source_type,
        sales_note_id, consignment_order_id, consignment_order_item_id, order_item_id,
        reference_code, inventory_owner, created_by, batch_id
      )
      VALUES (
        p_product_id, p_variant_id, p_warehouse_id, -1, p_source_type,
        p_sales_note_id, p_consignment_order_id, p_consignment_order_item_id, p_order_item_id,
        p_reference_code, p_inventory_owner, p_created_by, v_batch.id
      );
      v_to_go := v_to_go - 1;
    ELSE
      v_take := LEAST(v_batch.avail, v_to_go);
      INSERT INTO public.inventory_movements (
        product_id, variant_id, warehouse_id, quantity_change, source_type,
        sales_note_id, consignment_order_id, consignment_order_item_id, order_item_id,
        reference_code, inventory_owner, created_by, batch_id
      )
      VALUES (
        p_product_id, p_variant_id, p_warehouse_id, -v_take, p_source_type,
        p_sales_note_id, p_consignment_order_id, p_consignment_order_item_id, p_order_item_id,
        p_reference_code, p_inventory_owner, p_created_by, v_batch.id
      );
      v_to_go := v_to_go - v_take;
    END IF;
  END LOOP;

  -- 剩餘（無序號/無批號的既有庫存，或該倉位批次不足）：以無 batch 的一般 movement 扣存（混合相容）
  IF v_to_go > 0 THEN
    INSERT INTO public.inventory_movements (
      product_id, variant_id, warehouse_id, quantity_change, source_type,
      sales_note_id, consignment_order_id, consignment_order_item_id, order_item_id,
      reference_code, inventory_owner, created_by
    )
    VALUES (
      p_product_id, p_variant_id, p_warehouse_id, -v_to_go, p_source_type,
      p_sales_note_id, p_consignment_order_id, p_consignment_order_item_id, p_order_item_id,
      p_reference_code, p_inventory_owner, p_created_by
    );
  END IF;
END;
$function$;

REVOKE ALL ON FUNCTION public._ship_stock_movements(uuid, uuid, uuid, integer, text, uuid, uuid, uuid, uuid, text, uuid, text) FROM public;
REVOKE ALL ON FUNCTION public._ship_stock_movements(uuid, uuid, uuid, integer, text, uuid, uuid, uuid, uuid, text, uuid, text) FROM anon;
REVOKE ALL ON FUNCTION public._ship_stock_movements(uuid, uuid, uuid, integer, text, uuid, uuid, uuid, uuid, text, uuid, text) FROM authenticated;
GRANT EXECUTE ON FUNCTION public._ship_stock_movements(uuid, uuid, uuid, integer, text, uuid, uuid, uuid, uuid, text, uuid, text) TO postgres;
GRANT EXECUTE ON FUNCTION public._ship_stock_movements(uuid, uuid, uuid, integer, text, uuid, uuid, uuid, uuid, text, uuid, text) TO service_role;

-- ============================================================
-- End of migration 20261127000002
-- ============================================================
