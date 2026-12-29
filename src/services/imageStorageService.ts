import { supabase } from '@/integrations/supabase/client';
import { getErrorMessage } from '@/lib/errorMessages';

// =============================================
// 圖片儲存服務介面（Storage 抽象層）
// 目的：預留換源接口，未來切換至 Cloudflare R2
// 或其他 CDN 時，只需實作此介面，不需修改其他程式碼
// =============================================

export interface UploadResult {
    url: string;           // 最終可公開存取的 URL
    storagePath: string;   // 儲存路徑（刪除時使用）
}

export interface ImageTransformOptions {
    width?: number;
    height?: number;
    resize?: 'cover' | 'contain' | 'fill';
    quality?: number;
    format?: 'origin' | 'webp' | 'avif';
}

export interface IImageStorageService {
    /** 上傳圖片，回傳公開 URL 與儲存路徑 */
    upload(file: File, folder: string): Promise<UploadResult>;
    /** 刪除指定路徑的圖片 */
    delete(storagePath: string): Promise<void>;
    /** 由儲存路徑計算公開 URL */
    getUrl(storagePath: string): string;
    /** 由儲存路徑計算 Supabase Image Transformation URL（依視窗/容器尺寸優化） */
    getTransformedUrl(storagePath: string, opts?: ImageTransformOptions): string;
    /** 對任意圖片 URL 套用 transformation（外部 URL 原樣回傳） */
    transformUrl(url: string | null | undefined, opts?: ImageTransformOptions): string | null;
}

// =============================================
// Supabase Storage 實作
// =============================================

const BUCKET = 'product-images';

/**
 * Client-side 圖片壓縮：限制最大邊長與品質，減少上傳大小與流量。
 * 非圖片或壓縮失敗時回傳原始檔案。
 */
async function compressImage(file: File, maxEdge: number, quality: number): Promise<File> {
    if (!file.type.startsWith('image/') || file.type === 'image/gif') return file;
    try {
        const bitmap = await createImageBitmap(file);
        const scale = Math.min(1, maxEdge / Math.max(bitmap.width, bitmap.height));
        const w = Math.round(bitmap.width * scale);
        const h = Math.round(bitmap.height * scale);
        if (scale === 1 && file.size < 1 * 1024 * 1024) {
            // 已夠小且不需縮放，跳過
            bitmap.close();
            return file;
        }
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        if (!ctx) { bitmap.close(); return file; }
        ctx.drawImage(bitmap, 0, 0, w, h);
        bitmap.close();
        const mime = file.type === 'image/png' ? 'image/png' : 'image/jpeg';
        const blob: Blob | null = await new Promise((resolve) =>
            canvas.toBlob((b) => resolve(b), mime, quality),
        );
        if (!blob || blob.size >= file.size) return file;
        const ext = mime === 'image/png' ? 'png' : 'jpg';
        const base = file.name.replace(/\.[^.]+$/, '');
        return new File([blob], `${base}.${ext}`, { type: mime, lastModified: Date.now() });
    } catch {
        return file;
    }
}
const SUPABASE_URL = 'https://aweqytcelujpqezjitsk.supabase.co';

export class SupabaseStorageService implements IImageStorageService {
    async upload(file: File, folder: string): Promise<UploadResult> {
        // 上傳前 client-side 壓縮：限制最大邊長 2000px、品質 0.85，減少儲存與流量
        const compressed = await compressImage(file, 2000, 0.85);
        const ext = compressed.name.split('.').pop()?.toLowerCase() || 'jpg';
        const timestamp = Date.now();
        const randomSuffix = Math.random().toString(36).substring(2, 8);
        const filename = `${timestamp}-${randomSuffix}.${ext}`;
        const storagePath = `${folder}/${filename}`;

        const { error } = await supabase.storage
            .from(BUCKET)
            .upload(storagePath, compressed, {
                cacheControl: '31536000, immutable',
                upsert: false,
            });

        if (error) throw new Error(`圖片上傳失敗: ${getErrorMessage(error)}`);

        return {
            url: this.getUrl(storagePath),
            storagePath,
        };
    }

    async delete(storagePath: string): Promise<void> {
        const { error } = await supabase.storage
            .from(BUCKET)
            .remove([storagePath]);

        if (error) throw new Error(`圖片刪除失敗: ${getErrorMessage(error)}`);
    }

    getUrl(storagePath: string): string {
        return `${SUPABASE_URL}/storage/v1/object/public/${BUCKET}/${storagePath}`;
    }

    getTransformedUrl(storagePath: string, opts?: ImageTransformOptions): string {
        const params = new URLSearchParams();
        if (opts?.width) params.set('width', String(opts.width));
        if (opts?.height) params.set('height', String(opts.height));
        if (opts?.resize) params.set('resize', opts.resize);
        if (opts?.quality) params.set('quality', String(opts.quality));
        if (opts?.format && opts.format !== 'origin') params.set('format', opts.format);
        const qs = params.toString();
        return `${SUPABASE_URL}/storage/v1/render/image/public/${BUCKET}/${storagePath}${qs ? '?' + qs : ''}`;
    }

    transformUrl(url: string | null | undefined, opts?: ImageTransformOptions): string | null {
        if (!url) return null;
        // 僅對本 bucket 的公開 URL 套用 transformation；外部 URL / 非本 bucket 原樣回傳
        const marker = `/storage/v1/object/public/${BUCKET}/`;
        const idx = url.indexOf(marker);
        if (idx === -1) return url;
        const storagePath = url.slice(idx + marker.length);
        return this.getTransformedUrl(storagePath, opts);
    }
}

// =============================================
// 未來換源範例（注解保留作文件）
// =============================================
// export class CloudflareR2Service implements IImageStorageService {
//     async upload(file, folder) { /* R2 實作 */ }
//     async delete(storagePath) { /* R2 實作 */ }
//     getUrl(storagePath) { return `https://cdn.yoursite.com/${storagePath}`; }
// }

// =============================================
// 單例 - 全站使用此服務
// 未來切換 CDN 只需把這行改成 new CloudflareR2Service()
// =============================================
export const imageStorageService: IImageStorageService = new SupabaseStorageService();
