export const averiaIdOrden = "66666666-6666-4666-8666-666666666666";

export const averiaOrden = {
  id: averiaIdOrden,
  codigo: "AV-000601",
  tipo: "Falla de equipo",
  descripcion: "El equipo no enciende",
  estado: "No resuelta",
};

export const clienteOrden = {
  id: "77777777-7777-4777-8777-777777777777",
  codigo: "CL-000601",
  nombre_completo: "Cliente de prueba",
  documento: "12345678",
  telefono: "912345678",
  direccion: "Av. Los Olivos 123",
};

export const datosOrden = {
  ok: true,
  puedeGenerar: true,
  motivoBloqueo: null,
  averia: averiaOrden,
  cliente: clienteOrden,
  valoresIniciales: {
    direccion: clienteOrden.direccion,
    telefono: clienteOrden.telefono,
    horario: "",
    fechaVisita: "",
    franja: "",
  },
};

export function filaAveriaOrden({
  estado = "No resuelta",
  ordenes = [],
} = {}) {
  return {
    ...averiaOrden,
    estado,
    tipo: { nombre: averiaOrden.tipo },
    cliente: clienteOrden,
    ordenes,
  };
}
