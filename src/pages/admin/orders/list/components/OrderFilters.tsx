import { useState } from "react";
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { StorePicker } from '@/components/ui/StorePicker';
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from '@/components/ui/sheet';
import { Search, Package, Truck, CheckSquare, List, LayoutGrid, ClipboardList, Calendar, Filter, X } from 'lucide-react';
import type { AggregateFilterMode } from '../orderListTypes';
import type { BusinessFilter } from '../useOrderListDerived';

interface OrderFiltersProps {
  statusTab: 'pending' | 'processing' | 'shipped';
  onStatusTabChange: (v: 'pending' | 'processing' | 'shipped') => void;
  viewMode: 'orders' | 'items' | 'aggregate';
  onViewModeChange: (v: 'orders' | 'items' | 'aggregate') => void;
  aggStatus: AggregateFilterMode;
  onAggStatusChange: (v: AggregateFilterMode) => void;
  search: string;
  onSearchChange: (v: string) => void;
  storeFilter: string;
  onStoreFilterChange: (v: string) => void;
  stores: any[];
  dateFrom: string;
  onDateFromChange: (v: string) => void;
  dateTo: string;
  onDateToChange: (v: string) => void;
  poFilter: 'all' | 'has_po' | 'no_po';
  onPoFilterChange: (v: 'all' | 'has_po' | 'no_po') => void;
  /** 有業務／無業務門市篩選（以 rep_store_assignments 判定） */
  businessFilter: BusinessFilter;
  onBusinessFilterChange: (v: BusinessFilter) => void;
  repFilter: string;
  onRepFilterChange: (v: string) => void;
  reps: { user_id: string; full_name: string | null; email: string }[];
}

