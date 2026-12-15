-- delete_repair_part_if_safe: 守門刪除維修零件型錄
-- 檢查 repair_order_items.repair_part_id、repair_part_variants 引用，任一命中擋下
CREATE OR REPLACE FUNCTION public.delete_repair_part_if_safe(p_part_id uuid)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, extensions
AS $$
DECLARE
  v_adopted jsonb := '[]'::jsonb;
  v_cnt int;
  v_label text;
BEGIN
  IF NOT public.has_role(auth.uid(), 'admin'::public.system_role) THEN
    RETURN jsonb_build_object('ok', false, 'reason', '僅管理員可刪除維修零件');
  END IF;

  -- repair_order_items 引用
  SELECT count(*) INTO v_cnt FROM public.repair_order_items WHERE repair_part_id = p_part_id;
  IF v_cnt > 0 THEN
    v_adopted := v_adopted || jsonb_build_object('kind', 'repair_order_item', 'label', '維修單品項 ×' || v_cnt);
  END IF;

  -- repair_part_variants 引用（庫存商品連結）
  SELECT count(*) INTO v_cnt FROM public.repair_part_variants WHERE repair_part_id = p_part_id;
  IF v_cnt > 0 THEN
    v_adopted := v_adopted || jsonb_build_object('kind', 'repair_part_variant', 'label', '庫存商品連結 ×' || v_cnt);
  END IF;

  IF jsonb_array_length(v_adopted) > 0 THEN
    RETURN jsonb_build_object('ok', false, 'reason', '此零件仍被引用，無法刪除', 'adopted_by', v_adopted);
  END IF;

  DELETE FROM public.repair_parts WHERE id = p_part_id;
  IF NOT FOUND THEN
    RETURN jsonb_build_object('ok', false, 'reason', '零件不存在');
  END IF;
  RETURN jsonb_build_object('ok', true);
END;
$$;

REVOKE ALL ON FUNCTION public.delete_repair_part_if_safe(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.delete_repair_part_if_safe(uuid) TO authenticated;