// @vitest-environment node
// HU25 · Programar fecha y franja de visita técnica (JOJO-89 / JOJO-210).
// Criterios de aceptación probados:
//   1. Fecha y franja van juntas: o se indican las dos o ninguna (sin programar).
//   2. La fecha debe tener formato AAAA-MM-DD.
//   3. La franja solo puede ser «Mañana» o «Tarde».
//   4. La fecha no puede ser anterior a hoy (hora de Lima).
//   5. La visita se muestra al usuario como DD/MM/AAAA · Franja.
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { FRANJAS, hoyLima, textoVisita, validarVisita } from "@/lib/visita";

// Doble de prueba del reloj: "hoy" es siempre 30/11/2026 (Lima), sin depender de la hora real.
beforeEach(() => {
  vi.useFakeTimers();
  vi.setSystemTime(new Date("2026-11-30T15:00:00Z")); // 10:00 a. m. en Lima
});
afterEach(() => vi.useRealTimers());

describe("validarVisita", () => {
  it.each([
    ["sin fecha ni franja", "", "", null],
    ["fecha de hoy con franja Mañana", "2026-11-30", "Mañana", null],
    ["fecha futura con franja Tarde", "2026-12-03", "Tarde", null],
  ])("acepta: %s", (_caso, fecha, franja, esperado) => {
    expect(validarVisita(fecha, franja)).toBe(esperado);
  });

  it.each([
    ["solo fecha, sin franja", "2026-12-03", "", "Indica la fecha y la franja horaria de la visita."],
    ["solo franja, sin fecha", "", "Tarde", "Indica la fecha y la franja horaria de la visita."],
    ["fecha con formato DD-MM-AAAA", "03-12-2026", "Tarde", "La fecha de visita no es válida."],
    ["fecha con texto", "mañana", "Tarde", "La fecha de visita no es válida."],
    ["franja que no existe", "2026-12-03", "Noche", "Elige una franja horaria de la lista."],
    ["fecha de ayer", "2026-11-29", "Mañana", "La fecha de visita no puede ser anterior a hoy."],
    ["fecha de hace un año", "2025-11-30", "Tarde", "La fecha de visita no puede ser anterior a hoy."],
  ])("rechaza: %s", (_caso, fecha, franja, mensaje) => {
    expect(validarVisita(fecha, franja)).toBe(mensaje);
  });

  it("ignora espacios alrededor de los valores", () => {
    expect(validarVisita("  2026-12-03 ", " Tarde ")).toBeNull();
  });

  it("acepta valores nulos o indefinidos como «sin programar»", () => {
    expect(validarVisita(null, undefined)).toBeNull();
  });
});

describe("hoyLima (zona horaria)", () => {
  it("usa la fecha de Lima y no la de UTC", () => {
    // 01/12 03:30 UTC = 30/11 22:30 en Lima -> hoy sigue siendo el 30
    vi.setSystemTime(new Date("2026-12-01T03:30:00Z"));
    expect(hoyLima()).toBe("2026-11-30");
  });

  it("a esa hora, el 30/11 todavía es válido para programar", () => {
    vi.setSystemTime(new Date("2026-12-01T03:30:00Z"));
    expect(validarVisita("2026-11-30", "Tarde")).toBeNull();
  });
});

describe("textoVisita", () => {
  it("muestra fecha y franja", () => {
    expect(textoVisita("2026-12-03", "Tarde")).toBe("03/12/2026 · Tarde");
  });

  it("muestra solo la fecha si no hay franja", () => {
    expect(textoVisita("2026-12-03", "")).toBe("03/12/2026");
  });

  it("devuelve null si no hay fecha (visita sin programar)", () => {
    expect(textoVisita(null, "Tarde")).toBeNull();
    expect(textoVisita("", "")).toBeNull();
  });

  it("recorta una marca de tiempo completa a la fecha", () => {
    expect(textoVisita("2026-12-04T00:00:00+00:00", "Mañana")).toBe("04/12/2026 · Mañana");
  });
});

describe("FRANJAS", () => {
  it("son exactamente Mañana y Tarde", () => {
    expect(FRANJAS).toEqual(["Mañana", "Tarde"]);
  });
});
