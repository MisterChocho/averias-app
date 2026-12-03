// Cargo fuera de garantía · CF-02 (tarifa), CF-03 (aprobación) y límites del CSV de CF-04.
import { beforeEach, describe, expect, it, vi } from "vitest";
import { falso } from "../_ayudas/supabaseFalso.js";

vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
vi.mock("@/lib/auth", () => ({ requireRol: vi.fn() }));
vi.mock("@/lib/supabase/server", async () => {
  const { clienteFalso } = await import("../_ayudas/supabaseFalso.js");
  return { createClient: async () => clienteFalso };
});

import { requireRol } from "@/lib/auth";
import { revalidatePath } from "next/cache";
import { aprobarCargo, confirmarRecibos, guardarTarifa } from "@/app/gerente/cargos/actions";

const ID = "00000000-0000-4000-8000-000000000001";

function datos(campos) {
  const formulario = new FormData();
  for (const [campo, valor] of Object.entries(campos)) formulario.set(campo, valor);
  return formulario;
}

const actualizacionesDeTarifa = () =>
  falso.llamadasA("tarifa_fuera_garantia")[0].pasos.filter(([paso]) => paso === "update").map(([, args]) => args[0]);

beforeEach(() => falso.reset());

describe("CF-02 · Tarifa fuera de garantía", () => {
  it.each([
    ["30", "30.00"],
    ["30,5", "30.50"],
    ["30.25", "30.25"],
    [" 45 ", "45.00"],
  ])("CF-02-A guarda la tarifa %j como %s", async (escrito, guardado) => {
    falso.tabla("tarifa_fuera_garantia", { data: { id: true }, error: null });
    const r = await guardarTarifa(null, datos({ importe: escrito }));
    expect(r).toEqual({ mensaje: "Tarifa actualizada." });
    expect(requireRol).toHaveBeenCalledWith("gerente");
    expect(actualizacionesDeTarifa()).toEqual([{ importe: guardado }]);
    expect(revalidatePath).toHaveBeenCalledWith("/tecnico/mis-ordenes/cerrar");
  });

  it.each([
    ["cero", "0"],
    ["negativo", "-10"],
    ["vacío", ""],
    ["texto", "abc"],
    ["tres decimales", "30.123"],
    ["demasiado grande", "123456789"],
  ])("CF-02-B rechaza un importe %s sin tocar la base", async (_caso, importe) => {
    const r = await guardarTarifa(null, datos({ importe }));
    expect(r.error).toBe("Ingresa un monto positivo con hasta dos decimales.");
    expect(falso.llamadas).toHaveLength(0);
  });

  it("CF-02-C desactivar la tarifa guarda un importe nulo", async () => {
    falso.tabla("tarifa_fuera_garantia", { data: { id: true }, error: null });
    const r = await guardarTarifa(null, datos({ modo: "desactivar" }));
    expect(r).toEqual({ mensaje: "Tarifa desactivada para nuevas atenciones." });
    expect(actualizacionesDeTarifa()).toEqual([{ importe: null }]);
  });

  it("avisa si la base no pudo guardar la tarifa", async () => {
    falso.tabla("tarifa_fuera_garantia", { data: null, error: { code: "42501", message: "permiso" } });
    const r = await guardarTarifa(null, datos({ importe: "30" }));
    expect(r).toEqual({ error: "No se pudo guardar la tarifa." });
    expect(revalidatePath).not.toHaveBeenCalled();
  });

  it("CF-02 solo gerencia puede cambiar la tarifa", async () => {
    requireRol.mockRejectedValueOnce(new Error("Acceso restringido"));
    await expect(guardarTarifa(null, datos({ importe: "30" }))).rejects.toThrow("Acceso restringido");
    expect(falso.llamadas).toHaveLength(0);
  });
});

describe("CF-03 · Aprobar cargos", () => {
  it.each(["", "abc", "123", null, undefined, "00000000-0000-4000-8000-00000000000Z"])(
    "CF-03-C rechaza el identificador %j sin consultar la base",
    async (id) => {
      expect(await aprobarCargo(id)).toEqual({ error: "Selecciona un cargo válido." });
      expect(falso.llamadas).toHaveLength(0);
    },
  );

  it("acepta el identificador en mayúsculas y lo envía en minúsculas", async () => {
    falso.rpc("aprobar_cargo", { data: true, error: null });
    await aprobarCargo(ID.replace(/[a-f]/g, (c) => c.toUpperCase()).toUpperCase());
    expect(falso.llamadasA("aprobar_cargo")[0].args).toEqual({ p_cargo_id: ID });
  });

  it("un fallo técnico no muestra el detalle interno", async () => {
    falso.rpc("aprobar_cargo", { data: null, error: { code: "XX000", message: "detalle interno" } });
    expect(await aprobarCargo(ID)).toEqual({ error: "No se pudo aprobar el cargo. Intenta nuevamente." });
    expect(revalidatePath).not.toHaveBeenCalled();
  });

  it("CF-03-D solo gerencia puede aprobar", async () => {
    requireRol.mockRejectedValueOnce(new Error("Acceso restringido"));
    await expect(aprobarCargo(ID)).rejects.toThrow("Acceso restringido");
    expect(falso.llamadas).toHaveLength(0);
  });
});

describe("CF-04 · Límites del archivo de recibos", () => {
  const fila = (i) => `00000000-0000-4000-8000-${String(i).padStart(12, "0")},F001-${i},2027-01`;

  it("CF-04-H rechaza un archivo de más de 256 KB", async () => {
    const r = await confirmarRecibos(null, datos({ confirmaciones: "x".repeat(256 * 1024 + 1) }));
    expect(r.error).toMatch(/256 KB/);
    expect(falso.llamadas).toHaveLength(0);
  });

  it("CF-04-H rechaza más de 500 filas", async () => {
    const lote = Array.from({ length: 501 }, (_, i) => fila(i + 1)).join("\n");
    const r = await confirmarRecibos(null, datos({ confirmaciones: lote }));
    expect(r.error).toMatch(/hasta 500 confirmaciones/);
    expect(falso.llamadas).toHaveLength(0);
  });

  it("acepta exactamente 500 filas", async () => {
    falso.rpc("confirmar_cargos_facturados", { data: 500, error: null });
    const lote = Array.from({ length: 500 }, (_, i) => fila(i + 1)).join("\n");
    const r = await confirmarRecibos(null, datos({ confirmaciones: lote }));
    expect(r.mensaje).toMatch(/^500 cargos vinculados/);
  });

  it("rechaza el listado de cargos para Facturación cargado por error", async () => {
    const listado = `cargo_id,orden,periodo_previsto\n${ID},OR-000001,2027-01`;
    const r = await confirmarRecibos(null, datos({ confirmaciones: listado }));
    expect(r.error).toMatch(/listado de cargos para Facturación/);
    expect(falso.llamadas).toHaveLength(0);
  });

  it("rechaza un archivo vacío", async () => {
    const r = await confirmarRecibos(null, datos({ confirmaciones: "" }));
    expect(r.error).toBeTruthy();
    expect(falso.llamadas).toHaveLength(0);
  });
});
