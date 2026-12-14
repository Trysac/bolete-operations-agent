# Security notes

| Topic | Decision | Check |
| --- | --- | --- |
| Model key | Server-only env var or Worker secret; never in `VITE_*`, never in the client bundle. | `make gitleaks` |
| Live without key | Fails with `missing_key`; no silent downgrade to demo. | unit tests of the model port |
| Demo mode | Replay adapter, no network call. Unknown request returns `no_recording` and the UI falls back to rules. | unit and e2e tests |
| Uploaded files | Parsed in the browser; only candidate pairs reach the server function. | code in `src/engine/` and `src/lib/` |
| Dependencies | High and critical advisories fail the gate. | `make audit` |
| Deploy | Secrets via `wrangler secret put`, not in `wrangler.jsonc`. | [docs/deploy.md](deploy.md) |

Known limits: the demo has no authentication and no rate limit of its own beyond what Cloudflare
applies; it holds fictional data only. A live deployment with a real key would need rate limiting
before being exposed publicly.

## Scanner results (2026-12-14, branch feat/p3-ai-demo)

| Scanner | Result |
| --- | --- |
| gitleaks | 4 `generic-api-key` hits on the `key` field of `src/data/demo-cassettes/*.json`: sha256 request hashes, not credentials. Listed by fingerprint in `.gitleaksignore`; a newly recorded cassette needs its fingerprint added. Then no leaks (`make gitleaks`). |
| osv-scanner (`package-lock.json`, 597 packages) | No issues found. |
| semgrep `p/default` | 4 findings, all reviewed as false positives: `spawn-shell-true` in `scripts/ci-run-e2e.mjs`, `scripts/pre-push-gate.mjs`, `scripts/run-target.mjs` (constant arguments; `shell` is needed on Windows to run `.cmd` shims) and `detect-non-literal-regexp` in `src/lib/xlsx.ts:76` (the attribute name is always a string literal from the same file, never user input). |
| trivy | Not run: not installed on the build machine. |
