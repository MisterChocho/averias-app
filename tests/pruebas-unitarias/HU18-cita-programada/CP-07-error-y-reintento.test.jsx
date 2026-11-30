import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { screen } from "@testing-library/react";
import { MENSAJE_ERROR_CARGA, renderCita } from "./helpers/cita-test-utils";
import { ID_ORDEN } from "./fixtures/cita";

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

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("CP-07: informa el error de carga y permite reintentar", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});

    await renderCita(dependencias.createClient, {
      error: { code: "XX000", message: "fallo interno" },
    });

    expect(screen.getByRole("alert")).toHaveTextContent(MENSAJE_ERROR_CARGA);
    expect(screen.getByRole("link", { name: "Reintentar" })).toHaveAttribute(
      "href",
      `/cliente/mis-ordenes/${ID_ORDEN}`
    );
    expect(screen.queryByText("Fecha de atención")).not.toBeInTheDocument();
  });
});
