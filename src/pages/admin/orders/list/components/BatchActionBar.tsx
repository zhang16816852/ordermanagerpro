import { Button } from '@/components/ui/button';
import { Truck, CheckSquare, XCircle, Package, Send, Store, ClipboardList, FileText, FileSpreadsheet, Unlink, Trash2 } from 'lucide-react';
import { MobileFooter } from '@/components/layout/MobileFooter';

interface BatchActionBarProps {
  statusTab: string;
  viewMode: 'orders' | 'items' | 'aggregate';
  selectedOrderCount: number;
  selectedItemCount: number;
  selectedAggregateCount: number;
  hasConsignmentSelection: boolean;
  hasNormalSelection: boolean;
  allSelectedConsignment: boolean;
  linkedToPO: boolean;
  onConfirmOrders: () => void;
  onSyncOrders?: () => void;
  onShipItems: () => void;
  onCancelItems: () => void;
  onRestoreItems?: () => void;
  onDiscontinueItems: () => void;
  onDirectShipOrders: () => void;
  onConvertToConsignment: () => void;
  onShipOrdersToPool: () => void;
  onConvertToPO: () => void;
  convertToPoDisabled?: boolean;
  onUnlinkOrders: () => void;
  onExportAggregateCSV: () => void;
  onExportAggregateExcel: () => void;
  onDeleteOrders: () => void;
  isLoading: boolean;
  isRep?: boolean;
}

