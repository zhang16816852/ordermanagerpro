/**
 * React Query query key 工廠
 *
 * 統一管理所有 query key，避免字串散落各處造成快取不一致。
 * 各 hook 應優先使用此工廠產生的 key。
 */
export const queryKeys = {
  // 帳戶
  accounts: ['accounts'] as const,
  accountingCategories: ['accounting-categories'] as const,
  accountingEntries: ['accounting-entries'] as const,

  // 店家
  stores: ['admin-stores'] as const,
  storeInfo: (storeId: string) => ['store-info', storeId] as const,
  storeSalesSummary: ['store-sales-summary'] as const,

  // 訂單
  adminOrders: ['admin-orders'] as const,
  storeOrders: ['store-orders'] as const,
  orderPoBindings: (orderId: string) => ['order-po-bindings', orderId] as const,

  // 銷貨單
  adminSalesNotes: ['admin-sales-notes'] as const,
  storeSalesNotes: ['store-sales-notes'] as const,
  salesNotePayment: ['sales-note-payment'] as const,

  // 採購單
  purchaseOrders: ['purchase-orders'] as const,
  purchaseOrderDetail: (id: string) => ['purchase-order-detail', id] as const,

  // 庫存
  inventoryList: ['inventory-list'] as const,
  warehouses: ['warehouses'] as const,
  productBatches: ['product-batches'] as const,

  // 寄賣
  consignmentOrders: ['consignment-orders'] as const,
  consignmentOrderDetail: (id: string) => ['consignment-order-detail', id] as const,

  // 維修
  repairOrders: ['repair-orders'] as const,
  repairOrder: (id: string) => ['repair_order', id] as const,

  // 商品
  products: ['products'] as const,
  productCache: ['product-cache'] as const,
  storeProducts: (storeId: string, brand?: string) =>
    ['store-products', storeId, brand ?? 'all'] as const,

  // 品牌
  brands: ['brands'] as const,
  brandSeries: ['brand-series'] as const,

  // 規格
  specs: ['specs'] as const,
  categories: ['categories'] as const,

  // 通知
  notifications: ['notifications'] as const,

  // 會計（accounts/accountingEntries 已在上方定義）

  // 出貨池
  shippingPool: ['shipping-pool'] as const,
  shippingPoolItems: ['shipping-pool-items'] as const,

  // 配送方式
  deliveryMethods: ['delivery-methods'] as const,
  logisticsSuppliers: ['delivery-methods-logistics-suppliers'] as const,
  shippingSuppliers: ['shipping-suppliers'] as const,

  // 運費月結
  shippingSettlements: ['shipping-settlements'] as const,

  // 業務
  reps: ['admin-reps'] as const,
  repStores: ['admin-reps-stores'] as const,
  repCosts: (repId: string) => ['rep-costs', repId] as const,
  repCostsAll: ['admin-rep-costs-all'] as const,

  // 供應商
  suppliers: ['suppliers'] as const,
  supplierMappings: (supplierId: string) => ['supplier-mappings', supplierId] as const,

  // 對帳單
  customerStatements: ['customer-statement-shares'] as const,

  // 公開店面
  publicCategories: ['public-categories'] as const,
  publicProducts: (categoryId?: string, distinct?: boolean) =>
    ['public-products', categoryId ?? 'all', distinct ?? true] as const,
} as const;