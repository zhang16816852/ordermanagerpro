import { Skeleton } from '@/components/ui/skeleton';

interface LoadingSkeletonProps {
  /** 顯示幾列 skeleton 卡片 */
  count?: number;
  /** 卡片高度（px） */
  height?: number;
  /** grid 列數（RWD） */
  cols?: { mobile?: number; sm?: number; lg?: number };
  className?: string;
}

export function LoadingSkeleton({ count = 6, height = 200, cols = { mobile: 2, sm: 3, lg: 4 }, className }: LoadingSkeletonProps) {
  const gridCols = `grid-cols-${cols.mobile ?? 2} sm:grid-cols-${cols.sm ?? 3} lg:grid-cols-${cols.lg ?? 4}`;
  return (
    <div className={`grid gap-4 ${gridCols} ${className ?? ''}`}>
      {Array.from({ length: count }).map((_, i) => (
        <div key={i} className="flex flex-col overflow-hidden rounded-xl border">
          <Skeleton className="aspect-square w-full" style={{ height }} />
          <div className="p-3 space-y-2">
            <Skeleton className="h-3 w-1/3" />
            <Skeleton className="h-4 w-full" />
            <Skeleton className="h-4 w-2/3" />
            <Skeleton className="h-5 w-1/2" />
          </div>
        </div>
      ))}
    </div>
  );
}

/** 行式 skeleton（用於列表頁） */
export function ListLoadingSkeleton({ count = 5 }: { count?: number }) {
  return (
    <div className="space-y-3">
      {Array.from({ length: count }).map((_, i) => (
        <div key={i} className="flex items-center gap-4 rounded-lg border p-4">
          <Skeleton className="h-12 w-12 rounded-md" />
          <div className="flex-1 space-y-2">
            <Skeleton className="h-4 w-1/3" />
            <Skeleton className="h-3 w-1/2" />
          </div>
          <Skeleton className="h-6 w-20" />
        </div>
      ))}
    </div>
  );
}