import { useState, useMemo, useCallback, useEffect, Fragment } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from '@/components/ui/table';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from '@/components/ui/select';
import { PageHeader } from '@/components/layout/PageHeader';
import { ArrowLeft, Search, ChevronRight, ChevronDown, Wallet, Percent, FileText, Store, CheckCircle2, Banknote, Undo2, CalendarClock } from 'lucide-react';
import { StorePicker } from '@/components/ui/StorePicker';
import { DateRangeFilter } from '@/components/ui/DateRangeFilter';
import type { DateRangeValue } from '@/components/ui/DateRangeFilter';
import { formatCurrency } from '@/lib/formatters';
import { Skeleton } from '@/components/ui/skeleton';
import { format } from 'date-fns';
import { cn } from '@/lib/utils';
import { useCommissionPayout } from '@/hooks/useCommissionPayout';
import { useVariantWholesale } from '@/hooks/useVariantWholesale';
import { EntryDialog } from '@/pages/admin/accounting/components/EntryDialog';
import { Account, AccountingCategory } from '@/pages/admin/accounting/types';

type SalesNoteItem = {
  quantity: number;
  order_item: {
    product_id: string;
    variant_id: string | null;
    unit_price: number;
    unit_cost: number;
    line_type: string | null;
    is_repair: boolean | null;
    product: { name: string; code: string | null } | null;
    product_variant: { name: string | null } | null;
  } | null;
};

type SalesNoteRecord = {
  id: string;
  code: string | null;
  store_id: string;
  status: string;
  payment_status: string;
  shipped_at: string | null;
  created_at: string;
  shipping_fee: number | null;
  shipping_cost: number | null;
  store: { name: string; code: string | null } | null;
  sales_note_items: SalesNoteItem[];
};

type PaymentEntry = {
  id: string;
  reference_id: string;
  transaction_date: string;
  paid_amount: number;
  account: { name: string } | null;
};

type PayoutRecord = {
  id: string;
  rep_id: string;
  sales_note_id: string;
  paid_date: string;
  amount: number;
};

