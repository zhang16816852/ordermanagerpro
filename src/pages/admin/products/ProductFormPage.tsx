import { useCallback, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { useLocation, useNavigate, useParams } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Eye, Loader2 } from 'lucide-react';
import { ProductFormBody } from '@/components/products/form/ProductFormDialog';
import { ProductDetailDialog } from '@/components/products/catalog/ProductDetailDialog';
import { useProductCache } from '@/hooks/useProductCache';
import { useProductMutations } from './hooks/useProductMutations';
import { usePageHeader } from '@/components/layout/PageHeaderContext';
import { supabase } from '@/integrations/supabase/client';
import type { ProductWithPricing } from '@/types/product';

export default function AdminProductFormPage() {
    const { productId } = useParams<{ productId?: string }>();
    const navigate = useNavigate();
    const location = useLocation();
    const { products, isLoading, forceRefresh } = useProductCache();
    const mutations = useProductMutations(forceRefresh);
    const formRef = useRef<any>(null);
    const { setPageHeader } = usePageHeader();

    const [previewOpen, setPreviewOpen] = useState(false);
    const [previewProduct, setPreviewProduct] = useState<ProductWithPricing | null>(null);

    const isEdit = !!productId;

    const initialData = useMemo(() => {
        if (!productId) return null;
        const found = products?.find((p: any) => p.id === productId);
        return found ? (found as any) : null;
    }, [products, productId]);

    const isNotFound = isEdit && !isLoading && !initialData;

    const isMutationLoading = mutations.createMutation.isPending || mutations.updateMutation.isPending;

    const goBack = useCallback(() => {
        navigate({ pathname: '/admin/products', search: location.search });
    }, [navigate, location.search]);

    const registerForm = useCallback((form: any) => {
        formRef.current = form;
    }, []);

    const handleSubmit = (values: any) => {
        if (isEdit && initialData?.id) {
            // 儲存後停留在目前頁面，不關閉視窗
            mutations.updateMutation.mutate({ id: initialData.id, values });
        } else {
            mutations.createMutation
                .mutateAsync(values)
                .then((newProduct: any) => {
                    // 新增成功後切換到編輯模式（保留視窗，啟用變體/規格等分頁）
                    if (newProduct?.id) {
                        navigate({ pathname: `/admin/products/${newProduct.id}/edit`, search: location.search }, { replace: true });
                    }
                })
                .catch(() => { /* 錯誤已由 mutation 的 toast 處理 */ });
        }
    };

    const handlePreview = useCallback(async () => {
        const values = formRef.current?.getValues?.() || {};
        const base: any = initialData || {};
        // 變體規格矩陣目前的數值（含尚未存檔的編輯）以「變體 id → spec_values」覆蓋快取中舊的變體規格
        const variantSpecsMap = (formRef.current as any)?.__getVariantSpecs?.() || null;

        const variants = (base.variants || []).map((v: any) => {
            const overrides = variantSpecsMap?.[v.id];
            return overrides ? { ...v, spec_values: overrides } : v;
        });

        const draft: any = {
            ...base,
            name: values.name ?? base.name ?? '',
            code: values.code ?? base.code ?? '',
            description: values.description !== undefined ? values.description : (base.description ?? ''),
            category_ids: values.category_ids?.length ? values.category_ids : (base.category_ids || []),
            brand_ids: values.brand_ids?.length ? values.brand_ids : (base.brand_ids || []),
            brand_series_ids: values.brand_series_ids?.length ? values.brand_series_ids : (base.brand_series_ids || []),
            spec_values: values.spec_values ?? base.spec_values ?? {},
            variants,
            wholesale_price: Number(values.wholesale_price ?? base.wholesale_price ?? 0),
            retail_price: Number(values.retail_price ?? base.retail_price ?? 0),
            has_store_price: base.has_store_price ?? false,
        };

        if (productId) {
            const cachedGroups = (initialData as any)?.option_groups;
            const [allVariantsResult, groupsResult] = await Promise.all([
                (supabase.from('product_variants') as any)
                    .select('*')
                    .eq('product_id', productId)
                    .order('sort_order', { ascending: true }),
                cachedGroups && cachedGroups.length > 0
                    ? Promise.resolve({ data: cachedGroups, error: null })
                    : (supabase.from('product_option_groups') as any)
                        .select('*, product_option_values(*)')
                        .eq('product_id', productId)
                        .order('sort_order')
                        .order('created_at', { ascending: true }),
            ]);

            const allVariants = allVariantsResult.data || [];
            const variantIds = allVariants.map((v: any) => v.id);

            const linksResult = variantIds.length > 0
                ? await (supabase.from('product_variant_options') as any)
                    .select('*')
                    .in('variant_id', variantIds)
                : { data: [] };

            const groups = (groupsResult.data || []).map((g: any) => ({
                ...g,
                values: (g.product_option_values || g.values || []).slice().sort((a: any, b: any) => (a.sort_order ?? 0) - (b.sort_order ?? 0)),
            }));

            const valueById = new Map<string, any>();
            groups.forEach((g: any) => g.values.forEach((v: any) => valueById.set(v.id, v)));

            const variantOptionsMap = new Map<string, any[]>();
            (linksResult.data || []).forEach((vo: any) => {
                if (!variantOptionsMap.has(vo.variant_id)) variantOptionsMap.set(vo.variant_id, []);
                const val = valueById.get(vo.option_value_id);
                if (val) variantOptionsMap.get(vo.variant_id)!.push(val);
            });

            draft.option_groups = groups;
            draft.variants = allVariants.map((v: any) => {
                const cached = (base.variants || []).find((cv: any) => cv.id === v.id) || {};
                return {
                    ...cached,
                    ...v,
                    option_values: variantOptionsMap.get(v.id) || cached.option_values || [],
                    ...(variantSpecsMap?.[v.id] ? { spec_values: variantSpecsMap[v.id] } : {}),
                };
            });
        }

        setPreviewProduct(draft as unknown as ProductWithPricing);
        setPreviewOpen(true);
    }, [initialData, productId]);

    // 將返回＋標題＋預覽按鈕交由共用 Header 呈現（桌面/手機皆適用）
    useLayoutEffect(() => {
        if (isNotFound) return;

        const title = isEdit ? `編輯產品: ${initialData?.name || ''}` : '新增產品';
        setPageHeader({
            title,
            onBack: goBack,
            actions: (
                <Button variant="outline" size="sm" onClick={handlePreview} disabled={isEdit && !initialData} className="gap-1.5">
                    <Eye className="h-4 w-4" />
                    預覽
                </Button>
            ),
        });

        return () => setPageHeader(null);
    }, [setPageHeader, isEdit, initialData, isNotFound, handlePreview, goBack]);

    if (isNotFound) {
        return (
            <div className="min-h-[70vh] flex items-center justify-center">
                <div className="text-center space-y-4">
                    <p className="text-muted-foreground">找不到此產品（可能已被刪除）。</p>
                    <Button onClick={goBack}>返回產品列表</Button>
                </div>
            </div>
        );
    }

    return (
        <div className="space-y-4">
            {isEdit && isLoading && !initialData ? (
                <div className="min-h-[50vh] flex items-center justify-center">
                    <Loader2 className="h-8 w-8 animate-spin text-primary" />
                </div>
            ) : (
                <div className="rounded-xl border bg-card shadow-sm">
                    <ProductFormBody
                        active={true}
                        initialData={initialData}
                        onSubmit={handleSubmit}
                        isLoading={isMutationLoading}
                        onClose={goBack}
                        registerForm={registerForm}
                    />
                </div>
            )}

            <ProductDetailDialog
                product={previewProduct}
                open={previewOpen && !!previewProduct}
                onOpenChange={setPreviewOpen}
                storeId=""
            />
        </div>
    );
}