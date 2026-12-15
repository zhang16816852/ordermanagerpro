p = "src/pages/admin/brandPricing/useBrandPricingQueries.ts"
s = open(p, encoding="utf-8").read()
old = "      .order('sku');\n    if (error) throw error;\n    return (data ?? []) as VariantLike[];"
new = "      .order('sku')\n      .range(0, 9999);\n    if (error) throw error;\n    return (data ?? []) as VariantLike[];"
assert old in s, "anchor not found"
s = s.replace(old, new, 1)
# remove debug log
s = s.replace("      console.log('[BP allVariants] data:', data?.length, 'error:', error);\n", "")
open(p, "w", encoding="utf-8").write(s)
print("done")
