# devlog: how Bolete's P3 work was built

Measured records of the P3 work (model port, demo flow, Node build, e2e, deploy config).
Anything estimated carries `"estimated": true`. Tokens and cost are `"token_source": "unavailable"`
when they could not be measured; no numbers are invented.

| File | Content | Written by |
| --- | --- | --- |
| `sessions.jsonl` | One line per work session | the agent, at session close |
| `errors.jsonl` | One line per error or rework that cost time | the agent, when fixed |
| `phases.jsonl` | One line per closed phase | the agent, at phase close |
| `ci.jsonl` | One line per local validation (`make ci`, `make e2e`) | `scripts/run-target.mjs` |
| `journal.md` | Diary: done, failed, learned, decisions | the agent |

`make ci` is the only validation gate (no GitHub Actions). `.githooks/pre-push` runs it unless
the current commit already has a green, clean run in `ci.jsonl`.
