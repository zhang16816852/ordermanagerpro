import { useState, useMemo } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';
import { getErrorMessage } from '@/lib/errorMessages';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent } from '@/components/ui/card';
import { Trash2, ImageIcon, Search, Loader2 } from 'lucide-react';
import { imageStorageService } from '@/services/imageStorageService';

interface MediaAsset {
    id: string;
    storage_path: string | null;
    url: string;
    external_url: string | null;
    mime_type: string | null;
    size_bytes: number | null;
    alt_text: string | null;
    created_at: string;
}

export default function MediaLibraryPage() {
    const queryClient = useQueryClient();
    const [search, setSearch] = useState('');

    const { data: assets = [], isLoading } = useQuery({
        queryKey: ['media-assets'],
        queryFn: async () => {
            const { data, error } = await (supabase as any)
                .from('media_assets')
                .select('*')
                .order('created_at', { ascending: false })
                .limit(1000);
            if (error) throw error;
            return (data || []) as MediaAsset[];
        },
    });

    // 引用計數：每個 asset 被幾個 product_images 引用
    const { data: refCounts = {} } = useQuery({
        queryKey: ['media-asset-refcounts'],
        queryFn: async () => {
            const { data, error } = await supabase
                .from('product_images')
                .select('media_asset_id');
            if (error) throw error;
            const counts: Record<string, number> = {};
            (data || []).forEach((r: any) => {
                if (r.media_asset_id) counts[r.media_asset_id] = (counts[r.media_asset_id] || 0) + 1;
            });
            return counts;
        },
    });

    const deleteMutation = useMutation({
        mutationFn: async (asset: MediaAsset) => {
            const count = (refCounts as Record<string, number>)[asset.id] || 0;
            if (count > 0) {
                throw new Error(`此圖片仍被 ${count} 個商品引用，無法刪除`);
            }
            if (asset.storage_path) {
                await imageStorageService.delete(asset.storage_path);
            }
            const { error } = await (supabase as any)
                .from('media_assets')
                .delete()
                .eq('id', asset.id);
            if (error) throw error;
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['media-assets'] });
            queryClient.invalidateQueries({ queryKey: ['media-asset-refcounts'] });
            toast.success('圖片已刪除');
        },
        onError: (err: Error) => toast.error(getErrorMessage(err)),
    });

    const filtered = useMemo(() => {
        const q = search.trim().toLowerCase();
        if (!q) return assets;
        return assets.filter((a) =>
            (a.url || '').toLowerCase().includes(q) ||
            (a.storage_path || '').toLowerCase().includes(q) ||
            (a.alt_text || '').toLowerCase().includes(q),
        );
    }, [assets, search]);

    const orphanCount = assets.filter((a) => !((refCounts as Record<string, number>)[a.id])).length;

    const cleanupOrphansMutation = useMutation({
        mutationFn: async () => {
            const orphans = assets.filter((a) => !((refCounts as Record<string, number>)[a.id]));
            for (const a of orphans) {
                if (a.storage_path) {
                    try { await imageStorageService.delete(a.storage_path); } catch { /* ignore */ }
                }
                await (supabase as any).from('media_assets').delete().eq('id', a.id);
            }
            return orphans.length;
        },
        onSuccess: (n) => {
            queryClient.invalidateQueries({ queryKey: ['media-assets'] });
            queryClient.invalidateQueries({ queryKey: ['media-asset-refcounts'] });
            toast.success(`已清理 ${n} 張未引用圖片`);
        },
        onError: (err: Error) => toast.error(getErrorMessage(err)),
    });

    return (
        <div className="space-y-4">
            <div className="flex items-center justify-between gap-3 flex-wrap">
                <h1 className="text-2xl font-bold flex items-center gap-2">
                    <ImageIcon className="h-6 w-6" />
                    圖片資料庫
                </h1>
                <div className="flex items-center gap-3">
                    <div className="text-sm text-muted-foreground">
                        共 {assets.length} 張圖片，其中 {orphanCount} 張未被引用
                    </div>
                    {orphanCount > 0 && (
                        <Button
                            variant="outline"
                            size="sm"
                            disabled={cleanupOrphansMutation.isPending}
                            onClick={() => {
                                if (confirm(`確定清理 ${orphanCount} 張未引用圖片？此動作無法復原`)) {
                                    cleanupOrphansMutation.mutate();
                                }
                            }}
                        >
                            {cleanupOrphansMutation.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Trash2 className="h-4 w-4" />}
                            清理未引用
                        </Button>
                    )}
                </div>
            </div>

            <div className="relative max-w-sm">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                    placeholder="搜尋 URL / 路徑 / Alt..."
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    className="pl-9"
                />
            </div>

            {isLoading ? (
                <div className="flex justify-center py-12"><Loader2 className="h-8 w-8 animate-spin" /></div>
            ) : filtered.length === 0 ? (
                <div className="text-center py-12 text-muted-foreground">沒有圖片</div>
            ) : (
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-3">
                    {filtered.map((asset) => {
                        const count = (refCounts as Record<string, number>)[asset.id] || 0;
                        return (
                            <Card key={asset.id} className="overflow-hidden">
                                <CardContent className="p-0">
                                    <div className="aspect-square bg-muted relative group">
                                        <img
                                            src={asset.url}
                                            alt={asset.alt_text || ''}
                                            loading="lazy"
                                            decoding="async"
                                            className="w-full h-full object-cover"
                                        />
                                        <div className="absolute top-1 right-1">
                                            <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded ${count > 0 ? 'bg-primary text-primary-foreground' : 'bg-muted-foreground/80 text-white'}`}>
                                                {count > 0 ? `${count} 引用` : '未引用'}
                                            </span>
                                        </div>
                                        <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                                            <Button
                                                size="icon"
                                                variant="destructive"
                                                className="h-8 w-8"
                                                title={count > 0 ? '被引用中無法刪除' : '刪除'}
                                                disabled={count > 0 || deleteMutation.isPending}
                                                onClick={() => {
                                                    if (confirm('確定刪除此圖片？（僅未被引用的圖片可刪）')) {
                                                        deleteMutation.mutate(asset);
                                                    }
                                                }}
                                            >
                                                <Trash2 className="h-4 w-4" />
                                            </Button>
                                        </div>
                                    </div>
                                    {asset.alt_text && (
                                        <div className="px-2 py-1 text-xs text-muted-foreground truncate">{asset.alt_text}</div>
                                    )}
                                </CardContent>
                            </Card>
                        );
                    })}
                </div>
            )}
        </div>
    );
}