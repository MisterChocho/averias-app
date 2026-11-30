import { render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  atencionAnterior,
  atencionNueva,
  crearOrden,
  perfilTecnico,
  tecnicoActivo,
} from "./fixtures/atencion";
import { prepararSupabaseAtencion } from "./helpers/mock-supabase-atencion";

const dependencias = vi.hoisted(() => ({
  requireRol: vi.fn(),
  createClient: vi.fn(),
  revalidatePath: vi.fn(),
  push: vi.fn(),
  refresh: vi.fn(),
}));

vi.mock("@/lib/auth", () => ({
  requireRol: dependencias.requireRol,
}));

vi.mock("@/lib/supabase/server", () => ({
  createClient: dependencias.createClient,
}));

vi.mock("next/cache", () => ({
  revalidatePath: dependencias.revalidatePath,
}));

vi.mock("next/navigation", () => ({
  useRouter: () => ({
    push: dependencias.push,
    refresh: dependencias.refresh,
  }),
}));

vi.mock("next/link", () => ({
  default: ({ href, children, ...props }) => (
    <a href={href} {...props}>
      {children}
    </a>
  ),
}));

import AtencionPage from "@/app/tecnico/mis-ordenes/atencion/page";
import { registrarAtencion } from "@/app/tecnico/mis-ordenes/actions";

describe("HU13 Registrar atención", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    dependencias.requireRol.mockResolvedValue({ user: perfilTecnico });
  });

  it("CP-09: admite una atención adicional y conserva En atención en la orden", async () => {
    const orden = crearOrden({
      estado: "En atención",
      atenciones: [atencionAnterior, atencionNueva],
    });
    const rpc = vi.fn().mockResolvedValue({
      data: { codigo: orden.codigo, estado: "En atención" },
      error: null,
    });
    const { supabase } = prepararSupabaseAtencion({
      tecnico: { data: tecnicoActivo, error: null },
      ordenes: { data: orden, error: null },
      rpc,
    });
    dependencias.createClient.mockResolvedValue(supabase);

    const guardado = await registrarAtencion({
      ordenId: orden.id,
      diagnostico: "cable dañado",
      solucion: "cambio de cable",
    });
    const pagina = await AtencionPage({
      searchParams: Promise.resolve({ orden: orden.id }),
    });
    render(pagina);

    expect(rpc).toHaveBeenCalledWith("registrar_atencion", {
      p_orden_id: orden.id,
      p_diagnostico: "cable dañado",
      p_solucion: "cambio de cable",
    });
    expect(guardado).toMatchObject({ ok: true, estado: "En atención" });
    expect(screen.getByText("En atención")).toBeVisible();
    expect(screen.getByText(atencionAnterior.diagnostico)).toBeVisible();
    expect(screen.getByText(atencionNueva.diagnostico)).toBeVisible();
  });
});
