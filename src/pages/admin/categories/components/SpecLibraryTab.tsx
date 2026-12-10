import { useState, useMemo, useEffect, useRef } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { TooltipProvider } from '@/components/ui/tooltip';
import { toast } from 'sonner';
import { getErrorMessage } from '@/lib/errorMessages';
import { SpecDialog } from './SpecDialog';
import { useSpecData } from '../hooks/useSpecData';
import { SpecDefinition } from '../types';
import { useSpecStore } from '@/store/useSpecStore';
import { Toolbar } from './spec-library/SpecLibraryToolbar';
import { GridView } from './spec-library/SpecLibraryGridView';
import { TreeView, SpecTreeNode } from './spec-library/SpecLibraryTreeView';
import { ImportPreviewDialog, ImportColumn } from '@/components/shared/ImportPreviewDialog';

// 規格屬性庫面板 (v4.12 支援自訂排序與智慧連動移除)
export function SpecLibraryTab() {
    const queryClient = useQueryClient();
    const {
        specDefinitions,
        isLoadingSpecs,
        specMutation,
        handleSpecExport,
        handleSpecImport,
        handleSpecExportJSON,
        handleSpecImportJSON,
        parseSpecCSV,
        parseSpecJSON,
        confirmSpecImport,
        confirmSpecImportJSON,
    } = useSpecData();

    // 唯一權威來源：specification_triggers 表
    const specTriggers = useSpecStore(s => s.specTriggers);

    // 匯入預覽狀態
    const [previewOpen, setPreviewOpen] = useState(false);
    const [previewData, setPreviewData] = useState<any[]>([]);
    const [previewMode, setPreviewMode] = useState<'csv' | 'json'>('csv');
    const [previewError, setPreviewError] = useState<string | null>(null);
    const [isConfirming, setIsConfirming] = useState(false);
    const [selectedNodeId, setSelectedNodeId] = useState<string | null>(null);

    // 兩側同步：選取節點時，讓金字塔與編輯樹中對應節點同時捲動到可視區
    useEffect(() => {
        if (!selectedNodeId) return;
        const selector = `[data-node-id="${CSS.escape(selectedNodeId)}"]`;
        document.querySelectorAll(selector).forEach((el) => {
            (el as HTMLElement).scrollIntoView({ block: 'nearest', behavior: 'smooth' });
        });
    }, [selectedNodeId]);

    // 金字塔 / 編輯樹 寬度分割（可拖曳，存 localStorage）
    const SPLIT_KEY = 'spec-tree-split-ratio';
    const [splitRatio, setSplitRatio] = useState<number>(() => {
        const v = typeof localStorage !== 'undefined' ? localStorage.getItem(SPLIT_KEY) : null;
        const n = v ? parseFloat(v) : NaN;
        return Number.isFinite(n) ? Math.min(0.85, Math.max(0.3, n)) : 0.62;
    });
    const [splitH, setSplitH] = useState<number | undefined>(undefined);
    const splitContainerRef = useRef<HTMLDivElement>(null);
    const draggingRef = useRef(false);

    useEffect(() => {
        const onMove = (e: MouseEvent) => {
            if (!draggingRef.current || !splitContainerRef.current) return;
            const rect = splitContainerRef.current.getBoundingClientRect();
            let r = (e.clientX - rect.left) / rect.width;
            r = Math.min(0.85, Math.max(0.3, r));
            setSplitRatio(r);
        };
        const onUp = () => {
            if (draggingRef.current) {
                draggingRef.current = false;
                document.body.style.userSelect = '';
                localStorage.setItem(SPLIT_KEY, String(splitRatio));
            }
        };
        window.addEventListener('mousemove', onMove);
        window.addEventListener('mouseup', onUp);
        return () => {
            window.removeEventListener('mousemove', onMove);
            window.removeEventListener('mouseup', onUp);
        };
    }, [splitRatio]);

    const onSplitDragStart = () => {
        draggingRef.current = true;
        document.body.style.userSelect = 'none';
    };

    const handleImportCSVWithPreview = async (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file) return;
        try {
            setPreviewError(null);
            setPreviewMode('csv');
            const items = await parseSpecCSV(file);
            setPreviewData(items);
            setPreviewOpen(true);
        } catch (err: any) {
            toast.error(`CSV 解析失敗：${getErrorMessage(err)}`);
        }
        e.target.value = '';
    };

    const handleImportJSONWithPreview = async (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file) return;
        try {
            setPreviewError(null);
            setPreviewMode('json');
            const items = await parseSpecJSON(file);
            setPreviewData(items);
            setPreviewOpen(true);
        } catch (err: any) {
            toast.error(`JSON 解析失敗：${getErrorMessage(err)}`);
        }
        e.target.value = '';
    };

    const handleConfirmSpecImport = async () => {
        setIsConfirming(true);
        try {
            if (previewMode === 'csv') {
                await confirmSpecImport(previewData);
            } else {
                await confirmSpecImportJSON(previewData);
            }
            toast.success(`成功匯入 ${previewData.length} 筆規格`);
            setPreviewOpen(false);
        } catch (err: any) {
            setPreviewError(err.message);
        } finally {
            setIsConfirming(false);
        }
    };

    const specImportColumns: ImportColumn[] = [
        { key: 'name', header: '名稱', width: '180px' },
        { key: 'type', header: '類型', width: '120px' },
        { key: 'options', header: '選項', render: (val) => Array.isArray(val) ? val.join(', ') : val || '-' },
        { key: 'default_value', header: '預設值', width: '120px' },
        { key: 'sort_order', header: '排序', width: '80px', align: 'right' },
    ];

    const [searchParams, setSearchParams] = useSearchParams();
    const [isSpecDialogOpen, setIsSpecDialogOpen] = useState(false);
    const [editingSpec, setEditingSpec] = useState<SpecDefinition | null>(null);
    const [searchQuery, setSearchQuery] = useState(searchParams.get('search') || '');
    const [viewMode, setViewMode] = useState<'grid' | 'tree'>(
        searchParams.get('view') === 'tree' ? 'tree' : 'grid'
    );

    useEffect(() => {
        const el = splitContainerRef.current;
        if (!el) return;
        const measure = () => {
            const rect = el.getBoundingClientRect();
            const h = window.innerHeight - rect.top - 16;
            setSplitH(h > 240 ? h : 240);
        };
        measure();
        window.addEventListener('resize', measure);
        return () => window.removeEventListener('resize', measure);
    }, [viewMode]);
    const [specForm, setSpecForm] = useState<Partial<SpecDefinition>>({
        name: '',
        type: 'select',
        options: [''],
        sort_order: 0,
        logic_config: {}
    });

    /**
     * v4.10 計算規格間的關係圖 (用於 Grid 模式顯示)
     */
    const specRelations = useMemo(() => {
        const relations = new Map<string, { isSource: boolean; isTarget: boolean; parentNames: string[] }>();

        // 初始化
        specDefinitions.forEach(s => relations.set(s.id, { isSource: false, isTarget: false, parentNames: [] }));

        // 解析連動（唯一權威來源：specification_triggers 表）
        const triggersBySource = new Map<string, any[]>();
        (specTriggers || []).forEach((t: any) => {
            if (!triggersBySource.has(t.source_spec_id)) triggersBySource.set(t.source_spec_id, []);
            triggersBySource.get(t.source_spec_id)!.push(t);
        });

        specDefinitions.forEach(s => {
            const triggers = triggersBySource.get(s.id) || [];
            if (triggers.length > 0) {
                const info = relations.get(s.id);
                if (info) info.isSource = true;

                triggers.forEach((t: any) => {
                    const targetInfo = relations.get(t.target_spec_id);
                    if (targetInfo) {
                        targetInfo.isTarget = true;
                        if (!targetInfo.parentNames.includes(s.name)) {
                            targetInfo.parentNames.push(s.name);
                        }
                    }
                });
            }
        });

        return relations;
    }, [specDefinitions, specTriggers]);

    /**
     * 搜尋過濾 (用於 Grid 模式)
     */
    const filteredSpecs = useMemo(() => {
        if (!searchQuery.trim()) return specDefinitions;
        const q = searchQuery.toLowerCase();
        return specDefinitions.filter(s =>
            s.name.toLowerCase().includes(q) ||
            s.type.toLowerCase().includes(q) ||
            s.options?.some(o => o.toLowerCase().includes(q))
        );
    }, [specDefinitions, searchQuery]);

    /**
     * v4.12 建構樹狀結構 (支援搜尋篩選與排序)
     */
    const treeData = useMemo(() => {
        if (viewMode !== 'tree') return [];

        // 1. 找出所有作為「連動目標」的規格 ID (用於決定誰是根節點)
        const targetIds = new Set<string>();
        (specTriggers || []).forEach((t: any) => {
            if (t?.target_spec_id) targetIds.add(t.target_spec_id);
        });

        const query = searchQuery.toLowerCase().trim();

        const buildTree = (spec: SpecDefinition, onValue?: string, parentId?: string, relationType?: 'visibility' | 'quantity', path: string = ''): SpecTreeNode => {
            // 將觸發條件 (onValue) 納入路徑，確保同一個規格被多次引用時 ID 唯一
            const segment = onValue ? `[${onValue}]${spec.id}` : spec.id;
            const currentPath = path ? `${path}>${segment}` : segment;

            const node: SpecTreeNode = {
                id: currentPath, // 用於 DND 的唯一 Key (包含路徑與條件)
                specId: spec.id, // 用於資料庫更新的 UUID
                spec: spec,
                onValue,
                parentId,
                relationType,
                children: []
            };

            const triggers = (specTriggers || []).filter((t: any) => t.source_spec_id === spec.id);
            triggers.forEach((t: any) => {
                const relType = t.relation_type === 'quantity' ? 'quantity' : 'visibility';
                const dsl = t.condition_dsl || {};
                const prefix = dsl.operator === 'ne' ? '不等於 ' : '';
                const onValue = dsl.on_value ?? '';
                const childSpec = specDefinitions.find(s => s.id === t.target_spec_id);
                if (childSpec) {
                    node.children.push(buildTree(childSpec, prefix + onValue, spec.id, relType, currentPath));
                }
            });

            // 子節點排序
            node.children.sort((a: any, b: any) => {
                if (a.spec.sort_order !== b.spec.sort_order) {
                    return (a.spec.sort_order || 0) - (b.spec.sort_order || 0);
                }
                return a.spec.name.localeCompare(b.spec.name);
            });

            return node;
        };

        const matchesQuery = (node: any): boolean =>
            node.spec.name.toLowerCase().includes(query) ||
            node.spec.type.toLowerCase().includes(query) ||
            node.spec.options?.some((o: string) => o.toLowerCase().includes(query));

        const filterTree = (node: any): any | null => {
            const isMatch = matchesQuery(node);

            if (isMatch) {
                // 如果本身符合搜尋，保留所有下層
                return node;
            }

            const filteredChildren = node.children
                .map((child: any) => filterTree(child))
                .filter(Boolean);

            if (filteredChildren.length > 0) {
                return { ...node, children: filteredChildren };
            }
            return null;
        };

        const roots = specDefinitions
            .filter(s => !targetIds.has(s.id))
            .map(root => buildTree(root));

        // 根節點排序
        roots.sort((a: any, b: any) => {
            if (a.spec.sort_order !== b.spec.sort_order) {
                return (a.spec.sort_order || 0) - (b.spec.sort_order || 0);
            }
            return a.spec.name.localeCompare(b.spec.name);
        });

        if (query) {
            return roots.map(root => filterTree(root)).filter(Boolean);
        }

        return roots;
    }, [specDefinitions, specTriggers, viewMode, searchQuery]);
    const openSpecDialog = (spec: SpecDefinition | null = null) => {
        if (spec) {
            setEditingSpec(spec);
            const migratedTriggers = (spec.logic_config?.triggers || []).map(t => ({
                ...t,
                targets: t.targets || []
            }));

            setSpecForm({
                ...spec,
                options: spec.options || [],
                logic_config: { ...spec.logic_config, triggers: migratedTriggers }
            });
        } else {
            setEditingSpec(null);
            setSpecForm({ name: '', type: 'select', options: [''], sort_order: 0, logic_config: { triggers: [] } });
        }
        setIsSpecDialogOpen(true);
    };

    const handleSubmit = () => {
        const cleaned = { ...specForm, options: (specForm.options || []).filter(o => o.trim() !== '') };
        specMutation.mutate({ spec: cleaned, editingSpecId: editingSpec?.id }, {
            onSuccess: () => setIsSpecDialogOpen(false),
        });
    };

    const handleDelete = async (spec: SpecDefinition) => {
        if (confirm(`確定要【全域刪除】規格「${spec.name}」嗎？這將導致所有產品與分類失去該欄位資料。`)) {
            const { error } = await (supabase.from('specification_definitions') as any).delete().eq('id', spec.id);
            if (error) toast.error('刪除失敗');
            else queryClient.invalidateQueries({ queryKey: ['spec_definitions'] });
        }
    };

    const handleRemoveLink = async (spec: SpecDefinition, parentId?: string, relationType?: string) => {
        if (!parentId) {
            return handleDelete(spec);
        }

        const parent = specDefinitions.find(s => s.id === parentId);
        if (!parent) return;

        const relationLabel = relationType === 'quantity' ? '數量複製' : '連動觸發';
        if (!confirm(`確定要取消從「${parent.name}」到「${spec.name}」的【${relationLabel}】關係嗎？\n(規格定義將保留，僅從此樹狀路徑移除)`)) return;

        let query = (supabase
            .from('specification_triggers') as any)
            .delete()
            .eq('source_spec_id', parent.id)
            .eq('target_spec_id', spec.id);
        if (relationType) query = query.eq('relation_type', relationType);

        const { error } = await query;

        if (error) {
            toast.error('移除連動失敗');
        } else {
            toast.success('已移除連動關係');
            queryClient.invalidateQueries({ queryKey: ['spec_definitions'] });
        }
    };

    const handleReorder = async (updates: { id: string; sort_order: number }[]) => {
        // --- 1. 樂觀更新 (Optimistic Update) ---
        // 立即更新本地 Store 狀態，讓 UI 無感切換
        const currentDefs = [...specDefinitions];
        updates.forEach(u => {
            const spec = currentDefs.find(s => s.id === u.id);
            if (spec) spec.sort_order = u.sort_order;
        });
        // 根據新的 sort_order 進行排序
        currentDefs.sort((a, b) => (a.sort_order || 0) - (b.sort_order || 0));
        useSpecStore.getState().setDefinitions(currentDefs);

        // --- 2. 背景更新資料庫 ---
        try {
            const promises = updates.map(u =>
                (supabase.from('specification_definitions') as any)
                    .update({ sort_order: u.sort_order })
                    .eq('id', u.id)
            );

            // 不使用 await 阻塞 UI 渲染，讓它在背景執行
            Promise.all(promises).then(async () => {
                // 觸發版號更新 (用於其他分頁同步)
                const { error: rpcError } = await supabase.rpc('bump_data_version', { p_table_name: 'specs', p_source_table: 'specification_definitions' });
                if (rpcError) {
                await (supabase.from('data_versions') as any)
                    .update({ version: Date.now(), updated_at: new Date().toISOString() })
                        .eq('table_name', 'specs');
                }
                // 靜默更新快取，不觸發重新渲染
                queryClient.setQueryData(['spec_definitions'], currentDefs);
            });

            toast.success('排序已儲存', { duration: 1000 });
        } catch (error) {
            console.error('排序更新失敗:', error);
            toast.error('排序同步失敗，請重新整理');
            // 如果失敗，可以考慮在這裡重新拉取資料以恢復狀態
            useSpecStore.getState().fetchSpecs(true);
        }
    };

    const handleViewModeChange = (mode: 'grid' | 'tree') => {
        setViewMode(mode);
        setSearchParams((prev) => {
            const next = new URLSearchParams(prev);
            next.set("view", mode);
            return next;
        }, { replace: true });
    };
    const handleSearchChange = (val: string) => {
        setSearchQuery(val);
        setSearchParams((prev) => {
            const next = new URLSearchParams(prev);
            if (val) next.set("search", val);
            else next.delete("search");
            return next;
        }, { replace: true });
    };

    return (
        <TooltipProvider>
            <div className="space-y-6">
                <Toolbar
                    viewMode={viewMode}
                    onViewModeChange={handleViewModeChange}
                    searchQuery={searchQuery}
                    onSearchChange={handleSearchChange}
                    onAdd={() => openSpecDialog()}
                    onExportJSON={handleSpecExportJSON}
                    onImportJSON={handleImportJSONWithPreview}
                    onExportCSV={handleSpecExport}
                    onImportCSV={handleImportCSVWithPreview}
                />

                {isLoadingSpecs ? (
                    <div className="py-20 text-center animate-pulse text-muted-foreground" role="status" aria-live="polite">正在載入規格百科全書…</div>
                ) : (
                    <>
                        {viewMode === 'grid' ? (
                            <GridView
                                specs={filteredSpecs}
                                relations={specRelations as any}
                                onEdit={openSpecDialog}
                                onDelete={handleDelete}
                            />
                        ) : (
                            <div ref={splitContainerRef} className="flex items-stretch gap-2" style={{ height: splitH ? `${splitH}px` : 'calc(100vh - 16rem)' }}>
                                {/* 金字塔（寬，預設） */}
                                <div className="min-w-0 flex flex-col min-h-0" style={{ flex: splitRatio }}>
                                    <div className="text-xs font-bold mb-2 text-muted-foreground flex items-center gap-1.5 shrink-0">
                                        <span className="w-1.5 h-4 bg-primary/60 rounded-full" /> 金字塔視圖（唯讀）
                                    </div>
                                    <div className="border rounded-xl bg-muted/5 p-3 min-h-0 overflow-auto flex-1">
                                        <TreeView
                                            mode="pyramid"
                                            treeData={treeData}
                                            onEdit={openSpecDialog}
                                            onDelete={handleRemoveLink}
                                            onReorder={handleReorder}
                                            onSelectNode={(n: any) => setSelectedNodeId(n.id)}
                                            selectedNodeId={selectedNodeId ?? undefined}
                                        />
                                    </div>
                                </div>

                                {/* 拖曳分隔條 */}
                                <div
                                    role="separator"
                                    aria-orientation="vertical"
                                    onMouseDown={onSplitDragStart}
                                    className="w-1.5 shrink-0 cursor-col-resize rounded bg-border hover:bg-primary/40 transition-colors"
                                    title="拖曳調整寬度"
                                />

                                {/* 編輯樹（窄，獨立捲動） */}
                                <div className="min-w-0 flex flex-col min-h-0" style={{ flex: 1 - splitRatio }}>
                                    <div className="text-xs font-bold mb-2 text-muted-foreground flex items-center gap-1.5 shrink-0">
                                        <span className="w-1.5 h-4 bg-slate-400 rounded-full" /> 編輯樹（可拖曳排序）
                                    </div>
                                    <div className="flex-1 min-h-0 overflow-y-auto border rounded-xl bg-muted/5 p-3">
                                        <TreeView
                                            mode="edit"
                                            treeData={treeData}
                                            onEdit={openSpecDialog}
                                            onDelete={handleRemoveLink}
                                            onReorder={handleReorder}
                                            onSelectNode={(n: any) => setSelectedNodeId(n.id)}
                                            selectedNodeId={selectedNodeId ?? undefined}
                                        />
                                    </div>
                                </div>
                            </div>
                        )}
                    </>
                )}

                {/* 匯入預覽 Dialog */}
                <ImportPreviewDialog
                    open={previewOpen}
                    onOpenChange={(open) => { if (!isConfirming) { setPreviewOpen(open); if (!open) setPreviewError(null); } }}
                    title={previewMode === 'csv' ? '規格 CSV 匯入預覽' : '規格 JSON 匯入預覽'}
                    description="請確認以下解析結果，確認無誤後按「確認匯入」寫入資料庫。"
                    data={previewData}
                    columns={specImportColumns}
                    onConfirm={handleConfirmSpecImport}
                    isLoading={isConfirming}
                    error={previewError}
                    confirmText="確認匯入"
                />

                <SpecDialog
                    open={isSpecDialogOpen}
                    onOpenChange={setIsSpecDialogOpen}
                    editingSpec={editingSpec}
                    specForm={specForm}
                    setSpecForm={setSpecForm}
                    onSubmit={handleSubmit}
                    isPending={specMutation.isPending}
                    allSpecs={specDefinitions}
                />
            </div>
        </TooltipProvider>
    );
}
