-- 集運倉運費多幣別支援
-- 1. create_consolidation_shipment 新增 p_freight_currency / p_freight_exchange_rate
-- 2. update_consolidation_shipment 新增 p_freight_currency / p_freight_exchange_rate

-- Drop old signatures to avoid overload
DROP FUNCTION IF EXISTS public.create_consolidation_shipment(text, date, text, text, text, text);
DROP FUNCTION IF EXISTS public.update_consolidation_shipment(uuid, text, date, text, text, text, text, text, numeric, numeric);

-- Recreate create_consolidation_shipment with currency params
CREATE OR REPLACE FUNCTION public.create_consolidation_shipment(
  p_name text,
  p_date date DEFAULT CURRENT_DATE,
  p_warehouse_name text DEFAULT NULL,
  p_customs_clearance_number text DEFAULT NULL,
  p_shipping_type text DEFAULT 'sea_fast',
  p_note text DEFAULT NULL,
  p_freight_currency text DEFAULT 'TWD',
  p_freight_exchange_rate numeric DEFAULT 1
) RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public', 'extensions'
AS $$
DECLARE
  v_id uuid;
  v_code text;
  v_uid uuid := auth.uid();
BEGIN
  IF NOT has_role(v_uid, 'admin'::system_role) THEN
    RETURN jsonb_build_object('ok', false, 'reason', '僅管理員可建立集運單');
  END IF;

  v_code := 'CON-' || to_char(p_date, 'YYYYMMDD') || '-' || lpad((SELECT COALESCE(MAX(CAST(SUBSTRING(code FROM 12) AS integer)), 0) + 1 FROM consolidation_shipments WHERE code LIKE 'CON-' || to_char(p_date, 'YYYYMMDD') || '-%')::text, 3, '0');

  INSERT INTO consolidation_shipments (code, name, date, warehouse_name, customs_clearance_number, shipping_type, note, status, created_by, freight_currency, freight_exchange_rate)
  VALUES (v_code, p_name, p_date, p_warehouse_name, p_customs_clearance_number, p_shipping_type, p_note, 'draft', v_uid, p_freight_currency, p_freight_exchange_rate)
  RETURNING id INTO v_id;

  RETURN jsonb_build_object('ok', true, 'id', v_id, 'code', v_code);
END;
$$;

-- Recreate update_consolidation_shipment with currency params
CREATE OR REPLACE FUNCTION public.update_consolidation_shipment(
  p_id uuid,
  p_name text DEFAULT NULL,
  p_date date DEFAULT NULL,
  p_warehouse_name text DEFAULT NULL,
  p_customs_clearance_number text DEFAULT NULL,
  p_shipping_type text DEFAULT NULL,
  p_status text DEFAULT NULL,
  p_note text DEFAULT NULL,
  p_consolidation_total_weight numeric DEFAULT NULL,
  p_freight_amount numeric DEFAULT NULL,
  p_freight_currency text DEFAULT NULL,
  p_freight_exchange_rate numeric DEFAULT NULL
) RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public', 'extensions'
AS $$
BEGIN
  IF NOT has_role(auth.uid(), 'admin'::system_role) THEN
    RETURN jsonb_build_object('ok', false, 'reason', '僅管理員可編輯集運單');
  END IF;

  UPDATE consolidation_shipments SET
    name = COALESCE(p_name, name),
    date = COALESCE(p_date, date),
    warehouse_name = COALESCE(p_warehouse_name, warehouse_name),
    customs_clearance_number = COALESCE(p_customs_clearance_number, customs_clearance_number),
    shipping_type = COALESCE(p_shipping_type, shipping_type),
    status = COALESCE(p_status, status),
    note = COALESCE(p_note, note),
    consolidation_total_weight = COALESCE(p_consolidation_total_weight, consolidation_total_weight),
    freight_amount = COALESCE(p_freight_amount, freight_amount),
    freight_currency = COALESCE(p_freight_currency, freight_currency),
    freight_exchange_rate = COALESCE(p_freight_exchange_rate, freight_exchange_rate)
  WHERE id = p_id;

  RETURN jsonb_build_object('ok', true);
END;
$$;

REVOKE ALL ON FUNCTION public.create_consolidation_shipment(text, date, text, text, text, text, text, numeric) FROM public, anon;
REVOKE ALL ON FUNCTION public.update_consolidation_shipment(uuid, text, date, text, text, text, text, text, numeric, numeric, text, numeric) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.create_consolidation_shipment(text, date, text, text, text, text, text, numeric) TO authenticated;
GRANT EXECUTE ON FUNCTION public.update_consolidation_shipment(uuid, text, date, text, text, text, text, text, numeric, numeric, text, numeric) TO authenticated;