import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';
import { getErrorMessage } from '@/lib/errorMessages';

export interface RepairPartLink {
  id: string;
  repair_part_id: string;
  product_id: string;
  variant_id: string | null;
  spec_label: string | null;
  is_default: boolean;
  sort_order: number;
  product_name: string;
  product_code: string | null;
  variant_name: string | null;
  sku: string | null;
  unit_cost: number;
  stock: number;
}

export interface RepairPart {
  id: string;
  device_model_id: string | null;
  name: string;
  description: string | null;
  supplier_id: string | null;
  default_unit_cost: number;
  default_unit_price: number;
  is_active: boolean;
  sort_order: number;
  version: string | null;
  device_models?: { id: string; name: string }[];
  spec_values?: Record<string, any> | null;
  device_model?: { name: string } | null;
  links: RepairPartLink[];
}

export interface RepairPartLinkInput {
  id?: string | null;
  product_id: string;
  variant_id: string | null;
  spec_label: string | null;
  is_default: boolean;
}

export interface RepairPartInput {
  device_model_id: string | null;
  name: string;
  description: string | null;
  supplier_id: string | null;
  default_unit_cost: number;
  default_unit_price: number;
  is_active: boolean;
  sort_order: number;
  version: string | null;
  links: RepairPartLinkInput[];
}

const PARTS_QUERY_KEY = ['repair-parts-catalog'];

/** 零件顯示名：型號 + 零件名稱（多變體時補規格） */
export function partLabelOf(
  part: Pick<RepairPart, 'name' | 'device_model' | 'version'>,
  link?: { spec_label: string | null } | null,
) {
  const model = part.device_model?.name?.trim() || '';
  const name = part.version ? `${part.name} (${part.version})` : part.name;
  const spec = link?.spec_label?.trim() || '';
  return [model, name, spec].filter(Boolean).join(' ');
}

/** 解析零件要寫入維修單的庫存目標：優先預設連結，其次第一筆 */
export function resolveLinkOf(part: Pick<RepairPart, 'links'>) {
  if (part.links.length === 0) return null;
  return part.links.find(l => l.is_default) || part.links[0];
}

interface RawRepairPartLink {
  id: string;
  repair_part_id: string;
  product_id: string;
  variant_id: string | null;
  spec_label: string | null;
  is_default: boolean;
  sort_order: number | null;
  product_name: string | null;
  product_code: string | null;
  variant_name: string | null;
  sku: string | null;
  unit_cost: number | null;
  stock: number | null;
}

interface RawRepairPart {
  id: string;
  device_model_id: string | null;
  name: string;
  description: string | null;
  supplier_id: string | null;
  default_unit_cost: number | null;
  default_unit_price: number | null;
  is_active: boolean | null;
  sort_order: number | null;
  version: string | null;
  spec_values: Record<string, unknown> | null;
  device_model: { name: string } | null;
  device_models: { device_model: { id: string; name: string } }[] | null;
  links: RawRepairPartLink[] | null;
}

function mapPart(raw: RawRepairPart, stockMap: Map<string, number>, specMap?: Map<string, Record<string, unknown>>): RepairPart {
  const links: RepairPartLink[] = (raw.links || []).map((l: any) => {
    const unitCost = Number(l.unit_cost) || 0;
    return {
      id: l.id,
      repair_part_id: raw.id,
      product_id: l.product_id,
      variant_id: l.variant_id || null,
      spec_label: l.spec_label || null,
      is_default: !!l.is_default,
      sort_order: l.sort_order ?? 0,
      product_name: l.product_name || '未命名商品',
      product_code: l.product_code || null,
      variant_name: l.variant_name || null,
      sku: l.sku || null,
      unit_cost: unitCost,
      stock: Number(l.stock) || 0,
    };
  }).sort((a, b) => a.sort_order - b.sort_order);

  return {
    id: raw.id,
    device_model_id: raw.device_model_id || null,
    name: raw.name || '',
    description: raw.description || null,
    supplier_id: raw.supplier_id || null,
    default_unit_cost: Number(raw.default_unit_cost) || 0,
    default_unit_price: Number(raw.default_unit_price) || 0,
    is_active: raw.is_active !== false,
    sort_order: raw.sort_order ?? 0,
    version: raw.version || null,
    spec_values: raw.spec_values || null,
    device_model: raw.device_model || null,
    device_models: (raw.device_models || []).map((r: { device_model: { id: string; name: string } }) => r.device_model).filter(Boolean),
    links,
  };
}



export function useRepairParts() {
  const { data, isLoading, error } = useQuery({
    queryKey: PARTS_QUERY_KEY,
    queryFn: async () => {
      const { data: rpcData, error: rpcError } = await (supabase as any).rpc('list_repair_parts_with_stock');
      if (rpcError) throw rpcError;
      const rows = (rpcData || []) as RawRepairPart[];
      return rows.map(p => mapPart(p, new Map(), undefined)).sort((a, b) => a.sort_order - b.sort_order);
    },
  });

  return { parts: data || [], isLoading, error };
}

export interface RepairPartProductOption {
  product_id: string;
  variant_id: string | null;
  label: string;
  subLabel: string | null;
  product_name: string;
  variant_name: string | null;
  sku: string | null;
}

const PRODUCT_OPTIONS_QUERY_KEY = ['repair-part-product-options'];

