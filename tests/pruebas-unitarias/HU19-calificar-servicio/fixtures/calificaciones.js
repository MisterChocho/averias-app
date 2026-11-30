function ordenCerrada(id, codigo, fechaCierre, calificaciones = []) {
  return {
    id,
    codigo,
    estado: "Cerrada",
    fecha_cierre: fechaCierre,
    averias: {
      codigo: "AV-000301",
      tipos_averia: { nombre: "Cable dañado" },
    },
    calificaciones,
  };
}

export const ID_ORDEN_A = "00000000-0000-4000-8000-000000000501";
export const ID_ORDEN_B = "00000000-0000-4000-8000-000000000502";
export const ID_ORDEN_C = "00000000-0000-4000-8000-000000000503";

export const ordenPorCalificarA = ordenCerrada(
  ID_ORDEN_A,
  "ORD-000010",
  "2026-11-28T15:00:00Z"
);
export const ordenPorCalificarB = ordenCerrada(
  ID_ORDEN_B,
  "ORD-000011",
  "2026-11-27T15:00:00Z"
);
export const ordenYaCalificada = ordenCerrada(
  ID_ORDEN_C,
  "ORD-000009",
  "2026-11-20T15:00:00Z",
  [{ puntaje: 4, comentario: "Muy buen trato del técnico.", fecha: "2026-11-21T10:00:00Z" }]
);

export const ordenesCerradas = [
  ordenPorCalificarA,
  ordenPorCalificarB,
  ordenYaCalificada,
];

export const COMENTARIO = "El técnico llegó puntual y resolvió el problema.";

export const perfilCliente = {
  id: "00000000-0000-4000-8000-000000000010",
  nombre_completo: "Cliente Prueba",
  rol: "cliente",
  correo: "cliente@example.test",
};
