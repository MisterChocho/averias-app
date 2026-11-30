import { clientesHU02 } from "../../HU02-buscar-cliente/fixtures/clientes";

export const clientesRegistro = clientesHU02;

export const tiposAveriaRegistro = [
  { id: 1, nombre: "Falla simple", requiere_tecnico: false },
  { id: 2, nombre: "Daño de equipo", requiere_tecnico: true },
];

export const averiaSimpleRegistrada = {
  id: "averia-simple-id",
  codigo: "AV-000101",
  estado: "Reportada",
  habilita_guia: true,
  habilita_orden: false,
};

export const averiaTecnicaRegistrada = {
  id: "averia-tecnica-id",
  codigo: "AV-000102",
  estado: "No resuelta",
  habilita_guia: false,
  habilita_orden: true,
};

export const averiaDuplicada = {
  codigo: "AV-000050",
  estado: "Reportada",
};
