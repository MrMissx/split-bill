# Receipt OCR

"Scan Receipt" in `+page.svelte` takes a receipt photo and fills the bill: first payer, items, discount, service fee (receipt tax), and title. Sending happens client-side to the n8n workflow **Receipt OCR** (`GujWA2yCL5wCS6xr`).

## Flow

1. Hidden `<input type="file" accept="image/*" capture="environment">` is triggered by the Scan Receipt button.
2. `scanReceipt()` in `lib/receipt-ocr.ts` downscales the image to max 1600px edge, encodes JPEG q0.85, posts `multipart/form-data` field `data` to `https://n8n.mrmisslab.my.id/webhook/31570c57-11c2-42b7-b0d7-0ab6be81871c`.
3. n8n runs the vision model + structured output parser and responds with JSON: `payment_to`, `currency`, `items[{name, quantity, unit_price, total_price}]`, `subtotal`, `tax`, `discount`, `total_amount`.
4. `receiptToBilling()` maps it: `payment_to` -> title and payer name, `items[].total_price` (fallback `unit_price * quantity`) -> item price, `tax` -> service fee, `discount` -> discount.
5. Scan **replaces** the whole payer list with one payer; add people afterwards.

The webhook is public (no auth) and reflects `Access-Control-Allow-Origin` for the origin, so no preflight/custom headers are needed. OCR takes ~30s; the button is disabled and reads "Scanning…" meanwhile.

```mermaid
sequenceDiagram
  participant P as +page.svelte
  participant OCR as lib/receipt-ocr.ts
  participant N as n8n Receipt OCR
  U->>P: pick/capture photo
  P->>OCR: scanReceipt(file)
  OCR->>OCR: canvas resize + JPEG
  OCR->>N: POST /webhook/... (form field data)
  N-->>OCR: parsed JSON
  OCR-->>P: ReceiptData
  P->>P: receiptToBilling -> biling.set([...])
```

## Editing the workflow

The prompt and JSON schema live in the n8n workflow (`AI Agent` system message + `Structured Output Parser`). Field names returned there are consumed by `receiptToBilling`; renaming a field on either side breaks the mapping. Keep the webhook field name `data` unless `scanReceipt` changes too.

Related: [summary.md](summary.md), [../billing/summary.md](../billing/summary.md).
