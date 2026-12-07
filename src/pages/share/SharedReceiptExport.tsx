import { useEffect, useRef, useState } from "react";
import type { ReactNode } from "react";
import { createPortal } from "react-dom";
import { PrintDialog, PrintOptions } from "@/components/PrintDialog";
import { QRCodeSVG } from "qrcode.react";
import { toast } from "sonner";
import { formatCurrency } from "@/lib/formatters";
import { Button } from "@/components/ui/button";
import { Printer } from "lucide-react";
import { exportDocExcel } from "./exportExcel";

export interface ReceiptItem {
  name: string;
  variant?: string | null;
  quantity: number;
  unit_price: number | null;
  note?: string | null;
}

interface ReceiptTotals {
  itemCount: number;
  totalQty: number;
  totalAmount: number;
}

export function calcReceiptTotals(items: ReceiptItem[]): ReceiptTotals {
  const itemCount = items.length;
  const totalQty = items.reduce((sum, i) => sum + Number(i.quantity || 0), 0);
  const totalAmount = items.reduce(
    (sum, i) => sum + Number(i.quantity || 0) * Number(i.unit_price ?? 0),
    0,
  );
  return { itemCount, totalQty, totalAmount };
}

export const ITEMS_PER_PAGE: Record<"a4" | "middle-cut", number> = {
  a4: 17,
  "middle-cut": 6,
};

/* 每頁筆數採「兩層」：前面無底部框頁用 maxCapacity，最後一頁（含總計+備註框）用 lastCapacity */
export const CHUNK_CAPACITY: Record<"a4" | "middle-cut", { max: number; last: number }> = {
  a4: { max: 20, last: 17 },
  "middle-cut": { max: 8, last: 6 },
};

/**
 * 分頁：三種情境
 * 1. 單頁（total <= last）：所有品項 + 統計/備註同一頁 → [total]
 * 2. 多分頁正常：前面頁填 max、末頁 <= last → [...max, rem]，統計/備註在末頁
 * 3. 多分頁但「卡備註區」：末頁品項已填滿（rem 在 (last, max]）→ 該頁不再附統計/備註，
 *    額外拆一頁（0 筆品項）專放統計/備註 → [..., rem, 0]
 * 序號整單連續。
 */
function buildPageSizes(total: number, max: number, last: number): number[] {
  if (total <= 0) return [0];
  if (total <= last) return [total]; // 單頁：統計/備註同頁

  const sizes: number[] = [];
  let rem = total;
  // 前面頁：每頁 max，但保留足夠給末頁處理
  while (rem > max) {
    sizes.push(max);
    rem -= max;
  }
  // rem 現在在 (last, max]
  if (rem <= last) {
    // 正常末頁：品項 + 統計/備註同頁
    sizes.push(rem);
  } else {
    // 剩餘筆數不足以符合最後頁容量，
    // 拆成一般頁 + 最後頁，不建立 0 筆頁面
    sizes.push(rem - last);
    sizes.push(last);
  }
  return sizes;
}

interface SharedReceiptProps {
  items: ReceiptItem[];
  title: string;
  docTitleLabel: string;
  storeName: string;
  code?: string;
  createdAt: string;
  status: string;
  notes?: string;
  qrValue?: string;
  filenamePrefix: string;
  canViewPrice: boolean;
  printButtonLabel?: string;
  printMode?: boolean;
  webPreview?: boolean;
  pagination?: boolean;
  defaultPaperSize?: "a4" | "middle-cut";
  webShowPrice?: boolean;
  webShowQR?: boolean;
  /** 運費（單據層 shipping_fee 快照），顯示於總金額上方 */
  shippingFee?: number | null;
  /** 配送方式名稱（單據層 delivery_method_title） */
  deliveryMethodTitle?: string | null;
  /** 配送類型（單據層 delivery_type：delivery | logistics | pickup） */
  deliveryType?: string | null;
  /** 物流追蹤單號（shipments[].tracking_number），僅 logistics 類型顯示 */
  trackingNumbers?: string[];
}

