import { useState, useMemo } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Sheet, SheetContent, SheetTrigger } from '@/components/ui/sheet';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Plus, Search, RefreshCw, Upload, Download, Table2, ShoppingCart, Filter } from 'lucide-react';
import { VariantManager } from '@/components/products/VariantManager';
import { CopyProductDialog } from '@/components/products/CopyProductDialog';
import { toast } from 'sonner';

import { useProductsList } from './hooks/useProductsList';
import { ProductsListView } from './components/ProductsListView';
import { ProductDialogs } from './components/ProductDialogs';
import { ColorManager } from '../libraries/colors/ColorManager';
import { CatalogSidebar } from '@/components/products/catalog/CatalogSidebar';
import { ProductWithPricing } from '@/types/product';
import { OrderGridTemplateFormDialog } from '@/components/order-grid/OrderGridTemplateFormDialog';
import { useTableTemplates } from '@/hooks/useTableTemplates';
import type { DimensionConfig } from '@/types/order-grid';

export default function AdminProducts() {
    const navigate = useNavigate();
    const location = useLocation();
    const {
        products, isLoading, version, forceRefresh,
        brandMap,
        search, setSearch, activeTab, setActiveTab,
        selectedProductIds, setSelectedProductIds, toggleSelect, toggleSelectAll, isAllSelected,
        expandedProducts, toggleExpanded, filteredProducts,
        isImportOpen, setIsImportOpen,
        deleteProduct, setDeleteProduct,
        handleCopy, handleBatchExport, handleImportSuccess, getProductVariants, getProductModels, getProductModelGroups,
        deleteMutation, updateVariantPriceMutation,
        selectedCategory, setSelectedCategory,
        selectedSpecs, setSelectedSpecs,
        selectedBrands, setSelectedBrands,
        selectedSeries, setSelectedSeries,
        selectedDeviceModels, setSelectedDeviceModels,
        clearFilters
    } = useProductsList();
    const { createTemplate } = useTableTemplates();
    const [quickCreateOpen, setQuickCreateOpen] = useState(false);
    const [isSelectionOpen, setIsSelectionOpen] = useState(false);
    const [quickCreateSaving, setQuickCreateSaving] = useState(false);
    const [filterSheetOpen, setFilterSheetOpen] = useState(false);
    const [copyProduct, setCopyProduct] = useState<ProductWithPricing | null>(null);

    const adminFilterCount = useMemo(() => {
        let count = 0;
        if (selectedCategory) count++;
        count += selectedBrands.length;
        count += selectedSeries.length;
        count += selectedDeviceModels.length;
        count += (Object.values(selectedSpecs) as string[][]).reduce((sum, arr) => sum + arr.length, 0);
        return count;
    }, [selectedCategory, selectedBrands, selectedSeries, selectedDeviceModels, selectedSpecs]);

    const selectedVariantIds = useMemo(
        () =>
            filteredProducts
                .filter((p) => selectedProductIds.has(p.id))
                .flatMap((p) => (p.variants || []).map((v: any) => v.id)),
        [filteredProducts, selectedProductIds]
    );

    const handleQuickCreateSave = async (data: {
        name: string;
        description?: string;
        row_config: DimensionConfig;
        col_config: DimensionConfig;
        tab_config?: DimensionConfig | null;
        variant_ids: string[];
    }) => {
        setQuickCreateSaving(true);
        try {
            createTemplate(data);
            setQuickCreateOpen(false);
            toast.success(`範本「${data.name}」已建立`);
        } finally {
            setQuickCreateSaving(false);
        }
    };

    return (
        <div className="space-y-6">
            <div className="sticky top-0 z-20 bg-background pb-3 md:pb-0 md:relative md:z-auto">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pt-3 md:pt-0">
                    <div>
                        <h1 className="text-2xl font-bold tracking-tight">產品管理</h1>
                        <p className="text-muted-foreground text-sm mt-1">
                            管理產品基本資訊與變體
                            <span className="ml-2 text-[10px] opacity-40">版本: {version}</span>
                        </p>
                    </div>
                    <div className="flex flex-wrap gap-2">
                        {selectedProductIds.size > 0 ? (
                            <div className="flex items-center gap-2 bg-primary/5 p-1 rounded-lg border border-primary/10">
                                <Button variant="ghost" size="sm" onClick={() => toggleSelectAll(false)} className="text-xs h-8">
                                    取消選取 ({selectedProductIds.size})
                                </Button>
                                <Button variant="default" size="sm" onClick={handleBatchExport} className="h-8 shadow-sm">
                                    <Download className="mr-2 h-4 w-4" />
                                    匯出產品
                                </Button>
                            </div>
                        ) : (
                            <>
                                <Button variant="outline" size="sm" onClick={forceRefresh} className="h-9">
                                    <RefreshCw className={`mr-2 h-4 w-4 ${isLoading ? 'animate-spin' : ''}`} />
                                    重新整理
                                </Button>
                                <Button variant="outline" size="sm" onClick={() => setIsImportOpen(true)} className="h-9">
                                    <Upload className="mr-2 h-4 w-4" />
                                    批次匯入
                                </Button>
                            </>
                        )}
                        <Button variant="outline" size="sm" onClick={() => setQuickCreateOpen(true)} className="h-9">
                            <Table2 className="mr-2 h-4 w-4" />
                            建立表格
                        </Button>
                        <Button variant="outline" size="sm" onClick={() => setIsSelectionOpen(true)} className="h-9">
                            <ShoppingCart className="mr-2 h-4 w-4" />
                            選取產品
                        </Button>
                        <Button size="sm" onClick={() => navigate({ pathname: '/admin/products/new', search: location.search })} className="h-9 shadow-md">
                            <Plus className="mr-2 h-4 w-4" />
                            新增產品
                        </Button>
                    </div>
                </div>
                <div className="relative w-full mt-3 md:hidden">
                    <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground opacity-50" />
                    <Input aria-label="在目前的篩選結果中搜尋..."
                        placeholder="在目前的篩選結果中搜尋..."
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                        className="pl-9 bg-background border-none shadow-inner h-10 rounded-lg"
                    />
                </div>
            </div>

            <Tabs value={activeTab} onValueChange={(v) => setActiveTab(v as 'list' | 'variants' | 'colors')}>
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-muted/20 p-1.5 rounded-xl border border-muted-foreground/10">
                    <TabsList className="bg-transparent h-9 flex-wrap">
                        <TabsTrigger value="list" className="data-[state=active]:bg-background data-[state=active]:shadow-sm rounded-lg px-4">
                            產品列表
                        </TabsTrigger>
                        <TabsTrigger value="variants" className="data-[state=active]:bg-background data-[state=active]:shadow-sm rounded-lg px-4">
                            全域變體總覽
                        </TabsTrigger>
                        <TabsTrigger value="colors" className="data-[state=active]:bg-background data-[state=active]:shadow-sm rounded-lg px-4">
                            顏色對照表
                        </TabsTrigger>
                    </TabsList>
                </div>

                <TabsContent value="list" className="mt-6">
                    <div className="flex flex-col md:flex-row gap-6">
                        <aside className="hidden md:block w-64 flex-shrink-0">
                            <CatalogSidebar
                                products={(products || []) as any}
                                selectedCategory={selectedCategory}
                                onCategoryChange={setSelectedCategory}
                                selectedSpecs={selectedSpecs}
                                onSpecChange={(key, values) => setSelectedSpecs({ ...selectedSpecs, [key]: values })}
                                selectedBrands={selectedBrands}
                                onBrandChange={setSelectedBrands}
                                selectedSeries={selectedSeries}
                                onSeriesChange={setSelectedSeries}
                                selectedDeviceModels={selectedDeviceModels}
                                onDeviceModelChange={setSelectedDeviceModels}
                                onClearFilters={clearFilters}
                            />
                        </aside>
                        <div className="flex-1 min-w-0 space-y-4">
                            <div className="flex items-center gap-2">
                                <Sheet open={filterSheetOpen} onOpenChange={setFilterSheetOpen}>
                                    <SheetTrigger asChild>
                                        <Button variant="outline" size="sm" className="md:hidden h-8">
                                            <Filter className="h-4 w-4 mr-1.5" />
                                            篩選
                                            {adminFilterCount > 0 && (
                                                <Badge variant="secondary" className="ml-1.5 h-4 px-1 text-[10px]">{adminFilterCount}</Badge>
                                            )}
                                        </Button>
                                    </SheetTrigger>
                                    <SheetContent side="left" className="p-0 w-72">
                                        <CatalogSidebar
                                            products={(products || []) as any}
                                            selectedCategory={selectedCategory}
                                            onCategoryChange={(v) => { setSelectedCategory(v); setFilterSheetOpen(false); }}
                                            selectedSpecs={selectedSpecs}
                                            onSpecChange={(key, values) => { setSelectedSpecs({ ...selectedSpecs, [key]: values }); setFilterSheetOpen(false); }}
                                            selectedBrands={selectedBrands}
                                            onBrandChange={(v) => { setSelectedBrands(v); setFilterSheetOpen(false); }}
                                            selectedSeries={selectedSeries}
                                            onSeriesChange={(v) => { setSelectedSeries(v); setFilterSheetOpen(false); }}
                                            selectedDeviceModels={selectedDeviceModels}
                                            onDeviceModelChange={(v) => { setSelectedDeviceModels(v); setFilterSheetOpen(false); }}
                                            onClearFilters={() => { clearFilters(); setFilterSheetOpen(false); }}
                                        />
                                    </SheetContent>
                                </Sheet>
                                <div className="relative w-full hidden md:block">
                                    <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground opacity-50" />
                                    <Input aria-label="在目前的篩選結果中搜尋..."
                                        placeholder="在目前的篩選結果中搜尋..."
                                        value={search}
                                        onChange={(e) => setSearch(e.target.value)}
                                        className="pl-9 bg-background border-none shadow-inner h-10 rounded-lg"
                                    />
                                </div>
                            </div>
                            <ProductsListView
                                products={filteredProducts}
                                isLoading={isLoading}
                                brandMap={brandMap}
                                selectedIds={selectedProductIds}
                                isAllSelected={isAllSelected || false}
                                expandedIds={expandedProducts}
                                onToggleSelectAll={(checked) => toggleSelectAll(checked)}
                                onToggleSelect={toggleSelect}
                                onToggleExpand={toggleExpanded}
                                getVariants={getProductVariants}
                                getModels={getProductModels}
                                getModelGroups={getProductModelGroups}
                                onEdit={(p) => navigate({ pathname: `/admin/products/${p.id}/edit`, search: location.search })}
                                onCopy={(p: any) => setCopyProduct(p as ProductWithPricing)}
                                onDelete={(p) => setDeleteProduct(p as any)}
                                onUpdateVariant={(id, updates) => updateVariantPriceMutation.mutate({ id, ...updates })}
                            />
                        </div>
                    </div>
                </TabsContent>


                <TabsContent value="variants" className="mt-6">
                    <div className="rounded-xl border bg-card shadow-sm p-1">
                        <VariantManager products={products || []} search={search} />
                    </div>
                </TabsContent>

                <TabsContent value="colors" className="mt-6">
                    <div className="rounded-xl border bg-card shadow-sm p-4">
                        <ColorManager />
                    </div>
                </TabsContent>
            </Tabs>

            <OrderGridTemplateFormDialog
                open={quickCreateOpen}
                onOpenChange={setQuickCreateOpen}
                products={filteredProducts}
                defaultVariantIds={selectedVariantIds}
                onSave={handleQuickCreateSave}
                isLoading={quickCreateSaving}
            />
            <ProductDialogs
                isImportOpen={isImportOpen}
                setIsImportOpen={setIsImportOpen}
                deleteProduct={deleteProduct}
                setDeleteProduct={setDeleteProduct as any}
                onDeleteConfirm={(id) => {
                    deleteMutation.mutate(id);
                    setSelectedProductIds(prev => {
                        const next = new Set(prev);
                        next.delete(id);
                        return next;
                    });
                }}
                onImportSuccess={handleImportSuccess}
                isSelectionOpen={isSelectionOpen}
                setIsSelectionOpen={setIsSelectionOpen}
                products={filteredProducts as any}
            />
            <CopyProductDialog
                open={!!copyProduct}
                onOpenChange={(open) => { if (!open) setCopyProduct(null); }}
                product={copyProduct as any}
                onCopied={(id) => {
                    forceRefresh();
                    navigate({ pathname: `/admin/products/${id}/edit`, search: location.search });
                }}
            />
        </div>
    );
}
