-- Add source_store_id column to repair_orders (was referenced by create_repair_order_with_items RPC and frontend but never created)
ALTER TABLE public.repair_orders ADD COLUMN IF NOT EXISTS source_store_id UUID REFERENCES public.stores(id);
