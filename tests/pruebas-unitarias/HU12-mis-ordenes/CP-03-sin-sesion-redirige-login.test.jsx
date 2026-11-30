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

vi.mock("next/link", () => ({
  default: ({ href, children, ...props }) => (
    <a href={href} {...props}>
      {children}
    </a>
  ),
}));

import TecnicoMisOrdenes from "@/app/tecnico/mis-ordenes/page";

describe("HU12 Consultar mis órdenes asignadas", () => {
  it("CP-03", async () => {
    dependencias.redirect.mockImplementation((ruta) => {
      throw new Error(`REDIRECT:${ruta}`);
    });
    dependencias.createClient.mockResolvedValue({
      auth: {
        getUser: vi.fn().mockResolvedValue({
          data: { user: null },
        }),
      },
    });

    await expect(
      TecnicoMisOrdenes({ searchParams: Promise.resolve({}) })
    ).rejects.toThrow("REDIRECT:/login");
    expect(dependencias.redirect).toHaveBeenCalledWith("/login");
  });
});
