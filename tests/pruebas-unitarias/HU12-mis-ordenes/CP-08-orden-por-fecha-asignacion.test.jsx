import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import {
  crearOrden,
  perfilTecnico,
  tecnicoActivo,
} from "./fixtures/ordenes";
import { prepararSupabaseMisOrdenes } from "./helpers/mock-supabase-mis-ordenes";

const dependencias = vi.hoisted(() => ({
  requireRol: vi.fn(),
  createClient: vi.fn(),
}));

vi.mock("@/lib/auth", () => ({
  requireRol: dependencias.requireRol,
}));

vi.mock("@/lib/supabase/server", () => ({
  createClient: dependencias.createClient,
}));

vi.mock("next/link", () => ({
  default: ({ href, children, ...props }) => (
    <a href={href} {...props}>
      {children}
    </a>
  ),
}));

import TecnicoMisOrdenes from "@/app/tecnico/mis-ordenes/page";
import { listarMisOrdenes } from "@/app/tecnico/mis-ordenes/actions";

describe("HU12 Consultar mis órdenes asignadas", () => {
  it("CP-08", async () => {
    const masAntigua = crearOrden({
      id: "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa",
      codigo: "OR-000081",
      fechaAsignacion: "2026-11-29T08:15:00-05:00",
    });
    const masReciente = crearOrden({
      id: "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb",
      codigo: "OR-000082",
      fechaAsignacion: "2026-11-30T09:45:00-05:00",
    });
    const { supabase, consultaOrdenes } = prepararSupabaseMisOrdenes({
      tecnico: tecnicoActivo,
      ordenes: [masAntigua, masReciente],
    });
    dependencias.requireRol.mockResolvedValue({ user: perfilTecnico });
    dependencias.createClient.mockResolvedValue(supabase);

    const resultado = await listarMisOrdenes();
    expect(consultaOrdenes.order).toHaveBeenCalledWith("fecha_asignacion", {
      ascending: true,
    });
    expect(resultado.ordenes.map((orden) => orden.fecha_asignacion)).toEqual([
      "2026-11-29T08:15:00-05:00",
      "2026-11-30T09:45:00-05:00",
    ]);

    const pagina = await TecnicoMisOrdenes({
      searchParams: Promise.resolve({}),
    });
    render(pagina);
    const texto = document.body.textContent;
    expect(texto.indexOf(masAntigua.codigo)).toBeLessThan(
      texto.indexOf(masReciente.codigo)
    );
  });
});
