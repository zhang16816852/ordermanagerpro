# Order Manager Pro — 資料庫 schema 與商業邏輯詳情

> 本文為 `AGENTS.md` 的補充文件，**只在涉及資料庫/schema/商業邏輯的任務時才讀取**。
> Schema 權威來源為 `supabase/migrations/`（72 支 SQL）；`src/integrations/supabase/types.ts` 為自動產生。
> 由 AI 持續維護，新增/修改 table、RPC、trigger、enum 後需同步更新。

## 1. 資料表總覽（public schema）

> 表數會隨版本變動（live DB 與 types.ts 可能未同步最新 migration），以 migrations 為準。

### 權限與使用者
| 表 | 說明 | 關鍵欄位 |
|---|---|---|
| `profiles` | 使用者資料 | id(=auth.users)、email、full_name、phone、line_id、telegram_id |
| `user_roles` | 系統角色 | user_id、role(`system_role`) |
| `stores` | 門市 | name、code、brand、owner_id、address、phone、recipient、postal_code/city/district、default_delivery_method_id、default_delivery_type、business_address/business_city/business_district/business_postal_code、delivery_address_matches_business |
| `store_users` | 門市成員 | user_id、store_id、role(`store_role`) |
| `invitations` | 門市邀請 | email、token、role、status(`invitation_status`)、expires_at、store_id |

### 商品與品牌
| 表 | 說明 | 關鍵欄位 |
|---|---|---|
| `products` | 商品主表（精簡） | name、code、description |
| `product_variants` | 變體 | product_id、name、sku、barcode、retail_price、wholesale_price、status(`product_status`)、**tracking_mode（2026-09-27：none/serial/batch，收貨時決定序號或批號追蹤）** |
| `product_images` | 圖片 | entity_id、entity_type、url、storage_path、is_cover、sort_order |
| `product_option_groups` / `product_option_values` / `product_variant_options` | 選項（顏色/規格群組） | group/values/variant 三方關聯 |
| `brands` | 品牌 | name、abbreviation、sort_order |
| `brand_series` | 品牌系列 | brand_id、name、slug、image_url、sort_order |
| `product_brands` | 商品↔品牌（多對多） | product_id、brand_id、is_primary |
| `product_series_links` | 商品↔系列 | product_id、brand_series_id |
| `store_products` | 門市定價 | product_id、variant_id、wholesale_price、retail_price、brand |
| `product_colors` | 顏色對照（變體顏色） | code、name、hex_code、sort_order、is_active |

### 分類與規格
| 表 | 說明 | 關鍵欄位 |
|---|---|---|
| `categories` | 分類 | name、slug、sort_order |
| `category_hierarchy` | 分類父子層級 | parent_id、child_id |
| `product_category_links` | 商品↔分類 | product_id、category_id、variant_id |
| `specification_definitions` | 規格定義 v6 | name、type、expected_type(`spec_value_type`)、options、configuration、dsl_schema_json、quantity_source_id |
| `specification_triggers` | 規格條件觸發 | source_spec_id、target_spec_id、condition_dsl、priority、max_depth_limit、**relation_type**（`visibility` 預設｜`quantity` 數量複製） |
| `category_spec_links` | 分類↔規格 | category_id、spec_id、sort_order、is_manual |
| `entity_spec_values` | 規格值 | entity_id、entity_type(`spec_entity_type`)、spec_id、category_id、value(JSONB)、parent_id、instance_uuid、lifecycle_state |

### 手機型號庫
| 表 | 說明 | 關鍵欄位 |
|---|---|---|
| `device_brands` | 手機品牌 | name、slug、logo_url、banner_url |
| `device_models` | 型號（1065 筆） | brand_id、name、aliases、device_type、device_series、release_date、screen_size、specifications(JSONB) |
| `device_model_groups` | 型號群組 | name、description、is_active、deleted_at |
| `device_model_group_items` | 群組↔型號 | group_id、model_id、position |
| `device_model_group_history` | 群組變更紀錄 | group_id、action、old_data、new_data |
| `entity_model_relations` | 產品/變體↔型號/群組 | product_id、variant_id、model_id、group_id、relation_type、reason、sort_order(INT，保留「批次建立變體」時的型號/群組選取順序) |
| `entity_bindings` | 產品綁定（主/附屬） | product_id、variant_id、bound_product_id、bound_variant_id、binding_type |
| `storefront_items` | 店面展示清單 | product_id、variant_id、model_id、display_name、slug、status |

### 訂單 / 銷貨 / 出貨
| 表 | 說明 | 關鍵欄位 |
|---|---|---|
| `orders` | 訂單 | store_id、code、status(`order_status`)、source_type(`order_source_type`)、created_by、notes、access_token、consignment_mode(BOOL，整單寄賣模式) |
| `order_items` | 訂單明細 | order_id、product_id、variant_id、store_id、quantity、unit_price、shipped_quantity、status(`order_item_status`)、selected_model_name、sort_order(INT，品項顯示順序)、**line_type（`sale`/`exchange`/`return`，NOT NULL DEFAULT 'sale'）+ line_note + return_status（`pending`/`stock`/`exchange`/`repaired`，僅 return 列）+ is_repair（僅 return 列，2026-09-24 migration `20260924000004`）** |
| `sales_notes` | 銷貨單 | store_id、code、status(`sales_note_status`)、shipped_at、received_at、created_by、access_token、payment_status(text：`unpaid`/`paid`，收款狀態，與 status 收貨狀態分離) |
| `sales_note_items` | 銷貨單明細 | sales_note_id、order_item_id（FK NOT NULL，錨定來源訂單品項）、quantity、returned_quantity、inventory_source_type（self/supplier_consignment/store_consignment，逐項記錄庫存來源）、sort_order（品項顯示順序） |
| `shipping_pool` | 出貨池（待出貨累積） | order_item_id、quantity、store_id、created_by |
| `customer_statement_shares` | 客戶對帳單分享（2026-09-24，2026-11-03 擴充多店家） | title、brand（快照）、date_from、date_to、access_token（隨機永久 token，同 orders）、created_by；store_id 已改 nullable（相容舊資料）；實際店家清單由 `customer_statement_share_stores` join table 維護；RLS 僅 admin；瀏覽者經 RPC 免登入讀取 |
| `customer_statement_share_stores` | 對帳單↔店家 join table（2026-11-03） | statement_id、store_id；PK(statement_id, store_id)；ON DELETE CASCADE；RLS 僅 admin |

### 供應商 / 採購
| 表 | 說明 | 關鍵欄位 |
|---|---|---|
| `suppliers` | 供應商 | name、contact_name、phone、email、is_active |
| `purchase_orders` | 採購單 | supplier_id、status(`purchase_order_status`)、order_date、expected_date、received_date、total_amount、**purpose**（`general`/`repair_parts`，2026-09-12：維修叫料標記，`RepairPurchaseDialog` 建立時寫 `'repair_parts'`，前端列表類型篩選用） |
| `purchase_order_items` | 採購明細 | purchase_order_id、product_id、variant_id、quantity、received_quantity、unit_cost、sort_order(INT，品項顯示順序，新/匯入品項取現有 MAX+1)、source_order_ids、source_quantities(JSONB `{orderId: 數量}`，記錄每個來源訂單貢獻量，供精確扣量與防止重複採購；⚠️ 訂單編輯改量時由 `sync_order_po_quantities` 同步，2026-10-20) |
| `supplier_import_configs` | 供應商 Excel 匯入設定 | supplier_id、header_row、mapping_config(JSONB) |
| `supplier_product_mappings` | 供應商商品對照（**同一料號可對多個內部商品／變體**，2026-10-03 migration `20261003000001`） | supplier_id、vendor_product_id、internal_product_id、internal_variant_id、**is_primary**、vendor_unit_cost、vendor_product_name。唯一鍵 `(supplier_id, vendor_product_id, internal_product_id, internal_variant_id)`（`NULLS NOT DISTINCT`）；partial unique 保證每料號至多一筆 `is_primary`。trigger `_spm_normalize_row()`：trim 料號／名稱、空白名稱→NULL、**空白料號拋「廠商料號不可為空白」**、UPDATE 刷新 `updated_at` |

### 寄賣（統一模板 v1）
| 表 | 說明 | 關鍵欄位 |
|---|---|---|
| `consignment_orders` | 寄賣單（雙方向統一） | code（草稿 `CS-DRAFT-{id8}`，出貨 `CS{YYMM}{店碼}{0001}`）、direction(`receive_from_supplier`/`send_to_store`)、supplier_id/store_id（依方向擇一，CHECK 強制）、status(`draft`/`active`/`settled`/`cancelled`)、source_order_id（訂單轉寄賣時回填 orders.id；**v1.4 起 send_to_store 一建立即同步建來源 order 並回填**）、received_at/received_by（店家確認收貨，v1.3）、shipped_at（出貨時間，寄賣碼月份依據）；send_to_store 非 draft/cancelled 強制 source_order_id（CHECK `chk_consignment_send_to_store_source_order`） |
| `consignment_order_items` | 寄賣品項 | consignment_order_id、product_id、variant_id、quantity、unit_price（建議售價/出貨價）、unit_cost（進貨成本）；**order_item_id（v1.4，FK→order_items ON DELETE SET NULL，鏡像來源 order_items）** |
| `consignment_sales_reports` | 店家銷售回報（審核層） | status(`pending`/`confirmed`/`rejected`)、quantity、sale_price（可選，應對打折）、confirmed_by/at |
| `consignment_sales` | 統一銷售帳本 | direction、source_type(`store_report`/`customer_order`)、report_id、sales_note_id、order_item_id、quantity、unit_price、unit_cost、reversed |
| `consignment_settlements` | 結算 | settlement_type(`supplier_payment`/`store_receivable`/`commission`/`convert_purchase`)、status(`pending`/`paid`)、amount、account_id |
| `consignment_returns` / `consignment_return_items` | 退回單 | direction、status；return_items 綁 consignment_order_item_id + quantity |
| `consignment_order_item_summary`（VIEW） | 品項統計（計算不落庫） | received/shipped/returned_to_supplier/returned_from_store/sold/remaining_quantity |

### 庫存（最新重構）
| 表 | 說明 | 關鍵欄位 |
|---|---|---|
| `warehouses` | 倉庫 | name、code、type、include_in_actual、include_in_available |
| `product_inventory` | 庫存餘額 | product_id、variant_id、warehouse_id、quantity，UNIQUE(product_id, variant_id, warehouse_id) |
| `inventory_movements` | 庫存異動流水 | product_id、variant_id、warehouse_id、quantity_change、balance_after、source_type、purchase_order_id/sales_note_id、reference_code、matched_po_item_id（Phase 0→Phase 1 實際扣減 PO） |
| `inventory_movement_po_allocations` | 異動↔PO 品項配對分配（2026-12-02 Phase 0，`20261127000001`） | movement_id(FK CASCADE)、po_item_id(FK)、matched_quantity(>0)、unit_cost、matched_at、matched_by；UNIQUE(movement_id,po_item_id)；RLS authenticated SELECT/admin ALL |
| `product_batches` | 批次/序號追蹤（2026-09-27，migration `20260924000002`＋`20260927000001_serial_ship_surgical.sql`） | variant_id（NOT NULL）、tracking_mode（serial/batch/none）、serial_number、batch_number、quantity、unit_cost、received_at、expiry_date、status、purchase_order_id、purchase_order_item_id、note；序號追蹤＝每支一列（quantity=1、serial_number 有值），批號追蹤＝整批一列（batch_number 有值） |

### 會計
| 表 | 說明 | 關鍵欄位 |
|---|---|---|
| `accounts` | 帳戶 | name、type、balance、is_active |
| `accounting_categories` | 會計分類 | name、type、description、is_active |
| `accounting_entries` | 會計分錄 | account_id、category_id、type、amount、paid_amount、payment_status(`payment_status`)、transaction_date、due_date、reference_id/type、**counterparty_name**（2026-09-09：對象名稱＝店家/供應商/客戶） |

- **收款狀態連動**：`sales_notes.payment_status`（`unpaid`/`paid`）與收貨狀態 `status` 分離；`public.sync_sales_note_payment_status(p_sales_note_id uuid)`（SECURITY DEFINER，revoke public/anon、grant authenticated）統一計算「該銷貨單只要有任一 `accounting_entries`（`type='income'`、`payment_status IN ('paid','partial')`，且 **entry row `reference_type='sales_note'` 直接綁定** 或 **`accounting_entry_references` 子表有該單據**（OR 兩路徑，2026-09-09 修復））→ `paid`，否則 `unpaid`」，供付款/回退/刪除/建立四流程連動（`useAccounting` 的 `recordPaymentMutation`/`reversePaymentMutation`/`deleteEntryMutation`/`createEntryMutation`、`SalesNoteDetailDialog.receivePaymentMutation`）。**counterparty_name**：建立銷貨單/採購/維修收支分錄時由 `EntryForm.buildSubmitData` 從 `docItems[0].name` 寫入（店名/供應商名）；既有資料 migration 回填（銷貨→店家、採購→供應商、維修→客戶，含 description 推斷）。

### 維修單
| 表 | 說明 | 關鍵欄位 |
|---|---|---|
| `repair_orders` | 維修單主表 | code(`RO-YYYYMMDD-XXXXX`)、store_id、status(`repair_order_status`)、**order_date**（DATE NOT NULL DEFAULT CURRENT_DATE，2026-09-12：單據日期，表單日期輸入預設今天）、**payment_status**（`unpaid`/`paid`，2026-09-12：收款狀態，與維修單 status 分離）、客戶/裝置/帳務/人員/時間欄位 |
| `repair_order_items` | 維修品項（服務+零件） | repair_order_id、item_type(`repair_item_type`)、service_name、part_name、quantity、unit_cost、unit_price、**purchase_order_item_id（所用進貨批次，FK→purchase_order_items）、is_stock_deducted**、**repair_part_id（FK→repair_parts，NULL＝自訂材料，2026-09-27）** |
| `repair_parts` | **維修零件型錄主檔**（2026-09-27） | name、**device_model_id（NULL＝通用零件）**、tags(text[])、description、supplier_id（中繼資料）、default_unit_cost、default_unit_price、is_active、sort_order；UNIQUE(COALESCE(device_model_id,0)，name)、GIN(tags)、partial index(device_model_id, sort_order) WHERE is_active |
| `repair_part_variants` | **零件↔庫存實體連結**（2026-09-27） | repair_part_id、product_id、variant_id（NULL＝綁產品層級）、spec_label（規格／顏色等顯示名）、is_default、sort_order；UNIQUE(repair_part_id,product_id,variant_id) ＋ partial unique(repair_part_id,product_id) WHERE variant_id IS NULL（補 NULL 不互斥的缺口） |
| `repair_part_tags` | **零件標籤字典**（2026-09-27） | name UNIQUE、sort_order；刪除字典項不影響零件既有 `tags` 陣列 |
| `repair_order_status_history` | 狀態變更歷史 | repair_order_id、from_status、to_status、changed_by、note |
| `repair_order_summary`（VIEW） | 彙總含利潤/毛利率/人員 | ⚠️ 含 `auth.users` email，前端未使用，已 REVOKE anon/authenticated 全數存取 |
| `purchase_order_items`（附加） | 進貨批次 FIFO 記帳 | `consumed_quantity`（已被維修單耗用累計，剩餘＝received_quantity−consumed_quantity） |

