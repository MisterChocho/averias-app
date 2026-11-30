export const guiaCables = {
  id: 1,
  titulo: "Revisar las conexiones de los cables",
  guia_pasos: [
    { orden: 2, instruccion: "Revisa que no estén doblados ni sueltos." },
    { orden: 1, instruccion: "Mira que los cables estén bien conectados." },
  ],
};

export const guiaModem = {
  id: 2,
  titulo: "Reiniciar el módem",
  guia_pasos: [
    { orden: 1, instruccion: "Apaga el módem." },
    { orden: 2, instruccion: "Espera 30 segundos." },
    { orden: 3, instruccion: "Vuelve a encenderlo." },
  ],
};

export const guiasActivas = [guiaCables, guiaModem];

export const perfilCliente = {
  id: "00000000-0000-4000-8000-000000000010",
  nombre_completo: "Cliente Prueba",
  rol: "cliente",
  correo: "cliente@example.test",
};
