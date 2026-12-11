import { useState, useMemo } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useSearchParams } from 'react-router-dom';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { toast } from 'sonner';
import { getErrorMessage } from '@/lib/errorMessages';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription,
} from '@/components/ui/dialog';
import { Package, PackageCheck, Send } from 'lucide-react';
import { SalesNoteListTable } from '@/components/sales/SalesNoteListTable';
import { SalesNoteDetailDialog } from '@/components/sales/SalesNoteDetailDialog';
import type { SalesNoteDetail } from '@/components/sales/SalesNoteDetailDialog';
import { useDocumentProfit, type DocProfitInputItem } from '@/hooks/useDocumentProfit';
import { useRepStoreAssignments } from '@/hooks/useRepStoreAssignments';
import { useBusinessProfitCalculator, businessProfitSummary } from '@/hooks/useBusinessProfit';
import { sumProfit, type ProfitLine, type ProfitSummary } from '@/utils/grossProfit';
import { ConsignmentGroupedView } from '@/components/consignment/ConsignmentGroupedView';
import { ConsignmentBatchReportDialog } from '@/components/consignment/ConsignmentBatchReportDialog';
import type {
  ConsignmentViewOrder,
  ConsignmentViewStatus,
} from '@/components/consignment/consignmentViewTypes';
import { useStoreConsignment } from './salesNotes/useStoreConsignment';
import { useStoreSalesNotes } from './salesNotes/useStoreSalesNotes';
import { useStoreConfirmReceive } from './salesNotes/useStoreConfirmReceive';
import { mapSalesNotes } from './salesNotes/salesNotesMappers';

import type {
  SalesNoteWithItems,
  SalesNoteSummary,
  SummaryRow,
  ConsignmentItem,
  ConsignmentOrderRow,
} from './salesNotes/salesNotesTypes';