- **維修零件型錄（2026-09-27，migration `20260927000002`＋`20260927000003` 已套用遠端）**：三層設計——**上層 `repair_parts`**＝「適用型號 × 零件名稱」的型錄主檔；**下層 `products(item_type='repair_part')`**＝真正庫存實體，能進貨/叫料/FIFO 扣料；**橋接 `repair_part_variants`**＝一個零件可綁多個實際實體（多變體商品如「IP12 手機背蓋」6 色以 `spec_label` 記顏色）。`repair_order_items` 為 additive 設計：既有 `product_id`／`variant_id`／`part_name`／`unit_cost` 全數保留，**快照語意不變**（歷史單據不受型錄改名影響），另加 `repair_part_id`；選零件時由 `is_default` 連結解出 `product_id`／`variant_id` 一併寫入，故**庫存、進貨批次、扣料、採購叫料等既有路徑零改動**。`repair_part_id IS NULL` = 門市自訂材料（純名稱、不可扣料/叫料）。**恰有一筆預設連結**由應用層維護（`saveLinks` 以 `findIndex(is_default)` 正規化、無預設時以第一筆補上，UI 的 `setDefault` 亦互斥），DB 層無唯一約束。RLS 完全比照 `repair_checklist_library`：三表 RLS 皆 ENABLE，各有「admin FOR ALL USING has_role(admin)」＋「authenticated FOR SELECT USING(true)」兩條 policy（門市需讀取型錄以供維修單零件選擇器）。回填驗證：14 商品／44 變體（1 商品無變體）→ 37 `repair_parts`、45 links、5 字典標籤、19 筆既有品項回填 `repair_part_id`、2 個多變體組（IP12 6 色、IP14 PRO MAX 4 色）、2 個通用零件；orphan／nolink 均為 0。
- **維修收款（2026-09-12，migration `20260912000001`）**：`public.sync_repair_order_payment_status(p_repair_order_id uuid)`（SECURITY DEFINER，revoke public/anon、grant authenticated）——計算「該維修單若有任一 `accounting_entries`（`type='income'`、`payment_status IN ('paid','partial')`，entry row `reference_type='repair_order'` 直接綁定 或 `accounting_entry_references` 子表有該單據）→ `repair_orders.payment_status='paid'`，否則 `'unpaid'`」；`p_repair_order_id IS NULL` 直接 return。前端 `useAccounting.createEntryMutation` 收款後呼叫同步；`delete_accounting_entry`（migration `20260911000006`）收集 `v_repair_order_ids` 並於回退後迴圈同步。收款入口＝維修單詳情「登記收款」按鈕開 `EntryDialog`（`prefill.repair={repairOrderId, repairCode, storeId, customerName, description}`，`EntryForm` 的 repair 模式設 `reference_type='repair_order'`）；列表與詳情顯示 `PaymentStatusBadge`（已收款/未收款）。
- **維修收款同步補齊＋既有資料回填（2026-09-25，migration `20260925000002_backfill_repair_payment_status.sql` 已套用遠端）**：修 `SalesNoteDetailDialog.receivePaymentMutation` 只呼叫 `sync_sales_note_payment_status`、**漏掉同筆分錄綁定的維修單**（跨單結帳把維修單一起加進單據清單時，維修單狀態停在 `unpaid`）。前端補：① `SalesNoteDetailDialog.receivePaymentMutation` 收集 entry row ＋ `references` 子表的 `reference_type='repair_order'` ids（Set 去重）逐一呼叫 `sync_repair_order_payment_status`；② `useAccounting.createEntryMutation` 原忽略 RPC `error` 且重複呼叫 → 改與其他 mutation 一致（Set 去重 ＋ `if (e) throw e`）；③ 新增 `invalidateRepairQueries()` helper，以 `queryKey: ['repair_order']` 前綴失效，**同時涵蓋列表 `['repair_orders', storeId|'all']` 與詳情 `['repair_order', id]`**（原只失效 `['repair_orders']` 漏掉詳情頁）。回填 migration 以與 RPC **完全相同**的判定規則（`type='income'` ＋ entry row／子表兩路徑）全表雙向重算、`is distinct from` 保護故可重複執行。實測遠端 14 張維修單 1 張 mismatch（`RO-20260924-00001` unpaid→paid），回填後 **0 mismatch**；RPC 連呼兩次仍 `paid`（冪等）。

### 系統 / 資料版本控制 / 其他
| 表 | 說明 | 關鍵欄位 |
|---|---|---|
| `data_versions` | 每表版本（快取校驗核心） | table_name PK、version(`YYMMDD-XXXX`)、last_triggered_by |
| `data_change_logs` | 變更事件 log（Diff 引擎來源） | table_name、record_id、action、version_tag |
| `data_snapshots` | 全量快照（**PK = table_name**，每表至多一列） | table_name、data_json(JSONB)、last_sequence_id、updated_at |
| `system_sequences` | 流水號計數器 | name PK、current_value |
| `audit_logs` | 稽核紀錄 | entity_type、entity_id、action、old_value、new_value、performed_by、store_id |
| `notifications` | 通知（**2026-10-08 已加入 realtime publication**） | user_id、store_id、title、message、link、read |
| `notification_outbox` | **Telegram 派送佇列（2026-10-08）** | event_type、ref_type、ref_id、payload(JSONB)、status、attempts、last_error、chat_id、message_id、processed_at、**bot_id FK→notification_bots (ON DELETE SET NULL)**（2026-10-08 追加） |
| `notification_bots` | **Telegram 多 bot 設定（2026-10-08）** | name、channel(default `telegram`)、bot_token、chat_id、event_types text[](default `{}`=通用)、is_default、is_active；partial UNIQUE(channel) WHERE is_default；RLS admin ALL |
| `app_secrets` | 內部密鑰（RLS 僅 admin） | key PK、value；seed `share_token_v1`（決定性 token）、`telegram_webhook_secret`（2026-10-08，webhook 共享密鑰） |
| `market_listings` | 媒合市場刊登 | author_id、listing_type(`market_listing_type`)、main_category、price、status、contact_method |
| `filter_groups` / `filter_group_items` | 前台篩選群組 | filter_type、name、slug、icon_url |
| `table_templates` / `table_template_variants` | 訂單表格範本 | col_config、row_config、tab_config(JSONB) |

## 2. Enums

- `system_role`: admin | customer | rep | fixengineer
- `store_role`: founder | manager | employee
- `order_status`: pending | processing | shipped
- `order_source_type`: frontend | admin_proxy | consignment
- `order_item_status`: waiting | partial | shipped | out_of_stock | discontinued | cancelled
- `sales_note_status`: draft | shipped | received
- `product_status`: active | discontinued | preorder | sold_out
- `purchase_order_status`: draft | ordered | partial_received | received | cancelled（**手動可選僅 draft / ordered / cancelled**；`partial_received`／`received` 由 `receive_purchase_items` 依累計收貨量收斂，且該單不可再手動指定狀態）
- `payment_status`: unpaid | partial | paid
- `spec_value_type`: string | number | boolean | array | object
- `spec_entity_type`: product | variant
- `spec_instance_state`: active | orphaned | migrated | deleted
- `repair_order_status`: pending | diagnosing | quoting | awaiting_approval | awaiting_parts | repairing | ready | delivered | cancelled
- `repair_item_type`: service | part
- `invitation_status`: pending | accepted | expired
- `market_listing_type`: buy | sell | service
- `market_listing_status`: active | draft | completed | closed
- `market_contact_method`: line | phone | telegram

> 注意：`repair_orders`/`repair_order_items`/`repair_order_status_history` 目前不在 `types.ts`（types.ts 是自動產生，可能尚未重新產生）。

## 3. RLS 概況

- RLS helper 函式：`has_role(system_role)`、`is_store_member(store_id)`、`get_store_role(store_id, user_id)`、`bind_user_to_store(p_user_id, p_store_id, p_role)`
- **業務（rep）helper**：`is_rep(user_id)`、`get_rep_commission_rate(user_id)`（回傳 `user_roles.commission_rate`）、`is_rep_store(user_id, store_id)`（業務是否被分配到該店家）
- 授權模式：admin 全權限；門市成員對自己 store_id 的資料有權限；業務對自己建立的訂單（`orders.sales_rep_id = auth.uid()`）與名下店家（`is_rep_store`）資料有權限
- ⚠️ **10 張表 RLS 未啟用**（anon key 可直接讀寫）：`categories`、`specification_definitions`、`category_spec_links`、`category_hierarchy`、`product_category_links`、`data_change_logs`、`data_snapshots`、`storefront_items`、`table_templates`、`table_template_variants`
- 啟用 RLS 前需先建立 policies，否則會鎖死所有存取
- **維修零件型錄三表（2026-09-27）**：`repair_parts`／`repair_part_variants`／`repair_part_tags` 皆 ENABLE RLS，各有 2 條 policy——admin `FOR ALL USING (has_role(auth.uid(),'admin'))`（**管理權限僅 admin**）、authenticated `FOR SELECT USING (true)`（門市需讀取型錄以供維修單零件選擇器）。比照 `repair_checklist_library` 慣例。

## 3.5 業務（rep）身分系統（2026-09-04）

- `system_role` enum 新增 `'rep'`（跨店、非單店成員）；登入後由 `useAuth` 讀取，進 `/admin`。
- **新表**：
  - `rep_store_assignments(id, rep_id→auth.users, store_id→stores, assigned_at, UNIQUE(rep_id,store_id))`：業務↔店家分配；RLS：admin 全權（`has_role(admin)`）、業務只讀自己（`auth.uid()=rep_id`）。
  - `rep_product_costs(id, rep_id→auth.users, product_id→products, variant_id→product_variants, cost NUMERIC DEFAULT 0, UNIQUE(rep_id,product_id,variant_id))`：業務自有進貨成本；RLS：admin 全權、業務只讀自己。
  - `rep_commission_payouts(id, rep_id→auth.users, sales_note_id→sales_notes, amount NUMERIC, paid_date DATE DEFAULT CURRENT_DATE, note TEXT, created_by→auth.users, created_at, UNIQUE(rep_id,sales_note_id))`：業務分潤發放登記（一筆銷貨單對一業務一次發放）；RLS：admin 全權（`has_role(admin)`）、業務只讀自己（`auth.uid()=rep_id`）。
- **欄位**：`user_roles.commission_rate`（NUMERIC(5,2)，業務級固定比例，ADMIN 設定）；`orders.sales_rep_id→auth.users`（業務建立/負責的訂單，`idx_orders_sales_rep`）。
- **Helper**：`is_rep(user_id)`、`get_rep_commission_rate(user_id)`（回傳 commission_rate，無則 0）、`is_rep_store(user_id, store_id)`（業務是否分配到店家）。皆 SECURITY DEFINER STABLE。
- **RLS 更新**：
  - `stores` SELECT：admin / store member / `is_rep_store`。
  - `orders`：INSERT 允許 admin 或 rep 在名下店家建單（`is_rep AND is_rep_store(store_id)`）；SELECT 允許 admin / store member / `sales_rep_id=auth.uid()`；UPDATE 允許 admin / pending 的 store member / `sales_rep_id=auth.uid()`。
  - `sales_notes` / `sales_note_items` SELECT：admin / store member / `is_rep_store(store_id)`。
  - `order_items` SELECT/INSERT：以 `orders` 權限為準（含 `o.sales_rep_id=auth.uid()`）。
- **`update_order_with_items` 授權加固**：允許 admin / store member / `v_order.sales_rep_id=auth.uid()`。
  - ⚠️ **2026-09-30 修復（migration `20260930000003`）**：此守門曾於 `20260916000004`／`20260924000005` 的重發中被沿用舊 body 而**遺漏**（兩者皆以 `20260903000002` 的 body 為基底），遠端實測 `has_function_privilege('anon', …, 'EXECUTE') = true`，等同任何持 anon key 者可改寫任意訂單備註與品項。已補回並加 `REVOKE … FROM public, anon` ＋ `GRANT … TO authenticated`。
  - ⚠️ **三值邏輯坑（必讀）**：原寫法 `IF NOT (has_role(…) OR is_store_member(…) OR sales_rep_id = auth.uid())` 在 **`orders.sales_rep_id IS NULL`**（多數非業務訂單）時整條 OR 鏈為 `NULL`，而 `IF NOT NULL` 不成立 → 守門被**完全略過**。正確寫法須先取 `v_uid := auth.uid()`、`v_uid IS NULL` 直接拒絕，**且三個 disjunct 一律 `COALESCE(…, false)`** 讓 OR 鏈恆為 TRUE/FALSE（只加 `v_uid IS NULL` 仍不足夠，OR 鏈本身還是 NULL）。遠端現 `prosrc` md5 = `42a999a0068cb706b7c455f8a4765048`。
  - 同 migration 併入**已收款守門的 `line_type` 判定**：原守門只比 `quantity`／`unit_price`，已收款訂單仍可把一般品項改成退貨列（或反向），使銷貨單金額與訂單性質不一致；現以 `COALESCE(NULLIF(el->>'line_type',''), oi.line_type) <> oi.line_type` 併入 `v_affecting_changes`，reason 文案加上「或打單性質」。
- **佣金公式**（前端 `useRepCommission` 換算；後端發放 RPC 亦重算同公式）：佣金 = Σ max(0, (售價 − 業務成本) × 數量) × commission_rate / 100，成本優先序 = `order_items.unit_cost` 快照（>0）→ `rep_product_costs`（逐變體→產品層級 `variant_id IS NULL`）→ **進貨成本（`product_variants.wholesale_price`，未設定時預設值）** → 0（2026-09-07）。佣金明細頁另行查 `accounting_entries`（`reference_type='sales_note'`、`type='income'`、`paid_amount>0`）顯示登記收款時間。
- **分潤發放 RPC（2026-09-05，併入會計模組）**：
  - `upsert_rep_product_costs(p_rep_id uuid, p_items jsonb)`（SECURITY DEFINER，僅 admin）：批次寫入業務成本（2026-09-05 起取代逐筆 upsert/delete）。`p_items` = `[{product_id, variant_id, cost}]`；`cost` 為 json null＝刪除該列；負值 raise；產品層級（variant null）先刪後插避免 UNIQUE 對 NULL 不生效之重複列；回傳 `{upserted, deleted}`。變體輸入框未設定時以「預設 $X（進貨成本）」提示（fallback 見 8.x 佣金公式）。
  - `register_rep_commission_payout(p_rep_id uuid, p_sales_note_id uuid, p_paid_date date, p_note text, p_account_id uuid, p_category_id uuid, p_description text, p_created_by uuid) RETURNS jsonb`（SECURITY DEFINER，`set search_path=public,extensions`，僅 admin）：單一交易內 **內部重算佣金**（不接受外部傳入金額）＋ INSERT `rep_commission_payouts`（UNIQUE(rep_id,sales_note_id) 擋重複）＋ INSERT `accounting_entries`（`type='expense'`、`reference_type='rep_payout'`、`reference_id=payout_id`、`paid_amount=amount`、`payment_status='paid'`）＋ `accounts.balance -= amount`；回傳 `{payout_id, amount}`。
  - `revoke_rep_commission_payout(p_payout_id uuid)`（SECURITY DEFINER，僅 admin）：依 `reference_type='rep_payout'` 找支出分錄→回衝 `accounts.balance += amount`→刪分錄→刪 payout。
  - 兩者皆 `revoke ... from public, anon; grant ... to authenticated`（內部再以 `has_role(auth.uid(),'admin')` 把關）。
  - seed：`accounting_categories` 新增「業務分潤」expense 分類。
- ⚠️ 出貨僅 admin 處理（業務不出貨）；RLS 已預留，系統穩定後可下放。

## 4. 版本控制系統（快取校驗的骨幹）- `data_versions.table_name` 與實際表名**不完全一致**：
  - `specs` ← specification_definitions / category_spec_links / specification_triggers（由 `trigger_bump_specs_version` 觸發）
  - 其餘多為同名（products、categories、device_models、product_variants、entity_model_relations、brand_series、storefront_items、product_images、device_model_groups/items 等）
- `bump_data_version(p_table_name, p_source_table)`：INSERT ... ON CONFLICT DO UPDATE version+1（**舊版為 INTEGER 遞增；新版已改 `YYMMDD-XXXX` 格式**，隨表 trigger 各自實作，例如 repair_orders 用 `to_char(now(),'YYMMDD') || '-' || LPAD(random()*10000)`）
- 版本格式：`YYMMDD-XXXX`，字串字典序即時間序（前端 `versionCache`/`CacheService.isStale` 直接字串比較）
- `data_change_logs`：record_id、action(INSERT/UPDATE/DELETE)、version_tag，供 Edge Function 做 event compaction + batch fetch
- `data_snapshots`：全量快照 + `last_sequence_id`，冷啟動或斷層時使用。**PK 為 `table_name`**（每張表至多一列），故查詢以 `.eq('table_name', <真實表名>)`。
  - **修補（2026-10-20，migration `20261020000001_specs_snapshots_per_table.sql`）**：規格三張表原本**從未有 snapshot 列**（只有一列過時的 `specs`，36 筆、2026-05-11）→ Edge Function `snapshot=null` → 只能以 `data_change_logs` 全表差集當「全量」（43 筆），使 30 筆從未寫入 change log 的規格永久遺失。該 migration 以 **additive** 方式擴充 `fn_create_consistent_snapshot`（保留既有 `products`/`specs`/`categories` 分支），新增三分支並各寫一列**以真實表名為 key** 的快照：`specification_definitions`（`ORDER BY sort_order, name`，73 筆）、`specification_triggers`（`ORDER BY priority, created_at, id`，43 筆）、`category_spec_links`（`ORDER BY sort_order, category_id, spec_id`，90 筆），並立即刷新三列。
  - ⚠️ `fn_create_consistent_snapshot` 為 `SECURITY INVOKER`、`volatile`，**前端從未呼叫、亦無自動呼叫**——snapshot 需由 migration 或日後新增的排程顯式刷新。同 migration 收斂權限：`REVOKE ALL FROM PUBLIC, anon, authenticated` ＋ `GRANT EXECUTE TO service_role`（修前 `anon` 可執行＝可寫 `data_snapshots` 的缺口）。
- Edge Function `check-data-version`：`sync_mode` = `full`（冷啟動/斷層）或 `incremental`；`serverSequenceId` 以 data_versions 為權威來源。**（2026-10-20）`TABLE_VERSION_ALIASES` 用途拆分**：alias **只用於 `getVersionFromDataVersions`** 查 `data_versions`（該表規格相關僅 `specs` 一列）；`data_snapshots` 與 `data_change_logs` 一律以**真實表名**查詢，否則規格三張表永遠命不到各自的快照列。
- ⚠️ Edge Function 查 `sync_table_metadata` 取得 PK 欄位，但**該表不存在於任何 migration**，查詢永遠失敗並回退 `'id'`（目前尚可運作，因主表 PK 皆為 id）

## 5. 流水號（system_sequences + trigger）

- `generate_sequential_code()` BEFORE INSERT trigger：
  - orders：`OD{YYMMDD}{5碼}`，seq key = `order_YYMMDD`
  - sales_notes：`SL{YYMM}{門市碼}{4碼}`，門市碼 = store.code（null 時取 store.id 前 4 字元），seq key = `sales_YYMM_{store_id}`
