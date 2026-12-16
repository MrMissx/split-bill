# Deploy

Target: Cloudflare Workers with Static Assets via `@sveltejs/adapter-cloudflare` 7.x (which still pairs with SvelteKit 2; adapter 8+ requires SvelteKit 3). No Cloudflare Pages.

## Config

- `wrangler.jsonc`: worker `split-bill`, `main` = `.svelte-kit/cloudflare/_worker.js`, `assets.directory` = `.svelte-kit/cloudflare`, `assets.binding` = `ASSETS`. Adapter 7 does not fill `main` automatically, so it must be set by hand.
- No `routes` in `wrangler.jsonc` yet. The worker is reachable at `https://split-bill.mrmissx.workers.dev`. `splitbill.mrmiss.dev` still points at the old Pages project (`split-bill.pages.dev`) via a proxied CNAME; moving the domain is a separate DNS/routes change.
- `.wrangler/` and `.dev.vars` are git-ignored.

## Commands

```bash
bun run build
bun x wrangler deploy              # needs CLOUDFLARE_API_TOKEN + CLOUDFLARE_ACCOUNT_ID
bun x wrangler dev                 # local workerd on :8787
```

No CI deploy workflow: deploy is manual from a dev machine. `bun.lock` must stay committed because local/CI builds use frozen lockfile installs.

```mermaid
graph LR
  Src["src/"] -->|bun run build| Out[".svelte-kit/cloudflare<br/>_worker.js + _app/"]
  Out -->|wrangler deploy| W["Worker: split-bill<br/>split-bill.mrmissx.workers.dev"]
  Old["Pages project: split-bill<br/>split-bill.pages.dev"] -.->|CNAME, unchanged| D["splitbill.mrmiss.dev"]
```

Related: [summary.md](summary.md), [practices.md](practices.md), [plans/roadmap.md](plans/roadmap.md).
