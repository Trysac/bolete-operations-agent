/** R42: the guided demo, about one minute, on the sample data. Rosa's words, no jargon. */
export type TourStep = { route: string; title: string; body: string };

export const tourSteps: TourStep[] = [
  {
    route: "/radiografia",
    title: "Lo que te puede costar hoy",
    body: "Bolete cruzó el chat de pedidos con la planilla de stock. Arriba ves el dinero en riesgo y cuántas contradicciones encontró.",
  },
  {
    route: "/radiografia",
    title: "Cada contradicción trae su prueba",
    body: "A un lado, la línea exacta del chat. Al otro, la fila de la planilla. Resaltados, los valores que chocan.",
  },
  {
    route: "/pedidos",
    title: "Bolete redacta, tú decides",
    body: "Cada pedido en riesgo trae un borrador para el cliente. Nada se envía sin tu aprobación y todo se puede deshacer.",
  },
  {
    route: "/inicio",
    title: "Tu mañana en una pantalla",
    body: "Inicio muestra solo lo que se salió de lo normal: contradicciones, proveedores atrasados y reglas por reconfirmar.",
  },
  {
    route: "/reglas",
    title: "Lo que sabe el equipo queda escrito",
    body: "Cada regla de un cliente cita quién la dijo y cuándo. Si un chat nuevo la contradice, Bolete pide reconfirmarla.",
  },
  {
    route: "/fuentes",
    title: "Tus archivos, tu memoria",
    body: "Bolete lee el chat y la planilla en tu navegador y solo cita lo que leyó. Ahora prueba con tus propios archivos.",
  },
];
