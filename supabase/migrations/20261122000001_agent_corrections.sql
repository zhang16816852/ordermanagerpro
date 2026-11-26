-- agent_corrections: 人工校正紀錄（訂單建立助手學習迴圈的資料來源）
-- 由 MCP Server (record_correction) 寫入；RLS：admin 可讀寫，service role 可 insert。

CREATE TABLE IF NOT EXISTS public.agent_corrections (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  agent_id TEXT NOT NULL DEFAULT 'order-assistant',
  user_input TEXT NOT NULL,
  agent_preview JSONB NOT NULL,
  human_final JSONB NOT NULL,
  diff JSONB NOT NULL DEFAULT '{}'::jsonb,
  correction_type TEXT NOT NULL DEFAULT 'other'
    CHECK (correction_type IN ('item','qty','price','store','reject','other')),
  corrected_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  skill_version TEXT,
  evolved BOOLEAN NOT NULL DEFAULT false,
  evolved_at TIMESTAMPTZ,
  evolution_batch_id UUID
);

CREATE INDEX IF NOT EXISTS idx_agent_corrections_agent_created
  ON public.agent_corrections (agent_id, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_agent_corrections_unprocessed
  ON public.agent_corrections (agent_id, evolved, created_at)
  WHERE evolved = false;

ALTER TABLE public.agent_corrections ENABLE ROW LEVEL SECURITY;

-- admin 全權
DROP POLICY IF EXISTS agent_corrections_admin_all ON public.agent_corrections;
CREATE POLICY agent_corrections_admin_all
  ON public.agent_corrections
  FOR ALL
  TO authenticated
  USING (public.has_role(auth.uid(), 'admin'::public.system_role))
  WITH CHECK (public.has_role(auth.uid(), 'admin'::public.system_role));

-- service role / authenticated 可 insert（MCP server 以 admin JWT 呼叫）
DROP POLICY IF EXISTS agent_corrections_insert ON public.agent_corrections;
CREATE POLICY agent_corrections_insert
  ON public.agent_corrections
  FOR INSERT
  TO authenticated
  WITH CHECK (true);

COMMENT ON TABLE public.agent_corrections IS
  '訂單建立助手人工校正紀錄；Hermes evolution job 以 evolved=false 為觸發來源。';

-- 輔助：標記一批校正為已演化
CREATE OR REPLACE FUNCTION public.mark_corrections_evolved(
  p_ids UUID[],
  p_batch_id UUID DEFAULT gen_random_uuid()
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_count INT;
BEGIN
  IF NOT public.has_role(auth.uid(), 'admin'::public.system_role) THEN
    RETURN jsonb_build_object('ok', false, 'reason', '僅管理員可標記演化');
  END IF;

  UPDATE public.agent_corrections
  SET evolved = true,
      evolved_at = now(),
      evolution_batch_id = p_batch_id
  WHERE id = ANY(p_ids)
    AND evolved = false;

  GET DIAGNOSTICS v_count = ROW_COUNT;

  RETURN jsonb_build_object('ok', true, 'updated', v_count, 'batch_id', p_batch_id);
END;
$$;

REVOKE ALL ON FUNCTION public.mark_corrections_evolved(UUID[], UUID) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.mark_corrections_evolved(UUID[], UUID) TO authenticated;