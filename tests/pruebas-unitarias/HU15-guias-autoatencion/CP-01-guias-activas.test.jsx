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
  it("CP-01: muestra las guías activas", async () => {
    const { consultas } = await renderGuias(dependencias.createClient, {
      guias: guiasActivas,
    });

    expect(dependencias.requireRol).toHaveBeenCalledWith("cliente");
    expect(screen.getByText("Revisar las conexiones de los cables")).toBeVisible();
    expect(screen.getByText("Reiniciar el módem")).toBeVisible();
    expect(screen.getAllByRole("group")).toHaveLength(2);
    expect(consultas).toEqual([{ columna: "activa", valor: true }]);
  });
});
