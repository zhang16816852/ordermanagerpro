import { useNavigate } from 'react-router-dom';
import { useState } from 'react';
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { OrderDetailDialog } from '@/components/order/OrderDetailDialog';
import { OrderReturnProcessDialog } from '@/components/order/OrderReturnProcessDialog';
import { OrderReturnRevertDialog } from '@/components/order/OrderReturnRevertDialog';
import { DocImportDialog } from '@/components/orders/DocImportDialog';
import { OrdersCardView } from '@/components/order/OrdersCardView';
import { ItemsCardView } from '@/components/order/ItemsCardView';
import { OrderTableView } from './components/OrderTableView';
import { ItemTableView } from './components/ItemTableView';
import { AggregateTableView } from './components/AggregateTableView';
import { AggregateCardsView } from './components/AggregateCardsView';
import { AggregateToPODialog } from './components/AggregateToPODialog';
import { BatchActionBar } from './components/BatchActionBar';
import { ShipToPoolDialog } from './components/ShipToPoolDialog';
import { OrderListHeader } from './components/OrderListHeader';
import { ConvertToConsignmentDialog, DirectShipDialog, ReverseShipmentDialog } from './OrderListDialogs';
import { getOrderShipmentStatus, getOrderTotal } from './orderListUtils';
import { useOrderListPageController } from './useOrderListPageController';
import { cn } from '@/lib/utils';

