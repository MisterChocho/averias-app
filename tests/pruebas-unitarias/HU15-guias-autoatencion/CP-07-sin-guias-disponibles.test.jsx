import { describe, expect, it, vi } from "vitest";
import { screen } from "@testing-library/react";
import { renderGuias } from "./helpers/guias-test-utils";

const dependencias = vi.hoisted(() => ({
  createClient: vi.fn(),
  requireRol: vi.fn(async () => ({ perfil: { rol: "cliente" } })),
}));
vi.mock("@/lib/supabase/server", () => ({ createClient: dependencias.createClient }));
vi.mock("@/lib/auth", () => ({ requireRol: dependencias.requireRol }));
vi.mock("next/link", () => ({ default: ({ href, children, ...props }) => <a href={href} {...props}>{children}</a> }));

describe("HU15 Autoatención con guías de ayuda", () => {
  it("CP-07: muestra el estado vacío y conserva el acceso para reportar", async () => {
    await renderGuias(dependencias.createClient, { guias: [] });

    expect(screen.getByText("Por ahora no hay guías disponibles.")).toBeVisible();
    expect(screen.queryByRole("group")).not.toBeInTheDocument();
    expect(screen.getByRole("link", { name: /Reportar una avería/ })).toHaveAttribute(
      "href",
      "/cliente/reportar"
    );
  });
});
