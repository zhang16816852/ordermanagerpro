// Order Manager Pro — MCP Server (stdio transport)
// Exposes order creation/query tools to OpenBot / Hermes.
// Run:  SUPABASE_URL=... SUPABASE_SERVICE_KEY=... node index.js
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { z } from "zod";
import { createClient } from "@supabase/supabase-js";

const supabase = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_SERVICE_KEY
);

const server = new McpServer({
  name: "order-manager-pro",
  version: "0.1.0",
});

// ---------- list_stores ----------
server.tool("list_stores", "列出所有店家 (id, code, name)", {}, async () => {
  const { data, error } = await supabase
    .from("stores")
    .select("id, code, name")
    .order("name");
  if (error) return { content: [{ type: "text", text: `ERROR: ${error.message}` }] };
  return { content: [{ type: "text", text: JSON.stringify(data) }] };
});

// ---------- search_products ----------
server.tool(
  "search_products",
  "依關鍵字搜尋商品/變體 (name, sku, price)",
  { keyword: z.string(), store_id: z.string().uuid().optional() },
  async ({ keyword, store_id }) => {
    let q = supabase
      .from("product_variants")
      .select("id, sku, name, product_id, wholesale_price, retail_price, products(name)")
      .ilike("name", `%${keyword}%`)
      .limit(20);
    const { data, error } = await q;
    if (error) return { content: [{ type: "text", text: `ERROR: ${error.message}` }] };
    return { content: [{ type: "text", text: JSON.stringify(data) }] };
  }
);

// ---------- search_orders ----------
server.tool(
  "search_orders",
  "依單號/店家/日期搜尋訂單 (避免重複建單)",
  { code: z.string().optional(), store_id: z.string().uuid().optional(), limit: z.number().default(10) },
  async ({ code, store_id, limit }) => {
    let q = supabase.from("orders").select("id, code, store_id, status, created_at").limit(limit);
    if (code) q = q.ilike("code", `%${code}%`);
    if (store_id) q = q.eq("store_id", store_id);
    const { data, error } = await q;
    if (error) return { content: [{ type: "text", text: `ERROR: ${error.message}` }] };
    return { content: [{ type: "text", text: JSON.stringify(data) }] };
  }
);

// ---------- create_order (preview only; commit via commit_order) ----------
server.tool(
  "create_order_preview",
  "產生訂單預覽 JSON (不寫入 DB)，供使用者確認",
  {
    store_id: z.string().uuid(),
    items: z.array(z.object({
      product_id: z.string().uuid(),
      variant_id: z.string().uuid().optional(),
      quantity: z.number().int().positive(),
      unit_price: z.number().nonnegative(),
      selected_model_name: z.string().optional(),
    })),
    notes: z.string().optional(),
    consignment_mode: z.boolean().default(false),
    delivery_type: z.enum(["delivery", "logistics", "pickup"]).optional(),
    delivery_method_id: z.string().uuid().optional(),
    shipping_fee: z.number().nonnegative().optional(),
    shipping_cost: z.number().nonnegative().optional(),
    shipping_address: z.object({
      recipient: z.string().optional(),
      phone: z.string().optional(),
      postal_code: z.string().optional(),
      city: z.string().optional(),
      district: z.string().optional(),
      address: z.string().optional(),
    }).optional(),
    tracking_company: z.string().optional(),
    tracking_number: z.string().optional(),
    tracking_url: z.string().optional(),
  },
  async (args) => {
    return { content: [{ type: "text", text: JSON.stringify({ preview: args, confirm_required: true }) }] };
  }
);

