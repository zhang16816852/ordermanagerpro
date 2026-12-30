-- create_repair_order_with_items: 單一交易建立維修單 + 品項 + 檢查表
CREATE OR REPLACE FUNCTION public.create_repair_order_with_items(
  p_store_id uuid,
  p_customer_name text,
  p_customer_phone text,
  p_customer_email text,
  p_customer_notes text,
  p_status text,
  p_assigned_to uuid,
  p_source_store_id uuid,
  p_order_date date,
  p_device_model_id uuid,
  p_device_lock_type text,
  p_device_passcode text,
  p_device_passcode_pattern text,
  p_discount numeric,
  p_items jsonb,
  p_checklists jsonb,
  p_created_by uuid
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, extensions
AS $$
DECLARE
  v_order_id uuid;
  v_item jsonb;
  v_check jsonb;
  v_item_id uuid;
BEGIN
  IF NOT (public.has_role(auth.uid(), 'admin'::public.system_role)
          OR public.is_store_member(auth.uid(), p_store_id)) THEN
    RETURN jsonb_build_object('ok', false, 'reason', '無權限建立維修單');
  END IF;

  INSERT INTO public.repair_orders (
    store_id, customer_name, customer_phone, customer_email, customer_notes,
    status, assigned_to, source_store_id, order_date,
    device_model_id, device_lock_type, device_passcode, device_passcode_pattern,
    discount, created_at, updated_at
  ) VALUES (
    p_store_id, p_customer_name, p_customer_phone, p_customer_email, p_customer_notes,
    COALESCE(p_status, 'pending')::public.repair_order_status, p_assigned_to, p_source_store_id, COALESCE(p_order_date, CURRENT_DATE),
    p_device_model_id, COALESCE(p_device_lock_type, 'none'), p_device_passcode, p_device_passcode_pattern,
    COALESCE(p_discount, 0), now(), now()
  ) RETURNING id INTO v_order_id;

  -- 品項
  IF p_items IS NOT NULL AND jsonb_typeof(p_items) = 'array' THEN
    FOR v_item IN SELECT * FROM jsonb_array_elements(p_items) LOOP
      INSERT INTO public.repair_order_items (
        repair_order_id, item_type, product_id, variant_id, repair_part_id,
        part_name, service_name, description, quantity, unit_cost, unit_price,
        purchase_order_item_id, is_stock_deducted, sort_order
      ) VALUES (
        v_order_id,
        COALESCE(v_item->>'item_type', 'part'),
        NULLIF(v_item->>'product_id', '')::uuid,
        NULLIF(v_item->>'variant_id', '')::uuid,
        NULLIF(v_item->>'repair_part_id', '')::uuid,
        v_item->>'part_name',
        v_item->>'service_name',
        v_item->>'description',
        COALESCE((v_item->>'quantity')::int, 1),
        COALESCE((v_item->>'unit_cost')::numeric, 0),
        COALESCE((v_item->>'unit_price')::numeric, 0),
        NULLIF(v_item->>'purchase_order_item_id', '')::uuid,
        COALESCE((v_item->>'is_stock_deducted')::boolean, false),
        COALESCE((v_item->>'sort_order')::int, 0)
      ) RETURNING id INTO v_item_id;

      -- admin 模式下零件自動扣庫存（僅新插入）
      IF COALESCE(v_item->>'item_type', 'part') = 'part'
         AND NULLIF(v_item->>'product_id', '') IS NOT NULL
         AND COALESCE((v_item->>'is_stock_deducted')::boolean, false) = false
         AND public.has_role(auth.uid(), 'admin'::public.system_role) THEN
        BEGIN
          PERFORM public.deduct_repair_part_stock(
            v_order_id, v_item_id,
            (v_item->>'product_id')::uuid,
            NULLIF(v_item->>'variant_id', '')::uuid,
            COALESCE((v_item->>'quantity')::int, 1),
            auth.uid(),
            NULLIF(v_item->>'purchase_order_item_id', '')::uuid
          );
          UPDATE public.repair_order_items SET is_stock_deducted = true WHERE id = v_item_id;
        EXCEPTION WHEN OTHERS THEN
          -- 扣庫存失敗不阻擋建單，但標記未扣
          NULL;
        END;
      END IF;
    END LOOP;
  END IF;

  -- 檢查表
  IF p_checklists IS NOT NULL AND jsonb_typeof(p_checklists) = 'array' THEN
    FOR v_check IN SELECT * FROM jsonb_array_elements(p_checklists) LOOP
      INSERT INTO public.repair_device_checklists (
        repair_order_id, category, item_name, is_checked, note, sort_order, store_id
      ) VALUES (
        v_order_id,
        COALESCE(v_check->>'category', 'appearance'),
        v_check->>'item_name',
        COALESCE((v_check->>'is_checked')::boolean, false),
        v_check->>'note',
        COALESCE((v_check->>'sort_order')::int, 0),
        p_store_id
      );
    END LOOP;
  END IF;

  -- status history
  INSERT INTO public.repair_order_status_history (repair_order_id, from_status, to_status, changed_by, created_at)
  VALUES (v_order_id, NULL, COALESCE(p_status, 'pending')::text, COALESCE(p_created_by, auth.uid()), now());

  RETURN jsonb_build_object('ok', true, 'id', v_order_id);
EXCEPTION WHEN OTHERS THEN
  RETURN jsonb_build_object('ok', false, 'reason', SQLERRM);
END;
$$;

REVOKE ALL ON FUNCTION public.create_repair_order_with_items(uuid, text, text, text, text, text, uuid, uuid, date, uuid, text, text, text, numeric, jsonb, jsonb, uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.create_repair_order_with_items(uuid, text, text, text, text, text, uuid, uuid, date, uuid, text, text, text, numeric, jsonb, jsonb, uuid) TO authenticated;