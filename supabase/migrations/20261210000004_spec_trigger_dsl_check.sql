-- Phase 4 (6.4): 觸發條件 DSL 強型別 CHECK constraint
-- 確保 condition_dsl 結構符合 SpecTriggerConditionDsl 介面。

ALTER TABLE specification_triggers
  ADD CONSTRAINT chk_condition_dsl_structure
  CHECK (
    (relation_type = 'quantity' AND condition_dsl = '{}'::jsonb)
    OR
    (relation_type = 'visibility' AND
     condition_dsl ? 'operator' AND
     condition_dsl ? 'on_value' AND
     condition_dsl->>'operator' IN ('eq','ne'))
  );
