---
name: playwright
description: "Use Playwright MCP (tools.playwright.*) to drive the user's logged-in Chrome via the extension bridge for browser automation, UI verification, and E2E smoke tests on this project. Triggers on: browser automation, open page, click, fill form, screenshot, check UI, verify page, test flow, Playwright, E2E, 瀏覽器, 自動化, 驗證頁面."
---

# Playwright MCP — Browser Automation Skill

This project uses Playwright MCP in **extension mode**, connected to the user's daily Chrome (logged-in state preserved). Tools are called from Code Mode as `tools.playwright.*`.

## Setup (already configured)
- `opencode.json` → `mcp.playwright` with `--extension` and `PLAYWRIGHT_MCP_EXTENSION_TOKEN`
- Chrome extension: **Playwright MCP Bridge** (must be installed & connected)
- Token is stored in `opencode.json`; rotating the token in Chrome invalidates the old one (update config accordingly)

## Key tools (call from `execute`)
- `tools.playwright.browser_navigate({ url })` — navigate current tab
- `tools.playwright.browser_snapshot()` — accessibility tree (refs for click/fill)
- `tools.playwright.browser_click({ element, ref })` — click
- `tools.playwright.browser_fill({ ref, value })` — fill input
- `tools.playwright.browser_screenshot({ fullPage })` — capture
- `tools.playwright.browser_wait({ text?, selector?, url?, timeoutMs? })` — wait condition
- `tools.playwright.browser_evaluate({ function })` — run JS in page
- `tools.playwright.browser_close()` — close browser

## Project context
- Dev server: `http://localhost:8080` (Vite, port 8080 — NOT 3000/5173)
- Admin routes: `/admin/*` (requires admin login)
- Store routes: `/store/*` or `/dashboard` (requires store member)
- Public: `/`, `/shop`, `/shop/:productId`
- Shared receipts: `/share/order/:id`, `/share/sale/:id`, `/share/consignment/:id`, `/share/statement/:id`

## Common workflows

### Verify a UI change on dev server
```js
await tools.playwright.browser_navigate({ url: "http://localhost:8080/admin/orders" });
await tools.playwright.browser_wait({ text: "訂單" });
const snap = await tools.playwright.browser_snapshot();
const shot = await tools.playwright.browser_screenshot({ fullPage: true });
return { snapshot: snap, screenshot: shot };
```

### Debug a request
Use `browser_evaluate` to read `window` state, or check network via console. For API debugging prefer `browser_console` / `browser_network_*` if available.

## Important notes
- This is the **user's real Chrome** — actions have real side effects (form submissions, logins). Confirm destructive actions with the user first.
- Do not automate payment/checkout flows without explicit confirmation.
- Refs from `browser_snapshot` expire when the page changes; re-snapshot after navigation/DOM updates.
- The in-app `tools.browser.*` (desktop app browser) is separate from Playwright MCP (`tools.playwright.*`). Use Playwright MCP for real Chrome automation; use in-app browser for showing workspace files.
- If MCP becomes unavailable, fall back to in-app browser tools or Playwright test runner (`npm run test:e2e`).
