-- 允許供應商對照無廠商代碼（vendor_product_id 可為 NULL）
-- 用於無廠商代碼的供應商，仍可建立對照並設定進貨價

-- 0. 資料清理：同一 (supplier, internal product, variant) 多筆 primary 時，僅保留最新一筆
WITH ranked AS (
  SELECT id,
         ROW_NUMBER() OVER (
           PARTITION BY supplier_id, internal_product_id, internal_variant_id
           ORDER BY updated_at DESC NULLS LAST, created_at DESC NULLS LAST, id
         ) AS rn
  FROM public.supplier_product_mappings
  WHERE is_primary = true
)
UPDATE public.supplier_product_mappings m
SET is_primary = false
FROM ranked r
WHERE m.id = r.id AND r.rn > 1;

-- 1. vendor_product_id 改為 nullable
ALTER TABLE public.supplier_product_mappings
  ALTER COLUMN vendor_product_id DROP NOT NULL;

-- 2. 更新 trigger：空白料號轉為 NULL，不再拋錯
CREATE OR REPLACE FUNCTION public._spm_normalize_row()
RETURNS trigger
LANGUAGE plpgsql
SET search_path TO 'public', 'extensions'
AS $$
BEGIN
  -- trim 料號，空白轉 NULL（允許無廠商代碼的供應商對照）
  NEW.vendor_product_id := NULLIF(btrim(NEW.vendor_product_id), '');
  NEW.vendor_product_name := NULLIF(btrim(NEW.vendor_product_name), '');
  NEW.updated_at := now();
  RETURN NEW;
END;
$$;

-- 3. 保留原有 4 欄位 unique constraint（允許不同廠商代碼對應同一內部商品/變體）
--    原 constraint 已存在，不需重建。

-- 4. 無廠商代碼時：同一 (supplier, internal product, variant) 只能有一筆
CREATE UNIQUE INDEX IF NOT EXISTS idx_spm_no_code_unique
  ON public.supplier_product_mappings (supplier_id, internal_product_id, COALESCE(internal_variant_id, '00000000-0000-0000-0000-000000000000'::uuid))
  WHERE vendor_product_id IS NULL;

-- 5. 重建 partial unique index（主對照）：允許 NULL vendor_product_id
DROP INDEX IF EXISTS idx_supplier_mappings_primary;
CREATE UNIQUE INDEX idx_supplier_mappings_primary
  ON public.supplier_product_mappings (supplier_id, internal_product_id, COALESCE(internal_variant_id, '00000000-0000-0000-0000-000000000000'::uuid))
  WHERE is_primary = true;

-- 6. 補充索引：以內部商品/變體反查
CREATE INDEX IF NOT EXISTS idx_spm_supplier_internal
  ON public.supplier_product_mappings (supplier_id, internal_product_id, internal_variant_id);