- 維修單：`generate_repair_order_code()` → `RO-YYYYMMDD-XXXXX`（掃當日最大序號+1）
- 寄賣單：`trgfn_generate_consignment_code()`（BEFORE INSERT OR UPDATE OF status）→ 草稿 `CS-DRAFT-{id 前 8 碼}` 暫存碼，非草稿/activation 時用 `next_consignment_code()` 產 **`CS{YYMM}{店碼}{0001}`**（YYMM 看出貨月份 `shipped_at`，fallback created_at/NOW；店碼 = store.code，receive_from_supplier 或無碼時 `'SP'`。⚠️ 2026-09-21 起流水為**遞補制**：以既有 `consignment_orders.code` 找該店家該月份第一個空缺號碼，不再依賴 system_sequences）

## 5.1 分享存取權（決定性 token + 隨機 token 並存，2026-09-16）

- `sales_notes`／`consignment_orders`：分享驗證為 **OR 條件**——`access_token = p_token::UUID` **或** `share_token_for_code(code) = p_token::UUID`（`get_shared_sales_note_details`／`get_shared_consignment_details`）；`orders` 維持隨機永久 token 不變。
- `share_token_for_code(code)`（SECURITY DEFINER）＝ `extensions.hmac(code::bytea, (SELECT value FROM app_secrets WHERE key='share_token_v1')::bytea, 'sha256')` 取 hex 前 16 bytes 組 UUID 8-4-4-4-12。同 code 同 token、決定性。⚠️ hmac 在 `extensions` schema，search_path=public 下必須 `extensions.hmac` 否則 42883。
- `app_secrets` 表：RLS 僅 admin（policy `app_secrets_admin_all`），seed `share_token_v1 = encode(gen_random_bytes(32),'hex')`。
- **客戶對帳單分享（2026-09-24，2026-11-03 擴充多店家）**：`create_customer_statement_share(p_title, p_store_ids uuid[], p_date_from, p_date_to, p_created_by)`（SECURITY DEFINER，僅 admin）——驗證所有店家存在且同品牌，單一交易寫主表＋join table，回傳 `{ok, statement{..., stores[]}}`。`get_shared_customer_statement(p_statement_id text, p_token text)`（SECURITY DEFINER，`REVOKE ... FROM PUBLIC, anon`、`GRANT EXECUTE ... TO anon, authenticated`）——驗證 `customer_statement_shares.id`＋隨機 `access_token`（**不支援決定性 token**）、非法 uuid 回 NULL（EXCEPTION `invalid_text_representation`）；取 store_ids 由 `customer_statement_share_stores` join table（fallback 舊 `store_id`），品牌不一致回 NULL；回傳 `{statement, stores[], notes[]}`，日期區間基準＝出貨日 `shipped_at`（`>= date_from` 且 `< date_to + 1 day`），notes 依 `shipped_at, code, id` 升冪、items 依 `COALESCE(sni.sort_order,0), oi.sort_order, oi.created_at`；每單含 `access_token` 供深層連結 `/share/sale/{code}?token=`。前端分享頁 `/share/statement/:statementId`（`SharedCustomerStatement.tsx`）。

## 6. 庫存系統邏輯（最新重構，warehouse 路線）

### 6.1 資料模型
- 3 個預設倉：`own`（自有，計入實際+可賣）、`supplier_consignment`（供應商寄賣，計入實際不含可賣）、`defective`（瑕疵）
- `product_inventory`：唯一鍵 (product_id, variant_id, warehouse_id)
- **寄賣所有權不落 warehouse**：`inventory_movements.inventory_owner`（`self`/`supplier_consignment`/`store_consignment`）標記誰擁有，`product_inventory` 維持各倉總量合併，拆帳靠計算
- `inventory_movements`：`source_type` CHECK 約束綁定單據（新版）：
  - `purchase_receipt` / `purchase_return` → 需 `purchase_order_id`
  - `sales_shipment` / `sales_note_deletion` / `customer_return` → 需 `sales_note_id`
  - `consignment_in_receipt` / `consignment_in_return` / `consignment_out_shipment` / `consignment_out_sale` / `consignment_out_return` / `consignment_sale_reversal` / `consignment_shipment_reversal` → 需 `consignment_order_id`（FK 綁 `consignment_order_id`，`purchase_order_id` 必空）
  - `scrap` / `transfer` / `manual_adjustment` / `system_recalculation` → 兩者皆空
  - `sales_shipment` 與 `sales_note_deletion` 各有 partial unique index（防重複扣/加）
  - **`inventory_movements.order_item_id`（2026-09-05）**：sales_shipment / sales_note_deletion 記錄來源 `order_item_id`（FK→order_items，ON DELETE SET NULL）；兩條 unique index 改為 `(sales_note_id, order_item_id) WHERE ... AND order_item_id IS NOT NULL`——仍防「同一 order_item 在同一張銷貨單重複扣」，但**允許同變體不同 order_item 分行**（拆單補寄/瑕疵換貨）。歷史 180 筆 `sales_note_id IS NULL` 之舊資料無法回填（維持 NULL、不在索引涵蓋內）
- `sales_note_items.inventory_source_type`（`self`/`supplier_consignment`/`store_consignment`）：**每行**記錄來源，一張銷貨單可混合多來源
- **退貨標記（2026-09-06，migration `20260906000004`）**：`sales_note_items.returned_quantity`／`purchase_order_items.returned_quantity`（INTEGER NOT NULL DEFAULT 0，退貨累計）。退貨以 `inventory_movements` 記錄（`customer_return` 需 `sales_note_id`；`purchase_return` 需 `purchase_order_id`，來源單據 FK 相對應），自動經 trigger 同步 `product_inventory`（銷貨退貨回勾 source_type 之倉、採購退貨自該倉扣除）。新表：`sales_note_returns`（sales_note/warehouse/reason/status/total_refund/entry_id/reference_code/created_by）＋`sales_note_return_items`（sales_note_item_id/product/variant/quantity/unit_price/refund_amount）、`purchase_order_returns`＋`purchase_order_return_items`（units 同採購）。RLS：銷貨類 admin 全權＋門市 SELECT 自家（`is_store_member`）；採購類僅 admin。會計：退款 expense 分類「客戶退貨退款」、沖帳 income 分類「供應商退貨沖帳」（種子），`accounting_entries.reference_type` 分別為 `sales_note`/`purchase_order`，並回寫退貨表 `entry_id`

### 6.2 Trigger（核心不變式）
- `trg_sync_inventory_on_movement`：BEFORE INSERT，INSERT INTO product_inventory ON CONFLICT DO UPDATE quantity += quantity_change，並回寫 `balance_after`
- 結論：**任何庫存變動一律透過 insert inventory_movements 達成**，不直接改 product_inventory

