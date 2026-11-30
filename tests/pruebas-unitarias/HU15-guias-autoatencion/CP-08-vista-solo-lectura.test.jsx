import { describe, expect, it, vi } from "vitest";
import { screen } from "@testing-library/react";
import { guiasActivas } from "./fixtures/guias";
import { renderGuias } from "./helpers/guias-test-utils";

const dependencias = vi.hoisted(() => ({
  createClient: vi.fn(),
  requireRol: vi.fn(async () => ({ perfil: { rol: "cliente" } })),
}));
vi.mock("@/lib/supabase/server", () => ({ createClient: dependencias.createClient }));
vi.mock("@/lib/auth", () => ({ requireRol: dependencias.requireRol }));
vi.mock("next/link", () => ({ default: ({ href, children, ...props }) => <a href={href} {...props}>{children}</a> }));

describe("HU15 Autoatención con guías de ayuda", () => {
  it("CP-08: mantiene la página en modo de solo lectura", async () => {
    await renderGuias(dependencias.createClient, { guias: guiasActivas });

    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("textbox")).not.toBeInTheDocument();
    expect(screen.getAllByRole("link").map((link) => link.textContent.trim())).toEqual([
      "Reportar una avería",
    ]);
    expect(screen.queryByText(/crear|editar|eliminar|nueva guía/i)).not.toBeInTheDocument();
  });
});
