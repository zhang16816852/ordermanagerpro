-- Phase 3 (6.3): Spec 版本化
-- 為 specification_definitions 新增 version 欄位，每次 UPDATE 自動 +1。
-- entity_spec_values 記錄所用 spec version（可選，先加欄位）。

ALTER TABLE specification_definitions
  ADD COLUMN IF NOT EXISTS version INT NOT NULL DEFAULT 1;

-- entity_spec_values 若存在則加 spec_version 欄位
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'entity_spec_values') THEN
    ALTER TABLE entity_spec_values ADD COLUMN IF NOT EXISTS spec_version INT;
  END IF;
END $$;

-- bump trigger: UPDATE 時 version +1
CREATE OR REPLACE FUNCTION bump_spec_version()
RETURNS TRIGGER AS $$
BEGIN
  IF TG_OP = 'UPDATE' THEN
    NEW.version = OLD.version + 1;
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_spec_version_bump ON specification_definitions;
CREATE TRIGGER trg_spec_version_bump
  BEFORE UPDATE ON specification_definitions
  FOR EACH ROW EXECUTE FUNCTION bump_spec_version();
