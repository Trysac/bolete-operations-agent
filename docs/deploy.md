# Deploy to Cloudflare Workers (prepared, not executed)

Target: `https://bolete.josemiguelgomez.dev`, demo mode (`BOLETE_AI_MODE=demo`, no model call).
Nothing here has been run; it needs the owner's Cloudflare account.

## How the config works

`wrangler.jsonc` at the repo root holds the name, the route (custom domain) and the var.
The nitro `cloudflare_module` preset (the default of this build) merges the nearest Wrangler config
into the build output and fills in `main` and `assets`. Secrets are never written in that file.

## Steps

```sh
npm ci
npm run build
npx wrangler@4 login
npx wrangler@4 deploy
```

The domain `josemiguelgomez.dev` must be a zone in the same Cloudflare account; the custom-domain
route creates the DNS record on deploy.

## Check after deploy

1. Open `https://bolete.josemiguelgomez.dev`.
2. Run "Probar el agente (modo demo)": contradictions with citations appear and the badge reads
   "IA en modo demo".
3. `curl -sI https://bolete.josemiguelgomez.dev` answers 200.

## Live mode (optional)

```sh
npx wrangler@4 secret put GEMINI_API_KEY
```

Then set `"BOLETE_AI_MODE": "live"` in `wrangler.jsonc` and deploy again. Live spends credits;
add rate limiting first (see [security notes](security-notes.md)).

## Roll back

`npx wrangler@4 rollback` restores the previous version.
