# Billing State Store

Single writable store in `src/lib/store.ts`, exported as `billing`. Shape: `{ people: PersonSchema[], items: ItemSchema[] }`.

```ts
interface ItemSchema {
	id: string
	product: string
	price: number | null
	assignees: string[]
}
interface PersonSchema {
	id: string
	name: string
}
```

Mutators: `addPerson()`, `removePerson(id)`, `addItem()`, `removeItem(id)`, `toggleAssignee(itemId, personId)`, `setItems(items)` (OCR replace, keeps people), plus `subscribe/set/update`.

## Invariants

- `id` generated with `crypto.randomUUID()`.
- `removePerson` also strips that id from every `item.assignees` — no dangling ids.
- `setItems` replaces items with fresh unassigned ones and keeps existing people.
- New items start with `product: "Item <n>"`, `price: null`, `assignees: []`.
- Price `null` = unset, treated as 0 in math.
- No persistence: refresh loses state (roadmap).

```mermaid
sequenceDiagram
  participant UI as Page
  participant S as billing
  UI->>S: addPerson() / addItem()
  UI->>S: toggleAssignee(itemId, personId)
  UI->>S: removePerson(id)
  S-->>UI: people updated, id stripped from assignees
```

Related: [summary.md](summary.md), [split-calculation.md](split-calculation.md), [../practices.md](../practices.md).
