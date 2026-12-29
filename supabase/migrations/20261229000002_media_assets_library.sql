-- 中央圖片資料庫（media_assets）：跨產品共用圖片的唯一來源
-- product_images 改為引用 media_assets，不再各自持有 url/storage_path

CREATE TABLE IF NOT EXISTS public.media_assets (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  storage_path text,
  url text NOT NULL,
  external_url text,
  mime_type text,
  size_bytes bigint,
  alt_text text,
  created_by uuid REFERENCES auth.users(id),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- 去重：同 storage_path 或同 url 只能有一筆 asset
CREATE UNIQUE INDEX IF NOT EXISTS idx_media_assets_storage_path
  ON public.media_assets (storage_path) WHERE storage_path IS NOT NULL;
CREATE UNIQUE INDEX IF NOT EXISTS idx_media_assets_url
  ON public.media_assets (url) WHERE storage_path IS NULL;

-- RLS
ALTER TABLE public.media_assets ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS media_assets_select ON public.media_assets;
CREATE POLICY media_assets_select ON public.media_assets
  FOR SELECT TO authenticated USING (true);
DROP POLICY IF EXISTS media_assets_admin_all ON public.media_assets;
CREATE POLICY media_assets_admin_all ON public.media_assets
  FOR ALL TO authenticated
  USING (public.has_role(auth.uid(), 'admin'::public.system_role))
  WITH CHECK (public.has_role(auth.uid(), 'admin'::public.system_role));

-- product_images 加入 media_asset_id 引用
ALTER TABLE public.product_images
  ADD COLUMN IF NOT EXISTS media_asset_id uuid REFERENCES public.media_assets(id) ON DELETE SET NULL;

-- backfill：為既有 product_images 建立 media_assets 並回填引用
INSERT INTO public.media_assets (storage_path, url, external_url, alt_text, created_at)
SELECT DISTINCT ON (COALESCE(pi.storage_path, pi.url))
  pi.storage_path, pi.url, pi.external_url, pi.alt_text, pi.created_at
FROM public.product_images pi
WHERE NOT EXISTS (
  SELECT 1 FROM public.media_assets ma
  WHERE ma.storage_path IS NOT DISTINCT FROM pi.storage_path
    AND ma.url = pi.url
)
ORDER BY COALESCE(pi.storage_path, pi.url), pi.created_at;

UPDATE public.product_images pi
SET media_asset_id = ma.id
FROM public.media_assets ma
WHERE pi.media_asset_id IS NULL
  AND ma.storage_path IS NOT DISTINCT FROM pi.storage_path
  AND ma.url = pi.url;

-- trigger: bump products data version when media_assets change
CREATE OR REPLACE FUNCTION public.trgfn_bump_media_assets_version()
RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  PERFORM public.bump_data_version('products', 'product_images');
  RETURN COALESCE(NEW, OLD);
END;
$$;
DROP TRIGGER IF EXISTS trg_media_assets_bump ON public.media_assets;
CREATE TRIGGER trg_media_assets_bump
  AFTER INSERT OR UPDATE OR DELETE ON public.media_assets
  FOR EACH ROW EXECUTE FUNCTION public.trgfn_bump_media_assets_version();