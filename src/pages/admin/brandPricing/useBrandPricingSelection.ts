import { useCallback, useEffect, useState } from 'react';
import type { ProductWithDetails } from '@/types/product';
import type { ExistingStorePrice, PriceEntry } from './brandPricingTypes';
import { getProductVariants, type VariantLike } from './brandPricingUtils';

interface UseBrandPricingSelectionArgs {
  existingPrices: ExistingStorePrice[];
  allVariants: VariantLike[];
}

export const useBrandPricingSelection = ({
  existingPrices,
  allVariants,
}: UseBrandPricingSelectionArgs) => {
  const [selectedProducts, setSelectedProducts] = useState<Set<string>>(new Set());
  const [priceEntries, setPriceEntries] = useState<Record<string, PriceEntry>>({});
  const [expandedProducts, setExpandedProducts] = useState<Set<string>>(new Set());

  useEffect(() => {
    if (!existingPrices) return;

    if (existingPrices.length > 0) {
      const entries: Record<string, PriceEntry> = {};
      existingPrices.forEach((p) => {
        const key = p.variant_id ? `${p.product_id}:${p.variant_id}` : p.product_id;
        entries[key] = {
          productId: p.product_id,
          variantId: p.variant_id || undefined,
          wholesalePrice: p.wholesale_price?.toString() || '',
        };
      });
      setPriceEntries((prev) => ({ ...prev, ...entries }));
    }
  }, [existingPrices]);

  const handlePriceChange = (key: string, productId: string, variantId: string | undefined, value: string) => {
    setPriceEntries((prev) => ({
      ...prev,
      [key]: { productId, variantId, wholesalePrice: value },
    }));
  };

  const toggleProduct = (key: string) => {
    setSelectedProducts((prev) => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });
  };

  const toggleExpanded = (productId: string) => {
    setExpandedProducts((prev) => {
      const next = new Set(prev);
      if (next.has(productId)) next.delete(productId);
      else next.add(productId);
      return next;
    });
  };

  const toggleAll = (filteredProducts: ProductWithDetails[], displayedVariantsOf?: (variants: VariantLike[]) => VariantLike[]) => {
    const allKeys = getAllKeys(filteredProducts, displayedVariantsOf);
    const allSelected = allKeys.length > 0 && allKeys.every((k) => selectedProducts.has(k));
    if (allSelected) {
      setSelectedProducts(new Set());
    } else {
      setSelectedProducts(new Set(allKeys));
    }
  };

  const getAllKeys = (filteredProducts: ProductWithDetails[], displayedVariantsOf?: (variants: VariantLike[]) => VariantLike[]) => {
    const keys: string[] = [];
    filteredProducts.forEach((p) => {
      const variants = getProductVariants(allVariants, p.id);
      const displayed = displayedVariantsOf ? displayedVariantsOf(variants) : variants;
      const shown = displayed.length > 0 ? displayed : variants;
      if (shown.length > 0 && !p.unified_pricing) {
        shown.forEach((v) => keys.push(`${p.id}:${v.id}`));
      } else {
        keys.push(p.id);
      }
    });
    return keys;
  };

  const getSelectedInFiltered = (filteredProducts: ProductWithDetails[], displayedVariantsOf?: (variants: VariantLike[]) => VariantLike[]) => {
    const allKeys = new Set(getAllKeys(filteredProducts, displayedVariantsOf));
    let count = 0;
    selectedProducts.forEach((k) => {
      if (allKeys.has(k)) count += 1;
    });
    return count;
  };

  const clearSelection = useCallback(() => setSelectedProducts(new Set()), []);

  const applyBatchPrice = (value: string) => {
    const newEntries = { ...priceEntries };
    selectedProducts.forEach((key) => {
      const [productId, variantId] = key.includes(':') ? key.split(':') : [key, undefined];
      newEntries[key] = { productId, variantId, wholesalePrice: value };
    });
    setPriceEntries(newEntries);
  };

  const getTotalSelectableCount = (filteredProducts: ProductWithDetails[]) => {
    let count = 0;
    filteredProducts.forEach((p) => {
      const variants = getProductVariants(allVariants, p.id);
      count += variants.length > 0 ? variants.length : 1;
    });
    return count;
  };

  return {
    selectedProducts,
    priceEntries,
    expandedProducts,
    setExpandedProducts,
    handlePriceChange,
    toggleProduct,
    toggleExpanded,
    toggleAll,
    applyBatchPrice,
    getTotalSelectableCount,
    getSelectedInFiltered,
    clearSelection,
  };
};