export default function RepCommissionPage() {
  const { userId } = useParams<{ userId: string }>();
  const navigate = useNavigate();
  const [search, setSearch] = useState('');
  const [storeFilter, setStoreFilter] = useState<string[]>([]);

  // 店家清單（供篩選用）
  const { data: stores = [] } = useQuery<{ id: string; name: string; code: string }[]>({
    queryKey: ['admin-rep-commission-stores'],
    queryFn: async () => {
      const { data, error } = await (supabase as any)
        .from('stores')
        .select('id, name, code')
        .order('name');
      if (error) throw error;
      return data || [];
    },
  });
  const [statusFilter, setStatusFilter] = useState<'all' | 'paid' | 'unpaid'>('all');
  const [payoutStatusFilter, setPayoutStatusFilter] = useState<'all' | 'paid' | 'unpaid'>('all');
  const [shippedDateFrom, setShippedDateFrom] = useState('');
  const [shippedDateTo, setShippedDateTo] = useState('');
  const [payoutDateFrom, setPayoutDateFrom] = useState('');
  const [payoutDateTo, setPayoutDateTo] = useState('');

  // DateRangeFilter 用的 Date 物件
  const shippedDateRange: DateRangeValue = {
    from: shippedDateFrom ? new Date(shippedDateFrom) : undefined,
    to: shippedDateTo ? new Date(shippedDateTo) : undefined,
  };
  const payoutDateRange: DateRangeValue = {
    from: payoutDateFrom ? new Date(payoutDateFrom) : undefined,
    to: payoutDateTo ? new Date(payoutDateTo) : undefined,
  };
  const [expandedNotes, setExpandedNotes] = useState<Set<string>>(new Set());
  const [selectedNoteIds, setSelectedNoteIds] = useState<Set<string>>(new Set());
  const [payoutDialogOpen, setPayoutDialogOpen] = useState(false);
  const [payoutTargetId, setPayoutTargetId] = useState<string | null>(null);
  const [bulkDialogOpen, setBulkDialogOpen] = useState(false);

  const { registerPayout, revokePayout, bulkRegisterPayout } = useCommissionPayout();

  // 業務資料
  const { data: repRole } = useQuery({
    queryKey: ['admin-rep-detail', userId],
    queryFn: async () => {
      const { data, error } = await (supabase
        .from('user_roles') as any)
        .select('user_id, commission_rate')
        .eq('user_id', userId)
        .eq('role', 'rep')
        .single();
      if (error) throw error;
      return data as { user_id: string; commission_rate: number };
    },
    enabled: !!userId,
  });

  const { data: repProfile } = useQuery({
    queryKey: ['admin-rep-profile-detail', userId],
    queryFn: async () => {
      const { data, error } = await (supabase
        .from('profiles') as any)
        .select('id, email, full_name')
        .eq('id', userId)
        .single();
      if (error) throw error;
      return data as { id: string; email: string; full_name: string | null };
    },
    enabled: !!userId,
  });

  // 業務成本
  const { data: repCosts = [] } = useQuery<{ product_id: string; variant_id: string | null; cost: number }[]>({
    queryKey: ['admin-rep-costs-detail', userId],
    queryFn: async () => {
      const { data, error } = await (supabase
        .from('rep_product_costs') as any)
        .select('product_id, variant_id, cost')
        .eq('rep_id', userId!);
      if (error) throw error;
      return data || [];
    },
    enabled: !!userId,
  });

  const costLookup = useMemo(() => {
    const map = new Map<string, number>();
    for (const row of repCosts) {
      map.set(`${row.product_id}|${row.variant_id ?? 'null'}`, Number(row.cost) || 0);
    }
    return map;
  }, [repCosts]);

  const { wholesaleMap } = useVariantWholesale();

  const getCost = useCallback((productId: string, variantId: string | null): number | null => {
    const exact = costLookup.get(`${productId}|${variantId ?? 'null'}`);
    if (exact !== undefined && exact > 0) return exact;
    const productLevel = costLookup.get(`${productId}|null`);
    if (productLevel !== undefined && productLevel > 0) return productLevel;
    const wholesale = wholesaleMap.get(`${productId}|${variantId ?? ''}`);
    if (wholesale !== undefined && wholesale > 0) return wholesale;
    return null;
  }, [costLookup, wholesaleMap]);

  // 名下店家
  const { data: repAssignments = [] } = useQuery<{ store_id: string }[]>({
    queryKey: ['admin-rep-assignments-detail', userId],
    queryFn: async () => {
      const { data, error } = await (supabase
        .from('rep_store_assignments') as any)
        .select('store_id')
        .eq('rep_id', userId!);
      if (error) throw error;
      return data || [];
    },
    enabled: !!userId,
  });

  const assignedStoreIds = useMemo(() => repAssignments.map(a => a.store_id), [repAssignments]);

  // 銷貨單（含品項明細）
  const { data: salesNotes = [], isLoading: notesLoading } = useQuery<SalesNoteRecord[]>({
    queryKey: ['admin-rep-commission-notes', userId, assignedStoreIds.join(',')],
    queryFn: async () => {
      if (assignedStoreIds.length === 0) return [];
      const { data, error } = await (supabase
        .from('sales_notes') as any)
        .select(`
          id, code, store_id, status, payment_status, shipped_at, created_at, shipping_fee, shipping_cost,
          store:stores(name, code),
          sales_note_items(
            quantity,
            order_item:order_items(
              product_id, variant_id, unit_price, unit_cost, line_type, is_repair,
              product:products(name, code),
              product_variant:product_variants(name)
            )
          )
        `)
        .in('store_id', assignedStoreIds)
        .in('status', ['shipped', 'received'])
        .order('shipped_at', { ascending: false, nullsFirst: false })
        .order('sort_order', { foreignTable: 'sales_note_items', ascending: true });
      if (error) throw error;
      return data || [];
    },
    enabled: !!userId && assignedStoreIds.length > 0,
  });

  const salesNoteIds = useMemo(() => salesNotes.map(sn => sn.id), [salesNotes]);

  // 登記收款時間（連動會計模組 accounting_entries）
  const { data: paymentEntries = [] } = useQuery<PaymentEntry[]>({
    queryKey: ['admin-rep-commission-payments', userId, salesNoteIds.join(',')],
    queryFn: async () => {
      if (salesNoteIds.length === 0) return [];
      const { data, error } = await (supabase
        .from('accounting_entries') as any)
        .select(`
          id, reference_id, transaction_date, paid_amount,
          account:accounts(name)
        `)
        .eq('reference_type', 'sales_note')
        .eq('type', 'income')
        .in('reference_id', salesNoteIds)
        .gt('paid_amount', 0);
      if (error) throw error;
      return (data || []) as PaymentEntry[];
    },
    enabled: salesNoteIds.length > 0,
  });

  const paymentDateMap = useMemo(() => {
    const map = new Map<string, PaymentEntry>();
    for (const e of paymentEntries) {
      const existing = map.get(e.reference_id);
      if (!existing || new Date(e.transaction_date) > new Date(existing.transaction_date)) {
        map.set(e.reference_id, e);
      }
    }
    return map;
  }, [paymentEntries]);

  // 分潤發放登記
  const { data: payouts = [] } = useQuery<PayoutRecord[]>({
    queryKey: ['admin-rep-commission-payouts', userId],
    queryFn: async () => {
      const { data, error } = await (supabase
        .from('rep_commission_payouts') as any)
        .select('id, rep_id, sales_note_id, paid_date, amount')
        .eq('rep_id', userId!)
        .eq('kind', 'payout')
        .order('paid_date', { ascending: false });
      if (error) throw error;
      return (data || []) as PayoutRecord[];
    },
    enabled: !!userId,
  });

  // 佣金差額調整（成本回溯後產生）
  const { data: adjustments = [] } = useQuery<Array<{
    id: string;
    rep_id: string;
    sales_note_id: string;
    amount: number;
    paid_date: string | null;
    note: string | null;
    kind: string;
    collection_status: string | null;
  }>>({
    queryKey: ['admin-rep-commission-adjustments', userId],
    queryFn: async () => {
      const { data, error } = await (supabase
        .from('rep_commission_payouts') as any)
        .select('id, rep_id, sales_note_id, amount, paid_date, note, kind, collection_status')
        .eq('rep_id', userId!)
        .eq('kind', 'adjustment')
        .order('created_at', { ascending: false });
      if (error) throw error;
      return (data || []) as any[];
    },
    enabled: !!userId,
  });

  const payoutMap = useMemo(() => {
    const map = new Map<string, PayoutRecord>();
    for (const p of payouts) map.set(p.sales_note_id, p);
    return map;
  }, [payouts]);

  // 會計帳戶 / 分類（供發放 Dialog 與批次發放使用）
  const { data: accounts = [] } = useQuery<Account[]>({
    queryKey: ['admin-rep-commission-accounts'],
    queryFn: async () => {
      const { data, error } = await (supabase as any)
        .from('accounts')
        .select('id, name, currency, balance')
        .order('name');
      if (error) throw error;
      return data || [];
    },
  });

  const { data: categories = [] } = useQuery<AccountingCategory[]>({
    queryKey: ['admin-rep-commission-categories'],
    queryFn: async () => {
      const { data, error } = await (supabase as any)
        .from('accounting_categories')
        .select('id, name, type, description, is_active')
        .order('name');
      if (error) throw error;
      return data || [];
    },
  });

  const payoutCategoryId = useMemo(() => {
    return categories.find(c => c.type === 'expense' && c.name.includes('分潤'))?.id
      || categories.find(c => c.type === 'expense')?.id
      || '';
  }, [categories]);

  // 篩選
  const filteredNotes = useMemo(() => {
    const q = search.toLowerCase();
    return salesNotes
      .filter(sn => {
      if (storeFilter.length > 0 && !storeFilter.includes(sn.store_id)) return false;
      if (statusFilter === 'paid' && sn.payment_status !== 'paid') return false;
      if (statusFilter === 'unpaid' && sn.payment_status !== 'unpaid') return false;
      const payout = payoutMap.get(sn.id);
      if (payoutStatusFilter === 'paid' && !payout) return false;
      if (payoutStatusFilter === 'unpaid' && payout) return false;
      // 出貨日期篩選（取代收款登記日期，避免未收款的銷貨單被排除）
      if (shippedDateFrom) {
        if (!sn.shipped_at || sn.shipped_at < shippedDateFrom) return false;
      }
      if (shippedDateTo) {
        if (!sn.shipped_at || sn.shipped_at > shippedDateTo + 'T23:59:59') return false;
      }
      if (payoutDateFrom) {
        if (!payout || payout.paid_date < payoutDateFrom) return false;
      }
      if (payoutDateTo) {
        if (!payout || payout.paid_date > payoutDateTo) return false;
      }
      if (q) {
        const code = (sn.code || sn.id).toLowerCase();
        const storeName = (sn.store?.name || '').toLowerCase();
        if (!code.includes(q) && !storeName.includes(q)) return false;
      }
      return true;
    })
    .sort((a, b) => {
      // 已選取的排前面
      const aSelected = selectedNoteIds.has(a.id) ? 0 : 1;
      const bSelected = selectedNoteIds.has(b.id) ? 0 : 1;
      if (aSelected !== bSelected) return aSelected - bSelected;
      // 然後按出貨日期新到舊
      const da = a.shipped_at ? new Date(a.shipped_at).getTime() : 0;
      const db = b.shipped_at ? new Date(b.shipped_at).getTime() : 0;
      return db - da;
    });
  }, [salesNotes, search, storeFilter, statusFilter, payoutStatusFilter, shippedDateFrom, shippedDateTo, payoutDateFrom, payoutDateTo, paymentDateMap, payoutMap, selectedNoteIds]);

  // 計算每筆銷貨單的利潤/佣金
  const noteStats = useMemo(() => {
    return filteredNotes.map(sn => {
      let totalSales = 0;
      let totalProfit = 0;
      let totalCommission = 0;
      const lineProfits: number[] = [];
      for (const item of sn.sales_note_items || []) {
        const oi = item.order_item;
        if (!oi) continue;
        const snapshotCost = Number((oi as any).unit_cost) || 0;
        const resolvedCost = snapshotCost > 0 ? snapshotCost : getCost(oi.product_id, oi.variant_id ?? null);
        const costKnown = resolvedCost !== null;
        const cost = costKnown ? (resolvedCost as number) : 0;
        const lineType = (oi as any).line_type || 'sale';
        const isRepair = (oi as any).is_repair === true;
        const qty = Number(item.quantity) || 0;
        const unitPrice = Number(oi.unit_price) || 0;

        if (lineType === 'exchange' && isRepair) continue;

        let revenue: number;
        let costAmount: number;
        if (lineType === 'defective') {
          revenue = -Math.abs(qty) * unitPrice;
          costAmount = 0;
        } else {
          revenue = qty * unitPrice;
          costAmount = costKnown ? qty * cost : 0;
        }

        const lineSales = unitPrice * Math.abs(qty) * (lineType === 'defective' || lineType === 'return' ? -1 : 1);
        const lineProfit = (lineType !== 'defective' && !costKnown) ? 0 : revenue - costAmount;
        totalSales += lineSales;
        // 利潤含負數（負毛利會抵銷正利潤）
        totalProfit += lineProfit;
        // 佣金按淨利潤計算（負利潤按比例拆分，而非每項獨立取 max(0,...)）
        // 暫存每項利潤，迴圈結束後統一計算
        lineProfits.push(lineProfit);
      }
      // 佣金 = 淨利潤 × 佣金比例（允許負值，負利潤會產生負佣金）
      const netProfit = lineProfits.reduce((s, v) => s + v, 0);
      // 運費納入利潤
      const shippingFee = Number(sn.shipping_fee) || 0;
      const shippingCost = Number(sn.shipping_cost) || 0;
      totalSales += shippingFee;
      totalProfit += shippingFee - shippingCost;
      // 佣金按總利潤（含運費）計算
      totalCommission = (netProfit + shippingFee - shippingCost) * ((repRole?.commission_rate || 0) / 100);
      return {
        ...sn,
        totalSales,
        totalProfit,
        totalCommission,
        paymentEntry: paymentDateMap.get(sn.id) || null,
        payout: payoutMap.get(sn.id) || null,
      };
    });
  }, [filteredNotes, repRole, getCost, paymentDateMap, payoutMap]);

  // 彙總（已發放 / 待發放）
  const summary = useMemo(() => {
    const totalSales = noteStats.reduce((s, n) => s + n.totalSales, 0);
    const totalProfit = noteStats.reduce((s, n) => s + n.totalProfit, 0);
    const totalCommission = noteStats.reduce((s, n) => s + n.totalCommission, 0);
    const totalPaid = noteStats.reduce((s, n) => s + (n.payout ? (Number(n.payout.amount) || 0) : 0), 0);
    const paidCount = noteStats.filter(n => n.payout).length;
    const payableCount = noteStats.filter(n => n.totalCommission > 0 && !n.payout).length;
    return {
      totalSales,
      totalProfit,
      totalCommission,
      noteCount: noteStats.length,
      totalPaid,
      pendingCommission: totalCommission - totalPaid,
      paidCount,
      payableCount,
    };
  }, [noteStats]);

  const commissionRate = repRole?.commission_rate ?? 0;

  const payoutTargetSn = payoutTargetId
    ? noteStats.find(sn => sn.id === payoutTargetId) || null
    : null;

  const payableNoteIds = useMemo(
    () => noteStats.filter(n => selectedNoteIds.has(n.id) && !n.payout).map(n => n.id),
    [noteStats, selectedNoteIds],
  );

  if (!userId) return null;

  return (
    <div className="space-y-6 pb-10">
      <PageHeader
        title="業務佣金明細"
        subtitle={`${repProfile?.full_name || '—'}（${repProfile?.email || ''}）`}
        icon={<Wallet className="h-5 w-5 text-amber-500" />}
        actions={
          <Button variant="ghost" size="sm" onClick={() => navigate('/admin/reps')}>
            <ArrowLeft className="h-4 w-4 mr-1" /> 返回
          </Button>
        }
      />

      {/* 統計卡片 */}
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-5">
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center gap-2 text-sm text-muted-foreground mb-1">
              <Percent className="h-4 w-4" /> 佣金比例
            </div>
            <div className="text-2xl font-bold">{commissionRate}%</div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center gap-2 text-sm text-muted-foreground mb-1">
              <FileText className="h-4 w-4" /> 銷貨單數
            </div>
            <div className="text-2xl font-bold">{summary.noteCount}</div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center gap-2 text-sm text-muted-foreground mb-1">
              <Store className="h-4 w-4" /> 名下店家
            </div>
            <div className="text-2xl font-bold">{assignedStoreIds.length}</div>
          </CardContent>
        </Card>
        <Card className="border-emerald-200 bg-emerald-50/50 dark:border-emerald-800 dark:bg-emerald-950/30">
          <CardContent className="pt-6">
            <div className="flex items-center gap-2 text-sm text-emerald-700 dark:text-emerald-400 mb-1">
              <CheckCircle2 className="h-4 w-4" /> 已發放分潤
            </div>
            <div className="text-2xl font-bold text-emerald-700 dark:text-emerald-400">{formatCurrency(summary.totalPaid)}</div>
            <div className="text-xs text-emerald-600/70 dark:text-emerald-400/70 mt-0.5">
              {summary.paidCount} 單已發放
            </div>
          </CardContent>
        </Card>
        <Card className="border-amber-200 bg-amber-50/50 dark:border-amber-800 dark:bg-amber-950/30">
          <CardContent className="pt-6">
            <div className="flex items-center gap-2 text-sm text-amber-700 dark:text-amber-400 mb-1">
              <Wallet className="h-4 w-4" /> 待發放分潤
            </div>
            <div className="text-2xl font-bold text-amber-700 dark:text-amber-400">{formatCurrency(summary.pendingCommission)}</div>
            <div className="text-xs text-amber-600/70 dark:text-amber-400/70 mt-0.5">
              {summary.payableCount} 單待發放
            </div>
          </CardContent>
        </Card>
      </div>

      {/* 銷貨單列表 */}
      <Card>
        <CardHeader className="flex flex-col gap-3">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <CardTitle>銷貨單明細</CardTitle>
            <div className="flex items-center gap-2 flex-wrap">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setBulkDialogOpen(true)}
                disabled={payableNoteIds.length === 0}
              >
                <Banknote className="h-4 w-4 mr-1" />
                批次登記發放（{payableNoteIds.length} 筆）
              </Button>
            </div>
          </div>
          <div className="flex flex-col lg:flex-row lg:items-center gap-2 flex-wrap">
            <Tabs value={statusFilter} onValueChange={(v) => setStatusFilter(v as any)}>
              <TabsList>
                <TabsTrigger value="all">收款全部</TabsTrigger>
                <TabsTrigger value="unpaid">未收款</TabsTrigger>
                <TabsTrigger value="paid">已收款</TabsTrigger>
              </TabsList>
            </Tabs>
            <Select value={payoutStatusFilter} onValueChange={(v) => setPayoutStatusFilter(v as any)}>
              <SelectTrigger className="w-32 h-9">
                <SelectValue placeholder="發放狀態" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">發放全部</SelectItem>
                <SelectItem value="unpaid">未發放</SelectItem>
                <SelectItem value="paid">已發放</SelectItem>
              </SelectContent>
            </Select>
            <div className="flex items-center gap-1.5">
              <CalendarClock className="h-4 w-4 text-muted-foreground shrink-0" />
              <DateRangeFilter
                value={shippedDateRange}
                onChange={(v) => {
                  setShippedDateFrom(v.from ? format(v.from, 'yyyy-MM-dd') : '');
                  setShippedDateTo(v.to ? format(v.to, 'yyyy-MM-dd') : '');
                }}
                placeholder="出貨日期"
              />
              <span className="text-muted-foreground text-xs">出貨日期</span>
            </div>
            <div className="flex items-center gap-1.5">
              <Banknote className="h-4 w-4 text-muted-foreground shrink-0" />
              <DateRangeFilter
                value={payoutDateRange}
                onChange={(v) => {
                  setPayoutDateFrom(v.from ? format(v.from, 'yyyy-MM-dd') : '');
                  setPayoutDateTo(v.to ? format(v.to, 'yyyy-MM-dd') : '');
                }}
                placeholder="發放日期"
              />
              <span className="text-muted-foreground text-xs">發放</span>
            </div>
            <div className="relative w-full lg:w-56">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                placeholder="搜尋單號"
                className="pl-10 h-9"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>
            <StorePicker
              stores={stores.filter(s => assignedStoreIds.includes(s.id)).map(s => ({ id: s.id, name: s.name, code: s.code }))}
              value={storeFilter}
              onChange={(v) => setStoreFilter(Array.isArray(v) ? v : v ? [v] : [])}
              multiple
              placeholder="選擇店鋪..."
              searchPlaceholder="搜尋店鋪名稱..."
            />
          </div>
        </CardHeader>
        <CardContent>
          {notesLoading ? (
            <div className="space-y-3">
              {[1, 2, 3].map(i => <Skeleton key={i} className="h-12 w-full" />)}
            </div>
          ) : filteredNotes.length === 0 ? (
            <p className="text-center text-muted-foreground py-8">無銷貨單</p>
          ) : (
            <div className="overflow-auto border rounded-md">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="w-8">
                      <input
                        type="checkbox"
                        className="h-4 w-4"
                        checked={noteStats.filter(n => !payoutMap.get(n.id)).length > 0 && noteStats.filter(n => !payoutMap.get(n.id)).every(n => selectedNoteIds.has(n.id))}
                        onChange={(e) => {
                          if (e.target.checked) {
                            setSelectedNoteIds(new Set(filteredNotes.filter(n => !payoutMap.get(n.id)).map(n => n.id)));
                          } else {
                            setSelectedNoteIds(new Set());
                          }
                        }}
                      />
                    </TableHead>
                    <TableHead>銷貨單號</TableHead>
                    <TableHead>店鋪</TableHead>
                    <TableHead>收款</TableHead>
                    <TableHead>出貨日期</TableHead>
                    <TableHead>登記收款時間</TableHead>
                    <TableHead>分潤發放</TableHead>
                    <TableHead className="text-right">銷售額</TableHead>
                    <TableHead className="text-right">利潤</TableHead>
                    <TableHead className="text-right">佣金</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {noteStats.map((sn) => {
                    const isExpanded = expandedNotes.has(sn.id);
                    return (
                      <Fragment key={sn.id}>
                        <TableRow
                          className="cursor-pointer hover:bg-muted/50"
                          onClick={() => {
                            const next = new Set(expandedNotes);
                            if (next.has(sn.id)) next.delete(sn.id); else next.add(sn.id);
                            setExpandedNotes(next);
                          }}
                        >
                          <TableCell onClick={(e) => e.stopPropagation()} className="w-8">
                            <input
                              type="checkbox"
                              className="h-4 w-4"
                              disabled={!!payoutMap.get(sn.id)}
                              checked={selectedNoteIds.has(sn.id)}
                              onChange={(e) => {
                                setSelectedNoteIds(prev => {
                                  const next = new Set(prev);
                                  if (e.target.checked) next.add(sn.id);
                                  else next.delete(sn.id);
                                  return next;
                                });
                              }}
                            />
                          </TableCell>
                          <TableCell>
                            {isExpanded ? <ChevronDown className="h-4 w-4 text-muted-foreground" /> : <ChevronRight className="h-4 w-4 text-muted-foreground" />}
                          </TableCell>
                          <TableCell className="font-medium">{sn.code || sn.id.slice(0, 8)}</TableCell>
                          <TableCell>{sn.store?.name || '—'}</TableCell>
                          <TableCell>
                            <Badge variant={sn.payment_status === 'paid' ? 'default' : 'secondary'}>
                              {sn.payment_status === 'paid' ? '已收款' : '未收款'}
                            </Badge>
                          </TableCell>
                          <TableCell className="text-sm text-muted-foreground">
                            {sn.shipped_at ? new Date(sn.shipped_at).toLocaleDateString('zh-TW') : '—'}
                          </TableCell>
                          <TableCell className="text-sm">
                            {sn.paymentEntry ? (
                              <div>
                                <div className="flex items-center gap-1">
                                  <CalendarClock className="h-3.5 w-3.5 text-muted-foreground" />
                                  {new Date(sn.paymentEntry.transaction_date).toLocaleDateString('zh-TW')}
                                </div>
                                <div className="text-xs text-muted-foreground">
                                  {sn.paymentEntry.account?.name || '—'} {formatCurrency(sn.paymentEntry.paid_amount)}
                                </div>
                              </div>
                            ) : (
                              <span className="text-muted-foreground text-xs">未登記收款</span>
                            )}
                          </TableCell>
                          <TableCell>
                            {sn.payout ? (
                              <div className="flex items-center gap-2">
                                <Badge variant="outline" className="border-emerald-500 text-emerald-600">
                                  已發放 {new Date(sn.payout.paid_date).toLocaleDateString('zh-TW')}
                                </Badge>
                                <Button
                                  variant="ghost"
                                  size="icon"
                                  className="h-6 w-6"
                                  title="撤銷發放（回衝帳戶）"
                                  onClick={(e) => { e.stopPropagation(); revokePayout.mutate(sn.payout!.id); }}
                                >
                                  <Undo2 className="h-3.5 w-3.5 text-muted-foreground" />
                                </Button>
                              </div>
                            ) : (
                              <Button
                                variant="outline"
                                size="sm"
                                className="h-7"
                                disabled={sn.totalCommission <= 0}
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setPayoutTargetId(sn.id);
                                  setPayoutDialogOpen(true);
                                }}
                              >
                                <Banknote className="h-3.5 w-3.5 mr-1" /> 登記發放
                              </Button>
                            )}
                          </TableCell>
                          <TableCell className="text-right">{formatCurrency(sn.totalSales)}</TableCell>
                          <TableCell className="text-right">
                            <span className={sn.totalProfit < 0 ? 'text-destructive' : sn.totalProfit === 0 ? 'text-amber-600' : 'text-emerald-600'}>
                              {formatCurrency(sn.totalProfit)}
                            </span>
                            {((Number(sn.shipping_fee) || 0) > 0 || (Number(sn.shipping_cost) || 0) > 0) && (
                              <div className="text-[9px] text-muted-foreground">
                                運費 ${Number(sn.shipping_fee) || 0} / 成本 ${Number(sn.shipping_cost) || 0}
                              </div>
                            )}
                          </TableCell>
                          <TableCell className="text-right font-medium">
                            <span className={sn.totalCommission < 0 ? 'text-destructive' : sn.totalCommission === 0 ? 'text-amber-600' : ''}>
                              {formatCurrency(sn.totalCommission)}
                            </span>
                          </TableCell>
                        </TableRow>
                        {isExpanded && sn.sales_note_items?.map((item, idx) => {
                          const oi = item.order_item;
                          if (!oi) return null;
                          const lineType = (oi as any).line_type || 'sale';
                          const isRepair = (oi as any).is_repair === true;
                          const qty = Number(item.quantity) || 0;
                          const unitPrice = Number(oi.unit_price) || 0;

                          if (lineType === 'exchange' && isRepair) {
                            return null; // 送修不顯示
                          }

                          const snapshotCost = Number(oi.unit_cost) || 0;
                          const resolvedCost = snapshotCost > 0 ? snapshotCost : getCost(oi.product_id, oi.variant_id ?? null);
                          const costKnown = resolvedCost !== null;
                          const cost = costKnown ? (resolvedCost as number) : 0;

                          let revenue: number;
                          let costAmount: number;
                          if (lineType === 'defective') {
                            revenue = -Math.abs(qty) * unitPrice;
                            costAmount = 0;
                          } else {
                            revenue = qty * unitPrice;
                            costAmount = costKnown ? qty * cost : 0;
                          }

                          const lineSales = unitPrice * Math.abs(qty) * (lineType === 'defective' || lineType === 'return' ? -1 : 1);
                          const lineProfit = (lineType !== 'defective' && !costKnown) ? 0 : revenue - costAmount;
                          const lineCommission = lineProfit * (commissionRate / 100);
                          return (
                            <TableRow key={`${sn.id}-item-${idx}`} className="bg-muted/20">
                              <TableCell />
                              <TableCell className="pl-8">
                                <div className="text-sm">
                                  {oi.product_variant?.name || oi.product?.name || '—'}
                                </div>
                                {oi.product?.code && (
                                  <div className="text-xs text-muted-foreground">{oi.product.code}</div>
                                )}
                              </TableCell>
                              <TableCell colSpan={5} className="text-xs text-muted-foreground">
                                數量 ×{qty} ・ 單價 {formatCurrency(unitPrice)} ・ 成本 {costKnown ? formatCurrency(cost) : '成本未知'}
                              </TableCell>
                              <TableCell className="text-right text-sm">{formatCurrency(lineSales)}</TableCell>
                              <TableCell className="text-right text-sm">
                                <span className={lineProfit >= 0 ? 'text-emerald-600' : 'text-destructive'}>
                                  {formatCurrency(lineProfit)}
                                </span>
                              </TableCell>
                              <TableCell className="text-right text-sm font-medium">
                                <span className={lineCommission < 0 ? 'text-destructive' : lineCommission === 0 ? 'text-amber-600' : ''}>
                                  {formatCurrency(lineCommission)}
                                </span>
                              </TableCell>
                            </TableRow>
                          );
                        })}
                        {/* 運費虛擬行 */}
                        {((Number(sn.shipping_fee) || 0) > 0 || (Number(sn.shipping_cost) || 0) > 0) && (
                          <TableRow className="bg-blue-50/30">
                            <TableCell />
                            <TableCell className="pl-8">
                              <div className="text-sm font-medium text-blue-700">運費</div>
                              <div className="text-xs text-muted-foreground">物流費用</div>
                            </TableCell>
                            <TableCell colSpan={5} className="text-xs text-muted-foreground">
                              運費 ${Number(sn.shipping_fee) || 0} / 成本 ${Number(sn.shipping_cost) || 0}
                            </TableCell>
                            <TableCell className="text-right text-sm">{formatCurrency(Number(sn.shipping_fee) || 0)}</TableCell>
                            <TableCell className="text-right text-sm">
                              <span className={(Number(sn.shipping_fee) || 0) - (Number(sn.shipping_cost) || 0) < 0 ? 'text-destructive' : (Number(sn.shipping_fee) || 0) - (Number(sn.shipping_cost) || 0) === 0 ? 'text-amber-600' : 'text-emerald-600'}>
                                {formatCurrency((Number(sn.shipping_fee) || 0) - (Number(sn.shipping_cost) || 0))}
                              </span>
                            </TableCell>
                            <TableCell className="text-right text-sm font-medium">
                              <span className={(Number(sn.shipping_fee) || 0) - (Number(sn.shipping_cost) || 0) < 0 ? 'text-destructive' : (Number(sn.shipping_fee) || 0) - (Number(sn.shipping_cost) || 0) === 0 ? 'text-amber-600' : ''}>
                                {formatCurrency(((Number(sn.shipping_fee) || 0) - (Number(sn.shipping_cost) || 0)) * (commissionRate / 100))}
                              </span>
                            </TableCell>
                          </TableRow>
                        )}
                      </Fragment>
                    );
                  })}
                  {/* 彙總列 */}
                  <TableRow className="bg-muted/30 font-medium">
                    <TableCell colSpan={7} className="text-right">合計</TableCell>
                    <TableCell className="text-right">{formatCurrency(summary.totalSales)}</TableCell>
                    <TableCell className="text-right">
                      <span className={summary.totalProfit >= 0 ? 'text-emerald-600' : 'text-destructive'}>
                        {formatCurrency(summary.totalProfit)}
                      </span>
                    </TableCell>
                    <TableCell className="text-right">{formatCurrency(summary.totalCommission)}</TableCell>
                  </TableRow>
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>

      {/* 佣金差額調整（成本回溯後產生） */}
      {adjustments.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">佣金差額調整</CardTitle>
            <p className="text-xs text-muted-foreground">成本回溯後自動產生的佣金調整記錄</p>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="text-xs">銷貨單</TableHead>
                  <TableHead className="text-xs">金額</TableHead>
                  <TableHead className="text-xs">狀態</TableHead>
                  <TableHead className="text-xs">說明</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {adjustments.map((a) => (
                  <TableRow key={a.id}>
                    <TableCell className="text-xs font-mono">{a.sales_note_id?.slice(0, 8) || '-'}</TableCell>
                    <TableCell className={cn("text-xs font-mono", a.amount >= 0 ? "text-emerald-600" : "text-rose-600")}>
                      {a.amount >= 0 ? '+' : ''}{formatCurrency(a.amount)}
                    </TableCell>
                    <TableCell className="text-xs">
                      <Badge variant="outline" className={cn(
                        "text-[10px]",
                        a.collection_status === 'collected' ? "text-emerald-600 border-emerald-200" : "text-amber-600 border-amber-200"
                      )}>
                        {a.collection_status === 'collected' ? '已收取' : '待收取'}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-xs text-muted-foreground max-w-[200px] truncate">
                      {a.note || '-'}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      )}

      {/* 登記發放 Dialog（統一使用 EntryDialog 的「佣金發放」Tab） */}
      <EntryDialog
        open={payoutDialogOpen}
        onOpenChange={(o) => { setPayoutDialogOpen(o); if (!o) setPayoutTargetId(null); }}
        categories={categories}
        accounts={accounts}
        isLoading={registerPayout.isPending}
        prefill={
          payoutTargetSn
            ? {
                payout: { repId: userId, salesNoteId: payoutTargetSn.id },
                transactionDate: format(new Date(), 'yyyy-MM-dd'),
                description: `分潤發放 ${payoutTargetSn.code}`,
                categoryId: payoutCategoryId || undefined,
              }
            : null
        }
        onSubmit={() => {}}
        onPayoutSubmit={(payload) => registerPayout.mutate(payload, {
          onSuccess: () => {
            setPayoutDialogOpen(false);
            setPayoutTargetId(null);
          },
        })}
      />

      {/* 批次登記發放 Dialog（複選 → 統一 EntryDialog「佣金發放」Tab，金額由後端重算） */}
      <EntryDialog
        open={bulkDialogOpen}
        onOpenChange={(o) => setBulkDialogOpen(o)}
        categories={categories}
        accounts={accounts}
        isLoading={bulkRegisterPayout.isPending}
        prefill={{
          payout: {
            repId: userId,
            salesNoteIds: payableNoteIds,
          },
          transactionDate: format(new Date(), 'yyyy-MM-dd'),
          description: `業務分潤批次發放 ${repProfile?.full_name || ''}`,
          categoryId: payoutCategoryId || undefined,
        }}
        onSubmit={() => {}}
        onBatchPayoutSubmit={(payload) => bulkRegisterPayout.mutate(payload, {
          onSuccess: () => setBulkDialogOpen(false),
        })}
      />
    </div>
  );
}