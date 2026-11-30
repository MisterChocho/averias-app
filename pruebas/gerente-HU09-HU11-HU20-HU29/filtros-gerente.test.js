// @vitest-environment node
// HU20 / HU21 / HU22 · Validación de los filtros que llegan por la URL en las pantallas del gerente.
// Aísla la base de datos con un doble de prueba: solo se prueba la lógica de los filtros.
import { describe, expect, it, vi } from "vitest";

vi.mock("@/lib/supabase/server", () => ({ createClient: vi.fn() }));

import { ETAPAS, uno, valorEntero, valorFecha, valorUuid } from "@/app/gerente/consultas";

describe("valorFecha", () => {
  it.each([
    ["2026-11-30", "2026-11-30"],
    ["30/11/2026", null],
    ["2026-11-3", null],
    ["", null],
    [undefined, null],
    ["2026-11-30; drop table", null],
  ])("%s -> %s", (entrada, esperado) => {
    expect(valorFecha(entrada)).toBe(esperado);
  });
});

describe("valorEntero (zona, tipo de avería)", () => {
  it.each([
    ["3", 3],
    ["0", 0],
    ["-1", null],
    ["1.5", null],
    ["abc", null],
    ["", null],
    [undefined, null],
  ])("%s -> %s", (entrada, esperado) => {
    expect(valorEntero(entrada)).toBe(esperado);
  });
});

describe("valorUuid (técnico)", () => {
  it("acepta un identificador válido", () => {
    const id = "bb1d25bf-13da-4cb0-ab1f-3c68f0bef5cd";
    expect(valorUuid(id)).toBe(id);
  });

  it.each(["", "123", "no-es-un-uuid", undefined, "bb1d25bf-13da-4cb0-ab1f-3c68f0bef5cd-extra"])(
    "rechaza %s",
    (entrada) => {
      expect(valorUuid(entrada)).toBeNull();
    }
  );
});

describe("uno", () => {
  it("toma el primer elemento de una lista", () => {
    expect(uno([{ a: 1 }, { a: 2 }])).toEqual({ a: 1 });
  });
  it("deja pasar un objeto único", () => {
    expect(uno({ a: 1 })).toEqual({ a: 1 });
  });
  it("devuelve null si no hay dato", () => {
    expect(uno(undefined)).toBeNull();
    expect(uno([])).toBeNull();
  });
});

describe("HU20 · etapas del embudo", () => {
  it("están en el orden del proceso", () => {
    expect(ETAPAS).toEqual([
      "Reportada",
      "En diagnóstico",
      "Pendiente",
      "Asignada",
      "En atención",
      "Cerrada/Resuelta",
    ]);
  });
});
