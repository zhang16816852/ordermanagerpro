import { useState, useMemo, useCallback, useEffect } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { supabase } from '@/integrations/supabase/client';
import {
  DndContext,
  closestCenter,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  DragEndEvent,
} from '@dnd-kit/core';
import {
  arrayMove,
  SortableContext,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
  horizontalListSortingStrategy,
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { GripVertical, ArrowLeft, Sparkles, Plus, Trash2, X, Pencil, Check, Link2, ChevronDown, ChevronRight } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { toast } from 'sonner';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Switch } from '@/components/ui/switch';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { ModelPicker } from '@/components/repair/ModelPicker';
import { SortableSpecField, SortableSelectedTag } from './repairQuickCreatePrimitives';
const MOCK_VERSIONS: string[] = [];
import { RepairPartLinksEditor } from '@/components/repair/RepairPartLinksEditor';
import { useDeviceModels } from '@/hooks/useDeviceModels';
import { useQuickCreateRepairPart } from '@/hooks/useQuickCreateRepairPart';
import { useRepairParts, useRepairPartMutations } from '@/hooks/useRepairParts';
import { useSpecStore } from '@/store/useSpecStore';
import { useCategorySpecs } from '@/hooks/useCategorySpecs';
import { useRepairPartCategories } from '@/hooks/useRepairPartCategories';

import { TriggerDef, SpecDef, CategoryDef } from "./repairQuickCreateTypes";

// (primitives imported at top)

