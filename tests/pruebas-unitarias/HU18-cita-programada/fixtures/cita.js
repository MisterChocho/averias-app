export const ID_ORDEN = "00000000-0000-4000-8000-000000000401";
export const ID_ORDEN_AJENA = "00000000-0000-4000-8000-000000000999";

export const ordenConCita = {
  id: ID_ORDEN,
  codigo: "ORD-000031",
  estado: "Asignada",
  fecha_visita: "2026-12-03",
  franja: "Mañana",
};

export const ordenSinCita = {
  id: ID_ORDEN,
  codigo: "ORD-000031",
  estado: "Pendiente",
  fecha_visita: null,
  franja: null,
};

export const ordenProgramada = {
  ...ordenSinCita,
  estado: "Asignada",
  fecha_visita: "2026-12-10",
  franja: "Tarde",
};

export const perfilCliente = {
  id: "00000000-0000-4000-8000-000000000010",
  nombre_completo: "Cliente Prueba",
  rol: "cliente",
  correo: "cliente@example.test",
};
