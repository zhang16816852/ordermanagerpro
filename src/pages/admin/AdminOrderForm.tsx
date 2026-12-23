import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { ArrowLeft, AlertTriangle, FolderOpen, Send, Truck, ShoppingBag, PackageCheck, X, Package, Save, Undo2 } from 'lucide-react';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { OrderInfoCard } from '@/components/order/OrderInfoCard';
import { OrderItemsPanel } from '@/components/order/OrderItemsPanel';
import { ProductSelector } from '@/components/order/ProductSelector';
import { DeliveryTypeCard } from '@/components/shipping/DeliveryTypeCard';

import { useAdminOrderFormController } from './orders/form/useAdminOrderFormController';
import { useAdminOrderFormHeader, statusLabels } from './orders/form/useAdminOrderFormHeader';
import { DirectShipDialog } from './orders/form/DirectShipDialog';
import { PoSyncConfirmDialog } from './orders/form/PoSyncConfirmDialog';
import { DraftPickerDialog } from './orders/form/DraftPickerDialog';
import { selectDraftRows } from './orders/form/draftPicker';
import { PO_STATUS_LABELS, type PurchaseOrderStatus } from './purchase-orders/types';

export default function AdminOrderForm() {
  const c = useAdminOrderFormController();
  const navigate = useNavigate();
  useAdminOrderFormHeader({
    isEditMode: c.isEditMode,
    orderType: c.orderType,
    isPurchaseEdit: c.isPurchaseEdit,
    orderIdVal: c.orderIdVal,
    orderCodeVal: c.orderCodeVal,
    orderStatusVal: c.orderStatusVal,
    orderConsignmentMode: c.orderConsignmentMode,
    displayStoreName: c.displayStoreName,
    isTogglePending: c.isTogglePending,
    onToggleStatus: () => c.toggleStatusMutation.mutate(),
    navigate,
    navigateBack: c.navigateBack,
  });

  const [draftPickerOpen, setDraftPickerOpen] = useState(false);
  const draftCount = useMemo(() => selectDraftRows(c.allDrafts).length, [c.allDrafts]);

  // Loading / empty states
  if (c.isEditMode && c.editDocLoading) {
    return <div className="flex items-center justify-center h-64" role="status" aria-live="polite"><div className="text-muted-foreground">載入中…</div></div>;
  }
  if (c.isEditMode && !c.editDoc) {
    return (
      <div className="flex flex-col items-center justify-center h-64 gap-4">
        <p className="text-muted-foreground">{c.isPurchaseEdit ? '找不到採購單' : '找不到訂單'}</p>
        <Button onClick={() => navigate(c.isPurchaseEdit ? '/admin/purchase-orders' : '/admin/orders')}>
          <ArrowLeft className="mr-2 h-4 w-4" />
          {c.isPurchaseEdit ? '返回採購單列表' : '返回訂單列表'}
        </Button>
      </div>
    );
  }

  const statusInfo = c.isPurchaseEdit
    ? { label: PO_STATUS_LABELS[(c.purchaseStatus as PurchaseOrderStatus)] || c.purchaseStatus, className: 'bg-muted text-muted-foreground' }
    : c.order
      ? statusLabels[c.order.status] || { label: c.order.status, className: 'bg-muted text-muted-foreground' }
      : null;

  const renderOrderInfoCard = (collapsed: boolean = false) => (
    <OrderInfoCard
      orderType={c.orderType}
      isEditMode={c.isEditMode}
      order={c.order}
      displayStoreName={c.displayStoreName}
      displayBrand={c.displayBrand}
      storesList={c.storesList}
      suppliersList={c.suppliersList}
      storeLocked={c.searchParams.get('lockStore') === '1' && !c.isEditMode}
      selectedStoreId={c.selectedStoreId}
      onStoreChange={c.setSelectedStoreId}
      supplierId={c.supplierId}
      onSupplierChange={c.setSupplierId}
      supplierLocked={c.isPurchaseEdit}
      targetStoreId={c.targetStoreId}
      onTargetStoreChange={c.setTargetStoreId}
      expectedDate={c.expectedDate}
      onExpectedDateChange={c.setExpectedDate}
      supplierOrderNumber={c.supplierOrderNumber}
      onSupplierOrderNumberChange={c.setSupplierOrderNumber}
      purchaseOrderDate={c.purchaseOrderDate}
      onPurchaseOrderDateChange={c.isPurchase ? c.setPurchaseOrderDate : undefined}
      purchaseStatus={c.purchaseStatus}
      onPurchaseStatusChange={c.isPurchaseEdit ? c.setPurchaseStatus : undefined}
      purchaseStatusLocked={c.purchaseStatusLocked}
      purchasePurpose={c.purchasePurpose}
      onPurchasePurposeChange={c.isPurchaseEdit ? c.setPurchasePurpose : undefined}
      notes={c.notes}
      onNotesChange={c.setNotes}
      shippedAt={c.shippedAt}
      onShippedAtChange={c.setShippedAt}
      consignmentMode={c.consignmentMode}
      onConsignmentModeChange={c.handleConsignmentModeChange}
      consignmentModePending={c.toggleConsignmentModeMutation.isPending}
      isRep={c.isRep}
      items={c.items}
      getItemWarehouse={c.getItemWarehouse}
      itemWarehouses={c.itemWarehouses}
      onItemWarehouseChange={(id, w) => c.setItemWarehouses((prev) => ({ ...prev, [id]: w }))}
      itemSources={c.itemSources}
      onItemSourceChange={(id, src) => c.setItemSources((prev) => ({ ...prev, [id]: src }))}
      activePanel={c.activePanel}
      onTogglePanel={() => c.setActivePanel(c.activePanel === 'information' ? null : 'information')}
      collapsed={collapsed}
    />
  );

  const renderProductSelector = (bare: boolean = false, collapsed: boolean = false) => {
    // 已取消的採購單不可再挑選商品新增品項（RPC 亦拒絕任何 item payload），以唯讀提示取代商品目錄
    if (c.purchaseCancelled) {
      return (
        <div className="flex h-full min-h-[120px] items-center justify-center rounded-lg border border-dashed p-6 text-center text-sm text-muted-foreground">
          此採購單已取消，無法新增品項
        </div>
      );
    }
    return (
      <ProductSelector
        products={c.storeProducts}
        productsLoading={c.productsLoading}
        filteredProducts={c.filteredProducts}
        storeId={c.draftKey}
        viewMode={c.viewMode}
        onViewModeChange={c.setViewMode}
        productSearch={c.productSearch}
        onSearchChange={c.setProductSearch}
        filterSheetOpen={c.filterSheetOpen}
        onFilterSheetToggle={() => c.setFilterSheetOpen((v) => !v)}
        selectedCategory={c.selectedCategory}
        onCategoryChange={c.handleCategoryChange}
        selectedSpecs={c.selectedSpecs}
        onSpecChange={c.handleSpecChange}
        selectedBrands={c.selectedBrandsParam}
        onBrandChange={c.handleBrandsChange}
        onClearFilters={c.handleClearFilters}
        onRefresh={c.refreshProducts}
        isRefreshing={c.isRefreshingProducts}
        activePanel={c.activePanel}
        onTogglePanel={() => c.setActivePanel(c.activePanel === 'products' ? null : 'products')}
        bare={bare}
        collapsed={collapsed}
      />
    );
  };

  const renderDeliveryCard = (collapsed: boolean = false) =>
    c.orderType === 'sales' ? (
      <DeliveryTypeCard
        value={c.deliveryType}
        onValueChange={c.setDeliveryType}
        activePanel={c.activePanel}
        onTogglePanel={() => c.setActivePanel(c.activePanel === 'delivery' ? null : 'delivery')}
        collapsed={collapsed}
      />
    ) : null;

  const renderOrderItemsPanel = (collapsed: boolean = false) => (
    <OrderItemsPanel
      isEditMode={c.isEditMode}
      orderType={c.orderType}
      items={c.isPurchaseReturn ? c.items.map((it) => ({ ...it, lineType: 'return' as const })) : c.items}
      products={c.storeProducts}
      onUpdateQuantity={c.handleQuantityChange}
      onUpdatePrice={c.handlePriceChange}
      onRemove={c.handleRemoveItem}
      onSplit={c.handleSplitItem}
      onReorder={c.handleReorder}
      onUpdateLineType={c.orderType === 'sales' ? c.handleUpdateLineType : undefined}
      priceSyncMap={c.priceSyncMap}
      onTogglePriceSync={c.handleTogglePriceSync}
      activePanel={c.activePanel}
      onTogglePanel={() => c.setActivePanel(c.activePanel === 'items' ? null : 'items')}
      collapsed={collapsed}
    />
  );

  return (
    <div className="space-y-4">
      {/* Type selector (create mode only) + draft picker */}
      {!c.isEditMode && (
        <div className="flex items-center gap-2">
          {!c.isRep && (
            <Tabs value={c.orderType} onValueChange={c.handleOrderTypeChange}>
              <TabsList className="h-auto flex-wrap gap-1 p-1 sm:flex-nowrap">
                <TabsTrigger value="sales" className="gap-1.5 text-xs sm:text-sm">
                  <ShoppingBag className="h-3.5 w-3.5 sm:h-4 sm:w-4" />銷售訂單
                </TabsTrigger>
                <TabsTrigger value="purchase" className="gap-1.5 text-xs sm:text-sm">
                  <Truck className="h-3.5 w-3.5 sm:h-4 sm:w-4" />採購單
                </TabsTrigger>
                <TabsTrigger value="purchase_return" className="gap-1.5 text-xs sm:text-sm">
                  <Undo2 className="h-3.5 w-3.5 sm:h-4 sm:w-4" />採購退貨
                </TabsTrigger>
                <TabsTrigger value="consignment_receive" className="gap-1.5 text-xs sm:text-sm">
                  <PackageCheck className="h-3.5 w-3.5 sm:h-4 sm:w-4" />寄賣收貨
                </TabsTrigger>
                <TabsTrigger value="consignment_send" className="gap-1.5 text-xs sm:text-sm">
                  <Send className="h-3.5 w-3.5 sm:h-4 sm:w-4" />寄賣出貨
                </TabsTrigger>
              </TabsList>
            </Tabs>
          )}
          <Button
            variant="outline"
            size="sm"
            className="ml-auto gap-1.5"
            onClick={() => setDraftPickerOpen(true)}
          >
            <FolderOpen className="h-4 w-4" />
            草稿
            {draftCount > 0 && (
              <Badge variant="secondary" className="ml-0.5 px-1.5">
                {draftCount}
              </Badge>
            )}
          </Button>
        </div>
      )}

      {/* Warning for non-pending orders */}
      {c.isEditMode && !c.isPurchaseEdit && c.editDoc!.status !== 'pending' && (
        <Alert variant="default" className="border-yellow-500 bg-yellow-50 dark:bg-yellow-950/20">
          <AlertTriangle className="h-4 w-4 text-yellow-600" />
          <AlertDescription className="text-yellow-800 dark:text-yellow-200">
            此訂單狀態為「{statusInfo?.label}」，部分品項可能已在出貨池或已出貨。修改時請謹慎操作，避免資料不一致。
          </AlertDescription>
        </Alert>
      )}

      {/* 採購編輯：收貨／取消後的編輯限制提示 */}
      {c.isPurchaseEdit && c.purchaseItemsLocked && (
        <Alert variant="default" className="border-yellow-500 bg-yellow-50 dark:bg-yellow-950/20">
          <AlertTriangle className="h-4 w-4 text-yellow-600" />
          <AlertDescription className="text-yellow-800 dark:text-yellow-200">
            {c.purchaseCancelled
              ? '此採購單已取消，品項不可新增、修改、刪除或排序（仍可調整備註與狀態）。'
              : '此採購單已有收貨品項：已收貨品項不可刪除或降低數量，狀態由收貨結果決定。'}
          </AlertDescription>
        </Alert>
      )}

      {/* Main area - DESKTOP (lg+): responsive expandable layout */}
      <div className="hidden lg:flex flex-col gap-4 lg:h-[calc(100vh-210px)]">
        {c.activePanel === 'items' ? (
          <>
            {/* Order items expanded: OrderInfo (top-left, header only) + ProductSelector (top-right, header only) | OrderItems (bottom, full height) */}
            <div className="flex flex-row gap-4 shrink-0">
              <div className="flex flex-col gap-4 lg:w-[380px] shrink-0 min-h-0 overflow-auto">
                {renderOrderInfoCard(true)}
                {renderDeliveryCard(true)}
              </div>
              <div className="flex-1 min-w-0">{renderProductSelector(false, true)}</div>
            </div>
            <div className="flex-1 min-h-0 overflow-auto">{renderOrderItemsPanel(false)}</div>
          </>
        ) : c.activePanel === 'information' ? (
          <>
            {/* Information expanded: OrderInfo (left, full height) | OrderItems (top-right) + ProductSelector (bottom-right) */}
            <div className="flex flex-row gap-4 min-h-0 lg:flex-1">
              <div className="flex flex-col gap-4 lg:flex-[5] min-w-0 overflow-auto h-full">
                {renderOrderInfoCard(false)}
                {renderDeliveryCard(true)}
              </div>
              <div className="flex flex-col gap-4 lg:flex-[5] min-w-0 overflow-hidden">
                <div className="flex-1 min-h-0 overflow-auto">{renderOrderItemsPanel(false)}</div>
                <div className="flex-1 min-h-0 overflow-auto">{renderProductSelector(false, false)}</div>
              </div>
            </div>
          </>
        ) : c.activePanel === 'products' ? (
          <>
            {/* Products expanded: OrderInfo (top-left, collapsed) + OrderItems (bottom-left) | ProductSelector (right, wide) */}
            <div className="flex flex-row gap-4 min-h-0 lg:flex-1">
              <div className="flex flex-col gap-4 lg:flex-[3] min-w-0 overflow-hidden">
                <div className="shrink-0">{renderOrderInfoCard(true)}</div>
                <div className="shrink-0">{renderDeliveryCard(true)}</div>
                <div className="flex-1 min-h-0 overflow-auto">{renderOrderItemsPanel(false)}</div>
              </div>
              <div className="lg:flex-[7] min-w-0 overflow-auto h-full">{renderProductSelector(false, false)}</div>
            </div>
          </>
        ) : c.activePanel === 'delivery' ? (
          <>
            {/* Delivery expanded: OrderInfo (top-left, collapsed) + Delivery (left, full height) | OrderItems (top-right) + ProductSelector (bottom-right) */}
            <div className="flex flex-row gap-4 min-h-0 lg:flex-1">
              <div className="flex flex-col gap-4 lg:flex-[5] min-w-0 overflow-auto h-full">
                <div className="shrink-0">{renderOrderInfoCard(true)}</div>
                {renderDeliveryCard(false)}
              </div>
              <div className="flex flex-col gap-4 lg:flex-[5] min-w-0 overflow-hidden">
                <div className="flex-1 min-h-0 overflow-auto">{renderOrderItemsPanel(false)}</div>
                <div className="flex-1 min-h-0 overflow-auto">{renderProductSelector(false, false)}</div>
              </div>
            </div>
          </>
        ) : (
          <>
            {/* Default balanced layout: OrderInfo (top-left) + OrderItems (bottom-left) | ProductSelector (right) */}
            <div className="flex flex-row gap-4 min-h-0 lg:flex-1">
              <div className="flex flex-col gap-4 lg:flex-[3] min-w-0 overflow-hidden">
                <div className="shrink-0 max-h-[340px] overflow-auto">{renderOrderInfoCard(false)}</div>
                <div className="shrink-0 max-h-[320px] overflow-auto">{renderDeliveryCard()}</div>
                <div className="flex-1 min-h-0 overflow-auto">{renderOrderItemsPanel(false)}</div>
              </div>
              <div className="lg:flex-[7] min-w-0 overflow-auto h-full">{renderProductSelector(false, false)}</div>
            </div>
          </>
        )}
      </div>

      {/* Main area - MOBILE (<lg): order info + order items inline, catalog in right drawer */}
      <div className="lg:hidden flex flex-col gap-4">
        {renderOrderInfoCard(false)}
        {renderDeliveryCard()}
        {renderOrderItemsPanel(false)}
      </div>

      {/* Mobile bottom floating button (hidden when drawer open) */}
      {!c.mobileCatalogOpen && (
        <button
          type="button"
          onClick={() => c.setMobileCatalogOpen(true)}
          className="lg:hidden fixed bottom-20 right-4 z-40 flex h-12 w-12 items-center justify-center rounded-full bg-primary text-primary-foreground shadow-lg"
          aria-label="開啟商品選擇"
        >
          <Package className="h-6 w-6" />
        </button>
      )}

      {/* Mobile right-side catalog drawer */}
      {c.mobileCatalogOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div aria-hidden="true" className="absolute inset-0 bg-black/40" onClick={() => c.setMobileCatalogOpen(false)} />
          <div className="absolute inset-y-0 right-0 w-full max-w-md bg-background shadow-xl flex flex-col">
            <div className="flex items-center justify-between p-3 border-b shrink-0">
              <span className="font-semibold">商品選擇</span>
              <Button variant="ghost" size="icon" onClick={() => c.setMobileCatalogOpen(false)} aria-label="關閉" className="h-10 w-10">
                <X className="h-5 w-5" />
              </Button>
            </div>
            <div className="flex-1 min-h-0 overflow-hidden">{renderProductSelector(true)}</div>
          </div>
        </div>
      )}

      {/* Actions */}
      <div className="flex justify-end gap-3">
        {c.isEditMode ? (
          <>
            {['pending', 'processing'].includes(c.order?.status ?? '') && !c.isRep && (
              <Button variant="default" onClick={() => c.setDirectShipDialogOpen(true)} disabled={c.isSubmitting}>
                <Send className="mr-2 h-4 w-4" />
                {c.order?.consignment_mode ? '寄賣出貨' : '轉銷貨單'}
              </Button>
            )}
            <Button onClick={() => c.runSave()} disabled={c.isSubmitting}>
              <Save className="mr-2 h-4 w-4" />
              {c.updateOrderMutation.isPending ? '儲存中…' : '儲存變更'}
            </Button>
          </>
        ) : c.orderType === 'sales' ? (
          <>
            <Button onClick={() => c.createPendingMutation.mutate()} disabled={c.isSubmitting || c.items.length === 0}>
              {c.createPendingMutation.isPending ? '建立中…' : '建立訂單'}
            </Button>
            {!c.isRep && (
              <Button onClick={c.handleCreateWithSalesNote} disabled={c.isSubmitting || c.items.length === 0} variant="default">
                {c.consignmentMode ? '建立訂單並寄賣出貨' : '建立訂單並開立銷貨單'}
              </Button>
            )}
          </>
        ) : c.orderType === 'purchase' ? (
          <Button onClick={() => c.createPurchaseOrderMutation.mutate()} disabled={c.isSubmitting || c.items.length === 0 || !c.supplierId}>
            {c.createPurchaseOrderMutation.isPending ? '建立中…' : '建立採購單'}
          </Button>
        ) : c.orderType === 'purchase_return' ? (
          <Button onClick={() => c.createPurchaseReturnMutation.mutate()} disabled={c.isSubmitting || c.items.length === 0 || !c.supplierId}>
            {c.createPurchaseReturnMutation.isPending ? '建立中…' : '建立採購退貨單'}
          </Button>
        ) : c.orderType === 'consignment_receive' ? (
          <Button onClick={() => c.createConsignmentReceiveMutation.mutate()} disabled={c.isSubmitting || c.items.length === 0 || !c.supplierId}>
            {c.createConsignmentReceiveMutation.isPending ? '建立中…' : '建立寄賣收貨單'}
          </Button>
        ) : (
          <Button onClick={() => c.createConsignmentSendMutation.mutate()} disabled={c.isSubmitting || c.items.length === 0 || !c.targetStoreId}>
            {c.createConsignmentSendMutation.isPending ? '建立中…' : '建立寄賣出貨單'}
          </Button>
        )}
      </div>

      {/* Draft picker dialog */}
      <DraftPickerDialog
        open={draftPickerOpen}
        onOpenChange={setDraftPickerOpen}
        drafts={c.allDrafts}
        stores={c.storesList}
        currentKey={c.draftKey}
        onOpenDraft={c.openDraft}
        onDeleteDraft={c.deleteDraft}
      />

      {/* Direct Ship Dialog：僅顯示尚有未出貨量的品項，避免已出貨品項重複出貨 */}
      <DirectShipDialog
        open={c.directShipDialogOpen}
        onOpenChange={(open) => {
          c.setDirectShipDialogOpen(open);
          if (open) c.setItemWarehouses({});
        }}
        order={c.order}
        orderId={c.orderId}
        items={c.items.filter((i) => (i.shippedQuantity ?? 0) < i.quantity)}
        displayStoreName={c.displayStoreName}
        defaultDeliveryMethodId={c.storeInfo?.default_delivery_method_id}
        deliveryType={c.deliveryType}
        shippedAt={c.shippedAt}
        onShippedAtChange={c.setShippedAt}
        getItemWarehouse={c.getItemWarehouse}
        onItemWarehouseChange={(id, w) => c.setItemWarehouses((prev) => ({ ...prev, [id]: w }))}
        itemSources={c.itemSources}
        onItemSourceChange={(id, src) => c.setItemSources((prev) => ({ ...prev, [id]: src }))}
        isPending={c.directShipMutation.isPending}
        onConfirm={(delivery, itemQuantities) => c.runDirectShip(delivery, itemQuantities)}
      />

      <PoSyncConfirmDialog
        open={c.poSyncDialogOpen}
        changes={c.poSyncChanges}
        isPending={c.poSyncSaving}
        onOpenChange={c.handlePoSyncOpenChange}
        onConfirm={(overrides) => c.confirmPoSync(overrides)}
      />
    </div>
  );
}