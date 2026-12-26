# Bolete, the operations agent of Mycelium

Hackathon entry for 30X × Makers, challenge "Comienza con tu segundo cerebro" (Mycelium), area: Operations.

In a small distributor, what is promised on WhatsApp and what the stock sheet says do not match, and nobody notices until the truck leaves short. Bolete reads the exported WhatsApp chat and the stock sheet in the browser and shows at most 3 contradictions. Each one cites the chat line and the sheet row. Every reply is a draft that a person approves.

All data in this repo and in the demo is fictional: Distribuidora Andina, Rosa (operations lead), Bodega Sur and the other clients.

- Demo: https://bolete-operations-agent.lovable.app (sample data; the model is off on the public demo so the key cannot be spent by others; the live check runs locally, see "Run it")
- Pitch (3 min, Spanish, unlisted on YouTube): https://youtu.be/JhsaVNqP3ic
- Specs, research and decisions: [32-second-brain](https://github.com/Trysac/32-second-brain).

## Cómo verificar

![Bolete demo: sample files, 3 cited contradictions, a cited answer](docs/img/demo.gif)

The GIF is recorded from the end-to-end flow (`npm run demo:gif`). To check it yourself:

```sh
npm ci
npm test          # vitest, no network, no model calls
npm run e2e       # Playwright against the Node build in demo mode (needs `npx playwright install chromium` once)
make ci           # lint, types, tests, build, secrets scan, audit, e2e
```

Demo mode needs no keys: answers are replayed from recordings, never from a live model call.

## Demo mode vs live mode

- `BOLETE_AI_MODE=demo`: the model port replays recorded responses (`src/data/demo-cassettes/`). A request with no recording returns `no_recording` and the UI falls back to the rules and says so. This is the default when `GEMINI_API_KEY` is not set.
- `BOLETE_AI_MODE=live`: calls Gemini and needs `GEMINI_API_KEY` as a server secret. Without the key it fails with `missing_key`; it does not silently switch to demo.
- Never commit keys. The key is read only from the server environment.

## Node runtime

Besides the default Cloudflare build, the app builds as a plain Node server:

```sh
npm run build:node
PORT=3000 npm run start:node   # node .output/server/index.mjs
```

## The story the prototype follows

1. **Onboarding (`/onboarding`).** Myko, Mycelium's guide, asks Rosa 3 questions: her role, her worst recurring problem, and which chats and files run her day. She runs operations, so only Bolete opens. She uploads the chat export (.txt, or .zip with voice notes and photos) and the stock sheet (.csv, .xlsx, a pasted table or a shared Google Sheets link). Bolete says what it will never ask for, and draws the map of where her data lives. "Usar datos de ejemplo" skips the upload.
2. **Day-one X-ray (`/radiografia`).** Before Rosa asks anything: at most 3 contradictions, each with the chat quote and line, the sheet row, the soles at risk and a confidence label. Missing data shows as missing, never as an invented figure.
3. **Orders at risk (`/pedidos`).** A draft message per item. Impact tiers: grey (read only), blue (reversible, with one-tap undo), red (money or routes change; needs an explicit confirmation and names who else must agree). Approved drafts open in WhatsApp; nothing is sent automatically.
4. **Client rules (`/reglas`).** Informal rules taken from the chat ("Bodega Sur solo recibe antes de las 10"), each with who said it and when. A rule older than 60 days, or one a later message contradicts, asks to be re-confirmed.
5. **Morning home (`/inicio`).** Only exceptions: today's contradictions, oversold SKUs, overdue deliveries, rules to re-confirm, and a daily summary for WhatsApp.
6. **Sources, clients, history (`/fuentes`, `/clientes`, `/historial`).** Where each fact came from, per-client view, and the trend of soles at risk across reviews.
7. **Exportar a Mycelium.** The whole memory as a vault of Markdown notes in the ai-brain-starter format (Meta/Facts, Meta/Exceptions, Meta/Decisions, CRM), each note with YAML frontmatter and its source. Built in the browser; the company keeps its memory.

"Ver demo de 1 minuto" walks these screens on the sample data.

## How it works

- **Parsing and pairing are deterministic** (`src/engine/`): WhatsApp export parser, sheet parser (Peruvian number formats, Spanish headers), client and product matching, candidate pairs. Raw files never leave the browser.
- **One model call, used only to classify** (`src/lib/classify.functions.ts`, Gemini Flash): it receives only the candidate pairs and returns which ones contradict. The quotes, line numbers and rows shown to Rosa come from the parsed files, not from model text. If Bolete cannot cite it, it does not say it.
- **Works without the model.** Oversold SKUs and overdue deliveries come from plain rules (`src/engine/oversold.ts`, `overdue.ts`). If the call fails or times out, the screen says so and falls back to the labelled sample.
- **Prompts are versioned files** (`src/engine/contradiction-v1.md`, `contradiction-v2.md`), referenced by hash. Each run records model, tokens, latency and cost (`src/lib/pricing.ts`).
- **Tests never call the model.** `evals/` holds recorded answers (cassettes) and a baseline. The eval is a regression gate per prompt version on 5 hand-made cases, not an accuracy claim.
- **Installable PWA** (`public/sw.js`, `public/manifest.webmanifest`); screens opened once online keep working offline (runtime cache, no precache).

Stack: TanStack Start and Router, React, Tailwind, Vitest. The UI is synced to a Lovable project; all code in this repo is written and reviewed here.

## Run it

```sh
npm install
npm run dev        # http://localhost:8080
npm test           # vitest, no network, no model calls
npx tsc --noEmit -p .
npm run build
```

The live analysis needs `GEMINI_API_KEY` as a server secret (`GEMINI_MODEL` is optional, default `gemini-3.8-flash`). Without it, Bolete runs on the rules and the sample data. `npm run eval:record` re-records cassettes against the live model and spends credits; it is never run by the tests.

## History note

The first commit (`d57ad44`, 26 Nov) is the empty TanStack template that Lovable creates with a new project. The Bolete work starts at `c794a4a` on 28 Nov, after the kickoff on 27 Nov. Planning and research from 27 Nov are in [32-second-brain](https://github.com/Trysac/32-second-brain).