export default function StoreSalesNotes() {
  const { user, storeRoles } = useAuth();
  const storeId = storeRoles[0]?.store_id;
  const queryClient = useQueryClient();
  const [searchParams, setSearchParams] = useSearchParams();
  const [activeTab, setActiveTab] = useState(searchParams.get('tab') || 'consignment');

  const [selectedNoteId, setSelectedNoteId] = useState<string | null>(null);
  const [reportItem, setReportItem] = useState<{ orderId: string; itemId: string } | null>(null);
  const [batchOpen, setBatchOpen] = useState(false);
  const [quantity, setQuantity] = useState<number>(1);
  const [salePrice, setSalePrice] = useState<string>("");
  const [note, setNote] = useState<string>("");

  const { data: salesNotes, isLoading: notesLoading } = useStoreSalesNotes(storeId);

  const confirmReceiveMutation = useStoreConfirmReceive(user?.id, () => setSelectedNoteId(null));

  const { data: consignmentData, isLoading: consignmentLoading } = useStoreConsignment(storeId);

  const summaries = consignmentData?.summaries || {};
  const orderList = useMemo(() => consignmentData?.orders ?? [], [consignmentData?.orders]);

  const consignmentViewOrders = useMemo<ConsignmentViewOrder[]>(
    () =>
      orderList.map((order) => ({
        id: order.id,
        code: order.code,
        direction: 'send_to_store' as const,
        status: order.status as ConsignmentViewStatus,
        created_at: order.created_at,
        shipped_at: order.shipped_at,
        received_at: order.received_at,
        note: order.note,
        store: { id: storeId || '', name: storeRoles[0]?.store_name || '本店' },
        items: (order.items || []).map((item) => ({
          id: item.id,
          quantity: item.quantity,
          unit_price: item.unit_price,
          product: item.product,
          variant: item.product_variant,
        })),
      })),
    [orderList, storeId, storeRoles]
  );

  const reportMutation = useMutation({
    mutationFn: async ({ itemId }: { orderId: string; itemId: string }) => {
      if (!user) throw new Error("未登入");
      const { data, error } = await (supabase as any).rpc("report_consignment_sale", {
        p_consignment_order_item_id: itemId,
        p_quantity: quantity,
        p_sale_price: salePrice ? parseFloat(salePrice) : null,
        p_note: note || null,
        p_created_by: user.id,
      });
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      toast.success("銷售回報已送出，待後台審核");
      setReportItem(null);
      setQuantity(1);
      setSalePrice("");
      setNote("");
      queryClient.invalidateQueries({ queryKey: ["store-consignment"] });
    },
    onError: (error: Error) => toast.error(getErrorMessage(error)),
  });

  const confirmReceiptMutation = useMutation({
    mutationFn: async (orderId: string) => {
      if (!user) throw new Error("未登入");
      const { error } = await (supabase as any).rpc("confirm_consignment_receipt", {
        p_consignment_order_id: orderId,
        p_received_by: user.id,
      });
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("已確認收貨，可開始回報銷售");
      queryClient.invalidateQueries({ queryKey: ["store-consignment"] });
    },
    onError: (error: Error) => toast.error(getErrorMessage(error)),
  });

  const openReport = (orderId: string, itemId: string) => {
    const order = orderList.find((o) => o.id === orderId);
    if (order && !order.received_at) {
      toast.warning("請先確認收貨，再回報銷售");
      return;
    }
    const summary = summaries[itemId];
    const available = summary ? summary.remaining_quantity : 0;
    if (available <= 0) {
      toast.warning("此商品沒有可回報的剩餘數量");
      return;
    }
    setQuantity(1);
    setReportItem({ orderId, itemId });
  };

  const mappedSalesNotes = useMemo<SalesNoteSummary[]>(() => mapSalesNotes(salesNotes), [salesNotes]);
  const selectedNote = selectedNoteId ? salesNotes?.find((n) => n.id === selectedNoteId) : undefined;

  // 毛利／業務利潤（單一門市，只需為目前開啟的單據計算）
  const detailProfitInput = useMemo<DocProfitInputItem[]>(() => {
    if (!selectedNote) return [];
    return [...selectedNote.sales_note_items].map((item) => {
      const oi = (item as any).order_items;
      return {
        key: `${selectedNote.id}:${item.id}`,
        productId: oi?.product_id,
        variantId: oi?.variant_id ?? null,
        // 退貨列以負數傳入，營業額與成本同為負自然對沖
        quantity: (oi?.line_type === 'return' || oi?.line_type === 'defective') ? -(item.quantity || 0) : item.quantity || 0,
        unitPrice: oi?.unit_price || 0,
        snapshotCost: oi?.unit_cost ?? null,
        lineType: oi?.line_type ?? null,
      };
    });
  }, [selectedNote]);

  const detailDocProfit = useDocumentProfit(detailProfitInput);
  const { assignments, isRepStore } = useRepStoreAssignments();
  const { calcForStore, costOf } = useBusinessProfitCalculator(assignments.map((a) => a.rep_id));

  const detailProfit = useMemo<{
    summary: ProfitSummary | null;
    mode: "business" | "gross";
    commission: number | null;
    repName: string | null;
  }>(() => {
    if (!selectedNote) return { summary: null, mode: "gross", commission: null, repName: null };
    const lines: ProfitLine[] = [];
    for (const row of detailProfitInput) {
      const l = detailDocProfit.byKey.get(row.key);
      if (l) lines.push(l);
    }
    const gross = lines.length > 0 ? sumProfit(lines) : null;
    const biz = calcForStore(
      selectedNote.store_id,
      detailProfitInput.map((r) => ({
        productId: r.productId,
        variantId: r.variantId,
        quantity: r.quantity,
        unitPrice: r.unitPrice,
        snapshotCost: r.snapshotCost,
        lineType: r.lineType,
      }))
    );
    if (biz) {
      const revenue = gross?.revenue ?? 0;
      return {
        summary: businessProfitSummary(revenue, biz),
        mode: 'business',
        commission: biz.commission,
        repName: biz.repName,
      };
    }
    return { summary: gross, mode: 'gross', commission: null, repName: null };
  }, [selectedNote, detailProfitInput, detailDocProfit.byKey, calcForStore]);

  const selectedNoteDetail = useMemo<SalesNoteDetail | null>(() => {
    if (!selectedNoteId || !salesNotes) return null;
    const note = salesNotes.find((n) => n.id === selectedNoteId);
    if (!note) return null;

    return {
      id: note.id,
      code: note.code,
      store_id: note.store_id,
      status: note.status,
      payment_status: note.payment_status,
      created_at: note.created_at,
      shipped_at: note.shipped_at,
      received_at: note.received_at,
      notes: note.notes,
      delivery_type: note.delivery_type,
      shipping_fee: note.shipping_fee,
      shipping_cost: note.shipping_cost,
      delivery_method_id: note.delivery_method_id,
      delivery_method_title: note.delivery_method_title,
      delivery_method_code: note.delivery_method_code,
      shipping_address: note.shipping_address,
      profit: detailProfit.summary,
      profitMode: detailProfit.mode,
      commission: detailProfit.commission,
      repName: detailProfit.repName,
      items: [...note.sales_note_items]
        .sort((a, b) => ((a as any).sort_order ?? 0) - ((b as any).sort_order ?? 0))
        .map((item) => {
          const line = detailDocProfit.byKey.get(`${note.id}:${item.id}`);
          const oi = (item as any).order_items;
          // 有業務門市時逐列成本改用「業務口徑」，避免總額是業務利潤但明細成本是毛利口徑
          const bizLine = isRepStore(note.store_id)
            ? costOf(note.store_id, {
                productId: oi?.product_id,
                variantId: oi?.variant_id ?? null,
                quantity: item.quantity || 0,
                unitPrice: oi?.unit_price || 0,
                snapshotCost: oi?.unit_cost ?? null,
                lineType: oi?.line_type,
              })
            : null;
          return {
            id: item.id,
            orderItemId: (item as any).order_items?.id,
            orderCode: (item as any).order_items?.order?.code,
            purchaseOrderId: (item as any).order_items?.cost_source_po?.purchase_orders?.id ?? null,
            purchaseOrderCode: (item as any).order_items?.cost_source_po?.purchase_orders?.supplier_order_number ?? null,
            quantity: item.quantity,
            returnedQuantity: (item as any).returned_quantity ?? 0,
            productSku: item.order_items?.product?.code || '',
            productName: item.order_items?.product?.name || '',
            variantName: item.order_items?.product_variant?.name || null,
            unitPrice: (item as any).order_items?.unit_price,
            unitCost: bizLine ? bizLine.unitCost : line?.cost ?? null,
            costKnown: bizLine ? bizLine.costKnown : line?.costKnown ?? false,
            costMatchStatus: (item as any).order_items?.cost_match_status,
            lineType: (item as any).order_items?.line_type,
            lineNote: (item as any).order_items?.line_note,
            sortOrder: (item as any).sort_order ?? 0,
          };
        }),
    };
  }, [selectedNoteId, salesNotes, detailProfit, detailDocProfit.byKey, costOf, isRepStore]);

  const handleConfirmReceive = (noteId: string) => {
    confirmReceiveMutation.mutate(noteId);
  };

  const handleTabChange = (value: string) => {
    setActiveTab(value);
    setSearchParams((prev) => {
      const next = new URLSearchParams(prev);
      next.set("tab", value);
      return next;
    }, { replace: true });
  };

  if (!storeId) {
    return (
      <div className="flex items-center justify-center h-64">
        <p className="text-muted-foreground">您尚未被指派到任何店鋪</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">寄賣與銷貨</h1>
          <p className="text-muted-foreground">回報店家寄賣商品銷售，並確認銷貨單收貨</p>
        </div>
        <Button
          onClick={() => setBatchOpen(true)}
          disabled={!storeId || orderList.length === 0}
        >
          <Send className="h-4 w-4 mr-1" /> 批次回報
        </Button>
      </div>

      <Tabs value={activeTab} onValueChange={handleTabChange} className="space-y-4">
        <TabsList>
          <TabsTrigger value="consignment" className="flex items-center gap-2">
            <Package className="h-4 w-4" aria-hidden="true" />
            寄賣銷售
          </TabsTrigger>
          <TabsTrigger value="sales-notes" className="flex items-center gap-2">
            <Send className="h-4 w-4" aria-hidden="true" />
            銷貨單
          </TabsTrigger>
        </TabsList>

        <TabsContent value="consignment" className="space-y-4">
          <ConsignmentGroupedView
            orders={consignmentViewOrders}
            summaries={summaries}
            isLoading={consignmentLoading}
            emptyState={
              <div className="text-center py-12 text-muted-foreground border-2 border-dashed rounded-lg">
                <Package className="h-12 w-12 mx-auto mb-4 opacity-30" />
                <p className="text-lg font-medium">目前沒有寄賣訂單</p>
                <p className="text-sm">後台建立店家寄賣單並出貨後，即可在此回報銷售</p>
              </div>
            }
            renderOrderActions={(order) => {
              const orderItems = order.items || [];
              const totalShipped = orderItems.reduce(
                (sum, item) => sum + (summaries[item.id]?.shipped_quantity ?? 0),
                0
              );
              const totalSold = orderItems.reduce(
                (sum, item) => sum + (summaries[item.id]?.sold_quantity ?? 0),
                0
              );
              return (
                <>
                  <span className="text-xs text-muted-foreground shrink-0 whitespace-nowrap">
                    已出貨 <span className="font-medium text-foreground">{totalShipped}</span> 件
                    / 已回報 <span className="font-medium text-foreground">{totalSold}</span> 件
                  </span>
                  {!order.received_at && order.status === 'active' && (
                    <Button
                      size="sm"
                      variant="outline"
                      className="text-green-600 border-green-500 hover:bg-green-50 shrink-0"
                      onClick={() => confirmReceiptMutation.mutate(order.id)}
                      disabled={confirmReceiptMutation.isPending}
                    >
                      <PackageCheck className="h-3.5 w-3.5 mr-1" />確認收貨
                    </Button>
                  )}
                </>
              );
            }}
            renderItemActions={(order, item, summary) => {
              const available = summary?.remaining_quantity ?? 0;
              return (
                <Button
                  size="sm"
                  variant="outline"
                  className="text-blue-600 border-blue-500 hover:bg-blue-50"
                  onClick={() => openReport(order.id, item.id)}
                  disabled={available <= 0 || !order.received_at || reportMutation.isPending}
                >
                  <Send className="h-3.5 w-3.5 mr-1" />回報銷售
                </Button>
              );
            }}
            renderProductActions={(product) => {
              const target = product.defaultReportTarget;
              return (
                <Button
                  size="sm"
                  variant="outline"
                  className="text-blue-600 border-blue-500 hover:bg-blue-50"
                  onClick={() => { if (target) openReport(target.orderId, target.itemId); }}
                  disabled={!target || reportMutation.isPending}
                >
                  <Send className="h-3.5 w-3.5 mr-1" />回報銷售
                </Button>
              );
            }}
          />
        </TabsContent>

        <TabsContent value="sales-notes" className="space-y-4">
          <SalesNoteListTable
            data={mappedSalesNotes}
            isLoading={notesLoading}
            onView={handleViewNote}
            showStoreColumn={false}
          />

          <SalesNoteDetailDialog
            note={selectedNoteDetail}
            open={!!selectedNoteId}
            onOpenChange={(open) => !open && setSelectedNoteId(null)}
            onConfirmReceive={handleConfirmReceive}
            isConfirming={confirmReceiveMutation.isPending}
            showSku={false}
          />
        </TabsContent>
      </Tabs>

      <ConsignmentBatchReportDialog
        open={batchOpen}
        onOpenChange={setBatchOpen}
        storeId={storeId || ''}
        orders={orderList as any}
        summaries={summaries}
        createdById={user?.id || ''}
      />

      <Dialog open={!!reportItem} onOpenChange={(open) => { if (!open) { setReportItem(null); setQuantity(1); } }}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>回報銷售</DialogTitle>
            <DialogDescription>填寫本次實際銷售數量與售價（若為預設售價可留空）。</DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-2">
              <Label>銷售數量</Label>
              <Input
                type="number"
                min={1}
                value={quantity}
                onChange={(e) => setQuantity(Math.max(1, parseInt(e.target.value) || 1))}
              />
              <p className="text-xs text-muted-foreground">此商品目前可回報上限：{summaries[reportItem?.itemId || ""]?.remaining_quantity ?? 0}</p>
            </div>
            <div className="space-y-2">
              <Label>實際售價（選填）</Label>
              <Input
                type="number"
                min={0}
                step="0.01"
                value={salePrice}
                onChange={(e) => setSalePrice(e.target.value)}
                placeholder="留空將使用建議售價"
              />
            </div>
            <div className="space-y-2">
              <Label>備註（選填）</Label>
              <Input value={note} onChange={(e) => setNote(e.target.value)} placeholder="輸入備註" />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setReportItem(null)}>取消</Button>
            <Button onClick={() => reportItem && reportMutation.mutate(reportItem)} disabled={reportMutation.isPending}>
              {reportMutation.isPending ? '送出中…' : '送出回報'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );

  function handleViewNote(note: SalesNoteSummary) {
    setSelectedNoteId(note.id);
  }
}
