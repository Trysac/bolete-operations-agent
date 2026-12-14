# Journal

## 2026-12-14

- Done: P3 scaffolding (scope in [docs/p3-design.md](../docs/p3-design.md)): `Makefile`, `scripts/run-target.mjs`, pre-push hook, devlog, STATE, development report, case study, deploy and security docs, LICENSE, SECURITY, CHANGELOG, `portfolio.yaml`, `wrangler.jsonc`.
- Failed: nothing yet.
- Learned: prettier fails on 203 files (mostly Lovable-generated UI), so `format-check` is left out of `make ci` until a one-off format commit.
- Decisions: Cloudflare config lives in a root `wrangler.jsonc`; nitro's `cloudflare_module` preset merges the nearest Wrangler config into the build output. No deploy is run from the repo's tooling.
