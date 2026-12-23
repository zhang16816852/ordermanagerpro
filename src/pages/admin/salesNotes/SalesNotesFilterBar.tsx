import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Calendar } from "@/components/ui/calendar";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { Search, CalendarIcon, X, Filter, SlidersHorizontal } from "lucide-react";
import { StorePicker } from "@/components/ui/StorePicker";
import { cn } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { formatCurrency } from "@/lib/formatters";
import { format } from "date-fns";
import { zhTW } from "date-fns/locale";
import type { DateRange } from "react-day-picker";
import type { StoreOption, RepOption } from "./salesNotesTypes";
import type { SalesNoteAggregateItem } from "@/components/sales/SalesNoteProductView";

interface SalesNotesFilterBarProps {
  viewMode: "notes" | "product";
  search: string;
  onSearchChange: (value: string) => void;
  stores: StoreOption[] | undefined;
  storeFilter: string[];
  onStoreFilterChange: (next: string[]) => void;
  repsData: RepOption[];
  repFilter: string;
  onRepFilterChange: (value: string) => void;
  businessFilter: string;
  onBusinessFilterChange: (value: string) => void;
  dateRange: DateRange | undefined;
  onDateRangeChange: (range: DateRange | undefined) => void;
  onClearDateRange: () => void;
  statusFilter: string;
  onStatusFilterChange: (value: string) => void;
  aggregatedProducts: SalesNoteAggregateItem[];
}

