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
