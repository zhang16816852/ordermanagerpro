-- transition_repair_status: 伺服器端守門的維修單狀態轉移 + 稽核軌跡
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

  -- 允許的轉移（線性 + 取消）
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

  UPDATE public.repair_orders SET status = p_new_status, updated_at = now() WHERE id = p_order_id;

  INSERT INTO public.repair_order_status_history (repair_order_id, status, changed_by, changed_at)
  VALUES (p_order_id, p_new_status, v_actor, now());

  RETURN jsonb_build_object('ok', true, 'status', p_new_status);
END;
$$;

REVOKE ALL ON FUNCTION public.transition_repair_status(uuid, text, uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.transition_repair_status(uuid, text, uuid) TO authenticated;