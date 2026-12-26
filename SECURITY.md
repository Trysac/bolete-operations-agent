# Security

## Reporting

Open an issue that says only that you found a vulnerability and which file it affects, without details or
steps to exploit it. You will get a private channel to send the rest.

## What the project does about it

- **No secrets in the repo.** `GEMINI_API_KEY` is read only on the server, from the environment or a
  Worker secret. `make gitleaks` scans the full git history and is part of `make ci`.
- **Dependencies:** `npm audit --audit-level=high` is part of `make ci`.
- **Raw files stay in the browser.** The model call receives only candidate pairs, never the files.
- **Demo mode** answers from recorded cassettes and makes no model call, so a public visitor cannot
  spend a key.
- **Fictional data only** (Distribuidora Andina). Do not submit real chats or sheets to a public
  deployment.

More detail: [docs/security-notes.md](docs/security-notes.md).
