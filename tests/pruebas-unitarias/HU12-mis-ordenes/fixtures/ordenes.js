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
  codigo = "OR-000012",
  estado = "Asignada",
  fechaAsignacion = "2026-11-30T10:00:00-05:00",
  horario = "Después de las 17:00",
  atenciones = [],
} = {}) {
  return {
    id,
    codigo,
    estado,
    direccion_atencion: "Jr. Los Pinos 123, Trujillo",
    telefono_contacto: "987654321",
    horario_preferido: horario,
    fecha_asignacion: fechaAsignacion,
    fecha_visita: null,
    franja: null,
    atenciones,
    averia: {
      codigo: "AV-000045",
      descripcion: "El equipo no enciende",
      tipo: { nombre: "Eléctrica" },
      cliente: { nombre_completo: "Cliente de prueba" },
    },
  };
}
