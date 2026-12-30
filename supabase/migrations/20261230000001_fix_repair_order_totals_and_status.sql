-- 修復維修單建立時 total_price/parts_cost/total_cost/labor_fee 恆為 0 的問題
-- 以及 transition_repair_status 使用不存在的 status/changed_at 欄位的問題

-- 1. 重發 create_repair_order_with_items：品項插入後計算並回寫金額到 repair_orders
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
  v_total_price numeric := 0;
  v_parts_cost numeric := 0;
  v_labor_fee numeric := 0;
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
        COALESCE(v_item->>'item_type', 'part')::public.repair_item_type,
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

      -- 累計金額
      IF COALESCE(v_item->>'item_type', 'part') = 'part' THEN
        v_parts_cost := v_parts_cost + COALESCE((v_item->>'unit_cost')::numeric, 0) * COALESCE((v_item->>'quantity')::int, 1);
      ELSE
        v_labor_fee := v_labor_fee + COALESCE((v_item->>'unit_price')::numeric, 0) * COALESCE((v_item->>'quantity')::int, 1);
      END IF;
      v_total_price := v_total_price + COALESCE((v_item->>'unit_price')::numeric, 0) * COALESCE((v_item->>'quantity')::int, 1);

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
          NULL;
        END;
      END IF;
    END LOOP;
  END IF;

  -- 回寫金額到 repair_orders
  UPDATE public.repair_orders
  SET total_price = v_total_price,
      parts_cost = v_parts_cost,
      total_cost = v_parts_cost,
      labor_fee = v_labor_fee,
      updated_at = now()
  WHERE id = v_order_id;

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

-- 2. 修復 transition_repair_status
CREATE OR REPLACE FUNCTION public.transition_repair_status(
  p_order_id uuid,
  p_new_status text,
  p_actor uuid DEFAULT NULL
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, extensions
AS $$
DECLARE
  v_order record;
  v_allowed text[];
  v_actor uuid;
BEGIN
  v_actor := COALESCE(p_actor, auth.uid());

  IF NOT (public.has_role(v_actor, 'admin'::public.system_role)
          OR public.is_store_member(v_actor, (SELECT store_id FROM public.repair_orders WHERE id = p_order_id))) THEN
    RETURN jsonb_build_object('ok', false, 'reason', '無權限變更此維修單狀態');
  END IF;

  SELECT * INTO v_order FROM public.repair_orders WHERE id = p_order_id;
  IF NOT FOUND THEN
    RETURN jsonb_build_object('ok', false, 'reason', '維修單不存在');
  END IF;

  v_allowed := CASE v_order.status
    WHEN 'pending' THEN ARRAY['diagnosing','cancelled']
    WHEN 'diagnosing' THEN ARRAY['quoting','awaiting_approval','repairing','cancelled']
    WHEN 'quoting' THEN ARRAY['awaiting_approval','awaiting_parts','repairing','cancelled']
    WHEN 'awaiting_approval' THEN ARRAY['awaiting_parts','repairing','cancelled']
    WHEN 'awaiting_parts' THEN ARRAY['repairing','cancelled']
    WHEN 'repairing' THEN ARRAY['ready','cancelled']
    WHEN 'ready' THEN ARRAY['delivered','cancelled']
    ELSE ARRAY[]::text[]
  END;

  IF NOT (p_new_status = ANY(v_allowed)) THEN
    RETURN jsonb_build_object('ok', false, 'reason', '不允許從 ' || v_order.status || ' 轉為 ' || p_new_status);
  END IF;

  UPDATE public.repair_orders SET status = p_new_status::public.repair_order_status, updated_at = now() WHERE id = p_order_id;

  INSERT INTO public.repair_order_status_history (repair_order_id, from_status, to_status, changed_by, created_at)
  VALUES (p_order_id, v_order.status::text, p_new_status, v_actor, now());

  RETURN jsonb_build_object('ok', true, 'status', p_new_status);
END;
$$;

REVOKE ALL ON FUNCTION public.transition_repair_status(uuid, text, uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.transition_repair_status(uuid, text, uuid) TO authenticated;

-- 3. 回補既有維修單的金額欄位
UPDATE public.repair_orders ro
SET total_price = COALESCE((SELECT SUM(roi.unit_price * roi.quantity) FROM public.repair_order_items roi WHERE roi.repair_order_id = ro.id), 0),
    parts_cost = COALESCE((SELECT SUM(roi.unit_cost * roi.quantity) FROM public.repair_order_items roi WHERE roi.repair_order_id = ro.id AND roi.item_type = 'part'), 0),
    total_cost = COALESCE((SELECT SUM(roi.unit_cost * roi.quantity) FROM public.repair_order_items roi WHERE roi.repair_order_id = ro.id AND roi.item_type = 'part'), 0),
    labor_fee = COALESCE((SELECT SUM(roi.unit_price * roi.quantity) FROM public.repair_order_items roi WHERE roi.repair_order_id = ro.id AND roi.item_type = 'service'), 0),
    updated_at = now()
WHERE ro.total_price = 0 OR ro.total_price IS NULL;