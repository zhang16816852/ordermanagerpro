import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { CreditCard, Edit, Trash2, Eye, ArrowRight, FileText } from 'lucide-react';
import { format } from 'date-fns';
import { AccountingEntry, EntryType, PaymentStatus, ViewableReference } from '../types';
import { formatCurrency } from '@/lib/formatters';

function entryViewableRefs(entry: AccountingEntry): ViewableReference[] {
  if (entry.references && entry.references.length > 0) {
    return entry.references
      .filter((ref) => !!ref.reference_id) // manual 項目無單據，不可查看
      .map((ref) => ({
        reference_type: ref.reference_type,
        reference_id: ref.reference_id,
        item_name: ref.item_name,
        amount_applied: ref.amount_applied,
      }));
  }
  if (entry.reference_type && entry.reference_id) {
    return [{
      reference_type: entry.reference_type,
      reference_id: entry.reference_id,
      item_name: entry.counterparty_name,
      amount_applied: entry.amount,
    }];
  }
  return [];
}

// 顯示用：包含 manual 項目（無單據），供「關聯單據」dialog 列出
function entryAllRefs(entry: AccountingEntry): ViewableReference[] {
  if (entry.references && entry.references.length > 0) {
    return entry.references.map((ref) => ({
      reference_type: ref.reference_type,
      reference_id: ref.reference_id,
      item_name: ref.item_name,
      amount_applied: ref.amount_applied,
    }));
  }
  if (entry.reference_type) {
    return [{
      reference_type: entry.reference_type,
      reference_id: entry.reference_id,
      item_name: entry.counterparty_name,
      amount_applied: entry.amount,
    }];
  }
  return [];
}

interface EntriesTabProps {
  entries: AccountingEntry[];
  isLoading: boolean;
  onEdit: (entry: AccountingEntry) => void;
  onDelete: (entry: AccountingEntry) => void;
  onPay: (entry: AccountingEntry) => void;
  onViewReference?: (referenceType: string, referenceId: string) => void;
  onViewReferences?: (refs: ViewableReference[]) => void;
}

function getEntryTypeBadge(type: EntryType) {
  switch (type) {
    case 'income':
      return <Badge className="bg-green-600 hover:bg-green-700">收入</Badge>;
    case 'expense':
      return <Badge variant="destructive">支出</Badge>;
    case 'transfer':
      return <Badge className="bg-blue-600 hover:bg-blue-700">互轉</Badge>;
    case 'settlement':
      return <Badge className="bg-purple-600 hover:bg-purple-700">結帳</Badge>;
    case 'topup':
      return <Badge className="bg-amber-500 hover:bg-amber-600">儲值</Badge>;
    case 'currency_exchange':
      return <Badge className="bg-cyan-600 hover:bg-cyan-700">換匯</Badge>;
    default:
      return <Badge variant="secondary">{type}</Badge>;
  }
}

function getStatusBadge(status: PaymentStatus) {
  switch (status) {
    case 'paid': return <Badge className="bg-green-600 hover:bg-green-700">已付清</Badge>;
    case 'partial': return <Badge className="bg-amber-500 hover:bg-amber-600">部分付款</Badge>;
    case 'unpaid': return <Badge variant="destructive">未付</Badge>;
  }
}

function EntryDescription({ entry }: { entry: AccountingEntry }) {
  const isTransfer = entry.type === 'transfer' || entry.type === 'currency_exchange' || entry.type === 'topup';

  if (isTransfer && entry.transferToAccount) {
    return (
      <div className="flex items-center gap-1 text-sm">
        <span className="font-medium">{entry.account?.name || '?'}</span>
        <ArrowRight className="h-3 w-3 text-muted-foreground" />
        <span className="font-medium">{entry.transferToAccount.name}</span>
        {entry.original_currency && entry.exchange_rate && (
          <span className="text-xs text-muted-foreground ml-1">
            ({entry.original_amount} {entry.original_currency} × {entry.exchange_rate})
          </span>
        )}
      </div>
    );
  }

  // 顯示用：包含 manual 項目（無單據）；檢視用 entryViewableRefs 已過濾
  const displayRefs = (entry.references && entry.references.length > 0)
    ? entry.references
    : (entry.reference_type && entry.reference_id
        ? [{ reference_type: entry.reference_type, reference_id: entry.reference_id, item_name: entry.counterparty_name, amount_applied: entry.amount } as any]
        : []);
  if (displayRefs.length > 0) {
    return (
      <div className="flex items-center gap-1 text-sm text-muted-foreground">
        <FileText className="h-3 w-3 shrink-0" />
        {displayRefs.length === 1 ? (
          <span className="truncate block max-w-[200px]">{displayRefs[0].item_name || entry.description || '-'}</span>
        ) : (
          <span>關聯 {displayRefs.length} 筆項目</span>
        )}
      </div>
    );
  }

  return (
    <span className="text-sm text-muted-foreground truncate block max-w-[200px]">
      {entry.description || '-'}
    </span>
  );
}

