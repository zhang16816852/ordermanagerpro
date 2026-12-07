-- ============================================================
-- PO FIFO Phase 0：採購單配對追蹤 schema
-- 依賴：20261028000001_cost_fifo_phase2_schema.sql (cost_match_status / imca)
-- 目的：讓出貨庫存異動可追溯實際扣減的 purchase_order_items（FIFO 採購配對）
--       product_batches / matched_batch_id 保留給序號/批號追蹤產品（雙軌並存）
-- ============================================================

-- ------------------------------------------------------------
-- 1. inventory_movements：新增採購單配對欄位
-- ------------------------------------------------------------
ALTER TABLE public.inventory_movements
  ADD COLUMN IF NOT EXISTS matched_po_item_id UUID REFERENCES public.purchase_order_items(id);

CREATE INDEX IF NOT EXISTS idx_invmov_matched_po_item
  ON public.inventory_movements(matched_po_item_id)
  WHERE matched_po_item_id IS NOT NULL;

-- ------------------------------------------------------------
-- 2. order_items：記錄成本來源採購單品項（回寫用）
-- ------------------------------------------------------------
ALTER TABLE public.order_items
  ADD COLUMN IF NOT EXISTS cost_source_po_item_id UUID REFERENCES public.purchase_order_items(id);

CREATE INDEX IF NOT EXISTS idx_order_items_cost_source_po_item
  ON public.order_items(cost_source_po_item_id)
  WHERE cost_source_po_item_id IS NOT NULL;

-- ------------------------------------------------------------
-- 3. inventory_movement_po_allocations：一筆異動對應多筆 PO 扣減
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.inventory_movement_po_allocations (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  movement_id UUID NOT NULL REFERENCES public.inventory_movements(id) ON DELETE CASCADE,
  po_item_id UUID NOT NULL REFERENCES public.purchase_order_items(id),
  matched_quantity INTEGER NOT NULL CHECK (matched_quantity > 0),
  unit_cost NUMERIC(14,2) NOT NULL,
  matched_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  matched_by UUID REFERENCES public.profiles(id),
  UNIQUE (movement_id, po_item_id)
);

CREATE INDEX IF NOT EXISTS idx_impa_movement ON public.inventory_movement_po_allocations(movement_id);
CREATE INDEX IF NOT EXISTS idx_impa_po_item ON public.inventory_movement_po_allocations(po_item_id);

ALTER TABLE public.inventory_movement_po_allocations ENABLE ROW LEVEL SECURITY;

CREATE POLICY "authenticated_view_impa" ON public.inventory_movement_po_allocations
  FOR SELECT TO authenticated USING (true);

CREATE POLICY "admins_manage_impa" ON public.inventory_movement_po_allocations
  FOR ALL TO authenticated
  USING (has_role(auth.uid(), 'admin'::system_role))
  WITH CHECK (has_role(auth.uid(), 'admin'::system_role));

-- ============================================================
-- End of migration 20261127000001
-- ============================================================
