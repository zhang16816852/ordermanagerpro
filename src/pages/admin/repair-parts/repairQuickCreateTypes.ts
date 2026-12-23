export interface TriggerDef {
  id: string;
  triggerValue: string;
  targetSpec: string;
  targetSpecId?: string;
  relationType: 'visibility' | 'quantity';
}

export interface SpecDef {
  id: string;
  name: string;
  options: string[];
  required?: boolean;
  triggers: TriggerDef[];
}

export interface CategoryDef {
  id: string;
  name: string;
  specs: SpecDef[];
}