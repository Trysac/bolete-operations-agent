import { createFileRoute, redirect } from "@tanstack/react-router";
import { getAppState } from "@/lib/app-state";

export const Route = createFileRoute("/")({
  beforeLoad: () => {
    throw redirect({ to: getAppState().onboardingCompleted ? "/inicio" : "/onboarding" });
  },
});
