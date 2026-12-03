// Cargo fuera de garantía · CF-01: el técnico registra el cargo al cerrar la orden.
// Criterios CF-01-C, CF-01-E, CF-01-F y CF-01-G. Se reemplaza Supabase por un doble de prueba.
import { beforeEach, describe, expect, it, vi } from "vitest";
import { falso } from "../_ayudas/supabaseFalso.js";

vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
vi.mock("@/lib/auth", () => ({ requireRol: vi.fn(async () => ({ user: { id: "u-1" } })) }));
vi.mock("@/lib/supabase/server", async () => {
  const m = await import("../_ayudas/supabaseFalso.js");
  return { createClient: async () => m.clienteFalso };
});

import { revalidatePath } from "next/cache";
import { cerrarOrden } from "@/app/tecnico/mis-ordenes/cerrar/actions";

const ID = "bb1d25bf-13da-4cb0-ab1f-3c68f0bef5cd";
const RUTAS = [`${ID}/a.jpg`];
const MENSAJE_CARGO = "Indica el motivo del cargo (de 10 a 500 caracteres) y verifica la tarifa.";
const MOTIVO = "Cable cortado por el cliente";

beforeEach(() => {
  falso.reset();
  vi.spyOn(console, "error").mockImplementation(() => {});
  falso.rpc("cerrar_orden_con_cobertura", { data: { codigo: "OR-1" }, error: null });
});

describe("CF-01 · Motivo del cargo", () => {
  it.each([
    ["menos de 10 caracteres", "Muy corto"],
    ["solo espacios", "            "],
    ["vacío", ""],
    ["más de 500 caracteres", "x".repeat(501)],
  ])("CF-01-C rechaza un motivo con %s y no cierra la orden", async (_caso, motivo) => {
    const r = await cerrarOrden({ ordenId: ID, rutas: RUTAS, cargo: { motivo, importeEsperado: "45.50" } });
    expect(r).toEqual({ ok: false, error: MENSAJE_CARGO });
    expect(falso.llamadasA("cerrar_orden_con_cobertura")).toHaveLength(0);
  });

  it("acepta los límites exactos: 10 y 500 caracteres", async () => {
    for (const motivo of ["a".repeat(10), "a".repeat(500)]) {
      const r = await cerrarOrden({ ordenId: ID, rutas: RUTAS, cargo: { motivo, importeEsperado: "45.50" } });
      expect(r.ok).toBe(true);
    }
    expect(falso.llamadasA("cerrar_orden_con_cobertura")).toHaveLength(2);
  });
});

describe("CF-01 · Tarifa enviada por el técnico", () => {
  it.each([
    ["cero", "0"],
    ["negativa", "-5"],
    ["con tres decimales", "45.999"],
    ["texto", "abc"],
    ["vacía", ""],
    ["nula", null],
  ])("CF-01-G rechaza una tarifa %s", async (_caso, importeEsperado) => {
    const r = await cerrarOrden({ ordenId: ID, rutas: RUTAS, cargo: { motivo: MOTIVO, importeEsperado } });
    expect(r).toEqual({ ok: false, error: MENSAJE_CARGO });
    expect(falso.llamadasA("cerrar_orden_con_cobertura")).toHaveLength(0);
  });

  it("acepta la coma decimal y la normaliza antes de enviarla", async () => {
    await cerrarOrden({ ordenId: ID, rutas: RUTAS, cargo: { motivo: MOTIVO, importeEsperado: "45,5" } });
    expect(falso.llamadasA("cerrar_orden_con_cobertura")[0].args.p_importe_esperado).toBe("45.50");
  });
});

describe("CF-01 · La tarifa cambió", () => {
  it("CF-01-F muestra el mensaje de la base y no revalida las pantallas de cargos", async () => {
    const mensaje = "La tarifa cambió. Actualiza la página antes de confirmar el cargo.";
    falso.rpc("cerrar_orden_con_cobertura", { data: null, error: { code: "P0001", message: mensaje } });
    const r = await cerrarOrden({ ordenId: ID, rutas: RUTAS, cargo: { motivo: MOTIVO, importeEsperado: "45.50" } });
    expect(r).toEqual({ ok: false, error: mensaje });
    expect(revalidatePath).not.toHaveBeenCalled();
  });

  it("un fallo técnico no filtra el detalle al técnico", async () => {
    falso.rpc("cerrar_orden_con_cobertura", { data: null, error: { code: "XX000", message: "detalle interno" } });
    const r = await cerrarOrden({ ordenId: ID, rutas: RUTAS, cargo: { motivo: MOTIVO, importeEsperado: "45.50" } });
    expect(r).toEqual({ ok: false, error: "No se pudo cerrar la orden. Intenta nuevamente." });
  });
});

describe("CF-01 · Cierre con y sin cargo", () => {
  it("CF-01-E cerrar sin cargo no envía motivo ni importe y no toca las pantallas de cargos", async () => {
    const r = await cerrarOrden({ ordenId: ID, rutas: RUTAS });
    expect(r).toEqual({ ok: true, codigo: "OR-1" });
    expect(falso.llamadasA("cerrar_orden_con_cobertura")[0].args).toMatchObject({ p_motivo: null, p_importe_esperado: null });
    expect(revalidatePath).not.toHaveBeenCalledWith("/gerente/cargos");
    expect(revalidatePath).not.toHaveBeenCalledWith("/gerente");
  });

  it("CF-01-D cerrar con cargo actualiza las pantallas de gerencia", async () => {
    const r = await cerrarOrden({ ordenId: ID, rutas: RUTAS, cargo: { motivo: MOTIVO, importeEsperado: "45.50" } });
    expect(r.ok).toBe(true);
    expect(revalidatePath).toHaveBeenCalledWith("/gerente/cargos");
    expect(revalidatePath).toHaveBeenCalledWith("/gerente");
    expect(revalidatePath).toHaveBeenCalledWith("/cliente/avisos");
  });

  it("recorta los espacios del motivo antes de enviarlo", async () => {
    await cerrarOrden({ ordenId: ID, rutas: RUTAS, cargo: { motivo: `   ${MOTIVO}   `, importeEsperado: "45.50" } });
    expect(falso.llamadasA("cerrar_orden_con_cobertura")[0].args.p_motivo).toBe(MOTIVO);
  });
});

describe("CF-01 · Evidencias del cierre", () => {
  it("rechaza fotografías repetidas", async () => {
    const r = await cerrarOrden({ ordenId: ID, rutas: [`${ID}/a.jpg`, `${ID}/a.jpg`] });
    expect(r.error).toBe("Las fotografías no corresponden a esta orden.");
    expect(falso.llamadasA("cerrar_orden_con_cobertura")).toHaveLength(0);
  });

  it("rechaza más de cinco fotografías", async () => {
    const seis = Array.from({ length: 6 }, (_, i) => `${ID}/f${i}.jpg`);
    const r = await cerrarOrden({ ordenId: ID, rutas: seis });
    expect(r.error).toBe("Las fotografías no corresponden a esta orden.");
  });

  it("acepta cinco fotografías", async () => {
    const cinco = Array.from({ length: 5 }, (_, i) => `${ID}/f${i}.jpg`);
    expect((await cerrarOrden({ ordenId: ID, rutas: cinco })).ok).toBe(true);
  });
});
