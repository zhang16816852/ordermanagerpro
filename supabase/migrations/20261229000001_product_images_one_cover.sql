-- 確保每個 entity (product/variant) 只能有一張封面圖，避免 product cache 選取不穩定
CREATE UNIQUE INDEX IF NOT EXISTS idx_product_images_one_cover
  ON public.product_images (entity_type, entity_id)
  WHERE is_cover = true;
