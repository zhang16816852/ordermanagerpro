import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from '@/components/ui/table';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { Fragment } from 'react';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Search, ChevronRight, ChevronDown, Save, Loader2, ShieldCheck, Filter, Zap } from 'lucide-react';
import { toast } from 'sonner';
import { supabase } from '@/integrations/supabase/client';
import { useQuery } from '@tanstack/react-query';
import { useProductCostMap } from '@/hooks/useProductCost';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { useMemo, useState } from 'react';
import type { Dispatch, SetStateAction } from 'react';
import type { ProductWithDetails } from '@/types/product';
import type { RepRecord, ProfileRecord, CostRow, CostItemInput } from '../repsTypes';

interface CostSettingsTabProps {
  reps: RepRecord[];
  profileOf: (userId: string) => ProfileRecord | undefined;
  costRepId: string;
  setCostRepId: (v: string) => void;
  costSearch: string;
  setCostSearch: (v: string) => void;
  filteredCostProducts: ProductWithDetails[];
  repCosts: CostRow[];
  expandedCostProducts: Set<string>;
  setExpandedCostProducts: Dispatch<SetStateAction<Set<string>>>;
  costDrafts: Record<string, string>;
  setCostDrafts: Dispatch<SetStateAction<Record<string, string>>>;
  savePending: boolean;
  onSave: (repId: string, items: CostItemInput[]) => void;
}

