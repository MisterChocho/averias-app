// @vitest-environment node
// HU21 / HU22 / HU28 · Formatos de los indicadores del gerente (tiempos, porcentajes, fechas).
// Si un tiempo se mostrara mal, el gerente tomaría decisiones con un dato equivocado.
import { describe, expect, it } from "vitest";
import { fmtFecha, fmtHoras, fmtPorcentaje } from "@/app/gerente/formato";

describe("fmtHoras", () => {
  it.each([
    [null, "—"],
    [undefined, "—"],
    [Number.NaN, "—"],
    [0.5, "30 min"],
    [0.001, "1 min"], // nunca muestra "0 min"
    [1, "1.0 h"],
    [5, "5.0 h"],
    [47.9, "47.9 h"],
    [48, "2.0 d"], // desde 48 h se muestra en días
    [72, "3.0 d"],
    [552, "23.0 d"],
  ])("%s horas -> %s", (horas, esperado) => {
    expect(fmtHoras(horas)).toBe(esperado);
  });
});

describe("fmtPorcentaje", () => {
  it.each([
    [null, "—"],
    [Number.NaN, "—"],
    [0, "0.0%"],
    [64.7058, "64.7%"],
    [-665.9, "-665.9%"],
    [100, "100.0%"],
  ])("%s -> %s", (valor, esperado) => {
    expect(fmtPorcentaje(valor)).toBe(esperado);
  });
});

describe("fmtFecha", () => {
  it("sin fecha muestra un guion", () => {
    expect(fmtFecha(null)).toBe("—");
  });

  it("convierte a la hora de Lima (no a UTC)", () => {
    // 03:30 UTC del 30/11 = 22:30 del 29/11 en Lima
    expect(fmtFecha("2026-11-30T03:30:00Z")).toContain("29/11/26");
  });
});
