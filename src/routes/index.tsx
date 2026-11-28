import { createFileRoute, redirect } from "@tanstack/react-router";
import { getAppState } from "@/lib/app-state";

export const Route = createFileRoute("/")({
  // Reads the saved demo progress from browser storage, so the redirect decides in the browser.
  ssr: false,
  beforeLoad: () => {
    throw redirect({ to: getAppState().onboardingCompleted ? "/inicio" : "/onboarding" });
  },
});
