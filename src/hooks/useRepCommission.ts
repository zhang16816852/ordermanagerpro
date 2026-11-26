import { useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { useVariantWholesale } from '@/hooks/useVariantWholesale';

type RepCostMap = Record<string, number>;

/**
 * 業務佣金換算工具。
 * 佣金 = (售價 - 業務成本) × commission_rate / 100
 * 供業務身分在儀表板、訂單/銷貨單列表與詳情顯示利潤與佣金。
 */
export function useRepCommission() {
  const { user, isRep, commissionRate } = useAuth();

  const { data: costRows = [] } = useQuery({
    queryKey: ['rep-commission-costs', user?.id],
    queryFn: async () => {
      if (!user) return [];
      const { data, error } = await (supabase
        .from('rep_product_costs') as any)
        .select('product_id, variant_id, cost')
        .eq('rep_id', user.id);
      if (error) throw error;
      return (data || []) as { product_id: string; variant_id: string | null; cost: number }[];
    },
    enabled: isRep && !!user,
  });

  const costMap = useMemo<RepCostMap>(() => {
    const map: RepCostMap = {};
    for (const row of costRows) {
      map[`${row.product_id}|${row.variant_id ?? 'null'}`] = Number(row.cost) || 0;
    }
    return map;
  }, [costRows]);

  const { wholesaleMap } = useVariantWholesale();

  const rate = isRep ? (Number(commissionRate) || 0) / 100 : 0;

  /** 取得單品成本：業務成本 → 產品層級 → 進貨成本（變體批發價） */
  function getItemCost(productId: string, variantId?: string | null): number {
    if (!isRep) return 0;
    const exact = costMap[`${productId}|${variantId ?? 'null'}`];
    if (exact !== undefined) return exact;
    const productLevel = costMap[`${productId}|null`];
    if (productLevel !== undefined) return productLevel;
    const wholesale = wholesaleMap.get(`${productId}|${variantId ?? ''}`);
    return wholesale !== undefined ? wholesale : 0;
  }

  /** 計算單一明細的利潤與佣金（unitCost 為訂單上的成本快照，優先於 rep_product_costs） */
  function computeLine(item: {
    productId: string;
    variantId?: string | null;
    unitPrice: number;
    quantity: number;
    unitCost?: number;
    lineType?: string;
    isRepair?: boolean;
  }) {
    const lineType = item.lineType || 'sale';
    const isRepair = item.isRepair === true;
    const qty = Number(item.quantity) || 0;
    const unitPrice = Number(item.unitPrice) || 0;

    // 退貨 (return)、送修 (repair)：貢獻 0
    if (lineType === 'return') {
      return { unitCost: 0, unitProfit: 0, profit: 0, commission: 0 };
    }
    if (lineType === 'exchange' && isRepair) {
      return { unitCost: 0, unitProfit: 0, profit: 0, commission: 0 };
    }

    const snapshotCost = Number(item.unitCost) || 0;
    const unitCost = snapshotCost > 0 ? snapshotCost : getItemCost(item.productId, item.variantId);
    const costKnown = unitCost > 0;

    // 瑕疵 (defective)：成本已扣，只計退款（負收入），成本=0
    let revenue: number;
    let costAmount: number;
    if (lineType === 'defective') {
      revenue = -Math.abs(qty) * unitPrice;
      costAmount = 0;
    } else {
      revenue = qty * unitPrice;
      costAmount = costKnown ? qty * unitCost : 0;
    }

    const profit = revenue - costAmount;
    return {
      unitCost,
      unitProfit: costKnown ? unitPrice - unitCost : unitPrice,
      profit,
      commission: profit * rate,
    };
  }

  /** 計算整單（多明細）的利潤與佣金 */
  function computeOrder(items: {
    productId: string;
    variantId?: string | null;
    unitPrice: number;
    quantity: number;
    unitCost?: number;
    lineType?: string;
  }[]) {
    if (!isRep) return { totalProfit: 0, totalCommission: 0, lines: [] };
    const lines = items.map(computeLine);
    const totalProfit = lines.reduce((s, l) => s + l.profit, 0);
    const totalCommission = lines.reduce((s, l) => s + l.commission, 0);
    return { totalProfit, totalCommission, lines };
  }

  return { isRep, commissionRate: Number(commissionRate) || 0, getItemCost, computeLine, computeOrder };
}
