-- 批次下單：將多張 draft 採購單一次原子性轉為 ordered
-- 取代原本逐張呼叫 update_purchase_order_with_items 的 header-only update，
-- 改為單一 SQL UPDATE，避免部分成功、並回傳被跳過的 ids 供前端提示。
CREATE OR REPLACE FUNCTION public.batch_order_purchase_orders(p_order_ids uuid[])
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, extensions
AS 
DECLARE
  v_total int;
  v_done int;
  v_skipped int;
  v_skipped_ids uuid[];
BEGIN
  IF NOT has_role(auth.uid(), 'admin'::public.system_role) THEN
    RETURN jsonb_build_object('ok', false, 'reason', '僅管理員可批次下單');
  END IF;

  IF p_order_ids IS NULL OR array_length(p_order_ids, 1) IS NULL THEN
    RETURN jsonb_build_object('ok', true, 'done', 0, 'skipped', 0, 'skipped_ids', '[]'::jsonb);
  END IF;

  SELECT count(*) INTO v_total FROM public.purchase_orders WHERE id = ANY(p_order_ids);
  SELECT count(*) INTO v_done FROM public.purchase_orders WHERE id = ANY(p_order_ids) AND status = 'draft';

  SELECT coalesce(array_agg(id), '{}'::uuid[]) INTO v_skipped_ids
    FROM public.purchase_orders
   WHERE id = ANY(p_order_ids) AND status <> 'draft';

  UPDATE public.purchase_orders
     SET status = 'ordered',
         updated_at = now()
   WHERE id = ANY(p_order_ids)
     AND status = 'draft';

  v_skipped := v_total - v_done;

  RETURN jsonb_build_object('ok', true, 'done', v_done, 'skipped', v_skipped,
    'skipped_ids', to_jsonb(v_skipped_ids));
END;
;

REVOKE ALL ON FUNCTION public.batch_order_purchase_orders(uuid[]) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.batch_order_purchase_orders(uuid[]) TO authenticated;
