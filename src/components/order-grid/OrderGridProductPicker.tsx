import React, { useState, useMemo, useEffect } from 'react';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Checkbox } from '@/components/ui/checkbox';
import { Button } from '@/components/ui/button';
import { Search, ChevronDown, ChevronRight, X, RefreshCw } from 'lucide-react';
import { cn } from '@/lib/utils';
import type { ProductWithPricing } from '@/types/product';
import { VariantSummaryPanel } from './VariantSummaryPanel';

type SearchFilter = 'all' | 'product' | 'variant' | 'option';

const RECENT_DAYS = 7;

interface OrderGridProductPickerProps {
  selectedVariantIds: string[];
  onChange: (ids: string[]) => void;
  products: ProductWithPricing[];
  onRefresh?: () => void;
  isRefreshing?: boolean;
}

export function OrderGridProductPicker({
  selectedVariantIds,
  onChange,
  products,
  onRefresh,
  isRefreshing,
}: OrderGridProductPickerProps) {
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState<SearchFilter>('all');
  const [expandedProducts, setExpandedProducts] = useState<Set<string>>(new Set());

  // 掛載時自動重新載入產品，確保新增變體立即出現
  useEffect(() => {
    if (onRefresh) onRefresh();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const selectedSet = useMemo(() => new Set(selectedVariantIds), [selectedVariantIds]);

  // 多關鍵字 AND 搜尋
  const keywords = useMemo(
    () => search.trim().toLowerCase().split(/\s+/).filter(Boolean),
    [search]
  );

  const isRecent = (v: any) => {
    if (!v?.created_at) return false;
    const created = new Date(v.created_at).getTime();
    return Date.now() - created < RECENT_DAYS * 24 * 60 * 60 * 1000;
  };

  const variantOptionSummary = (v: any): string => {
    const opts = v.option_values || v.optionDisplays || [];
    if (!Array.isArray(opts) || opts.length === 0) return '';
    return opts
      .map((o: any) => o.label || o.value || '')
      .filter(Boolean)
      .join(' / ');
  };

  const variantMatches = (v: any, q: string[]): boolean => {
    if (q.length === 0) return true;
    const name = (v.name || '').toLowerCase();
    const sku = (v.sku || '').toLowerCase();
    const opts = (v.option_values || [])
      .map((o: any) => `${o.label || ''} ${o.value || ''}`.toLowerCase())
      .join(' ');
    return q.every((kw) => name.includes(kw) || sku.includes(kw) || opts.includes(kw));
  };

  const productMatches = (p: any, q: string[]): boolean => {
    if (q.length === 0) return true;
    const name = (p.name || '').toLowerCase();
    const code = (p.code || '').toLowerCase();
    return q.every((kw) => name.includes(kw) || code.includes(kw));
  };

  const productVariantMap = useMemo(() => {
    const map: Record<string, ProductWithPricing['variants']> = {};
    products.forEach(p => {
      const activeVariants = (p.variants || []).filter((v: any) => v.status !== 'inactive');
      if (activeVariants.length > 0) {
        map[p.id] = activeVariants;
      }
    });
    return map;
  }, [products]);

  // 搜尋結果：依 filter 模式決定顯示哪些產品/變體
  const filteredProducts = useMemo(() => {
    if (keywords.length === 0) {
      return products.filter(p => !!productVariantMap[p.id]);
    }
    return products.filter(p => {
      if (!productVariantMap[p.id]) return false;
      if (filter === 'product') return productMatches(p, keywords);
      if (filter === 'variant') return (p.variants || []).some((v: any) => variantMatches(v, keywords));
      if (filter === 'option') return (p.variants || []).some((v: any) => variantMatches(v, keywords));
      // all
      return productMatches(p, keywords) || (p.variants || []).some((v: any) => variantMatches(v, keywords));
    });
  }, [products, keywords, filter, productVariantMap]);

  // 符合搜尋的變體 id 集合（用於高亮/只顯示符合變體）
  const matchingVariantIds = useMemo(() => {
    const set = new Set<string>();
    if (keywords.length === 0) return set;
    for (const p of filteredProducts) {
      for (const v of (p.variants || [])) {
        if (variantMatches(v, keywords)) set.add(v.id);
      }
    }
    return set;
  }, [filteredProducts, keywords]);

  // 搜尋時自動展開有符合變體的產品
  useEffect(() => {
    if (keywords.length === 0) return;
    setExpandedProducts(prev => {
      const next = new Set(prev);
      for (const p of filteredProducts) {
        if ((p.variants || []).some((v: any) => matchingVariantIds.has(v.id))) {
          next.add(p.id);
        }
      }
      return next;
    });
  }, [keywords, filteredProducts, matchingVariantIds]);

  // 已選取的產品/變體置頂：有已選取變體的產品排在前面
  const productRows = useMemo(() => {
    const sorted = [...filteredProducts];
    sorted.sort((a, b) => {
      const aHasSelected = (a.variants || []).some((v: any) => selectedSet.has(v.id));
      const bHasSelected = (b.variants || []).some((v: any) => selectedSet.has(v.id));
      if (aHasSelected && !bHasSelected) return -1;
      if (!aHasSelected && bHasSelected) return 1;
      return 0;
    });
    return sorted;
  }, [filteredProducts, selectedSet]);

  // 符合計數
  const matchCounts = useMemo(() => {
    const products = filteredProducts.length;
    const variants = matchingVariantIds.size || (keywords.length === 0 ? selectedVariantIds.length : 0);
    return { products, variants };
  }, [filteredProducts, matchingVariantIds, keywords, selectedVariantIds]);

  const getProductVariantIds = (productId: string): string[] => {
    return (productVariantMap[productId] || []).map((v: any) => v.id);
  };

  const isProductFullySelected = (productId: string): boolean => {
    const ids = getProductVariantIds(productId);
    return ids.length > 0 && ids.every(id => selectedSet.has(id));
  };

  const isProductPartiallySelected = (productId: string): boolean => {
    const ids = getProductVariantIds(productId);
    return ids.some(id => selectedSet.has(id)) && !isProductFullySelected(productId);
  };

  const toggleProduct = (productId: string) => {
    const ids = getProductVariantIds(productId);
    const allSelected = isProductFullySelected(productId);
    const current = new Set(selectedSet);
    ids.forEach(id => {
      if (allSelected) {
        current.delete(id);
      } else {
        current.add(id);
      }
    });
    onChange(Array.from(current));
  };

  const toggleVariant = (variantId: string) => {
    const current = new Set(selectedSet);
    if (current.has(variantId)) {
      current.delete(variantId);
    } else {
      current.add(variantId);
    }
    onChange(Array.from(current));
  };

  const toggleExpand = (productId: string) => {
    setExpandedProducts(prev => {
      const next = new Set(prev);
      if (next.has(productId)) {
        next.delete(productId);
      } else {
        next.add(productId);
      }
      return next;
    });
  };

  const totalSelectedVariants = selectedVariantIds.length;

  const selectedVariantsList = useMemo(() => {
    const list: { productName: string; variantName: string; variantId: string }[] = [];
    products.forEach(p => {
      (p.variants || []).forEach((v: any) => {
        if (selectedSet.has(v.id)) {
          list.push({ productName: p.name, variantName: v.name || v.sku, variantId: v.id });
        }
      });
    });
    return list;
  }, [products, selectedSet]);

  const removeVariant = (variantId: string) => {
    const current = new Set(selectedSet);
    current.delete(variantId);
    onChange(Array.from(current));
  };

  return (
    <div className="space-y-3">
      <div className="flex items-center gap-2">
        <div className="relative flex-1">
          <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="搜尋產品名稱、SKU、變體、選項..."
            className="pl-8 h-9"
          />
        </div>
        {onRefresh && (
          <Button
            variant="outline"
            size="sm"
            className="h-9 px-2"
            onClick={onRefresh}
            disabled={isRefreshing}
            title="重新載入產品"
          >
            <RefreshCw className={cn('h-4 w-4', isRefreshing && 'animate-spin')} />
          </Button>
        )}
      </div>

      {/* 搜尋 splite 分割 tabs */}
      <div className="flex items-center gap-1 text-xs">
        {(['all', 'product', 'variant', 'option'] as SearchFilter[]).map((f) => {
          const label = f === 'all' ? '全部' : f === 'product' ? '產品' : f === 'variant' ? '變體' : '選項';
          return (
            <button
              key={f}
              type="button"
              onClick={() => setFilter(f)}
              className={cn(
                'px-2.5 py-1 rounded-md transition-colors',
                filter === f
                  ? 'bg-primary text-primary-foreground'
                  : 'bg-muted text-muted-foreground hover:bg-muted/80'
              )}
            >
              {label}
            </button>
          );
        })}
        {keywords.length > 0 && (
          <span className="ml-auto text-muted-foreground">
            {matchCounts.products} 產品 / {matchCounts.variants} 變體
          </span>
        )}
      </div>

      {selectedVariantsList.length > 0 && (
        <div className="space-y-1.5">
          <div className="text-xs text-muted-foreground">
            已選 {totalSelectedVariants} 個變體
          </div>
          <div className="flex flex-wrap gap-1 max-h-[72px] overflow-y-auto">
            {selectedVariantsList.slice(0, 20).map((item) => (
              <Badge
                key={item.variantId}
                variant="secondary"
                className="gap-1 pr-1.5 cursor-pointer hover:bg-destructive/10 hover:text-destructive transition-colors text-[10px]"
                onClick={() => removeVariant(item.variantId)}
              >
                {item.variantName || item.productName}
                <X className="h-2.5 w-2.5" />
              </Badge>
            ))}
            {selectedVariantsList.length > 20 && (
              <span className="text-[10px] text-muted-foreground self-center">
                +{selectedVariantsList.length - 20} 更多
              </span>
            )}
          </div>
        </div>
      )}

      <ScrollArea className="h-[280px] max-h-[40vh] border rounded-md">
        {productRows.length === 0 ? (
          <div className="flex items-center justify-center py-8 text-sm text-muted-foreground">
            {search ? '找不到符合的產品' : '尚無產品'}
          </div>
        ) : (
          <div className="p-1 space-y-0.5">
            {productRows.map((product) => {
              const variants = productVariantMap[product.id] || [];
              const fullySelected = isProductFullySelected(product.id);
              const partiallySelected = isProductPartiallySelected(product.id);
              const isExpanded = expandedProducts.has(product.id);

              return (
                <div key={product.id}>
                  <div
                    className={cn(
                      'flex items-center gap-2 px-2 py-1.5 rounded cursor-pointer hover:bg-muted/50 transition-colors',
                      (fullySelected || partiallySelected) && 'bg-muted/80'
                    )}
                  >
                    <div
                      className="flex items-center justify-center w-4 h-4 cursor-pointer"
                      onClick={(e) => { e.stopPropagation(); toggleExpand(product.id); }}
                    >
                      {variants.length > 0 ? (
                        isExpanded ? <ChevronDown className="h-3.5 w-3.5 text-muted-foreground" /> : <ChevronRight className="h-3.5 w-3.5 text-muted-foreground" />
                      ) : (
                        <span className="w-3.5" />
                      )}
                    </div>
                    <Checkbox
                      checked={fullySelected}
                      data-state={partiallySelected ? 'indeterminate' : undefined}
                      onCheckedChange={() => toggleProduct(product.id)}
                      onClick={(e) => e.stopPropagation()}
                    />
                    <div
                      role="button"
                      tabIndex={0}
                      className="flex-1 min-w-0 cursor-pointer"
                      onClick={() => toggleExpand(product.id)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter" || e.key === " ") {
                          e.preventDefault();
                          toggleExpand(product.id);
                        }
                      }}
                    >
                      <div className="text-sm truncate">{product.name}</div>
                      <div className="text-xs text-muted-foreground">{product.code}</div>
                    </div>
                    <div className="text-[10px] text-muted-foreground shrink-0">
                      {variants.length} 變體
                    </div>
                  </div>

                  {isExpanded && variants.length > 0 && (
                    <div className="ml-8 pl-1 border-l border-muted space-y-0.5 pb-1">
                      {[...variants].sort((a: any, b: any) => {
                        const aSel = selectedSet.has(a.id) ? 0 : 1;
                        const bSel = selectedSet.has(b.id) ? 0 : 1;
                        return aSel - bSel;
                      }).map((v: any) => {
                        const isSelected = selectedSet.has(v.id);
                        const label = v.name || v.sku;
                        const summary = variantOptionSummary(v);
                        const recent = isRecent(v);
                        const isMatch = matchingVariantIds.has(v.id);
                        // 搜尋時只顯示符合的變體（variant/option filter）
                        if (keywords.length > 0 && (filter === 'variant' || filter === 'option') && !isMatch) {
                          return null;
                        }
                        return (
                          <div
                            key={v.id}
                            className={cn(
                              'flex items-center gap-2 px-2 py-1 rounded cursor-pointer hover:bg-muted/30 transition-colors',
                              isSelected && 'bg-muted/50',
                              isMatch && keywords.length > 0 && 'bg-primary/10'
                            )}
                            onClick={() => toggleVariant(v.id)}
                          >
                            <Checkbox
                              checked={isSelected}
                              onCheckedChange={() => toggleVariant(v.id)}
                              onClick={(e) => e.stopPropagation()}
                              className="h-3.5 w-3.5"
                            />
                            <div className="text-xs truncate flex-1 flex items-center gap-1.5">
                              <span>{label}</span>
                              {summary && (
                                <span className="text-[10px] text-muted-foreground">({summary})</span>
                              )}
                              {recent && (
                                <Badge variant="secondary" className="text-[9px] px-1 py-0 h-3.5">NEW</Badge>
                              )}
                            </div>
                            <div className="text-[10px] text-muted-foreground">{v.sku}</div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </ScrollArea>

      <VariantSummaryPanel
        products={products}
        selectedVariantIds={selectedVariantIds}
      />
    </div>
  );
}
