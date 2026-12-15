p = "src/pages/admin/BrandPricing.tsx"
s = open(p, encoding="utf-8").read()

old = """  // 搜尋詞命中變體名稱時，自動展開對應產品
  useEffect(() => {
    if (searchTerms.length === 0) return;
    const matchedIds = products
      .filter((p) =>
        allVariants.some(
          (v) => v.product_id === p.id && v.status === 'active' && variantMatchesSearch(v),
        ),
      )
      .map((p) => p.id);
    if (matchedIds.length === 0) return;
    setExpandedProducts((prev) => {
      const next = new Set(prev);
      matchedIds.forEach((id) => next.add(id));
      return next;
    });
  }, [searchTerms, products, allVariants, variantMatchesSearch, setExpandedProducts]);"""

new = """  // 搜尋詞命中產品名稱/代碼或變體時，自動展開對應產品
  useEffect(() => {
    if (searchTerms.length === 0) return;
    const matchedIds = products
      .filter((p) => {
        const productHay = `${p.name ?? ''} ${p.code ?? ''}`.toLowerCase();
        if (searchTerms.every((t) => productHay.includes(t))) return true;
        return allVariants.some(
          (v) => v.product_id === p.id && v.status === 'active' && variantMatchesSearch(v),
        );
      })
      .map((p) => p.id);
    if (matchedIds.length === 0) return;
    setExpandedProducts((prev) => {
      const next = new Set(prev);
      matchedIds.forEach((id) => next.add(id));
      return next;
    });
  }, [searchTerms, products, allVariants, variantMatchesSearch, setExpandedProducts]);"""

assert old in s, "block not found"
s = s.replace(old, new, 1)
open(p, "w", encoding="utf-8").write(s)
print("done")
