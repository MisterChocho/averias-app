export const ordenHu07 = {
  id: "88888888-8888-4888-8888-888888888888",
  codigo: "OR-2026-007",
  estado: "Pendiente",
  direccion: "Av. Los Olivos 123",
  telefono: "912345678",
  fechaVisita: "",
  fecha_visita: null,
  franja: "",
  cliente: "Cliente HU07",
  averia: "AV-2026-007",
  tipo: "Falla eléctrica",
  descripcion: "El equipo no enciende",
  conTecnico: false,
};

export function filaOrdenHu07({ estado = "Pendiente" } = {}) {
  return {
    id: ordenHu07.id,
    codigo: ordenHu07.codigo,
    estado,
    direccion_atencion: ordenHu07.direccion,
    telefono_contacto: ordenHu07.telefono,
    horario_preferido: null,
    tecnico_id: null,
    fecha_visita: null,
    franja: null,
    averia: {
      codigo: ordenHu07.averia,
      descripcion: ordenHu07.descripcion,
      tipo: { nombre: ordenHu07.tipo },
      cliente: { nombre_completo: ordenHu07.cliente },
    },
  };
}
