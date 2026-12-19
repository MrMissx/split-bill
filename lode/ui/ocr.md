# Receipt OCR

"Scan Receipt" in `+page.svelte` takes a receipt photo and fills the items list plus itemized fees list (title, discount, fees, items). It calls our own server route, which calls the n8n workflow **Receipt OCR** (`GujWA2yCL5wCS6xr`) with a shared secret — the webhook is never called from the browser.

## Flow

1. Two buttons: **Take Receipts** opens a hidden `<input type="file" accept="image/*" capture="environment">` (camera on mobile), **Upload Receipts** opens a hidden `<input type="file" accept="image/*">` without `capture` (gallery/file picker). Both feed the same `handleReceipt`. Take Receipts (and its input) only renders when `matchMedia("(pointer: coarse)").matches` — coarse pointers get camera + gallery, desktop only sees Upload Receipts.
2. `scanReceipt()` in `lib/receipt-ocr.ts` downscales to max 1600px edge, encodes JPEG q0.85, posts `multipart/form-data` field `data` to same-origin **`/api/ocr`**.
3. `src/routes/api/ocr/+server.ts` validates the image (<=10MB), reads `SPLITBILL_OCR_SECRET` and `SPLITBILL_OCR_WEBHOOK` from `platform.env`, forwards the form to the n8n webhook URL with header `x-ocr-secret`. Missing either env var → `500 {"error":"OCR is not configured"}`. Native Workers Rate Limiting bindings proved too eventually-consistent for this (bursts sailed past the limit), so OCR uses a strict per-minute counter in a Durable Object: the separate worker `split-bill-rate-limiter` (`rate-limiter/`, deployed from that folder) exports `RateLimiter`, and split-bill binds `OCR_RATE_LIMIT` to it via `script_name`. Each request checks `ip:<cf-connecting-ip>` (limit 5/min) and `global` (limit 30/min) through `idFromName` + `fetch`; over limit → `429 {"error":"Too many scans. Try again in a minute."}` with `Retry-After: 60`, and the page toasts that message instead of the generic failure. Deploy deadline: the limiter worker must exist before split-bill deploys.
4. n8n **OCR Auth** node checks the header; wrong/missing → `401 {"error":"unauthorized"}`, right → vision model + structured output parser → JSON: `payment_to`, `currency`, `items[{name, quantity, unit_price, total_price}]`, `subtotal`, `fees[{name, amount}]`, `discount`, `total_amount`. The model keeps each printed charge line as its own fee (Tax/PB1, Service Fee, Order Fee, Delivery Fee, Packaging, Admin Fee, Rounding) and never merges them.
5. `receiptToBilling()` maps: `payment_to` -> title, `items[].total_price` (fallback `unit_price * quantity`) -> item price, `fees[]` -> itemized fee list (legacy `tax` scalar becomes one `Tax` fee), `discount` -> discount, and `service` = sum of fees. If the model finds no items (non-receipt photo), the page shows "Receipt not detected. Try another photo." and leaves state untouched.
6. `billing.setItems()` replaces items (fresh, **unassigned**) and keeps people. Assign items afterwards; receipt stays blocked until every item has an assignee.

n8n sits behind Cloudflare Access (`*.mrmisslab.my.id`, bypass only for known server IPs), which challenges Worker subrequests. A dedicated Access app **SplitBill OCR Webhook** on `n8n.mrmisslab.my.id/webhook` with a Bypass/Everyone policy lets the Worker reach the webhook; the workflow's `x-ocr-secret` check remains the real auth.

The secret and the webhook URL are Worker secrets (`SPLITBILL_OCR_SECRET`, `SPLITBILL_OCR_WEBHOOK`, set with `bun x wrangler secret put`); local dev reads `.dev.vars` (git-ignored). The webhook URL is never committed — rotating it means updating the `Webhook` node path in n8n and the Worker secret. Never prefix either with `VITE_` or import them into client code. In the n8n workflow the same secret value is a literal on the `OCR Auth` IF node (`{{ $json.headers['x-ocr-secret'] }}`), next to `Webhook` and `OCR Unauthorized` (Respond to Webhook 401). OCR takes ~30s; the button is disabled and reads "Scanning…" meanwhile.

```mermaid
sequenceDiagram
  participant P as +page.svelte
  participant OCR as lib/receipt-ocr.ts
  participant API as /api/ocr (Worker)
  participant N as n8n Receipt OCR
  U->>P: pick/capture photo
  P->>OCR: scanReceipt(file)
  OCR->>OCR: canvas resize + JPEG
  OCR->>API: POST /api/ocr (form field data)
  API->>N: POST /webhook/... + x-ocr-secret
  N->>N: OCR Auth (IF) -> AI Agent
  N-->>API: parsed JSON / 401
  API-->>OCR: JSON
  OCR-->>P: ReceiptData
  P->>P: receiptToBilling -> billing.setItems([...])
```

## Editing the workflow

The prompt and JSON schema live in n8n (`AI Agent` system message + `Structured Output Parser`). Field names returned there are consumed by `receiptToBilling`; renaming a field on either side breaks the mapping. Keep the webhook field name `data` and the `x-ocr-secret` header name unless `scanReceipt` / `+server.ts` / the IF node change together. Rotating the secret means updating three places: `.dev.vars`, `wrangler secret put`, and the `OCR Auth` node; rotating the webhook URL means the n8n `Webhook` node path plus `SPLITBILL_OCR_WEBHOOK` in `.dev.vars` and Worker secrets (prod + Preview base config).

Related: [summary.md](summary.md), [../billing/summary.md](../billing/summary.md).
