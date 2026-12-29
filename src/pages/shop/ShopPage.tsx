import { useMemo, useState, useEffect } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { Search, Filter, X, ArrowUp } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetTrigger, SheetTitle } from "@/components/ui/sheet";
import {
  Pagination,
  PaginationContent,
  PaginationItem,
  PaginationLink,
  PaginationNext,
  PaginationPrevious,
} from "@/components/ui/pagination";
import { usePublicProducts, usePublicProductsCount, usePublicCategoryTree } from "@/storefront/usePublicCatalog";
import { imageStorageService } from "@/services/imageStorageService";
import { PublicCatalogSidebar, type PublicFilters } from "@/components/storefront/PublicCatalogSidebar";
import { FloatingScrollTop } from "@/components/storefront/FloatingScrollTop";
import { LoadingSkeleton } from "@/components/shared/LoadingSkeleton";
import { EmptyState } from "@/components/shared/EmptyState";

import { siteBrand } from "@/config/site";

const DEFAULT_FILTERS: PublicFilters = {
  categoryId: null,
  brandIds: [],
  seriesIds: [],
  modelIds: [],
  specFilters: {},
};

function parseFilters(sp: URLSearchParams): PublicFilters {
  return {
    categoryId: sp.get("cat"),
    brandIds: sp.get("brand") ? sp.get("brand")!.split(",").filter(Boolean) : [],
    seriesIds: sp.get("series") ? sp.get("series")!.split(",").filter(Boolean) : [],
    modelIds: sp.get("model") ? sp.get("model")!.split(",").filter(Boolean) : [],
    specFilters: (() => {
      const out: Record<string, string[]> = {};
      sp.forEach((v, k) => {
        if (k.startsWith("spec.")) {
          out[k.slice(5)] = v.split(",").filter(Boolean);
        }
      });
      return out;
    })(),
  };
}

function serializeFilters(f: PublicFilters): URLSearchParams {
  const sp = new URLSearchParams();
  if (f.categoryId) sp.set("cat", f.categoryId);
  if (f.brandIds.length) sp.set("brand", f.brandIds.join(","));
  if (f.seriesIds.length) sp.set("series", f.seriesIds.join(","));
  if (f.modelIds.length) sp.set("model", f.modelIds.join(","));
  Object.entries(f.specFilters).forEach(([k, v]) => {
    if (v.length) sp.set(`spec.${k}`, v.join(","));
  });
  return sp;
}

