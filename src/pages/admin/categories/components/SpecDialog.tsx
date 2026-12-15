import { useState, useMemo } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
    DialogFooter,
    DialogDescription
} from '@/components/ui/dialog';
import { Checkbox } from '@/components/ui/checkbox';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { X, Search, GripVertical } from 'lucide-react';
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
    verticalListSortingStrategy,
    arrayMove,
    useSortable,
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { SpecDefinition } from '../types';
import { useSpecStore } from '@/store/useSpecStore';
import { cn } from '@/lib/utils';

interface SpecDialogProps {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    editingSpec: SpecDefinition | null;
    specForm: Partial<SpecDefinition>;
    setSpecForm: React.Dispatch<React.SetStateAction<Partial<SpecDefinition>>>;
    onSubmit: () => void;
    allSpecs?: SpecDefinition[];
    isPending: boolean;
}

// 選項清單的可拖移列（用 GripVertical 當拖柄）
function SortableOptionItem({
    indexId,
    value,
    onChange,
    onDelete,
}: {
    indexId: string;
    value: string;
    onChange: (v: string) => void;
    onDelete: () => void;
}) {
    const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: indexId });
    const style = {
        transform: CSS.Transform.toString(transform),
        transition,
        zIndex: isDragging ? 50 : undefined,
        opacity: isDragging ? 0.5 : 1,
    };

    return (
        <div ref={setNodeRef} style={style} className="flex gap-2 items-center">
            <div {...attributes} {...listeners} className="cursor-grab active:cursor-grabbing p-1 hover:bg-muted rounded shrink-0">
                <GripVertical className="h-4 w-4 text-muted-foreground/50" />
            </div>
            <Input className="h-8 text-sm" value={value} onChange={(e) => onChange(e.target.value)} />
            <Button variant="ghost" size="icon" className="h-8 w-8 shrink-0" onClick={onDelete}>
                <X className="h-3 w-3" />
            </Button>
        </div>
    );
}