export default function QuickCreatePrototype({ onCreated, onSaved, editingId: editingIdProp, initialDeviceModelId }: { onCreated?: (partId: any) => void; onSaved?: () => void; editingId?: string | null; initialDeviceModelId?: string | null } = {}) {
  const { id: editId } = useParams<{ id?: string }>();
  const [searchParams] = useSearchParams();
  const idFromQuery = searchParams.get('id');
  // 當以 dialog 形式嵌入（editingIdProp 有傳入，含 null）時，忽略 URL 參數，避免誤把父路由的 :id 當成零件 id
  const editingId = editingIdProp !== undefined ? editingIdProp : (editId || idFromQuery);
  const isEdit = !!editingId;

  const { data: models } = useDeviceModels();
  const { createMutation } = useQuickCreateRepairPart();
  const { parts } = useRepairParts();
  const { updateMutation } = useRepairPartMutations();
  const editingPart = isEdit ? parts.find(p => p.id === editingId) || null : null;

  const { refreshIfStale, forceRefreshSpecs, specMap } = useSpecStore();
  const [selectedCategoryIds, setSelectedCategoryIds] = useState<string[]>([]);

  // 載入全域 spec engine
  useEffect(() => {
    refreshIfStale(false);
  }, [refreshIfStale]);

  // 維修零件分類（只顯示 is_repair_part = true 的分類）
  const { categories: repairCategoriesRaw, isLoading: categoriesLoading } = useRepairPartCategories();
  const repairCategories = useMemo(
    () =>
      (repairCategoriesRaw || []).map((c: any) => ({
        id: c.id,
        name: c.name,
        specs: [] as SpecDef[],
      })),
    [repairCategoriesRaw],
  );

  // 全域 spec definitions（原始唯讀來源）
  const { data: globalSpecs } = useCategorySpecs(selectedCategoryIds, {
    includeAncestors: true,
    includeTriggerDownstream: true,
  });

  // 規格值（統一以 spec.id 為 key）與本地編輯 overlay（避免被 DB 重繪覆蓋）
  const [specValues, setSpecValues] = useState<Record<string, string[]>>({});
  const [specValueOrder, setSpecValueOrder] = useState<Record<string, string[]>>({});
  const [specOrder, setSpecOrder] = useState<string[]>([]);
  const [newSpecName, setNewSpecName] = useState('');
  const [newOptionInputs, setNewOptionInputs] = useState<Record<string, string>>({});
  const [customSpecs, setCustomSpecs] = useState<SpecDef[]>([]);
  const [removedSpecIds, setRemovedSpecIds] = useState<string[]>([]);
  const [renamedSpecNames, setRenamedSpecNames] = useState<Record<string, string>>({});
  const [customOptions, setCustomOptions] = useState<Record<string, string[]>>({});
  const [removedOptions, setRemovedOptions] = useState<Record<string, string[]>>({});
  const [addedTriggers, setAddedTriggers] = useState<Record<string, TriggerDef[]>>({});
  const [removedTriggerIds, setRemovedTriggerIds] = useState<Record<string, string[]>>({});
  const [editingSpecId, setEditingSpecId] = useState<string | null>(null);
  const [editingSpecName, setEditingSpecName] = useState('');
  const [customInput, setCustomInput] = useState<Record<string, string>>({});

  const [deviceModelIds, setDeviceModelIds] = useState<string[]>([]);
  useEffect(() => {
    if (!isEdit && initialDeviceModelId && deviceModelIds.length === 0) {
      setDeviceModelIds([initialDeviceModelId]);
    }
  }, [isEdit, initialDeviceModelId]); // eslint-disable-line react-hooks/exhaustive-deps
  const [defaultCost, setDefaultCost] = useState(0);
  const [defaultPrice, setDefaultPrice] = useState(0);
  const [version, setVersion] = useState('');
  const [versionInput, setVersionInput] = useState('');
  const [createProduct, setCreateProduct] = useState(true);
  const [variantSpecs, setVariantSpecs] = useState('');
  // 多變體 option group 管理
  const [optionGroups, setOptionGroups] = useState<{ name: string; values: string[] }[]>([]);
  const [newGroupInput, setNewGroupInput] = useState('');
  const [editLinks, setEditLinks] = useState<import('@/hooks/useRepairParts').RepairPartLinkInput[]>([]);
  const [createLinks, setCreateLinks] = useState<import('@/hooks/useRepairParts').RepairPartLinkInput[]>([]);
  const [nameOverride, setNameOverride] = useState('');
  const [nameError, setNameError] = useState<string | null>(null);
  const [nameAuto, setNameAuto] = useState(true);
  const [expandedTriggers, setExpandedTriggers] = useState<Record<string, boolean>>({});
  const [newTriggerState, setNewTriggerState] = useState<Record<string, { triggerValue: string; targetSpec: string; relationType: 'visibility' | 'quantity' }>>({});

  // 編輯模式：預填基本欄位
  useEffect(() => {
    if (!editingPart) return;
    setNameOverride(editingPart.name || '');
    setNameAuto(false);

    setDefaultCost(editingPart.default_unit_cost || 0);
    setDefaultPrice(editingPart.default_unit_price || 0);
    setVersion(editingPart.version || '');
    const modelIds = (editingPart.device_models && editingPart.device_models.length > 0)
      ? editingPart.device_models.map((m: any) => m.id)
      : (editingPart.device_model_id ? [editingPart.device_model_id] : []);
    setDeviceModelIds(modelIds);

    setEditLinks((editingPart.links || []).map((l: any) => ({
      id: l.id || null,
      product_id: l.product_id,
      variant_id: l.variant_id || null,
      spec_label: l.spec_label || null,
      is_default: !!l.is_default,
    })));

    // 編輯模式：載入分類與規格（使用 cancelled 避免快速切換時舊回應覆寫）
    let cancelled = false;
    const productId = editingPart.links && editingPart.links.length > 0 ? editingPart.links[0].product_id : null;
    if (productId) {
      (async () => {
        try {
          const [{ data: catLinks }, { data: specRows }] = await Promise.all([
            (supabase as any).from('product_category_links').select('category_id').eq('product_id', productId),
            (supabase as any).from('entity_spec_values').select('spec_id, value').eq('entity_id', productId).eq('entity_type', 'product').is('deleted_at', null),
          ]);
          if (cancelled) return;
          const catIds = (catLinks || []).map((c: any) => c.category_id);
          if (catIds.length > 0) setSelectedCategoryIds(catIds);
          const sv: Record<string, string[]> = {};
          (specRows || []).forEach((r: any) => {
            if (!r.spec_id || r.value === null || r.value === undefined) return;
            const v = r.value;
            sv[r.spec_id] = Array.isArray(v) ? v.map(String) : [String(v)];
          });
          setSpecValues(sv);
        } catch (e) {
          console.warn('載入編輯資料失敗', e);
        }
      })();
    } else {
      setSpecValues({});
    }
    return () => { cancelled = true; };
  }, [editingPart]);

  const selectedCategories = useMemo(
    () => repairCategories.filter(c => selectedCategoryIds.includes(c.id)),
    [selectedCategoryIds, repairCategories],
  );

  // 純計算：由 DB globalSpecs + 本地 overlay + customSpecs 組合，無 useEffect 迴圈
  const allSpecDefs = useMemo<SpecDef[]>(() => {
    const removedSet = new Set(removedSpecIds);
    const resolveSpecName = (idOrName: string) =>
      renamedSpecNames[idOrName] ||
      customSpecs.find(cs => cs.id === idOrName)?.name ||
      specMap.get(idOrName)?.name ||
      idOrName;

    const buildOptions = (specId: string, baseOptions: string[]) => {
      const removedOptSet = new Set(removedOptions[specId] || []);
      const merged = [...baseOptions, ...(customOptions[specId] || [])];
      const unique: string[] = [];
      for (const opt of merged) {
        if (!removedOptSet.has(opt) && !unique.includes(opt)) unique.push(opt);
      }
      return unique;
    };

    const buildTriggers = (specId: string, baseTriggers: TriggerDef[]) => {
      const removedTrigSet = new Set(removedTriggerIds[specId] || []);
      const extra = addedTriggers[specId] || [];
      return [...baseTriggers, ...extra]
        .filter(t => !removedTrigSet.has(t.id))
        .map(t => ({
          ...t,
          targetSpec: t.targetSpecId ? resolveSpecName(t.targetSpecId) : resolveSpecName(t.targetSpec),
        }));
    };

    const fromDb: SpecDef[] = (globalSpecs || [])
      .filter((s: any) => !removedSet.has(s.id))
      .map((s: any) => {
        const rawTriggers = (s.logicConfig?.triggers || s.logic_config?.triggers || []) as any[];
        const flattened: TriggerDef[] = rawTriggers.flatMap((t: any) => {
          const targets = Array.isArray(t.targets) ? t.targets : [];
          return targets
            .filter((tg: any) => tg && tg.id)
            .map((tg: any) => {
              const targetId = String(tg.id);
              const isQty = t.type === 'quantity' || !!tg.is_quantity_detail;
              return {
                id: `${s.id}-${isQty ? 'qty' : 'vis'}-${t.on_value || ''}-${targetId}`,
                triggerValue: t.on_value || '',
                targetSpec: resolveSpecName(targetId),
                targetSpecId: targetId,
                relationType: isQty ? 'quantity' as const : 'visibility' as const,
              };
            });
        });

        return {
          id: s.id,
          name: renamedSpecNames[s.id] || s.name,
          options: buildOptions(s.id, Array.isArray(s.options) ? s.options : []),
          required: s.required || false,
          triggers: buildTriggers(s.id, flattened),
        };
      });

    const fromCustom: SpecDef[] = customSpecs
      .filter(s => !removedSet.has(s.id))
      .map(s => ({
        ...s,
        options: buildOptions(s.id, s.options || []),
        triggers: buildTriggers(s.id, s.triggers || []),
      }));

    return [...fromDb, ...fromCustom];
  }, [
    globalSpecs,
    customSpecs,
    removedSpecIds,
    renamedSpecNames,
    customOptions,
    removedOptions,
    addedTriggers,
    removedTriggerIds,
    specMap,
  ]);

  const orderedSpecs = useMemo(() => {
    if (specOrder.length === 0) return allSpecDefs;
    const map = new Map(allSpecDefs.map(s => [s.id, s]));
    const ordered = specOrder.map(id => map.get(id)).filter(Boolean) as SpecDef[];
    allSpecDefs.forEach(s => {
      if (!specOrder.includes(s.id)) ordered.push(s);
    });
    return ordered;
  }, [allSpecDefs, specOrder]);

  // 連動：spec 是否可見，由其他 spec 的 visibility triggers 決定
  const visibleSpecs = useMemo(() => {
    return orderedSpecs.filter(spec => {
      const incomingTriggers = orderedSpecs.flatMap(s =>
        s.triggers
          .filter(t => {
            if (t.relationType === 'quantity') return false;
            if (t.targetSpecId) return t.targetSpecId === spec.id;
            return t.targetSpec === spec.name || t.targetSpec === spec.id;
          })
          .map(t => ({ sourceSpecId: s.id, trigger: t }))
      );
      if (incomingTriggers.length === 0) return true;
      return incomingTriggers.some(({ sourceSpecId, trigger }) => {
        const sourceVal = specValues[sourceSpecId];
        if (!sourceVal || sourceVal.length === 0) return false;
        return sourceVal.includes(trigger.triggerValue);
      });
    });
  }, [orderedSpecs, specValues]);

  const sensors = useSensors(
    useSensor(PointerSensor),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    if (!over || active.id === over.id) return;
    const oldIndex = visibleSpecs.findIndex(s => s.id === active.id);
    const newIndex = visibleSpecs.findIndex(s => s.id === over.id);
    if (oldIndex === -1 || newIndex === -1) return;
    const reorderedVisible = arrayMove(visibleSpecs.map(s => s.id), oldIndex, newIndex);
    const visibleSet = new Set(reorderedVisible);
    const hiddenIds = orderedSpecs.map(s => s.id).filter(id => !visibleSet.has(id));
    setSpecOrder([...reorderedVisible, ...hiddenIds]);
  };

  const toggleCategory = (catId: string) => {
    setSelectedCategoryIds(prev =>
      prev.includes(catId) ? prev.filter(id => id !== catId) : [...prev, catId],
    );
  };

  const toggleSpecValue = (specId: string, value: string) => {
    setSpecValues(prev => {
      const next = { ...prev };
      const cur = next[specId] || [];
      if (cur.includes(value)) {
        const filtered = cur.filter(v => v !== value);
        if (filtered.length > 0) next[specId] = filtered;
        else delete next[specId];
      } else {
        next[specId] = [...cur, value];
      }
      return next;
    });
  };

  const addOptionToSpec = (specId: string, rawVal: string) => {
    const trimmed = rawVal.trim();
    if (!trimmed) return;
    setRemovedOptions(prev => {
      const list = prev[specId];
      if (!list || !list.includes(trimmed)) return prev;
      return { ...prev, [specId]: list.filter(o => o !== trimmed) };
    });
    setCustomOptions(prev => {
      const cur = prev[specId] || [];
      if (cur.includes(trimmed)) return prev;
      return { ...prev, [specId]: [...cur, trimmed] };
    });
  };

  const handleUnifiedInput = (spec: SpecDef, val: string) => {
    const trimmed = val.trim();
    if (!trimmed) return;
    if (!(spec.options || []).includes(trimmed)) {
      addOptionToSpec(spec.id, trimmed);
    }
    toggleSpecValue(spec.id, trimmed);
  };

  const handleAddOption = (specId: string) => {
    const val = (newOptionInputs[specId] || '').trim();
    if (!val) return;
    addOptionToSpec(specId, val);
    setNewOptionInputs(prev => ({ ...prev, [specId]: '' }));
  };

  const handleRemoveOption = (specId: string, option: string) => {
    setCustomOptions(prev => ({
      ...prev,
      [specId]: (prev[specId] || []).filter(o => o !== option),
    }));
    setRemovedOptions(prev => {
      const cur = prev[specId] || [];
      if (cur.includes(option)) return prev;
      return { ...prev, [specId]: [...cur, option] };
    });
    setSpecValues(prev => {
      const cur = prev[specId];
      if (!cur || !cur.includes(option)) return prev;
      const next = { ...prev };
      const filtered = cur.filter(v => v !== option);
      if (filtered.length > 0) next[specId] = filtered;
      else delete next[specId];
      return next;
    });
  };

  const handleRenameSpec = (specId: string, newName: string) => {
    const trimmed = newName.trim();
    if (!trimmed) return;
    if (customSpecs.some(s => s.id === specId)) {
      setCustomSpecs(prev => prev.map(s => (s.id === specId ? { ...s, name: trimmed } : s)));
    } else {
      setRenamedSpecNames(prev => ({ ...prev, [specId]: trimmed }));
    }
    setEditingSpecId(null);
  };

  const handleAddSpec = () => {
    const name = newSpecName.trim();
    if (!name) return;
    if (allSpecDefs.some(s => s.name === name)) {
      toast.error(`規格「${name}」已存在`);
      return;
    }
    const newSpec: SpecDef = { id: `new-${Date.now()}`, name, options: [], triggers: [] };
    setCustomSpecs(prev => [...prev, newSpec]);
    setSpecOrder(prev => [...prev, newSpec.id]);
    setNewSpecName('');
  };

  const handleRemoveSpec = (specId: string) => {
    if (customSpecs.some(s => s.id === specId)) {
      setCustomSpecs(prev => prev.filter(s => s.id !== specId));
    } else {
      setRemovedSpecIds(prev => (prev.includes(specId) ? prev : [...prev, specId]));
    }
    setSpecOrder(prev => prev.filter(id => id !== specId));
    setSpecValues(prev => {
      if (!(specId in prev)) return prev;
      const next = { ...prev };
      delete next[specId];
      return next;
    });
  };

  const handleAddTrigger = (sourceSpecId: string) => {
    const state = newTriggerState[sourceSpecId] || { triggerValue: '', targetSpec: '', relationType: 'visibility' as const };
    if (!state.triggerValue || !state.targetSpec) return;
    const targetDef = allSpecDefs.find(s => s.id === state.targetSpec || s.name === state.targetSpec);
    const newTrigger: TriggerDef = {
      id: `trig-${Date.now()}`,
      triggerValue: state.triggerValue,
      targetSpec: targetDef ? targetDef.name : state.targetSpec,
      targetSpecId: targetDef ? targetDef.id : undefined,
      relationType: state.relationType,
    };
    setAddedTriggers(prev => ({
      ...prev,
      [sourceSpecId]: [...(prev[sourceSpecId] || []), newTrigger],
    }));
    setNewTriggerState(prev => ({ ...prev, [sourceSpecId]: { triggerValue: '', targetSpec: '', relationType: 'visibility' } }));
  };

  const handleRemoveTrigger = (sourceSpecId: string, triggerId: string) => {
    setAddedTriggers(prev => {
      const list = prev[sourceSpecId];
      if (!list) return prev;
      return { ...prev, [sourceSpecId]: list.filter(t => t.id !== triggerId) };
    });
    setRemovedTriggerIds(prev => {
      const list = prev[sourceSpecId] || [];
      if (list.includes(triggerId)) return prev;
      return { ...prev, [sourceSpecId]: [...list, triggerId] };
    });
  };

  const handleTagDragEnd = (specId: string, event: DragEndEvent) => {
    const { active, over } = event;
    if (!over || active.id === over.id) return;
    const vals = specValues[specId] || [];
    const oldIndex = vals.indexOf(active.id as string);
    const newIndex = vals.indexOf(over.id as string);
    if (oldIndex === -1 || newIndex === -1) return;
    const newOrder = arrayMove(vals, oldIndex, newIndex);
    setSpecValues(prev => ({ ...prev, [specId]: newOrder }));
  };

  const autoName = useMemo(() => {
    const parts: string[] = [];
    if (deviceModelIds.length > 0) {
      const modelNames = deviceModelIds
        .map(id => models?.find(m => m.id === id))
        .filter(Boolean)
        .map(m => (m!.brand_name ? `${m!.brand_name} ${m!.name}` : m!.name));
      if (modelNames.length > 0) parts.push(modelNames.join(' / '));
    }
    if (version.trim()) {
      parts.push(`(${version.trim()})`);
    }
    visibleSpecs.forEach(s => {
      const v = specValues[s.id];
      if (v && v.length > 0) parts.push(v.join('、'));
    });
    return parts.join(' - ');
  }, [deviceModelIds, models, visibleSpecs, specValues, version]);

  const displayName = nameAuto ? autoName : nameOverride;

  // 將本地新建規格 / 新增選項同步回 specification_definitions 與 category_spec_links，並回傳 localId → realId 映射
  const ensureCustomSpecsAndOptions = useCallback(async (categoryIds: string[]) => {
    const db = supabase as any;
    const idMap: Record<string, string> = {};
    let didChange = false;

    for (const spec of allSpecDefs) {
      const isCustom = spec.id.startsWith('new-');
      const hasValue = (specValues[spec.id] || []).length > 0;
      const addedOpts = customOptions[spec.id] || [];

      if (isCustom) {
        if (!hasValue && addedOpts.length === 0) continue;
        const { data: existingDef } = await db
          .from('specification_definitions')
          .select('id, options')
          .eq('name', spec.name)
          .limit(1)
          .maybeSingle();

        let realId = existingDef?.id as string | undefined;
        if (!realId) {
          const { data: inserted, error: insertErr } = await db
            .from('specification_definitions')
            .insert({
              name: spec.name,
              type: 'text',
              expected_type: 'string',
              version: 1,
              options: spec.options || [],
              sort_order: 0,
            })
            .select('id')
            .single();
          if (insertErr) {
            console.warn('建立規格定義失敗:', spec.name, insertErr);
            continue;
          }
          realId = inserted?.id;
          didChange = true;
        } else if (addedOpts.length > 0) {
          const baseOpts = Array.isArray(existingDef?.options) ? existingDef.options : [];
          const merged = [...new Set([...baseOpts, ...addedOpts])];
          if (merged.length > baseOpts.length) {
            await db.from('specification_definitions').update({ options: merged }).eq('id', realId);
            didChange = true;
          }
        }

        if (realId) {
          idMap[spec.id] = realId;
          if (categoryIds.length > 0) {
            const links = categoryIds.map(cid => ({
              category_id: cid,
              spec_id: realId,
              required: false,
              sort_order: 0,
            }));
            const { error: linkErr } = await db
              .from('category_spec_links')
              .upsert(links, { onConflict: 'category_id,spec_id' });
            if (linkErr) console.warn('建立分類規格連結失敗:', linkErr);
            else didChange = true;
          }
        }
      } else if (addedOpts.length > 0) {
        const { data: existingDef } = await db
          .from('specification_definitions')
          .select('options')
          .eq('id', spec.id)
          .maybeSingle();
        const baseOpts = Array.isArray(existingDef?.options) ? existingDef.options : [];
        const merged = [...new Set([...baseOpts, ...addedOpts])];
        if (merged.length > baseOpts.length) {
          const { error: optErr } = await db
            .from('specification_definitions')
            .update({ options: merged })
            .eq('id', spec.id);
          if (optErr) console.warn('更新規格選項失敗:', spec.name, optErr);
          else didChange = true;
        }
      }
    }

    if (didChange) {
      await forceRefreshSpecs();
    }
    return idMap;
  }, [allSpecDefs, specValues, customOptions, forceRefreshSpecs]);

  return (
    <div className="min-h-screen bg-background">
      <div className="sticky top-0 z-10 border-b bg-background/80 backdrop-blur">
        <div className="mx-auto max-w-5xl px-4 py-3 flex items-center gap-3">
          <Link to="/admin/repair-parts" className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground">
            <ArrowLeft className="h-4 w-4" /> 返回零件管理
          </Link>
          <div className="flex-1">
            <h1 className="text-lg font-semibold">快速建立零件</h1>
            <p className="text-xs text-muted-foreground">建立維修零件型錄，同時自動建立庫存商品</p>
          </div>
          <Badge variant="outline" className="text-green-600 border-green-300">正式版</Badge>
        </div>
      </div>

      <div className="mx-auto max-w-5xl px-4 py-6 grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-5">
          {/* 1. 適用裝置型號 */}
          <div className="rounded-lg border bg-card p-4 space-y-2">
            <Label>適用裝置型號 <span className="text-[11px] text-muted-foreground font-normal">（可多選）</span></Label>
            <ModelPicker models={models || []} value={deviceModelIds} onChange={(v) => setDeviceModelIds(Array.isArray(v) ? v : v ? [v] : [])} multi />
            <p className="text-[11px] text-muted-foreground">留空代表通用零件。</p>
          </div>

          {/* 2. 大分類 */}
          <div className="rounded-lg border bg-card p-4 space-y-2">
            <Label>大分類 <span className="text-destructive">*</span> <span className="text-[11px] text-muted-foreground font-normal">（可多選）</span></Label>
            <div className="flex flex-wrap gap-1.5">
              {repairCategories.map(cat => {
                const selected = selectedCategoryIds.includes(cat.id);
                return (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => toggleCategory(cat.id)}
                    className={`rounded-full border px-3 py-1 text-xs transition-colors ${
                      selected ? 'border-primary bg-primary/10 text-primary font-medium' : 'border-border text-muted-foreground hover:border-primary/50 hover:text-foreground'
                    }`}
                  >
                    {cat.name}
                  </button>
                );
              })}
            </div>
            {selectedCategoryIds.length === 0 && (
              <p className="text-[11px] text-muted-foreground">請先選擇至少一個大分類。</p>
            )}
          </div>

          {/* 3. 規格管理 */}
          {selectedCategoryIds.length > 0 && (
            <div className="rounded-lg border bg-card p-4 space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-semibold flex items-center gap-2">
                  <Sparkles className="h-4 w-4 text-primary" /> 規格管理（每規格一行，拖曳排序）
                </h2>
              </div>

              <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
                <SortableContext items={visibleSpecs.map(s => s.id)} strategy={verticalListSortingStrategy}>
                  <div className="space-y-3">
                    {visibleSpecs.map(spec => {
                      const selectedVals = specValues[spec.id] || [];
                      const isEditing = editingSpecId === spec.id;
                      const currentInput = customInput[spec.id] || '';
                      return (
                        <SortableSpecField key={spec.id} id={spec.id}>
                          {/* 抬頭 */}
                          <div className="flex items-center gap-2 mb-2">
                            {isEditing ? (
                              <div className="flex items-center gap-1 flex-1">
                                <Input
                                  value={editingSpecName}
                                  onChange={(e) => setEditingSpecName(e.target.value)}
                                  onKeyDown={(e) => {
                                    if (e.key === 'Enter') { e.preventDefault(); handleRenameSpec(spec.id, editingSpecName); }
                                    if (e.key === 'Escape') setEditingSpecId(null);
                                  }}
                                  className="h-7 text-xs font-medium"
                                  autoFocus
                                />
                                <Button type="button" size="icon" variant="ghost" className="h-6 w-6" onClick={() => handleRenameSpec(spec.id, editingSpecName)}>
                                  <Check className="h-3.5 w-3.5 text-green-600" />
                                </Button>
                                <Button type="button" size="icon" variant="ghost" className="h-6 w-6" onClick={() => setEditingSpecId(null)}>
                                  <X className="h-3.5 w-3.5" />
                                </Button>
                              </div>
                            ) : (
                              <div className="flex items-center gap-1 flex-1">
                                <Label className="text-xs font-medium">
                                  {spec.name}
                                  {spec.required && <span className="text-destructive ml-0.5">*</span>}
                                </Label>
                                <button type="button" className="text-muted-foreground hover:text-foreground" onClick={() => { setEditingSpecId(spec.id); setEditingSpecName(spec.name); }}>
                                  <Pencil className="h-3 w-3" />
                                </button>
                              </div>
                            )}
                            <Button type="button" size="icon" variant="ghost" className="h-6 w-6 text-destructive hover:bg-destructive/10" onClick={() => handleRemoveSpec(spec.id)}>
                              <Trash2 className="h-3.5 w-3.5" />
                            </Button>
                          </div>

                          {/* 已選值 tag（可拖曳排序） */}
                          {selectedVals.length > 0 && (
                            <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={(e) => handleTagDragEnd(spec.id, e)}>
                              <SortableContext items={selectedVals} strategy={horizontalListSortingStrategy}>
                                <div className="flex flex-wrap gap-1.5 mb-2">
                                  {selectedVals.map(v => (
                                    <SortableSelectedTag key={v} id={v} value={v} onRemove={() => toggleSpecValue(spec.id, v)} />
                                  ))}
                                </div>
                              </SortableContext>
                            </DndContext>
                          )}

                          {/* Input + 提示框 */}
                          <div className="relative mb-2">
                            <Input
                              value={currentInput}
                              onChange={(e) => setCustomInput(prev => ({ ...prev, [spec.id]: e.target.value }))}
                              onKeyDown={(e) => {
                                if (e.key === 'Enter') {
                                  e.preventDefault();
                                  const val = currentInput.trim();
                                  if (!val) return;
                                  if (!spec.options.includes(val)) {
                                    addOptionToSpec(spec.id, val);
                                  }
                                  toggleSpecValue(spec.id, val);
                                  setCustomInput(prev => ({ ...prev, [spec.id]: '' }));
                                }
                                if (e.key === 'Tab' && spec.options.length > 0) {
                                  const sugg = spec.options.filter(o => !selectedVals.includes(o));
                                  if (sugg.length > 0) {
                                    e.preventDefault();
                                    toggleSpecValue(spec.id, sugg[0]);
                                    setCustomInput(prev => ({ ...prev, [spec.id]: '' }));
                                  }
                                }
                              }}
                              placeholder={`輸入或選擇${spec.name}（Enter 新增/選取，Tab 填入建議）`}
                              className="h-8 text-xs w-full"
                            />
                            {currentInput.trim() && (spec.options.some(o => !selectedVals.includes(o) && o.toLowerCase().includes(currentInput.toLowerCase())) || !spec.options.includes(currentInput.trim())) && (
                              <div className="absolute z-50 mt-1 w-full rounded-md border bg-popover shadow-md max-h-40 overflow-auto">
                                {spec.options
                                  .filter(o => !selectedVals.includes(o) && o.toLowerCase().includes(currentInput.toLowerCase()))
                                  .slice(0, 8)
                                  .map(o => (
                                    <button
                                      key={o}
                                      type="button"
                                      className="w-full text-left px-3 py-1.5 text-xs hover:bg-accent"
                                      onMouseDown={() => {
                                        toggleSpecValue(spec.id, o);
                                        setCustomInput(prev => ({ ...prev, [spec.id]: '' }));
                                      }}
                                    >
                                      {o}
                                    </button>
                                  ))}
                                {!spec.options.includes(currentInput.trim()) && (
                                  <button
                                    type="button"
                                    className="w-full text-left px-3 py-1.5 text-xs text-primary hover:bg-accent border-t"
                                    onMouseDown={() => {
                                      const val = currentInput.trim();
                                      addOptionToSpec(spec.id, val);
                                      toggleSpecValue(spec.id, val);
                                      setCustomInput(prev => ({ ...prev, [spec.id]: '' }));
                                    }}
                                  >
                                    + 新增「{currentInput.trim()}」為新選項
                                  </button>
                                )}
                              </div>
                            )}
                          </div>

                          {/* 預設選項 tag（可點選/刪除，已選的不顯示） */}
                          {spec.options.filter(o => !selectedVals.includes(o)).length > 0 && (
                            <div className="flex flex-wrap gap-1.5 mb-2">
                              {spec.options.filter(o => !selectedVals.includes(o)).map(o => (
                                <button
                                  key={o}
                                  type="button"
                                  onClick={() => toggleSpecValue(spec.id, o)}
                                  className="inline-flex items-center gap-1 rounded-full border border-border bg-muted/40 px-3 py-1 text-xs text-muted-foreground hover:border-primary/50 hover:text-foreground hover:bg-muted transition-colors"
                                >
                                  <Plus className="h-3 w-3" /> {o}
                                  <span role="button" tabIndex={0} className="ml-0.5 text-muted-foreground/60 hover:text-destructive" onClick={(e) => { e.stopPropagation(); handleRemoveOption(spec.id, o); }}>
                                    <X className="h-3 w-3" />
                                  </span>
                                </button>
                              ))}
                            </div>
                          )}

                          {/* Triggers 管理（source spec 管理「我會產生哪些 target」） */}
                          <div className="border-t pt-2 mt-2">
                            <div className="flex items-center justify-between mb-1">
                              <span className="text-[11px] font-medium text-muted-foreground flex items-center gap-1">
                                <Link2 className="h-3 w-3" /> Triggers（我會產生哪些規格）
                              </span>
                              <Button
                                type="button"
                                variant="ghost"
                                size="sm"
                                className="h-6 text-[10px] px-2"
                                onClick={() => setExpandedTriggers(prev => ({ ...prev, [spec.id]: !prev[spec.id] }))}
                              >
                                {expandedTriggers[spec.id] ? '收合' : '展開'}
                              </Button>
                            </div>

                            {expandedTriggers[spec.id] && (
                              <div className="space-y-2">
                                {spec.triggers.length > 0 && (
                                  <div className="space-y-1.5">
                                    {spec.triggers.map(trig => (
                                      <div key={trig.id} className="flex items-center gap-2 rounded border bg-background px-2 py-1 text-[11px]">
                                        <span className="text-muted-foreground">當我 =</span>
                                        <Badge variant="outline" className="text-[10px]">{trig.triggerValue}</Badge>
                                        <span className="text-muted-foreground">→ 顯示</span>
                                        <Badge variant="secondary" className="text-[10px]">{trig.targetSpec}</Badge>
                                        <span className="text-muted-foreground text-[10px]">({trig.relationType})</span>
                                        <Button type="button" size="icon" variant="ghost" className="h-5 w-5 ml-auto text-destructive" onClick={() => handleRemoveTrigger(spec.id, trig.id)}>
                                          <X className="h-3 w-3" />
                                        </Button>
                                      </div>
                                    ))}
                                  </div>
                                )}

                                {/* 新增 Trigger 表單 */}
                                <div className="grid grid-cols-2 gap-2">
                                  <Select
                                    value={newTriggerState[spec.id]?.triggerValue || ''}
                                    onValueChange={(v) => setNewTriggerState(prev => ({ ...prev, [spec.id]: { ...(prev[spec.id] || { targetSpec: '', relationType: 'visibility' }), triggerValue: v } }))}
                                  >
                                    <SelectTrigger className="h-7 text-[11px]">
                                      <SelectValue placeholder="觸發值（我的值）" />
                                    </SelectTrigger>
                                    <SelectContent>
                                      {spec.options.map(o => (
                                        <SelectItem key={o} value={o}>{o}</SelectItem>
                                      ))}
                                    </SelectContent>
                                  </Select>
                                  <Select
                                    value={newTriggerState[spec.id]?.targetSpec || ''}
                                    onValueChange={(v) => setNewTriggerState(prev => ({ ...prev, [spec.id]: { ...(prev[spec.id] || { triggerValue: '', relationType: 'visibility' }), targetSpec: v } }))}
                                  >
                                    <SelectTrigger className="h-7 text-[11px]">
                                      <SelectValue placeholder="目標規格" />
                                    </SelectTrigger>
                                    <SelectContent>
                                      {allSpecDefs.filter(s => s.id !== spec.id).map(s => (
                                        <SelectItem key={s.id} value={s.id}>{s.name}</SelectItem>
                                      ))}
                                    </SelectContent>
                                  </Select>
                                </div>
                                <div className="flex items-center gap-2">
                                  <Select
                                    value={newTriggerState[spec.id]?.relationType || 'visibility'}
                                    onValueChange={(v) => setNewTriggerState(prev => ({ ...prev, [spec.id]: { ...(prev[spec.id] || { triggerValue: '', targetSpec: '' }), relationType: v as 'visibility' | 'quantity' } }))}
                                  >
                                    <SelectTrigger className="h-7 text-[11px] w-28">
                                      <SelectValue />
                                    </SelectTrigger>
                                    <SelectContent>
                                      <SelectItem value="visibility">visibility</SelectItem>
                                      <SelectItem value="quantity">quantity</SelectItem>
                                    </SelectContent>
                                  </Select>
                                  <Button
                                    type="button"
                                    variant="outline"
                                    size="sm"
                                    className="h-7 text-[11px]"
                                    onClick={() => handleAddTrigger(spec.id)}
                                    disabled={!(newTriggerState[spec.id]?.triggerValue) || !(newTriggerState[spec.id]?.targetSpec)}
                                  >
                                    <Plus className="h-3 w-3 mr-1" /> 新增 Trigger
                                  </Button>
                                </div>
                              </div>
                            )}
                          </div>
                        </SortableSpecField>
                      );
                    })}
                  </div>
                </SortableContext>
              </DndContext>

              {/* 新增規格定義 */}
              <div className="flex items-center gap-2 pt-2 border-t">
                <Input
                  value={newSpecName}
                  onChange={(e) => setNewSpecName(e.target.value)}
                  onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); handleAddSpec(); } }}
                  placeholder="輸入新規格名稱後按 Enter 或點擊新增"
                  className="h-8 text-xs flex-1"
                />
                <Button type="button" variant="outline" size="sm" className="h-8 text-xs shrink-0" onClick={handleAddSpec} disabled={!newSpecName.trim()}>
                  <Plus className="h-3 w-3 mr-1" /> 新增規格
                </Button>
              </div>
            </div>
          )}

          {/* 4. 版本（可選，自由文字 + 自動完成） */}
          <div className="rounded-lg border bg-card p-4 space-y-2">
            <Label>版本 <span className="text-[11px] text-muted-foreground font-normal">（可選，如 a版、b版、dtp、c3f）</span></Label>
            <div className="relative">
              <Input
                value={versionInput}
                onChange={(e) => setVersionInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    const val = versionInput.trim();
                    if (val) setVersion(val);
                    setVersionInput('');
                  }
                }}
                onBlur={() => {
                  const val = versionInput.trim();
                  if (val) setVersion(val);
                  setVersionInput('');
                }}
                placeholder="輸入版本號後按 Enter（如 a版、b版、dtp、c3f）"
                className="h-8 text-xs"
              />
              {versionInput.trim() && MOCK_VERSIONS.filter(v => v.toLowerCase().includes(versionInput.toLowerCase()) && v !== version).length > 0 && (
                <div className="absolute z-50 mt-1 w-full rounded-md border bg-popover shadow-md max-h-40 overflow-auto">
                   {MOCK_VERSIONS
                    .filter(v => v.toLowerCase().includes(versionInput.toLowerCase()) && v !== version)
                    .slice(0, 8)
                    .map(v => (
                      <button
                        key={v}
                        type="button"
                        className="w-full text-left px-3 py-1.5 text-xs hover:bg-accent"
                        onMouseDown={() => {
                          setVersion(v);
                          setVersionInput('');
                        }}
                      >
                        {v}
                      </button>
                    ))}
                </div>
              )}
            </div>
            {version && (
              <div className="flex items-center gap-2">
                <Badge variant="secondary" className="text-xs">
                  {version}
                  <button type="button" onClick={() => setVersion('')} className="ml-1 text-muted-foreground hover:text-destructive">
                    <X className="h-3 w-3" />
                  </button>
                </Badge>
                <span className="text-[11px] text-muted-foreground">已選版本</span>
              </div>
            )}
            <div className="flex flex-wrap gap-1.5">
              <span className="text-[10px] text-muted-foreground">已用版本：</span>
              {MOCK_VERSIONS.map(v => (
                <button
                  key={v}
                  type="button"
                  onClick={() => setVersion(v)}
                  className={`rounded-full border px-2 py-0.5 text-[10px] transition-colors ${
                    version === v ? 'border-primary bg-primary/10 text-primary' : 'border-border text-muted-foreground hover:border-primary/50 hover:text-foreground'
                  }`}
                >
                  {v}
                </button>
              ))}
            </div>
            <p className="text-[11px] text-muted-foreground">留空代表無版本區分。版本會自動寫入庫存商品連結的 spec_label。</p>
          </div>

          {/* 5. 零件名稱 */}
          <div className="rounded-lg border bg-card p-4 space-y-2">
            <div className="flex items-center justify-between">
              <Label>零件名稱 <span className="text-destructive">*</span></Label>
              <button
                type="button"
                className="text-xs text-primary underline underline-offset-2"
                onClick={() => setNameAuto(prev => !prev)}
              >
                {nameAuto ? '切換手動輸入' : '切換自動組合'}
              </button>
            </div>
            {nameAuto ? (
              <div className="flex items-center gap-2">
                <Input value={autoName} readOnly className="h-9 bg-muted/40" />
                <Badge variant="secondary" className="shrink-0 text-[10px]">自動</Badge>
              </div>
            ) : (
              <Input
                value={nameOverride}
                onChange={(e) => setNameOverride(e.target.value)}
                placeholder="手動輸入零件名稱"
                className="h-9"
              />
            )}
            <p className="text-[11px] text-muted-foreground">
              自動組合規則：型號 - 大分類 - 規格值（多選用「、」連接）。可切換手動覆寫。
            </p>
          </div>

          {/* 5. 預設成本/售價 */}
          <div className="rounded-lg border bg-card p-4 space-y-3">
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="cost">預設成本</Label>
                <Input aria-label="cost" id="cost" type="number" value={defaultCost} onChange={(e) => setDefaultCost(parseFloat(e.target.value) || 0)} className="h-9 text-sm text-right" />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="price">預設售價</Label>
                <Input aria-label="price" id="price" type="number" value={defaultPrice} onChange={(e) => setDefaultPrice(parseFloat(e.target.value) || 0)} className="h-9 text-sm text-right" />
              </div>
            </div>
          </div>



          {/* 7. 庫存商品連結 */}
          <div className="rounded-lg border bg-card p-4 space-y-2">
            <div className="flex items-center justify-between">
              <Label className="flex items-center gap-1.5"><Plus className="h-3.5 w-3.5" />庫存商品連結</Label>
              <Button type="button" variant="outline" size="sm" className="h-7 text-xs">新增連結</Button>
            </div>
            <RepairPartLinksEditor
              links={isEdit ? editLinks : createLinks}
              onChange={isEdit ? setEditLinks : setCreateLinks}
              version={version}
            />
          </div>

          {/* 8. 同時建立庫存商品（僅新建模式） */}
            {!isEdit && (
            <div className="space-y-2">
              <div className="flex items-center justify-between rounded-md border px-3 py-2">
                <div>
                  <Label htmlFor="create-product">同時建立庫存商品</Label>
                  <p className="text-[11px] text-muted-foreground">勾選後，建立零件時自動建立 product + variant（item_type=repair_part），並綁定庫存連結。</p>
                </div>
                <Switch id="create-product" checked={createProduct} onCheckedChange={setCreateProduct} />
              </div>
              {createProduct && (
                <div className="rounded-md border px-3 py-2 space-y-2">
                  <Label className="text-xs">規格選項（多變體）</Label>
                  {/* Option groups */}
                  {optionGroups.map((g, gi) => (
                    <div key={gi} className="rounded border p-2 space-y-1 bg-muted/20">
                      <div className="flex items-center gap-2">
                        <Input
                          value={g.name}
                          onChange={(e) => {
                            const next = [...optionGroups];
                            next[gi] = { ...next[gi], name: e.target.value };
                            setOptionGroups(next);
                          }}
                          placeholder="群組名稱（如：顏色）"
                          className="h-7 text-xs flex-1"
                        />
                        <Button type="button" variant="ghost" size="icon" className="h-7 w-7 text-destructive" onClick={() => setOptionGroups(optionGroups.filter((_, i) => i !== gi))}>
                          <Trash2 className="h-3.5 w-3.5" />
                        </Button>
                      </div>
                      <Input
                        value={g.values.join(', ')}
                        onChange={(e) => {
                          const next = [...optionGroups];
                          next[gi] = { ...next[gi], values: e.target.value.split(',').map(v => v.trim()).filter(Boolean) };
                          setOptionGroups(next);
                        }}
                        placeholder="選項值（逗號分隔，如：黑, 白, 紅）"
                        className="h-7 text-xs"
                      />
                    </div>
                  ))}
                  <Button type="button" variant="outline" size="sm" className="h-7 text-xs gap-1" onClick={() => setOptionGroups([...optionGroups, { name: '', values: [] }])}>
                    <Plus className="h-3 w-3" /> 新增規格群組
                  </Button>
                  {/* Preview */}
                  {optionGroups.some(g => g.values.length > 0) && (
                    <div className="text-[10px] text-muted-foreground">
                      將產生 {optionGroups.reduce((acc, g) => acc * (g.values.length || 1), 1)} 個變體
                    </div>
                  )}
                  <p className="text-[10px] text-muted-foreground">每個群組的選項值會以 Cartesian product 展開為多個 variant。成本/售價共用預設值。</p>
                </div>
              )}
            </div>
            )}
        </div>

        {/* 右：預覽 */}
        <div className="lg:col-span-1">
          <div className="sticky top-20 rounded-lg border bg-card p-4 space-y-3">
            <h2 className="text-sm font-semibold flex items-center gap-1.5">
              <Sparkles className="h-4 w-4 text-primary" /> 零件預覽
            </h2>
            <div className="space-y-2 text-sm">
              <div>
                <p className="text-[11px] text-muted-foreground">名稱</p>
                <p className="font-medium">{displayName || '（未填寫）'}</p>
              </div>
              {selectedCategoryIds.length > 0 && (
                <div>
                  <p className="text-[11px] text-muted-foreground">大分類</p>
                  <div className="flex flex-wrap gap-1">
                    {selectedCategories.map(c => <Badge key={c.id} variant="secondary">{c.name}</Badge>)}
                  </div>
                </div>
              )}
              {version && (
                <div>
                  <p className="text-[11px] text-muted-foreground">版本</p>
                  <Badge variant="secondary">{version}</Badge>
                </div>
              )}
              {deviceModelIds.length > 0 && (
                <div>
                  <p className="text-[11px] text-muted-foreground">適用機型（{deviceModelIds.length}）</p>
                  <div className="flex flex-wrap gap-1">
                    {deviceModelIds.map(id => {
                      const m = models?.find(x => x.id === id);
                      return <Badge key={id} variant="outline" className="text-[10px]">{m ? (m.brand_name ? `${m.brand_name} ${m.name}` : m.name) : id}</Badge>;
                    })}
                  </div>
                </div>
              )}
              {visibleSpecs.length > 0 && (
                <div>
                  <p className="text-[11px] text-muted-foreground">規格</p>
                  <div className="space-y-1">
                    {visibleSpecs.map(s => {
                      const v = specValues[s.id];
                      if (!v || v.length === 0) return null;
                      return (
                        <div key={s.id} className="text-xs">
                          <span className="text-muted-foreground">{s.name}：</span>
                          <span className="font-medium">{v.join('、')}</span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
              <div className="grid grid-cols-2 gap-2 pt-2 border-t">
                <div>
                  <p className="text-[11px] text-muted-foreground">成本</p>
                  <p className="text-sm font-medium">${defaultCost}</p>
                </div>
                <div>
                  <p className="text-[11px] text-muted-foreground">售價</p>
                  <p className="text-sm font-medium">${defaultPrice}</p>
                </div>
              </div>
              {createProduct && (
                <div className="rounded-md bg-primary/5 border border-primary/20 px-2 py-1.5 text-[11px] text-primary">
                  ✓ 建立時將自動建立庫存商品（item_type=repair_part）
                </div>
              )}
            </div>
            <div className="pt-3 border-t space-y-2">
              <Button
                className="w-full"
                disabled={!displayName || createMutation.isPending || updateMutation.isPending}
                onClick={async () => {
                  // 重複名稱檢查
                  if (!isEdit) {
                    const { data: existing } = await (supabase as any)
                      .from('repair_parts')
                      .select('id')
                      .eq('name', displayName.trim())
                      .eq('device_model_id', deviceModelIds.length > 0 ? deviceModelIds[0] : null)
                      .limit(1);
                    if (existing && existing.length > 0) {
                      toast.error('已存在同名零件（同機型），請修改名稱');
                      return;
                    }
                  }
                  const specValuesObj: Record<string, string[]> = {};
                  for (const spec of allSpecDefs) {
                    const v = specValues[spec.id];
                    if (v && v.length > 0) specValuesObj[spec.name] = v;
                  }
                  if (isEdit && editingId) {
                    updateMutation.mutate({
                      id: editingId,
                      input: {
                        device_model_id: deviceModelIds.length > 0 ? deviceModelIds[0] : null,
                        name: displayName,
                        description: null,
                        supplier_id: null,
                        default_unit_cost: defaultCost,
                        default_unit_price: defaultPrice,
                        is_active: true,
                        sort_order: editingPart?.sort_order || 0,
                        version: version || null,
                        links: editLinks,
                      },
                      keepIds: editLinks.map(l => l.id).filter(Boolean) as string[],
                      deviceModelIds: deviceModelIds,
                    }, {
                      onSuccess: async () => {
                        const productId = editLinks[0]?.product_id || editingPart?.links?.[0]?.product_id;
                        if (productId && selectedCategoryIds.length > 0) {
                          try {
                            const idMap = await ensureCustomSpecsAndOptions(selectedCategoryIds);
                            const specArray: any[] = [];
                            let orderIdx = 0;
                            for (const spec of orderedSpecs) {
                              const vals = specValues[spec.id];
                              if (!vals || vals.length === 0) continue;
                              const realId = idMap[spec.id] || (spec.id.startsWith('new-') ? null : spec.id);
                              if (!realId) continue;
                              specArray.push({
                                spec_id: realId,
                                parent_id: null,
                                instance_uuid: realId,
                                value: vals.length === 1 ? vals[0] : vals,
                                display_order: orderIdx++,
                              });
                            }
                            if (specArray.length > 0) {
                              const { error: specError } = await (supabase as any).rpc('sync_product_specs_v6', {
                                p_entity_id: productId,
                                p_entity_type: 'product',
                                p_category_id: selectedCategoryIds[0],
                                p_new_data: specArray,
                              });
                              if (specError) {
                                console.warn('Spec sync error:', specError);
                                toast.warning('零件已儲存，但規格同步失敗：' + specError.message);
                              }
                            }
                          } catch (e: any) {
                            console.warn('Spec sync warning:', e);
                            toast.warning('零件已儲存，但規格同步失敗');
                          }
                        }
                        onSaved?.();
                      },
                    });
                  } else {
                    if (selectedCategoryIds.length > 0 && (customSpecs.length > 0 || Object.keys(customOptions).length > 0)) {
                      try {
                        await ensureCustomSpecsAndOptions(selectedCategoryIds);
                      } catch (e) {
                        console.warn('同步自訂規格/選項警告:', e);
                      }
                    }
                    createMutation.mutate({
                      device_model_id: deviceModelIds.length > 0 ? deviceModelIds[0] : null,
                      name: displayName,
                      description: null,
                      supplier_id: null,
                      default_unit_cost: defaultCost,
                      default_unit_price: defaultPrice,
                      is_active: true,
                      sort_order: 0,
                      version: version || null,
                      category_ids: selectedCategoryIds,
                      spec_values: specValuesObj,
                      create_product: createProduct,
                      links: createLinks,
                      variants: createProduct && optionGroups.some(g => g.values.length > 0) ? (() => {
                        const groups = optionGroups.filter(g => g.values.length > 0);
                        if (groups.length === 0) return null;
                        const combos: string[][] = [[]];
                        for (const g of groups) {
                          const next: string[][] = [];
                          for (const c of combos) for (const v of g.values) next.push([...c, v]);
                          combos.splice(0, combos.length, ...next);
                        }
                        return combos.map((combo, i) => ({ name: displayName + ' - ' + combo.join(' / '), spec_label: combo.join(' / '), is_default: i === 0 }));
                      })() : null,
                    }, {
                      onSuccess: (result: any) => {
                        onCreated?.(result);
                        onSaved?.();
                      },
                    });
                  }
                }}
              >
                { (createMutation.isPending || updateMutation.isPending) ? '儲存中...' : (isEdit ? '儲存零件' : '建立零件（寫入 DB）')}
              </Button>
              <p className="text-[10px] text-muted-foreground text-center">
                建立後將自動建立庫存商品（item_type=repair_part）
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}// touch
