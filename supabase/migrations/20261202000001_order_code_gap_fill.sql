-- ============================================================
-- 20261202000001_order_code_gap_fill.sql
-- 訂單編號改遞補制（與 sales_notes / consignment_orders 一致），根治 23505 撞碼
-- ============================================================
-- 背景：generate_sequential_code() 的 orders 分支仍使用 system_sequences
--   累加計數器產號。計數器可能與實際 orders.code 脫鉤（AI/MCP 直接
--   寫入帶 code、刪除訂單、手動修改等），導致重複編號撞上
--   orders_code_unique（23505）。今日 order_261202 計數器列整列缺失、
--   但 OD26120200001 已存在，就是典型症狀。
-- 做法：改為遞補制——以既有 orders.code 為唯一真值，找「該日期」第一個
--   空缺號碼，pg_advisory_xact_lock 防並行。不再依賴 system_sequences
--   （舊 order_* 序列 key 成孤立、無害，與 consignment 做法一致）。
-- ============================================================
BEGIN;

CREATE OR REPLACE FUNCTION public.generate_sequential_code()
RETURNS TRIGGER AS $$
DECLARE
    v_prefix TEXT;
    v_date_part TEXT;
    v_seq_key TEXT;
    v_new_val INTEGER;
    v_store_code TEXT;
    v_padding INTEGER;
    v_should_generate BOOLEAN := FALSE;
BEGIN
    -- [判斷產號時機]
    IF TG_TABLE_NAME = 'orders' THEN
        -- 訂單：只有當狀態從 pending 變為 processing/shipped 時才給號
        -- (或是 INSERT 時直接就是 processing/shipped 狀態)
        IF (TG_OP = 'INSERT' AND NEW.status IN ('processing', 'shipped')) OR
           (TG_OP = 'UPDATE' AND OLD.status = 'pending' AND NEW.status IN ('processing', 'shipped')) THEN
            v_should_generate := TRUE;
        END IF;
    ELSIF TG_TABLE_NAME = 'sales_notes' THEN
        -- 銷貨單：只要不是 draft 狀態就給號
        IF (TG_OP = 'INSERT' AND NEW.status != 'draft') OR
           (TG_OP = 'UPDATE' AND OLD.status = 'draft' AND NEW.status != 'draft') THEN
            v_should_generate := TRUE;
        END IF;
    END IF;

    -- 已有單號或不符合產號條件則跳過
    IF NOT v_should_generate OR NEW.code IS NOT NULL THEN
        RETURN NEW;
    END IF;

    -- [產號邏輯]
    IF TG_TABLE_NAME = 'orders' THEN
        v_prefix := 'OD';
        v_date_part := to_char(NEW.created_at, 'YYMMDD');
        v_seq_key := 'order_' || v_date_part;
        v_padding := 5;

        -- 並行保護（遞補制）
        PERFORM pg_advisory_xact_lock(hashtext(v_seq_key));

        -- 遞補制：找第一個空缺號碼（以實際 orders.code 為唯一真值）
        SELECT COALESCE(
            (SELECT t.n
             FROM generate_series(1, 99999) t(n)
             WHERE NOT EXISTS (
                 SELECT 1 FROM public.orders o
                 WHERE o.code = v_prefix || v_date_part || lpad(t.n::text, v_padding, '0')
                   AND (TG_OP = 'INSERT' OR o.id != NEW.id)
             )
             ORDER BY t.n
             LIMIT 1),
            1
        ) INTO v_new_val;

        NEW.code := v_prefix || v_date_part || lpad(v_new_val::text, v_padding, '0');
    ELSIF TG_TABLE_NAME = 'sales_notes' THEN
        v_prefix := 'SL';
        v_date_part := to_char(NEW.created_at, 'YYMM');
        SELECT COALESCE(code, substring(id::text, 1, 4)) INTO v_store_code
        FROM public.stores
        WHERE id = NEW.store_id;
        v_seq_key := 'sales_' || v_date_part || '_' || NEW.store_id;
        v_prefix := v_prefix || v_date_part || COALESCE(v_store_code, 'UNK');
        v_padding := 4;

        -- 銷貨單：遞補制，找第一個空缺號碼
        PERFORM pg_advisory_xact_lock(hashtext(v_seq_key));

        SELECT COALESCE(
            (SELECT t.n FROM generate_series(1, 9999) t(n)
             WHERE NOT EXISTS (
                 SELECT 1 FROM public.sales_notes sn
                 WHERE sn.code = v_prefix || lpad(t.n::text, v_padding, '0')
                   AND sn.store_id = NEW.store_id
                   AND (TG_OP = 'INSERT' OR sn.id != NEW.id)
             )
             ORDER BY t.n
             LIMIT 1),
            1
        ) INTO v_new_val;

        NEW.code := v_prefix || lpad(v_new_val::text, v_padding, '0');
    END IF;

    RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

-- 觸發器維持 BEFORE INSERT OR UPDATE（不動）
DROP TRIGGER IF EXISTS trg_orders_generate_code ON public.orders;
CREATE TRIGGER trg_orders_generate_code
BEFORE INSERT OR UPDATE ON public.orders
FOR EACH ROW
EXECUTE FUNCTION public.generate_sequential_code();

DROP TRIGGER IF EXISTS trg_sales_notes_generate_code ON public.sales_notes;
CREATE TRIGGER trg_sales_notes_generate_code
BEFORE INSERT OR UPDATE ON public.sales_notes
FOR EACH ROW
EXECUTE FUNCTION public.generate_sequential_code();

COMMIT;
