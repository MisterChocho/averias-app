export const perfilTecnico = {
  id: "11111111-1111-4111-8111-111111111111",
};

export const tecnicoActivo = {
  id: "22222222-2222-4222-8222-222222222222",
  estado: "Activo",
  nombre_completo: "Técnico de cierre",
};

export const atencionRegistrada = {
  diagnostico: "Cable dañado",
  solucion: "Cambio de cable",
  fecha: "2026-11-29T10:00:00-05:00",
};

export function crearOrdenCierre({
  id = "33333333-3333-4333-8333-333333333333",
  codigo = "OR-000014",
  estado = "En atención",
  tecnicoId = tecnicoActivo.id,
  atenciones = [atencionRegistrada],
} = {}) {
  return {
    id,
    codigo,
    estado,
    tecnico_id: tecnicoId,
    direccion_atencion: "Jr. Los Pinos 123, Trujillo",
    telefono_contacto: "987654321",
    averia: {
      codigo: "AV-000046",
      descripcion: "El equipo no enciende",
      tipo: { nombre: "Eléctrica" },
      cliente: { nombre_completo: "Cliente de prueba" },
    },
    atenciones,
  };
}
