import { beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import ClienteLayout from "@/app/cliente/layout";
import { perfilCliente } from "./fixtures/cita";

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

  it("CP-08: redirige al agente a su menú", async () => {
    dependencias.requireRol.mockRejectedValueOnce(new Error("REDIRECT:/agente"));

    await expect(
      ClienteLayout({ children: <p>Detalle de cita</p> })
    ).rejects.toThrow("REDIRECT:/agente");
    expect(dependencias.requireRol).toHaveBeenCalledWith("cliente");
  });

  it("CP-08: redirige al inicio de sesión si no hay sesión", async () => {
    dependencias.requireRol.mockRejectedValueOnce(new Error("REDIRECT:/login"));

    await expect(
      ClienteLayout({ children: <p>Detalle de cita</p> })
    ).rejects.toThrow("REDIRECT:/login");
    expect(dependencias.requireRol).toHaveBeenCalledWith("cliente");
  });

  it("CP-08: permite el acceso al cliente y muestra el detalle", async () => {
    dependencias.requireRol.mockResolvedValueOnce({ perfil: perfilCliente });

    const resultado = await ClienteLayout({
      children: <p>Detalle de cita</p>,
    });
    render(resultado.props.children);

    expect(dependencias.requireRol).toHaveBeenCalledWith("cliente");
    expect(resultado.props.perfil).toEqual(perfilCliente);
    expect(screen.getByText("Detalle de cita")).toBeVisible();
  });
});
