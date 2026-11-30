export const zonasCobertura = [
  { id: 1, nombre: "Trujillo Centro", activa: true },
  { id: 2, nombre: "Víctor Larco", activa: true },
  { id: 3, nombre: "La Esperanza", activa: true },
];

export const tecnicoSinZonas = {
  id: "11111111-1111-4111-8111-111111111111",
  nombre: "Técnico de prueba",
  estado: "Activo",
  zonaIds: [],
};

export const tecnicoTrujillo = {
  ...tecnicoSinZonas,
  zonaIds: [1],
};

export const perfilGerente = {
  id: "22222222-2222-4222-8222-222222222222",
  nombre_completo: "Gerente de prueba",
};

export const tecnicoSupabase = {
  id: tecnicoSinZonas.id,
  nombre_completo: tecnicoSinZonas.nombre,
  estado: tecnicoSinZonas.estado,
  tecnico_zonas: [],
};

export function respuestaOrdenesDisponibles(ordenes = []) {
  return {
    tecnico: {
      id: "33333333-3333-4333-8333-333333333333",
      nombre_completo: "Técnico de prueba",
      max_ordenes: 3,
      ordenes_activas: 0,
      puede_autoasignarse: true,
    },
    ordenes,
  };
}

export function respuestaListas({
  zonas = zonasCobertura,
  tecnicos = [tecnicoSupabase],
  historial = [],
} = {}) {
  return { zonas, tecnicos, historial };
}
