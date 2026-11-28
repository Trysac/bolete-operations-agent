import { createFileRoute } from "@tanstack/react-router";
import { EmptyPage } from "@/components/EmptyPage";

export const Route = createFileRoute("/_shell/pedidos")({
  head: () => ({
    meta: [
      { title: "Pedidos en riesgo · Bolete" },
      { name: "description", content: "Pedidos con señales de retraso o contradicción, cada uno con su fuente." },
      { property: "og:title", content: "Pedidos en riesgo · Bolete" },
      { property: "og:description", content: "Pedidos con señales de retraso o contradicción, cada uno con su fuente." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: () => <EmptyPage title="Pedidos en riesgo" description="Pedidos con señales de retraso o contradicción, cada uno con su fuente." />,
});
