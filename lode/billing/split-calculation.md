# Split Calculation

Lives in `src/lib/billing/calculate.ts` as `calculateTotals(bill, discount, service)`. Receipt renders it directly: `const totals = $derived(calculateTotals($billing, discount, services))`. Pure and node-runnable, so `test/billing.test.ts` exercises it without a browser.

```ts
items        = each item with price = max(price ?? 0, 0), valid assignees only
subtotal     = sum(item.price)
complete     = every item has at least one valid assignee
per item     = allocate(item.price, 1 per assignee)   // split evenly
personSubtot = sum of that person's item shares
discount     = min(abs(discount ?? 0), subtotal)
service      = abs(services ?? 0)
grandTotal   = subtotal - discount + service
weights      = personSubtot (if any > 0) else 1 each
personFee    = allocate(service, weights)[i]
personDisc   = -allocate(discount, weights)[i]
personTotal  = allocate(grandTotal, weights)[i]
```

`allocate` is a largest-remainder allocator: floor each `total * weight / sum`, then hand leftover units to the largest fractional parts. Every item split sums exactly to its price (10_000 over 3 → 3334/3333/3333), and per-person totals sum exactly to the grand total (subtotal 200_000 + 10_000 fee → 69_999 + 70_000 + 70_000; plain multiplication gave 209_999).

## Invariants

- `sum(people.total) === grandTotal` when `complete`; same for `service` and `discount`.
- All per-person amounts are integers.
- Discount clamped to subtotal → `grandTotal >= 0`, no negative person total.
- Blank discount yields `0`, never `-0`.
- Zero subtotal splits fee evenly instead of NaN.
- Negative prices count as 0.
- Items without assignees contribute to `subtotal`/`grandTotal` but no person's share; `complete` is `false` and the UI blocks the receipt.
- If no people exist, `people` is `[]` (no divide-by-zero).

```mermaid
flowchart LR
  Items["items (price clamped >= 0)"] --> Split["per item: allocate(price, 1 per assignee)"]
  Split --> PSub["person subtotals"]
  Split --> Complete{"every item assigned?"}
  Items --> Subtotal
  Subtotal --> Grand["grand total"]
  Discount["clamp(abs, subtotal)"] --> Grand
  Fee["abs(services)"] --> Grand
  Grand --> Alloc["allocate(total, person subtotals)"]
  PSub --> Alloc
  Alloc --> PersonTotal["whole IDR, sums exactly"]
```

Related: [state-store.md](state-store.md), [../ui/receipt-export.md](../ui/receipt-export.md), [../practices.md](../practices.md).
