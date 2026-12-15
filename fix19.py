p = "src/pages/admin/BrandPricing.tsx"
s = open(p, encoding="utf-8").read()
old = "  const isLoading = productsLoading || storesLoading || variantsLoading;\n  if (typeof window !== 'undefined') (window as any).__BP__ = { products: products.length, allVariants: allVariants.length, filtered: filteredProducts.length };"
new = "  const isLoading = productsLoading || storesLoading || variantsLoading;"
assert old in s
s = s.replace(old, new, 1)
open(p, "w", encoding="utf-8").write(s)
print("done")
