p = "src/pages/admin/brandPricing/useBrandPricingQueries.ts"
s = open(p, encoding="utf-8").read()
old = "        .order('sku');\n      if (error) throw error;\n      console.log('[BP allVariants] data:', data?.length, 'error:', error);"
new = "        .order('sku')\n        .range(0, 9999);\n      if (error) throw error;"
assert old in s, "anchor not found"
s = s.replace(old, new, 1)
open(p, "w", encoding="utf-8").write(s)
print("done")
