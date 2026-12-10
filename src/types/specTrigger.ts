// Spec 觸發條件 DSL 的強型別定義（取代散落的 any）

export type SpecTriggerOperator = 'eq' | 'ne';
export type SpecTriggerOnValue = string | 'input' | '*';

export interface SpecTriggerConditionDsl {
  operator: SpecTriggerOperator;
  on_value: SpecTriggerOnValue;
  is_quantity_detail?: boolean;
}

export interface SpecTriggerRow {
  id?: string;
  source_spec_id: string;
  target_spec_id: string;
  relation_type: 'visibility' | 'quantity';
  condition_dsl: SpecTriggerConditionDsl | Record<string, never>;
  priority?: number | null;
  max_depth_limit?: number | null;
  created_at?: string | null;
}
