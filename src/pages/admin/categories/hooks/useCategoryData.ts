import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';
import { getErrorMessage } from '@/lib/errorMessages';
import { Category, CategoryHierarchy } from '../types';
import { useSpecStore } from '@/store/useSpecStore';

// 分類資料層：包含 Query、Mutation、以及 CSV 匯出/匯入（以名稱為主）

export function useCategoryData() {
    const queryClient = useQueryClient();

    // --- Queries ---

    const { data: categories = [], isLoading: isLoadingCats } = useQuery({
        queryKey: ['categories'],
        queryFn: async () => {
            try {
                const { data, error } = await (supabase
                    .from('categories') as any)
                    .select('*')
                    .order('sort_order', { ascending: true });
                if (error) throw error;
                return data as Category[];
            } catch (err) {
                console.error('Error fetching categories:', err);
                return [];
            }
        },
    });

    const { data: categorySpecLinks = [], isLoading: isLoadingLinks } = useQuery({
        queryKey: ['category_spec_links'],
        queryFn: async () => {
            const { data, error } = await (supabase.from('category_spec_links' as any) as any).select('*');
            if (error) return [];
            return data;
        },
    });

    const { data: categoryHierarchy = [], isLoading: isLoadingHierarchy } = useQuery({
        queryKey: ['category_hierarchy'],
        queryFn: async () => {
            const { data, error } = await (supabase.from('category_hierarchy' as any) as any).select('*');
            if (error) return [];
            return data as CategoryHierarchy[];
        },
    });

    // --- Mutation ---

    const categoryMutation = useMutation({
        mutationFn: async (data: {
            name: string;
            is_repair_part?: boolean;
            parentIds: string[];
            specs: { id: string, sortOrder: number, isManual?: boolean, required?: boolean }[];
            editingCategoryId?: string;
        }) => {
            const { specs, parentIds, editingCategoryId, ...catData } = data;
            let catId = editingCategoryId;

            if (editingCategoryId) {
                // 更新既有分類
                const { error } = await (supabase.from('categories') as any).update(catData).eq('id', catId!);
                if (error) throw error;
            } else {
                // 新增分類
                const { data: newCat, error } = await (supabase.from('categories') as any).insert([catData]).select().single();
                if (error) throw error;
                catId = newCat.id;
            }

            // 更新階層關係（差量：僅在有變動時刪/插，並檢查錯誤）
            const { data: existingParents, error: hierReadErr } = await (supabase
                .from('category_hierarchy' as any) as any)
                .select('parent_id')
                .eq('child_id', catId);
            if (hierReadErr) throw hierReadErr;
            const existingParentIds = (existingParents || []).map((r: any) => r.parent_id as string);
            const parentsToRemove = existingParentIds.filter((p: string) => !parentIds.includes(p));
            const parentsToAdd = parentIds.filter((p: string) => !existingParentIds.includes(p));
            if (parentsToRemove.length > 0) {
                const { error } = await (supabase.from('category_hierarchy' as any) as any)
                    .delete()
                    .eq('child_id', catId)
                    .in('parent_id', parentsToRemove);
                if (error) throw error;
            }
            if (parentsToAdd.length > 0) {
                const { error } = await (supabase.from('category_hierarchy' as any) as any)
                    .insert(parentsToAdd.map((pid: string) => ({ parent_id: pid, child_id: catId })));
                if (error) throw error;
            }

            // 更新規格關聯（差量 upsert：只刪移除的、只插新增的、只更新有變動的，
            // 取代原本「整批 DELETE 再 INSERT」——中斷或失敗時不會把既有關聯全部清空）
            const { data: existingLinks, error: linkReadErr } = await (supabase
                .from('category_spec_links' as any) as any)
                .select('spec_id, sort_order, is_manual, required')
                .eq('category_id', catId);
            if (linkReadErr) throw linkReadErr;

            const incomingSpecs = (specs || []).filter((s: any) => s && s.id);
            const incomingIds = new Set(incomingSpecs.map((s: any) => s.id));
            const existingById = new Map<string, any>(
                ((existingLinks || []) as any[]).map((l: any) => [l.spec_id, l])
            );

            const idsToRemove = Array.from(existingById.keys()).filter((sid) => !incomingIds.has(sid));
            if (idsToRemove.length > 0) {
                const { error } = await (supabase.from('category_spec_links' as any) as any)
                    .delete()
                    .eq('category_id', catId)
                    .in('spec_id', idsToRemove);
                if (error) throw error;
            }

            const toInsert: any[] = [];
            const toUpdate: any[] = [];
            for (const s of incomingSpecs) {
                const row = {
                    category_id: catId,
                    spec_id: s.id,
                    sort_order: s.sortOrder,
                    is_manual: s.isManual ?? true,
                    required: s.required ?? false,
                };
                const existing = existingById.get(s.id);
                if (!existing) {
                    toInsert.push(row);
                } else if (
                    existing.sort_order !== row.sort_order ||
                    existing.is_manual !== row.is_manual ||
                    existing.required !== row.required
                ) {
                    toUpdate.push(row);
                }
            }
            if (toInsert.length > 0) {
                const { error } = await (supabase.from('category_spec_links' as any) as any).insert(toInsert);
                if (error) throw error;
            }
            for (const row of toUpdate) {
                const { error } = await (supabase.from('category_spec_links' as any) as any)
                    .update({ sort_order: row.sort_order, is_manual: row.is_manual, required: row.required })
                    .eq('category_id', catId)
                    .eq('spec_id', row.spec_id);
                if (error) throw error;
            }

            // 清理分類下已移除規格的殘留值
            try {
                const activeIds = (specs || []).map(s => s.id).filter(Boolean) as string[];
                await supabase.rpc('cleanup_category_spec_values', {
                    p_category_id: catId!,
                    p_active_spec_ids: activeIds.length > 0 ? activeIds : null as any
                });
            } catch (err) {
                console.warn('清理殘留規格值失敗，不影響主要操作:', err);
            }

        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['categories'] });
            queryClient.invalidateQueries({ queryKey: ['category_spec_links'] });
            queryClient.invalidateQueries({ queryKey: ['category_hierarchy'] });
            useSpecStore.getState().fetchSpecs(true);
            toast.success('分類已儲存');
        },
    });

    const reorderMutation = useMutation({
        mutationFn: async (updates: { id: string, sort_order: number, name: string }[]) => {
            const { error } = await (supabase.from('categories') as any).upsert(updates);
            if (error) throw error;

        },
        onMutate: async (newOrder) => {
            // 1. 取消正在進行的查詢
            await queryClient.cancelQueries({ queryKey: ['categories'] });
            // 2. 備份目前的資料
            const previousCategories = queryClient.getQueryData(['categories']);
            
            // 3. 執行樂觀更新
            queryClient.setQueryData(['categories'], (old: any) => {
                if (!old) return [];
                const newCats = [...old];
                newOrder.forEach(update => {
                    const idx = newCats.findIndex(c => c.id === update.id);
                    if (idx !== -1) {
                        newCats[idx] = { ...newCats[idx], sort_order: update.sort_order };
                    }
                });
                // 立即重新排序
                return newCats.sort((a, b) => (a.sort_order || 0) - (b.sort_order || 0));
            });
            
            return { previousCategories };
        },
        onError: (err, newOrder, context) => {
            // 出錯時恢復舊資料
            queryClient.setQueryData(['categories'], context?.previousCategories);
            toast.error('排序更新失敗');
        },
        onSettled: () => {
            // 最後重新拉取確保資料正確
            queryClient.invalidateQueries({ queryKey: ['categories'] });
        },
    });

    // --- CSV 解析（預覽用，不做 DB 寫入）---

    const parseCategoryFile = async (file: File): Promise<{ rows: any[]; categoriesToUpsert: any[]; newHierarchy: any[]; newSpecLinks: any[] }> => {
        const { default: Papa } = await import('papaparse');
        return new Promise((resolve, reject) => {
            Papa.parse(file, {
                header: true,
                skipEmptyLines: true,
                complete: async (results) => {
                    const rows = results.data as any[];
                    try {
                        const { data: existingCats } = await (supabase
                            .from('categories') as any)
                            .select('id, name');
                        const { data: specDefs } = await (supabase
                            .from('specification_definitions') as any)
                            .select('id, name');

                        const nameToExistingId = new Map(existingCats?.map(c => [c.name.trim(), c.id]) || []);
                        const idToExistingId = new Map(existingCats?.map(c => [c.id, c.id]) || []);
                        const specNameToId = new Map(specDefs?.map(s => [s.name.trim(), s.id]) || []);
                        const specIdToId = new Map(specDefs?.map(s => [s.id, s.id]) || []);
                        const sessionMap = new Map<string, string>();

                        const categoriesToUpsert = rows.map(row => {
                            const name = row.name?.trim();
                            const rawId = row.id?.toString().trim();
                            let targetId: string | null = null;

                            if (rawId && idToExistingId.has(rawId)) targetId = rawId;
                            else if (name && nameToExistingId.has(name)) targetId = nameToExistingId.get(name)! as string;
                            else if (rawId && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(rawId)) targetId = rawId;
                            else targetId = crypto.randomUUID();

                            if (name) sessionMap.set(name, targetId!);
                            if (rawId) sessionMap.set(rawId, targetId!);

                            return { id: targetId, name, sort_order: parseInt(row.sort_order) || 0 };
                        });

                        const newHierarchy: any[] = [];
                        const newSpecLinks: any[] = [];

                        rows.forEach(row => {
                            const currentId = sessionMap.get(row.name?.trim()) || sessionMap.get(row.id?.toString().trim());
                            if (!currentId) return;

                            const parentsRaw = row.parent_names;
                            if (parentsRaw) {
                                parentsRaw.split(',').map((s: string) => s.trim()).filter(Boolean).forEach((token: string) => {
                                    const resolvedPid = sessionMap.get(token) || nameToExistingId.get(token) || idToExistingId.get(token);
                                    if (resolvedPid && resolvedPid !== currentId) {
                                        newHierarchy.push({ parent_id: resolvedPid, child_id: currentId });
                                    }
                                });
                            }

                            const specsRaw = row.linked_spec_names;
                            if (specsRaw) {
                                specsRaw.split(',').map((s: string) => s.trim()).filter(Boolean).forEach((token: string, idx: number) => {
                                    const resolvedSid = specNameToId.get(token) || specIdToId.get(token);
                                    if (resolvedSid) {
                                        newSpecLinks.push({ category_id: currentId, spec_id: resolvedSid, sort_order: idx });
                                    }
                                });
                            }
                        });

                        resolve({ rows, categoriesToUpsert, newHierarchy, newSpecLinks });
                    } catch (err: any) {
                        reject(err);
                    }
                },
                error: (err) => reject(err),
            });
        });
    };

    const confirmCategoryImport = async (categoriesToUpsert: any[], newHierarchy: any[], newSpecLinks: any[]) => {
        const importedIds = categoriesToUpsert.map(c => c.id);

        const { error: upsertError } = await (supabase.from('categories') as any).upsert(categoriesToUpsert);
        if (upsertError) throw upsertError;

        if (importedIds.length > 0) {
            await (supabase.from('category_hierarchy' as any) as any).delete().in('child_id', importedIds);
            if (newHierarchy.length > 0) {
                const { error: hError } = await (supabase.from('category_hierarchy' as any) as any).insert(newHierarchy);
                if (hError) throw hError;
            }

            await (supabase.from('category_spec_links' as any) as any).delete().in('category_id', importedIds);
            if (newSpecLinks.length > 0) {
                const { error: sError } = await (supabase.from('category_spec_links' as any) as any).insert(newSpecLinks);
                if (sError) throw sError;
            }
        }

        // 清理各分類下已移除規格的殘留值
        try {
            const catSpecMap = new Map<string, string[]>();
            newSpecLinks.forEach((link: any) => {
                if (!catSpecMap.has(link.category_id)) catSpecMap.set(link.category_id, []);
                catSpecMap.get(link.category_id)!.push(link.spec_id);
            });
            for (const [catId, specIds] of catSpecMap) {
                await supabase.rpc('cleanup_category_spec_values', {
                    p_category_id: catId,
                    p_active_spec_ids: specIds
                });
            }
        } catch (err) {
            console.warn('清理殘留規格值失敗，不影響主要操作:', err);
        }

        queryClient.invalidateQueries({ queryKey: ['categories'] });
        queryClient.invalidateQueries({ queryKey: ['category_hierarchy'] });
        queryClient.invalidateQueries({ queryKey: ['category_spec_links'] });
        useSpecStore.getState().fetchSpecs(true);
    };

    // --- 匯出 CSV（以名稱為主，輔以 ID 備查）---

    const handleCategoryExport = async (specDefinitions: any[]) => {
        // 建立 spec id -> name 的對照表
        const specIdToName = new Map(specDefinitions.map((s: any) => [s.id, s.name]));
        // 建立 category id -> name 的對照表
        const catIdToName = new Map(categories.map(c => [c.id, c.name]));

        const exportData = categories.map(c => {
            // 父分類以「名稱」表示
            const linkedParentNames = categoryHierarchy
                .filter((h: CategoryHierarchy) => h.child_id === c.id)
                .map((h: CategoryHierarchy) => catIdToName.get(h.parent_id) || h.parent_id);

            // 關聯規格以「名稱」表示
            const linkedSpecNames = categorySpecLinks
                .filter((link: any) => link.category_id === c.id)
                .sort((a: any, b: any) => a.sort_order - b.sort_order)
                .map((link: any) => specIdToName.get(link.spec_id) || link.spec_id);

            return {
                name: c.name,
                parent_names: linkedParentNames.join(','),
                sort_order: c.sort_order,
                linked_spec_names: linkedSpecNames.join(','),
                // 備查欄位（ID）
                id: c.id,
            };
        });

        const { default: Papa } = await import('papaparse');
        const csv = Papa.unparse(exportData);
        const BOM = '\uFEFF';
        const blob = new Blob([BOM + csv], { type: 'text/csv;charset=utf-8;' });
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = `categories_export_${new Date().toISOString().slice(0, 10)}.csv`;
        link.click();
        toast.success('分類架構已匯出');
    };

    // --- 匯入 CSV（優先以名稱解析，向下相容舊版 ID 欄位）---

    const handleCategoryImport = async (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file) return;

        const { default: Papa } = await import('papaparse');
        Papa.parse(file, {
            header: true,
            skipEmptyLines: true,
            complete: async (results) => {
                const rows = results.data as any[];
                try {
                    // 1. 取得現有分類與規格供名稱解析
                    const { data: existingCats, error: fetchError } = await (supabase
                        .from('categories') as any)
                        .select('id, name');
                    if (fetchError) throw fetchError;

                    const { data: specDefs, error: specError } = await (supabase
                        .from('specification_definitions') as any)
                        .select('id, name');
                    if (specError) throw specError;

                    // 名稱 -> ID 對照表
                    const nameToExistingId = new Map(existingCats.map(c => [c.name.trim(), c.id]));
                    const idToExistingId = new Map(existingCats.map(c => [c.id, c.id]));
                    const specNameToId = new Map(specDefs.map(s => [s.name.trim(), s.id]));
                    const specIdToId = new Map(specDefs.map(s => [s.id, s.id]));

                    // session 暫存：CSV 內部名稱/ID -> 最終 UUID
                    const sessionMap = new Map<string, string>();

                    // 2. 決定每筆資料的最終 ID
                    const categoriesToUpsert = rows.map(row => {
                        const name = row.name?.trim();
                        const rawId = row.id?.toString().trim();

                        let targetId: string | null = null;

                        // 優先：CSV 提供的 ID 已存在於資料庫
                        if (rawId && idToExistingId.has(rawId)) {
                            targetId = rawId;
                        }
                        // 其次：名稱已存在於資料庫
                        else if (name && nameToExistingId.has(name)) {
                            targetId = nameToExistingId.get(name)! as string;
                        }
                        // 再次：CSV 提供的 ID 是合法 UUID（新資料）
                        else if (rawId && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(rawId)) {
                            targetId = rawId;
                        }
                        // 最後：產生新 UUID
                        else {
                            targetId = crypto.randomUUID();
                        }

                        if (name) sessionMap.set(name, targetId!);
                        if (rawId) sessionMap.set(rawId, targetId!);

                        return {
                            id: targetId,
                            name: name,
                            sort_order: parseInt(row.sort_order) || 0
                        };
                    });

                    // 執行 Upsert
                    const { error: upsertError } = await (supabase.from('categories') as any).upsert(categoriesToUpsert);
                    if (upsertError) throw upsertError;

                    // 3. 解析父分類與規格關聯（支援名稱或 ID）
                    const newHierarchy: any[] = [];
                    const newSpecLinks: any[] = [];
                    const importedIds = categoriesToUpsert.map(c => c.id);

                    rows.forEach(row => {
                        const currentId = sessionMap.get(row.name?.trim()) || sessionMap.get(row.id?.toString().trim());
                        if (!currentId) return;

                        // 父分類解析：僅支援 parent_names（新格式）
                        const parentsRaw = row.parent_names;
                        if (parentsRaw) {
                            const tokens = parentsRaw.split(',').map((s: string) => s.trim()).filter(Boolean);
                            tokens.forEach((token: string) => {
                                // 先用 sessionMap 查，再用名稱查，最後用 ID 查
                                const resolvedPid =
                                    sessionMap.get(token) ||
                                    nameToExistingId.get(token) ||
                                    idToExistingId.get(token);

                                if (resolvedPid && resolvedPid !== currentId) {
                                    newHierarchy.push({ parent_id: resolvedPid, child_id: currentId });
                                }
                            });
                        }

                        // 規格關聯解析：僅支援 linked_spec_names（新格式）
                        const specsRaw = row.linked_spec_names;
                        if (specsRaw) {
                            const tokens = specsRaw.split(',').map((s: string) => s.trim()).filter(Boolean);
                            tokens.forEach((token: string, idx: number) => {
                                const resolvedSid = specNameToId.get(token) || specIdToId.get(token);
                                if (resolvedSid) {
                                    newSpecLinks.push({
                                        category_id: currentId,
                                        spec_id: resolvedSid,
                                        sort_order: idx
                                    });
                                }
                            });
                        }
                    });

                    // 4. 批次更新關聯資料
                    if (importedIds.length > 0) {
                        await (supabase.from('category_hierarchy' as any) as any).delete().in('child_id', importedIds);
                        if (newHierarchy.length > 0) {
                            const { error: hError } = await (supabase.from('category_hierarchy' as any) as any).insert(newHierarchy);
                            if (hError) throw hError;
                        }

                        await (supabase.from('category_spec_links' as any) as any).delete().in('category_id', importedIds);
                        if (newSpecLinks.length > 0) {
                            const { error: sError } = await (supabase.from('category_spec_links' as any) as any).insert(newSpecLinks);
                            if (sError) throw sError;
                        }
                    }

                    queryClient.invalidateQueries({ queryKey: ['categories'] });
                    queryClient.invalidateQueries({ queryKey: ['category_hierarchy'] });
                    queryClient.invalidateQueries({ queryKey: ['category_spec_links'] });
                    toast.success(`成功匯入 ${categoriesToUpsert.length} 筆分類`);
                } catch (err: any) {
                    console.error('Import error:', err);
                    toast.error(`匯入失敗: ${getErrorMessage(err)}`);
                }
            }
        });
        e.target.value = '';
    };

    return {
        categories,
        isLoadingCats,
        categorySpecLinks,
        categoryHierarchy,
        isLoadingLinks,
        isLoadingHierarchy,
        categoryMutation,
        reorderMutation,
        handleCategoryExport,
        handleCategoryImport,
        parseCategoryFile,
        confirmCategoryImport,
    };
}
