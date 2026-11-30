import { describe, expect, it, vi } from "vitest";

const dependencias = vi.hoisted(() => ({
  createClient: vi.fn(),
  redirect: vi.fn(),
}));

vi.mock("@/lib/supabase/server", () => ({
  createClient: dependencias.createClient,
}));
vi.mock("next/navigation", () => ({
  redirect: dependencias.redirect,
}));

import { requireRol } from "@/lib/auth";

describe("HU09 Gestión de técnicos", () => {
  it("CP-01", async () => {
    dependencias.redirect.mockImplementation((ruta) => {
      throw new Error(`REDIRECT:${ruta}`);
    });

    dependencias.createClient.mockResolvedValue({
      auth: {
        getUser: vi.fn().mockResolvedValue({ data: { user: null } }),
      },
    });
    await expect(requireRol("gerente")).rejects.toThrow("REDIRECT:/login");
    expect(dependencias.redirect).toHaveBeenLastCalledWith("/login");

    const perfil = {
      select: vi.fn(),
      eq: vi.fn(),
      single: vi.fn().mockResolvedValue({
        data: { id: "perfil-agente", rol: "agente" },
        error: null,
      }),
    };
    perfil.select.mockReturnValue(perfil);
    perfil.eq.mockReturnValue(perfil);
    dependencias.createClient.mockResolvedValue({
      auth: {
        getUser: vi.fn().mockResolvedValue({
          data: { user: { id: "perfil-agente" } },
        }),
      },
      from: vi.fn().mockReturnValue(perfil),
    });

    await expect(requireRol("gerente")).rejects.toThrow("REDIRECT:/agente");
    expect(dependencias.redirect).toHaveBeenLastCalledWith("/agente");
  });
});
