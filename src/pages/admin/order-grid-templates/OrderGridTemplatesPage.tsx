import React from 'react';
import { Button } from '@/components/ui/button';
import { RefreshCw } from 'lucide-react';
import { cn } from '@/lib/utils';
import { OrderGridTemplateList } from '@/components/order-grid/OrderGridTemplateList';
import { useProductCache } from '@/hooks/useProductCache';

export default function AdminOrderGridTemplates() {
  const { products: allProducts, refresh, isRevalidating } = useProductCache();

  const products = (allProducts || []) as any[];

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Table 式下單範本</h1>
          <p className="text-muted-foreground">
            管理 table 式下單的範本設定，建立後可在門市目錄中使用
          </p>
        </div>
        <Button
          variant="outline"
          size="sm"
          onClick={() => refresh()}
          disabled={isRevalidating}
        >
          <RefreshCw className={cn('h-4 w-4 mr-1.5', isRevalidating && 'animate-spin')} />
          {isRevalidating ? '重新載入中...' : '重新載入產品'}
        </Button>
      </div>

      <OrderGridTemplateList
        products={products}
        onRefreshProducts={refresh}
        isRefreshingProducts={isRevalidating}
      />
    </div>
  );
}
