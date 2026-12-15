-- upsert_repair_part_links: 單一交易重建零件↔庫存商品連結
CREATE OR REPLACE FUNCTION public.upsert_repair_part_links(
  p_part_id uuid,
  p_links jsonb
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, extensions
AS $$
DECLARE
  v_link jsonb;
  v_keep_ids uuid[] := ARRAY[]::uuid[];
  v_lid uuid;
  v_first_default int := -1;
  v_i int := 0;
  v_normalized jsonb;
BEGIN
  IF NOT public.has_role(auth.uid(), 'admin'::public.system_role) THEN
    RETURN jsonb_build_object('ok', false, 'reason', '僅管理員可編輯零件連結');
  END IF;

  -- 收集保留的 id
  FOR v_link IN SELECT * FROM jsonb_array_elements(COALESCE(p_links, '[]'::jsonb)) LOOP
    IF (v_link->>'id') IS NOT NULL AND (v_link->>'id') <> '' THEN
      v_keep_ids := v_keep_ids || (v_link->>'id')::uuid;
    END IF;
  END LOOP;

  -- 刪除被移除的連結
  IF array_length(v_keep_ids, 1) IS NULL OR array_length(v_keep_ids, 1) = 0 THEN
    DELETE FROM public.repair_part_variants WHERE repair_part_id = p_part_id;
  ELSE
    DELETE FROM public.repair_part_variants
    WHERE repair_part_id = p_part_id AND id <> ALL(v_keep_ids);
  END IF;

  IF jsonb_array_length(COALESCE(p_links, '[]'::jsonb)) = 0 THEN
    RETURN jsonb_build_object('ok', true);
  END IF;

  -- 正規化預設：多筆預設時以第一筆為準
  v_i := 0;
  FOR v_link IN SELECT * FROM jsonb_array_elements(p_links) LOOP
    IF COALESCE((v_link->>'is_default')::boolean, false) THEN
      IF v_first_default = -1 THEN v_first_default := v_i; END IF;
    END IF;
    v_i := v_i + 1;
  END LOOP;

  v_i := 0;
  FOR v_link IN SELECT * FROM jsonb_array_elements(p_links) LOOP
    v_lid := NULL;
    IF (v_link->>'id') IS NOT NULL AND (v_link->>'id') <> '' THEN
      v_lid := (v_link->>'id')::uuid;
    END IF;
    DECLARE
      v_is_default boolean := CASE WHEN v_first_default = -1 THEN (v_i = 0) ELSE (v_i = v_first_default) END;
    BEGIN
      IF v_lid IS NOT NULL THEN
        UPDATE public.repair_part_variants
        SET product_id = (v_link->>'product_id')::uuid,
            variant_id = NULLIF(v_link->>'variant_id', '')::uuid,
            spec_label = NULLIF(v_link->>'spec_label', ''),
            is_default = v_is_default
        WHERE id = v_lid AND repair_part_id = p_part_id;
      ELSE
        INSERT INTO public.repair_part_variants (repair_part_id, product_id, variant_id, spec_label, is_default)
        VALUES (p_part_id,
                (v_link->>'product_id')::uuid,
                NULLIF(v_link->>'variant_id', '')::uuid,
                NULLIF(v_link->>'spec_label', ''),
                v_is_default);
      END IF;
    END;
    v_i := v_i + 1;
  END LOOP;

  RETURN jsonb_build_object('ok', true);
END;
$$;

REVOKE ALL ON FUNCTION public.upsert_repair_part_links(uuid, jsonb) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.upsert_repair_part_links(uuid, jsonb) TO authenticated;