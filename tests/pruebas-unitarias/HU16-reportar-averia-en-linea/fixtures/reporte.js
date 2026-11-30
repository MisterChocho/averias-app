export const tipoSinTecnico = {
  id: 1,
  nombre: "Internet lento",
  requiere_tecnico: false,
};

export const tipoConTecnico = {
  id: 2,
  nombre: "Cable dañado",
  requiere_tecnico: true,
};

export const tiposActivos = [tipoSinTecnico, tipoConTecnico];

export const averiaConTecnico = {
  id: "00000000-0000-4000-8000-000000000101",
  codigo: "AV-000101",
  estado: "No resuelta",
};

export const averiaSinTecnico = {
  id: "00000000-0000-4000-8000-000000000102",
  codigo: "AV-000102",
  estado: "Reportada",
};

export const DESCRIPCION =
  "El internet se corta cada pocos minutos desde ayer.";
