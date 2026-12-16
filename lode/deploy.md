# Deploy

Target: Cloudflare Workers with Static Assets via `@sveltejs/adapter-cloudflare` 7.x (which still pairs with SvelteKit 2; adapter 8+ requires SvelteKit 3). Cloudflare Pages project `split-bill` was deleted after cutover.

## Config

- `wrangler.jsonc`: worker `split-bill`, `main` = `.svelte-kit/cloudflare/_worker.js`, `assets.directory` = `.svelte-kit/cloudflare`, `assets.binding` = `ASSETS`, route `splitbill.mrmiss.dev` as a custom domain, `workers_dev: true`. Adapter 7 does not fill `main` automatically, so it must be set by hand.
- Custom domains create their own DNS record; do not keep a hand-made CNAME alongside them.
- `.wrangler/` and `.dev.vars` are git-ignored.
- Worker secret `SPLITBILL_OCR_SECRET` (set via `bun x wrangler secret put`) is read by `/api/ocr` and must match the `x-ocr-secret` value in the n8n `OCR Auth` node. Local dev: `.dev.vars`.

## CI

Connected to GitHub via Cloudflare Workers Builds: repo `MrMissx/split-bill`, production branch `master`, build `bun run build`, deploy `bun x wrangler deploy`. Previews are on: other branches build with `bun x wrangler preview` (needs `"previews": {}` in `wrangler.jsonc`). Preview secrets are per Preview, not inherited from production. `SPLITBILL_OCR_SECRET` is set on the **Preview base config** (`bun x wrangler preview base-config secret put SPLITBILL_OCR_SECRET`), so new branch previews inherit it; a preview without it returns 500 (`OCR is not configured`) from `/api/ocr`. Pushes to `master` auto-deploy. Connection was made with a user-owned token via `POST /accounts/{id}/builds/workers`.

## Commands

```bash
bun run build
bun x wrangler deploy              # manual deploy, needs CLOUDFLARE_API_TOKEN + CLOUDFLARE_ACCOUNT_ID
bun x wrangler dev                 # local workerd on :8787
```

`bun.lock` must stay committed for CI.

```mermaid
graph LR
  Repo["GitHub main"] -->|push| Build["Workers Build<br/>bun run build + bun x wrangler deploy"]
  Src["src/"] -->|local build| Out[".svelte-kit/cloudflare<br/>_worker.js + _app/"]
  Build --> W["Worker: split-bill"]
  Out -->|manual wrangler deploy| W
  W --> D["splitbill.mrmiss.dev"]
  W --> S["split-bill.mrmissx.workers.dev"]
```

Related: [summary.md](summary.md), [practices.md](practices.md), [plans/roadmap.md](plans/roadmap.md).
