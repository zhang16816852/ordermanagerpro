import { useState, useCallback } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { imageStorageService } from '@/services/imageStorageService';
import { toast } from 'sonner';
import { getErrorMessage } from '@/lib/errorMessages';
import { ImageIcon, Star, Trash2, Upload, Loader2, GripVertical, Type } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { cn } from '@/lib/utils';
import {
  DndContext,
  closestCenter,
  PointerSensor,
  useSensor,
  useSensors,
  DragEndEvent,
} from '@dnd-kit/core';
import {
  SortableContext,
  rectSortingStrategy,
  arrayMove,
  useSortable,
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';

// =============================================
// 類型定義
// =============================================
export interface ProductImage {
    id: string;
    entity_type: 'product' | 'variant';
    entity_id: string;
    storage_path: string | null;
    external_url: string | null;
    url: string;
    is_cover: boolean;
    sort_order: number;
    alt_text: string | null;
    created_at: string;
}

interface ProductImageManagerProps {
    entityType: 'product' | 'variant';
    entityId: string;
    className?: string;
}

// =============================================
// 可拖曳圖片卡片
// =============================================
interface SortableImageCardProps {
    image: ProductImage;
    isCover: boolean;
    isPending: boolean;
    onSetCover: () => void;
    onDelete: () => void;
    onEditAlt: () => void;
}

function SortableImageCard({ image, isCover, isPending, onSetCover, onDelete, onEditAlt }: SortableImageCardProps) {
    const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: image.id });
    const style = {
        transform: CSS.Transform.toString(transform),
        transition,
        zIndex: isDragging ? 50 : undefined,
        opacity: isDragging ? 0.5 : 1,
    };
    return (
        <div
            ref={setNodeRef}
            style={style}
            className={cn(
                'group relative aspect-square rounded-lg overflow-hidden border-2 transition-all',
                isCover
                    ? 'border-primary ring-2 ring-primary/30'
                    : 'border-transparent hover:border-muted-foreground/30'
            )}
        >
            <div {...attributes} {...listeners} className="absolute top-1 left-1 z-10 cursor-grab active:cursor-grabbing opacity-0 group-hover:opacity-100 transition-opacity">
                <GripVertical className="h-4 w-4 text-white drop-shadow" />
            </div>

            <img
                src={imageStorageService.transformUrl(image.url, { width: 192, quality: 80 }) || image.url}
                alt={image.alt_text || '產品圖片'}
                width={96}
                height={96}
                loading="lazy"
                decoding="async"
                className="w-full h-full object-cover"
            />

            {isCover && (
                <div className="absolute top-1.5 left-1.5">
                    <span className="bg-primary text-primary-foreground text-[10px] font-bold px-1.5 py-0.5 rounded">
                        封面
                    </span>
                </div>
            )}

            <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-1.5">
                {!isCover && (
                    <Button
                        size="icon"
                        variant="secondary"
                        className="h-8 w-8"
                        title="設為封面"
                        onClick={onSetCover}
                        disabled={isPending}
                    >
                        <Star className="h-4 w-4" />
                    </Button>
                )}
                <Button
                    size="icon"
                    variant="secondary"
                    className="h-8 w-8"
                    title="編輯 Alt 文字"
                    onClick={onEditAlt}
                    disabled={isPending}
                >
                    <Type className="h-4 w-4" />
                </Button>
                <Button
                    size="icon"
                    variant="destructive"
                    className="h-8 w-8"
                    title="刪除圖片"
                    onClick={onDelete}
                    disabled={isPending}
                >
                    <Trash2 className="h-4 w-4" />
                </Button>
            </div>
        </div>
    );
}