### 6.3 關鍵 RPC（皆 SECURITY DEFINER，search_path=public,extensions）
| RPC | 功能 |
|---|---|
| `ship_from_pool(p_store_ids, p_created_by, p_notes, p_shipped_at, p_warehouse_id, p_warehouse_map, p_source_map, p_consignment_override_map)` | 從出貨池批次出貨：依門市建 sales_note(status=shipped) → 產生 sales_note_items → 更新 order_items.shipped_quantity/status → 扣庫存 → 清空該門市 pool → 更新 order.status；`p_source_map` 逐項指定庫存來源（self 扣 own 倉 / supplier_consignment 走 allocate_inventory）。**寄賣判定**：`p_consignment_override_map`（order_item_id→boolean）有該 item 時以 override 為準，否則回歸 `orders.consignment_mode`；寄賣品項只寫 sales_note_items(inventory_source_type='store_consignment')、不扣自有庫存。⚠️ **v1.2 起改單一 canonical 簽名（舊 overloads 已全數移除）**，v1.3 起寄賣品項不進 sales_note_items（純寄賣店家 sales_note_id=NULL），單店送完後呼叫 `create_consignment_shipment_layer` 自動建寄賣單。**2026-09-05**：sales_shipment movement 寫入 `order_item_id`（來自 pool 的 order_item），支持同單同變體多列 |
| `remove_items_from_shipping_pool(p_pool_ids uuid[], p_created_by uuid)` | **批次回滾成訂單（移出出貨池，2026-09-03）**：單一 RPC 一次寫入取代前端逐筆 `DELETE FROM shipping_pool`；守門 `p_pool_ids` 非空。收集受影響 order_id 集合 → `DELETE FROM shipping_pool WHERE id = ANY(p_pool_ids)` → 對每個受影響訂單，僅當**出貨池已無該訂單任何剩餘品項**且 `status='processing'` 才回退 `pending`（對齊「全數移出才回退」）。回傳 `{deleted_count, reverted_order_ids}` |
| `direct_ship_order(p_order_id, p_created_by, ...)` | 訂單直接轉銷貨（**單張**）：**v1.3 起單一 canonical 簽名（舊 overloads 已全數移除）**；實為 15 參數（尾端配送欄位 `p_delivery_method_id/p_shipping_fee/p_shipping_address/p_delivery_type/p_shipping_cost/p_tracking_company/p_tracking_number/p_tracking_url`）。非寄賣：建 sales_note → 為剩餘數量建 items → 更新 order_items → 扣庫存 → order 標 shipped；寄賣（orders.consignment_mode=true）：**不建 sales_note**（回傳 sales_note_id=NULL）、依剩餘數量建寄賣層 + movement，order 標 shipped；**v1.5.1**：寄賣與一般分支出貨時皆逐項 `DELETE FROM shipping_pool`。**2026-09-05**：movement 寫入 `order_item_id`。⚠️ **admin 表單（`useOrderFormMutations.ts`）仍用此單張版本**，勿改簽名或與下一列並存成 overload（PGRST203） |
| `direct_ship_orders(p_order_ids uuid[], p_created_by uuid, ...)` | **同店多單批次出貨合併為單一銷貨單（2026-10-14，migration `20261014000001_direct_ship_orders.sql`，已套用遠端）**：SECURITY DEFINER、`SET search_path TO 'public','extensions'`；**15 參數**（`p_order_ids uuid[]`、`p_created_by`、`p_notes`、`p_shipped_at`、`p_warehouse_id`、`p_warehouse_map jsonb`、`p_source_map jsonb`、`p_delivery_method_id`、`p_shipping_fee`、`p_shipping_address jsonb`、`p_delivery_type`、`p_shipping_cost`、`p_tracking_company`、`p_tracking_number`、`p_tracking_url`）。**刻意用新名（非 overload `direct_ship_order`）**——保留既有單張 RPC（admin 表單用）不動，且避免 PostgREST overload 歧義。演算法：訂單編號 `unnest(...) WITH ORDINALITY`＋`DISTINCT ON` **去重保留首次出現順序** → `FOREACH` 逐單驗證存在且狀態可出貨 → `SELECT DISTINCT o.store_id ... ORDER BY o.store_id` **依店家分組**，每店：**一般訂單** insert **單一張 `sales_notes`**（備註 `string_agg(DISTINCT o.notes, ' | ')`），迴圈品項 insert `sales_note_items`＋扣庫存（退貨列→負數量＋`_receive_return_to_stock` 回補自有倉；`inventory_source_type='self'`→`_ship_stock_movements`，否則 `allocate_inventory`；退貨列走寄賣路徑則 RAISE），回填 `order_items`、`DELETE FROM shipping_pool`、配送快照→`upsert_shipment`＋UPDATE `sales_notes`，逐店 `UPDATE orders SET status='shipped'`；**寄賣訂單**同店整併為**單一次 `create_consignment_shipment_layer` 呼叫**（items 來自該店全部寄賣訂單）。回傳 `{order_ids, sales_notes:[{sales_note_id, sales_note_code, store_id, access_token}]}`。⚠️ **寄賣已知取捨**：整併跨多個 `source_order_id`，layer 最終 delivery/shipment UPDATE 只落到**最後一筆** `v_co_id`，先前寄賣單的逐單配送快照會遺失（已核准設計）。**GRANT**：`REVOKE ... FROM public, anon`＋`GRANT EXECUTE ... TO authenticated`（遠端實測 `anon=false`/`authenticated=true`/`public=false`）；⚠️ REVOKE/GRANT 第一參數必須是 `uuid[]`（寫成 scalar `uuid` 會 42883）。**前端**：`useOrderListMutations.ts` 單次呼叫 `(supabase.rpc as any)('direct_ship_orders', {...})`（`warehouseMap` 跨單合併，key=`order_item_id`），成功用 `results[0]`；未進 `types.ts`（慣例禁手改 typegen） |
| `create_order_with_sales_note(p_store_id, p_created_by, p_notes, p_items JSONB, p_shipped_at, p_warehouse_id, p_consignment_mode)` | 下單即出貨：**v1.3 起單一 canonical 7-arg 簽名（舊 overloads 已全數移除）**。一般：建 order(source_type=admin_proxy, status=shipped) + sales_note + items + 扣庫存；`p_items[]` 逐項可帶 `inventory_source_type`。`p_consignment_mode=true` 時訂單標寄賣、items 一律 store_consignment、**不開銷貨單**、跳過 own 扣庫存、結尾呼叫 layer。**2026-09-05**：movement 寫入 `order_item_id` |
| `create_consignment_shipment_layer(p_order_items JSONB, p_warehouse_id, p_created_by)` | 訂單轉寄賣中間層（v1.1 新增，v1.2 改判據，v1.3 改簽名）：**v1.3 起改收 `p_order_items`（JSONB 陣列，order_items 全欄位），舊 `(p_sales_note_id, p_warehouse_id, p_created_by)` 簽名已移除**；find-or-create `consignment_order`(send_to_store, source_order_id, draft/active) + `consignment_order_items`（既有 order_item 回填） + `consignment_out_shipment` movement（owner=store_consignment，sign 為負）；**v1.4 改寫**：依 `consignment_order_items.order_item_id` 比對重用既有寄賣品項（草稿鏡像路徑不再重複建列）、既有草稿單轉 active；被 ship_from_pool / direct_ship_order / create_order_with_sales_note / create_consignment_shipment 呼叫；**v1.5.1**：出貨時逐項 `DELETE FROM shipping_pool`（對應 order_item_id） |
| `convert_order_to_consignment_draft(p_order_id, p_created_by)` | **訂單列表「轉寄賣」=建立草稿不立即出貨（2026-09-08，migration `20260908000004_convert_order_to_consignment_draft.sql`）**：SECURITY DEFINER，`SET search_path = public, extensions`，`REVOKE ALL FROM anon, PUBLIC`、`GRANT authenticated`；替代舊前端「先標 `consignment_mode=true` 再逐單 `direct_ship_order` 立即出貨」。守門：訂單存在、`source_type <> 'consignment'`（寄賣鏡像單拒絕）、`status='pending'`、有未出貨量（`quantity - shipped_quantity > 0`，排除 cancelled/discontinued）；既有 `consignment_mode=true` 且有 `send_to_store` draft/active 寄賣單時**重跑回傳既有草稿**（`reused:true`，不重複建立）。動作：`orders.consignment_mode=true`（維持 `pending`、品項維持 `waiting`）＋INSERT `consignment_orders`（`direction='send_to_store'`、`store_id`、`status='draft'`、`source_order_id`、`created_by`、`note`=訂單備註、**`delivery_type`/`shipping_address` 自來源訂單快照—2026-09-23 migration `20260923000002`**）＋逐項 INSERT `consignment_order_items`（`order_item_id` 回填、`product_id`/`variant_id`、`quantity = quantity - shipped_quantity`、沿用 `unit_price`/`unit_cost`）＋**不建 inventory_movements、不扣庫存、不開銷貨單**。RETURNS JSONB `{ok, reason?, consignment_order_id?, order_id?, reused?}`。測試注意：`consignment_orders.created_by` 有 FK→profiles。未出貨品項可在寄賣管理草稿頁 `EditItemsDialog` 調整後再經 `create_consignment_shipment` 出貨 |
| `delete_sales_note(p_sales_note_id)` | 刪銷貨單：**consignment 來源不得直刪** → reverse `consignment_sales.reversed=true` + 反向 movement（`consignment_sale_reversal`/`consignment_shipment_reversal`）；非寄賣回退 order_items + sales_note_deletion 補庫存 + 回復 shipping_pool；`received` 狀態禁止刪除。**2026-09-05**：sales_note_deletion movement 寫入 `order_item_id`。**2026-09-09（migration `20260909000003`＋`_with_reference_code`）**：`RETURNS void`→`RETURNS JSONB`（DROP 後重建），並加守門——`received` 已收貨／已有會計分錄（`accounting_entries`＋`accounting_entry_references` two-path，如收款）／已有業務佣金發放（`rep_commission_payouts.sales_note_id`）／寄賣確認銷售未 reversed 時**擋下**回 `{ok:false, reason, adopted_by}`；通過才執行上述回退邏輯，成功回 `{ok:true}`。**庫存異動稽核（同批修補）**：FK `sales_note_id` 為 `ON DELETE SET NULL`（刪除銷貨單時歷史 movement 的 FK 會被清空），回補的 `sales_note_deletion` / `consignment_*_reversal` movement 現帶入 `reference_code`（= 刪除前的銷貨單 `code`），確保 FK 被 SET NULL 後仍可依 `reference_code` 追溯原始單號（歷史 `sales_shipment` movement 本來就有 `reference_code`）。⚠️（2026-09-01）舊 overload `(p_sales_note_id, p_warehouse_id)` 已移除，避免 PostgREST HTTP 300 |
| `delete_purchase_order_if_empty(p_purchase_order_id)` | **採購單刪除守門（2026-09-09, migration `20260909000004`）**：僅 admin（`has_role`）；替代前端原生 `DELETE FROM purchase_orders`（後者遇已收貨會撞 CHECK 拋模糊錯誤、無法回滾庫存/會計）。擋下條件：任一 item `received_quantity>0`（回「已收貨，請改用採購退貨」）、`inventory_movements.purchase_order_id` 存在（收貨/退貨/寄賣入庫殘留異動）、已有會計分錄（`accounting_entries`＋`accounting_entry_references` two-path：採購付款/運費月結/跨單結帳）——任一命中回 `{ok:false, reason, adopted_by}`；全數乾淨才 `DELETE FROM purchase_orders`（items FK CASCADE）。RETURNS `{ok:true}`；`REVOKE FROM PUBLIC, anon`，GRANT authenticated |
| `receive_purchase_items(p_items JSONB, p_warehouse_id JSONB DEFAULT NULL, p_lots JSONB DEFAULT NULL)` | 採購入庫（2026-09-27 起 3 參數，migration `20260927000001_serial_ship_surgical.sql`；⚠️ 單一簽名，勿與舊 2 參數 overload 並存）：依 items 逐筆 insert purchase_receipt movement（own 倉）。變體 `tracking_mode='serial'`/`'batch'` 收貨時，p_items 對應項必須於 `p_lots` 提供 lots（`p_lots[]` 元素＝`{purchase_order_item_id, mode:'serial'|'batch', serials[]?|batch_number, unit_cost?}`，`purchase_order_item_id`＝p_items 的 `id`）：**serial**＝每支序號一列 `product_batches`（quantity=1）＋逐台 movement；**batch**＝單列 `product_batches`（quantity=GREATEST(qty,1)）＋單筆 movement；缺失/空值/tracking 模式不符 RAISE 整批回滾。無 p_lots 或 tracking_mode='none' → 維持舊單筆 movement 行為。**跨 PO 原子性（2026-10-06 唯讀實測）**：`p_items` 可一次帶多張 PO 的品項，函式在**單一 transaction** 內逐筆處理並逐 PO 重算狀態；`RETURNS void`＋全函式 **7 處 `RAISE EXCEPTION` 但 `EXCEPTION WHEN`／`WHEN others` 皆 0、`COMMIT` 0**，故沒有任何吞錯路徑，任一品項不符即冒泡回滾整次呼叫（不存在 partial 成功回報）。⚠️ 勿以 `RETURNS void` 或出現 `EXCEPTION` 字樣推論「有 catch handler」——`RAISE EXCEPTION` 本身即含該字 |
| `reorder_purchase_order_items(p_items JSONB)` | **採購品項排序（2026-09-08，migration `20260908000000`）**：僅 admin（`has_role`）；p_items＝`[{id, sort_order}]` 遞增序批次寫入（前端拖曳/名稱表頭排序後以 index+1 持久化）。既有資料 backfill 預設＝每張採購單依 `COALESCE(變體名稱, 產品名稱) DESC NULLS LAST`（tiebreak created_at）；新/匯入品項由前端取現有 `MAX(sort_order)+1` 排在末尾。⚠️ **已知範圍限制（2026-09-30 檢查）**：此 RPC **沒有** `cancelled` 守門，也**未驗證** `p_items` 的品項是否同屬一張 PO（local/remote prosrc 一致，MD5 `199ef34909530bfd8cd9222762611336`／長度 495）；目前「已取消單不可排序」僅由 UI 停用控制，非 DB 層強制 |
| `create_purchase_order_with_items(p_supplier_id, p_items JSONB, p_supplier_order_number, p_order_date, p_expected_date, p_notes, p_purpose, p_status, p_created_by)` | **採購單交易化建立（2026-09-30，migration `20260930000004_purchase_order_consolidation.sql`；2026-10-16 migration `20261016000001_po_import_source_binding.sql` 補齊 source 支援）**：SECURITY DEFINER、`SET search_path = public, extensions`、僅 admin（`has_role(auth.uid(),'admin')`）。單一交易內建 `purchase_orders`＋`purchase_order_items`（`sort_order` 依 payload 順序 index+1）＋重算 `total_amount`＋依收貨量收斂狀態。`p_items[]` 元素＝`{product_id, variant_id?, quantity, unit_cost, source_order_ids?, source_quantities?}`；`p_supplier_order_number` 為空則由 trigger 產號。**2026-10-16 支援 source 寫入**：INSERT 品項時自 `p_items` line jsonb 寫入 `source_order_ids`（uuid[]）與 `source_quantities`（jsonb）。**p_items 必須是完整 JS 陣列**（勿 `JSON.stringify`，否則解成 jsonb scalar 拋 22023）。RETURNS JSONB `{ok:true, purchase_order_id, code, total_amount}`；失敗以 `EXCEPTION → {ok:false, reason}` 回傳（同類守門慣例）。**不新增** supplier_order_number unique index（實務允許同供應商單號分散多張 PO） |
| `update_purchase_order_with_items(p_purchase_order_id, p_items JSONB, p_deleted_item_ids UUID[], p_notes, p_status, p_order_date, p_expected_date, p_purpose, p_supplier_order_number)` | **採購單交易化編輯（2026-09-30，migration `20260930000004`＋`20260930000005_fix_update_purchase_order_cardinality.sql`；2026-10-16 migration `20261016000001_po_import_source_binding.sql` 支援條件式 source 覆寫）**：僅 admin。⚠️ **payload 契約**：`p_items` 是**整張單的完整品項清單**（非 delta），RPC 依 payload 順序重編 `sort_order`、刪除不再出現的列、upsert 其餘並重算 `total_amount`；**已取消單**（`status='cancelled'`）鎖定所有品項異動，此時前端須送 `p_items: []`＋`p_deleted_item_ids: []` 以只更新表頭。**2026-10-16 支援 source 寫入**：新品項（`id IS NULL`）寫入 `source_order_ids` 與 `source_quantities`；既有品項採**條件式覆寫**（僅當 line 包含 `'source_order_ids'` / `'source_quantities'` key 時才更新，缺席則保留既有值，傳 JSON null 則設為 NULL），避免手動品項編輯時誤清空既有來源綁定。**收貨守門**：已收貨品項（`received_quantity>0`）不可刪除、不可降低 `quantity`、不可更換 `product_id`/`variant_id`，但**可更新 `unit_cost`**。**狀態守門**：`p_status` 僅接受 `draft`/`ordered`/`cancelled`（`partial_received`/`received` 由收貨流程決定）；單內**有任一收貨品項時 `p_status` 必須為 NULL**（不可手動改狀態），前端 `useOrderFormMutations` 依 `poHasReceived` 送 `null`；非法值或同值以外的手動指定回 `{ok:false, reason}`。**`p_notes` 語意**：`COALESCE(p_notes, notes)`——傳 `NULL` **保留原值**，傳 `''` **清空**；日期欄位不可傳 `''`。⚠️ **cardinality bug 已修**：原先用 `cardinality(p_items)` 判斷空陣列，空陣列 `cardinality='{}'` 為 falsy 會被誤判成「有品項」而對已取消單重跑守門，拋 `42883 function jsonb_array_length(unknown) does not exist`；**20260930000005 改用 `jsonb_array_length(...) = 0`**（local/remote prosrc MD5 `c4d58deb58716ecb426a6eb8ee1f1915`）。RETURNS JSONB `{ok:true,...}`／`{ok:false, reason}`，前端 `rpcUpdatePurchaseOrder` 統一將 `ok:false` 轉為例外 |
| `delete_purchase_order_item_if_safe(p_item_id)` | **採購品項刪除守門（2026-09-30，migration `20260930000004`）**：僅 admin；檢查該品項是否已收貨／已使用，回 `{ok:false, reason, adopted_by}` 或 `{ok:true}`。⚠️ **前端已不再呼叫**——刪除統一改走 `update_purchase_order_with_items` 的 `p_deleted_item_ids`（與其他品項異動同一交易，才能一併重編 `sort_order`／重算總額）；此函式保留於 server 與 generated types 供腳本／回滾使用 |
| `_spm_normalize_row()` | **對照列正規化 trigger function（2026-10-03 migration `20261003000001` 建立、`20261003000002` 強化）**：`SECURITY INVOKER`、`SET search_path = public, extensions`、**`REVOKE ALL ... FROM public, anon, authenticated`**（僅供 trigger 呼叫）。綁定 trigger `trg_supplier_product_mappings_normalize`（`BEFORE INSERT OR UPDATE FOR EACH ROW`）。行為：料號／名稱 `btrim`、空白名稱轉 `NULL`、空白料號 `RAISE EXCEPTION '廠商料號不可為空白'`、`UPDATE` 強制 `updated_at = now()`、`INSERT` 為 `COALESCE(NEW.updated_at, now())`（故 INSERT 可顯式指定 `updated_at` 以製造測試落差）。⚠️ **撤銷 EXECUTE 不影響 trigger 運作**（trigger 觸發時不重新檢查 EXECUTE），遠端實測撤銷後 INSERT/UPDATE/空白料號阻擋/resolver 四項行為維持正常 |
| `import_purchase_orders_batch(p_supplier_id, p_groups JSONB, p_warehouse_id, p_created_by)` | **採購單批次匯入（2026-09-30，migration `20260930000004`）**：僅 admin。`p_groups[]` 元素＝`{supplier_order_number?, order_date?, expected_date?, notes?, items:[{sku|product_name, quantity, unit_cost, source_order_ids?, source_quantities?}]}`；**逐組使用獨立子交易**，某組失敗（找不到商品／成本缺失等）只回該組 `errors[]`，其餘群組照常建立，**不整批回滾**。商品解析順序：供應商 `supplier_product_mappings`（含 `vendor_product_id`）→ 內部 SKU → 品名；`unit_cost` 缺失時 fallback `vendor_unit_cost`。RETURNS JSONB `{total, success, results[], errors[]}`。⚠️ 同單號可分散於多組（故無 unique index）。**料號多目標解析見 `_po_resolve_item`** |
| `_po_resolve_item(p_supplier_id UUID DEFAULT NULL, p_sku TEXT DEFAULT NULL, p_item_name TEXT DEFAULT NULL, p_vendor_product_id TEXT DEFAULT NULL)` | **內部品項解析 helper（2026-09-30 建立，2026-10-03 migration `20261003000001` 重發）**：**`SECURITY INVOKER`**（遠端實測 `prosecdef = false`，即**非** `SECURITY DEFINER`；故直接呼叫端本身需有 `supplier_product_mappings` 讀取權限，只有經同為 `SECURITY DEFINER` 的 `import_purchase_orders_batch` 內部呼叫時才繞過 RLS），`SET search_path = public, extensions`，**`REVOKE ALL ... FROM public, anon, authenticated`**（內部函式，遠端實測三者皆無 EXECUTE，**前端不可直接呼叫**；撤銷語句已於 migration `20261003000002` 補齊落檔）。對照候選排序 `is_primary DESC, updated_at DESC NULLS LAST, created_at DESC, id`（決定性）；RETURNS JSONB 含 `mapping_id/is_primary/candidate_count/ambiguous`，其中 `ambiguous`＝同料號多筆且無主對照。⚠️ 採購匯入預覽的歧義提示**不呼叫本函式**，而以前端 `ambiguousCodesOf()` 依相同定義自行計算（資料來源為 RLS 可讀的 `supplier_product_mappings`） |
| `adjust_inventory(p_id, p_new_quantity, p_created_by, p_note)` | 手動調整：算 diff → insert manual_adjustment movement |
| `recalculate_inventory(p_created_by)` | 系統重算：以 received - shipped 重算 own 倉餘額，差異 insert system_recalculation movement |
| `unlink_orders_from_purchase_order(p_purchase_order_id, p_order_ids UUID[])` | 解除訂單↔採購單連結（2026-09-01 新）：逐品項移除被解除訂單的來源連結並**精確扣除未收貨數量**（依 `source_quantities`；多來源舊資料為 NULL→只解除不扣量）；剩餘來源空＋無收貨→刪列；已收貨的保留；重算 total_amount 與狀態。RETURNS JSONB `{removed_item_count, updated_item_count,...}`，供前端批次「解除採購」與採購單明細解除用 |
| `sync_order_po_quantities(p_order_id UUID, p_items JSONB, p_deleted_item_ids UUID[], p_apply BOOLEAN)` | **訂單編輯同步採購單來源數量（2026-10-20，migration `20261020000001`）**：SECURITY DEFINER、`SET search_path=public`、僅 admin／store member／`sales_rep_id=v_uid`（`v_uid IS NULL` 直接拒絕、三 disjunct 皆 `COALESCE(…,false)`）；REVOKE public/anon ＋ GRANT authenticated。單一 RPC 兼具 preview/apply：`p_apply=false` 為 dry-run（**零寫入**）回 `{changes:[…]}`、`p_apply=true` 為實際套用回 `{ok:true, applied:[…]}`。**以訂單品項當前 DB `quantity` 為基準做 delta 對帳**（`quantity -= delta`、`share -= delta`），**絕不以 `sum(source_quantities)` 回推 quantity**（`quantity == sum(source_quantities)` 非不變式、已知 1 筆 drift）。逐項以 `(product_id, variant_id)` 比對、以 **orderId** 為 `source_quantities` 的 key：增補→`quantity+=delta`、`share+=delta`；調降→`quantity-=delta` 但**新 quantity 不得低於 `quantity_old - my_share`**（＝其他來源訂單的份額和，避免刪掉別人的貨）；歸零且 `others=0` 且 `received_quantity=0`→DELETE 該 PO 品項列（`action:'remove'`），否則 UPDATE 並以 `source_quantities - orderId::text` 移除該訂單的 key（`source_order_ids` 陣列刻意保留，與 `unlink_orders_from_purchase_order` 一致）。**守門**：任一受影響 PO 品項 `received_quantity > 0` → 整次 `{ok:false, reason:'部分採購單品項已收貨（<單號>），無法自動調整數量，請先處理收貨紀錄'}`（不靜默縮減已收貨庫存）。套用後重算 `purchase_orders.total_amount`。`changes`／`applied` 元素欄位：`purchase_order_item_id`、`purchase_order_id`、`purchase_order_code`（＝`COALESCE(po.supplier_order_number, po.id::text)`，`purchase_orders` **無 `code` 欄**）、`product_id`、`variant_id`、`old_quantity`、`new_quantity`、`old_share`、`new_share`、`action`（`'update'`/`'remove'`）。⚠️ 回傳**不含商品／變體顯示名**，前端 `enrichPoChanges` 以 `${productId}|${variantId||'null'}` 自 `currentItems` 補。⚠️ `update_order_with_items` **維持不動**（每次儲存不順帶改 PO），PO 異動一律走本 RPC |
| `correct_sales_note(p_sales_note_id, p_items_to_remove UUID[] DEFAULT '{}', p_items_to_add JSONB DEFAULT '[]', p_new_items JSONB DEFAULT '[]', p_created_by, p_price_updates JSONB DEFAULT '[]')` | **銷貨單修正（2026-09-11, migration `20260911000007_correct_sales_note.sql`＋`20260911000008_correct_sales_note_add_price_updates.sql`，20260911000009 已 DROP 舊 5 參數 overload，現為**單一 6 參數**簽名；**2026-10-07 migration `20261007000001` 重發（已套用遠端，md5 `0b4c26d74b9d01ef3ce2ee7b04af069b`）——允許追加 `line_type='return'` 退貨列**）**：僅 admin；在**不失效 QR code / access_token**（欄位不動）的前提下修正已出貨銷貨單品項，RETURNS JSONB。守門：`status <> 'received'`、無會計分錄（two-path）、無 `rep_commission_payouts`、無未 reversed 的 `consignment_sales`。**Phase 1 移除**（sales_note_item ids）：先 DELETE 舊 `sales_shipment` movement（釋放 `(sales_note_id, order_item_id)` unique 索引）→ 新增 reversal movement（own 倉 `sales_note_deletion`；`store_consignment`→`consignment_shipment_reversal`、`supplier_consignment`→`consignment_sale_reversal`，owner 同源）回勾庫存 → 回退 `order_items.shipped_quantity/status` → 品項退回 `shipping_pool`（`UNIQUE(order_item_id)` 故 SELECT/UPDATE 覆寫或 INSERT，`trg_shipping_pool_auto_sort_order` 自動派號）→ DELETE sales_note_item。**Phase 2 追加**（`[{order_item_id, quantity}]`，出貨池或同店家訂單未出貨量；守門 `.eq store_id` 跨店擋下）：剩餘量 `quantity - shipped_quantity >= quantity` → 新增 sales_note_item（`sort_order=MAX+1`）→ 依 `order_items.inventory_source_type` 扣庫存（store_consignment 走 `allocate_inventory`、其餘 `sales_shipment`）→ 回填 shipped_quantity/status → 出貨池移除該 order_item。**退貨列（2026-10-07 開放）**：sni `quantity` 取負（`-qty`）、source 固定 `self`、庫存走 `_receive_return_to_stock`（回補 own 倉、寫 `customer_return` movement）、`return_status` 僅 `pending→'stock'`、`line_note` 併接「退貨出貨入庫」；`v_oi.consignment_mode` 時 RAISE「退貨列不支援寄賣路徑」（鏡像 ship_from_pool）；原本的「退貨列不可追加至銷貨單」RAISE 已移除。Phase 1 移除段為 sign-aware（退貨列 sni quantity 為負 → 回傳 `removed_qty` 亦為負＝歷史契約）。**Phase 3 完全新品**（`[{product_id, variant_id?, quantity, unit_price}]`）：先建 `orders`（`source_type='admin_proxy'`、`status='shipped'`、`consignment_mode=false`、店名「系統自動建立（銷貨單修正）」）＋ order_item（status='shipped'、`shipped_quantity=quantity`、`unit_price` fallback `COALESCE(p.unified_wholesale_price, p.unified_retail_price)`）→ sales_note_item（`inventory_source_type='self'`）→ 扣損 `sales_shipment`。**Phase 4 價格更新（2026-09-11）**（`p_price_updates=[{order_item_id, new_unit_price}]`）：直接改 `order_items.unit_price`（**銷貨單無自價格**，所有讀取皆 `order_item.unit_price`，單一資料源自動反映）——守門：`new_unit_price>=0`、order_item 須屬此銷貨單；其他**已收款**銷貨單（`.neq` 自己＋`sn.payment_status='paid'`）引用同一 order_item 時 RAISE 擋下；其他未收款引用收集到 `price_updates[].other_affected_sales_notes`（前端警示展示，不擋）。回傳 progress 於 `price_updates[]`（`order_item_id/product_id/variant_id/old_unit_price/new_unit_price/order_code/other_affected_sales_notes`）。**Phase 5**：touch `updated_at`、受影響訂單全數出貨收斂 `shipped`、回傳 items 快照 ＋ `price_updates`。`REVOKE ALL...GRANT EXECUTE TO authenticated` |
| ~~`process_sales_note_return(...)`~~ | **已刪除（2026-09-24）**：其前端入口 `SalesReturnDialog` 亦已刪；銷貨退貨改於**訂單層**以 `process_order_return_lines` 處理（見下） |
| `process_purchase_return(p_purchase_order_id, p_items JSONB, p_warehouse_id, p_reason, p_credit_account_id, p_created_by)` | **廠商退貨（2026-09-06）**：僅 admin；逐項可退上限 `received_quantity - returned_quantity`；`purchase_return` movement（帶 purchase_order_id）自指定倉（預設 own）扣庫存、寫入 `purchase_order_return_items`；沖帳金額預設 qty×unit_cost、總額>0 時自動開「供應商退貨沖帳」income 分錄並 `accounts.balance += total`（未指定帳戶 RAISE）；回填 header `entry_id`；RETURNS JSONB `{ok, return_id, total_credit, items}`。兩支皆 `REVOKE FROM PUBLIC, anon`（僅 authenticated 可 CALL） |
| `process_order_return_lines(p_line_ids UUID[], p_action TEXT DEFAULT 'stock', p_warehouse_id UUID, p_refund_account_id UUID, p_category_id UUID, p_description TEXT, p_created_by UUID)` | **訂單層退貨/換貨/送修（2026-09-24，migration `20260924000005`＋`20260924000006` 修正庫存回寫）**：SECURITY DEFINER、單一交易、`RETURNS JSONB`（`jsonb_agg` 回 `{ok:false, reason}`）。action 僅 `stock/exchange/repaired`；僅處理 `line_type='return' AND return_status='pending'` 的列，混入 `is_repair` 或非 pending 全批次擋下。**stock（退庫存退款）**：逐列回補庫存——有 `product_batch_inventory` 批次時建「建立日/過期日 NULL」批次列（手動同步 `product_inventory`＋`product_batch_inventory` balance），無批次列則以既有 `_fifo_consume` 主鍵精確回寫（`inventory_owner='self'`）；寫 `inventory_movements`（`inventory_owner='self'`）；`total_refund > 0` 時必填 `p_refund_account_id`（null→`{ok:false, reason}`），寫 `accounting_entries` income 分錄（負 `unit_price`、品項名＋「退貨退款」）＋「客戶退貨退款」expense 分類（未指定 `p_category_id` 時 fallback 同名分類，無→`{ok:false, reason}`）＋`accounting_entry_references`（reference_id=return line id）。**exchange/repaired**：僅標記 `return_status='exchange'/'repaired'`，不退款不異動庫存。`delete_order_if_unadopted` 退貨守門改看 `line_type='return'`（不再參照 `sales_note_return_items`）。⚠️ 五支出貨路徑（`create_order_with_sales_note`/`ship_from_pool`/`direct_ship_order`/`create_consignment_shipment_layer`/`convert_order_to_consignment_draft`）一律排除 `line_type='return'` 列（return 不出貨、不計需求、不進採購/寄賣） |
| `revert_order_return_line(p_order_item_id UUID, p_created_by UUID DEFAULT NULL)` | **撤銷誤標退貨（2026-09-30，migration `20260930000002`）**：SECURITY DEFINER、`SET search_path = public, extensions`、僅 `authenticated` 執行（`REVOKE FROM public, anon`），內部以 `has_role(auth.uid(),'admin')` 把關，RETURNS JSONB。單一交易內把 `line_type='return'` 的訂單品項還原為一般銷售：① 若已出貨進銷貨單（負數列）→ 移除該列並以 `upsert_sales_note_deletion_movement` 回沖庫存（同 `correct_sales_note` Phase 1 退貨分支：`-ABS(qty)` 的 `sales_note_deletion` 並刪除原 `customer_return` movement）；② 設回 `line_type='sale'`、`return_status=NULL`、`is_repair=false`、清理退貨 `line_note`；③ 出貨池回補（維持「已出貨 ⇒ 不在出貨池」不變式，剩餘量>0 才放回）；④ 訂單狀態收斂（撤銷列不再享有 return 豁免 → 可降回 `processing`）。**守門**（逐張綁定銷貨單檢查，第一張不符即擋並帶出單號）：已收貨 / 會計分錄（entry row＋`accounting_entry_references` 雙路徑）/ 業務佣金已發放 / 未逆轉寄賣確認銷售 / `sales_note_items.inventory_source_type !== 'self'`。⚠️ **僅還原誤標、不做退款**（退款請用 `process_order_return_lines`，且僅限 `return_status='pending'`）；已收款銷貨單會被擋下並提示先至會計模組回退收款。對應前端 `OrderReturnRevertDialog` |
| `delete_order_if_unadopted(p_order_id)` | **完整刪除未被採用的訂單 （2026-09-09, migration `20260909000001`＋`20260909000003`＋`fix_delete_order_use_shipped_quantity`＋`20260924000012` 修採購單 code 欄 ＋ `20261017000001` 庫存異動淨額守門 + 淨 0 列自動清除）**：僅 admin（`has_role`）；依序檢查「被採用」引用並回傳**採用明細** `adopted_by`（array of `{kind, code?, label}`，銷貨單/寄賣單/採購單附 `code` 單號）——`sales_note_items`（FK NO ACTION）、`shipping_pool`(FK CASCADE，存在即擋避免靜默丟池列)、`consignment_orders.source_order_id`、`consignment_order_items`/`consignment_sales.order_item_id`、**庫存異動守門改為逐 `(order_item_id, warehouse_id, inventory_owner)` 分組，`SUM(quantity_change)` 必須為 0**（任一組 ≠0 → 整單擋下、無部分刪除；`order_item_id IS NULL` 歷史列直接忽略）；通過守門後先刪除該訂單品項的 `inventory_movements` 列（淨額為 0 者）再刪訂單——`20261017000001`（已套用遠端）實作此邏輯；先前「shipped_quantity 判斷」描述為誤記，以 migration 為準）、`order_items.line_type='return'`（2026-09-24 起不再參照 `sales_note_return_items`）、`purchase_order_items.source_quantities ? p_order_id::text`（JSONB 無 FK；⚠️ 採購單**沒有 `code` 欄**，`code` 以 `COALESCE(po.supplier_order_number, po.id::text)` 取代舊誤參照 `po.code`，後者自 09000003 起凡被採購單採用即抛 42703）、`accounting_entries`＋`accounting_entry_references`(reference_type='order')——任一命中回 `{ok:false, reason, adopted_by}`，全數乾淨才 `DELETE FROM orders`（order_items/parent 子行 FK CASCADE）；`source_type='consignment'` 鏡像單一律拒絕。RETURNS `{ok:true}` |
| `delete_consignment_draft_if_clean(p_consignment_order_id UUID)` | **寄賣草稿完整刪除（2026-09-25，migration `20260924000011`）**：SECURITY DEFINER、僅 admin、單一交易、RETURNS `{ok:boolean, reason?}`。守門：寄賣單存在、`status='draft'`、無 `inventory_movements`（consignment_order_id）/`consignment_sales_reports`/`consignment_sales`/`consignment_settlements`/`consignment_returns` 參照（後四者為無 CASCADE 普通 REFERENCES）。`DELETE consignment_orders`（`consignment_order_items` 靠 FK CASCADE）後，若 `source_order_id` 指向 **pending 普通訂單**（非 `source_type='consignment'`）再呼叫 `delete_order_if_unadopted` 一併刪除來源訂單——先刪草稿解除該 RPC 的 `consignment_orders.source_order_id` 阻塞；來源單刪除失敗（被其他單據採用）即 `RAISE EXCEPTION` 整筆回滾。對應前端 `useConsignment.cancelOrderMutation` draft 路徑 |

