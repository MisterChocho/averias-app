export const tecnicoOrden = {
  id: "99999999-9999-4999-8999-999999999999",
  nombre_completo: "Técnico HU08",
};

const datosBase = {
  id: "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa",
  codigo: "OR-2026-008",
  averia: {
    cliente: { nombre_completo: "Cliente HU08" },
  },
  tecnico: null,
};

export const ordenPendiente = {
  ...datosBase,
  estado: "Pendiente",
};

export const ordenAsignada = {
  ...datosBase,
  id: "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb",
  codigo: "OR-2026-009",
  estado: "Asignada",
  tecnico: tecnicoOrden,
};

export function ordenEnEstado(estado, overrides = {}) {
  return {
    ...datosBase,
    estado,
    ...overrides,
  };
}
