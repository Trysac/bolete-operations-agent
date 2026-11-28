import { createFileRoute } from "@tanstack/react-router";
import { EmptyPage } from "@/components/EmptyPage";

export const Route = createFileRoute("/_shell/radiografia")({
  head: () => ({
    meta: [
      { title: "Radiografía del día uno · Bolete" },
      { name: "description", content: "Lo que Bolete aprendió de tus fuentes al conectarse por primera vez." },
      { property: "og:title", content: "Radiografía del día uno · Bolete" },
      { property: "og:description", content: "Lo que Bolete aprendió de tus fuentes al conectarse por primera vez." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: () => <EmptyPage title="Radiografía del día uno" description="Lo que Bolete aprendió de tus fuentes al conectarse por primera vez." />,
});