// =============================================
// 產品圖片管理元件
// 支援：上傳 / 設封面 / 刪除 / 排序
// =============================================
export function ProductImageManager({ entityType, entityId, className }: ProductImageManagerProps) {
    const queryClient = useQueryClient();
    const [dragOver, setDragOver] = useState(false);
    const [libraryOpen, setLibraryOpen] = useState(false);
    const [librarySearch, setLibrarySearch] = useState('');

    const sensors = useSensors(
        useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
    );

    // 拖曳排序 Mutation
    const reorderMutation = useMutation({
        mutationFn: async (newOrder: ProductImage[]) => {
            const { data, error } = await (supabase.rpc as any)('reorder_product_images', {
                p_image_ids: newOrder.map((img) => img.id),
            });
            if (error) throw error;
            const res = typeof data === 'string' ? JSON.parse(data) : data;
            if (res && res.ok === false) throw new Error(res.reason || '排序失敗');
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['product-images', entityType, entityId] });
            toast.success('圖片排序已更新');
        },
        onError: (err: Error) => toast.error(getErrorMessage(err)),
    });

    const handleDragEnd = (event: DragEndEvent) => {
        const { active, over } = event;
        if (!over || active.id === over.id) return;
        const oldIndex = images.findIndex(img => img.id === active.id);
        const newIndex = images.findIndex(img => img.id === over.id);
        if (oldIndex < 0 || newIndex < 0) return;
        const newOrder = arrayMove(images, oldIndex, newIndex);
        reorderMutation.mutate(newOrder);
    };

    // 查詢此實體的所有圖片
    const { data: images = [], isLoading } = useQuery({
        queryKey: ['product-images', entityType, entityId],
        queryFn: async () => {
            const { data, error } = await supabase
                .from('product_images')
                .select('*')
                .eq('entity_type', entityType)
                .eq('entity_id', entityId)
                .order('sort_order', { ascending: true });

            if (error) throw error;
            return data as ProductImage[];
        },
        enabled: !!entityId,
    });

    // 圖庫：取得所有已存在的圖片（去重 by storage_path/url），供跨商品共用挑選
    const { data: libraryImages = [], isLoading: libraryLoading } = useQuery({
        queryKey: ['product-image-library'],
        queryFn: async () => {
            const { data, error } = await supabase
                .from('product_images')
                .select('id, entity_type, entity_id, url, storage_path, external_url, is_cover, alt_text, media_asset_id')
                .order('created_at', { ascending: false })
                .limit(500);
            if (error) throw error;
            const seen = new Set<string>();
            const unique: any[] = [];
            (data || []).forEach((img: any) => {
                const key = img.storage_path || img.url;
                if (seen.has(key)) return;
                seen.add(key);
                unique.push(img);
            });
            return unique;
        },
        enabled: libraryOpen,
    });

    const pickFromLibraryMutation = useMutation({
        mutationFn: async (img: any) => {
            const { error } = await (supabase.from('product_images') as any).insert({
                entity_type: entityType,
                entity_id: entityId,
                media_asset_id: img.media_asset_id ?? null,
                storage_path: img.storage_path,
                url: img.url,
                external_url: img.external_url,
                is_cover: images.length === 0,
                sort_order: images.length,
                alt_text: img.alt_text,
            });
            if (error) throw error;
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['product-images', entityType, entityId] });
            toast.success('已從圖庫加入圖片');
        },
        onError: (err: Error) => toast.error(getErrorMessage(err)),
    });

    // 上傳圖片 Mutation
    const uploadMutation = useMutation({
        mutationFn: async (files: File[]) => {
            const folder = `${entityType}s/${entityId}`;
            const isFirstImage = images.length === 0;

            for (let i = 0; i < files.length; i++) {
                const file = files[i];
                const { url, storagePath } = await imageStorageService.upload(file, folder);

                // 建立/取得中央 media_asset（跨商品共用）
                const { data: asset, error: assetErr } = await ((supabase as any).from('media_assets'))
                    .upsert({ storage_path: storagePath, url, mime_type: file.type, alt_text: null }, { onConflict: 'storage_path' })
                    .select('id')
                    .single();
                if (assetErr) throw assetErr;

                const { error } = await (supabase.from('product_images') as any).insert({
                    entity_type: entityType,
                    entity_id: entityId,
                    media_asset_id: asset?.id ?? null,
                    storage_path: storagePath,
                    url,
                    is_cover: isFirstImage && i === 0, // 第一張自動設為封面
                    sort_order: images.length + i,
                    alt_text: null,
                });

                if (error) throw error;
            }
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['product-images', entityType, entityId] });
            toast.success('圖片上傳成功');
        },
        onError: (err: Error) => toast.error(getErrorMessage(err)),
    });

    // 更新 alt_text Mutation
    const updateAltMutation = useMutation({
        mutationFn: async ({ id, alt }: { id: string; alt: string | null }) => {
            const { error } = await supabase
                .from('product_images')
                .update({ alt_text: alt })
                .eq('id', id);
            if (error) throw error;
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['product-images', entityType, entityId] });
            toast.success('Alt 文字已更新');
        },
        onError: () => toast.error('更新失敗'),
    });

    // 設為封面 Mutation
    const setCoverMutation = useMutation({
        mutationFn: async (imageId: string) => {
            // 先取消所有封面標記
            await supabase
                .from('product_images')
                .update({ is_cover: false })
                .eq('entity_type', entityType)
                .eq('entity_id', entityId);

            // 設定新封面
            const { error } = await supabase
                .from('product_images')
                .update({ is_cover: true })
                .eq('id', imageId);

            if (error) throw error;
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['product-images', entityType, entityId] });
            toast.success('封面圖片已更新');
        },
        onError: () => toast.error('封面設定失敗'),
    });

    // 刪除圖片 Mutation
    const deleteMutation = useMutation({
        mutationFn: async (image: ProductImage) => {
            // 先從 Storage 刪除實際檔案（僅當無其他實體引用同一路徑時）
            if (image.storage_path) {
                const { count } = await supabase
                    .from('product_images')
                    .select('id', { count: 'exact', head: true })
                    .eq('storage_path', image.storage_path)
                    .neq('id', image.id);
                if (!count || count === 0) {
                    await imageStorageService.delete(image.storage_path);
                }
            }
            // 再從資料庫刪除記錄
            const { error } = await supabase
                .from('product_images')
                .delete()
                .eq('id', image.id);

            if (error) throw error;

            // 若刪除的是封面，把剩餘第一張設為封面
            if (image.is_cover) {
                const remaining = images.filter(img => img.id !== image.id);
                if (remaining.length > 0) {
                    await supabase
                        .from('product_images')
                        .update({ is_cover: true })
                        .eq('id', remaining[0].id);
                }
            }
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['product-images', entityType, entityId] });
            toast.success('圖片已刪除');
        },
        onError: () => toast.error('圖片刪除失敗'),
    });

    // 處理檔案選擇
    const handleFiles = useCallback((files: FileList | null) => {
        if (!files || files.length === 0) return;
        const validFiles = Array.from(files).filter(f => f.type.startsWith('image/'));
        if (validFiles.length === 0) {
            toast.error('請選擇圖片檔案 (jpg, png, webp, gif)');
            return;
        }
        uploadMutation.mutate(validFiles);
    }, [uploadMutation]);

    const handleDrop = useCallback((e: React.DragEvent) => {
        e.preventDefault();
        setDragOver(false);
        handleFiles(e.dataTransfer.files);
    }, [handleFiles]);

    if (!entityId) {
        return (
            <div className="text-center py-8 text-muted-foreground text-sm">
                請先儲存產品後，再管理圖片
            </div>
        );
    }

    return (
        <div className={cn('space-y-4', className)}>
            {/* 上傳區域 */}
            <div
                className={cn(
                    'border-2 border-dashed rounded-lg p-6 text-center transition-colors cursor-pointer',
                    dragOver
                        ? 'border-primary bg-primary/5'
                        : 'border-muted-foreground/25 hover:border-primary/50 hover:bg-muted/30'
                )}
                onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
                onDragLeave={() => setDragOver(false)}
                onDrop={handleDrop}
                onClick={() => document.getElementById(`img-upload-${entityId}`)?.click()}
            >
                <input
                    id={`img-upload-${entityId}`}
                    type="file"
                    accept="image/jpeg,image/png,image/webp,image/gif"
                    multiple
                    className="hidden"
                    onChange={(e) => handleFiles(e.target.files)}
                />
                {uploadMutation.isPending ? (
                    <div className="flex flex-col items-center gap-2" role="status" aria-live="polite">
                        <Loader2 className="h-8 w-8 animate-spin text-primary" />
                        <span className="text-sm text-muted-foreground">上傳中...</span>
                    </div>
                ) : (
                    <div className="flex flex-col items-center gap-2">
                        <Upload className="h-8 w-8 text-muted-foreground" />
                        <span className="text-sm font-medium">點擊或拖曳圖片至此上傳</span>
                        <span className="text-xs text-muted-foreground">支援 JPG、PNG、WebP，最大 5MB，可多選</span>
                    </div>
                )}
            </div>

            {/* 從圖庫挑選（跨商品共用圖片） */}
            <div className="flex justify-end">
                <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => setLibraryOpen(true)}
                >
                    從圖庫挑選
                </Button>
            </div>

            {/* 圖庫 Dialog */}
            <Dialog open={libraryOpen} onOpenChange={setLibraryOpen}>
                <DialogContent className="max-w-2xl">
                    <DialogHeader>
                        <DialogTitle>從圖庫挑選圖片（跨商品共用）</DialogTitle>
                    </DialogHeader>
                    <Input
                        placeholder="搜尋圖片 URL / 路徑..."
                        value={librarySearch}
                        onChange={(e) => setLibrarySearch(e.target.value)}
                    />
                    {libraryLoading ? (
                        <div className="flex justify-center py-8"><Loader2 className="h-6 w-6 animate-spin" /></div>
                    ) : (
                        <div className="grid grid-cols-3 sm:grid-cols-4 gap-3 max-h-[400px] overflow-y-auto">
                            {libraryImages
                                .filter((img: any) => {
                                    const q = librarySearch.trim().toLowerCase();
                                    if (!q) return true;
                                    return (img.url || '').toLowerCase().includes(q) || (img.storage_path || '').toLowerCase().includes(q);
                                })
                                .map((img: any) => (
                                    <button
                                        key={img.id}
                                        type="button"
                                        className="aspect-square rounded-lg overflow-hidden border hover:ring-2 hover:ring-primary transition-all"
                                        onClick={() => pickFromLibraryMutation.mutate(img)}
                                        disabled={pickFromLibraryMutation.isPending}
                                    >
                                        <img src={img.url} alt={img.alt_text || ''} loading="lazy" decoding="async" className="w-full h-full object-cover" />
                                    </button>
                                ))}
                        </div>
                    )}
                </DialogContent>
            </Dialog>

            {/* 圖片 Grid */}
            {isLoading ? (
                <div className="flex justify-center py-4" role="status" aria-live="polite">
                    <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
                </div>
            ) : images.length === 0 ? (
                <div className="flex flex-col items-center gap-2 py-6 text-muted-foreground">
                    <ImageIcon className="h-10 w-10 opacity-30" />
                    <span className="text-sm">尚未上傳任何圖片</span>
                </div>
            ) : (
                <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
                    <SortableContext items={images.map(img => img.id)} strategy={rectSortingStrategy}>
                        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
                            {images.map((image) => (
                                <SortableImageCard
                                    key={image.id}
                                    image={image}
                                    isCover={image.is_cover}
                                    isPending={setCoverMutation.isPending || deleteMutation.isPending || reorderMutation.isPending}
                                    onSetCover={() => setCoverMutation.mutate(image.id)}
                                    onDelete={() => {
                                        if (confirm('確定要刪除此圖片？')) {
                                            deleteMutation.mutate(image);
                                        }
                                    }}
                                    onEditAlt={() => {
                                        const val = window.prompt('Alt 文字（留空清除）', image.alt_text || '');
                                        if (val === null) return;
                                        updateAltMutation.mutate({ id: image.id, alt: val.trim() || null });
                                    }}
                                />
                            ))}
                        </div>
                    </SortableContext>
                </DndContext>
            )}
        </div>
    );
}
