import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { onboardingSteps } from "@/data/organization";
import { PrinciplesFooter } from "@/components/PrinciplesFooter";

export const Route = createFileRoute("/onboarding")({
  head: () => ({
    meta: [
      { title: "Bienvenida · Bolete" },
      { name: "description", content: "Conoce a Bolete, el agente de operaciones de Mycelium AI." },
      { property: "og:title", content: "Bienvenida · Bolete" },
      { property: "og:description", content: "Conoce a Bolete, el agente de operaciones de Mycelium AI." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Onboarding,
});

function Onboarding() {
  const [step, setStep] = useState(0);
  const current = onboardingSteps[step] ?? onboardingSteps[0]!;
  const isLast = step === onboardingSteps.length - 1;

  return (
    <div className="flex min-h-screen flex-col">
      <header className="px-10 py-7 font-heading text-lg font-semibold tracking-tight">Mycelium AI</header>
      <main className="flex flex-1 items-center justify-center px-10">
        <div className="w-full max-w-xl rounded-xl border border-hairline bg-surface p-12">
          <p className="font-mono text-xs text-muted-foreground">
            {String(step + 1).padStart(2, "0")} / {String(onboardingSteps.length).padStart(2, "0")}
          </p>
          <h1 className="mt-6 font-heading text-3xl font-semibold tracking-tight">{current.title}</h1>
          <p className="mt-4 leading-relaxed text-muted-foreground">{current.body}</p>
          <div className="mt-10 flex items-center justify-between">
            <button
              type="button"
              onClick={() => setStep((s) => Math.max(0, s - 1))}
              disabled={step === 0}
              className="text-sm text-muted-foreground transition-colors hover:text-foreground disabled:opacity-0"
            >
              Atrás
            </button>
            {isLast ? (
              <Link to="/inicio" className="rounded-lg bg-primary px-5 py-2.5 text-sm font-medium text-primary-foreground hover:bg-primary/90">
                Empezar
              </Link>
            ) : (
              <button
                type="button"
                onClick={() => setStep((s) => s + 1)}
                className="rounded-lg bg-primary px-5 py-2.5 text-sm font-medium text-primary-foreground hover:bg-primary/90"
              >
                Continuar
              </button>
            )}
          </div>
        </div>
      </main>
      <PrinciplesFooter />
    </div>
  );
}
