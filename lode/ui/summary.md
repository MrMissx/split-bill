# UI

Routes: `src/routes/+layout.svelte` (Toaster, Header, Footer, SEO head) and `src/routes/+page.svelte` (editor left, receipt right; stacks on mobile).

Components:

- `lib/components/Receipt`: live receipt. Holds no math — delegates to `calculateTotals` and renders `totals`. Owns only the clock (`$state`, `onMount` interval); title is a bindable prop owned by +page.svelte.
- `lib/components/SaveToClipboard`: "Copy Bill" button.
- `lib/components/Button`, `Input`, `Toast`: local native components (`Component.svelte` + `index.ts`). Toast state lives in `lib/toast.svelte.ts`.
- `lib/layouts/Header`, `lib/layouts/Footer`.

Editor flow: Items (name, price) -> People -> Assign chips per item (toggle, multi-assign) -> discount + itemized fees (name + amount per row, Add Fee / delete). Receipt is blocked (placeholder, no Copy Bill) until every item has at least one assignee. Page-local state: `discount`, `fees`, `title` are `$state` in +page.svelte; `serviceTotal` is `$derived` from the fees sum and passed to Receipt alongside `fees` for per-fee lines. Scan Receipt fills items/discount/fees/title from OCR ([ocr.md](ocr.md)). Numeric inputs carry `min={0}`, and `calculateTotals` clamps again so a pasted or typed negative still cannot produce a negative receipt.

```mermaid
graph TD
  Layout["+layout.svelte"] --> Header
  Layout --> Page["+page.svelte"]
  Layout --> Footer
  Page --> Editor["payer/item editor"]
  Page --> Receipt
  Receipt --> SaveToClipboard
```

Related: [ocr.md](ocr.md), [receipt-export.md](receipt-export.md), [../billing/summary.md](../billing/summary.md), [../practices.md](../practices.md).