### 6.3b 寄賣 RPC（v1，皆 SECURITY DEFINER）
| RPC | 功能 |
|---|---|
| `receive_consignment_items(p_consignment_order_id, p_items JSONB, p_created_by)` | 廠商方向收貨：逐項 insert `consignment_in_receipt` movement（supplier_consignment 倉，owner=supplier_consignment）；draft 單自動轉 active |
| `create_consignment_shipment(p_consignment_order_id, p_created_by, p_notes, p_shipped_at, p_delivery_type, p_delivery_method_id, p_shipping_fee, p_shipping_cost, p_tracking_company, p_tracking_number, p_tracking_url, p_shipping_address)` | 店家方向出貨（v1.3 改寫，**v1.4 重用既有來源 order**）：依**尚未出貨數量**（`order_quantity - shipped_quantity`）建 order(source_type='consignment', status=shipped, consignment_mode=true) + order_items + `consignment_out_shipment` movement；**不再建立 sales_note**（寄賣出貨只是商品移轉），回填 `consignment_orders.source_order_id` 並轉 active；**v1.4**：已有 `source_order_id` 則直接重用該來源 order（不再重建），品項已有 `order_item_id` 則累加 shipped_quantity/標 shipped/partial（不再重建），無則補建並回填；**v1.5.1**：出貨時逐項 `DELETE FROM shipping_pool`（維持「已出貨 ⇒ 不在 pool」）；回傳 order/sales_note 資訊（sales_note 為 NULL）。⚠️ 出貨量**不能用** summary.`remaining_quantity`（那是「店家手上未售」＝shipped−sold−returned，未出貨時為 0）。**2026-09-23（migration `20260923000002`）**：4 參數 → **12 參數**（DEFAULT 尾參數 `p_delivery_type/p_delivery_method_id/p_shipping_fee/p_shipping_cost/p_tracking_company/p_tracking_number/p_tracking_url/p_shipping_address jsonb`，先 DROP 舊精確簽名避免 PGRST203）；配送解析走共用 `public._resolve_delivery`——`logistics`＋方法 → `upsert_shipment` 建 1 包（fee/cost 可覆寫、tracking）＋寫寄賣單方法快照與 `shipping_address = COALESCE(shipping_address, p_shipping_address)`；`delivery` → 套用預設送貨方法快照不建包；`pickup` → 只寫類型 |
| `confirm_consignment_receipt(p_consignment_order_id, p_created_by)` | **店家確認收貨（v1.3 新）**：僅 send_to_store 方向、已出貨、未收貨的 active 單可確認；寫入 received_at/received_by；非門市成員 RAISE |
| `allocate_inventory(p_product_id, p_variant_id, p_quantity, p_source, ...)` | FIFO 分攤：source='self' 僅回結構化 allocation 不寫入（呼叫端沿用原流程）；source='supplier_consignment' 依收貨時間序鎖定候選品項、逐批 insert `consignment_out_sale` movement + `consignment_sales`(customer_order)，不足即 RAISE |
| `report_consignment_sale(p_consignment_order_item_id, p_quantity, p_sale_price, p_note, p_created_by)` | 店家回報銷售：檢查方向=send_to_store + **已收貨（received_at 非空）** + 可回報數量（扣除 pending 回報）→ insert `consignment_sales_reports`(pending)；回傳 report_id |
| `report_consignment_sale_by_product(p_store_id, p_product_id, p_quantity, p_variant_id, p_sale_price, p_note, p_created_by)` | **依商品回報（v1.3 新）**：對店家所有未售出的寄賣品項依 FIFO 攤分數量，跨寄賣單建立 pending 回報（單筆回報可能對應多個 consignment_order_item_id）；回傳回報筆數；非門市成員 RAISE |
| `confirm_consignment_sales(p_report_ids UUID[], p_confirmed_by)` | 後台審核店家回報（v1.3 改寫）：逐筆驗證 pending + 剩餘量 → insert `consignment_sales`(store_report)；**依店家批次開立收款銷貨單**（`sales_notes` status='received'，逐筆建立 sales_note_items + `consignment_out_sale` movement），回填 `consignment_sales.sales_note_id/order_item_id`；回傳開立銷貨單數 |
| `return_consignment_items(p_consignment_order_id, p_items JSONB, p_created_by, p_note)` | 退回：廠商方向 insert `consignment_in_return`（supplier_consignment 倉 -）／店家方向 `consignment_out_return`（own 倉 +）；建 `consignment_returns` 單 |
| `reverse_consignment_shipment(p_consignment_order_id, p_created_by, p_note)` | **出貨回滾（v1.5 新）**：整單回滾店家方向出貨（見下方 v1.5 說明），RETURNS JSONB `{consignment_order_id, source_order_id, reversed_items, reversed_quantity}`；成功時扣回出貨、品項放回 shipping_pool（**覆寫 quantity 非累加**，v1.5.1）、寄賣單回 draft、來源 order_items 回 waiting/來源訂單全回滾時降 processing。**2026-09-11 bug 修復（`20260804000002`）**：移除會誤配商品的 lookup（篩 `oi.source_order_id IS NOT NULL`＋`LIMIT 1` 卻無 product/variant 條件，A+B 拆單時可能對到錯品項），保留以 product/variant＋`source_order_id` 精確比對的既存路徑 |
| `settle_consignment(p_consignment_order_id, p_settlement_type, p_amount, p_account_id, p_note, p_created_by)` | 結算：方向與類型配對（receive→supplier_payment、send→store_receivable）；insert `consignment_settlements`(paid)；累計已付≥應付時自動 order 標 `settled`；v1 僅支援前兩種 type |

> **訂單轉寄賣（v1.1）**：後台建立訂單時可整單切換「寄賣模式」（`orders.consignment_mode`）。出貨（pool / direct ship / 下單即出貨）時由 `create_consignment_shipment_layer` 自動同步建立 send_to_store 寄賣單（find-or-create，`source_order_id` 回填），後段回報→審核→結算→退回沿用既有機制。此路徑與「寄賣單獨立建立→出貨」並存。

> **出貨池逐項轉寄賣（v1.2）**：`ship_from_pool` 新增 `p_consignment_override_map`（order_item_id→boolean），一般（非寄賣模式）訂單可在出貨池逐項切「寄賣」出貨（混單允許）；`create_consignment_shipment_layer` 同步改依 `sales_note_items.inventory_source_type` 判斷，兩者一致。注意：override 出貨**不會**改寫 `orders.consignment_mode`（訂單列表 Badge 仍依整單旗標）。

> **寄賣出貨不開銷貨單（v1.3）**：語意改為「`sales_note` 只代表『確認賣掉的部分』的收款憑證」。店家寄賣出貨（獨立寄賣單 / 訂單寄賣模式 / 出貨池逐項寄賣）一律只建 order + 寄賣層 + movements、**不建 sales_note**；店家確認收貨（`confirm_consignment_receipt`）後才能回報銷售（`report_consignment_sale`/`report_consignment_sale_by_product`）；後台審核（`confirm_consignment_sales`）時才依店家批次開立 `sales_notes`(status='received') 作為收款單。`create_consignment_shipment` 補建來源 order 並回填 `source_order_id`（所有非 draft/cancelled 的 send_to_store 寄賣單皆需有來源 order，CHECK 強制）。

> **寄賣草稿＝真實來源訂單（v1.4）**：send_to_store 寄賣單**一建立即同步建來源 `orders`**（`source_type='consignment'`、`consignment_mode=true`、`status='pending'`）並回填 `consignment_orders.source_order_id`；品項同步建 `order_items`（`status='waiting'`）並回填 `consignment_order_items.order_item_id`。如此草稿即為「所有訂單」pending tab 的可勾選真實訂單（可確認/轉出貨池/編輯/商品模式看數量），出貨走 `ship_from_pool`/`direct_ship_order` 時由 `create_consignment_shipment_layer` 依 `order_item_id` 重用既有寄賣品項；`create_consignment_shipment` 亦重用來源 order/items（不再重建）。migration `20260804000001_consignment_draft_source_order.sql`：加 `order_item_id` 欄、改寫 layer/shipment、並對既有草稿做 backfill（補 pending 來源 order + waiting items + 回填）。前端 `useConsignment.ts` 的 create/add/remove/cancel 同步鏡像（cancel 僅在來源 order 仍 pending 時刪除）。