/** 可綁定的維修零件商品／變體（供連結編輯器與批次建立共用） */
export function useRepairPartProductOptions() {
  const { data, isLoading } = useQuery({
    queryKey: PRODUCT_OPTIONS_QUERY_KEY,
    queryFn: async () => {
      const { data, error } = await (supabase as any)
        .from('products')
        .select('id, name, code, product_variants(id, name, sku, sort_order)')
        .eq('item_type', 'repair_part')
        .eq('is_hidden', false)
        .order('name');
      if (error) throw error;

      const options: RepairPartProductOption[] = [];
      (data || []).forEach((p: any) => {
        const variants = (p.product_variants || []) as any[];
        if (variants.length === 0) {
          options.push({
            product_id: p.id,
            variant_id: null,
            label: p.name,
            subLabel: p.code ? `料號 ${p.code}` : null,
            product_name: p.name,
            variant_name: null,
            sku: null,
          });
          return;
        }
        variants
          .slice()
          .sort((a, b) => (a.sort_order ?? 0) - (b.sort_order ?? 0))
          .forEach(v => {
            options.push({
              product_id: p.id,
              variant_id: v.id,
              label: `${p.name} — ${v.name}`,
              subLabel: v.sku || (p.code ? `料號 ${p.code}` : null),
              product_name: p.name,
              variant_name: v.name,
              sku: v.sku || null,
            });
          });
      });
      return options;
    },
  });
  return { options: data || [], isLoading };
}

export function useRepairPartMutations() {
  const queryClient = useQueryClient();

  const invalidate = () => {
    queryClient.invalidateQueries({ queryKey: PARTS_QUERY_KEY });
  };

  const saveLinks = async (partId: string, links: RepairPartLinkInput[], keepIds: string[]) => {
    const db = supabase as any;
    const payload = links.map(l => ({
      id: l.id || null,
      product_id: l.product_id,
      variant_id: l.variant_id || null,
      spec_label: l.spec_label || null,
      is_default: !!l.is_default,
    }));
    const { data, error } = await db.rpc('upsert_repair_part_links', { p_part_id: partId, p_links: payload });
    if (error) throw error;
    const result = data as { ok?: boolean; reason?: string } | null;
    if (result && result.ok === false) {
      throw new Error(result.reason || '連結儲存失敗');
    }
  };

  const createMutation = useMutation({
    mutationFn: async (input: RepairPartInput) => {
      const db = supabase as any;
      const { data, error } = await db
        .from('repair_parts')
        .insert({
          device_model_id: input.device_model_id || null,
          name: input.name.trim(),
          description: input.description || null,
          supplier_id: input.supplier_id || null,
          default_unit_cost: input.default_unit_cost,
          default_unit_price: input.default_unit_price,
          is_active: input.is_active,
          sort_order: input.sort_order,
          version: input.version || null,
        })
        .select('id')
        .single();
      if (error) throw error;

      await saveLinks(data.id, input.links, []);
      // 同步多型號 join table
      const modelIds = input.device_model_id ? [input.device_model_id] : [];
      if (modelIds.length > 0) {
        const rows = modelIds.map((mid: string) => ({ repair_part_id: data.id, device_model_id: mid }));
        await (db as any).from('repair_part_device_models').upsert(rows, { onConflict: 'repair_part_id,device_model_id' });
      }
      return data.id as string;
    },
    onSuccess: () => {
      invalidate();
      toast.success('零件已建立');
    },
    onError: (err: any) => toast.error('建立失敗：' + getErrorMessage(err)),
  });

  const updateMutation = useMutation({
    mutationFn: async ({ id, input, keepIds, deviceModelIds }: { id: string; input: RepairPartInput; keepIds: string[]; deviceModelIds?: string[] }) => {
      const db = supabase as any;
      const { error } = await db
        .from('repair_parts')
        .update({
          device_model_id: input.device_model_id || null,
          name: input.name.trim(),
          description: input.description || null,
          supplier_id: input.supplier_id || null,
          default_unit_cost: input.default_unit_cost,
          default_unit_price: input.default_unit_price,
          is_active: input.is_active,
          sort_order: input.sort_order,
          version: input.version || null,
        })
        .eq('id', id);
      if (error) throw error;

      await saveLinks(id, input.links, keepIds);
      // 同步多型號 join table
      await db.from('repair_part_device_models').delete().eq('repair_part_id', id);
      const modelIds = deviceModelIds && deviceModelIds.length > 0 ? deviceModelIds : (input.device_model_id ? [input.device_model_id] : []);
      if (modelIds.length > 0) {
        const rows = modelIds.map((mid: string) => ({ repair_part_id: id, device_model_id: mid }));
        await db.from('repair_part_device_models').upsert(rows, { onConflict: 'repair_part_id,device_model_id' });
      }
      return id;
    },
    onSuccess: () => {
      invalidate();
      toast.success('零件已更新');
    },
    onError: (err: any) => toast.error('更新失敗：' + getErrorMessage(err)),
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      const { data, error } = await (supabase as any).rpc('delete_repair_part_if_safe', { p_part_id: id });
      if (error) throw error;
      const result = data as { ok?: boolean; reason?: string; adopted_by?: Array<{ label?: string }> } | null;
      if (result && result.ok === false) {
        const err = new Error(result.reason || '刪除失敗') as any;
        const labels = (result.adopted_by || []).map((b: any) => b?.label).filter(Boolean).join('、');
        err.hint = labels ? `被引用：${labels}` : '';
        err.reason = result.reason;
        throw err;
      }
    },
    onSuccess: () => {
      invalidate();
      toast.success('零件已刪除');
    },
    onError: (err: any) => toast.error(err?.reason ? `刪除失敗：${err.reason}` : `刪除失敗：${getErrorMessage(err)}`, {
      description: err?.hint || undefined,
    }),
  });

  return { createMutation, updateMutation, deleteMutation };
}
