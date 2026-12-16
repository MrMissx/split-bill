# Billing Domain

Owns people, items, assignments, and all money math. Pure client state, no server.

```mermaid
graph TD
  People["people[]"] --> P1["Person: id, name"]
  Items["items[]"] --> I1["Item: id, product, price, assignees[]"]
  People --> Calc["derived totals"]
  Items --> Calc
  Calc --> Subtotal
  Calc --> Share
  Share --> Fee
  Share --> Disc
```

Files:

- [state-store.md](state-store.md) - store shape and mutations
- [split-calculation.md](split-calculation.md) - `calculateTotals`: allocation, clamping, invariants

Related: [../terminology.md](../terminology.md), [../ui/summary.md](../ui/summary.md).
