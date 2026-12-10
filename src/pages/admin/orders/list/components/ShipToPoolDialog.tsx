import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
  DialogDescription,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Truck, Trash2 } from 'lucide-react';
import { useState, useEffect, useMemo } from 'react';

interface ShipToPoolDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  groupedItems: Record<string, { storeName: string; items: any[] }>;
  onConfirm?: () => void;
  isLoading: boolean;
  onUpdateQuantity?: (id: string, qty: number) => void;
  onConfirmItems?: (items: any[]) => void;
  onRemoveItem?: (id: string) => void;
}

export function ShipToPoolDialog({
  open,
  onOpenChange,
  groupedItems,
  onConfirm,
  isLoading,
  onUpdateQuantity,
  onConfirmItems,
  onRemoveItem,
}: ShipToPoolDialogProps) {
  const showRemove = true;
  // 內部編輯數量（用於 orderPool 等無外部 state 的情境）
  const [editedQty, setEditedQty] = useState<Record<string, number>>({});
  const [removedIds, setRemovedIds] = useState<Set<string>>(new Set());

  useEffect(() => {
    if (!open) return;
    const init: Record<string, number> = {};
    Object.values(groupedItems).forEach((g) => {
      g.items.forEach((it) => {
        init[it.itemId] = it.quantity;
      });
    });
    setEditedQty(init);
    setRemovedIds(new Set());
  }, [open, groupedItems]);

  const visibleGroups = useMemo(() => {
    const out: Record<string, { storeName: string; items: any[] }> = {};
    Object.entries(groupedItems).forEach(([sid, g]) => {
      const items = g.items.filter((it) => !removedIds.has(it.itemId));
      if (items.length > 0) out[sid] = { storeName: g.storeName, items };
    });
    return out;
  }, [groupedItems, removedIds]);

  const totalCount = Object.values(visibleGroups).reduce((sum, g) => sum + g.items.length, 0);

  const handleChange = (id: string, v: string, max: number) => {
    const n = parseInt(v, 10);
    if (Number.isNaN(n)) return;
    const clamped = Math.min(Math.max(1, n), max);
    setEditedQty((prev) => ({ ...prev, [id]: clamped }));
    if (onUpdateQuantity) onUpdateQuantity(id, clamped);
  };

  const handleRemove = (id: string) => {
    setRemovedIds((prev) => new Set(prev).add(id));
    if (onRemoveItem) onRemoveItem(id);
  };

  const handleConfirm = () => {
    if (onConfirmItems) {
      const items = Object.values(visibleGroups).flatMap((g) =>
        g.items.map((it) => ({
          ...it,
          quantity: editedQty[it.itemId] ?? it.quantity,
        }))
      );
      onConfirmItems(items);
    } else {
      onConfirm?.();
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[80vh] flex flex-col p-0">
        <DialogHeader className="p-6 pb-2">
          <DialogTitle className="flex items-center gap-2 text-xl font-bold">
            <Truck className="h-6 w-6 text-primary" />
            確認加入出貨池
          </DialogTitle>
          <DialogDescription>
            請核對即將加入出貨池的品項清單，可調整出貨數量。加入後，倉庫人員將可看到這些需求並開始進行配貨。
          </DialogDescription>
        </DialogHeader>

        <div className="flex-1 overflow-y-auto px-6 py-4 space-y-8">
          {Object.entries(visibleGroups).map(([storeId, group]) => (
            <div key={storeId} className="space-y-3">
              <div className="flex items-center justify-between border-b pb-1">
                <h3 className="font-bold text-lg text-primary">{group.storeName}</h3>
                <span className="text-xs text-muted-foreground">{group.items.length} 個品項</span>
              </div>
              <Table>
                <TableHeader className="bg-muted/30">
                  <TableRow>
                    <TableHead>SKU</TableHead>
                    <TableHead>產品名稱</TableHead>
                    <TableHead className="text-right">出貨數量</TableHead>
                    {showRemove && <TableHead className="w-10"></TableHead>}
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {group.items.map((item) => {
                    const max = item.maxQuantity ?? item.quantity;
                    const val = editedQty[item.itemId] ?? item.quantity;
                    return (
                      <TableRow key={item.itemId}>
                        <TableCell className="font-mono text-xs">{item.sku}</TableCell>
                        <TableCell className="text-sm font-medium">{item.productName}</TableCell>
                        <TableCell className="text-right">
                          <Input
                            type="number"
                            min={1}
                            max={max}
                            value={val}
                            onChange={(e) => handleChange(item.itemId, e.target.value, max)}
                            className="w-20 text-right ml-auto"
                          />
                          <div className="text-[10px] text-muted-foreground mt-0.5">
                            最多 {max}
                          </div>
                        </TableCell>
                        {showRemove && (
                          <TableCell className="text-right">
                            <Button
                              variant="ghost"
                              size="icon"
                              className="h-8 w-8 text-muted-foreground hover:text-destructive"
                              onClick={() => handleRemove(item.itemId)}
                            >
                              <Trash2 className="h-4 w-4" />
                            </Button>
                          </TableCell>
                        )}
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </div>
          ))}
        </div>

        <DialogFooter className="p-6 pt-2 bg-muted/20 border-t">
          <div className="flex-1 text-sm text-muted-foreground self-center">
            共計 {totalCount} 個品項待出貨
          </div>
          <Button variant="outline" onClick={() => onOpenChange(false)} disabled={isLoading}>
            取消
          </Button>
          <Button onClick={handleConfirm} disabled={isLoading} className="shadow-lg">
            {isLoading ? '處理中...' : '確認加入'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}