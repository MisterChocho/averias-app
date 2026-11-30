import { beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import ClienteLayout from "@/app/cliente/layout";
import { perfilCliente } from "./fixtures/guias";

const dependencias = vi.hoisted(() => ({
  createClient: vi.fn(),
  requireRol: vi.fn(async () => ({ perfil: { rol: "cliente" } })),
}));
vi.mock("@/lib/supabase/server", () => ({ createClient: dependencias.createClient }));
vi.mock("@/lib/auth", () => ({ requireRol: dependencias.requireRol }));
vi.mock("next/link", () => ({ default: ({ href, children, ...props }) => <a href={href} {...props}>{children}</a> }));

describe("HU15 Autoatención con guías de ayuda", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("CP-10: redirige al menú del agente", async () => {
    dependencias.requireRol.mockRejectedValueOnce(new Error("REDIRECT:/agente"));

    await expect(
      ClienteLayout({ children: <p>Guías</p> })
    ).rejects.toThrow("REDIRECT:/agente");
    expect(dependencias.requireRol).toHaveBeenCalledWith("cliente");
  });

  it("CP-10: redirige al inicio de sesión si no hay sesión", async () => {
    dependencias.requireRol.mockRejectedValueOnce(new Error("REDIRECT:/login"));

    await expect(
      ClienteLayout({ children: <p>Guías</p> })
    ).rejects.toThrow("REDIRECT:/login");
    expect(dependencias.requireRol).toHaveBeenCalledWith("cliente");
  });

  it("CP-10: permite el acceso al cliente y renderiza las guías", async () => {
    dependencias.requireRol.mockResolvedValueOnce({ perfil: perfilCliente });

    const resultado = await ClienteLayout({ children: <p>Guías</p> });
    render(resultado.props.children);

    expect(dependencias.requireRol).toHaveBeenCalledWith("cliente");
    expect(resultado.props.perfil).toEqual(perfilCliente);
    expect(screen.getByText("Guías")).toBeVisible();
  });
});
