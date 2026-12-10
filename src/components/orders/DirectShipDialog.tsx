import { useEffect, useRef, useState } from 'react';
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Checkbox } from '@/components/ui/checkbox';
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from '@/components/ui/select';
import { Send, Store, Trash2 } from 'lucide-react';
import { WarehouseSelector } from "@/components/WarehouseSelector";
import { DeliveryType, useDeliveryMethods, deliveryTypeOfMethod } from '@/components/shipping/DeliveryMethodPicker';
import {
  ShippingDeliveryFields, ShippingDeliveryValue,
} from '@/components/shipping/ShippingDeliveryFields';
import {
  ShippingAddressFields, ShippingAddressValue, isEmptyShippingAddress,
} from '@/components/shipping/ShippingAddressFields';

export interface DirectShipDelivery {
  deliveryType: DeliveryType | null;
  deliveryMethodId: string | null;
  trackingCompany: string | null;
  trackingNumber: string | null;
  trackingUrl: string | null;
  shippingAddress?: ShippingAddressValue | null;
  syncToStore?: boolean;
  /** 運費覆寫（顧客實收）；未帶時後端沿用物流方式預設 */
  shippingFee?: number | null;
  /** 物流成本覆寫；未帶時後端沿用物流方式預設 */
  shippingCost?: number | null;
}

export interface DirectShipItemLine {
  id: string;
  productId: string;
  variantId?: string | null;
  name: string;
  quantity: number;
  unitPrice?: number | null;
  lineType?: 'sale' | 'exchange' | 'return' | 'defective';
  isRepair?: boolean;
}

export interface DirectShipOrderContext {
  id: string;
  code?: string | null;
  storeName?: string;
  storeId?: string | null;
  consignmentMode?: boolean;
  deliveryType?: DeliveryType | null;
  deliveryMethodId?: string | null;
  deliveryMethodTitle?: string | null;
  defaultDeliveryMethodId?: string | null;
  // 繼承來源：訂單既有收件地址快照（order.shipping_address）與店家最新地址（stores 地址欄）
  shippingAddress?: ShippingAddressValue | null;
  storeAddress?: ShippingAddressValue | null;
  items: DirectShipItemLine[];
}

interface DirectShipDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  orders: DirectShipOrderContext[];
  shippedAt: string;
  onShippedAtChange: (v: string) => void;
  notes?: string;
  onNotesChange?: (v: string) => void;
  getItemWarehouse: (itemId: string) => string;
  onItemWarehouseChange: (itemId: string, w: string) => void;
  itemSources?: Record<string, string>;
  onItemSourceChange?: (itemId: string, src: string) => void;
  isPending: boolean;
  onConfirm: (delivery: DirectShipDelivery, orderIds: string[], itemQuantities?: Record<string, number>) => void;
}

const isLogistics = (t: DeliveryType | null) => t === 'logistics';

