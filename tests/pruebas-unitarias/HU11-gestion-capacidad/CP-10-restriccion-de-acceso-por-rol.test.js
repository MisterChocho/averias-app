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

import GerenteLayout from "@/app/gerente/layout";

describe("HU Gestión de capacidad de técnicos", () => {
  it("CP-10", async () => {
    dependencias.redirect.mockImplementation((ruta) => {
      throw new Error(`REDIRECT:${ruta}`);
    });
    const perfil = {
      select: vi.fn(),
      eq: vi.fn(),
      single: vi.fn().mockResolvedValue({
        data: {
          id: "88888888-8888-4888-8888-888888888888",
          rol: "tecnico",
        },
        error: null,
      }),
    };
    perfil.select.mockReturnValue(perfil);
    perfil.eq.mockReturnValue(perfil);
    dependencias.createClient.mockResolvedValue({
      auth: {
        getUser: vi.fn().mockResolvedValue({
          data: {
            user: { id: "88888888-8888-4888-8888-888888888888" },
          },
        }),
      },
      from: vi.fn().mockReturnValue(perfil),
    });

    await expect(
      GerenteLayout({ children: <div>Vista de capacidad</div> })
    ).rejects.toThrow("REDIRECT:/tecnico");
    expect(dependencias.redirect).toHaveBeenCalledWith("/tecnico");
  });
});
