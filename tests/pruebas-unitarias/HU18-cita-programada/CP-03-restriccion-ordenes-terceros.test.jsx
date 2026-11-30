import { beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import { renderCita } from "./helpers/cita-test-utils";
import { ID_ORDEN_AJENA } from "./fixtures/cita";

const dependencias = vi.hoisted(() => ({
  createClient: vi.fn(),
  requireRol: vi.fn(async () => ({ perfil: { rol: "cliente" } })),
}));
vi.mock("@/lib/supabase/server", () => ({ createClient: dependencias.createClient }));
vi.mock("@/lib/auth", () => ({ requireRol: dependencias.requireRol }));
vi.mock("next/link", () => ({ default: ({ href, children, ...props }) => <a href={href} {...props}>{children}</a> }));

describe("HU18 Consultar fecha de atención", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("CP-03: no muestra una orden de otro cliente", async () => {
    const { from } = await renderCita(dependencias.createClient, { id: ID_ORDEN_AJENA });

    expect(screen.getByRole("alert")).toHaveTextContent("La orden no existe.");
    expect(screen.queryByText(/^ORD-/)).not.toBeInTheDocument();
    expect(screen.queryByText("Fecha de atención")).not.toBeInTheDocument();
    expect(from).toHaveBeenCalledTimes(1);
  });

  it("CP-03: rechaza un identificador inválido antes de consultar", async () => {
    const { from } = await renderCita(dependencias.createClient, { id: "no-es-un-uuid" });

    expect(screen.getByRole("alert")).toHaveTextContent("La orden no existe.");
    expect(from).not.toHaveBeenCalled();
  });
});
