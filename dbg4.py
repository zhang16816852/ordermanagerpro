p = "src/pages/admin/brandPricing/useBrandPricingQueries.ts"
s = open(p, encoding="utf-8").read()
old = """      if (error) throw error;
    return (data ?? []) as VariantLike[];"""
new = """      console.log('[BP allVariants] data:', data?.length, 'error:', error);
      if (error) throw error;
    return (data ?? []) as VariantLike[];"""
assert old in s, "not found"
s = s.replace(old, new, 1)
open(p, "w", encoding="utf-8").write(s)
print("done")