> **出貨回滾＋draft 品項編輯（v1.5）**：`reverse_consignment_shipment(p_consignment_order_id, p_created_by, p_note)`（migration `20260804000002`，RETURNS JSONB `{consignment_order_id, source_order_id, reversed_items, reversed_quantity}`）整單回滾 send_to_store 出貨。守門（RAISE EXCEPTION）：僅 `send_to_store`＋`active`＋`received_at IS NULL`＋無未 reversed 的 `consignment_sales`＋無 `pending` 的 `consignment_sales_reports`。回滾流程：每項「尚未回滾數量」＝view summary `shipped_quantity`（已含 reversal 扣減，天然支援回滾後再回滾）→ insert `consignment_shipment_reversal`（數量－）＋ `consignment_out_shipment` 反向 movement（own 倉，sign＋）→ 對應來源 `order_items` 回 `waiting`、`shipped_quantity=0` → 品項依 `source_order_id` 對應門市的 `shipping_pool` **覆寫**（非累加）→ 寄賣單回 `draft` → 來源訂單所有非取消品項皆回 waiting 時降 `processing`（否則維持 shipped/partial）。重出貨重用同一來源訂單與品項。**pool 不變式（v1.5.1 修補）**：維持「order_items 已出貨 ⇒ `shipping_pool` 無該品項」——`create_consignment_shipment`/`create_consignment_shipment_layer`/`direct_ship_order`（寄賣＋一般分支）出貨時逐項 `DELETE FROM shipping_pool`（migration `20260805000001`），否則回滾→重出貨後 pool 殘留可再被出貨池出貨造成重複出貨；回滾時 pool 回補用「覆寫」（`SET quantity = reversed`）避免與回滾後再「轉出貨池」的既有列疊加。migration `20260805000002`：`000005` 重寫時覆寫掉 `000004` 的 `::order_item_status` cast，依 `000004` 同款修法補回。已收貨者守門擋下，導向既有 `return_consignment_items`。draft 寄賣單品項編輯（前端 `EditItemsDialog`）：改數量/價格或新增/刪除，send_to_store 且 `order_item_id` 存在時同步覆寫 `order_items.quantity/unit_price`（draft 未出貨安全）、新增品項比照 v1.4 同步建來源 `order_items`、刪除同步刪來源 item。migration `20260804000003`：修正 view NULL 陷阱——FILTER 零列時 SUM() 回 NULL，`-SUM(ship) - SUM(reversal)` 整式被 COALESCE 誤算成 0；改各項先 `COALESCE(..., 0)` 再相減（shipped_quantity 與 send_to_store 的 remaining_quantity 皆適用）。migration `20260804000004`：修正既有 `create_consignment_shipment` 的 `ERROR: 42804` bug——`CASE WHEN ... THEN 'shipped' ELSE 'partial'` 回傳 text 無法隱式轉 `order_item_status` enum，加 `::order_item_status` cast。

> **採購單批次操作（純前端編排，零後端改動）** — 2026-10-06：採購單列表的「批次下單／批次收貨／批次記錄付款」**未新增任何 RPC、未改任何簽名、未新增 migration**，完全重用既有的 `update_purchase_order_with_items` 與 `receive_purchase_items`。使用既有 RPC 時須注意的語意：① **批次下單固定送 header-only update**（`p_items: []`、`p_deleted_item_ids: []`、`p_status: 'ordered'`），使其走 `jsonb_array_length(...) = 0` 的表頭分支——跳過品項守門、跳過 `total_amount` 重算，其餘欄位傳 `null`／省略即 `COALESCE` 不動；該 RPC 為**單張交易**，故前端逐張送出、單張失敗不拖垮整批。② **批次收貨是「單一」跨 PO `receive_purchase_items` 呼叫**（非逐張），該 RPC 本身即跨 PO 原子並逐 PO 重算 `status`；`tracking_mode` 非 `none` 的品項缺 lot／serial 時**整次回滾**，故批次收貨只納入 `tracking_mode='none'` 的品項。③ 付款分錄由前端建立 `accounting_entries` ＋ `accounting_entry_references` ＋ `accounts.balance`，**與 `useAccounting.createEntryMutation` 同一套 signed 語意**（`income` 加、`expense` 減，不可 `-Math.abs`）；此三段寫入非單一交易，屬**既有專案-wide 限制**，非本功能新增。

### 6.4 訂單/品項狀態轉換規則
- order_item status：shipped_quantity=0 → `waiting`；0<shipped<quantity → `partial`；≥quantity → `shipped`
- order status：全部 items shipped/cancelled/discontinued → `shipped`；刪單後無任何已出貨 item → 回退 `processing`
- 出貨僅限 order.status ∈ {processing, pending}

## 7. 規格引擎 v6

- `specification_definitions`：定義規格（type + options + configuration），`quantity_source_id` 表示「數量規格」引用
- `entity_spec_values`：實際值以 JSONB 存於 value；`parent_id` + `instance_uuid` + `spec_id` 組成路徑 key（前端 `pathKey = ${parentId}:${spec_id}:${instance_uuid}`）
- `specification_triggers`：條件 DSL（`condition_dsl` JSONB），source 規格值觸發 target 規格顯示；`relation_type='quantity'` 表示數量複製（source 為數值型來源、target 為被複製下游，複製份數=source 值），`condition_dsl` 為 `{}`
  - `condition_dsl.on_value` 特殊值：`'*'`＝任何非空；`'input'`＝自訂輸入（值不在該規格 `options` 內，由前端 `specTree.checkSpecTriggerMatch` 帶入 `spec.options` 判定）
- RPC：
  - `sync_product_specs_v6(p_category_id, p_entity_id, p_entity_type, p_new_data)` → 同步規格值（含繼承/孤立處理）
  - `migrate_historical_specs_to_v6()` → 歷史資料遷移
  - 註：`get_visible_specs_v6` / `safe_eval_dsl` 兩支未使用的 RPC 已於 2026-08-25 移除；規格可見性/連動評估統一由前端 `src/utils/specTree.ts` 的 `getVisibleSpecsTree` 負責，後端不再實作評估邏輯
- 前端實作：`src/utils/SpecEngine.ts`、`specLogic.ts`、`specTree.ts`、`specSerializer.ts`、`specFormatter.ts`、`useSpecStore`

## 8. 其他商業邏輯

- **共享連結**：orders / sales_notes 有 `access_token`；`get_shared_order_details(p_identifier, p_token)` / `get_shared_sales_note_details(p_identifier, p_token)` 供未登入查詢。**2026-09-24（migration `20260924000007`）**：前者 items 增加 `line_type/return_status/is_repair`，供分享訂單頁將退貨/送修列以負數量淨扣呈現（`SharedOrder.toReceiptItems`）。**2026-09-25（migration `20260925000001`）**：前者 items 補 **`line_note`**、後者 items 補 **`line_type`＋`line_note`**，供分享收據「備註」欄帶入每列 `order_items.line_note`（`SharedReceiptExport` 的 `ReceiptItem` 新增 `note?` 並渲染進既有 `.doc-note` cell；`SharedOrder`/`SharedSales` 以共用 `toReceiptItems` 帶入；return 列 note 回退「退貨」）
- **邀請流程**：`invitations`（token）+ `accept_invitation(p_invitation_id)` RPC + `cleanup_expired_invitations()` 定期清理
- **品牌定價**：`upsert_brand_product_prices(p_brand, p_products JSONB)`、`upsert_store_products_batch(p_items JSONB)` 批次寫入門市定價
- **實體綁定**：`entity_bindings`（主/附屬產品）、`get_bound_product_ids` / `get_bound_variant_ids`
- **型號解析**：`get_variant_effective_models(p_variant_id)` 回傳變體有效型號（含繼承 group）
- **訂單表格範本**：`table_templates` 儲存 col/row/tab 設定（JSONB），`table_template_variants` 綁定變體
- **市場**：`market_listings` + `expire_market_listings()` 過期任務
- **稽核**：`audit_logs` 記錄關鍵動作（含 old/new value JSONB）
- **變體批次更新（2026-09-10，migration `20260910000001_batch_upsert_product_options.sql`）**：`batch_upsert_product_options(p_product_id, p_groups, p_variants, p_variant_options, p_model_relations)` —— SECURITY DEFINER（僅 admin），把 `VariantBatchCreator` 的 destroy-then-rebuild 包在**單一 transaction**（任一環節失敗 ROLLBACK）。payload 以「客戶端臨時 id（ref）」串接後由 RPC 解析實際 UUID：`p_groups=[{ref,name,values:[{ref,label,value,hex_code}]}]`、`p_variants=[{sku,name,barcode,wholesale_price,retail_price,sort_order}]`（依 sku 去重、onConflict `sku` upsert）、`p_variant_options=[{sku,group_ref,value_ref}]`、`p_model_relations=[{sku,model_id?|group_id?,sort_order}]`（relation_type 固定 `include`，先刪該產品變體所有 include 再重建）；最後 `PERFORM sync_storefront_items(p_product_id)`。回 `{ok:false, reason}` 表示權限不足或產品不存在。**⚠️ jsonb 陣列參數一律直接傳 JS 陣列、勿 `JSON.stringify()`，否則 PostgREST 解成 string scalar，`jsonb_array_elements(scalar)` 拋 22023 且整筆 ROLLBACK。**防呆 migration `20260910000002_batch_upsert_product_options_harden.sql` 在每個 `jsonb_array_elements` 前以 `jsonb_typeof` 檢查、非陣列視為空陣列（簽名不變）。
- **變體選項原子更新（2026-09-12，migration `20260912000000_upsert_variant_options.sql`）**：`upsert_variant_options(p_variant_id, p_items)` —— SECURITY DEFINER（僅 admin），將 `VariantEditDialog` 的 `manageVariantOptions`（5~8 次前端 HTTP，非交易）改為**單一 transaction**：依 `(label OR value)` 對齊選項值（不存在 INSERT、存在且 hex_code 為 NULL 時補色庫 hex_code）→ DELETE+INSERT `product_variant_options` → orphan 清理（該產品所有群組中無任何變體使用的 `product_option_values`）。`p_items=[{group_id,label}]`，直接傳 JS 陣列、不 `JSON.stringify`。
- **跨 schema email 解析（2026-09-07，migration `20260907000005_repair_assignee_emails_rpc.sql`）**：⚠️ `auth.users` 在 auth schema，PostgREST 預設 `db-schemas` 不含 auth，**不能對其做 embed**（`repair_orders?select=assigned_tech:assigned_to(email)` 報 400 PGRST200，schema reload 無效）。改用 SECURITY DEFINER RPC `repair_assignee_emails()` 回傳 `{user_id, email, full_name}`（統整 `repair_orders.assigned_to/created_by` 與 `repair_order_status_history.changed_by` 的使用者），僅 grant execute to authenticated；前端 `useRepairOrders.useRepairAssigneeMap()` 產生 id→email map 供列表/詳情解析。任何新 embed 對 `auth.users` 一律不可用。

## 統一價格（unified_pricing）

- `products` 新增 `unified_pricing BOOLEAN`、`unified_wholesale_price NUMERIC`、`unified_retail_price NUMERIC`（migration `20260827000001_add_unified_pricing.sql`）
- 兩支 trigger：`trg_enforce_unified_variant_price`（變體寫入時強制價格=產品統一價）、`trg_sync_unified_price_to_variants`（產品切換/修改統一價時覆寫所有變體價格）
- `ProductFormDialog` 新增 DAIGO 風格「統一價格」核取方塊 + 統一批發價/零售價輸入；首次啟用會彈確認「將覆寫所有現有變體價格」
- `VariantSection` / `VariantBatchCreator` / `VariantEditDialog`：統一價商品隱藏/停用逐變體價格編輯，生成變體自動繼承統一價
- `BrandPricing`：統一價商品之連鎖客戶價格改以「產品層級」(`store_products.variant_id = null`) 儲存並套用至所有變體
- `useStoreProductCache`：統一價商品的門市價改取產品層級 `store_products`（忽略逐變體列），確保未來新增變體也吃到同一連鎖價
- 商品目錄 / 詳情顯示「統一價格」徽章；因變體價格皆相同，`calculatePriceRange` 自然顯示單一價格

## 9. 服務型商品 + A+B 加購 + 運費月結（2026-09-06，migration 20260906000001~0003）

### 9.1 products / categories 前端顯示與商品類型
- `products.item_type` TEXT 預設 'product'：`product`（一般，進訂單目錄）／`shipping`（運費，不進目錄、**不扣庫存**、可月結）／`packaging`（包裝＝庫存商品＋可作為 A+B 加購品）／`repair_part`（維修零件）。**取代昔 `is_repair_part`**（migration 已將 `is_repair_part=true` 遷移為 `item_type='repair_part'` 並 DROP 該欄）。
- `products.is_hidden` BOOLEAN 預設 false：前端（門市目錄／大眾前台）顯示開關，後台仍可管理。`categories.is_hidden` 同義為分類層。
- `sync_storefront_items(p_product_id)` 已改：`is_hidden=true` 或 `item_type NOT IN ('product','packaging')` 的產品直接清除 `storefront_items`（不進大眾前台）。

### 9.2 庫存排除（shipping）
- `trgfn_skip_shipping_inventory()`：`inventory_movements` 的 **BEFORE INSERT** trigger（`trg_a_skip_shipping_inventory`）。因 BEFORE ROW trigger 依 name 字母序觸發（`trg_a_` 先於 `trg_sync_inventory_on_movement`），對 shipping 型商品 `RETURN NULL` 使整列跳過（含 `product_inventory` 同步）。出貨 RPC 無需針對 shipping 特別分支。

### 9.3 A+B 加購綁定
- 表 `product_addon_bindings`：`parent_product_id`/`parent_variant_id`（可 NULL＝產品層級）、`addon_product_id`/`addon_variant_id`、`quantity`、`sort_order`、`trigger_condition JSONB`（預留）。UNIQUE(parent_product_id, parent_variant_id, addon_product_id, addon_variant_id)；RLS：authenticated 可讀、admin 管理；變動 trigger bump `products` 資料版本。
- 前端：`AddonBindingManager`（產品表單→「綁定」tab 下方，只有編輯模式；父產品層級綁定，選候選商品＋可選變體＋數量）。加入訂單時 `useOrderDraftStore` 的 `useStoreDraft().addItem` 包裝會先產生 `temp_key`（`T{timestamp36}{rand}`）寫入父行，再以 module-level 5 分鐘快取查綁定、自動帶出加購子行（`item_type='packaging'`，`customItemId='addon:{bindingId}'` 累加、`temp_key`/`parent_temp_key` 串接父行）。子行經 `create_order_with_sales_note` 的兩輪 temp_key/parent_temp_key 對應鏈結為父子行（見 9.5）。

### 9.4 order_items 新欄位
- `parent_order_item_id`（FK→order_items, ON DELETE CASCADE）：A+B 父子行實體鏈結（shipped 流程由 temp_key 對應後回填）。索引 `idx_order_items_parent_order_item(order_id, parent_order_item_id)`。
- `unit_cost` NUMERIC 預設 0：**成本快照**，佣金計算優先（其次 `rep_product_costs`，再其次產品層級，最後**進貨成本 `product_variants.wholesale_price`**，2026-09-07）。佣金 RPC 重算公式 = `COALESCE(NULLIF(oi.unit_cost, 0), rep_cost(變體), rep_cost(產品層級), pv.wholesale_price, 0)`。
- `shipping_payment` TEXT：`monthly`＝月結（可納入運費結帳），NULL/其他＝隨單收費。

### 9.5 出貨 RPC 父子行對應（create_order_with_sales_note / update_order_with_items）
- payload 新欄位 `temp_key`/`parent_temp_key`（前端 queue 產生，`T...` 格式），insert 時寫入 `order_items.temp_key/parent_temp_key`；之後第二輪 pass 依 `parent_temp_key` → `temp_key` 把父子行對應到 `parent_order_item_id`（UPDATE order_items SET parent_order_item_id）。
- `unit_cost`/`shipping_payment` 一併隨 RPC payload 寫入。

### 9.6 運費月結帳本 + 會計連動（2026-09-07 依物流公司＝採購商彙總；**9.6 前半已由「物流系統重構」10.x 取代**）
- ⚠️ **以下 `register_shipping_settlement` 舊描述（以 order_items/偽商品彙總）已被 10.6 的 shipments.cost 重寫取代**：第 2 參數語意為 `p_shipment_ids`、以 `SUM(shipments.cost)` 結帳、`reference_type='shipment'` 防重複、RETURNS `{period_id, entry_id, total_amount, shipment_count}`。
- `products.supplier_id`（UUID NULL，FK→suppliers ON DELETE SET NULL，索引僅非空）：運費型商品的所屬物流公司（採購商）。商品表單於 `item_type='shipping'` 顯示必填下拉（採購商 active 清單）。**（新模型下物流公司用 `suppliers.is_logistics_company` 標記，配送方式在 `delivery_methods` 建立）**
- 表 `shipping_settlement_periods`：`supplier_id`（→suppliers）、`period_start/period_end`（range CHECK）、`total_amount`、`is_settled`、`settled_at`、`entry_id`(→accounting_entries, ON DELETE SET NULL)、`note`、`created_by`。**唯一鍵＝`(supplier_id, period_start, period_end)`**（`WHERE supplier_id IS NOT NULL` 部分唯一）；`carrier_product_id` 保留為 nullable 相容欄位（新結算一律 NULL，改用 supplier_id）。RLS：authenticated 讀、admin 管理。
- RPC（SECURITY DEFINER）：
  - `register_shipping_settlement(p_supplier_id, p_shipment_ids UUID[], p_period_start DATE, p_period_end DATE, p_paid_date DATE, p_account_id UUID, p_category_id UUID, p_description TEXT, p_note TEXT, p_created_by UUID)`：驗證每包屬該物流公司之配送方式（join `delivery_methods`）、`fee_payment='monthly'`、未被其他已結算期間涵蓋；總額＝`SUM(shipments.cost)`（結給物流公司）；寫一筆母支出分錄（reference_type='shipping_settlement'、連動 period）+ 每包一筆 `accounting_entry_references`（reference_type='shipment'）；扣帳戶餘額。RETURNS `{period_id, entry_id, total_amount, shipment_count}`。
  - `revoke_shipping_settlement(p_period_id)`：刪除對應 `accounting_entries` 分錄（其 references 與 period 因 ON DELETE CASCADE / entry_id 鏈結一併清除），並依 entry 回衝帳戶餘額（expense 分錄 +amount）。僅 admin。
