function orden(id, codigo, estado, fechaRegistro, extra = {}) {
  return {
    id,
    codigo,
    estado,
    fecha_registro: fechaRegistro,
    fecha_programada: null,
    fecha_visita: null,
    franja: null,
    horario_preferido: "Mañana",
    direccion_atencion: "Av. España 123, Trujillo",
    motivo_cancelacion: null,
    averias: {
      codigo: "AV-000201",
      descripcion: "Sin internet",
      tipos_averia: { nombre: "Cable dañado" },
    },
    calificaciones: [],
    ...extra,
  };
}

export const ID_PENDIENTE = "00000000-0000-4000-8000-000000000301";
export const ID_ASIGNADA = "00000000-0000-4000-8000-000000000302";
export const ID_EN_ATENCION = "00000000-0000-4000-8000-000000000303";
export const ID_CERRADA = "00000000-0000-4000-8000-000000000304";
export const ID_CANCELADA = "00000000-0000-4000-8000-000000000305";

export const ordenPendiente = orden(
  ID_PENDIENTE,
  "ORD-000005",
  "Pendiente",
  "2026-11-25T10:00:00Z"
);
export const ordenAsignada = orden(
  ID_ASIGNADA,
  "ORD-000004",
  "Asignada",
  "2026-11-20T10:00:00Z"
);
export const ordenEnAtencion = orden(
  ID_EN_ATENCION,
  "ORD-000003",
  "En atención",
  "2026-11-15T10:00:00Z"
);
export const ordenCerrada = orden(
  ID_CERRADA,
  "ORD-000002",
  "Cerrada",
  "2026-11-10T10:00:00Z"
);
export const ordenCancelada = orden(
  ID_CANCELADA,
  "ORD-000001",
  "Cancelada",
  "2026-11-05T10:00:00Z",
  { motivo_cancelacion: "Ya no la necesito" }
);

export const ordenesDelCliente = [
  ordenPendiente,
  ordenAsignada,
  ordenEnAtencion,
  ordenCerrada,
  ordenCancelada,
];

export const MOTIVO = "Ya no necesito la visita.";

export const perfilCliente = {
  id: "00000000-0000-4000-8000-000000000010",
  nombre_completo: "Cliente Prueba",
  rol: "cliente",
  correo: "cliente@example.test",
};
