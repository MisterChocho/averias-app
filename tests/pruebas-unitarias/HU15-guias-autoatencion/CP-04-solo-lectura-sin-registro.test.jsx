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
  it("CP-04: consulta guías sin formularios ni registro de averías", async () => {
    const { container, from } = await renderGuias(dependencias.createClient, {
      guias: guiasActivas,
    });

    expect(container.querySelector("form, input, textarea, select")).toBeNull();
    expect(screen.queryByRole("textbox")).not.toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(from.mock.calls.map(([tabla]) => tabla)).toEqual(["guias"]);
  });
});
