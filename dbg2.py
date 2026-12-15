p = "src/pages/admin/brandPricing/useBrandPricingQueries.ts"
s = open(p, encoding="utf-8").read()
old = """   const { data, error } = await (supabase
      .from('product_variants') as any)
      .select('*')
      .order('sku');
    if (error) throw error;
    return (data ?? []) as VariantLike[];"""
new = """   const { data, error } = await (supabase
      .from('product_variants') as any)
      .select('*')
      .order('sku');
    console.log('[BP allVariants] data:', data?.length, 'error:', error);
    if (error) throw error;
    return (data ?? []) as VariantLike[];"""
assert old in s
s = s.replace(old, new, 1)
open(p, "w", encoding="utf-8").write(s)
print("done")
