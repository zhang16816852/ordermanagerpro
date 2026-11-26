# Order Manager Pro — MCP Server

Exposes order creation/query tools to OpenBot / Hermes Agent.

## Run
```bash
cd tools/order-mcp-server
npm install
SUPABASE_URL=... SUPABASE_SERVICE_KEY=... node index.js
```

## OpenBot 設定
在 桌面端「設定 → 智能體 → MCP 配置」新增 stdio server：
```json
{
  "order-manager-pro": {
    "command": "node",
    "args": ["/path/to/tools/order-mcp-server/index.js"],
    "env": {
      "SUPABASE_URL": "...",
      "SUPABASE_SERVICE_KEY": "...",
      "HERMES_EVOLVE_URL": "http://localhost:8000/evolve"
    }
  }
}
```

## Tools
- list_stores
- search_products
- search_orders
- create_order_preview
- record_correction  (觸發 Hermes 演化)

## Hermes Evolution Service
另見 `../hermes-evolve-service/`。啟動：
```bash
cd tools/hermes-evolve-service
pip install -r requirements.txt
SUPABASE_URL=... SUPABASE_SERVICE_ROLE_KEY=... python main.py
```