export const seisAveriasRecientes = [
  {
    id: "averia-6",
    codigo: "AV-00006",
    fecha_registro: "2025-06-06T12:00:00.000Z",
    estado: "Reportada",
    tipos_averia: { nombre: "Fuga" },
  },
  {
    id: "averia-5",
    codigo: "AV-00005",
    fecha_registro: "2025-06-05T12:00:00.000Z",
    estado: "Resuelta",
    tipos_averia: { nombre: "Presión" },
  },
  {
    id: "averia-4",
    codigo: "AV-00004",
    fecha_registro: "2025-06-04T12:00:00.000Z",
    estado: "Reportada",
    tipos_averia: { nombre: "Fuga" },
  },
  {
    id: "averia-3",
    codigo: "AV-00003",
    fecha_registro: "2025-06-03T12:00:00.000Z",
    estado: "No resuelta",
    tipos_averia: { nombre: "Conexión" },
  },
  {
    id: "averia-2",
    codigo: "AV-00002",
    fecha_registro: "2025-06-02T12:00:00.000Z",
    estado: "Reportada",
    tipos_averia: { nombre: "Presión" },
  },
  {
    id: "averia-1",
    codigo: "AV-00001",
    fecha_registro: "2025-06-01T12:00:00.000Z",
    estado: "Resuelta",
    tipos_averia: { nombre: "Fuga" },
  },
];

export const cincoAverias = seisAveriasRecientes.slice(0, 5);
