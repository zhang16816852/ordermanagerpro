export type TrackingMode = 'none' | 'serial' | 'batch';

export type LotInput =
  | { mode: 'serial'; serials: string[] }
  | { mode: 'batch'; batch_number: string; unit_cost?: number };

export const TRACKING_MODE_LABELS: Record<TrackingMode, string> = {
  none: '不追蹤',
  serial: '一機一號（序號）',
  batch: '批號',
};

export function trackingModeOf(variant?: { tracking_mode?: TrackingMode } | null): TrackingMode {
  if (!variant?.tracking_mode) return 'none';
  return variant.tracking_mode;
}

export function parseSerials(text: string): string[] {
  return text
    .split('\n')
    .map((s) => s.trim())
    .filter((s) => s.length > 0);
}

export function isLotValid(input: LotInput | null | undefined, trackingMode: TrackingMode, quantity: number): boolean {
  if (trackingMode === 'none') return true;
  if (!input) return false;
  if (trackingMode === 'serial') {
    return input.mode === 'serial' && Array.isArray(input.serials) && input.serials.length === quantity && input.serials.every((s) => s.trim().length > 0);
  }
  if (trackingMode === 'batch') {
    return input.mode === 'batch' && input.batch_number.trim().length > 0;
  }
  return true;
}

export type ReceiveLine = {
  id: string;
  received_quantity?: number | null;
  variant?: { tracking_mode?: TrackingMode } | null;
};

/**
 * 判斷一張採購單的收貨輸入是否「可送出」：
 * - 數量未變更 / 未填 / <=0 / 與已收貨相同 → 不阻擋
 * - 追蹤模式為 none → 不阻擋
 * - 追蹤模式為 serial/batch 且 lot 無效 → 阻擋
 * 回傳 true 表示全部品項皆可送出。
 */
export function isReceiveValid(
  items: ReceiveLine[],
  quantities: Record<string, number | undefined>,
  lots: Record<string, LotInput | null | undefined>,
): boolean {
  return !items.some((item) => {
    const qty = quantities[item.id];
    if (qty === undefined || qty === item.received_quantity || qty <= 0) return false;
    const tracking = trackingModeOf(item.variant);
    if (tracking === 'none') return false;
    return !isLotValid(lots[item.id] ?? null, tracking, qty);
  });
}

export function invalidReceiveItems<T extends ReceiveLine>(
  items: T[],
  quantities: Record<string, number | undefined>,
  lots: Record<string, LotInput | null | undefined>,
): T[] {
  return items.filter((item) => {
    const qty = quantities[item.id];
    if (qty === undefined || qty === item.received_quantity || qty <= 0) return false;
    const tracking = trackingModeOf(item.variant);
    if (tracking === 'none') return false;
    return !isLotValid(lots[item.id] ?? null, tracking, qty);
  });
}
