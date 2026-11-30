export const averiaIdValoracion = "22222222-2222-4222-8222-222222222222";

export const averiaValoracion = {
  id: averiaIdValoracion,
  codigo: "AV-000501",
  descripcion: "El equipo perdió conexión",
  tipo: "Conectividad",
  cliente: "Cliente de prueba",
};

export const valoracionGuardada = {
  codigo: averiaValoracion.codigo,
  valoracion: {
    puntaje: 4,
    no_desea: false,
    comentario: "Atención clara",
    fecha: "2026-03-10T14:00:00.000Z",
  },
};

export const fechaValoracionControlada = "2026-03-10T14:00:00.000Z";
