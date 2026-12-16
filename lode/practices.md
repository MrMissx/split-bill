# Practices

- Svelte 5 runes (`$state`, `$derived`, `$props`) in components. Store reads still use `$store` syntax in pages and Receipt.
- Mutate billing state through `billing` methods. Exception: `bind:value={$billing.items[i]...}` writes straight into the store.
- Styling: Tailwind utility classes. Merge classes with `cn()` from `src/lib/utils.ts` (clsx + tailwind-merge).
- UI is native Svelte + Tailwind: `src/lib/components/{Button,Input,Toast}`. No UI library (no bits-ui / shadcn-svelte). Import via aliases `@component/...`, `$lib/...`, `@layouts/...`. `Button` takes `variant` (`default`/`destructive`), `size` (`default`/`sm`/`icon`), `disabled`, `onclick`.
- Each component folder has `Component.svelte` + `index.ts` barrel. Follow that for new components.
- Icons: `~icons/mdi/<name>` via unplugin-icons.
- Money math: always `?? 0` on nullable prices and fees. Format only via `IdrFormat`.
- All totals come from `calculateTotals` in `src/lib/billing/calculate.ts`. Never re-derive a total inside a component.
- Checks: `bun run format`, `bun run lint` (prettier + eslint), `bun run check` (svelte-check), `bun run test` (node --test).
- Tests: plain `node --test test/*.test.ts`. Node 22+ strips types natively, so a pure module in `src/lib` is testable with zero extra deps. Only pure modules qualify — `$lib/*` aliases resolve through `.svelte-kit/tsconfig.json`, which node ignores.
- Package manager: `bun` only, pinned by `packageManager: "bun@1.4.4"` in `package.json`. The lockfile is the text `bun.lock` (Bun >= 1.2 format) — never regenerate `bun.lockb`. Deploys go through Wrangler (see [deploy.md](deploy.md)), so any dependency change must ship an updated `bun.lock` in the same commit.

## Invariants

- Store holds `{ people, items }`. Items can exist with no people; an item is assignable to any number of people; `removePerson` cleans assignees. Receipt is only valid when every item has an assignee (`complete`).
- Discount is always >= 0 in the store/input and subtracted once in `calculateTotals`; the receipt renders it as `-discount`. It is clamped to the subtotal.
- Per-person totals always sum to grand total. See [billing/split-calculation.md](billing/split-calculation.md).

## Lessons

- Rounding must be allocated, not computed per person. See [billing/split-calculation.md](billing/split-calculation.md).
- `navigator.clipboard.write` is not awaited in SaveToClipboard. Failures are silent.

Related: [summary.md](summary.md), [ui/receipt-export.md](ui/receipt-export.md).
