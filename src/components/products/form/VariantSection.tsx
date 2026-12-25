import { useState, useMemo, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Plus, Layers, Pencil, Trash2, CheckSquare, Edit3, ReplaceAll, Search } from 'lucide-react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { VariantBatchCreator } from './VariantBatchCreator';
import { VariantEditDialog } from '@/components/products/VariantEditDialog';
import { Skeleton } from '@/components/ui/skeleton';
import { toast } from 'sonner';
import { getErrorMessage } from '@/lib/errorMessages';
import { Badge } from '@/components/ui/badge';
import { useTableTemplates } from '@/hooks/useTableTemplates';
import { OrderGridRenderer } from '@/components/order-grid/OrderGridRenderer';
import type { ProductWithPricing, VariantWithPricing } from '@/types/product';

const STATUS_LABELS: Record<string, string> = {
  active: '上架中',
  discontinued: '已停售',
  preorder: '預購中',
  sold_out: '售完停產',
};

export function VariantSection({ product }: { product: any }) {
  const [searchParams, setSearchParams] = useSearchParams();
  const [isBatchOpen, setIsBatchOpen] = useState(false);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingVariant, setEditingVariant] = useState<any>(null);
  const [selectedVariantIds, setSelectedVariantIds] = useState<Set<string>>(new Set());
  const [isBatchEditOpen, setIsBatchEditOpen] = useState(false);
  const [batchEditEntries, setBatchEditEntries] = useState<Array<{ field: string; value: string }>>([]);
  const [isReplaceOpen, setIsReplaceOpen] = useState(false);
  const [replaceScope, setReplaceScope] = useState<'all' | 'selected'>('selected');
  // 選項值勾選篩選（key = `${groupId}::${label}`）
  const [optionFilter, setOptionFilter] = useState<Set<string>>(() => {
    const raw = searchParams.get('optFilter');
    if (!raw) return new Set();
    return new Set(raw.split(',').filter(Boolean));
  });
  const [replaceFind, setReplaceFind] = useState('');
  const [replaceWith, setReplaceWith] = useState('');
  const [replaceFields, setReplaceFields] = useState<Set<string>>(new Set(['name', 'sku']));
  const queryClient = useQueryClient();
  const isUnified = !!product?.unified_pricing;
  const { templates } = useTableTemplates();

  // 取得變體資料與選項資訊
  const { data: variants, isLoading } = useQuery({
    queryKey: ['product-variants', product.id],
    queryFn: async () => {
      const { data, error } = await (supabase.from('product_variants') as any)
        .select('*')
        .eq('product_id', product.id)
        .order('name');
      if (error) throw error;

      if (!data || data.length === 0) return [];

      const variantIds = data.map(v => v.id);

      // 規一化：選項群組/值一律從 useProductCache 取得（唯一權威來源），
      // 僅在 cache miss 時 fallback 單次 Supabase 查詢。
      const cachedProduct = (product as any)?.option_groups ? product : null;
      let groupsData: any[] = cachedProduct?.option_groups ?? [];
      if (groupsData.length === 0) {
        const { data: g } = await (supabase.from('product_option_groups') as any)
          .select('*, product_option_values(*)')
          .eq('product_id', product.id)
          .order('sort_order')
          .order('created_at', { ascending: true });
        groupsData = g ?? [];
      }

      // 變體選項連結：優先使用 cache 中 variant.option_values
      const cachedVariantMap = new Map<string, any[]>(
        (cachedProduct?.variants || []).map((v: any) => [v.id, v.option_values || []])
      );

      const valueMap: Record<string, { label: string; hexCode: string | null; groupName: string; groupId: string }> = {};
      for (const group of groupsData) {
        const values = (group as any).product_option_values ?? (group as any).values ?? [];
        for (const val of values) {
          valueMap[val.id] = { label: val.label, hexCode: val.hex_code, groupName: group.name, groupId: group.id };
        }
      }

      const variantOptionsMap: Record<string, Array<{ label: string; hexCode: string | null; groupName: string }>> = {};
      for (const v of data) {
        const cachedVals = cachedVariantMap.get(v.id);
        const valIds = cachedVals
          ? cachedVals.map((ov: any) => ov.id)
          : [];
        // cache miss 時 fallback 查詢
        if (valIds.length === 0 && cachedVariantMap.size === 0) {
          const { data: vo } = await (supabase.from('product_variant_options') as any)
            .select('*').in('variant_id', variantIds);
          (vo ?? []).filter((o: any) => o.variant_id === v.id).forEach((o: any) => {
            const info = valueMap[o.option_value_id];
            if (info) { if (!variantOptionsMap[v.id]) variantOptionsMap[v.id] = []; variantOptionsMap[v.id].push(info); }
          });
          continue;
        }
        for (const vid of valIds) {
          const info = valueMap[vid];
          if (info) { if (!variantOptionsMap[v.id]) variantOptionsMap[v.id] = []; variantOptionsMap[v.id].push(info); }
        }
      }

      return data.map(v => ({
        ...v,
        optionDisplays: variantOptionsMap[v.id] || [],
      }));
    },
    enabled: !!product.id,
  });

  // 刷新函數
  const refreshVariants = () => {
    queryClient.invalidateQueries({ queryKey: ['product-variants', product.id] });
  };

  // 可用的選項篩選群組（依 variants 的 optionDisplays 彙整）
  const optionFilterGroups = useMemo(() => {
    const map = new Map<string, { id: string; name: string; values: Set<string> }>();
    (variants || []).forEach((v: any) => {
      (v.optionDisplays || []).forEach((od: any) => {
        if (!od.groupId) return;
        if (!map.has(od.groupId)) map.set(od.groupId, { id: od.groupId, name: od.groupName, values: new Set() });
        map.get(od.groupId)!.values.add(od.label);
      });
    });
    return Array.from(map.values()).map(g => ({ ...g, values: Array.from(g.values).sort() }));
  }, [variants]);

  // 當選項變更時，自動移除已不存在的篩選項目，確保篩選結果符合
  useEffect(() => {
    setOptionFilter(prev => {
      if (prev.size === 0) return prev;
      const valid = new Set<string>();
      optionFilterGroups.forEach(g => g.values.forEach(val => valid.add(`${g.id}::${val}`)));
      const next = new Set<string>();
      prev.forEach(k => { if (valid.has(k)) next.add(k); });
      return next.size === prev.size ? prev : next;
    });
  }, [optionFilterGroups]);

  // 篩選狀態持久化到 URL
  useEffect(() => {
    setSearchParams(prev => {
      const next = new URLSearchParams(prev);
      if (optionFilter.size > 0) next.set('optFilter', Array.from(optionFilter).join(','));
      else next.delete('optFilter');
      return next;
    }, { replace: true });
  }, [optionFilter, setSearchParams]);

  // 篩選後的變體清單
  const filteredVariants = useMemo(() => {
    if (optionFilter.size === 0) return variants || [];
    // 依群組分組篩選鍵
    const byGroup = new Map<string, Set<string>>();
    optionFilter.forEach(k => {
      const [gid, ...rest] = k.split('::');
      const label = rest.join('::');
      if (!byGroup.has(gid)) byGroup.set(gid, new Set());
      byGroup.get(gid)!.add(label);
    });
    return (variants || []).filter((v: any) => {
      const displays = v.optionDisplays || [];
      for (const [gid, labels] of byGroup.entries()) {
        const has = displays.some((od: any) => od.groupId === gid && labels.has(od.label));
        if (!has) return false;
      }
      return true;
    });
  }, [variants, optionFilter]);

  // 此產品的所有變體 id（product prop + 已載入的 variants）
  const productVariantIds = useMemo(() => {
    const ids = new Set<string>();
    (product?.variants || []).forEach((v: any) => ids.add(v.id));
    (variants || []).forEach((v: any) => ids.add(v.id));
    return ids;
  }, [product, variants]);

  // 找出含此產品變體的 templates（每個 template 一個獨立表格）
  const relevantTemplates = useMemo(() => {
    if (productVariantIds.size === 0) return [];
    return templates.filter((t) =>
      (t.template_variants || []).some((tv) => productVariantIds.has(tv.variant_id))
    );
  }, [templates, productVariantIds]);

  // 每個相關 template 的「僅此產品變體」子集（持續更新 → renderer 自動重算 grid）
  const gridTemplateFor = (t: any) => {
    const keep = new Set(productVariantIds);
    return {
      ...t,
      template_variants: (t.template_variants || []).filter((tv: any) => keep.has(tv.variant_id)),
    };
  };

  // 以「此產品」包成 renderer 資料源（僅渲染此產品變體套用規則）
  const gridProducts = useMemo(() => {
    if (!product?.id || productVariantIds.size === 0) return [];
    return [{
      ...product,
      variants: (product?.variants || []).filter((v: any) => productVariantIds.has(v.id)),
    }] as ProductWithPricing[];
  }, [product, productVariantIds]);

  // 處理刪除 (範例)
  const handleDelete = async (id: string) => {
    if (!confirm('確定要刪除此規格變體嗎？')) return;
    const { data, error } = await (supabase.rpc as any)('delete_variant_if_safe', { p_variant_id: id });
    if (error) {
      toast.error(`刪除失敗：${getErrorMessage(error)}`);
      return;
    }
    const result = data as { ok?: boolean; reason?: string; adopted_by?: Array<{ label?: string }> } | null;
    if (result && result.ok === false) {
      const labels = (result.adopted_by || []).map((b: any) => b?.label).filter(Boolean).join('、');
      toast.error(`刪除失敗：${result.reason || '刪除失敗'}`, {
        description: labels ? `被引用：${labels}` : undefined,
      });
      return;
    }
    toast.success('變體已刪除');
    refreshVariants();
  };

  const handleBatchDelete = async () => {
    if (selectedVariantIds.size === 0) return;
    if (!confirm(`確定要刪除所選的 ${selectedVariantIds.size} 個變體？`)) return;
    const blocked: Array<{ reason: string; hint?: string }> = [];
    let deletedCount = 0;
    for (const id of Array.from(selectedVariantIds)) {
      const { data, error } = await (supabase.rpc as any)('delete_variant_if_safe', { p_variant_id: id });
      if (error) {
        toast.error(`批量刪除失敗：${getErrorMessage(error)}`);
        return;
      }
      const result = data as { ok?: boolean; reason?: string; adopted_by?: Array<{ label?: string }> } | null;
      if (result && result.ok === false) {
        const labels = (result.adopted_by || []).map((b: any) => b?.label).filter(Boolean).join('、');
        blocked.push({ reason: result.reason || '刪除失敗', hint: labels ? `被引用：${labels}` : undefined });
      } else {
        deletedCount += 1;
      }
    }
    if (blocked.length > 0) {
      const reasons = blocked.map(b => b.reason).filter((v, i, a) => a.indexOf(v) === i).join('；');
      const hints = blocked.map(b => b.hint).filter(Boolean).filter((v, i, a) => a.indexOf(v) === i).join('；');
      toast.error(`有 ${blocked.length} 個變體被引用無法刪除：${reasons}`, {
        description: hints || undefined,
      });
      if (deletedCount > 0) {
        toast.success(`已刪除 ${deletedCount} 個變體`);
      }
    } else if (deletedCount > 0) {
      toast.success(`已批量刪除 ${deletedCount} 個變體`);
    }
    setSelectedVariantIds(new Set());
    refreshVariants();
  };

  const FIELD_OPTIONS = useMemo<Array<{ value: string; label: string; type: 'number' | 'text' | 'select' }>>(() => ([
    { value: 'wholesale_price', label: '批發價', type: 'number' as const },
    { value: 'retail_price', label: '零售價', type: 'number' as const },
    { value: 'status', label: '狀態', type: 'select' as const },
    { value: 'name', label: '變體名稱', type: 'text' as const },
    { value: 'barcode', label: '條碼', type: 'text' as const },
  ].filter(o => !(isUnified && (o.value === 'wholesale_price' || o.value === 'retail_price')))), [isUnified]);

  const REPLACE_FIELDS: Array<{ value: string; label: string }> = [
    { value: 'name', label: '變體名稱' },
    { value: 'sku', label: 'SKU' },
    { value: 'barcode', label: '條碼' },
  ];

  const replacePreview = useMemo(() => {
    if (!variants || !replaceFind || replaceFields.size === 0) return [];

    const targetVariants = replaceScope === 'selected'
      ? variants.filter(v => selectedVariantIds.has(v.id))
      : variants;

    return targetVariants.filter(v => {
      for (const field of replaceFields) {
        const val = (v as any)[field];
        if (typeof val === 'string' && val.includes(replaceFind)) return true;
      }
      return false;
    });
  }, [variants, replaceFind, replaceFields, replaceScope, selectedVariantIds]);

  const handleReplace = async () => {
    if (!replaceFind || replaceFields.size === 0 || !variants) return;

    const targetVariants = replaceScope === 'selected'
      ? variants.filter(v => selectedVariantIds.has(v.id))
      : variants;

    const changedVariants: any[] = [];

    for (const v of targetVariants) {
      let changed = false;
      const newV = { ...v };
      for (const field of replaceFields) {
        const oldVal = (v as any)[field];
        if (typeof oldVal === 'string' && oldVal.includes(replaceFind)) {
          (newV as any)[field] = oldVal.replaceAll(replaceFind, replaceWith);
          changed = true;
        }
      }
      if (changed) {
        const { optionDisplays, ...dbVariant } = newV;
        changedVariants.push(dbVariant);
      }
    }

    if (changedVariants.length === 0) {
      toast.info('沒有符合的變體需要取代');
      return;
    }

    const { error } = await (supabase.from('product_variants') as any).upsert(changedVariants, { onConflict: 'id' });
    if (error) {
      toast.error(`取代失敗：${getErrorMessage(error)}`);
    } else {
      window.dispatchEvent(new CustomEvent('product-cache-invalidate'));
      toast.success(`已取代 ${changedVariants.length} 個變體`);
      setIsReplaceOpen(false);
      setSelectedVariantIds(new Set());
      refreshVariants();
    }
  };

  const handleBatchEdit = async () => {
    const updates: Record<string, any> = {};
    for (const entry of batchEditEntries) {
      if (entry.value === '') continue;
      const opt = FIELD_OPTIONS.find(o => o.value === entry.field);
      if (!opt) continue;
      updates[entry.field] = opt.type === 'number' ? parseFloat(entry.value) : entry.value;
    }
    if (Object.keys(updates).length === 0) {
      toast.error('請至少填寫一個欄位');
      return;
    }
    const { error } = await (supabase.from('product_variants') as any).update(updates).in('id', Array.from(selectedVariantIds));
    if (error) {
      toast.error(`批量更新失敗：${getErrorMessage(error)}`);
    } else {
      toast.success('已批量更新變體');
      setSelectedVariantIds(new Set());
      setIsBatchEditOpen(false);
      refreshVariants();
    }
  };

  const toggleSelectAll = (checked: boolean) => {
    if (!variants) return;
    setSelectedVariantIds(checked ? new Set(variants.map(v => v.id)) : new Set());
  };

  const toggleSelectVariant = (id: string) => {
    setSelectedVariantIds(prev => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id); else next.add(id);
      return next;
    });
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 bg-muted/30 p-4 rounded-lg border border-dashed">
        <div>
          <h3 className="font-medium">變體清單</h3>
          <p className="text-xs text-muted-foreground">
            {isLoading ? <span role="status" aria-live="polite">讀取中...</span> : `目前此產品共有 ${variants?.length || 0} 個規格選項`}
          </p>
        </div>
        <div className="flex flex-wrap gap-2 justify-end">
          <Button size="sm" variant="outline" onClick={() => setIsBatchOpen(true)}>
            <Layers className="mr-2 h-4 w-4" />
            {variants && variants.length > 0 ? '批次編輯 / 產生' : '批次產生'}
          </Button>
          <Button size="sm" variant="outline" onClick={() => { setReplaceScope('all'); setIsReplaceOpen(true); }}>
            <ReplaceAll className="mr-2 h-4 w-4" /> 取代全部
          </Button>
          <Button size="sm" onClick={() => { setEditingVariant(null); setIsDialogOpen(true); }}>
            <Plus className="mr-2 h-4 w-4" /> 新增單一
          </Button>
        </div>
      </div>

      {isUnified && (
        <div className="flex items-center gap-2 px-4 py-2 rounded-lg bg-emerald-50 border border-emerald-200 text-sm text-emerald-800">
          <Badge className="bg-emerald-100 text-emerald-700 border-emerald-300">統一價格</Badge>
          <span>
            所有變體共用：批發價 ${Number(product.unified_wholesale_price ?? 0)} ／ 零售價 ${Number(product.unified_retail_price ?? 0)}。價格由產品設定統一控制，無法逐變體修改。
          </span>
        </div>
      )}

      {/* 批次操作列 */}
      {selectedVariantIds.size > 0 && (
        <div className="flex flex-wrap items-center gap-2 px-4 py-2 bg-muted/50 rounded-lg">
          <CheckSquare className="h-4 w-4 text-muted-foreground" />
          <span className="text-sm text-muted-foreground">已選取 {selectedVariantIds.size} 項</span>
          <div className="ml-auto flex flex-wrap gap-2">
            <Button variant="outline" size="sm" onClick={() => { setBatchEditEntries([]); setIsBatchEditOpen(true); }}>
              <Edit3 className="mr-1 h-4 w-4" />
              批次編輯
            </Button>
            <Button variant="outline" size="sm" onClick={() => { setReplaceScope('selected'); setIsReplaceOpen(true); }}>
              <ReplaceAll className="mr-1 h-4 w-4" />
              取代所選
            </Button>
            <Button variant="destructive" size="sm" onClick={handleBatchDelete}>
              <Trash2 className="mr-1 h-4 w-4" />
              刪除所選
            </Button>
          </div>
        </div>
      )}

      {optionFilterGroups.length > 0 && (
        <div className="flex flex-wrap items-center gap-2 p-3 bg-muted/30 rounded-lg border border-dashed">
          <span className="text-xs text-muted-foreground">選項篩選：</span>
          {optionFilterGroups.map(g => (
            <div key={g.id} className="flex flex-wrap items-center gap-1">
              <span className="text-xs font-medium text-muted-foreground">{g.name}:</span>
              <button
                type="button"
                className="text-[10px] text-primary hover:underline"
                onClick={() => {
                  setOptionFilter(prev => {
                    const next = new Set(prev);
                    const groupKeys = g.values.map(v => `${g.id}::${v}`);
                    const allChecked = groupKeys.every(k => next.has(k));
                    if (allChecked) groupKeys.forEach(k => next.delete(k));
                    else groupKeys.forEach(k => next.add(k));
                    return next;
                  });
                }}
              >
                {g.values.every(v => optionFilter.has(`${g.id}::${v}`)) ? '取消全選' : '全選'}
              </button>
              {g.values.map(val => {
                const key = `${g.id}::${val}`;
                const checked = optionFilter.has(key);
                return (
                  <label key={key} className="flex items-center gap-1 text-xs cursor-pointer px-1.5 py-0.5 rounded border bg-background hover:bg-muted">
                    <input
                      type="checkbox"
                      className="h-3 w-3"
                      checked={checked}
                      onChange={() => {
                        setOptionFilter(prev => {
                          const next = new Set(prev);
                          if (next.has(key)) next.delete(key); else next.add(key);
                          return next;
                        });
                      }}
                    />
                    {val}
                  </label>
                );
              })}
            </div>
          ))}
          {optionFilter.size > 0 && (
            <>
              <span className="text-xs text-muted-foreground ml-2">符合 {filteredVariants.length} / {variants?.length || 0}</span>
              <Button variant="ghost" size="sm" className="h-7 text-xs ml-auto" onClick={() => setOptionFilter(new Set())}>
                清除篩選
              </Button>
            </>
          )}
        </div>
      )}
      <div className="border rounded-md overflow-x-auto">
        <Table className="min-w-[720px]">
          <TableHeader>
            <TableRow className="bg-muted/50">
              <TableHead className="w-10">
                <input
                  type="checkbox"
                  className="h-4 w-4"
                  checked={!!filteredVariants?.length && filteredVariants.every(v => selectedVariantIds.has(v.id))}
                  ref={(el) => { if (el) el.indeterminate = filteredVariants.some(v => selectedVariantIds.has(v.id)) && !filteredVariants.every(v => selectedVariantIds.has(v.id)); }}
                  onChange={(e) => {
                     if (e.target.checked) {
                       setSelectedVariantIds(prev => { const next = new Set(prev); filteredVariants.forEach(v => next.add(v.id)); return next; });
                     } else {
                       setSelectedVariantIds(prev => { const next = new Set(prev); filteredVariants.forEach(v => next.delete(v.id)); return next; });
                     }
                   }}
                />
              </TableHead>
              <TableHead className="w-[120px]">SKU</TableHead>
              <TableHead>規格名稱</TableHead>
              <TableHead>選項</TableHead>
              <TableHead>狀態</TableHead>
              <TableHead className="text-right">批發價</TableHead>
              <TableHead className="text-right">零售價</TableHead>
              <TableHead className="w-[100px] text-center">操作</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading ? (
              // 載入中的 Skeleton 效果
              [1, 2, 3].map((i) => (
                <TableRow key={i}>
                  <TableCell><Skeleton className="h-4 w-4" /></TableCell>
                  <TableCell><Skeleton className="h-4 w-20" /></TableCell>
                  <TableCell><Skeleton className="h-4 w-32" /></TableCell>
                  <TableCell colSpan={3}><Skeleton className="h-4 w-24" /></TableCell>
                  <TableCell><Skeleton className="h-4 w-16 ml-auto" /></TableCell>
                  <TableCell><Skeleton className="h-4 w-16 ml-auto" /></TableCell>
                  <TableCell><Skeleton className="h-8 w-16 mx-auto" /></TableCell>
                </TableRow>
              ))
            ) : filteredVariants?.length === 0 ? (
              <TableRow>
                <TableCell colSpan={8} className="h-32 text-center text-muted-foreground">
                  <div className="flex flex-col items-center justify-center gap-2">
                    <Layers className="h-8 w-8 opacity-20" />
                    <p>{optionFilter.size > 0 ? '沒有符合篩選條件的變體。' : '尚未建立任何變體，請點擊「批次產生」快速建立。'}</p>
                  </div>
                </TableCell>
              </TableRow>
            ) : (
              filteredVariants?.map((v) => (
                <TableRow key={v.id} className={`group ${selectedVariantIds.has(v.id) ? 'bg-muted/50' : ''}`}>
                  <TableCell>
                    <input
                      type="checkbox"
                      className="h-4 w-4"
                      checked={selectedVariantIds.has(v.id)}
                      onChange={() => toggleSelectVariant(v.id)}
                    />
                  </TableCell>
                  <TableCell className="font-mono text-xs text-muted-foreground">
                    {v.sku}
                  </TableCell>
                  <TableCell className="font-medium">{v.name}</TableCell>
                  <TableCell>
                    {((v as any).optionDisplays?.length > 0) ? (
                      <div className="flex flex-wrap gap-1">
                        {((v as any).optionDisplays || []).map((opt: any, i: number) => (
                          opt.hexCode ? (
                            <div key={i} className="flex items-center gap-1 px-1.5 py-0.5 rounded-md bg-secondary text-xs" title={opt.groupName}>
                              <div className="w-2.5 h-2.5 rounded-full border border-black/10 shadow-sm" style={{ backgroundColor: opt.hexCode }} />
                              <span>{opt.label}</span>
                            </div>
                          ) : (
                            <Badge key={i} variant="secondary" className="text-xs">
                              {opt.groupName}: {opt.label}
                            </Badge>
                          )
                        ))}
                      </div>
                    ) : '-'}
                  </TableCell>
                  <TableCell>
                    <Badge variant={v.status === 'active' ? 'default' : 'secondary'}>
                      {STATUS_LABELS[v.status]}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-right font-mono">${v.wholesale_price}</TableCell>
                  <TableCell className="text-right font-mono">${v.retail_price}</TableCell>
                  <TableCell className="text-center">
                    <div className="flex justify-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-7 w-7"
                        onClick={() => { setEditingVariant(v); setIsDialogOpen(true); }}
                      >
                        <Pencil className="h-3.5 w-3.5" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-7 w-7 text-destructive"
                        onClick={() => handleDelete(v.id)}
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>

      {/* 此產品相關的表格範本（每個 template 一個獨立表格，僅套用此產品變體） */}
      {relevantTemplates.length > 0 && (
        <div className="space-y-4">
          {relevantTemplates.map((t) => (
            <div key={t.id} className="space-y-2">
              <div className="flex items-center gap-2 text-sm">
                <Layers className="h-4 w-4 text-muted-foreground" />
                <span className="font-medium">表格範本：{t.name}</span>
                <Badge variant="secondary" className="text-xs">
                  {gridProducts[0]?.variants?.length || 0} 個變體
                </Badge>
              </div>
              <div className="border rounded-lg p-3">
                <OrderGridRenderer
                  template={gridTemplateFor(t)}
                  products={gridProducts}
                />
              </div>
            </div>
          ))}
        </div>
      )}

      {/* 批次編輯對話框 */}
      <Dialog open={isBatchEditOpen} onOpenChange={setIsBatchEditOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>批次編輯欄位</DialogTitle>
          </DialogHeader>
          <div className="space-y-3 py-2">
            {batchEditEntries.map((entry, idx) => {
              const opt = FIELD_OPTIONS.find(o => o.value === entry.field);
              return (
                <div key={idx} className="flex items-end gap-2">
                  <div className="flex-1 space-y-1">
                    <Label className="text-xs">欄位</Label>
                    <Select
                      value={entry.field}
                      onValueChange={v => setBatchEditEntries(prev => prev.map((e, i) => i === idx ? { ...e, field: v, value: '' } : e))}
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="選擇欄位" />
                      </SelectTrigger>
                      <SelectContent>
                        {FIELD_OPTIONS.filter(o => !batchEditEntries.some((e, i) => i !== idx && e.field === o.value)).map(o => (
                          <SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="flex-[2] space-y-1">
                    <Label className="text-xs">新值</Label>
                    {opt?.type === 'select' ? (
                      <Select value={entry.value} onValueChange={v => setBatchEditEntries(prev => prev.map((e, i) => i === idx ? { ...e, value: v } : e))}>
                        <SelectTrigger>
                          <SelectValue placeholder="選擇狀態" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="active">上架中</SelectItem>
                          <SelectItem value="preorder">預購中</SelectItem>
                          <SelectItem value="sold_out">售完停產</SelectItem>
                          <SelectItem value="discontinued">已停售</SelectItem>
                        </SelectContent>
                      </Select>
                    ) : (
                      <Input aria-label="輸入新值"
                        type={opt?.type === 'number' ? 'number' : 'text'}
                        step={opt?.type === 'number' ? '0.01' : undefined}
                        placeholder="輸入新值"
                        value={entry.value}
                        onChange={e => setBatchEditEntries(prev => prev.map((ent, i) => i === idx ? { ...ent, value: e.target.value } : ent))}
                      />
                    )}
                  </div>
                  <Button variant="ghost" size="icon" className="h-9 w-9 shrink-0 text-destructive" onClick={() => setBatchEditEntries(prev => prev.filter((_, i) => i !== idx))}>
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              );
            })}
            <Button variant="outline" size="sm" className="w-full" onClick={() => setBatchEditEntries(prev => [...prev, { field: '', value: '' }])}>
              <Plus className="mr-1 h-4 w-4" /> 增加欄位
            </Button>
          </div>
          <div className="flex justify-end gap-2 pt-2 border-t">
            <Button variant="outline" onClick={() => setIsBatchEditOpen(false)}>取消</Button>
            <Button onClick={handleBatchEdit}>
              更新 {selectedVariantIds.size} 個變體
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* 取代對話框 */}
      <Dialog open={isReplaceOpen} onOpenChange={setIsReplaceOpen}>
        <DialogContent className="sm:max-w-2xl max-h-[80vh] flex flex-col">
          <DialogHeader>
            <DialogTitle>批次取代變體欄位</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-2 flex-1 overflow-y-auto">
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <Search className="h-4 w-4" />
              作用範圍：
              {replaceScope === 'selected'
                ? `已選取 ${selectedVariantIds.size} 個變體`
                : `全部 ${variants?.length || 0} 個變體`
              }
              {selectedVariantIds.size > 0 && (
                <Button variant="link" size="sm" className="h-auto p-0 text-xs" onClick={() => setReplaceScope(replaceScope === 'all' ? 'selected' : 'all')}>
                  {replaceScope === 'all' ? '改為已選取' : '改為全部'}
                </Button>
              )}
            </div>

            <div className="space-y-2">
              <Label>目標欄位</Label>
              <div className="flex flex-wrap gap-3">
                {REPLACE_FIELDS.map(f => (
                  <label key={f.value} className="flex items-center gap-1.5 text-sm cursor-pointer">
                    <input
                      type="checkbox"
                      className="h-4 w-4"
                      checked={replaceFields.has(f.value)}
                      onChange={() => {
                        setReplaceFields(prev => {
                          const next = new Set(prev);
                          if (next.has(f.value)) next.delete(f.value);
                          else next.add(f.value);
                          return next;
                        });
                      }}
                    />
                    {f.label}
                  </label>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1">
                <Label>尋找文字</Label>
                <Input aria-label="輸入要取代的文字..."
                  placeholder="輸入要取代的文字..."
                  value={replaceFind}
                  onChange={e => setReplaceFind(e.target.value)}
                />
              </div>
              <div className="space-y-1">
                <Label>取代為</Label>
                <Input aria-label="輸入新文字..."
                  placeholder="輸入新文字..."
                  value={replaceWith}
                  onChange={e => setReplaceWith(e.target.value)}
                />
              </div>
            </div>

            {replaceFind && replaceFields.size > 0 && (
              <div className="space-y-2">
                <Label>預覽（符合 {replacePreview.length} 個變體）</Label>
                <div className="border rounded-md max-h-60 overflow-y-auto">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>變體</TableHead>
                        <TableHead>變更內容</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {replacePreview.length === 0 ? (
                        <TableRow>
                          <TableCell colSpan={2} className="text-center text-muted-foreground py-8">
                            無符合項目
                          </TableCell>
                        </TableRow>
                      ) : (
                        replacePreview.map(v => {
                          const changes: { field: string; oldVal: string; newVal: string }[] = [];
                          for (const field of replaceFields) {
                            const val = (v as any)[field];
                            if (typeof val === 'string' && val.includes(replaceFind)) {
                              changes.push({
                                field: REPLACE_FIELDS.find(f => f.value === field)?.label || field,
                                oldVal: val,
                                newVal: val.replaceAll(replaceFind, replaceWith),
                              });
                            }
                          }
                          return (
                            <TableRow key={v.id}>
                              <TableCell className="font-medium">{v.name}</TableCell>
                              <TableCell>
                                <div className="text-xs space-y-0.5">
                                  {changes.map((c, i) => (
                                    <div key={i} className="text-muted-foreground">
                                      <span className="font-medium">{c.field}</span>:
                                      "<span className="line-through">{c.oldVal}</span>"
                                      → "<span className="text-primary">{c.newVal}</span>"
                                    </div>
                                  ))}
                                </div>
                              </TableCell>
                            </TableRow>
                          );
                        })
                      )}
                    </TableBody>
                  </Table>
                </div>
              </div>
            )}
          </div>
          <div className="flex justify-end gap-2 pt-2 border-t">
            <Button variant="outline" onClick={() => setIsReplaceOpen(false)}>取消</Button>
            <Button
              onClick={handleReplace}
              disabled={!replaceFind || replaceFields.size === 0 || replacePreview.length === 0}
            >
              <ReplaceAll className="mr-2 h-4 w-4" />
              取代 {replacePreview.length} 個變體
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* 批次產生器 */}
      <VariantBatchCreator
        open={isBatchOpen}
        onOpenChange={setIsBatchOpen}
        product={product}
        onSuccess={refreshVariants}
      />

      <VariantEditDialog
        open={isDialogOpen}
        onOpenChange={setIsDialogOpen}
        product={product}
        variant={editingVariant}
        onSuccess={refreshVariants}
      />
    </div>
  );
}