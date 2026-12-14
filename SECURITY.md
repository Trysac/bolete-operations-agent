# Security

## Reporting

Open a private security advisory on this repository (Security tab, "Report a vulnerability"). Do
not post vulnerabilities in public issues. Expect a first answer within a few days.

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
