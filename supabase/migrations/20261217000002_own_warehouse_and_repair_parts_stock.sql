-- get_own_warehouse_ids: 統一「自有倉」查詢
CREATE OR REPLACE FUNCTION public.get_own_warehouse_ids()
RETURNS uuid[]
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT COALESCE(array_agg(id), ARRAY[]::uuid[])
  FROM public.warehouses
  WHERE code = 'own' OR type = '自有倉';
$$;

REVOKE ALL ON FUNCTION public.get_own_warehouse_ids() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.get_own_warehouse_ids() TO authenticated;

-- list_repair_parts_with_stock: 合併 parts + links + stock + specs 三支查詢
CREATE OR REPLACE FUNCTION public.list_repair_parts_with_stock()
RETURNS jsonb
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public, extensions
AS $$
DECLARE
  v_result jsonb;
  v_own_wh uuid[];
BEGIN
  v_own_wh := public.get_own_warehouse_ids();

  SELECT jsonb_agg(part_obj ORDER BY (part_obj->>'sort_order')::int, part_obj->>'name')
  INTO v_result
  FROM (
    SELECT jsonb_build_object(
      'id', rp.id,
      'device_model_id', rp.device_model_id,
      'name', rp.name,
      'description', rp.description,
      'supplier_id', rp.supplier_id,
      'default_unit_cost', rp.default_unit_cost,
      'default_unit_price', rp.default_unit_price,
      'is_active', rp.is_active,
      'sort_order', rp.sort_order,
      'version', rp.version,
      'device_model', CASE WHEN dm.id IS NOT NULL THEN jsonb_build_object('id', dm.id, 'name', dm.name) ELSE NULL END,
      'device_models', COALESCE((
        SELECT jsonb_agg(jsonb_build_object('id', dm2.id, 'name', dm2.name))
        FROM public.repair_part_device_models rpdm
        JOIN public.device_models dm2 ON dm2.id = rpdm.device_model_id
        WHERE rpdm.repair_part_id = rp.id
      ), '[]'::jsonb),
      'links', COALESCE((
        SELECT jsonb_agg(jsonb_build_object(
          'id', rpv.id,
          'repair_part_id', rpv.repair_part_id,
          'product_id', rpv.product_id,
          'variant_id', rpv.variant_id,
          'spec_label', rpv.spec_label,
          'is_default', rpv.is_default,
          'sort_order', rpv.sort_order,
          'product_name', p.name,
          'product_code', p.code,
          'variant_name', pv.name,
          'sku', pv.sku,
          'unit_cost', COALESCE(pv.wholesale_price, p.unified_wholesale_price, 0),
          'stock', COALESCE((
            SELECT SUM(pi.quantity)::int
            FROM public.product_inventory pi
            WHERE pi.product_id = rpv.product_id
              AND pi.variant_id IS NOT DISTINCT FROM rpv.variant_id
              AND pi.warehouse_id = ANY(v_own_wh)
          ), 0)
        ) ORDER BY rpv.sort_order)
        FROM public.repair_part_variants rpv
        JOIN public.products p ON p.id = rpv.product_id
        LEFT JOIN public.product_variants pv ON pv.id = rpv.variant_id
        WHERE rpv.repair_part_id = rp.id
      ), '[]'::jsonb),
      'spec_values', (
        SELECT jsonb_object_agg(esv.value->>'spec_name', esv.value)
        FROM public.entity_spec_values esv
        WHERE esv.entity_type = 'product'
          AND esv.entity_id = (SELECT rpv2.product_id FROM public.repair_part_variants rpv2 WHERE rpv2.repair_part_id = rp.id LIMIT 1)
          AND esv.deleted_at IS NULL
      )
    ) AS part_obj
    FROM public.repair_parts rp
    LEFT JOIN public.device_models dm ON dm.id = rp.device_model_id
  ) sub;

  RETURN COALESCE(v_result, '[]'::jsonb);
END;
$$;

REVOKE ALL ON FUNCTION public.list_repair_parts_with_stock() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.list_repair_parts_with_stock() TO authenticated;