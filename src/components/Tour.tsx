import { useNavigate } from "@tanstack/react-router";
import { useEffect } from "react";
import { setTourStep, startTour, useAppState } from "@/lib/app-state";
import { tourSteps } from "@/lib/tour";

/** R42: one button starts the guided demo from onboarding or the sidebar. */
export function TourStartButton({ className = "" }: { className?: string }) {
  const navigate = useNavigate();
  return (
    <button
      type="button"
      onClick={() => {
        startTour();
        navigate({ to: tourSteps[0]!.route });
      }}
      className={`underline-offset-4 hover:text-foreground hover:underline ${className}`}
    >
      Ver demo de 1 minuto
    </button>
  );
}

/** R42: the step card. Bottom sheet on a phone, corner card on a wide screen. */
export function TourPanel() {
  const { tourStep } = useAppState();
  const navigate = useNavigate();
  const active = tourStep !== null;

  useEffect(() => {
    if (!active) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setTourStep(null);
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [active]);

  if (tourStep === null) return null;
  const step = tourSteps[tourStep];
  if (!step) return null;
  const last = tourStep === tourSteps.length - 1;
  const go = (n: number) => {
    setTourStep(n);
    navigate({ to: tourSteps[n]!.route });
  };

  return (
    <div
      role="dialog"
      aria-label="Demo guiada"
      aria-live="polite"
      className="fixed inset-x-0 bottom-0 z-40 border-t border-hairline bg-surface p-5 shadow-lg sm:inset-x-auto sm:bottom-6 sm:right-6 sm:w-96 sm:rounded-xl sm:border"
    >
      <p className="font-mono text-[12px] text-muted-foreground">
        Paso {tourStep + 1} de {tourSteps.length}
      </p>
      <h2 className="mt-1 font-heading text-base font-semibold">{step.title}</h2>
      <p className="mt-2 text-sm text-muted-foreground">{step.body}</p>
      <div className="mt-4 flex flex-wrap items-center gap-3">
        {tourStep > 0 && (
          <button
            type="button"
            onClick={() => go(tourStep - 1)}
            className="rounded-lg border border-hairline px-3 py-1.5 text-sm"
          >
            Anterior
          </button>
        )}
        {last ? (
          <button
            type="button"
            onClick={() => {
              setTourStep(null);
              navigate({ to: "/onboarding" });
            }}
            className="rounded-lg bg-primary px-3 py-1.5 text-sm font-medium text-primary-foreground"
          >
            Subir mis archivos
          </button>
        ) : (
          <button
            type="button"
            onClick={() => go(tourStep + 1)}
            className="rounded-lg bg-primary px-3 py-1.5 text-sm font-medium text-primary-foreground"
          >
            Siguiente
          </button>
        )}
        <button
          type="button"
          onClick={() => setTourStep(null)}
          className="ml-auto text-sm text-muted-foreground underline-offset-4 hover:text-foreground hover:underline"
        >
          Salir
        </button>
      </div>
    </div>
  );
}
