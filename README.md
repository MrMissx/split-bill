# SplitBill

Split a shared bill fairly among friends: add payers and items (IDR), set a global discount and service fee, get a live receipt with proportional shares, then "Copy Bill" to copy the receipt as a PNG.

Client-only SvelteKit 2 + Svelte 5 app. No backend, no persistence.

## Develop

```bash
bun install
bun run dev        # vite dev
bun run check      # svelte-check
bun run test       # node --test
bun run lint       # prettier + eslint
```

## Deploy

Runs as a Cloudflare Worker with static assets (see `wrangler.jsonc`, `lode/deploy.md`).

```bash
bun run build
bun x wrangler deploy
```

Project memory lives in `lode/` — read `lode/lode-map.md` first.
