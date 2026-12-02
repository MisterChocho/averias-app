import { beforeEach, describe, expect, it, vi } from "vitest";
import ExcelJS from "exceljs";
import { falso } from "../_ayudas/supabaseFalso.js";

vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
vi.mock("@/lib/auth", () => ({ requireRol: vi.fn(), getUsuarioActual: vi.fn() }));
vi.mock("@/lib/supabase/server", async () => {
  const { clienteFalso } = await import("../_ayudas/supabaseFalso.js");
  return { createClient: async () => clienteFalso };
});

import { getUsuarioActual, requireRol } from "@/lib/auth";
import { revalidatePath } from "next/cache";
import { aprobarCargo, confirmarRecibos, guardarTarifa } from "@/app/gerente/cargos/actions";
import { GET as exportarCargos } from "@/app/gerente/cargos/exportar/route";

const ID = "00000000-0000-4000-8000-000000000001";

function datos(campo, valor) {
  const formulario = new FormData();
  formulario.set(campo, valor);
  return formulario;
}

beforeEach(() => falso.reset());

describe("Cargos fuera de garantía", () => {
  it.each([true, false])("aprueba por ID y actualiza la misma nota del cliente (cambio nuevo: %s)", async (data) => {
    falso.rpc("aprobar_cargo", { data, error: null });
    expect(await aprobarCargo(ID)).toEqual({ aprobado: true });
    expect(requireRol).toHaveBeenCalledWith("gerente");
    expect(falso.llamadasA("aprobar_cargo")[0].args).toEqual({ p_cargo_id: ID });
    expect(revalidatePath).toHaveBeenCalledWith(`/cliente/avisos/cargos/${ID}`);
  });

  it("muestra el error si el cargo ya no existe", async () => {
    falso.rpc("aprobar_cargo", { data: null, error: { code: "P0001", message: "El cargo no existe." } });
    expect(await aprobarCargo(ID)).toEqual({ error: "El cargo no existe." });
    expect(revalidatePath).not.toHaveBeenCalled();
  });

  it("rechaza una tarifa inválida antes de modificarla", async () => {
    expect((await guardarTarifa(null, datos("importe", "30,123"))).error).toMatch(/dos decimales/);
    expect(requireRol).toHaveBeenCalledWith("gerente");
    expect(falso.llamadas).toHaveLength(0);
  });

  it("reserva la conciliación por archivo a gerencia", async () => {
    requireRol.mockRejectedValueOnce(new Error("Acceso restringido"));
    await expect(confirmarRecibos(null, datos("confirmaciones", `${ID},F001-37,2027-01`))).rejects.toThrow("Acceso restringido");
    expect(falso.llamadas).toHaveLength(0);
  });

  it("envía un lote confirmado por facturación sin cambiar los identificadores", async () => {
    falso.rpc("confirmar_cargos_facturados", { data: 2, error: null });
    const otro = "00000000-0000-4000-8000-000000000002";
    const texto = `cargo_id;numero_recibo;periodo_recibo\r\n${ID};F001-37;2027-01\r\n${otro};F001-38;2027-02`;
    const resultado = await confirmarRecibos(null, datos("confirmaciones", texto));
    expect(resultado.mensaje).toMatch(/^2 cargos vinculados/);
    expect(falso.llamadasA("confirmar_cargos_facturados")[0].args).toEqual({
      p_confirmaciones: [
        { cargo_id: ID, numero_recibo: "F001-37", periodo_recibo: "2027-01" },
        { cargo_id: otro, numero_recibo: "F001-38", periodo_recibo: "2027-02" },
      ],
    });
  });

  it("rechaza un periodo inválido sin enviar un lote parcial", async () => {
    const texto = `${ID},F001-37,2027-01\n${ID},F002-10,2027-13`;
    expect((await confirmarRecibos(null, datos("confirmaciones", texto))).error).toMatch(/formato del lote/);
    expect(falso.llamadas).toHaveLength(0);
  });

  it("vincula por orden aunque el CSV de facturación tenga columnas adicionales", async () => {
    falso.tabla("cargos_fuera_garantia", { data: [{ id: ID, codigo_orden: "OR-000020" }], error: null });
    falso.rpc("confirmar_cargos_facturados", { data: 1, error: null });
    const texto = '\uFEFForden;descripcion;periodo_recibo;numero_recibo\r\n'
      + 'OR-000020;"Visita; equipo ""A""\nRepuesto";2027-01;F001-37\r\n'
      + 'OR-000015;"Sin confirmar";;';

    expect((await confirmarRecibos(null, datos("confirmaciones", texto))).mensaje).toMatch(/^1 cargo vinculado/);
    expect(falso.llamadasA("cargos_fuera_garantia")[0].pasos).toContainEqual(["in", ["codigo_orden", ["OR-000020"]]]);
    expect(falso.llamadasA("confirmar_cargos_facturados")[0].args.p_confirmaciones).toEqual([
      { cargo_id: ID, numero_recibo: "F001-37", periodo_recibo: "2027-01" },
    ]);
  });

  it("detiene el lote si el ID y la orden se refieren a cargos distintos", async () => {
    falso.tabla("cargos_fuera_garantia", { data: [{ id: ID, codigo_orden: "OR-000020" }], error: null });
    const otro = "00000000-0000-4000-8000-000000000002";
    const texto = `cargo_id,orden,numero_recibo,periodo_recibo\n${otro},OR-000020,F001-37,2027-01`;
    expect((await confirmarRecibos(null, datos("confirmaciones", texto))).error).toMatch(/fila 2 no corresponde/);
    expect(falso.llamadasA("confirmar_cargos_facturados")).toHaveLength(0);
  });

  it("rechaza dos recibos para un mismo cargo, aun si las filas usan referencias distintas", async () => {
    falso.tabla("cargos_fuera_garantia", { data: [{ id: ID, codigo_orden: "OR-000020" }], error: null });
    const texto = `cargo_id,orden,numero_recibo,periodo_recibo\n${ID},,F001-37,2027-01\n,OR-000020,F001-38,2027-01`;
    expect((await confirmarRecibos(null, datos("confirmaciones", texto))).error).toMatch(/asignan recibos o periodos distintos/);
    expect(falso.llamadasA("confirmar_cargos_facturados")).toHaveLength(0);
  });

  it("acepta que el mismo lote se vuelva a cargar", async () => {
    falso.rpc("confirmar_cargos_facturados", { data: 0, error: null });
    const texto = `${ID},F001-37,2027-01`;
    expect((await confirmarRecibos(null, datos("confirmaciones", texto))).mensaje).toMatch(/1 ya estaba confirmado/);
  });

  it("el cliente no puede descargar documentos de facturación", async () => {
    getUsuarioActual.mockResolvedValue({ perfil: { rol: "cliente" } });
    expect((await exportarCargos()).status).toBe(403);
    expect(falso.llamadas).toHaveLength(0);
  });

  it("exporta los pendientes con DNI o RUC íntegro y el ID estable", async () => {
    getUsuarioActual.mockResolvedValue({ perfil: { rol: "gerente" } });
    falso.tabla("cargos_fuera_garantia", { data: [
      { id: ID, documento: "01234567", codigo_orden: "OR-01", importe: "45.50", periodo_previsto: "2027-01-01" },
      { id: ID, documento: "00201234567", codigo_orden: "OR-02", importe: "50", periodo_previsto: "2027-02-01" },
    ], error: null });
    const respuesta = await exportarCargos();
    expect(respuesta.headers.get("Cache-Control")).toBe("private, no-store");
    const contenido = await respuesta.text();
    expect(contenido).toContain(`"${ID}","DNI","01234567","OR-01"`);
    expect(contenido).toContain('"RUC","00201234567","OR-02"');
    expect(falso.llamadasA("cargos_fuera_garantia")[0].pasos).toContainEqual(["is", ["aplicado_en", null]]);
    expect(falso.llamadasA("cargos_fuera_garantia")[0].pasos).toContainEqual(["not", ["aprobado_en", "is", null]]);
    expect((await confirmarRecibos(null, datos("confirmaciones", contenido))).error).toMatch(/Carga el CSV de confirmación/);
    expect(falso.llamadasA("confirmar_cargos_facturados")).toHaveLength(0);
  });

  it("permite devolver la plantilla rellena sin reescribir la referencia de la orden", async () => {
    getUsuarioActual.mockResolvedValue({ perfil: { rol: "gerente" } });
    falso.tabla("cargos_fuera_garantia", { data: [
      { id: ID, documento: "01234567", codigo_orden: "OR-000020", importe: "40", periodo_previsto: "2027-01-01" },
    ], error: null });
    const respuesta = await exportarCargos(new Request("https://orsted.test/gerente/cargos/exportar?plantilla=1"));
    const plantilla = await respuesta.text();
    expect(respuesta.headers.get("Content-Disposition")).toContain("plantilla-recibos.csv");
    expect(plantilla).toMatch(/periodo_previsto,numero_recibo,periodo_recibo\r\n/);
    expect(plantilla).toMatch(/"2027-01",,$/);
    expect((await confirmarRecibos(null, datos("confirmaciones", plantilla))).error).toMatch(/todavía no contiene recibos/);

    falso.tabla("cargos_fuera_garantia", { data: [{ id: ID, codigo_orden: "OR-000020" }], error: null });
    falso.rpc("confirmar_cargos_facturados", { data: 1, error: null });
    const devuelto = plantilla.replace(/,,$/, ",F001-39,2027-02");
    expect((await confirmarRecibos(null, datos("confirmaciones", devuelto))).mensaje).toMatch(/^1 cargo vinculado/);
    expect(falso.llamadasA("confirmar_cargos_facturados")[0].args.p_confirmaciones).toEqual([
      { cargo_id: ID, numero_recibo: "F001-39", periodo_recibo: "2027-02" },
    ]);
  });

  it("descarga el Excel de cargos con importes editables y documentos como texto", async () => {
    getUsuarioActual.mockResolvedValue({ perfil: { rol: "gerente" } });
    falso.tabla("cargos_fuera_garantia", { data: [
      { id: ID, documento: "00201234567", codigo_orden: "OR-000020", importe: "45.50", periodo_previsto: "2027-01-01" },
    ], error: null });
    const respuesta = await exportarCargos(new Request("https://orsted.test/gerente/cargos/exportar?formato=xlsx"));
    expect(respuesta.status).toBe(200);
    expect(respuesta.headers.get("Content-Disposition")).toContain("cargos-aprobados.xlsx");
    expect(respuesta.headers.get("Cache-Control")).toBe("private, no-store");

    const libro = new ExcelJS.Workbook();
    await libro.xlsx.load(await respuesta.arrayBuffer());
    const hoja = libro.getWorksheet("Cargos aprobados");
    expect(hoja.getCell("B2").value).toBe("Cargos aprobados");
    expect(hoja.getImages()).toHaveLength(1);
    expect(hoja.getCell("D7").value).toBe("00201234567");
    expect(hoja.getCell("F7").value).toBe(45.5);
    expect(hoja.getCell("F7").numFmt).toContain("S/");
    expect(hoja.getCell("G7").value.toISOString()).toBe("2027-01-01T00:00:00.000Z");
    expect(hoja.getCell("I7").value).toBe(ID);
  });
});
