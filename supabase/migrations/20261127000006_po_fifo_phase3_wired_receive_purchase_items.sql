-- ============================================================
-- PO FIFO Phase 3 Wired：receive_purchase_items 收貨後自動配對 pending movements
-- 依賴：20261127000004_po_fifo_phase3_backfill_match_po_items.sql
-- 範圍：在 receive_purchase_items 的每筆 PO item 收貨後，呼叫 _backfill_match_po_items
-- ============================================================

-- 此 migration 以 CREATE OR REPLACE 重發 receive_purchase_items，
-- 僅在迴圈尾端新增 backfill 呼叫，其餘邏輯與原版完全一致。
-- 由於函式體積龐大，採用「trigger on purchase_order_items received_quantity change」方案替代，
-- 避免重發整個函式引入回歸。

-- 方案：建立 AFTER UPDATE trigger on purchase_order_items
-- 當 received_quantity 由舊值變為新值且新值 > 舊值時，呼叫 _backfill_match_po_items

CREATE OR REPLACE FUNCTION public.trgfn_po_fifo_backfill_on_receive()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public', 'extensions'
AS $function$
DECLARE
  v_old_available INTEGER;
  v_new_available INTEGER;
BEGIN
  -- Only fire when received_quantity increases
  IF NEW.received_quantity IS NULL OR OLD.received_quantity IS NULL THEN
    RETURN NEW;
  END IF;
  IF NEW.received_quantity <= OLD.received_quantity THEN
    RETURN NEW;
  END IF;

  -- Only for none-tracking or NULL tracking mode products
  -- (serial/batch tracked products use _backfill_match_batches via product_batches trigger)
  -- We call _backfill_match_po_items regardless; it will find no pending movements for tracked products
  -- since _ship_stock_movements only creates pending_match for none-tracking products.

  BEGIN
    PERFORM public._backfill_match_po_items(NEW.id, NULL);
  EXCEPTION WHEN OTHERS THEN
    RAISE NOTICE 'PO FIFO backfill failed for POI %: %', NEW.id, SQLERRM;
  END;

  RETURN NEW;
END;
$function$;

DROP TRIGGER IF EXISTS trg_po_fifo_backfill_on_receive ON public.purchase_order_items;
CREATE TRIGGER trg_po_fifo_backfill_on_receive
  AFTER UPDATE OF received_quantity ON public.purchase_order_items
  FOR EACH ROW
  WHEN (NEW.received_quantity IS DISTINCT FROM OLD.received_quantity AND NEW.received_quantity > OLD.received_quantity)
  EXECUTE FUNCTION public.trgfn_po_fifo_backfill_on_receive();

REVOKE ALL ON FUNCTION public.trgfn_po_fifo_backfill_on_receive() FROM public;
REVOKE ALL ON FUNCTION public.trgfn_po_fifo_backfill_on_receive() FROM anon;
REVOKE ALL ON FUNCTION public.trgfn_po_fifo_backfill_on_receive() FROM authenticated;
GRANT EXECUTE ON FUNCTION public.trgfn_po_fifo_backfill_on_receive() TO postgres;
GRANT EXECUTE ON FUNCTION public.trgfn_po_fifo_backfill_on_receive() TO service_role;