export function DirectShipDialog({
  open,
  onOpenChange,
  orders,
  shippedAt,
  onShippedAtChange,
  notes,
  onNotesChange,
  getItemWarehouse,
  onItemWarehouseChange,
  itemSources,
  onItemSourceChange,
  isPending,
  onConfirm,
}: DirectShipDialogProps) {
  const [delivery, setDelivery] = useState<ShippingDeliveryValue>({
    deliveryType: null,
    deliveryMethodId: null,
    trackingCompany: '',
    trackingNumber: '',
    trackingUrl: '',
  });
  const [shippingAddress, setShippingAddress] = useState<ShippingAddressValue>({
    recipient: '',
    phone: '',
    postal_code: '',
    city: '',
    district: '',
    address: '',
  });
  const [syncToStore, setSyncToStore] = useState(false);
  // 部分出貨：每品項本次出貨數量（key = order_item id）與移除集合
  const [shipQty, setShipQty] = useState<Record<string, number>>({});
  const [removedItems, setRemovedItems] = useState<Set<string>>(new Set());

  const allConsignment = orders.length > 0 && orders.every((o) => o.consignmentMode);
  const orderIds = orders.map((o) => o.id);

  // 開啟時初始化：繼承第一筆訂單的配送類型與物流方式（未設定時由店家預設方式推導）
  const first = orders[0];
  const { data: deliveryMethods = [] } = useDeliveryMethods({ includeInactive: true });
  const firstRef = useRef(first);
  firstRef.current = first;
  const methodsRef = useRef(deliveryMethods);
  methodsRef.current = deliveryMethods;
  const ordersRef = useRef(orders);
  ordersRef.current = orders;

  useEffect(() => {
    if (!open) return;
    const latest = firstRef.current;
    if (!latest) return;
    const defaultMethod =
      latest.defaultDeliveryMethodId
        ? methodsRef.current.find((m) => m.id === latest.defaultDeliveryMethodId)
        : undefined;
    const inherited = (latest.deliveryType as DeliveryType) || deliveryTypeOfMethod(defaultMethod) || 'delivery';
    const selectedMethodId = latest.deliveryMethodId || defaultMethod?.id || null;
    const selectedMethod = selectedMethodId
      ? methodsRef.current.find((m) => m.id === selectedMethodId)
      : undefined;
    setDelivery({
      deliveryType: inherited,
      deliveryMethodId: selectedMethodId,
      trackingCompany: latest.deliveryMethodTitle || '',
      trackingNumber: '',
      trackingUrl: '',
      shippingFee: selectedMethod?.price ?? null,
      shippingCost: selectedMethod?.cost ?? null,
    });
    // 收件地址繼承：訂單快照 → 店家最新地址 → 空
    const addr = latest.shippingAddress || latest.storeAddress;
    setShippingAddress({
      recipient: addr?.recipient || '',
      phone: addr?.phone || '',
      postal_code: addr?.postal_code || '',
      city: addr?.city || '',
      district: addr?.district || '',
      address: addr?.address || '',
    });
    setSyncToStore(false);
    // 初始化部分出貨數量：預設為剩餘量
    const initQty: Record<string, number> = {};
    for (const o of ordersRef.current) {
      for (const it of o.items || []) {
        initQty[it.id] = it.quantity;
      }
    }
    setShipQty(initQty);
    setRemovedItems(new Set());
  }, [open]);

  // 地址與店家目前地址不同時自動勾選「同步至店鋪」（僅地址異動觸發；相同時不主動取消）
  useEffect(() => {
    if (!open) return;
    const latest = firstRef.current;
    const storeAddr = latest?.storeAddress;
    if (!storeAddr || !latest?.storeId || isEmptyShippingAddress(storeAddr)) return;
    const differs =
      shippingAddress.recipient !== (storeAddr.recipient || '') ||
      shippingAddress.phone !== (storeAddr.phone || '') ||
      shippingAddress.postal_code !== (storeAddr.postal_code || '') ||
      shippingAddress.city !== (storeAddr.city || '') ||
      shippingAddress.district !== (storeAddr.district || '') ||
      shippingAddress.address !== (storeAddr.address || '');
    if (differs) setSyncToStore(true);
  }, [shippingAddress, open]);

  const applyStoreAddress = () => {
    const latest = firstRef.current;
    const a = latest?.storeAddress;
    if (!a) return;
    setShippingAddress({
      recipient: a.recipient || '',
      phone: a.phone || '',
      postal_code: a.postal_code || '',
      city: a.city || '',
      district: a.district || '',
      address: a.address || '',
    });
    setSyncToStore(false);
  };

  const handleConfirm = () => {
    const itemQuantities: Record<string, number> = {};
    for (const o of orders) {
      for (const it of o.items || []) {
        if (removedItems.has(it.id)) {
          // 移除的品項送 0，讓 RPC 跳過（CONTINUE WHEN <= 0），不再整單出貨
          itemQuantities[it.id] = 0;
          continue;
        }
        const q = shipQty[it.id];
        if (typeof q === 'number' && q > 0) itemQuantities[it.id] = q;
        else itemQuantities[it.id] = 0;
      }
    }
    onConfirm({
      deliveryType: delivery.deliveryType,
      deliveryMethodId: isLogistics(delivery.deliveryType) ? delivery.deliveryMethodId : null,
      trackingCompany: isLogistics(delivery.deliveryType) ? (delivery.trackingCompany || null) : null,
      trackingNumber: isLogistics(delivery.deliveryType) ? (delivery.trackingNumber || null) : null,
      trackingUrl: isLogistics(delivery.deliveryType) ? (delivery.trackingUrl || null) : null,
      shippingAddress: isLogistics(delivery.deliveryType) && !isEmptyShippingAddress(shippingAddress) ? { ...shippingAddress } : null,
      syncToStore: isLogistics(delivery.deliveryType) && syncToStore,
      shippingFee: isLogistics(delivery.deliveryType) ? (delivery.shippingFee ?? null) : null,
      shippingCost: isLogistics(delivery.deliveryType) ? (delivery.shippingCost ?? null) : null,
    }, orderIds, itemQuantities);
  };

  const showItemRows = (order: DirectShipOrderContext) =>
    order.consignmentMode
      ? onItemSourceChange === undefined
      : true;

  // 依店家分組：同一店家的多張訂單合併為一張銷貨單（後端 direct_ship_orders 亦以 store_id 分組）
  const storeGroups = (() => {
    const groups: { key: string; storeName?: string; orders: DirectShipOrderContext[] }[] = [];
    const index = new Map<string, number>();
    for (const order of orders) {
      const key = order.storeId || order.id;
      const found = index.get(key);
      if (found === undefined) {
        index.set(key, groups.length);
        groups.push({ key, storeName: order.storeName, orders: [order] });
      } else {
        groups[found].orders.push(order);
      }
    }
    return groups;
  })();

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[85vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Send className="h-5 w-5" />
            {allConsignment ? '寄賣出貨' : '直接轉銷貨單'}
          </DialogTitle>
          <DialogDescription>
            {allConsignment
              ? '所有品項將以寄賣模式出貨（不開立銷貨單），店家確認收貨並回報銷售後才會開收款單。'
              : '將訂單的所有剩餘品項直接出貨，跳過出貨池。出貨後訂單狀態將變為「已出貨」。'}
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-4 py-2">
          {storeGroups.map((group) => {
            const allGroupConsignment = group.orders.every((o) => o.consignmentMode);
            return (
              <div key={group.key} className="rounded-lg border">
                <div className="flex items-center gap-2 px-3 py-2 bg-muted/30 font-medium text-sm">
                  <Store className="h-4 w-4 text-muted-foreground" />
                  <span>{group.storeName || '未知店家'}</span>
                  {group.orders.length > 1 && (
                    <span className="text-xs font-normal text-muted-foreground">
                      （合併 {group.orders.length} 張訂單為一張銷貨單）
                    </span>
                  )}
                  {allGroupConsignment && (
                    <span className="text-xs font-normal text-amber-700 bg-amber-50 border border-amber-200 rounded px-1 py-0.5">寄賣</span>
                  )}
                </div>
                {group.orders.map((order) => (
                  <div key={order.id} className={group.orders.length > 1 ? 'border-t' : ''}>
                    {group.orders.length > 1 && (
                      <div className="px-3 py-1.5 bg-muted/10 text-xs text-muted-foreground">
                        {order.code || order.id}
                        {order.consignmentMode ? '（寄賣）' : ''}
                      </div>
                    )}
                    {showItemRows(order) ? (
                      <div className="divide-y">
                        {order.items.filter((item) => !removedItems.has(item.id)).map((item) => (
                          <div key={item.id} className="flex items-center gap-2 px-3 py-2 text-sm">
                            <div className="flex-1 min-w-0">
                              <div className="truncate">
                                {item.name}
                                {item.lineType === 'exchange' && item.isRepair && (
                                  <span className="ml-2 text-xs text-violet-700 bg-violet-50 border border-violet-200 rounded px-1 py-0.5">送修</span>
                                )}
                                {item.lineType === 'exchange' && !item.isRepair && (
                                  <span className="ml-2 text-xs text-sky-700 bg-sky-50 border border-sky-200 rounded px-1 py-0.5">換貨</span>
                                )}
                                {item.lineType === 'return' && (
                                  <span className="ml-2 text-xs text-red-700 bg-red-50 border border-red-200 rounded px-1 py-0.5">退貨</span>
                                )}
                              </div>
                              <div className="text-xs text-muted-foreground">
                                {item.lineType === 'return'
                                  ? <span className="text-red-600">-{item.quantity}件（退貨入庫）</span>
                                  : `剩餘 ${item.quantity} 件`}
                              </div>
                            </div>
                            {/* 本次出貨數量（可修改） */}
                            <div className="flex items-center gap-1">
                              <Input
                                type="number"
                                min={1}
                                max={item.quantity}
                                value={shipQty[item.id] ?? item.quantity}
                                onChange={(e) => {
                                  const v = parseInt(e.target.value, 10);
                                  setShipQty((prev) => ({ ...prev, [item.id]: isNaN(v) ? 0 : v }));
                                }}
                                className="h-8 w-16 text-xs"
                              />
                              <Button
                                type="button"
                                variant="ghost"
                                size="icon"
                                className="h-8 w-8 text-muted-foreground hover:text-destructive"
                                onClick={() => setRemovedItems((prev) => new Set(prev).add(item.id))}
                                aria-label="移除品項"
                              >
                                <Trash2 className="h-4 w-4" />
                              </Button>
                            </div>
                            <WarehouseSelector
                              value={getItemWarehouse(item.id)}
                              onChange={(w) => onItemWarehouseChange(item.id, w)}
                              productId={item.productId}
                              variantId={item.variantId}
                            />
                            {onItemSourceChange && (
                              <Select
                                value={itemSources?.[item.id] || 'self'}
                                onValueChange={(v) => onItemSourceChange(item.id, v)}
                              >
                                <SelectTrigger className="h-8 w-40 text-xs">
                                  <SelectValue />
                                </SelectTrigger>
                                <SelectContent>
                                  <SelectItem value="self">自有庫存</SelectItem>
                                  <SelectItem value="supplier_consignment">供應商寄賣</SelectItem>
                                </SelectContent>
                              </Select>
                            )}
                          </div>
                        ))}
                        {order.items.length > 0 && order.items.every((it) => removedItems.has(it.id)) && (
                          <div className="px-3 py-2 text-xs text-muted-foreground">所有品項已移除</div>
                        )}
                      </div>
                    ) : (
                      <div className="px-3 py-3 text-sm text-muted-foreground">
                        此訂單為寄賣模式，轉出時以店家寄賣方式記錄，不扣自有庫存。
                      </div>
                    )}
                  </div>
                ))}
              </div>
            );
          })}

          <div className="space-y-2">
            <Label>配送類型</Label>
            <ShippingDeliveryFields
              value={delivery}
              onChange={setDelivery}
              showFee
            />
          </div>

          {isLogistics(delivery.deliveryType) && first?.storeAddress && (
            <div className="space-y-3 rounded-lg border p-4">
              <div className="flex items-center justify-between gap-2">
                <div className="text-sm font-medium">收件地址</div>
                <Button type="button" variant="outline" size="sm" onClick={applyStoreAddress}>
                  套用店家最新地址
                </Button>
              </div>
              <ShippingAddressFields
                value={shippingAddress}
                onChange={setShippingAddress}
              />
              {first?.storeId && (
                <label className="flex items-center gap-2 text-sm text-muted-foreground">
                  <Checkbox
                    checked={syncToStore}
                    onCheckedChange={(v) => setSyncToStore(!!v)}
                  />
                  同步至店鋪（出貨後將此地址寫回店家配送地址）
                </label>
              )}
            </div>
          )}

          {/* 本次出貨合計預覽 */}
          {(() => {
            let totalQty = 0;
            let totalAmount = 0;
            let lineCount = 0;
            for (const o of orders) {
              for (const it of o.items || []) {
                if (removedItems.has(it.id)) continue;
                const q = shipQty[it.id];
                const qty = (typeof q === 'number' && q > 0) ? q : (q === 0 ? 0 : it.quantity);
                if (qty <= 0) continue;
                lineCount += 1;
                totalQty += qty;
                totalAmount += qty * (it.unitPrice ?? 0);
              }
            }
            if (lineCount === 0) return null;
            return (
              <div className="rounded-lg border bg-muted/30 px-4 py-3 text-sm space-y-1">
                <div className="flex items-center justify-between">
                  <span className="text-muted-foreground">本次出貨品項</span>
                  <span className="font-medium">{lineCount} 項・{totalQty} 件</span>
                </div>
                {totalAmount > 0 && (
                  <div className="flex items-center justify-between">
                    <span className="text-muted-foreground">商品小計</span>
                    <span className="font-medium">${totalAmount.toLocaleString()}</span>
                  </div>
                )}
                <div className="flex items-center justify-between border-t pt-1 mt-1">
                  <span className="font-medium">出貨後將建立 {storeGroups.length} 張銷貨單</span>
                </div>
              </div>
            );
          })()}

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <Label>出貨時間</Label>
              <Input
                type="datetime-local"
                value={shippedAt}
                onChange={(e) => onShippedAtChange(e.target.value)}
              />
            </div>
            {onNotesChange && (
              <div className="space-y-1.5">
                <Label>備註（選填）</Label>
                <Textarea
                  value={notes || ''}
                  onChange={(e) => onNotesChange(e.target.value)}
                  placeholder="輸入出貨備註..."
                />
              </div>
            )}
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)} disabled={isPending}>
            取消
          </Button>
          <Button
            onClick={handleConfirm}
            disabled={isPending || (isLogistics(delivery.deliveryType) && !delivery.deliveryMethodId) || Object.keys(shipQty).every((k) => removedItems.has(k))}
          >
            {isPending ? '處理中…' : (allConsignment ? '確認寄賣出貨' : '確認轉銷貨單')}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}