export const averiaIdGuia = "11111111-1111-4111-8111-111111111111";

export const averiaEnDiagnostico = {
  id: averiaIdGuia,
  codigo: "AV-000401",
  estado: "En diagnóstico",
  tipo: "Conectividad",
  cliente: "Cliente de prueba",
  descripcion: "El equipo pierde conexión",
  ultimoPaso: 1,
};

export const averiaReportada = {
  ...averiaEnDiagnostico,
  estado: "Reportada",
  ultimoPaso: 0,
};

export const guiaDiagnostico = {
  titulo: "Guía de conectividad",
  pasos: [
    { orden: 1, instruccion: "Compruebe que el equipo esté encendido." },
    { orden: 2, instruccion: "Revise el cable de conexión." },
    { orden: 3, instruccion: "Reinicie el equipo." },
    { orden: 4, instruccion: "Confirme si se restableció el servicio." },
  ],
};

export const guiaInactiva = null;

export const inicioDiagnosticoControlado = "2026-03-10T14:00:00.000Z";
export const finDiagnosticoControlado = "2026-03-10T14:02:30.000Z";
