# P3 design: visible TypeScript + React + Node project with AI

Date: 2026-12-14. Scope: portfolio instruction 51, §6 P3.

## Choice: this repo (bolete-operations-agent)

| Candidate | TS | React | Node server | Visible AI | Public | Verdict |
|---|---|---|---|---|---|---|
| `05-acervo` | yes | no (Workers API only) | Workers | cited answers, recorded adapter | private | needs a whole React app |
| `bolete-operations-agent` | yes | yes (TanStack Start) | server functions | classify + ask, cassettes | public | **chosen** |
| `06-portfolio-hub` | yes | yes | static | none | private | no AI product |

Bolete already has the React app, server functions and a model call, but the public demo
turns the model off, so a visitor never sees the AI step. P3 closes that gap.

## Changes

1. **Model port** (`src/lib/model/`): one `ModelClient` with two adapters.
   - `gemini`: the current fetch code, key only from the server env.
   - `replay` (demo): answers from recorded cassettes keyed by prompt id and a hash of the
     request payload. Unknown request: a typed `no_recording` error; the UI falls back to the
     rules and says so. Never an invented answer.
   - Mode: `BOLETE_AI_MODE=live|demo`; default `demo` when `GEMINI_API_KEY` is absent.
     `live` without a key fails with `missing_key` (no silent downgrade).
   - Every response carries `mode` so the UI can label it.
2. **Demo flow that runs the real pipeline**: "Probar el agente (modo demo)" parses the sample
   files, builds candidate pairs, calls the classify server function (replay adapter) and
   renders the cited contradictions. Ask Bolete offers suggested questions that have recordings.
   A visible badge: "IA en modo demo: respuestas grabadas, sin llamada al modelo".
3. **Node runtime**: `build:node` / `start:node` (nitro `node-server` preset) next to the
   default Cloudflare build. The e2e test runs against the Node build in demo mode.
4. **Evidence**: Playwright e2e (sample → contradictions with citations → ask → cited answer),
   GIF in `docs/img/demo.gif` from the same run.
5. **Deploy prepared, not executed**: Cloudflare Workers config for
   `bolete.josemiguelgomez.dev` with `BOLETE_AI_MODE=demo`; exact steps in `docs/deploy.md`.
6. **Keystone**: `make ci`, pre-push hook, `devlog/`, `STATE.md`, development report,
   LICENSE, SECURITY.md, case study, "Cómo verificar" in the README.

## Honesty rules

- Recorded answers are labelled as recorded; hand-authored ones say so in the cassette.
- No metric in the README without the command that produces it.
- Fictional data only (Distribuidora Andina).