export function EntriesTab({
  entries,
  isLoading,
  onEdit,
  onDelete,
  onPay,
  onViewReference,
  onViewReferences,
}: EntriesTabProps) {
  if (isLoading) {
    return (
      <div className="space-y-2">
        {Array.from({ length: 5 }).map((_, i) => (
          <Skeleton key={i} className="h-12 w-full" />
        ))}
      </div>
    );
  }

  if (entries.length === 0) {
    return (
      <div className="text-center py-12 border rounded-lg bg-muted/20 text-muted-foreground italic">
        本月沒有收支記錄
      </div>
    );
  }

  const getAmountDisplay = (entry: AccountingEntry) => {
    const isTransfer = entry.type === 'transfer' || entry.type === 'currency_exchange' || entry.type === 'topup';
    if (isTransfer) {
      return <span className="font-bold">{formatCurrency(entry.amount)}</span>;
    }
    return (
      <span className={`font-bold ${entry.type === 'income' ? 'text-green-600' : 'text-destructive'}`}>
        {entry.type === 'income' ? '+' : '-'}{formatCurrency(entry.amount)}
      </span>
    );
  };

  const canView = !!(onViewReference || onViewReferences);
  const openEntryRefs = (entry: AccountingEntry) => {
    const viewable = entryViewableRefs(entry);
    if (viewable.length === 0) return;
    const all = entryAllRefs(entry);
    if (all.length === 1 && all[0].reference_id) {
      onViewReference?.(all[0].reference_type as string, all[0].reference_id as string);
    } else {
      onViewReferences?.(all);
    }
  };
  const hasViewableRefs = (entry: AccountingEntry) => entryViewableRefs(entry).length > 0;

  return (
    <>
      {/* Desktop: Table */}
      <div className="hidden md:block border rounded-md overflow-hidden bg-background">
        <Table>
          <TableHeader className="bg-muted/50">
            <TableRow>
              <TableHead>日期</TableHead>
              <TableHead>類型</TableHead>
              <TableHead>分類</TableHead>
              <TableHead>店家/廠商</TableHead>
              <TableHead>說明</TableHead>
              <TableHead className="text-right">金額</TableHead>
              <TableHead className="text-right">已付/已收</TableHead>
              <TableHead>狀態</TableHead>
              <TableHead className="text-right">操作</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {entries.map((entry) => (
              <TableRow key={entry.id} className="hover:bg-muted/30 transition-colors">
                <TableCell className="font-medium">{format(new Date(entry.transaction_date), 'MM/dd')}</TableCell>
                <TableCell>{getEntryTypeBadge(entry.type)}</TableCell>
                <TableCell className="text-sm">{entry.category?.name || '-'}</TableCell>
                <TableCell className="text-sm text-muted-foreground max-w-[120px] truncate" title={entry.counterparty_name || ''}>{entry.counterparty_name || '-'}</TableCell>
                <TableCell><EntryDescription entry={entry} /></TableCell>
                <TableCell className="text-right">{getAmountDisplay(entry)}</TableCell>
                <TableCell className="text-right text-sm">
                  {formatCurrency(entry.paid_amount)}
                </TableCell>
                <TableCell>{getStatusBadge(entry.payment_status)}</TableCell>
                <TableCell className="text-right">
                  <div className="flex justify-end gap-1">
                    {canView && hasViewableRefs(entry) && (
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-8 w-8"
                        onClick={() => openEntryRefs(entry)}
                        aria-label="查看單據"
                        title="查看來源單據"
                      >
                        <Eye className="h-4 w-4" aria-hidden="true" />
                      </Button>
                    )}
                    {entry.payment_status !== 'paid' && (
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-8 w-8 text-blue-500"
                        onClick={() => onPay(entry)}
                        aria-label="記錄付款"
                      >
                        <CreditCard className="h-4 w-4" aria-hidden="true" />
                      </Button>
                    )}
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-8 w-8"
                      onClick={() => onEdit(entry)}
                      aria-label="編輯"
                    >
                      <Edit className="h-4 w-4" aria-hidden="true" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-8 w-8 text-destructive"
                      onClick={() => onDelete(entry)}
                      aria-label="刪除"
                    >
                      <Trash2 className="h-4 w-4" aria-hidden="true" />
                    </Button>
                  </div>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>

      {/* Mobile: Cards */}
      <div className="md:hidden space-y-3">
        {entries.map((entry) => (
          <div key={entry.id} className="border rounded-lg p-4 bg-card shadow-soft space-y-2">
            <div className="flex items-start justify-between">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="font-medium text-sm">{format(new Date(entry.transaction_date), 'MM/dd')}</span>
                {getEntryTypeBadge(entry.type)}
                {getStatusBadge(entry.payment_status)}
              </div>
              {getAmountDisplay(entry)}
            </div>
            <div className="text-sm">
              <span className="text-muted-foreground">{entry.category?.name || '-'}</span>
              {entry.counterparty_name && (
                <span className="text-muted-foreground ml-2">· {entry.counterparty_name}</span>
              )}
            </div>
            <EntryDescription entry={entry} />
            <div className="flex items-center gap-1 pt-1 border-t">
              {canView && hasViewableRefs(entry) && (
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-8 w-8"
                  onClick={() => openEntryRefs(entry)}
                  aria-label="查看單據"
                >
                  <Eye className="h-4 w-4" />
                </Button>
              )}
              {entry.payment_status !== 'paid' && (
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-8 w-8 text-blue-500"
                  onClick={() => onPay(entry)}
                  aria-label="記錄付款"
                >
                  <CreditCard className="h-4 w-4" />
                </Button>
              )}
              <Button
                variant="ghost"
                size="icon"
                className="h-8 w-8"
                onClick={() => onEdit(entry)}
                aria-label="編輯"
              >
                <Edit className="h-4 w-4" />
              </Button>
              <Button
                variant="ghost"
                size="icon"
                className="h-8 w-8 text-destructive"
                onClick={() => onDelete(entry)}
                aria-label="刪除"
              >
                <Trash2 className="h-4 w-4" />
              </Button>
            </div>
          </div>
        ))}
      </div>
    </>
  );
}
