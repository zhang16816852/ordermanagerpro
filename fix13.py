p = "src/pages/admin/brandPricing/useBrandPricingQueries.ts"
s = open(p, encoding="utf-8").read()

# remove debug log
s = s.replace("      console.log('[BP allVariants] data:', data?.length, 'error:', error);\n", "")

# add range to fetch all variants
old = """      .select('*')
      .order('sku');
    if (error) throw error;
    return (data ?? []) as VariantLike[];"""
new = """      .select('*')
      .order('sku')
      .range(0, 9999);
    if (error) throw error;
    return (data ?? []) as VariantLike[];"""
assert old in s, "range anchor not found"
s = s.replace(old, new, 1)

open(p, "w", encoding="utf-8").write(s)
print("done")
