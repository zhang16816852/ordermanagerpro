p = "src/pages/admin/BrandPricing.tsx"
s = open(p, encoding="utf-8").read()

# add useMemo import
s = s.replace("import { useState, useEffect } from 'react';", "import { useState, useEffect, useMemo } from 'react';")

# derive allVariants from products (which already embed variants)
old = "  const { stores, storesLoading, existingPrices, allVariants, variantsLoading } =\n    useBrandPricingQueries(selectedStore);"
new = """  const { stores, storesLoading, existingPrices, variantsLoading } =
    useBrandPricingQueries(selectedStore);

  const allVariants = useMemo(() => {
    const out: any[] = [];
    (products || []).forEach((p: any) => {
      (p.variants || []).forEach((v: any) => {
        out.push({ ...v, product_id: p.id, status: v.status ?? 'active' });
      });
    });
    return out;
  }, [products]);"""
assert old in s
s = s.replace(old, new, 1)

open(p, "w", encoding="utf-8").write(s)
print("done")