export function OrderFilters({
  statusTab,
  onStatusTabChange,
  viewMode,
  onViewModeChange,
  aggStatus,
  onAggStatusChange,
  search,
  onSearchChange,
  storeFilter,
  onStoreFilterChange,
  stores,
  dateFrom,
  onDateFromChange,
  dateTo,
  onDateToChange,
  poFilter,
  onPoFilterChange,
  businessFilter,
  onBusinessFilterChange,
  repFilter,
  onRepFilterChange,
  reps,
}: OrderFiltersProps) {
  const [filterOpen, setFilterOpen] = useState(false);

  const activeFilterCount =
    (storeFilter && storeFilter !== 'all' ? 1 : 0) +
    (dateFrom ? 1 : 0) +
    (dateTo ? 1 : 0) +
    (repFilter !== 'all' ? 1 : 0) +
    (poFilter !== 'all' ? 1 : 0) +
    (businessFilter !== 'all' ? 1 : 0);

  const filterControls = (
    <div className="flex flex-col gap-3">
      <div>
        <label className="text-xs text-muted-foreground mb-1 block">店鋪</label>
        <StorePicker
          stores={[{ id: 'all', name: '全部店鋪' }, ...(stores || [])]}
          value={storeFilter || 'all'}
          onChange={(v) => onStoreFilterChange((v as string) === '' ? 'all' : (v as string))}
          placeholder="選擇店鋪"
          searchPlaceholder="搜尋店鋪..."
          disabled={stores.length === 0}
        />
      </div>

      <div className="flex items-center gap-1.5">
        <Calendar className="h-4 w-4 text-muted-foreground shrink-0" />
        <Input
          type="date"
          value={dateFrom}
          onChange={(e) => onDateFromChange(e.target.value)}
          className="flex-1 h-10 border-muted text-xs"
          placeholder="起日"
          aria-label="起日"
        />
        <span className="text-muted-foreground text-xs">~</span>
        <Input
          type="date"
          value={dateTo}
          onChange={(e) => onDateToChange(e.target.value)}
          className="flex-1 h-10 border-muted text-xs"
          placeholder="迄日"
          aria-label="迄日"
        />
      </div>

      {viewMode === 'orders' && (
        <>
          <div>
            <label className="text-xs text-muted-foreground mb-1 block">業務</label>
            <Select value={repFilter} onValueChange={(v) => onRepFilterChange(v)}>
              <SelectTrigger className="w-full">
                <SelectValue placeholder="全部業務" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">全部業務</SelectItem>
                {reps.map(r => (
                  <SelectItem key={r.user_id} value={r.user_id}>{r.full_name || r.email}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div>
            <label className="text-xs text-muted-foreground mb-1 block">採購狀態</label>
            <Select value={poFilter} onValueChange={(v) => onPoFilterChange(v as any)}>
              <SelectTrigger className="w-full">
                <SelectValue placeholder="採購狀態" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">全部</SelectItem>
                <SelectItem value="has_po">已轉採購</SelectItem>
                <SelectItem value="no_po">未轉採購</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div>
            <label className="text-xs text-muted-foreground mb-1 block">業務狀態</label>
            <Select value={businessFilter} onValueChange={(v) => onBusinessFilterChange(v as BusinessFilter)}>
              <SelectTrigger className="w-full">
                <SelectValue placeholder="業務狀態" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">業務：全部</SelectItem>
                <SelectItem value="with">有業務（看業務利潤）</SelectItem>
                <SelectItem value="without">無業務（看毛利）</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </>
      )}
    </div>
  );

  return (
    <div className="space-y-4 flex-none">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 items-center">
        <Tabs value={statusTab} onValueChange={(v) => onStatusTabChange(v as any)}>
          <TabsList className="bg-muted/50 p-1">
            <TabsTrigger value="pending" className="gap-2 px-6">
              <Package className="h-4 w-4" /> 未確認
            </TabsTrigger>
            <TabsTrigger value="processing" className="gap-2 px-6">
              <Truck className="h-4 w-4" /> 處理中
            </TabsTrigger>
            <TabsTrigger value="shipped" className="gap-2 px-6">
              <CheckSquare className="h-4 w-4" /> 已出貨
            </TabsTrigger>
          </TabsList>
        </Tabs>

        <div className="flex items-center gap-2 bg-muted/30 p-1 rounded-lg">
          <Button
            variant={viewMode === 'orders' ? 'default' : 'ghost'}
            size="sm"
            onClick={() => onViewModeChange('orders')}
            className="h-8"
          >
            <List className="h-4 w-4 mr-1" /> 訂單
          </Button>
          <Button
            variant={viewMode === 'items' ? 'default' : 'ghost'}
            size="sm"
            onClick={() => onViewModeChange('items')}
            className="h-8"
          >
            <LayoutGrid className="h-4 w-4 mr-1" /> 商品
          </Button>
          <Button
            variant={viewMode === 'aggregate' ? 'default' : 'ghost'}
            size="sm"
            onClick={() => onViewModeChange('aggregate')}
            className="h-8"
          >
            <ClipboardList className="h-4 w-4 mr-1" /> 訂單總攬
          </Button>
        </div>
      </div>

      {viewMode === 'aggregate' && (
        <div className="flex items-center gap-2 bg-muted/30 p-1 rounded-lg w-fit">
          <Button
            variant={aggStatus === 'all' ? 'default' : 'ghost'}
            size="sm"
            onClick={() => onAggStatusChange('all')}
            className="h-7 px-3 text-xs"
          >
            全部
          </Button>
          <Button
            variant={aggStatus === 'outstanding' ? 'default' : 'ghost'}
            size="sm"
            onClick={() => onAggStatusChange('outstanding')}
            className="h-7 px-3 text-xs"
          >
            欠貨未足
          </Button>
          <Button
            variant={aggStatus === 'ordered' ? 'default' : 'ghost'}
            size="sm"
            onClick={() => onAggStatusChange('ordered')}
            className="h-7 px-3 text-xs"
          >
            已訂在途
          </Button>
        </div>
      )}

      {/* Mobile: search + filter button */}
      <div className="md:hidden flex items-center gap-2">
        <div className="relative flex-1 min-w-0">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            aria-label="搜尋訂單"
            placeholder={viewMode === 'orders' ? "搜尋訂單編號或店鋪..." : "搜尋產品名稱或 SKU..."}
            value={search}
            onChange={(e) => onSearchChange(e.target.value)}
            className="pl-9 h-10 border-muted"
          />
        </div>
        <Sheet open={filterOpen} onOpenChange={setFilterOpen}>
          <SheetTrigger asChild>
            <Button variant="outline" size="sm" className="h-10 shrink-0 gap-1.5">
              <Filter className="h-4 w-4" />
              篩選
              {activeFilterCount > 0 && (
                <span className="ml-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-primary px-1 text-[10px] font-bold text-primary-foreground">
                  {activeFilterCount}
                </span>
              )}
            </Button>
          </SheetTrigger>
          <SheetContent side="bottom" className="h-[80vh] rounded-t-xl">
            <SheetHeader>
              <SheetTitle>篩選條件</SheetTitle>
            </SheetHeader>
            <div className="overflow-y-auto px-4 pb-6 pt-2">
              {filterControls}
            </div>
          </SheetContent>
        </Sheet>
      </div>

      {/* Desktop: inline filter bar */}
      <div className="hidden md:flex flex-col sm:flex-row flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-[220px]">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            aria-label="搜尋訂單"
            placeholder={viewMode === 'orders' ? "搜尋訂單編號或店鋪..." : "搜尋產品名稱或 SKU..."}
            value={search}
            onChange={(e) => onSearchChange(e.target.value)}
            className="pl-9 h-10 border-muted"
          />
        </div>
        <StorePicker
          stores={[{ id: 'all', name: '全部店鋪' }, ...(stores || [])]}
          value={storeFilter || 'all'}
          onChange={(v) => onStoreFilterChange((v as string) === '' ? 'all' : (v as string))}
          placeholder="選擇店鋪"
          searchPlaceholder="搜尋店鋪..."
          disabled={stores.length === 0}
        />
        <div className="flex items-center gap-1.5">
          <Calendar className="h-4 w-4 text-muted-foreground shrink-0" />
          <Input
            type="date"
            value={dateFrom}
            onChange={(e) => onDateFromChange(e.target.value)}
            className="w-36 h-10 border-muted text-xs"
            placeholder="起日"
            aria-label="起日"
          />
          <span className="text-muted-foreground text-xs">~</span>
          <Input
            type="date"
            value={dateTo}
            onChange={(e) => onDateToChange(e.target.value)}
            className="w-36 h-10 border-muted text-xs"
            placeholder="迄日"
            aria-label="迄日"
          />
        </div>
        {viewMode === 'orders' && (
          <>
            <Select value={repFilter} onValueChange={(v) => onRepFilterChange(v)}>
              <SelectTrigger className="w-36 h-10 border-muted">
                <SelectValue placeholder="全部業務" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">全部業務</SelectItem>
                {reps.map(r => (
                  <SelectItem key={r.user_id} value={r.user_id}>{r.full_name || r.email}</SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Select value={poFilter} onValueChange={(v) => onPoFilterChange(v as any)}>
              <SelectTrigger className="w-36 h-10 border-muted">
                <SelectValue placeholder="採購狀態" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">全部</SelectItem>
                <SelectItem value="has_po">已轉採購</SelectItem>
                <SelectItem value="no_po">未轉採購</SelectItem>
              </SelectContent>
            </Select>
            <Select value={businessFilter} onValueChange={(v) => onBusinessFilterChange(v as BusinessFilter)}>
              <SelectTrigger className="w-40 h-10 border-muted">
                <SelectValue placeholder="業務狀態" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">業務：全部</SelectItem>
                <SelectItem value="with">有業務（看業務利潤）</SelectItem>
                <SelectItem value="without">無業務（看毛利）</SelectItem>
              </SelectContent>
            </Select>
          </>
        )}
      </div>
    </div>
  );
}