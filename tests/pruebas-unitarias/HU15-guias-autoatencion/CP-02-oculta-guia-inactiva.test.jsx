import { describe, expect, it, vi } from "vitest";
import { screen } from "@testing-library/react";
import { guiaCables, guiasActivas } from "./fixtures/guias";
import { renderGuias } from "./helpers/guias-test-utils";

const dependencias = vi.hoisted(() => ({
  createClient: vi.fn(),
  requireRol: vi.fn(async () => ({ perfil: { rol: "cliente" } })),
}));
vi.mock("@/lib/supabase/server", () => ({ createClient: dependencias.createClient }));
vi.mock("@/lib/auth", () => ({ requireRol: dependencias.requireRol }));
vi.mock("next/link", () => ({ default: ({ href, children, ...props }) => <a href={href} {...props}>{children}</a> }));

describe("HU15 Autoatención con guías de ayuda", () => {
  it("CP-02: no muestra una guía inactiva", async () => {
    const primeraVista = await renderGuias(dependencias.createClient, {
      guias: guiasActivas,
    });
    expect(screen.getByText("Reiniciar el módem")).toBeVisible();
    primeraVista.unmount();

    await renderGuias(dependencias.createClient, { guias: [guiaCables] });

    expect(screen.getByText("Revisar las conexiones de los cables")).toBeVisible();
    expect(screen.queryByText("Reiniciar el módem")).not.toBeInTheDocument();
  });
});
