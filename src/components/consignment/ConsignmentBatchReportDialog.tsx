import { useState, useMemo, useCallback } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';
import { getErrorMessage } from '@/lib/errorMessages';
import { formatCurrency } from '@/lib/formatters';
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Badge } from '@/components/ui/badge';
import { Send, Loader2 } from 'lucide-react';
import type { ConsignmentViewOrder, ConsignmentViewItemSummary } from './consignmentViewTypes';

interface RowState {
  key: string;
  orderId: string;
  itemId: string;
  productName: string;
  variantName: string | null;
  orderCode: string;
  shipped: number;
  sold: number;
  remaining: number;
  unitPrice: number;
  input: string; // raw input string
  note: string;
}

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  storeId: string;
  orders: ConsignmentViewOrder[];
  summaries: Record<string, ConsignmentViewItemSummary>;
  createdById: string;
  onSuccess?: () => void;
}

type InputMode = 'qty' | 'remaining';

export function ConsignmentBatchReportDialog({
  open,
  onOpenChange,
  storeId,
  orders,
  summaries,
  createdById,
  onSuccess,
}: Props) {
  const queryClient = useQueryClient();
  const [mode, setMode] = useState<InputMode>('qty');
  const [globalNote, setGlobalNote] = useState('');
  const [filter, setFilter] = useState('');
  const [rows, setRows] = useState<RowState[]>([]);
  const [initialized, setInitialized] = useState(false);
  const [progress, setProgress] = useState<{ done: number; total: number } | null>(null);

  // Build rows from orders whenever dialog opens
  const buildRows = useCallback(() => {
    const out: RowState[] = [];
    for (const order of orders) {
      if (order.status !== 'active') continue;
      if (!order.received_at) continue;
      for (const item of order.items || []) {
        const s = summaries[item.id];
        const remaining = s ? s.remaining_quantity : (item.quantity || 0);
        if (remaining <= 0) continue;
        const shipped = s ? s.shipped_quantity : (item.quantity || 0);
        const sold = s ? s.sold_quantity : 0;
        out.push({
          key: `${order.id}:${item.id}`,
          orderId: order.id,
          itemId: item.id,
          productName: (item as any).product?.name || '未知商品',
          variantName: (item as any).variant?.name || null,
          orderCode: order.code,
          shipped,
          sold,
          remaining,
          unitPrice: item.unit_price || 0,
          input: '',
          note: '',
        });
      }
    }
    return out;
  }, [orders, summaries]);

  // reset on open
  if (open && !initialized) {
    setRows(buildRows());
    setInitialized(true);
    setMode('qty');
    setGlobalNote('');
    setProgress(null);
  }
  if (!open && initialized) {
    setInitialized(false);
  }

  const updateInput = (key: string, val: string) => {
    setRows((prev) => prev.map((r) => (r.key === key ? { ...r, input: val } : r)));
  };

  // Compute sold qty per row based on mode + input, with clamping
  const computed = useMemo(() => {
    return rows.map((r) => {
      const num = parseFloat(r.input);
      const val = isNaN(num) ? 0 : num;
      let sold = 0;
      let valid = true;
      let err = '';
      if (mode === 'qty') {
        if (val < 0) { valid = false; err = '不可為負'; }
        else if (val > r.remaining) { valid = false; err = `超過可回報 ${r.remaining}`; }
        else sold = val;
      } else {
        // remaining mode: input = new remaining
        if (val < 0) { valid = false; err = '不可為負'; }
        else if (val > r.remaining) { valid = false; err = `不可大於目前剩餘 ${r.remaining}`; }
        else sold = r.remaining - val;
      }
      // re-check against remaining (avoid oversell)
      if (sold > r.remaining) { valid = false; err = '超過可回報數量'; sold = r.remaining; }
      if (sold < 0) { valid = false; err = '計算異常'; sold = 0; }
      return { ...r, sold, valid, err };
    });
  }, [rows, mode]);

  const totalSold = computed.reduce((s, r) => s + (r.valid ? r.sold : 0), 0);
  const totalAmount = computed.reduce((s, r) => s + (r.valid ? r.sold * r.unitPrice : 0), 0);
  const hasAny = computed.some((r) => r.valid && r.sold > 0);
  const hasInvalid = computed.some((r) => !r.valid && r.input.trim() !== '');

  const displayComputed = useMemo(() => {
    const kw = filter.trim().toLowerCase();
    if (!kw) return computed;
    return computed.filter((r) =>
      r.productName.toLowerCase().includes(kw) ||
      (r.variantName || '').toLowerCase().includes(kw) ||
      r.orderCode.toLowerCase().includes(kw)
    );
  }, [computed, filter]);

  const filled = displayComputed.filter((r) => r.sold > 0);
  const unfilled = displayComputed.filter((r) => r.sold <= 0);
  const displayTotalSold = displayComputed.reduce((s, r) => s + (r.valid ? r.sold : 0), 0);
  const displayTotalAmount = displayComputed.reduce((s, r) => s + (r.valid ? r.sold * r.unitPrice : 0), 0);

  const mutation = useMutation({
    mutationFn: async () => {
      const toSubmit = computed.filter((r) => r.valid && r.sold > 0);
      setProgress({ done: 0, total: toSubmit.length });
      for (let i = 0; i < toSubmit.length; i++) {
        const r = toSubmit[i];
        // re-check remaining before each submit (avoid oversell from stale data)
        // fetch latest summary
        const { data: latest, error: qErr } = await (supabase as any)
          .from('consignment_order_item_summary')
          .select('remaining_quantity')
          .eq('consignment_order_item_id', r.itemId)
          .maybeSingle();
        if (qErr) throw qErr;
        const latestRemaining = latest?.remaining_quantity ?? r.remaining;
        if (r.sold > latestRemaining) {
          throw new Error(`${r.productName} 可回報數量不足（剩 ${latestRemaining}，欲回報 ${r.sold}）`);
        }
        const { error } = await (supabase as any).rpc('report_consignment_sale', {
          p_consignment_order_item_id: r.itemId,
          p_quantity: r.sold,
          p_sale_price: r.unitPrice > 0 ? r.unitPrice : null,
          p_note: (r.note || globalNote) || null,
          p_created_by: createdById,
        });
        if (error) throw error;
        setProgress({ done: i + 1, total: toSubmit.length });
      }
    },
    onSuccess: () => {
      toast.success(`已送出 ${computed.filter((r) => r.valid && r.sold > 0).length} 筆銷售回報，待後台審核`);
      queryClient.invalidateQueries({ queryKey: ['store-consignment'] });
      queryClient.invalidateQueries({ queryKey: ['admin-consignment'] });
      queryClient.invalidateQueries({ queryKey: ['consignment'] });
      onSuccess?.();
      onOpenChange(false);
    },
    onError: (err: Error) => {
      toast.error(getErrorMessage(err));
      setProgress(null);
    },
  });

  const handleSubmit = () => {
    if (!hasAny || hasInvalid) return;
    mutation.mutate();
  };

  return (
    <Dialog open={open} onOpenChange={(o) => { if (!mutation.isPending) onOpenChange(o); }}>
      <DialogContent className="max-w-4xl max-h-[85vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Send className="h-5 w-5" /> 批次回報銷售
          </DialogTitle>
          <DialogDescription>
            一次回報多筆寄賣商品銷售，售價預設為寄賣售價。送出後待後台審核。
          </DialogDescription>
        </DialogHeader>

        <div className="flex flex-wrap items-center gap-3 py-2">
          <div className="flex items-center gap-2">
            <Label className="text-sm">輸入模式</Label>
            <div className="flex gap-1">
              <Button
                size="sm"
                variant={mode === 'qty' ? 'default' : 'outline'}
                onClick={() => { setMode('qty'); setRows((p) => p.map((r) => ({ ...r, input: '' }))); }}
                disabled={mutation.isPending}
              >
                本次銷售數量
              </Button>
              <Button
                size="sm"
                variant={mode === 'remaining' ? 'default' : 'outline'}
                onClick={() => { setMode('remaining'); setRows((p) => p.map((r) => ({ ...r, input: '' }))); }}
                disabled={mutation.isPending}
              >
                剩餘庫存
              </Button>
            </div>
          </div>
          <div className="flex-1 min-w-[160px]">
            <Input
              value={filter}
              onChange={(e) => setFilter(e.target.value)}
              placeholder="篩選商品/單號"
              disabled={mutation.isPending}
            />
          </div>
          <div className="flex-1 min-w-[200px]">
            <Input
              value={globalNote}
              onChange={(e) => setGlobalNote(e.target.value)}
              placeholder="全域備註（選填）"
              disabled={mutation.isPending}
            />
          </div>
        </div>

        {rows.length === 0 ? (
          <div className="py-8 text-center text-muted-foreground">目前沒有可回報的品項</div>
        ) : displayComputed.length === 0 ? (
          <div className="py-8 text-center text-muted-foreground">查無符合「{filter}」的品項</div>
        ) : (
          <div className="space-y-4">
            {filled.length > 0 && (
              <div className="border rounded-md overflow-x-auto border-blue-200">
                <div className="px-3 py-1.5 bg-blue-50 text-sm font-medium text-blue-700 flex items-center gap-2">
                  已填數量 <Badge variant="secondary">{filled.length} 筆</Badge>
                </div>
                <table className="w-full text-sm">
                  <thead className="bg-muted/40">
                    <tr>
                      <th className="text-left py-2 px-2 font-medium whitespace-nowrap">商品</th>
                      <th className="text-left py-2 px-2 font-medium whitespace-nowrap">單號</th>
                      <th className="text-right py-2 px-2 font-medium whitespace-nowrap">可回報</th>
                      <th className="text-right py-2 px-2 font-medium whitespace-nowrap">
                        {mode === 'qty' ? '本次銷售數量' : '售後剩餘'}
                      </th>
                      <th className="text-right py-2 px-2 font-medium whitespace-nowrap">售價</th>
                      <th className="text-right py-2 px-2 font-medium whitespace-nowrap">本次金額</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filled.map((r) => (
                      <tr key={r.key} className="border-b last:border-0 bg-blue-50/30">
                        <td className="py-2 px-2">
                          <div className="font-medium">{r.productName}</div>
                          {r.variantName && (
                            <div className="text-xs text-muted-foreground">{r.variantName}</div>
                          )}
                        </td>
                        <td className="py-2 px-2 text-xs text-muted-foreground whitespace-nowrap">{r.orderCode}</td>
                        <td className="py-2 px-2 text-right tabular-nums">{r.remaining}</td>
                        <td className="py-2 px-2">
                          <Input
                            type="number"
                            min={0}
                            step="0.01"
                            value={r.input}
                            onChange={(e) => updateInput(r.key, e.target.value)}
                            disabled={mutation.isPending}
                            className={`h-8 text-right ${r.err ? 'border-destructive' : ''}`}
                            placeholder="0"
                          />
                          {r.err && (
                            <p className="text-xs text-destructive mt-0.5">{r.err}</p>
                          )}
                          {r.sold > 0 && mode === 'remaining' && (
                            <p className="text-xs text-muted-foreground mt-0.5">售出 {r.sold}</p>
                          )}
                        </td>
                        <td className="py-2 px-2 text-right tabular-nums whitespace-nowrap">
                          {formatCurrency(r.unitPrice)}
                        </td>
                        <td className="py-2 px-2 text-right tabular-nums font-medium">
                          {r.sold > 0 ? formatCurrency(r.sold * r.unitPrice) : '—'}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            {unfilled.length > 0 && (
              <div className="border rounded-md overflow-x-auto">
                <div className="px-3 py-1.5 bg-muted/40 text-sm font-medium text-muted-foreground flex items-center gap-2">
                  未填 <Badge variant="outline">{unfilled.length} 筆</Badge>
                </div>
                <table className="w-full text-sm">
                  <thead className="bg-muted/40">
                    <tr>
                      <th className="text-left py-2 px-2 font-medium whitespace-nowrap">商品</th>
                      <th className="text-left py-2 px-2 font-medium whitespace-nowrap">單號</th>
                      <th className="text-right py-2 px-2 font-medium whitespace-nowrap">可回報</th>
                      <th className="text-right py-2 px-2 font-medium whitespace-nowrap">
                        {mode === 'qty' ? '本次銷售數量' : '售後剩餘'}
                      </th>
                      <th className="text-right py-2 px-2 font-medium whitespace-nowrap">售價</th>
                      <th className="text-right py-2 px-2 font-medium whitespace-nowrap">本次金額</th>
                    </tr>
                  </thead>
                  <tbody>
                    {unfilled.map((r) => (
                      <tr key={r.key} className="border-b last:border-0">
                        <td className="py-2 px-2">
                          <div className="font-medium">{r.productName}</div>
                          {r.variantName && (
                            <div className="text-xs text-muted-foreground">{r.variantName}</div>
                          )}
                        </td>
                        <td className="py-2 px-2 text-xs text-muted-foreground whitespace-nowrap">{r.orderCode}</td>
                        <td className="py-2 px-2 text-right tabular-nums">{r.remaining}</td>
                        <td className="py-2 px-2">
                          <Input
                            type="number"
                            min={0}
                            step="0.01"
                            value={r.input}
                            onChange={(e) => updateInput(r.key, e.target.value)}
                            disabled={mutation.isPending}
                            className={`h-8 text-right ${r.err ? 'border-destructive' : ''}`}
                            placeholder="0"
                          />
                          {r.err && (
                            <p className="text-xs text-destructive mt-0.5">{r.err}</p>
                          )}
                          {r.sold > 0 && mode === 'remaining' && (
                            <p className="text-xs text-muted-foreground mt-0.5">售出 {r.sold}</p>
                          )}
                        </td>
                        <td className="py-2 px-2 text-right tabular-nums whitespace-nowrap">
                          {formatCurrency(r.unitPrice)}
                        </td>
                        <td className="py-2 px-2 text-right tabular-nums font-medium">
                          {r.sold > 0 ? formatCurrency(r.sold * r.unitPrice) : '—'}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            <div className="flex items-center justify-between text-sm font-medium bg-muted/30 rounded-md px-3 py-2">
              <span>合計（共 {displayComputed.length} 項，已填 {filled.length}）</span>
              <span>售出 {displayTotalSold} 件 · {formatCurrency(displayTotalAmount)}</span>
            </div>
          </div>
        )}

        {progress && (
          <div className="text-sm text-muted-foreground">
            送出中 {progress.done} / {progress.total}…
          </div>
        )}

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)} disabled={mutation.isPending}>
            取消
          </Button>
          <Button onClick={handleSubmit} disabled={mutation.isPending || !hasAny || hasInvalid}>
            {mutation.isPending ? (
              <><Loader2 className="h-4 w-4 mr-1 animate-spin" />送出中…</>
            ) : (
              <><Send className="h-4 w-4 mr-1" />送出回報（{computed.filter((r) => r.valid && r.sold > 0).length} 筆）</>
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}