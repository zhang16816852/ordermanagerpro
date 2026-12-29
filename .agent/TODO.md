# 待辦序列（代辦序列）

## P0（近期修正）
- [x] 批次下單原子化 RPC `batch_order_purchase_orders`（含 skipped_ids）
- [x] 收貨 lot 驗證共用化（`isReceiveValid`/`invalidReceiveItems`）
- [x] 匯入 helpers 共用（date helpers 移至 `src/utils/docImport.ts`）
- [x] `types.ts` 重新產型別（UTF-8 no BOM）
- [x] 新增單元測試（lotTracking / docImport / purchaseDocImportUtils）

## P1（可擴展方向）
- [ ] 批次下單回傳 skipped 清單供 toast 顯示單號（目前僅計數）
- [ ] lot 驗證套用至 `ReceiveForm`/`RepairPurchaseDialog` 的 mutationFn 守門（目前僅 UI disabled）
- [ ] `DocImportDialog`（訂單/銷貨/寄賣）改用 `src/utils/docImport.ts` 共用 date helpers
- [ ] `purchaseDocImportUtils` 未使用 exports 清理或供其他 dialog 共用
- [ ] 測試覆蓋 `ambiguousCodesOf`、`itemErrors` 邊界案例

## P2（既有技術債）
- [ ] 10 張表 RLS 未啟用 migration 套用遠端（`20261209000001_enable_rls_missing_tables.sql` 未 tracked）
- [ ] `src/integrations/supabase/types.ts` Windows typegen UTF-16LE 轉 UTF-8 流程自動化
- [ ] migration 檔名前綴 vs ledger version 不一致慣例文件化
