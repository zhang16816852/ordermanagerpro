-- Phase 2 (6.2): 移除 deprecated quantity_source_id 欄位
-- 量化複製已全面改用 specification_triggers (relation_type='quantity')，此欄位不再使用。
-- 遠端實查：僅 1 筆非 NULL（自帶線數量 → 38f8...），且對應 quantity trigger 已存在。

ALTER TABLE specification_definitions DROP COLUMN IF EXISTS quantity_source_id;
