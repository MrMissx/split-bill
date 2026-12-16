# SplitBill: Summary

SvelteKit app (Svelte 5 runes, Tailwind, native UI components) that splits a shared bill among people. Items come first (manually or via Scan Receipt OCR), then people are added, then each item is assigned to people (chips; multi-assign splits evenly). A receipt only renders once every item has an assignee; it shows per-person shares plus proportional fee/discount. "Copy Bill" renders the receipt DOM to PNG to the clipboard. State is one in-memory Svelte store (`src/lib/store.ts`). The only server code is `/api/ocr` (proxies receipt photos to n8n with a secret). No persistence, no login.

```mermaid
graph LR
  Page["routes/+page.svelte<br/>items + people + assign"] --> Store["lib/store.ts<br/>billing store"]
  Store --> Receipt["components/Receipt<br/>live totals"]
  Page --> Receipt
  Receipt --> Export["components/SaveToClipboard<br/>dom-to-image to PNG"]
```

Deployed as a Cloudflare Worker with Static Assets; see [deploy.md](deploy.md).

Related: [terminology.md](terminology.md), [practices.md](practices.md), [lode-map.md](lode-map.md), [billing/summary.md](billing/summary.md), [ui/summary.md](ui/summary.md).
