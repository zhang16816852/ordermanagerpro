-- create_repair_part_with_product: 單一交易建立維修零件型錄 + 庫存商品 + 連結
CREATE OR REPLACE FUNCTION public.create_repair_part_with_product(
  p_device_model_id uuid,
  p_device_model_ids uuid[],
  p_name text,
  p_description text,
  p_supplier_id uuid,
  p_default_unit_cost numeric,
  p_default_unit_price numeric,
  p_is_active boolean,
  p_sort_order int,
  p_version text,
  p_category_ids uuid[],
  p_spec_values jsonb,
  p_create_product boolean,
  p_links jsonb
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, extensions
AS $$
DECLARE
  v_part_id uuid;
  v_product_id uuid;
  v_variant_id uuid;
  v_model_ids uuid[];
  v_spec_data jsonb := '{}'::jsonb;
  v_spec_name text;
  v_spec_vals jsonb;
  v_spec_label_parts text[] := ARRAY[]::text[];
  v_links_to_save jsonb := '[]'::jsonb;
  v_link jsonb;
BEGIN
  IF NOT public.has_role(auth.uid(), 'admin'::public.system_role) THEN
    RETURN jsonb_build_object('ok', false, 'reason', '僅管理員可建立維修零件');
  END IF;

  IF p_name IS NULL OR btrim(p_name) = '' THEN
    RETURN jsonb_build_object('ok', false, 'reason', '零件名稱不可為空');
  END IF;

  -- 1. 建立 repair_parts
  INSERT INTO public.repair_parts (
    device_model_id, name, description, supplier_id,
    default_unit_cost, default_unit_price, is_active, sort_order, version
  ) VALUES (
    p_device_model_id, btrim(p_name), p_description, p_supplier_id,
    COALESCE(p_default_unit_cost, 0), COALESCE(p_default_unit_price, 0),
    COALESCE(p_is_active, true), COALESCE(p_sort_order, 0), p_version
  ) RETURNING id INTO v_part_id;

  -- 多型號 join table
  v_model_ids := COALESCE(p_device_model_ids, ARRAY[]::uuid[]);
  IF array_length(v_model_ids, 1) IS NULL OR array_length(v_model_ids, 1) = 0 THEN
    IF p_device_model_id IS NOT NULL THEN v_model_ids := ARRAY[p_device_model_id]; END IF;
  END IF;
  IF array_length(v_model_ids, 1) IS NOT NULL THEN
    INSERT INTO public.repair_part_device_models (repair_part_id, device_model_id)
    SELECT v_part_id, unnest(v_model_ids)
    ON CONFLICT (repair_part_id, device_model_id) DO NOTHING;
  END IF;

  -- 2. 建立庫存商品
  IF COALESCE(p_create_product, false) THEN
    INSERT INTO public.products (
      name, code, item_type, is_hidden, unified_pricing,
      unified_wholesale_price, unified_retail_price, supplier_id
    ) VALUES (
      btrim(p_name),
      'RP-' || upper(substr(md5(random()::text || clock_timestamp()::text), 1, 8)),
      'repair_part', false, true,
      COALESCE(p_default_unit_cost, 0), COALESCE(p_default_unit_price, 0),
      p_supplier_id
    ) RETURNING id INTO v_product_id;

    INSERT INTO public.product_variants (
      product_id, name, sku, wholesale_price, retail_price, sort_order, tracking_mode
    ) VALUES (
      v_product_id, btrim(p_name),
      'RPV-' || upper(substr(md5(random()::text || clock_timestamp()::text), 1, 8)),
      COALESCE(p_default_unit_cost, 0), COALESCE(p_default_unit_price, 0), 0, 'none'
    ) RETURNING id INTO v_variant_id;

    -- category links
    IF array_length(p_category_ids, 1) IS NOT NULL THEN
      INSERT INTO public.product_category_links (product_id, category_id)
      SELECT v_product_id, unnest(p_category_ids)
      ON CONFLICT DO NOTHING;
    END IF;

    -- spec values (best-effort, 不阻擋主流程)
    BEGIN
      IF p_spec_values IS NOT NULL AND p_category_ids IS NOT NULL AND array_length(p_category_ids, 1) IS NOT NULL THEN
        FOR v_spec_name, v_spec_vals IN
          SELECT key, value FROM jsonb_each(p_spec_values)
        LOOP
          IF jsonb_typeof(v_spec_vals) = 'array' AND jsonb_array_length(v_spec_vals) > 0 THEN
            v_spec_data := v_spec_data || jsonb_build_object(v_spec_name,
              CASE WHEN jsonb_array_length(v_spec_vals) = 1 THEN v_spec_vals->0 ELSE v_spec_vals END);
          END IF;
        END LOOP;
        IF v_spec_data <> '{}'::jsonb THEN
          PERFORM public.sync_product_specs_v6(v_product_id, 'product', p_category_ids[1], v_spec_data);
        END IF;
      END IF;
    EXCEPTION WHEN OTHERS THEN
      -- spec sync 失敗不阻擋建立
      NULL;
    END;

    -- storefront sync (best-effort)
    BEGIN
      PERFORM public.sync_storefront_items(v_product_id);
    EXCEPTION WHEN OTHERS THEN
      NULL;
    END;

    -- spec label
    IF p_spec_values IS NOT NULL THEN
      SELECT array_agg(v) INTO v_spec_label_parts
      FROM jsonb_array_elements_text(
        (SELECT jsonb_agg(val) FROM jsonb_each(p_spec_values), jsonb_array_elements_text(value) AS val)
      ) AS v;
    END IF;
    IF p_version IS NOT NULL AND btrim(p_version) <> '' THEN
      v_spec_label_parts := v_spec_label_parts || p_version;
    END IF;

    -- 自動連結
    v_links_to_save := v_links_to_save || jsonb_build_object(
      'product_id', v_product_id,
      'variant_id', v_variant_id,
      'spec_label', CASE WHEN array_length(v_spec_label_parts, 1) IS NOT NULL
        THEN array_to_string(v_spec_label_parts, ' / ') ELSE NULL END,
      'is_default', true
    );
  END IF;

  -- 3. 使用者提供的連結
  IF p_links IS NOT NULL AND jsonb_typeof(p_links) = 'array' THEN
    FOR v_link IN SELECT * FROM jsonb_array_elements(p_links) LOOP
      v_links_to_save := v_links_to_save || v_link;
    END LOOP;
  END IF;

  -- 4. 寫入連結（透過 upsert_repair_part_links）
  IF jsonb_array_length(v_links_to_save) > 0 THEN
    PERFORM public.upsert_repair_part_links(v_part_id, v_links_to_save);
  END IF;

  RETURN jsonb_build_object('ok', true, 'partId', v_part_id, 'productId', v_product_id, 'variantId', v_variant_id, 'name', btrim(p_name));
EXCEPTION WHEN OTHERS THEN
  RETURN jsonb_build_object('ok', false, 'reason', SQLERRM);
END;
$$;

REVOKE ALL ON FUNCTION public.create_repair_part_with_product(uuid, uuid[], text, text, uuid, numeric, numeric, boolean, int, text, uuid[], jsonb, boolean, jsonb) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.create_repair_part_with_product(uuid, uuid[], text, text, uuid, numeric, numeric, boolean, int, text, uuid[], jsonb, boolean, jsonb) TO authenticated;