export default function ShopPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [search, setSearch] = useState(searchParams.get("q") ?? "");
  const [localSearch, setLocalSearch] = useState(searchParams.get("q") ?? "");
  const [filters, setFiltersState] = useState<PublicFilters>(() => parseFilters(searchParams));
  const [sheetOpen, setSheetOpen] = useState(false);
  const [page, setPage] = useState(0);
  const pageSize = 24;

  // URL 的 q 變動時（分享連結/返回），同步輸入框與已 commit 的搜尋字
  useEffect(() => {
    const q = searchParams.get("q") ?? "";
    setSearch(q);
    setLocalSearch(q);
  }, [searchParams]);

  const setFilters = (next: PublicFilters) => {
    setFiltersState(next);
    setPage(0);
    const sp = serializeFilters(next);
    if (search.trim()) sp.set("q", search.trim());
    setSearchParams(sp, { replace: true });
  };

  const commitSearch = (val: string) => {
    const v = val.trim();
    setSearch(v);
    setPage(0);
    const sp = serializeFilters(filters);
    if (v) sp.set("q", v);
    else sp.delete("q");
    setSearchParams(sp, { replace: true });
  };

  const { data: products, isLoading, isFetching } = usePublicProducts({
    categoryId: filters.categoryId ?? undefined,
    limit: pageSize,
    offset: page * pageSize,
    distinctProducts: true,
    search: search.trim() || undefined,
    brandIds: filters.brandIds.length ? filters.brandIds : undefined,
    modelIds: filters.modelIds.length ? filters.modelIds : undefined,
  });

  const { data: totalCount } = usePublicProductsCount({
    categoryId: filters.categoryId ?? undefined,
    search: search.trim() || undefined,
    brandIds: filters.brandIds.length ? filters.brandIds : undefined,
    modelIds: filters.modelIds.length ? filters.modelIds : undefined,
    distinctProducts: true,
  });

  const totalPages = totalCount ? Math.ceil(totalCount / pageSize) : 1;

  // client-side spec filter
  const filtered = useMemo(() => {
    const list = products ?? [];
    const specKeys = Object.keys(filters.specFilters);
    if (specKeys.length === 0) return list;
    return list.filter((p) => {
      const sv = p.spec_values ?? {};
      return specKeys.every((k) => {
        const wanted = filters.specFilters[k];
        if (!wanted || wanted.length === 0) return true;
        const val = sv[k];
        const str = typeof val === "string" ? val : val != null ? String(val) : "";
        return wanted.includes(str);
      });
    });
  }, [products, filters.specFilters]);

  const clearAll = () => {
    setFilters(DEFAULT_FILTERS);
    setSearch("");
    setLocalSearch("");
    setSearchParams(new URLSearchParams(), { replace: true });
  };

  const activeCount =
    (filters.categoryId ? 1 : 0) +
    filters.brandIds.length +
    filters.seriesIds.length +
    filters.modelIds.length +
    Object.values(filters.specFilters).reduce((a, b) => a + b.length, 0);

  return (
    <main id="main" tabIndex={-1} className="focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2">
      <div className="sf-container py-10">
        <header className="mb-6">
          <p className="sf-eyebrow">{siteBrand.tagline}</p>
          <h1 className="mt-2 text-3xl font-medium tracking-tight text-sf-text">商品目錄</h1>
        </header>

        {/* 手機端：搜尋列 sticky + 篩選按鈕 */}
        <div className="sticky top-0 z-20 -mx-4 mb-4 bg-sf-paper/95 px-4 py-3 backdrop-blur-sm sm:static sm:mx-0 sm:bg-transparent sm:p-0 sm:backdrop-blur-none">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:gap-3">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-sf-muted" />
              <Input
                value={localSearch}
                name="q"
                autoComplete="off"
                onChange={(e) => setLocalSearch(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    commitSearch(localSearch);
                  }
                }}
                onBlur={() => commitSearch(localSearch)}
                placeholder="搜尋商品名稱、品牌、分類..."
                className="pl-9 text-sm"
              />
            </div>
            <Sheet open={sheetOpen} onOpenChange={setSheetOpen}>
              <SheetTrigger asChild>
                <Button variant="outline" size="sm" className="lg:hidden shrink-0">
                  <Filter className="mr-1.5 h-4 w-4" /> 篩選{activeCount > 0 ? ` (${activeCount})` : ""}
                </Button>
              </SheetTrigger>
              <SheetContent side="left" className="w-[85vw] max-w-sm p-0">
                <SheetTitle className="sr-only">篩選條件</SheetTitle>
                <PublicCatalogSidebar filters={filters} onChange={setFilters} onClear={clearAll} />
              </SheetContent>
            </Sheet>
          </div>
        </div>

        {/* Shop 頂部分類導覽（nav 風格） */}


        <div className="grid gap-6 lg:grid-cols-[280px_1fr] lg:items-start">
          <aside className="hidden lg:block lg:sticky lg:top-20 lg:h-[calc(100vh-6rem)] lg:overflow-hidden">
            <PublicCatalogSidebar filters={filters} onChange={setFilters} onClear={clearAll} />
          </aside>

          <section className="min-h-[60vh]">
            {isLoading ? (
              <LoadingSkeleton count={8} height={160} cols={{ mobile: 2, sm: 3, lg: 4 }} />
            ) : filtered.length === 0 ? (
              <EmptyState title="沒有找到符合的商品" description="請調整篩選條件或搜尋關鍵字" />
            ) : (
              <div className="grid grid-cols-2 gap-3 sm:gap-4 sm:grid-cols-3 lg:grid-cols-4">
                {filtered.map((p) => (
                  <Link
                    key={p.item_id}
                    to={`/shop/${p.product_id}`}
                    className="group flex flex-col overflow-hidden rounded-xl border border-[color:var(--sf-line)] bg-sf-surface transition-[border-color,box-shadow] hover:border-sf-text hover:shadow-md"
                  >
                    <div className="aspect-square bg-sf-paper flex items-center justify-center overflow-hidden">
                      {p.image_url ? (
                        <img
                          src={imageStorageService.transformUrl(p.image_url, { width: 400, quality: 80 }) || p.image_url}
                          srcSet={p.image_url?.includes('/storage/v1/object/public/product-images/')
                            ? `${imageStorageService.transformUrl(p.image_url, { width: 200, quality: 80 })} 200w, ${imageStorageService.transformUrl(p.image_url, { width: 400, quality: 80 })} 400w, ${imageStorageService.transformUrl(p.image_url, { width: 800, quality: 80 })} 800w`
                            : undefined}
                          sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw"
                          alt={p.product_name}
                          className="h-full w-full object-cover transition-transform group-hover:scale-105 motion-reduce:transition-none motion-reduce:group-hover:scale-100"
                          loading="lazy"
                          width={100}
                          height={100}
                        />
                      ) : (
                        <span className="text-xs text-sf-muted/40">No Image</span>
                      )}
                    </div>
                    <div className="flex flex-1 flex-col p-2 sm:p-3">
                      {p.brand_name && (
                        <span className="sf-eyebrow text-[0.6875rem]">{p.brand_name}</span>
                      )}
                      <h3 className="mt-1 line-clamp-2 text-sm font-medium text-sf-text">
                        {p.product_name}
                      </h3>
                      {p.variant_name && p.variant_name !== p.product_name && (
                        <p className="mt-0.5 line-clamp-1 text-xs text-sf-muted">{p.variant_name}</p>
                      )}
                      {p.model_name && (
                        <p className="line-clamp-1 text-xs text-sf-muted">{p.model_name}</p>
                      )}
                      <div className="mt-auto pt-2">
                        {p.retail_price != null ? (
                          <span className="text-base font-semibold text-sf-text">
                            ${new Intl.NumberFormat("zh-TW").format(Number(p.retail_price))}
                          </span>
                        ) : (
                          <span className="text-xs text-sf-muted">價格洽詢</span>
                        )}
                      </div>
                    </div>
                  </Link>
                ))}
              </div>
            )}
            {isFetching && !isLoading && (
              <div className="mt-4 text-center text-xs text-sf-muted">更新中…</div>
            )}

            {totalPages > 1 && (
              <div className="mt-6">
                <Pagination>
                  <PaginationContent>
                    <PaginationItem>
                      <PaginationPrevious
                        href="#"
                        onClick={(e) => { e.preventDefault(); if (page > 0) { setPage(page - 1); window.scrollTo({ top: 0, behavior: "smooth" }); } }}
                        className={page === 0 ? "pointer-events-none opacity-50" : ""}
                      />
                    </PaginationItem>
                    {(() => {
                      // 手機端只顯示當前頁前後 1 頁，避免頁碼過多
                      const delta = 2;
                      const start = Math.max(0, page - delta);
                      const end = Math.min(totalPages - 1, page + delta);
                      const pages: number[] = [];
                      for (let i = start; i <= end; i++) pages.push(i);
                      return pages.map((i) => (
                        <PaginationItem key={i} className={i === page || Math.abs(i - page) <= 1 ? '' : 'hidden sm:inline-flex'}>
                          <PaginationLink
                            href="#"
                            isActive={i === page}
                            onClick={(e) => { e.preventDefault(); setPage(i); window.scrollTo({ top: 0, behavior: "smooth" }); }}
                          >
                            {i + 1}
                          </PaginationLink>
                        </PaginationItem>
                      ));
                    })()}
                    <PaginationItem>
                      <PaginationNext
                        href="#"
                        onClick={(e) => { e.preventDefault(); if (page < totalPages - 1) { setPage(page + 1); window.scrollTo({ top: 0, behavior: "smooth" }); } }}
                        className={page >= totalPages - 1 ? "pointer-events-none opacity-50" : ""}
                      />
                    </PaginationItem>
                  </PaginationContent>
                </Pagination>
              </div>
            )}
          </section>
        </div>
      </div>

      {/* 浮動置頂按鈕（可擴展多功能） */}
      <FloatingScrollTop />
    </main>
  );
}