export function CostSettingsTab({
  reps,
  profileOf,
  costRepId,
  setCostRepId,
  costSearch,
  setCostSearch,
  filteredCostProducts,
  repCosts,
  expandedCostProducts,
  setExpandedCostProducts,
  costDrafts,
  setCostDrafts,
  savePending,
  onSave,
}: CostSettingsTabProps) {
  // 供應商篩選
  const [supplierFilter, setSupplierFilter] = useState<string>('all');
  const { data: suppliers = [] } = useQuery<{ id: string; name: string }[]>({
    queryKey: ['reps-cost-suppliers'],
    queryFn: async () => {
      const { data, error } = await (supabase as any)
        .from('suppliers')
        .select('id, name')
        .order('name');
      if (error) throw error;
      return data || [];
    },
  });

  // 該供應商有進貨過的產品 ID 集合（基於 purchase_order_items）
  const { data: supplierProductMap = {} } = useQuery<Record<string, Set<string>>>({
    queryKey: ['reps-cost-supplier-products'],
    queryFn: async () => {
      const { data, error } = await (supabase as any)
        .from('purchase_order_items')
        .select('product_id, purchase_orders!inner(supplier_id)')
        .limit(10000);
      if (error) throw error;
      const map: Record<string, Set<string>> = {};
      for (const row of (data || [])) {
        const sid = row.purchase_orders?.supplier_id;
        if (!sid) continue;
        if (!map[sid]) map[sid] = new Set();
        map[sid].add(row.product_id);
      }
      return map;
    },
    staleTime: 5 * 60 * 1000,
  });

  // 進貨成本參考
  const { costOf: poCostOf } = useProductCostMap();

  // 快速設定 dialog
  const [quickSetOpen, setQuickSetOpen] = useState(false);
  const [quickSetMode, setQuickSetMode] = useState<'fixed' | 'percent'>('fixed');
  const [quickSetValue, setQuickSetValue] = useState('');
  const [quickSetOverwrite, setQuickSetOverwrite] = useState(false);

  // 依供應商篩選後的產品（基於該供應商有進貨過的商品）
  const supplierFilteredProducts = useMemo(() => {
    if (supplierFilter === 'all') return filteredCostProducts;
    const productSet = supplierProductMap[supplierFilter];
    if (!productSet) return [];
    return filteredCostProducts.filter(p => productSet.has(p.id));
  }, [filteredCostProducts, supplierFilter, supplierProductMap]);

  // 批次設定：將未設定的品項設為進貨成本 (+N)
  const applyQuickSet = (mode: 'cost' | 'fixed' | 'percent', value: number) => {
    const newDrafts = { ...costDrafts };
    let applied = 0;
    let skipped = 0;
    for (const p of supplierFilteredProducts) {
      const variants = p.variants || [];
      const targets = variants.length > 0 ? variants : [null];
      for (const v of targets) {
        const key = v ? `${p.id}:${v.id}` : p.id;
        // 只影響未設定的品項（除非 overwrite）
        const existing = repCosts.find(c => c.product_id === p.id && c.variant_id === (v ? v.id : null));
        if (!quickSetOverwrite && existing) { skipped++; continue; }
        const baseCost = poCostOf(p.id, v ? v.id : null)?.cost;
        if (!baseCost || baseCost <= 0) { skipped++; continue; }
        let newCost = baseCost;
        if (mode === 'fixed') newCost = baseCost + value;
        else if (mode === 'percent') newCost = baseCost * (1 + value / 100);
        newDrafts[key] = String(Math.round(newCost * 100) / 100);
        applied++;
      }
    }
    setCostDrafts(newDrafts);
    toast.success(`已設定 ${applied} 項${skipped > 0 ? `，跳過 ${skipped} 項` : ''}`);
    setQuickSetOpen(false);
  };

  return (
    <> 
    <Card className="h-full flex flex-col">
      <CardHeader className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <CardTitle>業務進貨成本</CardTitle>
        <div className="flex flex-col sm:flex-row gap-2 flex-wrap">
          <Select value={costRepId} onValueChange={(v) => { setCostRepId(v); setCostDrafts({}); }}>
            <SelectTrigger className="w-64">
              <SelectValue placeholder="選擇業務" />
            </SelectTrigger>
            <SelectContent>
              {reps.map((r) => {
                const p = profileOf(r.user_id);
                return (
                  <SelectItem key={r.user_id} value={r.user_id}>{p?.full_name || p?.email || r.user_id}</SelectItem>
                );
              })}
            </SelectContent>
          </Select>
          <div className="relative w-56">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input aria-label="搜尋產品"
              placeholder="搜尋產品"
              className="pl-10"
              value={costSearch}
              onChange={(e) => setCostSearch(e.target.value)}
            />
          </div>
          <Select value={supplierFilter} onValueChange={setSupplierFilter}>
            <SelectTrigger className="w-48">
              <SelectValue placeholder="全部供應商" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">全部供應商</SelectItem>
              {suppliers.map((s) => (
                <SelectItem key={s.id} value={s.id}>{s.name}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </CardHeader>
      <CardContent className="flex-1 flex flex-col">
        {!costRepId ? (
          <p className="text-muted-foreground text-center py-8">請先選擇業務</p>
        ) : (
          <>
            <div className="flex items-center justify-between mb-3">
              <p className="text-sm text-muted-foreground">
                共 {supplierFilteredProducts.length} 個產品 / {supplierFilteredProducts.reduce((s, p) => s + ((p.variants || []).length || 1), 0)} 個變體
                <span className="ml-2 text-xs text-muted-foreground/70">（搜尋與供應商為交集篩選）</span>
              </p>
              <div className="flex gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  title="檢查所有品項的業務成本是否 ≥ 進貨成本，避免業務利潤為負"
                  onClick={async () => {
                    if (!costRepId) { toast.info('請先選擇業務'); return; }
                    if (filteredCostProducts.length === 0) { toast.info('無產品可檢查'); return; }
                    let failCount = 0;
                    const failures: string[] = [];
                    for (const p of filteredCostProducts) {
                      const variants = p.variants || [];
                      if (variants.length === 0) {
                        try {
                          const { data } = await (supabase as any).rpc('check_rep_cost_guard', {
                            p_rep_id: costRepId,
                            p_product_id: p.id,
                            p_variant_id: null,
                          });
                          if (data?.guard === 'FAIL') {
                            failCount++;
                            failures.push(`${p.name}: 業務成本 $${data.rep_cost} < 進貨成本 $${data.purchase_cost}`);
                          }
                        } catch (e) {
                             // eslint-disable-next-line no-console
                             console.error(e);
                             toast.error('檢查失敗');
                           }
                      } else {
                        for (const v of variants) {
                          try {
                            const { data } = await (supabase as any).rpc('check_rep_cost_guard', {
                              p_rep_id: costRepId,
                              p_product_id: p.id,
                              p_variant_id: v.id,
                            });
                            if (data?.guard === 'FAIL') {
                              failCount++;
                              failures.push(`${p.name} / ${v.name || v.sku}: 業務成本 $${data.rep_cost} < 進貨成本 $${data.purchase_cost}`);
                            }
                          } catch (e) {
                             // eslint-disable-next-line no-console
                             console.error(e);
                             toast.error('檢查失敗');
                           }
                        }
                      }
                    }
                    if (failCount === 0) {
                      toast.success('成本守門通過，無異常');
                    } else {
                      toast.error(`發現 ${failCount} 項成本異常`);
                      console.warn('Cost guard failures:', failures);
                    }
                  }}
                >
                  <ShieldCheck className="mr-1 h-4 w-4" />
                  成本守門
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  title="將未設定的品項設為進貨成本"
                  disabled={!costRepId}
                  onClick={() => applyQuickSet('cost', 0)}
                >
                  <Zap className="mr-1 h-4 w-4" />
                  設為進貨成本
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  title="進貨成本 + 固定金額或百分比"
                  disabled={!costRepId}
                  onClick={() => setQuickSetOpen(true)}
                >
                  <Zap className="mr-1 h-4 w-4" />
                  進貨成本 +N
                </Button>
                <Button
                size="sm"
                disabled={savePending}
                onClick={() => {
                  const dirtyEntries = Object.entries(costDrafts).filter(([k, v]) => {
                    const costRow = repCosts.find(c => {
                      if (k.includes(':')) {
                        const [, vid] = k.split(':');
                        return c.product_id === k.split(':')[0] && c.variant_id === vid;
                      }
                      return c.product_id === k && c.variant_id === null;
                    });
                    const saved = costRow ? String(costRow.cost) : '';
                    return v !== saved;
                  });
                  if (dirtyEntries.length === 0) { toast.info('無變更'); return; }
                  const items = dirtyEntries
                    .map(([key, val]): CostItemInput | null => {
                      const [pid, vid] = key.includes(':') ? key.split(':') : [key, null];
                      if (val === '') return { product_id: pid, variant_id: vid, cost: null };
                      const num = Number(val);
                      if (Number.isNaN(num) || num < 0) return null;
                      return { product_id: pid, variant_id: vid, cost: num };
                    })
                    .filter((x): x is CostItemInput => x !== null);
                  if (items.length === 0) { toast.info('沒有有效的變更'); return; }
                  onSave(costRepId, items);
                }}
              >
                {savePending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="mr-1 h-4 w-4" />}
                全部儲存
              </Button>
              </div>
            </div>
            <div className="flex-1 min-h-[400px] overflow-auto border rounded-md">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="w-8" />
                    <TableHead>產品 / 變體</TableHead>
                    <TableHead className="w-48">業務成本</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {supplierFilteredProducts.length === 0 ? (
                    <TableRow><TableCell colSpan={3} className="text-center text-muted-foreground">無產品</TableCell></TableRow>
                  ) : (
                    supplierFilteredProducts.map((p) => {
                      const variants = p.variants || [];
                      const hasVariants = variants.length > 0;
                      const isExpanded = expandedCostProducts.has(p.id);
                      const costKey = p.id;
                      const costRow = repCosts.find(c => c.product_id === p.id && c.variant_id === null);
                      const draft = costDrafts[costKey] ?? (costRow ? String(costRow.cost) : '');
                      const totalVariantCost = variants.reduce((sum, v) => {
                        const vr = repCosts.find(c => c.product_id === p.id && c.variant_id === v.id);
                        return sum + (vr ? Number(vr.cost) || 0 : 0);
                      }, 0);

                      return (
                        <Fragment key={`product-${p.id}`}>
                          <TableRow
                            className={hasVariants ? 'cursor-pointer hover:bg-muted/50' : ''}
                            onClick={() => {
                              if (hasVariants) {
                                setExpandedCostProducts(prev => {
                                  const next = new Set(prev);
                                  if (next.has(p.id)) next.delete(p.id); else next.add(p.id);
                                  return next;
                                });
                              }
                            }}
                          >
                            <TableCell className="w-8">
                              {hasVariants ? (
                                isExpanded ? <ChevronDown className="h-4 w-4 text-muted-foreground" /> : <ChevronRight className="h-4 w-4 text-muted-foreground" />
                              ) : (
                                <span className="inline-block w-4" />
                              )}
                            </TableCell>
                            <TableCell>
                              <div className="font-medium">{p.name}</div>
                              {p.code && <div className="text-xs text-muted-foreground">{p.code}</div>}
                              {hasVariants && (
                                <div className="text-xs text-muted-foreground mt-0.5">
                                  {variants.length} 個變體
                                  {totalVariantCost > 0 && <span className="ml-1">（合計 ${totalVariantCost.toLocaleString()}）</span>}
                                </div>
                              )}
                            </TableCell>
                            <TableCell onClick={(e) => e.stopPropagation()}>
                              <Input
                                type="number"
                                min={0}
                                placeholder={hasVariants ? '統一設定' : '未設定'}
                                value={draft}
                                onChange={(e) => setCostDrafts(prev => ({ ...prev, [costKey]: e.target.value }))}
                                className="h-8 w-full"
                              />
                            </TableCell>
                          </TableRow>
                          {hasVariants && isExpanded && variants.map((v) => {
                            const vKey = `${p.id}:${v.id}`;
                            const vCostRow = repCosts.find(c => c.product_id === p.id && c.variant_id === v.id);
                            const vDraft = costDrafts[vKey] ?? (vCostRow ? String(vCostRow.cost) : '');
                            const vWholesale = Number(v.wholesale_price) || 0;
                            return (
                              <TableRow key={`variant-${v.id}`} className="bg-muted/20">
                                <TableCell />
                                <TableCell>
                                  <div className="pl-6 text-sm">
                                    {v.name || v.sku || `變體`}
                                    {v.sku && v.name && <span className="text-muted-foreground ml-1">({v.sku})</span>}
                                  </div>
                                  {/* 採購成本參考 */}
                                  {(() => {
                                    const poCost = poCostOf(p.id, v.id)?.cost;
                                    if (poCost && poCost > 0) {
                                      return <div className="pl-6 text-[10px] text-blue-600">採購成本：${poCost.toLocaleString()}</div>;
                                    }
                                    return null;
                                  })()}
                                </TableCell>
                                <TableCell>
                                  <Input
                                    type="number"
                                    min={0}
                                    placeholder={vWholesale > 0 ? `預設 $${vWholesale.toLocaleString()}` : '未設定'}
                                    title={vWholesale > 0 ? `進貨成本：$${vWholesale.toLocaleString()}` : undefined}
                                    value={vDraft}
                                    onChange={(e) => setCostDrafts(prev => ({ ...prev, [vKey]: e.target.value }))}
                                    className="h-8 w-full"
                                  />
                                </TableCell>
                              </TableRow>
                            );
                          })}
                        </Fragment>
                      );
                    })
                  )}
                </TableBody>
              </Table>
            </div>
          </>
        )}
      </CardContent>
    </Card>

    {/* 快速設定 dialog */}
    <Dialog open={quickSetOpen} onOpenChange={setQuickSetOpen}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>進貨成本 + N 批次設定</DialogTitle>
        </DialogHeader>
        <div className="space-y-4 py-2">
          <div className="space-y-2">
            <Label>加價方式</Label>
            <RadioGroup value={quickSetMode} onValueChange={(v) => setQuickSetMode(v as 'fixed' | 'percent')}>
              <div className="flex items-center space-x-2">
                <RadioGroupItem value="fixed" id="mode-fixed" />
                <Label htmlFor="mode-fixed">固定金額 (+N)</Label>
              </div>
              <div className="flex items-center space-x-2">
                <RadioGroupItem value="percent" id="mode-percent" />
                <Label htmlFor="mode-percent">百分比 (+N%)</Label>
              </div>
            </RadioGroup>
          </div>
          <div className="space-y-2">
            <Label>{quickSetMode === 'fixed' ? '加價金額' : '加價百分比 (%)'}</Label>
            <Input
              type="number"
              min={0}
              step={quickSetMode === 'fixed' ? 1 : 0.1}
              value={quickSetValue}
              onChange={(e) => setQuickSetValue(e.target.value)}
              placeholder={quickSetMode === 'fixed' ? '例如：10' : '例如：20'}
            />
          </div>
          <div className="flex items-center space-x-2">
            <input aria-label="overwrite"
              type="checkbox"
              id="overwrite"
              checked={quickSetOverwrite}
              onChange={(e) => setQuickSetOverwrite(e.target.checked)}
              className="h-4 w-4"
            />
            <Label htmlFor="overwrite" className="text-sm">覆蓋已設定的品項</Label>
          </div>
          <p className="text-xs text-muted-foreground">
            將對 {supplierFilteredProducts.length} 個篩選品項設定業務成本 = 進貨成本 {quickSetMode === 'fixed' ? `+ ${quickSetValue || 0}` : `× (1 + ${quickSetValue || 0}%)`}。無進貨成本的品項將跳過。
          </p>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => setQuickSetOpen(false)}>取消</Button>
          <Button onClick={() => {
            const val = parseFloat(quickSetValue);
            if (isNaN(val) || val < 0) { toast.error('請輸入有效數值'); return; }
            applyQuickSet(quickSetMode, val);
          }}>
            套用
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
    </>
  );
}