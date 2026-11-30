import { useLayoutEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useConsignment } from './hooks/useConsignment';
import { OrderListTab } from './components/OrderListTab';
import { ConsignmentGroupedView } from '@/components/consignment/ConsignmentGroupedView';
import { ConsignmentBatchReportDialog } from '@/components/consignment/ConsignmentBatchReportDialog';
import { CreateOrderDialog } from './components/CreateOrderDialog';
import { OrderDetailDialog } from './components/OrderDetailDialog';
import { ReportsTab } from './components/ReportsTab';
import { ConsignmentOrder } from './types';
import { DocImportDialog } from '@/components/orders/DocImportDialog';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { usePageHeader } from '@/components/layout/PageHeaderContext';
import { useAuth } from '@/hooks/useAuth';
import { Plus, ClipboardList, ClipboardCheck, ListOrdered, Building2, FileUp, Send } from 'lucide-react';

export default function AdminConsignment() {
  const { user } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();
  const [activeTab, setActiveTab] = useState(searchParams.get('tab') || 'orders');
  const [view, setView] = useState<string>(searchParams.get('view') || 'list');
  const [createOpen, setCreateOpen] = useState(false);
  const [importOpen, setImportOpen] = useState(false);
  const [viewingOrder, setViewingOrder] = useState<ConsignmentOrder | null>(null);
  const [batchOpen, setBatchOpen] = useState(false);
  const [batchStoreId, setBatchStoreId] = useState<string | null>(null);
  const {
    orders,
    ordersLoading,
    orderSummaries,
    pendingReports,
    reportsLoading,
    confirmedReports,
    confirmedReportsLoading,
  } = useConsignment();

  const { setPageHeader } = usePageHeader();

  const setViewParam = (v: string) => {
    setView(v);
    setSearchParams((prev) => {
      const next = new URLSearchParams(prev);
      if (v !== 'list') next.set("view", v);
      else next.delete("view");
      return next;
    }, { replace: true });
  };

  // 手機版把頁面標題交給 sticky MobileHeader 顯示（桌機仍用頁面內的大標，故 mobileOnly）
  useLayoutEffect(() => {
    setPageHeader({ title: '寄賣管理', mobileOnly: true, documentTitle: '寄賣管理' });
    return () => setPageHeader(null);
  }, [setPageHeader]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-end gap-2 md:justify-between">
        <div className="hidden md:block">
          <h1 className="text-2xl font-bold tracking-tight">寄賣管理</h1>
          <p className="text-muted-foreground">管理廠商寄賣收貨與店家寄賣出貨、銷售回報審核與結算</p>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" onClick={() => setImportOpen(true)}>
            <FileUp className="h-4 w-4 mr-2" /> 匯入
          </Button>
          <Button onClick={() => setCreateOpen(true)}>
            <Plus className="h-4 w-4 mr-2" /> 建立寄賣單
          </Button>
        </div>
      </div>

      <Tabs value={activeTab} onValueChange={(v) => {
        setActiveTab(v);
        setSearchParams((prev) => {
          const next = new URLSearchParams(prev);
          next.set("tab", v);
          return next;
        }, { replace: true });
      }} className="space-y-4">
        <TabsList>
          <TabsTrigger value="orders" className="flex items-center gap-2">
            <ClipboardList className="h-4 w-4" /> 寄賣單
          </TabsTrigger>
          <TabsTrigger value="reports" className="flex items-center gap-2">
            <ClipboardCheck className="h-4 w-4" />
            銷售回報審核
            {pendingReports.length > 0 && (
              <span className="ml-1 rounded-full bg-destructive text-destructive-foreground text-xs px-1.5">
                {pendingReports.length}
              </span>
            )}
          </TabsTrigger>
        </TabsList>

        <TabsContent value="orders" className="space-y-4">
          {/* View toggle: 訂單視角 / 店家視角 */}
          <div className="flex gap-1">
            <Button
              variant={view === 'list' ? 'default' : 'outline'}
              size="sm"
              onClick={() => setViewParam('list')}
            >
              <ListOrdered className="h-4 w-4 mr-1.5" />訂單視角
            </Button>
            <Button
              variant={view === 'partner' ? 'default' : 'outline'}
              size="sm"
              onClick={() => setViewParam('partner')}
            >
              <Building2 className="h-4 w-4 mr-1.5" />店家視角
            </Button>
          </div>

          {view === 'partner' ? (
            <ConsignmentGroupedView
              orders={orders}
              summaries={orderSummaries}
              onView={(order) => setViewingOrder(order)}
              isLoading={ordersLoading}
              renderGroupActions={(group) => (
                group.kind === 'store' ? (
                  <Button
                    size="sm"
                    variant="outline"
                    className="text-blue-600 border-blue-500 hover:bg-blue-50"
                    onClick={() => { setBatchStoreId(group.partnerId); setBatchOpen(true); }}
                    disabled={!group.orders.some((o) => (o as any).received_at && o.status === 'active')}
                  >
                    <Send className="h-3.5 w-3.5 mr-1" /> 批次回報
                  </Button>
                ) : null
              )}
            />
          ) : (
            <OrderListTab
              orders={orders}
              onView={(order) => setViewingOrder(order)}
              isLoading={ordersLoading}
            />
          )}
        </TabsContent>

        <TabsContent value="reports" className="space-y-4">
          <ReportsTab
            reports={pendingReports}
            isLoading={reportsLoading}
            confirmedReports={confirmedReports}
            confirmedLoading={confirmedReportsLoading}
          />
        </TabsContent>
      </Tabs>

      <CreateOrderDialog open={createOpen} onOpenChange={setCreateOpen} />

      <DocImportDialog
        kind="consignment"
        open={importOpen}
        onOpenChange={setImportOpen}
      />

      <OrderDetailDialog
        order={viewingOrder}
        onClose={() => setViewingOrder(null)}
      />

      <ConsignmentBatchReportDialog
        open={batchOpen}
        onOpenChange={(o) => { setBatchOpen(o); if (!o) setBatchStoreId(null); }}
        storeId={batchStoreId || ''}
        orders={(orders || []).filter((o: any) => (o.store?.id || o.store_id) === batchStoreId) as any}
        summaries={orderSummaries}
        createdById={user?.id || ''}
      />
    </div>
  );
}