function HeaderRow({ showPrice }: { showPrice: boolean }) {
  if (showPrice) {
    return (
      <tr className="doc-head">
        <th style={{ width: "5%" }}>#</th>
        <th style={{ width: "42%" }}>商品名稱</th>
        <th style={{ width: "8%" }}>數量</th>
        <th style={{ width: "13%" }}>單價</th>
        <th style={{ width: "16%" }}>小計</th>
        <th style={{ width: "16%" }}>備註</th>
      </tr>
    );
  }
  return (
    <tr className="doc-head">
      <th style={{ width: "6%" }}>#</th>
      <th style={{ width: "60%" }}>商品名稱</th>
      <th style={{ width: "14%" }}>數量</th>
      <th style={{ width: "20%" }}>備註</th>
    </tr>
  );
}

function ReceiptPage({
  items,
  startIndex,
  capacity,
  pageIndex,
  totalPages,
  showPrice,
  showQR,
  qrValue,
  title,
  docTitleLabel,
  storeName,
  code,
  createdAt,
  status,
  deliveryMethodTitle,
  deliveryType,
  trackingNumbers,
  widthClass,
  showPageNo = true,
  children,
}: {
  items: ReceiptItem[];
  startIndex: number;
  capacity: number;
  pageIndex: number;
  totalPages: number;
  showPrice: boolean;
  showQR: boolean;
  qrValue?: string;
  title: string;
  docTitleLabel: string;
  storeName: string;
  code?: string;
  createdAt: string;
  status: string;
  notes?: string;
  deliveryMethodTitle?: string | null;
  deliveryType?: string | null;
  trackingNumbers?: string[];
  widthClass: "a4" | "middle-cut";
  showPageNo?: boolean;
  children?: ReactNode;
}) {
  const showQrBlock = showQR && !!qrValue;
  // 中欄（靠左）：配送方式 + 物流單號（物流類型才顯示單號）；右欄固定預留 QR 槽
  const deliveryLines: string[] = [];
  if (deliveryMethodTitle) deliveryLines.push(`配送方式：${deliveryMethodTitle}`);
  if (deliveryType === "logistics" && trackingNumbers && trackingNumbers.length > 0) {
    deliveryLines.push(`物流單號：${trackingNumbers.join("、")}`);
  }
  return (
    <div className="doc-page">
      <div className="doc-head-wrap">
        {showPageNo && (
          <div className="doc-page-no">第 {pageIndex + 1} 頁 / 共 {totalPages} 頁</div>
        )}
        <div className="doc-title">{title}：{code || "—"}</div>
        <div className="doc-store">{docTitleLabel}：{storeName}</div>
        <div className="doc-meta-row">
          <div className="doc-meta">
            日期：{new Date(createdAt).toLocaleString("zh-TW", { hour12: false })}
            {status ? <><br />狀態：{status}</> : null}
          </div>
          {deliveryLines.length > 0 && (
            <div className="doc-logistics">
              {deliveryLines.map((line) => (
                <div key={line} className="doc-logistics-line">{line}</div>
              ))}
            </div>
          )}
          <div className="doc-side">
            <div className="doc-qr-slot">
              {showQrBlock && (
                <div className="doc-qr">
                  <QRCodeSVG value={qrValue!} size={72} />
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
      <table className="doc-table">
        <thead>
          <HeaderRow showPrice={showPrice} />
        </thead>
        <tbody>
          {items.map((item, i) => {
            const name = item.variant || item.name;
            const qty = Number(item.quantity || 0);
            return (
              <tr key={i}>
                <td className="doc-center">{startIndex + i + 1}</td>
                <td className="doc-name">{name}</td>
                <td className="doc-center">{qty}</td>
                {showPrice && (
                  <>
                    <td className="doc-right doc-num">{formatCurrency(item.unit_price ?? 0)}</td>
                    <td className="doc-right doc-num">{formatCurrency(Number(item.unit_price ?? 0) * qty)}</td>
                  </>
                )}
                <td className="doc-note">{item.note || ''}</td>
              </tr>
            );
          })}
          {items.length < capacity && (
            <>
              {Array.from({ length: capacity - items.length }).map((_, k) => (
                <tr key={`e-${k}`} className="doc-empty">
                  <td></td>
                  <td></td>
                  <td></td>
                  {showPrice && (<><td></td><td></td></>)}
                  <td></td>
                </tr>
              ))}
            </>
          )}
        </tbody>
      </table>
      {children}
    </div>
  );
}

export function SharedReceiptExport(props: SharedReceiptProps): JSX.Element {
  const {
    items,
    title,
    docTitleLabel,
    storeName,
    code,
    createdAt,
    status,
    notes,
    qrValue,
    filenamePrefix,
    canViewPrice,
    printButtonLabel,
    printMode,
    webPreview,
    pagination: paginationProp,
    defaultPaperSize = "a4",
    webShowPrice: webShowPriceProp,
    webShowQR: webShowQRProp,
    shippingFee,
    deliveryMethodTitle,
    deliveryType,
    trackingNumbers,
  } = props;

  const printRef = useRef<HTMLDivElement>(null);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [isCapturing, setIsCapturing] = useState(false);
  const [printOptions, setPrintOptions] = useState<PrintOptions>({
    output: "pdf",
    paperSize: defaultPaperSize,
    margin: "standard",
    showPrice: true,
    showQR: true,
  });

  const [pagination, setPagination] = useState(
    paginationProp ?? (typeof window !== "undefined" ? window.innerWidth >= 768 : true)
  );
  const [paperSize, setPaperSize] = useState<"a4" | "middle-cut">(defaultPaperSize);
  const [webShowPrice, setWebShowPrice] = useState(webShowPriceProp ?? true);
  const [webShowQR, setWebShowQR] = useState(webShowQRProp ?? true);

  const widthClass: "a4" | "middle-cut" = webPreview ? paperSize : printOptions.paperSize;
  const baseShowPrice = canViewPrice && items.length > 0 && items[0].unit_price !== null;
  const showPrice = webPreview ? baseShowPrice && webShowPrice : baseShowPrice && printOptions.showPrice;
  const showQR = webPreview ? webShowQR : printOptions.showQR;

  const statusText = status;

  // 連續模式（僅網頁預覽）：與分頁模式共用同一套 chunking，確保螢幕與列印分頁一致
  const continuous = !!webPreview && !pagination;

  // 分頁：前面頁用 maxCapacity、末頁用 lastCapacity，序號整單連續
  const cap = CHUNK_CAPACITY[widthClass];
  const pageSizes = buildPageSizes(items.length, cap.max, cap.last);
  // 防呆：偵測 0 筆空頁
  if (typeof console !== "undefined") {
    console.table(pageSizes.map((size, index) => ({ page: index + 1, capacity: size, isEmpty: size === 0 })));
  }
  const pageChunks: ReceiptItem[][] = [];
  let idx = 0;
  pageSizes.forEach((size) => {
    pageChunks.push(items.slice(idx, idx + size));
    idx += size;
  });
  const totalPages = Math.max(pageChunks.length, 1);

  const ensurePrintClasses = () => {
    const el = printRef.current;
    if (!el) return;
    el.classList.add("is-printing-mode");
    const sizeClass = printOptions.paperSize === "a4" ? "print-a4" : "print-middle-cut";
    el.classList.add(sizeClass);
  };

  const clearPrintClasses = () => {
    const el = printRef.current;
    if (!el) return;
    el.classList.remove("is-printing-mode", "print-a4", "print-middle-cut", "print-no-margin");
  };

  const handleExport = async (options: PrintOptions) => {
    setPrintOptions(options);
    if (options.output === "excel") {
      setIsDialogOpen(false);
      try {
        await exportDocExcel({
          title,
          code,
          created_at: createdAt,
          storeLabel: docTitleLabel,
          store_name: storeName,
          notes,
          items,
          showPrice,
          shippingFee,
          deliveryMethodTitle,
          trackingNumbers,
          filename: `${filenamePrefix}_${code || "note"}`,
        });
        toast.success("Excel 匯出成功");
      } catch (err) {
        console.error("Excel 匯出失敗", err);
        toast.error("Excel 匯出失敗");
      }
      return;
    }

    // pdf (html2pdf 攫取印刷版型為圖片)
    setIsDialogOpen(false);
    setIsCapturing(true);
    toast.info("正在產生 PDF 並匯出...");
    const opt = {
      margin: [10, 10, 10, 10] as [number, number, number, number],
      filename: `${filenamePrefix}_${code || "note"}.pdf`,
      image: { type: "jpeg" as const, quality: 0.98 },
      html2canvas: {
        scale: 2,
        useCORS: true,
        logging: false,
        letterRendering: true,
        windowWidth: widthClass === "a4" ? 794 : 911,
      },
      jsPDF: {
        unit: "mm",
        format: options.paperSize === "a4" ? "a4" : ([241, 140] as [number, number]),
        orientation: "portrait" as const,
      },
      pagebreak: { mode: ["css", "legacy"] },
    };
    try {
      // 等 version 渲染後再攫取（wrap 只在 capture 期間短暫掛載）
      await new Promise((r) => setTimeout(r, 100));
      ensurePrintClasses();
      const element = printRef.current;
      if (!element) throw new Error("print element missing");
      const { default: html2pdf } = await import("html2pdf.js");
      await html2pdf().set(opt).from(element).save();
      toast.success("PDF 匯出成功");
    } catch (err) {
      console.error("PDF generation error:", err);
      toast.error("PDF 產生失敗，請確認瀏覽器權限或試試列印功能");
      window.print();
    } finally {
      clearPrintClasses();
      setIsCapturing(false);
    }
  };

  useEffect(() => {
    if (printMode) {
      setTimeout(() => window.print(), 600);
    }
    return () => clearPrintClasses();
  }, [printMode]);

  // 僅在「列印模式」或「擷取 PDF」期間短暫掛載印刷版型，webPreview 常駐
  const shouldRenderPrint = !!printMode || isCapturing || !!webPreview;

  const receiptContent = (
    <div
      ref={webPreview ? undefined : printRef}
      className={[
        "doc-receipt-wrap",
        widthClass === "a4" ? "print-a4" : "print-middle-cut",
        webPreview ? "doc-receipt-web-preview" : "",
        webPreview && pagination ? "doc-receipt-paginated" : "",
      ].filter(Boolean).join(" ")}
      {...(!webPreview && !printMode ? {} : {})}
    >
      {(() => {
        // 連續模式：所有品項在同一頁延伸，不重複頁首/表頭；分頁模式才逐頁切塊（供列印/PDF）
        if (continuous) {
          return [
            <ReceiptPage
              key={0}
              items={items}
              startIndex={0}
              capacity={Math.max(items.length, 1)}
              pageIndex={0}
              totalPages={1}
              showPageNo={false}
              showPrice={showPrice}
              showQR={showQR}
              qrValue={qrValue}
              title={title}
              docTitleLabel={docTitleLabel}
              storeName={storeName}
              code={code}
              createdAt={createdAt}
              status={statusText}
              notes={notes}
              deliveryMethodTitle={deliveryMethodTitle}
              deliveryType={deliveryType}
              trackingNumbers={trackingNumbers}
              widthClass={widthClass}
            >
              <LastPageSummary
                items={items}
                showPrice={showPrice}
                notes={notes}
                canShowPrice={baseShowPrice}
                shippingFee={shippingFee}
              />
            </ReceiptPage>,
          ];
        }

        const pages: JSX.Element[] = [];
        let running = 0;
        pageChunks.forEach((chunk, pageIndex) => {
          const isLast = pageIndex === pageChunks.length - 1;
          pages.push(
            <ReceiptPage
              key={pageIndex}
              items={chunk}
              startIndex={running}
              capacity={pageSizes[pageIndex]}
              pageIndex={pageIndex}
              totalPages={totalPages}
              showPageNo={!continuous}
              showPrice={showPrice}
              showQR={showQR}
              qrValue={qrValue}
              title={title}
              docTitleLabel={docTitleLabel}
              storeName={storeName}
              code={code}
              createdAt={createdAt}
              status={statusText}
              notes={notes}
              deliveryMethodTitle={deliveryMethodTitle}
              deliveryType={deliveryType}
              trackingNumbers={trackingNumbers}
              widthClass={widthClass}
            >
              {isLast && (
                <LastPageSummary
                  items={items}
                  showPrice={showPrice}
                  notes={notes}
                  canShowPrice={baseShowPrice}
                  shippingFee={shippingFee}
                />
              )}
            </ReceiptPage>
          );
          running += chunk.length;
        });
        return pages;
      })()}</div>
  );

  return (
    <>
      {!printMode && !webPreview && (
        <>
          <PrintDialog
            isOpen={isDialogOpen}
            onClose={() => setIsDialogOpen(false)}
            onPrint={handleExport}
          />
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => setIsDialogOpen(true)}
            className="print:hidden"
          >
            <Printer className="h-4 w-4 mr-2" />
            {printButtonLabel || "列印 / PDF / Excel"}
          </Button>
        </>
      )}

      {webPreview && !printMode && (
        <div className="flex flex-wrap items-center justify-end gap-2 pb-3 print:hidden">
          {pagination && (
            <select
              className="text-xs border rounded px-1 py-1"
              value={paperSize}
              onChange={(e) => setPaperSize(e.target.value as "a4" | "middle-cut")}
            >
              <option value="a4">A4</option>
              <option value="middle-cut">中一刀</option>
            </select>
          )}
          <div className="flex items-center rounded-lg border overflow-hidden">
            <button
              type="button"
              className={`text-xs px-2 py-1 ${pagination ? 'bg-primary text-primary-foreground' : 'bg-muted text-muted-foreground'}`}
              onClick={() => setPagination(true)}
            >
              分頁
            </button>
            <button
              type="button"
              className={`text-xs px-2 py-1 ${!pagination ? 'bg-primary text-primary-foreground' : 'bg-muted text-muted-foreground'}`}
              onClick={() => setPagination(false)}
            >
              連續
            </button>
          </div>
          {baseShowPrice && (
            <div className="flex items-center rounded-lg border overflow-hidden">
              <button
                type="button"
                className={`text-xs px-2 py-1 ${webShowPrice ? 'bg-primary text-primary-foreground' : 'bg-muted text-muted-foreground'}`}
                onClick={() => setWebShowPrice(true)}
              >
                顯示價格
              </button>
              <button
                type="button"
                className={`text-xs px-2 py-1 ${!webShowPrice ? 'bg-primary text-primary-foreground' : 'bg-muted text-muted-foreground'}`}
                onClick={() => setWebShowPrice(false)}
              >
                隱藏價格
              </button>
            </div>
          )}
          {qrValue && (
            <div className="flex items-center rounded-lg border overflow-hidden">
              <button
                type="button"
                className={`text-xs px-2 py-1 ${webShowQR ? 'bg-primary text-primary-foreground' : 'bg-muted text-muted-foreground'}`}
                onClick={() => setWebShowQR(true)}
              >
                顯示 QR
              </button>
              <button
                type="button"
                className={`text-xs px-2 py-1 ${!webShowQR ? 'bg-primary text-primary-foreground' : 'bg-muted text-muted-foreground'}`}
                onClick={() => setWebShowQR(false)}
              >
                隱藏 QR
              </button>
            </div>
          )}
        </div>
      )}

      {webPreview && receiptContent}

      {shouldRenderPrint && !webPreview &&
        createPortal(receiptContent, document.body)
      }
    </>
  );
}

function LastPageSummary({
  items,
  showPrice,
  notes,
  canShowPrice,
  shippingFee,
}: {
  items: ReceiptItem[];
  showPrice: boolean;
  notes?: string;
  canShowPrice: boolean;
  shippingFee?: number | null;
}) {
  const { itemCount, totalQty, totalAmount } = calcReceiptTotals(items);
  const fee = canShowPrice ? Number(shippingFee ?? 0) : 0;
  return (
    <div className="doc-summary-wrap">
      <div className="doc-summary-notes">
        <div className="doc-summary-title">備註</div>
        <div className="doc-summary-notes-body">{notes || ""}</div>
      </div>
      <div className="doc-summary-stats">
        <div className="doc-summary-row">
          <span>品項數</span>
          <span className="doc-summary-val">{itemCount} 項</span>
        </div>
        <div className="doc-summary-row">
          <span>總件數</span>
          <span className="doc-summary-val">{totalQty} 件</span>
        </div>
        {canShowPrice && fee > 0 && (
          <div className="doc-summary-row">
            <span>運費</span>
            <span className="doc-summary-val">{showPrice ? formatCurrency(fee) : "—"}</span>
          </div>
        )}
        {canShowPrice && (
          <div className="doc-summary-row doc-summary-total">
            <span>總金額</span>
            <span className="doc-summary-val">{showPrice ? formatCurrency(totalAmount + fee) : "—"}</span>
          </div>
        )}
      </div>
    </div>
  );
}