export default function AdminOrderList() {
  const navigate = useNavigate();
  const c = useOrderListPageController();
  const [importOrdersOpen, setImportOrdersOpen] = useState(false);
  const [returnProcessOpen, setReturnProcessOpen] = useState(false);
  const [returnRevertOpen, setReturnRevertOpen] = useState(false);
  const [confirmDialog, setConfirmDialog] = useState<{
    title: string;
    description: string;
    destructive?: boolean;
    onConfirm: () => void;
  } | null>(null);

  const {
    statusTab,
    viewMode,
    aggStatus,
    search,
    handleSearchChange,
    storeFilter,
    dateFrom,
    handleDateFromChange,
    dateTo,
    handleDateToChange,
    poFilter,
    handlePoFilterChange,
    repFilter,
    handleRepFilterChange,
    repsData,
    stores,
    orders,
    isLoading,
    shippingPoolMap,
    poLinkMap,
    poBindByOrderItem,
    purchasedByOrderKey,
    poOverByOrderKey,
    consignmentBySourceOrderId,
    syncOrdersMutation,
    confirmOrdersMutation,
    addToShippingPoolMutation,
    cancelItemsMutation,
    isRep,
    filteredOrders,
    sortedOrders,
    allPendingItems,
    allCancelledItems,
    aggregatedItems,
    commissionByOrder,
    profitByOrderId,
    orderPoolGroupedItems,
    poItemsSource,
    selectedOrderIds,
    setSelectedOrderIds,
    selectedItems,
    setSelectedItems,
    viewingOrder,
    setViewingOrder,
    shipToPoolOpen,
    setShipToPoolOpen,
    orderPoolOpen,
    setOrderPoolOpen,
    convertToConsignmentOpen,
    setConvertToConsignmentOpen,
    reverseShipmentOrder,
    setReverseShipmentOrder,
    reverseNote,
    setReverseNote,
    directShipDialogOpen,
    setDirectShipDialogOpen,
    directShipAt,
    setDirectShipAt,
    directShipNotes,
    setDirectShipNotes,
    setItemWarehouses,
    getItemWarehouse,
    convertToPOOpen,
    setConvertToPOOpen,
    selectedAggregateItems,
    setSelectedAggregateItems,
    directShipMutation,
    convertToConsignmentMutation,
    unlinkOrdersMutation,
    reverseShipmentMutation,
    handleDeleteOrders,
    handleReverseShipment,
    handleSort,
    groupedSelections,
    handleToggleAggregateSelection,
    handleToggleAllAggregate,
    handleUpdateAggregateQuantity,
    handleExportAggregateCSV,
    handleExportAggregateExcel,
    handleItemToggleSelection,
    handleItemToggleAll,
    handleUpdateItemQuantity,
    hasConsignmentSelection,
    hasNormalSelection,
    allSelectedConsignment,
  } = c;

  return (
    <div className="flex flex-col min-h-[calc(100vh-4rem)] space-y-4 p-4 md:p-6 bg-muted/10">
      <OrderListHeader
        isRep={isRep}
        statusTab={statusTab}
        onStatusTabChange={c.handleStatusTabChange}
        viewMode={viewMode}
        onViewModeChange={c.handleViewModeChange}
        aggStatus={aggStatus}
        onAggStatusChange={c.handleAggStatusChange}
        search={search}
        onSearchChange={handleSearchChange}
        storeFilter={storeFilter}
        onStoreFilterChange={c.handleStoreFilterChange}
        stores={stores as any[]}
        dateFrom={dateFrom}
        onDateFromChange={handleDateFromChange}
        dateTo={dateTo}
        onDateToChange={handleDateToChange}
        poFilter={poFilter}
        onPoFilterChange={handlePoFilterChange}
        businessFilter={c.businessFilter}
        onBusinessFilterChange={c.handleBusinessFilterChange}
        repFilter={repFilter}
        onRepFilterChange={handleRepFilterChange}
        reps={repsData}
        onExportCSV={c.handleExportOrdersCSV}
        syncPending={syncOrdersMutation.isPending}
        onSync={() => syncOrdersMutation.mutate()}
        onImportOrders={() => setImportOrdersOpen(true)}
      />

      <div className="flex-1 min-h-0 flex flex-col pt-2">
        {viewMode === 'orders' && (
          <>
            {/* Desktop: Table */}
            <div className={cn("hidden md:block flex-1 min-h-0", selectedOrderIds.size > 0 && "md:pb-24")}>
              <div className="h-full flex flex-col">
                <OrderTableView
                  orders={sortedOrders}
                  isLoading={isLoading}
                  statusTab={statusTab}
                  selectedOrderIds={selectedOrderIds}
                  onToggleSelection={(id, checked) => {
                    const next = new Set(selectedOrderIds);
                    if (checked) next.add(id); else next.delete(id);
                    setSelectedOrderIds(next);
                  }}
                  onToggleAll={(checked) => {
                    if (checked) setSelectedOrderIds(new Set(sortedOrders.map(o => o.id)));
                    else setSelectedOrderIds(new Set());
                  }}
                  onView={setViewingOrder}
                  onEdit={(id) => navigate(`/admin/orders/${id}/edit${window.location.search}`)}
                  onReverseShipment={handleReverseShipment}
                  sortField={c.sortField}
                  sortDirection={c.sortDirection}
                  onSort={handleSort}
                  poLinkMap={poLinkMap}
                  poBindByOrderItem={poBindByOrderItem}
                  consignmentBySourceOrder={consignmentBySourceOrderId}
                  commissionByOrder={commissionByOrder}
                  profitByOrderId={isRep ? undefined : profitByOrderId}
                />
              </div>
            </div>
            {/* Mobile: Cards */}
            <div className={cn("md:hidden flex-1 min-h-0 flex flex-col", selectedOrderIds.size > 0 && "pb-32")}>
              <OrdersCardView
                orders={filteredOrders}
                isLoading={isLoading}
                onView={setViewingOrder}
                onEdit={(id) => navigate(`/admin/orders/${id}/edit${window.location.search}`)}
                onReverseShipment={handleReverseShipment}
                statusTab={statusTab}
                consignmentBySourceOrder={consignmentBySourceOrderId}
                poBindByOrderItem={poBindByOrderItem}
                getOrderShipmentStatus={getOrderShipmentStatus}
                getOrderTotal={getOrderTotal}
                commissionByOrder={commissionByOrder}
                profitByOrderId={isRep ? undefined : profitByOrderId}
                selectedOrderIds={selectedOrderIds}
                onToggleSelection={(id, checked) => {
                  const next = new Set(selectedOrderIds);
                  if (checked) next.add(id); else next.delete(id);
                  setSelectedOrderIds(next);
                }}
                onToggleAll={(checked) => {
                  if (checked) setSelectedOrderIds(new Set(filteredOrders.map(o => o.id)));
                  else setSelectedOrderIds(new Set());
                }}
              />
            </div>
          </>
        )}

        {viewMode === 'items' && (
          <>
            {/* Desktop: Table */}
            <div className={cn("hidden md:block flex-1 min-h-0", selectedItems.size > 0 && "md:pb-24")}>
              <div className="h-full flex flex-col">
                <ItemTableView
                  items={allPendingItems}
                  cancelledItems={allCancelledItems}
                  isLoading={isLoading}
                  selectedItems={selectedItems}
                  shippingPoolMap={shippingPoolMap}
                  onToggleSelection={handleItemToggleSelection}
                  onToggleAll={(checked) => handleItemToggleAll(checked, allPendingItems)}
                  onUpdateQuantity={handleUpdateItemQuantity}
                  onRestoreItem={(id) => cancelItemsMutation.mutate({ itemIds: [id], targetStatus: 'waiting' })}
                   onCancelItem={(id) => cancelItemsMutation.mutate({ itemIds: [id], targetStatus: 'cancelled' })}
                   onDiscontinueItem={(id) => cancelItemsMutation.mutate({ itemIds: [id], targetStatus: 'discontinued' })}
                  poLinkMap={poLinkMap}
                  poBindByOrderItem={poBindByOrderItem}
                />
              </div>
            </div>
            {/* Mobile: Cards */}
            <div className={cn("md:hidden flex-1 min-h-0 flex flex-col", selectedItems.size > 0 && "pb-32")}>
              <ItemsCardView
                items={allPendingItems}
                isLoading={isLoading}
                statusLabels={c.itemStatusLabels}
                selectedItems={selectedItems}
                onToggleSelection={handleItemToggleSelection}
                onToggleAll={(checked) => handleItemToggleAll(checked, allPendingItems)}
              />
            </div>
          </>
        )}

        {viewMode === 'aggregate' && (
          <>
            {/* Desktop: Table */}
            <div className={cn("hidden md:block flex-1 min-h-0", selectedAggregateItems.size > 0 && "md:pb-24")}>
              <div className="h-full flex flex-col">
                <AggregateTableView
                  items={aggregatedItems}
                  isLoading={isLoading}
                  selectedItems={selectedAggregateItems}
                  onToggleSelection={handleToggleAggregateSelection}
                  onToggleAll={(checked) => handleToggleAllAggregate(checked, aggregatedItems)}
                  onUpdateQuantity={handleUpdateAggregateQuantity}
                  purchasedByOrderKey={purchasedByOrderKey}
                  poOverByOrderKey={poOverByOrderKey}
                />
              </div>
            </div>
            {/* Mobile: Cards */}
            <div className={cn("md:hidden flex-1 min-h-0 flex flex-col", selectedAggregateItems.size > 0 && "pb-32")}>
              <AggregateCardsView
                items={aggregatedItems}
                isLoading={isLoading}
                selectedItems={selectedAggregateItems}
                onToggleSelection={handleToggleAggregateSelection}
                onToggleAll={(checked) => handleToggleAllAggregate(checked, aggregatedItems)}
                onUpdateQuantity={handleUpdateAggregateQuantity}
                purchasedByOrderKey={purchasedByOrderKey}
                poOverByOrderKey={poOverByOrderKey}
              />
            </div>
          </>
        )}
      </div>

      <BatchActionBar
        statusTab={statusTab}
        viewMode={viewMode}
        selectedOrderCount={selectedOrderIds.size}
        selectedItemCount={selectedItems.size}
        selectedAggregateCount={selectedAggregateItems.size}
        hasConsignmentSelection={hasConsignmentSelection}
        hasNormalSelection={hasNormalSelection}
        allSelectedConsignment={allSelectedConsignment}
        isLoading={confirmOrdersMutation.isPending || addToShippingPoolMutation.isPending || cancelItemsMutation.isPending || directShipMutation.isPending || convertToConsignmentMutation.isPending}
        onConfirmOrders={() => confirmOrdersMutation.mutate(Array.from(selectedOrderIds))}
        onSyncOrders={() => syncOrdersMutation.mutate()}
        onShipItems={() => setShipToPoolOpen(true)}
        onDirectShipOrders={() => setDirectShipDialogOpen(true)}
        onConvertToConsignment={() => setConvertToConsignmentOpen(true)}
        onShipOrdersToPool={() => setOrderPoolOpen(true)}
        onRestoreItems={() => cancelItemsMutation.mutate({ itemIds: Array.from(selectedItems.keys()), targetStatus: 'waiting' })}
        onCancelItems={() => setConfirmDialog({
          title: '標記為取消',
          description: `確定要標記這 ${selectedItems.size} 個品項為「取消」嗎？`,
          onConfirm: () => cancelItemsMutation.mutate({ itemIds: Array.from(selectedItems.keys()), targetStatus: 'cancelled' }),
        })}
        onDiscontinueItems={() => setConfirmDialog({
          title: '標記為停產',
          description: `確定要標記這 ${selectedItems.size} 個品項為「停產」嗎？（同時將變體上架狀態改為停產）`,
          destructive: true,
          onConfirm: () => cancelItemsMutation.mutate({ itemIds: Array.from(selectedItems.keys()), targetStatus: 'discontinued' }),
        })}
        onConvertToPO={() => setConvertToPOOpen(true)}
        convertToPoDisabled={poItemsSource.length === 0}
        linkedToPO={Array.from(selectedOrderIds).some(id => poLinkMap.has(id))}
        onUnlinkOrders={() => {
          const ids = Array.from(selectedOrderIds).filter(id => poLinkMap.has(id));
          if (ids.length === 0) return;
          setConfirmDialog({
            title: '解除採購關聯',
            description: `確定要解除這 ${ids.length} 個訂單與採購單的關聯嗎？\n未收貨的數量將從採購單中扣除，並可重新進行採購。`,
            destructive: true,
            onConfirm: () => unlinkOrdersMutation.mutate(ids),
          });
        }}
        onExportAggregateCSV={handleExportAggregateCSV}
        onExportAggregateExcel={handleExportAggregateExcel}
        onDeleteOrders={() => handleDeleteOrders(Array.from(selectedOrderIds))}
        isRep={isRep}
      />

      {/* Confirmation Dialogs */}
      <ShipToPoolDialog
        open={shipToPoolOpen}
        onOpenChange={setShipToPoolOpen}
        groupedItems={groupedSelections}
        isLoading={addToShippingPoolMutation.isPending}
        onUpdateQuantity={handleUpdateItemQuantity}
        onRemoveItem={(id) => setSelectedItems((prev) => { const next = new Map(prev); next.delete(id); return next; })}
        onConfirm={() => addToShippingPoolMutation.mutate(Array.from(selectedItems.values()), {
          onSuccess: () => {
            setShipToPoolOpen(false);
            setSelectedItems(new Map());
          }
        })}
      />

      {/* Whole-order Ship To Pool Dialog */}
      <ShipToPoolDialog
        open={orderPoolOpen}
        onOpenChange={setOrderPoolOpen}
        groupedItems={orderPoolGroupedItems}
        isLoading={addToShippingPoolMutation.isPending}
        onConfirmItems={(items) => addToShippingPoolMutation.mutate(items, {
          onSuccess: () => {
            setOrderPoolOpen(false);
            setSelectedOrderIds(new Set());
          }
        })}
      />

      {/* Convert To Consignment Dialog */}
      <ConvertToConsignmentDialog
        open={convertToConsignmentOpen}
        onOpenChange={setConvertToConsignmentOpen}
        orders={orders}
        selectedOrderIds={selectedOrderIds}
        isPending={convertToConsignmentMutation.isPending}
        onConfirm={() => convertToConsignmentMutation.mutate(Array.from(selectedOrderIds))}
      />

      {/* Direct Ship Dialog */}
      <DirectShipDialog
        open={directShipDialogOpen}
        onOpenChange={(open) => {
          if (!open) setItemWarehouses({});
          setDirectShipDialogOpen(open);
        }}
        orders={orders}
        selectedOrderIds={selectedOrderIds}
        directShipAt={directShipAt}
        onDirectShipAtChange={setDirectShipAt}
        directShipNotes={directShipNotes}
        onDirectShipNotesChange={setDirectShipNotes}
        getItemWarehouse={getItemWarehouse}
        onItemWarehouseChange={(itemId, w) => setItemWarehouses(prev => ({ ...prev, [itemId]: w }))}
        isPending={directShipMutation.isPending}
        onConfirm={(delivery, itemQuantities) => directShipMutation.mutate({ orderIds: Array.from(selectedOrderIds), notes: directShipNotes, delivery, itemQuantities })}
      />

      {/* Reverse Consignment Shipment Dialog */}
      <ReverseShipmentDialog
        open={!!reverseShipmentOrder}
        target={reverseShipmentOrder}
        onOpenChange={(open) => !open && setReverseShipmentOrder(null)}
        note={reverseNote}
        onNoteChange={setReverseNote}
        isPending={reverseShipmentMutation.isPending}
        onConfirm={() =>
          reverseShipmentMutation.mutate({
            consignmentOrderId: reverseShipmentOrder?.consignmentOrderId || '',
            note: reverseNote,
          })
        }
      />

      {/* Order Detail View */}
      <OrderDetailDialog
        order={viewingOrder}
        open={!!viewingOrder}
        onOpenChange={(open) => !open && setViewingOrder(null)}
        onDeleteOrder={(id) => handleDeleteOrders([id])}
        onCancelItem={(id) => cancelItemsMutation.mutate({ itemIds: [id], targetStatus: 'cancelled' })}
        onDiscontinueItem={(id) => cancelItemsMutation.mutate({ itemIds: [id], targetStatus: 'discontinued' })}
        onProcessReturns={() => setReturnProcessOpen(true)}
        onRevertReturns={() => setReturnRevertOpen(true)}
        parcelEditable
      />

      <OrderReturnProcessDialog
        order={viewingOrder}
        open={returnProcessOpen}
        onOpenChange={setReturnProcessOpen}
      />

      <OrderReturnRevertDialog
        order={viewingOrder}
        open={returnRevertOpen}
        onOpenChange={setReturnRevertOpen}
      />

      {/* Convert to PO Dialog */}
      <AggregateToPODialog
        open={convertToPOOpen}
        onOpenChange={setConvertToPOOpen}
        selectedItems={poItemsSource}
        purchasedByOrderKey={purchasedByOrderKey}
        poOverByOrderKey={poOverByOrderKey}
        onCreated={() => {
          // 轉採購單後，將來源訂單自動轉為處理中（pending → processing）
          const sourceOrderIds = Array.from(new Set(
            poItemsSource.flatMap((it: any) => it.sourceOrderIds || [])
          ));
          if (sourceOrderIds.length > 0) {
            confirmOrdersMutation.mutate(sourceOrderIds);
          }
          setSelectedAggregateItems(new Map());
          setSelectedOrderIds(new Set());
          setConvertToPOOpen(false);
        }}
      />

      {/* Import Orders Dialog */}
      <DocImportDialog
        kind="orders"
        open={importOrdersOpen}
        onOpenChange={setImportOrdersOpen}
      />

      {/* Confirm Dialog (replaces window.confirm) */}
      <AlertDialog open={!!confirmDialog} onOpenChange={(open) => !open && setConfirmDialog(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{confirmDialog?.title}</AlertDialogTitle>
            <AlertDialogDescription className="whitespace-pre-line">
              {confirmDialog?.description}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>取消</AlertDialogCancel>
            <AlertDialogAction
              className={confirmDialog?.destructive ? 'bg-destructive text-destructive-foreground hover:bg-destructive/90' : undefined}
              onClick={() => {
                confirmDialog?.onConfirm();
                setConfirmDialog(null);
              }}
            >
              確認
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}