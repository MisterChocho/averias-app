import { beforeEach, describe, expect, it, vi } from "vitest";
import { falso } from "../_ayudas/supabaseFalso.js";

vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
vi.mock("@/lib/auth", () => ({ requireRol: vi.fn(), getUsuarioActual: vi.fn() }));
vi.mock("@/lib/supabase/server", async () => {
  const { clienteFalso } = await import("../_ayudas/supabaseFalso.js");
  return { createClient: async () => clienteFalso };
});

import { getUsuarioActual, requireRol } from "@/lib/auth";
import { confirmarRecibos, guardarTarifa } from "@/app/gerente/cargos/actions";
import { GET as exportarCargos } from "@/app/gerente/cargos/exportar/route";

const ID = "00000000-0000-4000-8000-000000000001";

function datos(campo, valor) {
  const formulario = new FormData();
  formulario.set(campo, valor);
  return formulario;
}

beforeEach(() => falso.reset());

describe("Cargos fuera de garantía", () => {
  it("rechaza una tarifa inválida antes de modificarla", async () => {
    expect((await guardarTarifa(null, datos("importe", "30,123"))).error).toMatch(/dos decimales/);
    expect(requireRol).toHaveBeenCalledWith("gerente");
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
  });
});
