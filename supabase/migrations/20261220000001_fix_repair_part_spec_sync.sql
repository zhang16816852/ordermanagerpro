-- 修復 create_repair_part_with_product 規格自動建立與分類連結：
-- 1. 將錯誤的型別轉型 'string'::spec_expected_type 修正為 'string'::public.spec_value_type
-- 2. 自動建立缺失規格時，一併寫入 category_spec_links（確保重新整理後該分類仍顯示新規格）
-- 3. 將規格同步錯誤以 RAISE WARNING 記錄並回傳 specWarning 欄位，不再靜默吞掉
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
  p_links jsonb,
  p_variants jsonb DEFAULT NULL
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
  v_spec_array jsonb := '[]'::jsonb;
  v_spec_name text;
  v_spec_vals jsonb;
  v_spec_id uuid;
  v_spec_label_parts text[] := ARRAY[]::text[];
  v_links_to_save jsonb := '[]'::jsonb;
  v_link jsonb;
  v_var jsonb;
  v_variants jsonb;
  v_first_variant_id uuid;
  v_spec_warning text := NULL;
BEGIN
  IF NOT public.has_role(auth.uid(), 'admin'::public.system_role) THEN
    RETURN jsonb_build_object('ok', false, 'reason', '僅管理員可建立維修零件');
  END IF;

  IF p_name IS NULL OR btrim(p_name) = '' THEN
    RETURN jsonb_build_object('ok', false, 'reason', '零件名稱不可為空');
  END IF;

  -- 決定 variants 陣列
  IF p_variants IS NOT NULL AND jsonb_typeof(p_variants) = 'array' AND jsonb_array_length(p_variants) > 0 THEN
    v_variants := p_variants;
  ELSE
    v_variants := jsonb_build_array(jsonb_build_object(
      'name', btrim(p_name),
      'wholesale_price', COALESCE(p_default_unit_cost, 0),
      'retail_price', COALESCE(p_default_unit_price, 0),
      'spec_label', NULL,
      'is_default', true
    ));
  END IF;

  INSERT INTO public.repair_parts (
    device_model_id, name, description, supplier_id,
    default_unit_cost, default_unit_price, is_active, sort_order, version
  ) VALUES (
    p_device_model_id, btrim(p_name), p_description, p_supplier_id,
    COALESCE(p_default_unit_cost, 0), COALESCE(p_default_unit_price, 0),
    COALESCE(p_is_active, true), COALESCE(p_sort_order, 0), p_version
  ) RETURNING id INTO v_part_id;

  v_model_ids := COALESCE(p_device_model_ids, ARRAY[]::uuid[]);
  IF array_length(v_model_ids, 1) IS NULL OR array_length(v_model_ids, 1) = 0 THEN
    IF p_device_model_id IS NOT NULL THEN v_model_ids := ARRAY[p_device_model_id]; END IF;
  END IF;
  IF array_length(v_model_ids, 1) IS NOT NULL THEN
    INSERT INTO public.repair_part_device_models (repair_part_id, device_model_id)
    SELECT v_part_id, unnest(v_model_ids)
    ON CONFLICT (repair_part_id, device_model_id) DO NOTHING;
  END IF;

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

    -- 建立多個 variant
    FOR v_var IN SELECT * FROM jsonb_array_elements(v_variants) LOOP
      INSERT INTO public.product_variants (
        product_id, name, sku, wholesale_price, retail_price, sort_order, tracking_mode
      ) VALUES (
        v_product_id,
        COALESCE(v_var->>'name', btrim(p_name)),
        COALESCE(v_var->>'sku', 'RPV-' || upper(substr(md5(random()::text || clock_timestamp()::text), 1, 8))),
        COALESCE((v_var->>'wholesale_price')::numeric, COALESCE(p_default_unit_cost, 0)),
        COALESCE((v_var->>'retail_price')::numeric, COALESCE(p_default_unit_price, 0)),
        COALESCE((v_var->>'sort_order')::int, 0),
        'none'
      ) RETURNING id INTO v_variant_id;

      IF v_first_variant_id IS NULL THEN v_first_variant_id := v_variant_id; END IF;

      -- 建立 link
      v_links_to_save := v_links_to_save || jsonb_build_object(
        'product_id', v_product_id,
        'variant_id', v_variant_id,
        'spec_label', v_var->>'spec_label',
        'is_default', COALESCE((v_var->>'is_default')::boolean, false)
      );
    END LOOP;

    -- category links
    IF array_length(p_category_ids, 1) IS NOT NULL THEN
      INSERT INTO public.product_category_links (product_id, category_id)
      SELECT v_product_id, unnest(p_category_ids)
      ON CONFLICT DO NOTHING;
    END IF;

    -- spec sync (product 層級，一次)
    BEGIN
      IF p_spec_values IS NOT NULL AND p_category_ids IS NOT NULL AND array_length(p_category_ids, 1) IS NOT NULL THEN
        IF jsonb_typeof(p_spec_values) = 'object' THEN
          FOR v_spec_name, v_spec_vals IN
            SELECT key, value FROM jsonb_each(p_spec_values)
          LOOP
            -- 自動建立缺失的 spec definition（修正 enum 為 public.spec_value_type）
            IF NOT EXISTS (SELECT 1 FROM public.specification_definitions WHERE name = v_spec_name) THEN
              INSERT INTO public.specification_definitions (name, type, expected_type, version, options, sort_order)
              VALUES (v_spec_name, 'text', 'string'::public.spec_value_type, 1, '[]'::jsonb, 0);
            END IF;

            SELECT sd.id INTO v_spec_id
            FROM public.specification_definitions sd
            WHERE sd.name = v_spec_name
            LIMIT 1;

            IF v_spec_id IS NOT NULL THEN
              -- 同步掛載到所選分類，避免重新整理後找不到該規格
              INSERT INTO public.category_spec_links (category_id, spec_id, required, sort_order)
              SELECT unnest(p_category_ids), v_spec_id, false, 0
              ON CONFLICT (category_id, spec_id) DO NOTHING;

              IF jsonb_typeof(v_spec_vals) = 'array' AND jsonb_array_length(v_spec_vals) > 0 THEN
                v_spec_array := v_spec_array || jsonb_build_object(
                  'spec_id', v_spec_id, 'parent_id', NULL, 'instance_uuid', v_spec_id,
                  'value', CASE WHEN jsonb_array_length(v_spec_vals) = 1 THEN v_spec_vals->0 ELSE v_spec_vals END,
                  'display_order', 0
                );
              ELSIF jsonb_typeof(v_spec_vals) <> 'null' THEN
                v_spec_array := v_spec_array || jsonb_build_object(
                  'spec_id', v_spec_id, 'parent_id', NULL, 'instance_uuid', v_spec_id,
                  'value', v_spec_vals, 'display_order', 0
                );
              END IF;
            END IF;

            IF jsonb_typeof(v_spec_vals) = 'array' THEN
              v_spec_label_parts := v_spec_label_parts || (SELECT array_agg(x) FROM jsonb_array_elements_text(v_spec_vals) x);
            ELSIF jsonb_typeof(v_spec_vals) = 'string' THEN
              v_spec_label_parts := v_spec_label_parts || (v_spec_vals #>> '{}');
            END IF;
          END LOOP;
        ELSIF jsonb_typeof(p_spec_values) = 'array' THEN
          v_spec_array := p_spec_values;
        END IF;

        IF jsonb_array_length(v_spec_array) > 0 THEN
          PERFORM public.sync_product_specs_v6(v_product_id, 'product', p_category_ids[1], v_spec_array);
        END IF;
      END IF;
    EXCEPTION WHEN OTHERS THEN
      v_spec_warning := SQLERRM;
      RAISE WARNING 'create_repair_part_with_product spec sync failed: %', SQLERRM;
    END;

    BEGIN
      PERFORM public.sync_storefront_items(v_product_id);
    EXCEPTION WHEN OTHERS THEN
      NULL;
    END;

    IF p_version IS NOT NULL AND btrim(p_version) <> '' THEN
      v_spec_label_parts := v_spec_label_parts || p_version;
    END IF;
  END IF;

  -- 使用者提供的連結
  IF p_links IS NOT NULL AND jsonb_typeof(p_links) = 'array' THEN
    FOR v_link IN SELECT * FROM jsonb_array_elements(p_links) LOOP
      v_links_to_save := v_links_to_save || v_link;
    END LOOP;
  END IF;

  IF jsonb_array_length(v_links_to_save) > 0 THEN
    PERFORM public.upsert_repair_part_links(v_part_id, v_links_to_save);
  END IF;

  RETURN jsonb_build_object(
    'ok', true,
    'partId', v_part_id,
    'productId', v_product_id,
    'variantId', v_first_variant_id,
    'name', btrim(p_name),
    'specWarning', v_spec_warning
  );
EXCEPTION WHEN OTHERS THEN
  RETURN jsonb_build_object('ok', false, 'reason', SQLERRM);
END;
$$;

REVOKE ALL ON FUNCTION public.create_repair_part_with_product(uuid, uuid[], text, text, uuid, numeric, numeric, boolean, int, text, uuid[], jsonb, boolean, jsonb, jsonb) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.create_repair_part_with_product(uuid, uuid[], text, text, uuid, numeric, numeric, boolean, int, text, uuid[], jsonb, boolean, jsonb, jsonb) TO authenticated;
