p = "src/pages/admin/brandPricing/useBrandPricingQueries.ts"
s = open(p, encoding="utf-8").read()
old = "return (data ?? []) as VariantLike[];\n"
new = "console.log('[BP allVariants] data:', data?.length, 'error:', error);\n      return (data ?? []) as VariantLike[];\n"
assert old in s
s = s.replace(old, new, 1)
open(p, "w", encoding="utf-8").write(s)
print("done")
