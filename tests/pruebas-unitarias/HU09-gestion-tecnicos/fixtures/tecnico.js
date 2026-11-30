export const tecnicoLuis = {
  id: "dddddddd-dddd-4ddd-8ddd-dddddddddddd",
  nombre_completo: "Luis Pérez Soto",
  dni: "70123456",
  telefono: "987654321",
  correo: "luis.perez@example.test",
  estado: "Activo",
  cuentaVinculada: false,
  zonas: [],
  ordenesActivas: 0,
  maxOrdenes: 3,
};

export const tecnicoAlternativo = {
  id: "eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee",
  nombre_completo: "Ana Técnica Prueba",
  dni: "70123457",
  telefono: "912345678",
  correo: "ana.tecnica@example.test",
  estado: "Activo",
  cuentaVinculada: false,
  zonas: [],
  ordenesActivas: 0,
  maxOrdenes: 3,
};

export function respuestaRegistro(tecnico) {
  return {
    id: tecnico.id,
    nombre_completo: tecnico.nombre_completo,
    dni: tecnico.dni,
    telefono: tecnico.telefono,
    correo: tecnico.correo,
    estado: tecnico.estado,
    cuenta_vinculada: tecnico.cuentaVinculada,
  };
}