- 前端（C-6 更新後）：`useShippingSettlement`（`ShippingSettlementSubmission={supplierId, shipmentIds[], periodStart, periodEnd, paidDate, accountId, categoryId?, description?, note?}`）；EntryForm「運費結帳」Tab＝物流公司（`suppliers.is_logistics_company=true`）下拉＋期間起訖＋**月結包裹複選**（`list_settleable_shipments` RPC，欄位：單據 code/方式/出貨日/追蹤/成本，金額系統計算），`onShippingSettleSubmit` 接線到 AccountingPage 與 `ShippingSettlementsPage`（`/admin/shipping-settlements`，refs 查詢 `reference_type='shipment'`、code 依 shipments.doc_type join 單據，顯示「涵蓋包裹」）。

### 9.7 佣金批次發放改走 EntryDialog + 成本快照顯示
- `register_batch_rep_commission_payout(p_rep_id, p_sales_note_ids UUID[], p_paid_date DATE, p_account_id UUID, p_category_id UUID, p_description TEXT, p_created_by UUID)`：以**關聯單據（母子單）**方式一次寫一筆母支出分錄（`accounting_entry_references` 逐筆 sales_note）＋多筆 `rep_commission_payouts`；金額一律後端重算（見 9.4），不可覆蓋。RETURNS `{entry_id, total_amount, count}`。
- 前端：`useCommissionPayout` 新增 `bulkRegisterPayout`（`BatchRegisterPayoutPayload = {repId, salesNoteIds[], paidDate, accountId, categoryId?, description?}`）。EntryForm「佣金發放」改**複選**（全選 / 已選 N 筆＋合計，單筆→`onPayoutSubmit`、多筆→`onBatchPayoutSubmit`）。`EntryDialog` proxy 新 props。`RepCommissionPage` 批次按鈕改開 EntryDialog（`prefill.payout = {repId, salesNoteIds}`）。佣金明細頁（RepCommissionPage / useRepCommission）成本顯示優先取 `order_items.unit_cost` 快照（>0 時），其次 rep_product_costs、再其次進貨成本。
- `entry_id` FK 關係：`rep_commission_payouts.entry_id` / `shipping_settlement_periods.entry_id`（後者 ON DELETE SET NULL）→ `accounting_entries`。

## 10. 物流系統重構（Phase A 已套用，2026-09-21）

### 10.1 設計原則
- **運費不再用 `products.item_type='shipping'` 偽商品**；改為配送方式獨立資料表 `delivery_methods` + 包裹表 `shipments`。
- **包裹＝運費唯一收支單位**：`fee`（客人實收）與 `cost`（物流成本）分離，可不同（成本可高於實收＝倒貼、0＝免運）。
- **收件地址＝快照**：單據 `shipping_address jsonb` 預填自 stores，建立後手動改、**不自動回填**。
- 共享為快照的還原原則：`delivery_method_id/title/code` 亦是建立時快照（避免方式改名/刪除影響歷史單）。

### 10.2 表 `delivery_methods`
- 欄位：`code`(UNIQUE), `name`, `type`(`delivery`|`logistics`|`pickup`, CHECK), `supplier_id`(→suppliers, ON DELETE SET NULL), `price`(客人實收), `cost`(物流成本，≠price), `fee_payment`(`one_time`|`monthly`), `tracking_url_template`, `is_default`, `is_active`, `sort_order`, `created_at/updated_at`。
- CHECK：`type <> 'logistics' OR supplier_id IS NOT NULL`（物流必綁供應商）。
- RLS：authenticated SELECT true（`authenticated_read_delivery_methods`）、admin ALL（`admins_manage_delivery_methods`）。
- isolated updated_at trigger：`trg_delivery_methods_updated_at`（共用 `public.trgfn_set_updated_at()`，本 migration 新增，注意勿與其他表同名衝突）。

### 10.3 表 `shipments`
- 欄位：`doc_type`(`order`|`sales_note`|`consignment_order`, CHECK) + `doc_id`(多型，無 FK)，`delivery_method_id`(→delivery_methods)、`delivery_method_title/code`(快照)，`fee`/`cost`(每包)，`fee_payment`，`tracking_company/number/url`，`shipped_at`，`note`，`created_by`，`created_at/updated_at`。
- 索引 `idx_shipments_doc(doc_type, doc_id)`。
- RLS: 同 delivery_methods 樣式。
- 單據層 `shipping_fee/shipping_cost` 為 `SUM(shipments.fee/cost)` 的快照，由 RPC 寫入後自動重算（Phase B）。

### 10.4 單據層欄位（orders / sales_notes / consignment_orders）
- 三者皆新增：`delivery_method_id`、`delivery_method_title/code`（快照）、`shipping_fee`(NUMERIC NOT NULL DEFAULT 0)、`shipping_cost`(NUMERIC DEFAULT 0)、`shipping_address`(JSONB，`{recipient, phone, postal_code, city, district, address}`)。
- `stores` 新增：`default_delivery_method_id`、`postal_code/city/district`、`recipient`（收件人姓名，migration `20260921000008`）；`business_address/business_city/business_district/business_postal_code`（營業地址，與配送/收件地址分開，migration `20260921000009`，回填＝原配送地址快照）；`delivery_address_matches_business boolean NOT NULL DEFAULT false`（「收件地址同營業地址」勾勾狀態，migration `20260928000002`，回填＝配送/營業地址四欄全等且 address 非空；**不可用「地址相同就推導」代替**，因 `20260921000009` 已讓多數既有店兩者相等）。
- `suppliers.is_logistics_company`（BOOL NOT NULL DEFAULT false）：物流公司身分牌。

### 10.5 Seed 與既有資料回填
- seed `DELIVERY_DEFAULT`（「送貨」，type=delivery, price/cost 0, is_default=true, sort_order=1）——既有無運費單據預設補此方式。
- 12 個運費變體（POST-SC-5KG 等，產品「郵局運費」）→ 12 筆 logistics 方法（code=SKU、price=cost=變體批發價），原 shipping 產品 `is_hidden=true`；自動建「郵局」物流供應商（`is_logistics_company=true`）。
- ⚠️ 教訓：首版 DO loop **逐變體**建供應商造成 12 間重複「郵局」；`20260921000002` 整併為 1 間並刪除孤兒。**重跑時整產品共用一間供應商**（以產品為 outer loop、變體為 inner）。
- 既有 97 訂單 / 93 銷貨單 / 2 寄賣單補「送貨」方式＋地址自門市快照（scalar subquery 抓 stores，勿在 `UPDATE...FROM` 的 JOIN 內引用目標表）。

### 10.6 Phase B（✅ DB 層已套用，migration `20260921000003~06`）
- `upsert_shipment`/`delete_shipment`/`_recompute_doc_shipping`（migration 3，見 10.7）：寫包裹後自動重算單據 shipping_fee/cost 並補方法快照。
- 四支出貨 RPC 尾端新增 `p_delivery_method_id/p_shipping_fee/p_shipping_address`（migration `20260921000004`，**已於 `20260921000011` 收斂為單一最長簽名，勿與舊短簽名並存**，見 10.6 註記）：`create_consignment_shipment_layer`(9)、`create_order_with_sales_note`(10)、`direct_ship_order`(10)、`ship_from_pool`(11→12)。寄賣分支轉 layer（每寄賣單 1 包）、一般分支每銷貨單 1 包＋`upsert_shipment`；寫單據層快照與 shipping_address（`COALESCE` 保留既有值）；未傳方式完全維持舊行為。
- **migration `20260921000011_collapse_overloaded_rpcs.sql`（已套用）**：PostgREST 以具名參數解析時，多 overload 無法選出唯一函數即 **PGRST203**（如「轉銷貨單」 `direct_ship_order` 只傳 6 參數、`create_order_with_sales_note` 少傳配送參數時）。已 DROP 舊短簽名、每函數名只留單一「最長＋尾參數 DEFAULT」版：`create_consignment_shipment_layer`(9)、`create_order_with_sales_note`(10)、`direct_ship_order`(10)、`ship_from_pool`(12)、`adjust_inventory`(4)、`receive_purchase_items`(2)、`bump_data_version`(2)、`compare_product_row`(3，4 參數 compat wrapper 已 DROP)。⚠️ **教訓**：RPC 尾端加 DEFAULT 參數時不可與舊短簽名並存（會成為 overload 致 PGRST203），應 DROP 重建單一新簽名。
- `register_shipping_settlement` 重寫（migration 5，同 signature 需先 DROP 再 CREATE）：`p_order_item_ids` → `p_shipment_ids`，以 `SUM(shipments.cost)` 結給物流公司、join `delivery_methods` 驗證 supplier、reference_type='shipment' 防重複結算。RETURNS `{period_id, entry_id, total_amount, shipment_count}`。
- 三分享 RPC 回傳單據層 delivery 快照＋`shipments[]`（migration 5）。⚠️ `shipments` 欄位為 `delivery_method_id/title/code` 三欄分存；首版誤用 jsonb `delivery_method` 於執行時 42703，migration 6 修正。日後一律用三欄。
- **`ship_from_pool` 動態包裹列（migration `20260921000006`，Phase C-4，已套用）**：新增第 12 參數 `p_delivery_overrides jsonb DEFAULT NULL`（已於 `20260921000011` 收斂為單一 12 參數簽名，舊 8/11 參數版已 DROP）——`{ "<store_id>": { "address": {...}, "parcels": [{ delivery_method_id, fee, cost, tracking_company, tracking_number, tracking_url, note }] } }`。有 override 店家：同一店家（＝1 張銷貨單）**拆多包共享地址**（shipping_address 僅寫一次）＋逐包 `upsert_shipment`；包裹 `delivery_method_id IS NULL`（未選方式）跳過；純寄賣店家（無銷貨單、走 `create_consignment_shipment_layer`）僅取首包的 method/fee/address 帶入（寄賣層維持 1 包）。無 override 店家維持舊行為（全局 `p_delivery_method_id/fee/address`→1 包）。
- **`list_settleable_shipments(p_supplier_id) RETURNS jsonb`（migration `20260921000007`，Phase C-6，已套用）**：SECURITY DEFINER admin 守門；列出該物流公司（`suppliers.is_logistics_company`）**未結算**月結包裹——`shipments.fee_payment='monthly'` 且該方法所屬配送方式綁定該物流商（`delivery_methods.supplier_id`）且無任何已結算期間涵蓋（`accounting_entry_references` join `shipping_settlement_periods`）。回傳欄位 `id/doc_type/doc_id/doc_code/method_id/method_title/method_code/fee/cost/fee_payment/tracking_company/tracking_number/tracking_url/shipped_at/note`，`doc_code` 依 doc_type join orders/sales_notes/consignment_orders 取 code。
- Phase C（✅ C-1~C-6 全部完成）：`/admin/delivery-methods` 後台管理、配送卡片、ShipDialog 動態包裹列、詳情包裹管理（共用 `useShipments`/`useShipmentMutations`/`ParcelManager`，包裹 CRUD 走 `upsert_shipment`/`delete_shipment` RPC）、Stores 地址/預設方式（`StoresTab` 配送地址＋`DeliveryMethodPicker` 寫 `postal_code/city/district/default_delivery_method_id`）、運費結帳轉 shipments.cost（`useEntryShippingQueries` 改呼叫 `list_settleable_shipments`、`ShippingSettlementSubmission.shipmentIds`、`ShippingSettlementsPage` refs 查詢改 `reference_type='shipment'`）。
- Phase D（✅ 全部完成，2026-09-21）：門市結帳選方式＋套用店家預設（`CheckoutForm` 以 `["store-info", storeId]` 讀 stores 的 `default_delivery_method_id` 並首次載入套用；`useCreateOrder` 帶 `deliveryMethod/shippingAddress`，`orders.insert` 寫 `delivery_method_id/title/code`＋`shipping_fee`（＝method.price）＋`shipping_address`（空值存 null）；return 增 `shippingFee/grandTotal`）；分享/列印/匯出總額含運費（`getOrderTotal(items, shippingFee?)`、`SharedReceiptExport`/`exportDocExcel` 秀「配送方式＋運費＋總金額含運」）；月結 UI 以成本（C-6 已含）。

### 10.7 包裹 RPC（migration `20260921000003`）
- `public._recompute_doc_shipping(p_doc_type text, p_doc_id uuid) RETURNS jsonb`：內部 helper，SUM shipments.fee/cost 回寫單據層（orders/sales_notes/consignment_orders）並於單據方法快照為 NULL 時補第一包快照；REVOKE anon/authenticated，僅 postgres。⚠️ `min(uuid)` 不存在，取最早包裹用 `ORDER BY created_at, id LIMIT 1`。⚠️ **migration `20260921000003` 曾 `GRANT EXECUTE TO authenticated`，只 `REVOKE ... FROM PUBLIC, anon` 無法收回**（explicit grant 優先於 PUBLIC 的預設權限）→ 遠端長期存在 `authenticated` 可呼叫的落差，已於 `20261001000001` 補 `REVOKE ... FROM authenticated` 收緊；實測收緊後 `upsert_shipment`/`delete_shipment`（SECURITY DEFINER）內部呼叫仍正常。
- `public.upsert_shipment(p_doc_type, p_doc_id, p_delivery_method_id DEFAULT NULL, p_fee, p_cost, p_fee_payment DEFAULT 'one_time', p_tracking_company, p_tracking_number, p_tracking_url, p_shipped_at, p_note, p_created_by, p_shipment_id DEFAULT NULL) RETURNS jsonb`：SECURITY DEFINER、admin 守門；方法快照（title/code）＋fee/cost 預設取方法 price/cost；INSERT 或 UPDATE（`p_shipment_id` 時需同 doc 匹配）；寫完自動 `_recompute_doc_shipping`。
- `public.delete_shipment(p_shipment_id) RETURNS jsonb`：admin 守門；刪包裹後重算。
- **`public.set_doc_delivery_type(p_doc_type text, p_doc_id uuid, p_delivery_type text) RETURNS jsonb`**（migration `20261001000001_delivery_type_sync.sql`）：出貨後切換單據配送類型；`SECURITY DEFINER`、`SET search_path = public, extensions`、僅 `has_role(auth.uid(),'admin')`、`GRANT EXECUTE TO authenticated`、`REVOKE FROM public, anon`。支援 `order`/`sales_note`/`consignment_order`；類型僅 `delivery`/`logistics`/`pickup`，非法值與 doc 不存在皆回 `{ok:false, reason}`。`logistics` → 優先啟用中的預設物流方式，**無包裹時自動建立 1 包**、已有包裹時只轉換第一包；`delivery`/`pickup` → 先檢查 `accounting_entry_references(reference_type='shipment')`（運費月結已引用則拒絕刪除），否則刪除全部包裹並以 `_resolve_delivery(v_type, NULL, true)` 套預設送貨方式（`pickup` 不帶方式）。`shipping_address` 一律 `COALESCE` 保留既有值。
- ⚠️ **`_recompute_doc_shipping` 已同步 `delivery_type`（2026-10-01）**：有包裹且第一包有方式時，`delivery_type` 與方式快照**一律以第一包（`ORDER BY created_at, id LIMIT 1`）為準**（不再只在單據快照為 NULL 時補），故手動 `upsert_shipment` 新增物流包裹會自動把送貨/自取單據翻成 `logistics`（分享頁 `SharedReceiptExport` 依此顯示追蹤號）。無包裹或方式不存在則保留單據原設定；回傳 JSON 新增 `delivery_type` 鍵。簽名不變，既有呼叫端零改動。

## 11. Telegram 通知系統（2026-10-08，migration `20261008000001_telegram_notification_system.sql`，已套用遠端）

