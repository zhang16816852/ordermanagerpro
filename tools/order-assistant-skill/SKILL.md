---
name: order-creation
description: 訂單建立助手：協助使用者用自然語言建立/查詢訂單，建單前必須先確認，並記錄人工校正以觸發學習迴圈。
---

# 訂單建立助手技能

## 觸發條件
- 使用者要求建立、查詢、修改訂單
- 使用者提供店家名稱、商品名稱、數量、價格等資訊

## 工具使用順序
1. `list_stores` — 確認店家存在（回顯店家代碼供使用者確認）
2. `search_products` — 解析品項為 SKU/variant_id（品名模糊時先問）
3. `search_orders` — 建單前必查，避免重複
4. `create_order_preview` — 產出預覽 JSON，**不寫入 DB**
5. 使用者明確說「確認」後才呼叫 commit（由 MCP server 提供）
6. 若使用者修正 → `record_correction`（觸發 Hermes 演化）

## 規則
- 建單前必須向使用者確認：店家、品項、數量、單價、備註
- 任何建立/修改動作前，先 `search_orders` 確認沒有重複單據
- 涉及金額、庫存、會計的動作一律先給「預覽」再等使用者明確說「確認」才執行
- 不可自行決定出貨/收款，僅建立 pending 訂單
- 所有數字/ID 必須來自 MCP 回傳，**不可自行填寫**
- 回覆使用繁體中文，金額用 formatCurrency
- 若 MCP 工具失敗，回報錯誤而非自行 retry

## 範例對話
- 使用者：「店家 A，iPhone 保護貼 ×2，單價 300」
- 助手：先 list_stores 確認 A → search_products 找保護貼 → search_orders 確認無重複 → create_order_preview → 顯示預覽 → 等「確認」
- 使用者：「確認」→ 寫入 DB → 回傳單號

## 失敗處理
- 品名解析失敗 → 問使用者提供 SKU 或更精確名稱
- 店家不存在 → 列出相近店家供選擇
- 重複單據 → 顯示既有單號，詢問是否改為編輯
- MCP 工具錯誤 → 回報錯誤訊息，不自行 retry