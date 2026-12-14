# Case study: Bolete

## Problem and baseline

In a small distributor, what is promised on WhatsApp and what the stock sheet says do not match, and
nobody notices until the truck leaves short (README). The baseline is that manual cross-check by the
operations lead.

- Unsourced claims about how much time or money this costs: TODO, figures line E1. None are made here.

## Success measure

A contradiction is useful only if a person can check it. The measure is that every contradiction
shown cites the chat line and the sheet row it came from, and that nothing is shown that cannot be
cited. Regression of the classification step is gated by recorded cases (`evals/`), which is a
regression gate, not an accuracy claim.

## First deliverable

The prototype of the README: onboarding, a day-one X-ray with at most 3 contradictions, orders at
risk with draft replies a person approves, client rules, and an export of the memory. Parsing and
pairing are deterministic; one model call classifies candidate pairs.

## Result

P3 adds a demo mode that runs the real pipeline (parse, pair, classify, cite) from recorded model
answers, so a visitor sees the AI step without a key being spent. Answers carry their mode and are
labelled as recorded.

Evidence is reproduced by commands, not quoted here: `make ci` (lint, types, tests, build, secret
scan, dependency audit, e2e), and the run history in `devlog/ci.jsonl`.

## How to verify

```sh
make setup
make ci
```

The README section "Cómo verificar" lists the app-level steps. Design intent:
[docs/p3-design.md](p3-design.md).

## Limits

- Fictional data only (Distribuidora Andina); no real customer has used it.
- Recorded answers cover recorded requests; an unknown request returns `no_recording` and the UI
  falls back to the rules.
- Live mode needs a Gemini key and has not been exercised by the automated tests.
- No authentication or rate limiting; not meant for real company data on a public deployment.

## Short version

Bolete reads a WhatsApp export and a stock sheet in the browser and flags the promises that do not
match the stock, citing the chat line and the sheet row for each. Parsing is deterministic and the
model only classifies candidate pairs. The public demo replays recorded answers, labelled as such,
so the AI step is visible without spending a key.
