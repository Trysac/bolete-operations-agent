# Bolete Operations Agent

Build a Spanish-language web prototype called "Bolete", an operations agent inside Mycelium AI (a company "second brain"). Desktop first, no auth, no backend yet; all data is local mock data in src/data/. BRAND (strict): Colors: background #FBF9F6, card surface #F6F2EB, text #15140F, dark canvas #0B0A07, accent moss #556746, accent light #A8B59A. Signal teal #5EEAD4 is used ONLY to highlight a detected contradiction, nowhere else. Fonts: Inter Tight for headings, Inter for body, JetBrains Mono for citations (chat line numbers, sheet rows). Tone: calm, precise. Never use exclamation marks or em dashes in any copy. Generous whitespace, rounded 12px cards, thin 1px borders in #A8B59A at 40% opacity. LAYOUT: left sidebar with the wordmark (text only, "Mycelium AI") and nav items: "Inicio", "Radiografía del día uno", "Pedidos en riesgo", "Reglas de clientes", "Fuentes". Top bar shows the user "Rosa · Operaciones · Distribuidora Andina". Every screen ends with a footer strip with three fixed statements: "Cada respuesta cita su fuente", "Las acciones esperan tu aprobación", "La memoria es de la empresa". Create empty routed pages for each nav item for now (/inicio, /radiografia, /pedidos, /reglas, /fuentes), plus an onboarding flow at /onboarding that is shown first.

This project was built with [Lovable](https://lovable.dev).

## Build with Lovable

Continue developing this project in the [Lovable editor](https://lovable.dev/projects/17b8d062-1756-4437-badd-25290c82e4f2).

- **Ship faster**: describe what you want to build and Lovable handles the code.
- **Stay in sync**: every change made in Lovable is committed straight to this repository.
- **Full ownership**: this code is yours. Push to `main` on GitHub and your changes sync back into Lovable, ready for your next prompt.

## Development

Prefer working locally? You need Node.js and npm — [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating).

```sh
git clone <this-repository-url>
cd <repository-name>
npm i
npm run dev
```
