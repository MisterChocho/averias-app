export const perfilTecnico = {
  id: "11111111-1111-4111-8111-111111111111",
};

export const tecnicoActivo = {
  id: "22222222-2222-4222-8222-222222222222",
  nombre_completo: "Técnico de prueba",
  estado: "Activo",
  perfil_id: perfilTecnico.id,
};

export function crearOrden({
  id = "33333333-3333-4333-8333-333333333333",
  codigo = "OR-000013",
  estado = "Asignada",
  tecnicoId = tecnicoActivo.id,
  atenciones = [],
} = {}) {
  return {
    id,
    codigo,
    estado,
    tecnico_id: tecnicoId,
    direccion_atencion: "Jr. Los Pinos 123, Trujillo",
    telefono_contacto: "987654321",
    horario_preferido: "Después de las 17:00",
    averia: {
      codigo: "AV-000045",
      descripcion: "El equipo no enciende",
      tipo: { nombre: "Eléctrica" },
      cliente: { nombre_completo: "Cliente de prueba" },
    },
    atenciones,
  };
}

export const atencionAnterior = {
  id: "44444444-4444-4444-8444-444444444444",
  diagnostico: "Conector flojo",
  solucion: "Ajuste de conector",
  fecha: "2026-11-30T09:15:00-05:00",
  tecnico: { nombre_completo: tecnicoActivo.nombre_completo },
};

export const atencionNueva = {
  id: "55555555-5555-4555-8555-555555555555",
  diagnostico: "cable dañado",
  solucion: "cambio de cable",
  fecha: "2026-11-30T10:15:00-05:00",
  tecnico: { nombre_completo: tecnicoActivo.nombre_completo },
};
