export const currentUser = {
  name: "Rosa",
  role: "Operaciones",
  company: "Distribuidora Andina",
};

export const navItems = [
  { title: "Inicio", to: "/inicio" },
  { title: "Radiografía del día uno", to: "/radiografia" },
  { title: "Pedidos en riesgo", to: "/pedidos" },
  { title: "Reglas de clientes", to: "/reglas" },
  { title: "Fuentes", to: "/fuentes" },
] as const;

export const principles = [
  "Cada respuesta cita su fuente",
  "Las acciones esperan tu aprobación",
  "La memoria es de la empresa",
];

export const onboardingSteps = [
  {
    title: "Hola, Rosa. Soy Bolete.",
    body: "Soy el agente de operaciones de Mycelium AI. Leo lo que tu empresa ya sabe y te ayudo a actuar con calma y precisión.",
  },
  {
    title: "Conecto tus fuentes",
    body: "Correos, hojas de pedidos y conversaciones con clientes. Todo lo que respondo lleva su cita, con línea o fila exacta.",
  },
  {
    title: "Tú decides",
    body: "Propongo acciones, pero ninguna se ejecuta sin tu aprobación. Lo que aprendo queda en la memoria de la empresa.",
  },
];
