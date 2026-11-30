import { describe, expect, it, vi } from "vitest";
import { screen } from "@testing-library/react";
import { renderGuias, MENSAJE_ERROR_CARGA } from "./helpers/guias-test-utils";

const dependencias = vi.hoisted(() => ({
  createClient: vi.fn(),
  requireRol: vi.fn(async () => ({ perfil: { rol: "cliente" } })),
}));
vi.mock("@/lib/supabase/server", () => ({ createClient: dependencias.createClient }));
vi.mock("@/lib/auth", () => ({ requireRol: dependencias.requireRol }));
vi.mock("next/link", () => ({ default: ({ href, children, ...props }) => <a href={href} {...props}>{children}</a> }));

describe("HU15 Autoatención con guías de ayuda", () => {
  it("CP-09: informa el error de carga y permite reintentar", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    await renderGuias(dependencias.createClient, {
      error: { code: "XX000", message: "fallo interno" },
    });

    expect(screen.getByRole("alert")).toHaveTextContent(MENSAJE_ERROR_CARGA);
    expect(screen.getByRole("link", { name: "Reintentar" })).toHaveAttribute(
      "href",
      "/cliente/autoatencion"
    );
    expect(screen.queryByText("Reiniciar el módem")).not.toBeInTheDocument();
  });
});