export function SpecDialog({
    open,
    onOpenChange,
    editingSpec,
    specForm,
    setSpecForm,
    onSubmit,
    isPending,
    allSpecs = []
}: SpecDialogProps) {
    const [targetSearch, setTargetSearch] = useState('');
    const sensors = useSensors(
        useSensor(PointerSensor, { activationConstraint: { distance: 5 } })
    );

    const { categories, categoryLinks } = useSpecStore();
    const specCategoryMap = useMemo(() => {
        const map = new Map<string, string>();
        (categoryLinks || []).forEach((l: any) => {
            if (!map.has(l.spec_id)) {
                const cat = (categories || []).find((c: any) => c.id === l.category_id);
                if (cat) map.set(l.spec_id, cat.name);
            }
        });
        return map;
    }, [categories, categoryLinks]);

    const quantitySourceOptions = useMemo(() => {
        return allSpecs
            .filter(s => s.id !== editingSpec?.id && s.type !== 'heading')
            .map(s => ({ id: s.id, name: s.name, group: specCategoryMap.get(s.id) || '未分類' }));
    }, [allSpecs, editingSpec, specCategoryMap]);

    const specLevels = useMemo(() => {
        const levels: Record<string, number> = {};
        const targetIds = new Set<string>();
        allSpecs.forEach(s => {
            (s.logic_config?.triggers || []).forEach((t: any) => {
                (t.targets || []).forEach((tar: any) => targetIds.add(tar.id));
            });
        });

        const getLevel = (id: string, visited = new Set<string>()): number => {
            if (visited.has(id)) return 0;
            visited.add(id);
            const parent = allSpecs.find(s =>
                (s.logic_config?.triggers || []).some((t: any) =>
                    (t.targets || []).some((tar: any) => tar.id === id)
                )
            );
            if (!parent) return 0;
            return 1 + getLevel(parent.id, visited);
        };

        allSpecs.forEach(s => {
            levels[s.id] = getLevel(s.id);
        });
        return levels;
    }, [allSpecs]);

    const updateTrigger = (index: number, field: string, value: any, targetId?: string) => {
        const triggers = [...(specForm.logic_config?.triggers || [])];
        const trigger = { ...triggers[index], operator: triggers[index].operator || 'eq' };

        if (field === 'target_toggle') {
            const targets = [...(trigger.targets || [])];
            const existingIdx = targets.findIndex(t => t.id === targetId);
            if (existingIdx >= 0) {
                targets.splice(existingIdx, 1);
            } else {
                targets.push({ id: targetId!, is_quantity_detail: false });
            }
            trigger.targets = targets;
        } else if (field === 'target_is_detail') {
            trigger.targets = trigger.targets?.map(t =>
                t.id === targetId ? { ...t, is_quantity_detail: !t.is_quantity_detail } : t
            );
        } else {
            (trigger as any)[field] = value;
        }

        triggers[index] = trigger;
        setSpecForm(prev => ({
            ...prev,
            logic_config: { ...prev.logic_config, triggers }
        }));
    };

    const addTrigger = () => {
        setSpecForm(prev => ({
            ...prev,
            logic_config: {
                ...prev.logic_config,
                triggers: [...(prev.logic_config?.triggers || []), { on_value: '', targets: [], operator: 'eq' }]
            }
        }));
    };

    const removeTrigger = (index: number) => {
        setSpecForm(prev => ({
            ...prev,
            logic_config: {
                ...prev.logic_config,
                triggers: (prev.logic_config?.triggers || []).filter((_, i) => i !== index)
            }
        }));
    };

    // 數量複製（來源視角）：當此規格填入數值 N 時，勾選的下游規格會被複製出 N 份
    const quantityTargetIds = useMemo(() => {
        const set = new Set<string>();
        ((specForm.logic_config?.triggers || []) as any[]).forEach((t) => {
            if (t.type === 'quantity') (t.targets || []).forEach((tar: any) => set.add(tar.id));
        });
        return set;
    }, [specForm.logic_config]);

    const toggleQuantityTarget = (targetId: string) => {
        setSpecForm(prev => {
            const triggers = [...(prev.logic_config?.triggers || [])] as any[];
            const qTriggers = triggers.filter(t => t.type === 'quantity');
            const otherTriggers = triggers.filter(t => t.type !== 'quantity');
            const selectedIds = qTriggers.flatMap(t => (t.targets || []).map((tar: any) => tar.id));
            const nextIds = selectedIds.includes(targetId)
                ? selectedIds.filter(id => id !== targetId)
                : [...selectedIds, targetId];
            const nextQTriggers = nextIds.map(id => ({ type: 'quantity', targets: [{ id }] }));
            return {
                ...prev,
                logic_config: { ...prev.logic_config, triggers: [...otherTriggers, ...nextQTriggers] } as any
            };
        });
    };

    // 拖移重排選項／標籤的順序（決定下拉選單、單位欄位的顯示順序）
    const handleOptionDragEnd = (event: DragEndEvent) => {
        const { active, over } = event;
        if (!over || active.id === over.id) return;
        const opts = specForm.options || [];
        const oldIndex = opts.findIndex((_, i) => String(i) === active.id);
        const newIndex = opts.findIndex((_, i) => String(i) === over.id);
        if (oldIndex < 0 || newIndex < 0) return;
        setSpecForm(prev => ({ ...prev, options: arrayMove(prev.options || [], oldIndex, newIndex) }));
    };

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="max-w-md max-h-[90vh] flex flex-col p-0" aria-describedby={undefined}>
                <DialogHeader className="p-6 pb-2">
                    <DialogTitle>{editingSpec ? '編輯規格定義' : '新增規格定義'}</DialogTitle>
                    <DialogDescription>
                        請在此定義規格屬性的名稱、輸入型態以及連動觸發規則。
                    </DialogDescription>
                </DialogHeader>

                <div className="flex-1 overflow-y-auto p-6 pt-2 space-y-4">
                    {/* 基本資訊 */}
                    <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-2">
                            <label className="text-sm font-medium">屬性名稱</label>
                            <Input
                                value={specForm.name}
                                onChange={(e) => setSpecForm(prev => ({ ...prev, name: e.target.value }))}
                                placeholder="如：長度、容量"
                            />
                        </div>
                        <div className="space-y-2">
                            <label className="text-sm font-medium">顯示排序</label>
                            <Input
                                type="number"
                                value={specForm.sort_order ?? 0}
                                onChange={(e) => setSpecForm(prev => ({ ...prev, sort_order: parseInt(e.target.value) || 0 }))}
                            />
                        </div>
                    </div>

                    <div className="space-y-2">
                        <label className="text-sm font-medium">輸入型態</label>
                        <select
                            className="flex h-9 w-full rounded-md border border-input bg-background px-3 py-1 text-sm"
                            value={specForm.type}
                            onChange={(e) => setSpecForm(prev => ({ ...prev, type: e.target.value as SpecDefinition['type'] }))}
                        >
                            <option value="heading">區段標題 (Heading)</option>
                            <option value="select">單選下拉 (Select)</option>
                            <option value="multiselect">多選 (Multi-select)</option>
                            <option value="text">文字輸入 (Text)</option>
                            <option value="boolean">是否支援 (Boolean)</option>
                            <option value="number_with_unit">數值輸入 (附單位)</option>
                            <option value="table">表格型規格 (Table)</option>
                        </select>
                    </div>

                    {/* 篩選器設定 */}
                    <div className="space-y-3 p-3 border rounded-md bg-purple-50/30">
                        <h4 className="text-sm font-bold text-purple-800">列表篩選器設定</h4>
                        <div className="flex items-center space-x-2">
                            <Checkbox
                                id="filter-enabled"
                                checked={specForm.configuration?.filter_config?.enabled ?? true}
                                onCheckedChange={(checked: any) => setSpecForm(prev => ({
                                    ...prev,
                                    configuration: { ...prev.configuration, filter_config: { ...((prev.configuration as any)?.filter_config || { display_mode: 'auto' } as any), enabled: !!checked } }
                                } as any))}
                            />
                            <label htmlFor="filter-enabled" className="text-sm">允許作為篩選條件</label>
                        </div>
                    </div>

                    {/* 數量複製設定（來源視角，合併進 triggers） */}
                    <div className="space-y-3 p-3 border rounded-md bg-blue-50/30 border-blue-100">
                        <h4 className="text-sm font-bold text-blue-800 border-b border-blue-100 pb-1">數量複製設定（來源視角）</h4>
                        <p className="text-[10px] text-muted-foreground leading-relaxed">
                            當此規格填入數值 N 時，下方勾選的下游規格會被自動複製出 N 份（依序號排列）。
                        </p>
                        <div className="p-1 border rounded bg-white max-h-56 overflow-y-auto space-y-1">
                            {quantitySourceOptions.length === 0 && (
                                <div className="py-4 text-center text-xs text-muted-foreground">暫無可複製的下游規格</div>
                            )}
                            {quantitySourceOptions.map(o => {
                                const isChecked = quantityTargetIds.has(o.id);
                                return (
                                    <div key={o.id} className={`flex items-center gap-2 p-1 rounded ${isChecked ? 'bg-blue-50 border border-blue-100' : 'hover:bg-slate-50'}`}>
                                        <Checkbox checked={isChecked} onCheckedChange={() => toggleQuantityTarget(o.id)} />
                                        <span className={`text-[11px] ${isChecked ? 'font-bold text-blue-700' : ''}`}>{o.name}</span>
                                        {o.group && <span className="text-[10px] text-muted-foreground ml-auto">{o.group}</span>}
                                    </div>
                                );
                            })}
                        </div>
                    </div>

                    {/* 表格欄位定義 */}
                    {specForm.type === 'table' && (
                        <div className="space-y-3 p-3 border rounded-md bg-blue-50/20">
                            <div className="flex justify-between items-center">
                                <h4 className="text-sm font-bold">表格欄位定義</h4>
                                <Button size="sm" variant="outline" className="h-6" onClick={() => {
                                    const columns = [...(specForm.configuration?.columns || [])];
                                    columns.push({ id: Math.random().toString(36).substr(2, 9), name: '', type: 'text' });
                                    setSpecForm(prev => ({ ...prev, configuration: { ...prev.configuration, columns } }));
                                }}>+ 新增</Button>
                            </div>
                            {(specForm.configuration?.columns || []).map((col: any, idx: number) => (
                                <div key={col.id} className="p-2 border rounded bg-white relative space-y-2">
                                    <Input className="h-7 text-xs" value={col.name} onChange={(e) => {
                                        const columns = [...(specForm.configuration?.columns || [])];
                                        columns[idx] = { ...columns[idx], name: e.target.value };
                                        setSpecForm(prev => ({ ...prev, configuration: { ...prev.configuration, columns } }));
                                    }} placeholder="欄位名" />
                                    <select className="h-7 w-full text-xs border rounded" value={col.type} onChange={(e) => {
                                        const columns = [...(specForm.configuration?.columns || [])];
                                        columns[idx] = { ...columns[idx], type: e.target.value as any };
                                        setSpecForm(prev => ({ ...prev, configuration: { ...prev.configuration, columns } }));
                                    }}>
                                        <option value="text">文字</option>
                                        <option value="link">連結規格</option>
                                        <option value="select">單選</option>
                                    </select>
                                    {col.type === 'link' && (
                                        <select className="h-7 w-full text-xs border rounded bg-blue-50" value={col.linkedSpecId || ''} onChange={(e) => {
                                            const columns = [...(specForm.configuration?.columns || [])];
                                            columns[idx] = { ...columns[idx], linkedSpecId: e.target.value };
                                            setSpecForm(prev => ({ ...prev, configuration: { ...prev.configuration, columns } }));
                                        }}>
                                            <option value="">選擇規格...</option>
                                            {allSpecs.filter(s => s.id !== editingSpec?.id).map(s => (
                                                <option key={s.id} value={s.id}>{s.name}</option>
                                            ))}
                                        </select>
                                    )}
                                </div>
                            ))}
                        </div>
                    )}

                    {/* 連動規則設定 */}
                    <div className="space-y-3 p-3 border rounded-md bg-muted/20">
                        <div className="flex justify-between items-center">
                            <h4 className="text-sm font-bold">連動觸發設定 (Triggers)</h4>
                            <Button variant="ghost" size="sm" className="h-6" onClick={addTrigger}>+ 新增</Button>
                        </div>
                        {(specForm.logic_config?.triggers || []).map((trigger: any, idx: number) => {
                            if (trigger.type === 'quantity') return null;
                            return (
                            <div key={idx} className="p-2 border rounded bg-background space-y-2 relative">
                                <Button variant="ghost" size="icon" className="h-5 w-5 absolute -top-1 -right-1" onClick={() => removeTrigger(idx)}><X className="h-3 w-3" /></Button>
                                <div className="flex gap-1">
                                    <select className="h-7 text-[10px] border rounded" value={trigger.operator || 'eq'} onChange={(e) => updateTrigger(idx, 'operator', e.target.value)}>
                                        <option value="eq">=</option>
                                        <option value="ne">≠</option>
                                    </select>
                                    <Input className="h-7 text-xs flex-1" list={`trigger-on-value-${idx}`} value={trigger.on_value} onChange={(e) => updateTrigger(idx, 'on_value', e.target.value)} placeholder="觸發值（選項值 / * / input＝自訂輸入）" />
                                    <datalist id={`trigger-on-value-${idx}`}>
                                        {(editingSpec?.options || []).map(opt => (
                                            <option key={opt} value={opt} />
                                        ))}
                                        <option value="input">input＝自訂輸入（其他）</option>
                                    </datalist>
                                </div>
                                <div className="p-1 border rounded bg-slate-50 max-h-56 overflow-y-auto space-y-1">
                                    <div className="relative">
                                        <Search className="absolute left-2 top-2 h-3 w-3 text-slate-400" />
                                        <Input aria-label="搜尋規格..."
                                            className="h-7 pl-6 text-[11px] mb-1"
                                            placeholder="搜尋規格..."
                                            value={targetSearch}
                                            onChange={(e) => setTargetSearch(e.target.value)}
                                        />
                                    </div>
                                    {allSpecs
                                        .filter(s => s.id !== editingSpec?.id && (!targetSearch || s.name.toLowerCase().includes(targetSearch.toLowerCase())))
                                        .map(s => {
                                        const targetObj = (trigger.targets || []).find((t: any) => t.id === s.id);
                                        const isChecked = !!targetObj;
                                        return (
                                            <div key={s.id} className={`flex items-center justify-between p-1 rounded ${isChecked ? 'bg-blue-50 border border-blue-100' : 'hover:bg-white'}`}>
                                                <div className="flex items-center gap-2">
                                                    <Checkbox checked={isChecked} onCheckedChange={() => updateTrigger(idx, 'target_toggle', null, s.id)} />
                                                    <span className={`text-[11px] ${isChecked ? 'font-bold text-blue-700' : ''}`}>{s.name}</span>
                                                </div>
                                                {isChecked && (
                                                    <label className="flex items-center gap-1 text-[10px] text-muted-foreground cursor-pointer hover:text-blue-600 bg-white px-1.5 py-0.5 rounded shadow-sm">
                                                        <input 
                                                            type="checkbox" 
                                                            className="rounded-sm"
                                                            checked={!!targetObj.is_quantity_detail} 
                                                            onChange={() => updateTrigger(idx, 'target_is_detail', null, s.id)} 
                                                        />
                                                        啟用數量分配器
                                                    </label>
                                                )}
                                            </div>
                                        );
                                    })}
                                </div>
                            </div>
                            );
                        })}
                    </div>

                    {/* 選項清單 */}
                    {(['select', 'multiselect', 'text', 'number_with_unit'].includes(specForm.type || '')) && (
                        <div className="space-y-2">
                            <label className="text-sm font-medium">選項/標籤定義</label>
                            <p className="text-[10px] text-muted-foreground -mt-1">拖移 <GripVertical className="inline h-3 w-3 text-muted-foreground/60" /> 可調整顯示順序</p>
                            <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleOptionDragEnd}>
                                <SortableContext
                                    items={(specForm.options || []).map((_, i) => String(i))}
                                    strategy={verticalListSortingStrategy}
                                >
                                    {(specForm.options || []).map((opt: string, i: number) => (
                                        <SortableOptionItem
                                            key={i}
                                            indexId={String(i)}
                                            value={opt}
                                            onChange={(v) => {
                                                const newOpts = [...(specForm.options || [])];
                                                newOpts[i] = v;
                                                setSpecForm(prev => ({ ...prev, options: newOpts }));
                                            }}
                                            onDelete={() => setSpecForm(prev => ({ ...prev, options: (prev.options || []).filter((_, idx) => idx !== i) }))}
                                        />
                                    ))}
                                </SortableContext>
                            </DndContext>
                            <Button variant="outline" size="sm" className="w-full" onClick={() => setSpecForm(prev => ({ ...prev, options: [...(prev.options || []), ''] }))}>+ 新增選項</Button>
                        </div>
                    )}
                </div>

                <DialogFooter className="p-4 border-t">
                    <Button variant="outline" onClick={() => onOpenChange(false)}>取消</Button>
                    <Button onClick={onSubmit} disabled={isPending}>儲存規格</Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}
