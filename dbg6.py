p = "src/pages/admin/brandPricing/useBrandPricingQueries.ts"
s = open(p, encoding="utf-8").read()
i = s.find("order('sku')")
print(repr(s[i-15:i+25]))