- **目的**：銷貨單（`sales_notes`）建立時即時推播到**單一管理 Telegram 群組**，並同步寫站內 `notifications`；單據回滾（刪除/修正移除）時收回或標記該訊息作廢。框架式設計（`notification_outbox` + `event_type` 分派），未來可擴充訂單/採購事件。**不通知寄賣單**（僅預留接口）。
- **表 `public.notification_outbox`**：`id`、`event_type`、`ref_type`、`ref_id`、`payload jsonb`、`status`（default `'pending'`）、`attempts`（default 0）、`last_error`、`chat_id`、`message_id bigint`、`created_at default now()`、`processed_at`。索引 `(status, created_at)`。RLS `notification_outbox_admin_all`（admin ALL，`has_role(auth.uid(),'admin'::public.system_role)`）。
- **`app_secrets`** 冪等插入 `telegram_webhook_secret`＝`encode(extensions.gen_random_bytes(32),'hex')`（**webhook 共享密鑰存 DB、非環境變數**）。`CREATE EXTENSION IF NOT EXISTS pg_net;`（原未裝）。
- **函式**（皆 `SECURITY DEFINER` + `SET search_path = public`、`REVOKE ALL ... FROM public, anon, authenticated`）：
  - `notify_admins(p_title, p_message, p_link, p_store_id DEFAULT NULL)`：`profiles JOIN user_roles ur ON ur.user_id = p.id WHERE ur.role='admin'` 寫 `notifications`（`read=false`）。⚠️ `user_roles` 欄名是 **`role`**。
  - `enqueue_notification(p_event_type, p_ref_type, p_ref_id, p_payload DEFAULT '{}')`：寫 outbox → 讀 secret → `net.http_post('https://aweqytcelujpqezjitsk.supabase.co/functions/v1/telegram-notify', headers:{x-webhook-secret}, body:{outbox_id})`（pg_net async、**交易 commit 後才送出**，故 rollback 不誤送）。
  - `retry_failed_notifications()`：掃 `status='failed' AND attempts<5` 重設 pending 重送。
  - Trigger `trgfn_sales_note_notify_insert`（AFTER INSERT ON `sales_notes`）→ `enqueue_notification('sales_note_created',...)` ＋ `notify_admins`；`trgfn_sales_note_notify_delete`（BEFORE DELETE ON `sales_notes`）→ `enqueue_notification('sales_note_recalled',...,{code})`。**單一 AFTER INSERT trigger 即涵蓋全部建立路徑**（`ship_from_pool`／`direct_ship_order`／`create_order_with_sales_note`／`import_sales_notes_batch`／`confirm_consignment_sales` 皆 INSERT `sales_notes` 一列）→ 零 RPC 改動。
- **`ALTER PUBLICATION supabase_realtime ADD TABLE public.notifications`**（DO block 冪等）；`cron.schedule('retry-failed-notifications','*/10 * * * *', 'SELECT public.retry_failed_notifications()')`。
- **Edge Function `telegram-notify`**（`supabase/functions/telegram-notify/index.ts`，`verify_jwt=false`）：以 `x-webhook-secret` 比對 DB secret（不符 401）；讀 outbox（`status='sent'` 冪等略過）→ `sales_note_created` 查 note（items `order_items(unit_price)` + `shipping_fee` 併金額＝`Σ(qty × unit_price) + shipping_fee`）組 HTML → `sendMessage` → 回寫 `chat_id`/`message_id`/`status='sent'`；`sales_note_recalled` → 找原 `message_id` → `deleteMessage`，失敗（逾 48h）改 `editMessageText`「⚠️ …已作廢」。失敗記 `status='failed'`、`attempts+1`、`last_error`。連結＝`{APP_ORIGIN}/share/sale/{code}?token={access_token}`。**環境變數**：`TELEGRAM_BOT_TOKEN`、`TELEGRAM_CHAT_ID`（群組 id 為負數）、`APP_ORIGIN`（含 `https://`）；`SUPABASE_URL`／`SUPABASE_SERVICE_ROLE_KEY` 平台自動注入。

### 11.1 `sales_note_updated
> 註：correct_sales_note() 會設定 set_config('app.sales_note_correction','1',true)，僅該 RPC 明確發送 sales_note_updated；一般 sales_notes UPDATE 由 	rgfn_sales_note_notify_update() 根據 GUC 判斷是否發送（非 1 或未設定即攔截），避免非修正 UPDATE 誤觸發。
` 事件 ＋ 多 bot（2026-10-08，migration `20261008000002_telegram_sales_note_updated
> 註：correct_sales_note() 會設定 set_config('app.sales_note_correction','1',true)，僅該 RPC 明確發送 sales_note_updated；一般 sales_notes UPDATE 由 	rgfn_sales_note_notify_update() 根據 GUC 判斷是否發送（非 1 或未設定即攔截），避免非修正 UPDATE 誤觸發。
.sql`，已套用遠端，工具名 `telegram_sales_note_updated
> 註：correct_sales_note() 會設定 set_config('app.sales_note_correction','1',true)，僅該 RPC 明確發送 sales_note_updated；一般 sales_notes UPDATE 由 	rgfn_sales_note_notify_update() 根據 GUC 判斷是否發送（非 1 或未設定即攔截），避免非修正 UPDATE 誤觸發。
`）

- **表 `public.notification_bots`**：`id`、`name`、`channel`（default `'telegram'`）、`bot_token`、`chat_id`、`event_types text[]`（default `'{}'`＝通用，涵蓋所有事件）、`is_default`、`is_active`、`created_at`、`updated_at`。索引 `idx_notification_bots_channel_default`（partial UNIQUE ON `(channel) WHERE is_default`）。RLS `notification_bots_admin_all`（admin ALL，`has_role(auth.uid(),'admin'::public.system_role)`）。BEFORE UPDATE trigger `trg_notification_bots_set_updated_at` → `public.trgfn_set_updated_at()`。
  - ⚠️ **`bot_token`／`chat_id` 可為 NULL**：Edge Function `resolveBot()` 在 DB 無值時 fallback 到環境變數 `TELEGRAM_BOT_TOKEN`／`TELEGRAM_CHAT_ID`，故不強制把機密存進 DB。
  - 種子：若表內無任何列，插入預設「管理群組」（`channel='telegram'`、`is_default=true`、token／chat 皆 NULL）。**現行實際送訊息仍走環境變數**（種子僅為日後多 bot／UI 擴充預留）。
- **`notification_outbox` 新增 `bot_id uuid REFERENCES notification_bots(id) ON DELETE SET NULL`**：記錄實際發送所使用的 bot。配套索引 `idx_notification_outbox_bot_id`（migration `20261008000003_notification_outbox_bot_id_index.sql`，已套用遠端，工具名 `notification_outbox_bot_id_index`）——補 performance advisor 的 `unindexed_foreign_keys`。既有索引 `idx_notification_outbox_status (status, created_at)` 不變。
- **函式 `public.trgfn_sales_note_notify_update()`**（`SECURITY DEFINER`、`SET search_path = public`、`REVOKE ALL ... FROM public, anon, authenticated`）：`enqueue_notification('sales_note_updated
> 註：correct_sales_note() 會設定 set_config('app.sales_note_correction','1',true)，僅該 RPC 明確發送 sales_note_updated；一般 sales_notes UPDATE 由 	rgfn_sales_note_notify_update() 根據 GUC 判斷是否發送（非 1 或未設定即攔截），避免非修正 UPDATE 誤觸發。
','sales_note',NEW.id, jsonb_build_object('code', NEW.code))` ＋ `notify_admins(...)`（寫站內 `notifications`）。
- **Trigger `trg_sales_note_notify_update`：`AFTER UPDATE ON public.sales_notes FOR EACH ROW`**。
  - ⚠️ **採泛用 UPDATE trigger 的原因**：`correct_sales_note` 是 `SECURITY DEFINER` 的多階段 RPC，只保證 `sales_notes.updated_at` 變動，逐一支援會牽動多支已驗證的 RPC body，故以單一 UPDATE trigger 蓋全。
  - ⚠️ **已知且接受的副作用**：`sync_sales_note_payment_status` 與 `update_sales_note_shipped_date` 造成的 `sales_notes` 更新同樣觸發本 trigger，可能產生無對應原訊息的 `sales_note_updated
> 註：correct_sales_note() 會設定 set_config('app.sales_note_correction','1',true)，僅該 RPC 明確發送 sales_note_updated；一般 sales_notes UPDATE 由 	rgfn_sales_note_notify_update() 根據 GUC 判斷是否發送（非 1 或未設定即攔截），避免非修正 UPDATE 誤觸發。
` outbox → Edge Function 找不到 `message_id` 時 fallback `sendMessage`（內容相同則 `editMessageText` 回 `not modified` 視為成功 no-op）。若日後噪音過大，改為僅在 `correct_sales_note` 內顯式 `enqueue_notification`。
- **Edge Function `telegram-notify`**（同檔，version 8，`verify_jwt=false`）：
  - `resolveBot(supabase, eventType, envToken, envChat)`：查 `notification_bots`（`channel='telegram' AND is_active`、`is_default DESC`），挑「`event_types` 為空（通用）或包含該事件」者；回 `{ id, token, chatId }`，DB 缺值 fallback 環境變數。
  - `buildSalesNoteText(supabase, noteId, appOrigin, heading)`：重查 `sales_notes`（含 `stores(name)`、`shipping_fee`、`access_token`、`updated_at/created_at`）＋ `sales_note_items.order_items(unit_price)`，組 HTML 訊息與分享連結；`sales_note_created` 與 `sales_note_updated
> 註：correct_sales_note() 會設定 set_config('app.sales_note_correction','1',true)，僅該 RPC 明確發送 sales_note_updated；一般 sales_notes UPDATE 由 	rgfn_sales_note_notify_update() 根據 GUC 判斷是否發送（非 1 或未設定即攔截），避免非修正 UPDATE 誤觸發。
` 共用，僅 heading 不同。
  - `sales_note_updated
> 註：correct_sales_note() 會設定 set_config('app.sales_note_correction','1',true)，僅該 RPC 明確發送 sales_note_updated；一般 sales_notes UPDATE 由 	rgfn_sales_note_notify_update() 根據 GUC 判斷是否發送（非 1 或未設定即攔截），避免非修正 UPDATE 誤觸發。
`：找該銷貨單**最新一筆 `message_id` 非空**的 outbox 列 → `editMessageText`（標題改為「✏️ 銷貨單已更新」）；Telegram 回 `not modified` 視為成功（同內容 no-op）；找不到原訊息則 fallback `sendMessage`。
  - `markSent` 現在一併回寫 `bot_id`／`chat_id`／`message_id`。
  - `sales_note_created` 改走 `resolveBot` + `buildSalesNoteText`；`sales_note_recalled` 行為不變（`deleteMessage`，逾 48h 失敗 → `editMessageText` 標記作廢）。

## 12. 跨國採購／運費分攤（2026-10-23，migration `20261023000001`–`000013`，已套用遠端，未 commit）

### 12.1 範圍
依 `C:\Users\qaz20\.opencode\plan\cross-border-procurement-plan.md` 實作「跨國採購」模組：運費單據 → 落地成本分攤 → 外幣付款 → 成本回溯重算。**第二批（同日）改為「單張採購單自我完足」**：運費管理移入採購單明細對話框，`/admin/cross-border` 轉型為純唯讀「集運倉管理」。

### 12.2 表與欄位
- **`purchase_freight_costs`**：採購單運費單據（一筆 PO 可有多筆）。欄位含 `id`、`purchase_order_id`、`freight_type`、`amount`、`currency`（TWD/USD/JPY/CNY/EUR/HKD）、`exchange_rate`（非 TWD 必填，切回 TWD 自動歸 1）、`amount_twd`（換算後彙總基準，由 trigger/RPC 寫入）、`supplier_id`、`payment_account_id`、`payment_status`、`paid_date`、`note`、`created_by`、`created_at/updated_at`。CRUD 走 `upsert_purchase_freight_cost`（12 參數單一簽名，已 DROP 舊 10 參數 overload 以修 `PGRST203`）與 `delete_purchase_freight_cost`。**不跨採購單混算**：每張運費列歸屬單一 `purchase_order_id`。
- **`purchase_orders`** 新增：`currency`、`freight_actual_weight`、`freight_allocation_method`（`by_quantity`/`by_weight`/`by_manual`）、`freight_allocation_stale`、`freight_weight_factor`、`landed_total_amount`、`original_total_amount`。（無 `code` 欄，單號以 `supplier_order_number` 顯示；無 `freight_total_amount`。）
- **`purchase_order_items`** 運費相關欄位：`unit_cost`、`original_unit_cost`、`allocated_freight`、`landed_unit_cost`、`weight_kg`、`volume_m3`、`freight_manual_weight`。（**沒有** `weight_variance`／`weight` 欄。）
- **`inventory_movements`** 新增 `unit_cost`（並回填既有列＋索引＋trigger `trgfn_inventory_movement_unit_cost`）；`receive_purchase_items` 寫入 `unit_cost`；`adjust_inventory` 加 `p_unit_cost`。
- `purchase_freight_costs.amount_twd`：非 TWD 以 `amount × exchange_rate` 換算；以此彙總運費合計。

### 12.3 RPC 簽名
- `allocate_purchase_freight(p_purchase_order_id uuid, p_apply boolean DEFAULT false) RETURNS jsonb`：公開 RPC，`SECURITY DEFINER`，僅 `authenticated` EXECUTE。`p_apply=true` 實際寫入 `allocated_freight`/`landed_unit_cost`/`landed_total_amount`/`freight_allocation_stale`/`freight_allocation_method`；`p_apply=false` dry-run（零寫入）**僅內部 `_po_allocate_freight(p_po_id, p_actor, p_dry_run)` 使用**，公開 RPC 無 dry-run 參數。
- `_po_allocate_freight(p_po_id uuid, p_actor uuid DEFAULT NULL, p_dry_run boolean DEFAULT false)`：內部 `SECURITY INVOKER` 分攤引擎，不直接對外開放。以「最大餘數法」（以分計）分攤，回傳 `{ok, method, changes:[…], dry_run, fallback, warnings, actual_weight, weight_factor, base_weight_total, freight_total_twd}`。`changes` 以 `jsonb_agg … ORDER BY sort_order, id`。
- `receive_purchase_items`：收貨時 landed cost 優先寫入 `unit_cost`。
- `pay_freight_foreign` / `pay_purchase_order_foreign`（6→5 參數）：外幣付款。
- `recalculate_purchase_order_landed_costs`：成本回溯重算。

### 12.4 `21000` pg_safeupdate 根因與修正（migration `20261023000013`）
- **症狀**：點「儲存並分攤」拋 `21000 "UPDATE requires a WHERE clause"`，遠端 `allocate_purchase_freight` line 10、`application_name=postgrest`、`user_name=authenticator`。
- **根因**：`_po_allocate_freight` 內對臨時表 `pg_temp._po_alloc_<po_id_no_dashes>`（`ON COMMIT DROP`）執行的 12 處 `EXECUTE format('UPDATE …')` **全無 `WHERE` 子句**，被 PostgREST `authenticator` session 的 pg_safeupdate 守門攔下。DB 權限層本身無問題。
- **修正**：不改 `set_config('safe_updates','off',true)`，採新編號 migration `20261023000013`（append-only，不動 `00004`），以 DO-block 錨點補丁（`pg_get_functiondef` + 字面 `replace()` + 命中次數斷言 + fail-loud + 補後計數斷言）為 12 處臨時表 `UPDATE` 逐一補上 ` WHERE poi_id IS NOT NULL`。數學完全不變。10 組錨點，預期命中 3/1/1/1/1/1/1/1/1/1，補後 `WHERE` 計數須為 12。
- **遠端驗證**：`patched_count = 12`、`update_count = 12`；端到端呼叫 `allocate_purchase_freight('b8ee03f6-…', true)` 回 `{ok:true, method:'by_quantity', freight_total_twd:80, warnings:[], fallback:false}`，**無 `21000`**；DB 落地 `allocated_freight` 合計 `80.00`、`landed_unit_cost` 386.16 / 386.15 / 31.15、`landed_total_amount=1470.00`（原 `total_amount=1390`）、`freight_allocation_stale=false`、`freight_allocation_method='by_quantity'`。
- `CREATE OR REPLACE` 不會重設 ACL；遠端確認 `proconfig={"search_path=public, extensions"}`、`provolatile=v`；`anon_exec=false`、`auth_exec=true`、`public_exec=false`。

### 12.5 權限
- `allocate_purchase_freight`、`delete_purchase_freight_cost`、`recalculate_purchase_order_landed_costs`、`upsert_purchase_freight_cost` → `anon_exec=false`、`auth_exec=true`、`public_exec=false`。
- `_po_allocate_freight` 對 `anon`/`authenticated`/`public` 皆無 EXECUTE（僅經公開 RPC 內部呼叫）。

### 12.6 前端
- `src/components/purchase/PurchaseFreightSection.tsx`：可重用元件，新增/刪除運費列、運費合計（`amount_twd`）、分攤方式選擇、實際重量輸入、預覽/套用分攤、分配結果以 `items` prop 顯示可讀品名（由父層 `localItems` 帶入，fallback `id.slice(0,8)`）。非 TWD 可填匯率，切回 TWD 自動歸 1；金額顯示統一 `formatCurrency`。
- `PurchaseOrderDetailDialog.tsx`：內嵌 `<PurchaseFreightSection items={localItems} />`，**完全不需要離開採購單明細**；舊佔位運費 Card 已移除。
- `PurchaseOrdersPage.tsx`：移除 `onCrossBorder` 與 `?po=` 深連結（repo 內已零引用）。
- `CrossBorderPage.tsx`：重寫為唯讀集運倉管理（單號搜尋＋卡片顯示商品總額/落地總額/待集運徽章，**無運費 CRUD、無明細檢視、不可點入**）；文案導引使用者至「採購單明細」處理。
- `navigation.ts`：側欄標籤改「集運倉管理」（`Globe` icon，路徑 `/admin/cross-border`；`routes/admin.tsx` 已註冊）。
- `purchase-orders/types.ts`：補 PO 與 PO 品項運費欄位。
- `types.ts` 已重生（UTF-8 no BOM）。

### 12.7 驗證
- `npm run typecheck` 0 errors；本批前端檔 `npx eslint` 0 problems；`npm run build` 通過（4005 modules，僅既有 chunk-size warning）。
- ⚠️ **未做登入後瀏覽器實測**（`/admin/purchase-orders`、`/admin/cross-border` 需登入）；UI 端「儲存並分攤」（含運費列為 0 的情境）最終確認需使用者重試。
- DB 落地與 RPC 權限見 §12.4／§12.5。