// ---------- commit_order (two-phase: only after user confirms preview) ----------
server.tool(
  "commit_order",
  "實際寫入訂單 (僅在使用者明確確認預覽後呼叫)。呼叫 create_order_with_sales_note RPC。",
  {
    store_id: z.string().uuid(),
    created_by: z.string().uuid(),
    items: z.array(z.object({
      product_id: z.string().uuid(),
      variant_id: z.string().uuid().optional(),
      quantity: z.number().int().positive(),
      unit_price: z.number().nonnegative(),
      selected_model_name: z.string().optional(),
    })),
    notes: z.string().optional(),
    consignment_mode: z.boolean().default(false),
    delivery_type: z.enum(["delivery", "logistics", "pickup"]).optional(),
    delivery_method_id: z.string().uuid().optional(),
    shipping_fee: z.number().nonnegative().optional(),
    shipping_cost: z.number().nonnegative().optional(),
    shipping_address: z.object({
      recipient: z.string().optional(),
      phone: z.string().optional(),
      postal_code: z.string().optional(),
      city: z.string().optional(),
      district: z.string().optional(),
      address: z.string().optional(),
    }).optional(),
    tracking_company: z.string().optional(),
    tracking_number: z.string().optional(),
    tracking_url: z.string().optional(),
  },
  async ({ store_id, created_by, items, notes, consignment_mode,
           delivery_type, delivery_method_id, shipping_fee, shipping_cost,
           shipping_address, tracking_company, tracking_number, tracking_url }) => {
    const payload = items.map((it, idx) => ({
      product_id: it.product_id,
      variant_id: it.variant_id ?? null,
      quantity: it.quantity,
      unit_price: it.unit_price,
      selected_model_name: it.selected_model_name ?? null,
      sort_order: idx + 1,
    }));
    const rpcArgs = {
      p_store_id: store_id,
      p_created_by: created_by,
      p_notes: notes ?? null,
      p_items: payload,
      p_consignment_mode: consignment_mode,
    };
    if (delivery_type) rpcArgs.p_delivery_type = delivery_type;
    if (delivery_method_id) rpcArgs.p_delivery_method_id = delivery_method_id;
    if (shipping_fee !== undefined) rpcArgs.p_shipping_fee = shipping_fee;
    if (shipping_cost !== undefined) rpcArgs.p_shipping_cost = shipping_cost;
    if (shipping_address) rpcArgs.p_shipping_address = shipping_address;
    if (tracking_company) rpcArgs.p_tracking_company = tracking_company;
    if (tracking_number) rpcArgs.p_tracking_number = tracking_number;
    if (tracking_url) rpcArgs.p_tracking_url = tracking_url;

    const { data, error } = await supabase.rpc("create_order_with_sales_note", rpcArgs);
    if (error) return { content: [{ type: "text", text: `ERROR: ${error.message}` }] };
    return { content: [{ type: "text", text: JSON.stringify(data) }] };
  }
);

// ---------- record_correction ----------
server.tool(
  "record_correction",
  "記錄人工校正 (觸發 Hermes 演化)",
  {
    user_input: z.string(),
    agent_preview: z.any(),
    human_final: z.any(),
    correction_type: z.enum(["item", "qty", "price", "store", "reject", "other"]).default("other"),
    corrected_by: z.string().uuid().optional(),
    skill_version: z.string().optional(),
  },
  async (args) => {
    const diff = computeDiff(args.agent_preview, args.human_final);
    const { data, error } = await supabase.from("agent_corrections").insert({
      agent_id: "order-assistant",
      user_input: args.user_input,
      agent_preview: args.agent_preview,
      human_final: args.human_final,
      diff,
      correction_type: args.correction_type,
      corrected_by: args.corrected_by ?? null,
      skill_version: args.skill_version ?? null,
    }).select("id").single();
    if (error) return { content: [{ type: "text", text: `ERROR: ${error.message}` }] };

    // 非同步觸發 Hermes 演化
    fetch(process.env.HERMES_EVOLVE_URL || "http://localhost:8000/evolve", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ agent_id: "order-assistant", trigger: "correction" }),
    }).catch(() => {});

    return { content: [{ type: "text", text: JSON.stringify({ ok: true, correction_id: data.id }) }] };
  }
);

function computeDiff(preview, final) {
  // 簡化：比對 items 陣列
  const pItems = preview?.items ?? [];
  const fItems = final?.items ?? [];
  return {
    items_changed: JSON.stringify(pItems) !== JSON.stringify(fItems),
    preview_count: pItems.length,
    final_count: fItems.length,
  };
}

const transport = new StdioServerTransport();
await server.connect(transport);