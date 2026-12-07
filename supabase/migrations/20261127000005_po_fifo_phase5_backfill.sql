-- ============================================================
-- PO FIFO Phase 5：回補歷史 pending_match movements + 修復 over-consumed PO items
-- 依賴：20261127000001_po_fifo_phase0_schema.sql, 20261127000004_po_fifo_phase3_backfill_match_po_items.sql
-- ============================================================

-- Step 1: 修復 2 筆 over-consumed PO items（received_quantity=-1，應為 0）
UPDATE public.purchase_order_items
SET received_quantity = 0,
    quantity = CASE WHEN quantity < 0 THEN 0 ELSE quantity END
WHERE id IN ('7c44ce18-a4cd-4783-a227-93482b8eb090', '967feaf9-b489-4e4b-a488-871719d1680f')
  AND consumed_quantity = 0;

-- Step 2: 回補所有 pending_match movements
-- 以 FIFO 順序（PO received_date, created_at, poi.id）處理所有有可用庫存的 PO items
DO $backfill$
DECLARE
  v_poi RECORD;
  v_result JSONB;
  v_total_matched INTEGER := 0;
  v_total_qty INTEGER := 0;
  v_poi_count INTEGER := 0;
  v_matched_poi INTEGER := 0;
BEGIN
  FOR v_poi IN
    SELECT poi.id, poi.product_id, poi.variant_id,
           (COALESCE(poi.received_quantity,0) - COALESCE(poi.returned_quantity,0) - COALESCE(poi.consumed_quantity,0)) AS available
    FROM public.purchase_order_items poi
    JOIN public.purchase_orders po ON po.id = poi.purchase_order_id
    WHERE (COALESCE(poi.received_quantity,0) - COALESCE(poi.returned_quantity,0) - COALESCE(poi.consumed_quantity,0)) > 0
    ORDER BY po.received_date ASC NULLS LAST, po.created_at ASC, poi.id ASC
  LOOP
    v_poi_count := v_poi_count + 1;
    BEGIN
      v_result := public._backfill_match_po_items(v_poi.id, NULL);
      IF (v_result->>'matched_count')::INTEGER > 0 THEN
        v_matched_poi := v_matched_poi + 1;
        v_total_matched := v_total_matched + (v_result->>'matched_count')::INTEGER;
        v_total_qty := v_total_qty + (v_result->>'matched_qty')::INTEGER;
      END IF;
    EXCEPTION WHEN OTHERS THEN
      RAISE NOTICE 'Backfill failed for POI %: %', v_poi.id, SQLERRM;
    END;
  END LOOP;

  RAISE NOTICE 'Phase 5 backfill complete: processed % PO items, % matched PO items, % movements, % qty',
    v_poi_count, v_matched_poi, v_total_matched, v_total_qty;
END $backfill$;
