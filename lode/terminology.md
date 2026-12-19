# Terminology

- Person - person sharing the bill. `{ id, name }` (`PersonSchema`).
- Item - one purchased line `{ id, product, price, assignees }` (`ItemSchema`) in the top-level `items` array.
- Assignee - person id listed on an item; one item can have many, split evenly.
- Bills (field) - a payer's list of items. Not a separate invoice. Prefer "items" in prose.
- Price - item amount in IDR. `null` = unset, treated as 0 in math.
- Subtotal - sum of all item prices across all payers, before fee and discount.
- Fees - itemized extra charges (`fees[{ name, amount }]`); total is `services` passed to `calculateTotals`, split proportionally. Receipt shows each fee line on top and the per-person sum as "Fees".
- Discount - user types a positive number; used as negative (`trueDiscount = -abs(discount)`).
- Grand Total - `subtotal + services + trueDiscount`.
- Share - person's `subTotal / subtotal`. Ratio used to split fee, discount, grand total. Item shares come from splitting each item evenly among its assignees.
- Person Total - person's allocated slice of grand total (allocated, never raw multiplication).
- Receipt - the `#receipt` figure rendered live on the right; also the exported image.
- Copy Bill - button that exports `#receipt` as PNG to clipboard.
- billing - exported store object in `src/lib/store.ts` (`{ people, items }` store + mutators; see [billing/state-store.md](billing/state-store.md)).
- IDR / Rp. - Indonesian Rupiah, formatted with `Intl.NumberFormat("en-US", { currency: "IDR" })`.
