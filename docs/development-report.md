# Development report

Hand-written for P3 (scope: [docs/p3-design.md](p3-design.md)). Measured records are in `devlog/`.

## Phases

| Phase | Content | Status |
| --- | --- | --- |
| Prototype | Engine, screens, PWA, evals on cassettes (see README) | done before P3 |
| P3 model port | `ModelClient` with gemini and replay adapters, typed errors, mode label | see `devlog/phases.jsonl` |
| P3 demo flow | Real pipeline in demo mode with cited contradictions | see `devlog/phases.jsonl` |
| P3 Node build and e2e | `build:node`, Playwright run, GIF | see `devlog/phases.jsonl` |
| P3 keystone | `make ci`, hook, devlog, STATE, docs, license, security, deploy config | scaffolded 2026-12-14 |

## Decisions

- Chose this repo over `05-acervo` and `06-portfolio-hub`: it already had React, server functions
  and a model call. Table and reasoning in [docs/p3-design.md](p3-design.md).
- Demo answers come from cassettes keyed by prompt id and payload hash; unknown request is a typed
  error, never an invented answer.
- `live` without a key fails with `missing_key`; no silent downgrade.
- `make ci` leaves out `format-check` because the repo does not pass prettier (203 files differ);
  adding it needs a one-off format commit.
- Deploy is prepared, not executed: root `wrangler.jsonc` (merged by nitro's `cloudflare_module`
  preset) plus [docs/deploy.md](deploy.md).

## What was verified, and with which command

| Check | Command |
| --- | --- |
| Lint | `npx eslint .` |
| Types | `npx tsc --noEmit -p .` |
| Tests (no network, no model) | `npx vitest run` |
| Build | `npm run build` |
| Secrets in full history | `gitleaks git --redact --no-banner .` |
| Dependencies | `npm audit --audit-level=high` |
| End to end | `npm run e2e` (skipped by `make ci` while the script is absent) |

All of them run through `make ci`; each run adds a line to `devlog/ci.jsonl`.
