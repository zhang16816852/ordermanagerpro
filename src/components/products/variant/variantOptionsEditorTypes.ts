import type { OptionGroupInput, OptionGroupSuggestion } from '@/utils/variantGeneration';

export interface VariantOptionsEditorProps {
  groups: OptionGroupInput[];
  onChange: (groups: OptionGroupInput[]) => void;
  suggestions?: OptionGroupSuggestion[];
  suggestionsLoading?: boolean;
  onImportSuggestion?: (sug: OptionGroupSuggestion) => void;
  onImportAllSuggestions?: () => void;
  selectedValueIds?: Record<string, string>;
  onSelectValue?: (groupId: string, valueId: string) => void;
}