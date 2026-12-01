import { render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { falso } from "../_ayudas/supabaseFalso.js";

vi.mock("@/lib/auth", () => ({ requireRol: vi.fn() }));
vi.mock("@/lib/supabase/server", async () => {
  const { clienteFalso } = await import("../_ayudas/supabaseFalso.js");
  return { createClient: async () => clienteFalso };
});
vi.mock("next/navigation", () => ({ notFound: () => { throw new Error("NOT_FOUND"); } }));
vi.mock("@/app/cliente/avisos/actions", () => ({ listarAvisos: async () => ({ ok: true, avisos: [] }) }));

import { requireRol } from "@/lib/auth";
import ClienteAvisos from "@/app/cliente/avisos/page";
import NotaCargo from "@/app/cliente/avisos/cargos/[id]/page";

const nota = {
  id: "00000000-0000-4000-8000-000000000001",
  codigo_orden: "OR-000014",
  motivo: "Reposición de cable interno",
  importe: 40,
  creado_en: "2026-12-01T20:00:00Z",
  titular: "Cliente de prueba",
  codigo_cliente: "CLI-00001",
  tipo_documento: "DNI",
  documento_enmascarado: "••••4567",
  aprobado: true,
  numero_recibo: "RECIBO-INTERNO-001",
  periodo_recibo: "2027-01-01",
};

beforeEach(() => falso.reset());

describe("Notas de cargo del cliente", () => {
  it("muestra una nota imprimible con el cargo y los datos del titular", async () => {
    falso.rpc("listar_notas_cargo", { data: [nota], error: null });
    render(await NotaCargo({ params: Promise.resolve({ id: nota.id }) }));

    expect(requireRol).toHaveBeenCalledWith("cliente");
    expect(falso.llamadasA("listar_notas_cargo")[0].args).toEqual({ p_cargo_id: nota.id });
    expect(screen.getByRole("heading", { name: "Nota de cargo", level: 1 })).toBeVisible();
    expect(screen.getByText(nota.titular)).toBeVisible();
    expect(screen.getByText(nota.documento_enmascarado)).toBeVisible();
    expect(screen.getByText(nota.motivo)).toBeVisible();
    expect(screen.getByText("Aprobado", { exact: true })).toBeVisible();
    expect(screen.getByText(/S\/\s*40\.00/)).toBeVisible();
    expect(screen.getByRole("button", { name: "Imprimir o guardar PDF" })).toBeVisible();
    expect(screen.queryByText(/RECIBO-INTERNO-001|periodo facturado/i)).not.toBeInTheDocument();
  });

  it("enlaza la nota desde Mis avisos y muestra solo los datos operativos del cargo", async () => {
    falso.rpc("listar_notas_cargo", { data: [{ ...nota, aprobado: false }], error: null });
    render(await ClienteAvisos());

    expect(falso.llamadasA("listar_notas_cargo")[0].args).toEqual({ p_cargo_id: null });
    expect(screen.getByRole("link", { name: /ver nota de cargo de la orden OR-000014/i }))
      .toHaveAttribute("href", `/cliente/avisos/cargos/${nota.id}`);
    expect(screen.getByText("En revisión")).toBeVisible();
    expect(screen.queryByText(/RECIBO-INTERNO-001|todavía no tienes avisos/i)).not.toBeInTheDocument();
  });

  it("devuelve una respuesta de página no encontrada para un cargo que no pertenece al cliente", async () => {
    falso.rpc("listar_notas_cargo", { data: [], error: null });
    await expect(NotaCargo({ params: Promise.resolve({ id: nota.id }) })).rejects.toThrow("NOT_FOUND");
  });
});
