export const tecnicoId = "11111111-1111-4111-8111-111111111111";

export const filas = {
  general: {
    ordenes: 3,
    horas_total: 26.3,
    horas_antes_orden: 4,
    horas_pendiente: 5.3,
    horas_asignada: 3,
    horas_atencion: 14,
    meta: null,
  },
  tecnico: {
    ordenes: 2,
    horas_total: 29.5,
    horas_antes_orden: 5,
    horas_pendiente: 5,
    horas_asignada: 3.5,
    horas_atencion: 16,
    meta: 30,
  },
  zona: {
    ordenes: 1,
    horas_total: 20,
    horas_antes_orden: 2,
    horas_pendiente: 6,
    horas_asignada: 2,
    horas_atencion: 10,
    meta: 30,
  },
  tipo: {
    ordenes: 2,
    horas_total: 26.5,
    horas_antes_orden: 4,
    horas_pendiente: 5,
    horas_asignada: 2.5,
    horas_atencion: 15,
    meta: 30,
  },
  combinada: {
    ordenes: 1,
    horas_total: 33,
    horas_antes_orden: 6,
    horas_pendiente: 4,
    horas_asignada: 3,
    horas_atencion: 20,
    meta: 30,
  },
  sinOrdenes: {
    ordenes: 0,
    horas_total: null,
    horas_antes_orden: null,
    horas_pendiente: null,
    horas_asignada: null,
    horas_atencion: null,
    meta: null,
  },
};

export const opciones = {
  tecnicos: [{ id: tecnicoId, nombre_completo: "Ana Técnica" }],
  zonas: [{ id: 2, nombre: "Centro" }],
  tipos_averia: [{ id: 3, nombre: "Electricidad" }],
};

export const etapasEsperadas = [
  { nombre: "Reportada y En diagnóstico", horas: 4 },
  { nombre: "Pendiente", horas: 5.3 },
  { nombre: "Asignada", horas: 3 },
  { nombre: "En atención", horas: 14 },
];
