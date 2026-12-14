# Changelog

## 1.0.0 - 2026-12-14

### Added

- Model port with `gemini` and `replay` adapters; `BOLETE_AI_MODE=live|demo`; keyless demo mode with hand-authored recordings and a demo badge.
- Node runtime build (`build:node`, `start:node`).
- Playwright e2e on the Node build and `docs/img/demo.gif`.
- Keystone process: `make ci` (lint, types, tests, build, secret scan, audit, e2e when present), pre-push hook, `devlog/`, `STATE.md`.
- `wrangler.jsonc` and `docs/deploy.md` for `bolete.josemiguelgomez.dev` in demo mode (deploy not run).
- `LICENSE` (MIT), `SECURITY.md`, `docs/security-notes.md`, `docs/case-study.md`, `docs/development-report.md`.
- `portfolio.yaml`.
