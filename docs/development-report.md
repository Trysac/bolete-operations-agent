# Development report

Hand-written for P3 (scope: [docs/p3-design.md](p3-design.md)). Measured records are in `devlog/`.

## Phases

| Phase | Content | Status |
| --- | --- | --- |
| Prototype | Engine, screens, PWA, evals on cassettes (see README) | done before P3 |
| P3 model port | `ModelClient` with gemini and replay adapters, typed errors, mode label | done 2026-12-14 (`devlog/phases.jsonl`) |
| P3 demo flow | Real pipeline in demo mode with cited contradictions | done 2026-12-14 (`devlog/phases.jsonl`) |
| P3 Node build and e2e | `build:node`, Playwright run, GIF | done 2026-12-14 (`devlog/phases.jsonl`) |
| P3 keystone | `make ci`, hook, devlog, STATE, docs, license, security, deploy config | done 2026-12-14 |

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
| End to end | `npm run e2e` (Playwright on the Node build, demo mode, no key) |

All of them run through `make ci`; each run adds a line to `devlog/ci.jsonl`.

## Closing run (2026-12-14)

- `make ci` green on `24a60f1`: 207 unit tests, 2 e2e tests, gitleaks clean, `npm audit` clean
  (record in `devlog/ci.jsonl`).
- osv-scanner and semgrep results in [docs/security-notes.md](security-notes.md); trivy not run.
- Independent fresh-context diff review: PASS, no critical or high findings.
- One error during the phase: gitleaks flagged the cassette request hashes; fixed with
  `.gitleaksignore` (`devlog/errors.jsonl`).
