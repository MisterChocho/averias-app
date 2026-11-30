import { beforeEach, describe, expect, it, vi } from "vitest";
import GerenteLayout from "@/app/gerente/layout";

const dependencias = vi.hoisted(() => ({
  createClient: vi.fn(),
  requireRol: vi.fn(),
  revalidatePath: vi.fn(),
  refresh: vi.fn(),
  redirect: vi.fn(),
}));

vi.mock("@/lib/supabase/server", () => ({ createClient: dependencias.createClient }));
vi.mock("@/lib/auth", async (importOriginal) => {
  const auth = await importOriginal();
  dependencias.requireRol.mockImplementation(auth.requireRol);
  return { ...auth, requireRol: dependencias.requireRol };
});
vi.mock("next/cache", () => ({ revalidatePath: dependencias.revalidatePath }));
vi.mock("next/navigation", () => ({
  useRouter: () => ({ refresh: dependencias.refresh }),
  redirect: dependencias.redirect,
}));
vi.mock("next/link", () => ({
  default: ({ href, children, ...props }) => <a href={href} {...props}>{children}</a>,
}));
vi.mock("next/form", () => ({
  default: ({ action, children, ...props }) => <form action={action} {...props}>{children}</form>,
}));

function prepararSesion({ user, perfil }) {
  const consulta = {
    select: () => consulta,
    eq: () => consulta,
    single: async () => ({ data: perfil, error: null }),
  };
  dependencias.createClient.mockResolvedValue({
    auth: { getUser: async () => ({ data: { user } }) },
    from: () => consulta,
  });
}

describe("HU21 Control de acceso al monitoreo", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    dependencias.redirect.mockImplementation((ruta) => {
      throw new Error(`REDIRECT:${ruta}`);
    });
  });

  it.each([
    {
      descripcion: "redirige al agente a su módulo",
      user: { id: "perfil-agente" },
      perfil: { id: "perfil-agente", rol: "agente" },
      destino: "/agente",
    },
    {
      descripcion: "redirige a quien no tiene sesión al login",
      user: null,
      perfil: null,
      destino: "/login",
    },
  ])("CP-16: $descripcion", async ({ user, perfil, destino }) => {
    prepararSesion({ user, perfil });

    await expect(
      GerenteLayout({ children: <span>Panel del gerente</span> })
    ).rejects.toThrow(`REDIRECT:${destino}`);
    expect(dependencias.requireRol).toHaveBeenCalledWith("gerente");
    expect(dependencias.redirect).toHaveBeenCalledWith(destino);
  });

  it("CP-16: permite el acceso al gerente", async () => {
    const perfil = { id: "perfil-gerente", rol: "gerente" };
    prepararSesion({ user: { id: perfil.id }, perfil });

    const resultado = await GerenteLayout({
      children: <span>Panel del gerente</span>,
    });

    expect(dependencias.requireRol).toHaveBeenCalledWith("gerente");
    expect(dependencias.redirect).not.toHaveBeenCalled();
    expect(resultado.props.perfil).toEqual(perfil);
    expect(resultado.props.children.props.children).toBe("Panel del gerente");
  });
});
