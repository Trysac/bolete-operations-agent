import { createFileRoute } from "@tanstack/react-router";
import { EmptyPage } from "@/components/EmptyPage";

export const Route = createFileRoute("/_shell/inicio")({
  head: () => ({
    meta: [
      { title: "Inicio · Bolete" },
      { name: "description", content: "Un resumen sereno de lo que pide atención hoy en Distribuidora Andina." },
      { property: "og:title", content: "Inicio · Bolete" },
      { property: "og:description", content: "Un resumen sereno de lo que pide atención hoy en Distribuidora Andina." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: () => <EmptyPage title="Inicio" description="Un resumen sereno de lo que pide atención hoy en Distribuidora Andina." />,
});
