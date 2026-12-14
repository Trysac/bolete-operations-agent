## Estado: CERRADO EN CÓDIGO (2026-12-14)
## Falta (Miguel)
- [ ] Desplegar en bolete.josemiguelgomez.dev — `npm ci && npm run build && npx wrangler@4 login && npx wrangler@4 deploy` (pasos completos en docs/deploy.md) — requiere su cuenta de Cloudflare y el DNS de josemiguelgomez.dev
- [ ] Clave de Gemini como secreto del Worker, solo si quiere modo en vivo — `npx wrangler@4 secret put GEMINI_API_KEY` y luego poner `BOLETE_AI_MODE=live` en wrangler.jsonc y volver a desplegar — la clave es suya y no se guarda en el repo
- [ ] Fijar el repo en su perfil y destacarlo en el Hub — pin en github.com/Trysac (Customize your pins) y entrada del Hub según portfolio.yaml — solo él decide qué se muestra en su perfil
- [ ] Volver a publicar la demo de Lovable si quiere que coincida con main — Lovable, Publish, sobre el último main — la cuenta de Lovable es suya