export function BatchActionBar({
  statusTab,
  viewMode,
  selectedOrderCount,
  selectedItemCount,
  selectedAggregateCount,
  hasConsignmentSelection,
  hasNormalSelection,
  allSelectedConsignment,
  linkedToPO,
  onConfirmOrders,
  onSyncOrders,
  onShipItems,
  onCancelItems,
  onRestoreItems,
  onDiscontinueItems,
  onDirectShipOrders,
  onConvertToConsignment,
  onShipOrdersToPool,
  onConvertToPO,
  convertToPoDisabled = false,
  onUnlinkOrders,
  onExportAggregateCSV,
  onExportAggregateExcel,
  onDeleteOrders,
  isLoading,
  isRep = false,
}: BatchActionBarProps) {
  if (viewMode === 'orders' && selectedOrderCount === 0) return null;
  if (viewMode === 'items' && selectedItemCount === 0) return null;
  if (viewMode === 'aggregate' && selectedAggregateCount === 0) return null;

  const getCount = () => {
    if (viewMode === 'orders') return selectedOrderCount;
    if (viewMode === 'items') return selectedItemCount;
    return selectedAggregateCount;
  };
  const getLabel = () => {
    if (viewMode === 'orders') return '個訂單';
    if (viewMode === 'items') return '個品項';
    return '項產品';
  };

  return (
    <>
      {/* Desktop: Floating pill */}
      <div className="hidden md:flex fixed bottom-6 left-1/2 -translate-x-1/2 z-50 animate-in fade-in slide-in-from-bottom-4 duration-300">
        <div className="bg-primary text-primary-foreground px-6 py-4 rounded-full shadow-2xl flex items-center gap-6 border-4 border-background/20 ring-1 ring-primary/30 max-w-[95vw] flex-wrap justify-center">
          <div className="flex items-center gap-2 border-r border-primary-foreground/30 pr-6">
            <Package className="h-5" />
            <span className="font-bold text-lg">
              已選擇 {getCount()} {getLabel()}
            </span>
          </div>

          <div className="flex items-center gap-3">
            {statusTab === 'pending' && viewMode === 'orders' && (
              <Button
                variant="secondary"
                size="sm"
                onClick={onConfirmOrders}
                disabled={isLoading}
                className="rounded-full shadow-inner active:scale-95 transition-colors duration-150"
              >
                <CheckSquare className="h-4 w-4 mr-2" />
                確認轉處理中
              </Button>
            )}

            {statusTab === 'pending' && viewMode === 'orders' && !isRep && (
              <>
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={onDirectShipOrders}
                  disabled={isLoading}
                  className="rounded-full shadow-inner active:scale-95 transition-colors duration-150"
                >
                  <Send className="h-4 w-4 mr-2" />
                  轉銷貨單
                </Button>
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={onConvertToConsignment}
                  disabled={isLoading}
                  className="rounded-full shadow-inner active:scale-95 transition-colors duration-150"
                >
                  <Store className="h-4 w-4 mr-2" />
                  轉寄賣（草稿）
                </Button>
                <Button
                  variant="destructive"
                  size="sm"
                  onClick={onDeleteOrders}
                  disabled={isLoading}
                  className="rounded-full shadow-inner active:scale-95 transition-colors duration-150"
                >
                  <Trash2 className="h-4 w-4 mr-2" />
                  刪除
                </Button>
              </>
            )}

            {statusTab === 'processing' && viewMode === 'orders' && !isRep && (
              <>
                {hasNormalSelection && (
                  <>
                    <Button
                      variant="secondary"
                      size="sm"
                      onClick={onDirectShipOrders}
                      disabled={isLoading}
                      className="rounded-full shadow-inner active:scale-95 transition-colors duration-150"
                    >
                      <Send className="h-4 w-4 mr-2" />
                      轉銷貨單
                    </Button>
                    {hasConsignmentSelection && <span className="w-px h-6 bg-primary-foreground/30" />}
                  </>
                )}
                {hasConsignmentSelection && (
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={onDirectShipOrders}
                    disabled={isLoading}
                    className="rounded-full shadow-inner active:scale-95 transition-colors duration-150"
                  >
                    <Send className="h-4 w-4 mr-2" />
                    寄賣出貨
                  </Button>
                )}
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={onShipOrdersToPool}
                  disabled={isLoading}
                  className="rounded-full shadow-inner active:scale-95 transition-colors duration-150"
                >
                  <Truck className="h-4 w-4 mr-2" />
                  轉出貨池
                </Button>
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={onConvertToPO}
                  disabled={isLoading || convertToPoDisabled}
                  title={convertToPoDisabled ? '選取的品項均已採購完畢' : undefined}
                  className="rounded-full shadow-inner active:scale-95 transition-colors duration-150"
                >
                  <ClipboardList className="h-4 w-4 mr-2" />
                  轉採購單
                </Button>
                {linkedToPO && (
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={onUnlinkOrders}
                    disabled={isLoading}
                    className="rounded-full shadow-inner active:scale-95 transition-colors duration-150"
                  >
                    <Unlink className="h-4 w-4 mr-2" />
                    解除採購
                  </Button>
                )}
                {onSyncOrders && (
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={onSyncOrders}
                    disabled={isLoading}
                    className="rounded-full shadow-inner active:scale-95 transition-colors duration-150"
                  >
                    <CheckSquare className="h-4 w-4 mr-2" />
                    同步出貨狀態
                  </Button>
                )}
                <span className="w-px h-6 bg-primary-foreground/30" />
                <Button
                  variant="destructive"
                  size="sm"
                  onClick={onDeleteOrders}
                  disabled={isLoading}
                  className="rounded-full shadow-inner active:scale-95 transition-colors duration-150"
                >
                  <Trash2 className="h-4 w-4 mr-2" />
                  刪除
                </Button>
              </>
            )}

            {viewMode === 'items' && !isRep && (
              <>
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={onShipItems}
                  disabled={isLoading}
                  className="rounded-full shadow-inner active:scale-95 transition-colors duration-150"
                >
                  <Truck className="h-4 w-4 mr-2" />
                  加入出貨池
                </Button>
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={onConvertToPO}
                  disabled={isLoading || convertToPoDisabled}
                  title={convertToPoDisabled ? '選取的品項均已採購完畢' : undefined}
                  className="rounded-full shadow-inner active:scale-95 transition-colors duration-150"
                >
                  <ClipboardList className="h-4 w-4 mr-2" />
                  轉採購單
                </Button>
                {statusTab === 'processing' && linkedToPO && (
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={onUnlinkOrders}
                    disabled={isLoading}
                    className="rounded-full shadow-inner active:scale-95 transition-colors duration-150"
                  >
                    <Unlink className="h-4 w-4 mr-2" />
                    解除採購
                  </Button>
                )}
                {onRestoreItems && (
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={onRestoreItems}
                    disabled={isLoading}
                    className="rounded-full shadow-inner active:scale-95 transition-colors duration-150"
                  >
                    <CheckSquare className="h-4 w-4 mr-2" />
                    還原待出貨
                  </Button>
                )}
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={onCancelItems}
                  disabled={isLoading}
                  className="rounded-full shadow-inner active:scale-95 transition-colors duration-150"
                >
                  <XCircle className="h-4 w-4 mr-2" />
                  取消
                </Button>
                <Button
                  variant="destructive"
                  size="sm"
                  onClick={onDiscontinueItems}
                  disabled={isLoading}
                  className="rounded-full shadow-inner active:scale-95 transition-colors duration-150"
                >
                  <XCircle className="h-4 w-4 mr-2" />
                  停產
                </Button>
              </>
            )}

            {viewMode === 'aggregate' && !isRep && (
              <>
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={onExportAggregateCSV}
                  disabled={isLoading}
                  className="rounded-full shadow-inner active:scale-95 transition-colors duration-150"
                >
                  <FileText className="h-4 w-4 mr-2" />
                  匯出 CSV
                </Button>
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={onExportAggregateExcel}
                  disabled={isLoading}
                  className="rounded-full shadow-inner active:scale-95 transition-colors duration-150"
                >
                  <FileSpreadsheet className="h-4 w-4 mr-2" />
                  匯出 Excel
                </Button>
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={onConvertToPO}
                  disabled={isLoading || convertToPoDisabled}
                  title={convertToPoDisabled ? '選取的品項均已採購完畢' : undefined}
                  className="rounded-full shadow-inner active:scale-95 transition-colors duration-150"
                >
                  <ClipboardList className="h-4 w-4 mr-2" />
                  轉採購單
                </Button>
              </>
            )}
          </div>
        </div>
      </div>

      {/* Mobile: Full-width bottom bar */}
      <MobileFooter visible={true} className="!z-50">
        <div className="flex items-center gap-3 mb-3">
          <Package className="h-4 w-4 shrink-0" />
          <span className="font-semibold text-sm truncate">
            已選擇 {getCount()} {getLabel()}
          </span>
        </div>

        <div className="flex flex-wrap gap-2 -mx-1 px-1">
          {statusTab === 'pending' && viewMode === 'orders' && (
            <Button
              variant="secondary"
              size="sm"
              onClick={onConfirmOrders}
              disabled={isLoading}
              className="snap-start shrink-0"
            >
              <CheckSquare className="h-4 w-4 mr-1.5" />
              確認轉處理中
            </Button>
          )}

          {statusTab === 'pending' && viewMode === 'orders' && !isRep && (
            <>
              <Button
                variant="secondary"
                size="sm"
                onClick={onDirectShipOrders}
                disabled={isLoading}
                className="snap-start shrink-0"
              >
                <Send className="h-4 w-4 mr-1.5" />
                轉銷貨單
              </Button>
              <Button
                variant="secondary"
                size="sm"
                onClick={onConvertToConsignment}
                disabled={isLoading}
                className="snap-start shrink-0"
              >
                <Store className="h-4 w-4 mr-1.5" />
                轉寄賣（草稿）
              </Button>
              <Button
                variant="destructive"
                size="sm"
                onClick={onDeleteOrders}
                disabled={isLoading}
                className="snap-start shrink-0"
              >
                <Trash2 className="h-4 w-4 mr-1.5" />
                刪除
              </Button>
            </>
          )}

          {statusTab === 'processing' && viewMode === 'orders' && !isRep && onSyncOrders && (
            <Button
              variant="secondary"
              size="sm"
              onClick={onSyncOrders}
              disabled={isLoading}
              className="snap-start shrink-0"
            >
              <CheckSquare className="h-4 w-4 mr-1.5" />
              同步出貨狀態
            </Button>
          )}

          {statusTab === 'processing' && viewMode === 'orders' && !isRep && (
            <>
              {hasNormalSelection && (
                <>
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={onDirectShipOrders}
                    disabled={isLoading}
                    className="snap-start shrink-0"
                  >
                    <Send className="h-4 w-4 mr-1.5" />
                    轉銷貨單
                  </Button>
                </>
              )}
              {hasConsignmentSelection && (
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={onDirectShipOrders}
                  disabled={isLoading}
                  className="snap-start shrink-0"
                >
                  <Send className="h-4 w-4 mr-1.5" />
                  寄賣出貨
                </Button>
              )}
              <Button
                variant="secondary"
                size="sm"
                onClick={onShipOrdersToPool}
                disabled={isLoading}
                className="snap-start shrink-0"
              >
                <Truck className="h-4 w-4 mr-1.5" />
                轉出貨池
              </Button>
              <Button
                variant="secondary"
                size="sm"
                onClick={onConvertToPO}
                disabled={isLoading || convertToPoDisabled}
                title={convertToPoDisabled ? '選取的品項均已採購完畢' : undefined}
                className="snap-start shrink-0"
              >
                <ClipboardList className="h-4 w-4 mr-1.5" />
                轉採購單
              </Button>
              {linkedToPO && (
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={onUnlinkOrders}
                  disabled={isLoading}
                  className="snap-start shrink-0"
                >
                  <Unlink className="h-4 w-4 mr-1.5" />
                  解除採購
                </Button>
              )}
              <Button
                variant="destructive"
                size="sm"
                onClick={onDeleteOrders}
                disabled={isLoading}
                className="snap-start shrink-0"
              >
                <Trash2 className="h-4 w-4 mr-1.5" />
                刪除
              </Button>
            </>
          )}

          {viewMode === 'items' && !isRep && onRestoreItems && (
            <Button
              variant="secondary"
              size="sm"
              onClick={onRestoreItems}
              disabled={isLoading}
              className="snap-start shrink-0"
            >
              <CheckSquare className="h-4 w-4 mr-1.5" />
              還原待出貨
            </Button>
          )}

          {viewMode === 'items' && !isRep && (
            <>
              <Button
                variant="secondary"
                size="sm"
                onClick={onShipItems}
                disabled={isLoading}
                className="snap-start shrink-0"
              >
                <Truck className="h-4 w-4 mr-1.5" />
                加入出貨池
              </Button>
              <Button
                variant="secondary"
                size="sm"
                onClick={onConvertToPO}
                disabled={isLoading || convertToPoDisabled}
                title={convertToPoDisabled ? '選取的品項均已採購完畢' : undefined}
                className="snap-start shrink-0"
              >
                <ClipboardList className="h-4 w-4 mr-1.5" />
                轉採購單
              </Button>
              <Button
                variant="secondary"
                size="sm"
                onClick={onCancelItems}
                disabled={isLoading}
                className="snap-start shrink-0"
              >
                <XCircle className="h-4 w-4 mr-1.5" />
                取消
              </Button>
              <Button
                variant="destructive"
                size="sm"
                onClick={onDiscontinueItems}
                disabled={isLoading}
                className="snap-start shrink-0"
              >
                <XCircle className="h-4 w-4 mr-1.5" />
                停產
              </Button>
            </>
          )}

          {viewMode === 'aggregate' && !isRep && (
            <>
              <Button
                variant="secondary"
                size="sm"
                onClick={onExportAggregateCSV}
                disabled={isLoading}
                className="snap-start shrink-0"
              >
                <FileText className="h-4 w-4 mr-1.5" />
                匯出 CSV
              </Button>
              <Button
                variant="secondary"
                size="sm"
                onClick={onExportAggregateExcel}
                disabled={isLoading}
                className="snap-start shrink-0"
              >
                <FileSpreadsheet className="h-4 w-4 mr-1.5" />
                匯出 Excel
              </Button>
              <Button
                variant="secondary"
                size="sm"
                onClick={onConvertToPO}
                disabled={isLoading || convertToPoDisabled}
                title={convertToPoDisabled ? '選取的品項均已採購完畢' : undefined}
                className="snap-start shrink-0"
              >
                <ClipboardList className="h-4 w-4 mr-1.5" />
                轉採購單
              </Button>
            </>
          )}
        </div>
      </MobileFooter>
    </>
  );
}
