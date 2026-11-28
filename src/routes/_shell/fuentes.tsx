import { createFileRoute } from "@tanstack/react-router";
import { EmptyPage } from "@/components/EmptyPage";

export const Route = createFileRoute("/_shell/fuentes")({
  head: () => ({
    meta: [
      { title: "Fuentes · Bolete" },
      { name: "description", content: "Los sistemas y documentos que Bolete lee para responder." },
      { property: "og:title", content: "Fuentes · Bolete" },
      { property: "og:description", content: "Los sistemas y documentos que Bolete lee para responder." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: () => <EmptyPage title="Fuentes" description="Los sistemas y documentos que Bolete lee para responder." />,
});
