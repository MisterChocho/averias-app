export const clientesHU02 = [
  {
    id: "cliente-jose",
    codigo: "CLI-00001",
    nombre_completo: "José Ñúñez",
    documento: "12345678",
    telefono: "900111222",
    correo: "jose@example.test",
    direccion: "Calle de prueba 101",
  },
  {
    id: "cliente-empresa",
    codigo: "CLI-00002",
    nombre_completo: "Comercial Andina SAC",
    documento: "20123456789",
    telefono: "910222333",
    correo: "contacto@example.test",
    direccion: "Avenida de prueba 202",
  },
  {
    id: "cliente-sin-correo",
    codigo: "CLI-00003",
    nombre_completo: "María Sin Correo",
    documento: "87654321",
    telefono: "955444333",
    correo: null,
    direccion: "Jirón de prueba 303",
  },
];

export const clienteJoseDetalle = {
  id: clientesHU02[0].id,
  codigo: clientesHU02[0].codigo,
  nombre_completo: clientesHU02[0].nombre_completo,
  documento: clientesHU02[0].documento,
  telefono: clientesHU02[0].telefono,
  correo: clientesHU02[0].correo,
  direccion: clientesHU02[0].direccion,
};
