import { createFileRoute } from "@tanstack/react-router";
import { EmptyPage } from "@/components/EmptyPage";

export const Route = createFileRoute("/_shell/reglas")({
  head: () => ({
    meta: [
      { title: "Reglas de clientes · Bolete" },
      { name: "description", content: "Acuerdos y condiciones de cada cliente, recogidos de correos y hojas." },
      { property: "og:title", content: "Reglas de clientes · Bolete" },
      { property: "og:description", content: "Acuerdos y condiciones de cada cliente, recogidos de correos y hojas." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: () => <EmptyPage title="Reglas de clientes" description="Acuerdos y condiciones de cada cliente, recogidos de correos y hojas." />,
});