export function SalesNotesFilterBar({
  viewMode,
  search,
  onSearchChange,
  stores,
  storeFilter,
  onStoreFilterChange,
  repsData,
  repFilter,
  onRepFilterChange,
  businessFilter,
  onBusinessFilterChange,
  dateRange,
  onDateRangeChange,
  onClearDateRange,
  statusFilter,
  onStatusFilterChange,
  aggregatedProducts,
}: SalesNotesFilterBarProps) {
  const [filterOpen, setFilterOpen] = useState(false);

  const activeFilterCount =
    (storeFilter.length > 0 ? 1 : 0) +
    (repFilter !== "all" ? 1 : 0) +
    (businessFilter !== "all" ? 1 : 0) +
    (dateRange?.from ? 1 : 0);

  const filterControls = (
    <div className="flex flex-col gap-3">
      <div>
        <label className="text-xs text-muted-foreground mb-1 block">店鋪</label>
        <StorePicker
          stores={stores || []}
          value={storeFilter}
          multiple
          onChange={(v) => onStoreFilterChange(v as string[])}
          placeholder="選擇店鋪"
          searchPlaceholder="搜尋店鋪..."
          disabled={!stores || stores.length === 0}
        />
      </div>

      <div>
        <label className="text-xs text-muted-foreground mb-1 block">業務</label>
        <Select value={repFilter} onValueChange={onRepFilterChange}>
          <SelectTrigger className="w-full">
            <SelectValue placeholder="全部業務" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">全部業務</SelectItem>
            {repsData.map((r) => (
              <SelectItem key={r.user_id} value={r.user_id}>
                {r.full_name || r.email}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div>
        <label className="text-xs text-muted-foreground mb-1 block">業務/無業務</label>
        <Select value={businessFilter} onValueChange={onBusinessFilterChange}>
          <SelectTrigger className="w-full">
            <SelectValue placeholder="全部單據" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">全部單據</SelectItem>
            <SelectItem value="with">有業務</SelectItem>
            <SelectItem value="without">無業務</SelectItem>
          </SelectContent>
        </Select>
      </div>

      <div>
        <label className="text-xs text-muted-foreground mb-1 block">日期範圍</label>
        <div className="flex gap-2">
          <Popover>
            <PopoverTrigger asChild>
              <Button
                variant="outline"
                className={cn(
                  "flex-1 justify-start text-left font-normal",
                  !dateRange && "text-muted-foreground"
                )}
              >
                <CalendarIcon className="mr-2 h-4 w-4" />
                {dateRange?.from ? (
                  dateRange.to ? (
                    <>
                      {format(dateRange.from, "yyyy/MM/dd")} ~ {format(dateRange.to, "yyyy/MM/dd")}
                    </>
                  ) : (
                    format(dateRange.from, "yyyy/MM/dd")
                  )
                ) : (
                  <span>選擇日期範圍</span>
                )}
              </Button>
            </PopoverTrigger>
            <PopoverContent className="w-auto p-0" align="start">
              <Calendar
                mode="range"
                selected={dateRange}
                onSelect={(range) => {
                  const resolved = range?.from && !range.to
                    ? { from: range.from, to: range.from }
                    : range;
                  onDateRangeChange(resolved);
                }}
                numberOfMonths={2}
                locale={zhTW}
              />
            </PopoverContent>
          </Popover>
          {dateRange && (
            <Button
              variant="ghost"
              size="icon"
              aria-label="清除日期篩選"
              onClick={onClearDateRange}
            >
              <X className="h-4 w-4" />
            </Button>
          )}
        </div>
      </div>
    </div>
  );

  return (
    <>
      {/* Mobile: search + filter button */}
      <div className="md:hidden flex items-center gap-2 mb-2 shrink-0">
        <div className="relative flex-1 min-w-0">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            aria-label="搜尋銷售單"
            placeholder={viewMode === "product" ? "搜尋商品名稱或 SKU..." : "搜尋銷售單..."}
            value={search}
            onChange={(e) => onSearchChange(e.target.value)}
            className="pl-10"
          />
        </div>
        <Sheet open={filterOpen} onOpenChange={setFilterOpen}>
          <SheetTrigger asChild>
            <Button variant="outline" size="sm" className="h-9 shrink-0 gap-1.5">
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
      <div className="hidden md:flex flex-wrap items-center gap-2 mb-2 shrink-0">
        <div className="relative flex-1 min-w-[160px]">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            aria-label="搜尋銷售單"
            placeholder={viewMode === "product" ? "搜尋商品名稱或 SKU..." : "搜尋銷售單..."}
            value={search}
            onChange={(e) => onSearchChange(e.target.value)}
            className="pl-10"
          />
        </div>

        <div className="flex-1 min-w-[130px]">
          <StorePicker
            stores={stores || []}
            value={storeFilter}
            multiple
            onChange={(v) => onStoreFilterChange(v as string[])}
            placeholder="選擇店鋪"
            searchPlaceholder="搜尋店鋪..."
            disabled={!stores || stores.length === 0}
          />
        </div>

        <Select value={repFilter} onValueChange={onRepFilterChange}>
          <SelectTrigger className="flex-1 min-w-[110px]">
            <SelectValue placeholder="全部業務" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">全部業務</SelectItem>
            {repsData.map((r) => (
              <SelectItem key={r.user_id} value={r.user_id}>
                {r.full_name || r.email}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        {/* 有業務 / 無業務 篩選（決定該單顯示「業務利潤」或「毛利」） */}
        <Select value={businessFilter} onValueChange={onBusinessFilterChange}>
          <SelectTrigger className="flex-1 min-w-[120px]">
            <SelectValue placeholder="全部單據" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">全部單據</SelectItem>
            <SelectItem value="with">有業務</SelectItem>
            <SelectItem value="without">無業務</SelectItem>
          </SelectContent>
        </Select>

        {/* Date range filter */}
        <Popover>
          <PopoverTrigger asChild>
            <Button
              variant="outline"
              className={cn(
                "flex-1 min-w-[150px] justify-start text-left font-normal",
                !dateRange && "text-muted-foreground"
              )}
            >
              <CalendarIcon className="mr-2 h-4 w-4" />
              {dateRange?.from ? (
                dateRange.to ? (
                  <>
                    {format(dateRange.from, "yyyy/MM/dd")} ~ {format(dateRange.to, "yyyy/MM/dd")}
                  </>
                ) : (
                  format(dateRange.from, "yyyy/MM/dd")
                )
              ) : (
                <span>選擇日期範圍</span>
              )}
            </Button>
          </PopoverTrigger>
          <PopoverContent className="w-auto p-0" align="start">
            <Calendar
              mode="range"
              selected={dateRange}
              onSelect={(range) => {
                const resolved = range?.from && !range.to
                  ? { from: range.from, to: range.from }
                  : range;
                onDateRangeChange(resolved);
              }}
              numberOfMonths={2}
              locale={zhTW}
            />
          </PopoverContent>
        </Popover>
        {dateRange && (
          <Button
            variant="ghost"
            size="icon"
            aria-label="清除日期篩選"
            onClick={onClearDateRange}
          >
            <X className="h-4 w-4" />
          </Button>
        )}
      </div>

      {/* Status tabs - 桌機按鈕樣式，手機 underline 樣式 */}
      <div className="flex gap-1 mb-2 shrink-0 border-b md:border-0">
        {[
          { value: "all", label: "全部" },
          { value: "unreceived", label: "未收款" },
          { value: "received", label: "已收款" },
        ].map((tab) => (
          <button
            key={tab.value}
            type="button"
            className={cn(
              "px-3 py-1.5 text-sm font-medium transition-colors",
              "md:rounded-md md:px-3 md:py-1",
              statusFilter === tab.value
                ? "border-b-2 border-primary text-primary md:border-0 md:bg-primary md:text-primary-foreground"
                : "text-muted-foreground hover:text-foreground md:bg-transparent md:border md:border-input md:hover:bg-accent"
            )}
            onClick={() => onStatusFilterChange(tab.value)}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {viewMode === "product" && (
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 mb-2 text-xs sm:text-sm shrink-0">
          <div className="flex items-center gap-3">
            <span>商品數: <strong>{aggregatedProducts.length}</strong></span>
            <span className="text-muted-foreground">|</span>
            <span>總件數: <strong>{aggregatedProducts.reduce((s, p) => s + p.totalQuantity, 0)}</strong></span>
            <span className="text-muted-foreground">|</span>
            <span>總金額: <strong>{formatCurrency(aggregatedProducts.reduce((s, p) => s + p.totalAmount, 0))}</strong></span>
          </div>
        </div>
      )}
    </>
  );
}
