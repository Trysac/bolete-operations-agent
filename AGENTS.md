<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.

## What Lovable manages

Rules outside this block are the project's own. Change the pieces below in
Lovable, not by hand. With the [Lovable MCP](https://mcp.lovable.dev)
connected, `send_message` asks Lovable to do it; otherwise ask the user to
use the editor.

- **Database.** Do not add or edit `supabase/migrations/` or `drizzle/`.
  Ask Lovable to change the schema.
- **Generated files.** Do not edit a file whose header says it is automatically
  generated.
- **AI gateway.** Keep model calls on Lovable's gateway, and keep
  `LOVABLE_API_KEY` out of browser code.
- **Connectors.** Lovable provides native connectors. `list_connectors` shows
  which are enabled; `add_connector` only returns the dashboard link. When a
  connector is enabled, calls go through the connector gateway and need
  `LOVABLE_API_KEY`. When Lovable does not provide one, users can bring their
  own key and store it in Secrets.
- **Secrets.** Lovable manages them. Do not put secret values in the repo.
<!-- LOVABLE:END -->

- App pages live under the pathless `_shell` layout (sidebar, top bar, principles footer); `/` redirects to `/onboarding`. Why: onboarding is shown first without app chrome.
- Mock data lives in `src/data/`. Why: no backend yet.
- Cross-screen prototype state (sample-data choice, onboarding flag, decisions keyed `pedido:`/`regla:`/`inicio:`) lives in `src/lib/app-state.ts`, persisted to localStorage; "Reiniciar demo" clears it. Why: no backend; demo survives reloads.
- Contradiction data and its tier/confidence labels live in `src/data/ledger.ts`; shared citation UI in `src/components/ledger/`. Why: /radiografia and /pedidos render the same items.
- The fast-approval warning rule is `src/lib/approval-pace.ts`, tested in `src/test/approval-pace.test.ts`. Why: keeps the rule pure and testable.
- Rule staleness (>60 days or contradicted) lives in `src/lib/rule-status.ts` with a fixed prototype "today" (REFERENCE_DATE), tested in `src/test/rule-status.test.ts`. Why: mock dates must give stable ages.
- `/` redirects to `/inicio` once onboarding is completed (persisted flag; index route is ssr:false to read it), else `/onboarding`. Why: Inicio is the post-onboarding landing.
- The data source label lives in the `_shell` top bar and onboarding header, not per page. Why: guarantees it on every screen.
