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
  it("CP-05: ofrece el enlace para reportar una avería", async () => {
    await renderGuias(dependencias.createClient, { guias: guiasActivas });

    expect(screen.getByRole("link", { name: /Reportar una avería/ })).toHaveAttribute(
      "href",
      "/cliente/reportar"
    );
  });
});
