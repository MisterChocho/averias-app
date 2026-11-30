import { beforeEach, describe, expect, it, vi } from "vitest";
import { requireRol } from "@/lib/auth";

const authMocks = vi.hoisted(() => ({
  createClient: vi.fn(),
  redirect: vi.fn((destino) => {
    throw new Error(`REDIRECT:${destino}`);
  }),
}));

vi.mock("@/lib/supabase/server", () => ({
  createClient: authMocks.createClient,
}));

vi.mock("next/navigation", () => ({
  redirect: authMocks.redirect,
}));

describe("CP-07: Control de acceso por rol", () => {
  let getUser;
  let from;
  let select;
  let eq;
  let single;

  beforeEach(() => {
    authMocks.createClient.mockReset();
    authMocks.redirect.mockClear();

    getUser = vi.fn();
    single = vi.fn();
    eq = vi.fn(() => ({ single }));
    select = vi.fn(() => ({ eq }));
    from = vi.fn(() => ({ select }));
  });

  function configurarUsuario(user, perfil) {
    getUser.mockResolvedValue({ data: { user } });
    single.mockResolvedValue({ data: perfil });
    authMocks.createClient.mockResolvedValue({
      auth: { getUser },
      from,
    });
  }

  it("redirige a login cuando no existe una sesión", async () => {
    configurarUsuario(null, null);

    await expect(requireRol("agente")).rejects.toThrow("REDIRECT:/login");

    expect(authMocks.redirect).toHaveBeenCalledWith("/login");
    expect(from).not.toHaveBeenCalled();
  });

  it("redirige al menú de un usuario autenticado con otro rol", async () => {
    configurarUsuario(
      { id: "usuario-gerente" },
      {
        id: "usuario-gerente",
        nombre_completo: "Gerente de prueba",
        rol: "gerente",
        correo: "gerente@example.test",
      }
    );

    await expect(requireRol("agente")).rejects.toThrow("REDIRECT:/gerente");

    expect(from).toHaveBeenCalledWith("perfiles");
    expect(select).toHaveBeenCalledWith("id, nombre_completo, rol, correo");
    expect(eq).toHaveBeenCalledWith("id", "usuario-gerente");
    expect(authMocks.redirect).toHaveBeenCalledWith("/gerente");
  });

  it("permite continuar a un usuario autenticado con rol agente", async () => {
    const user = { id: "usuario-agente" };
    const perfil = {
      id: user.id,
      nombre_completo: "Agente de prueba",
      rol: "agente",
      correo: "agente@example.test",
    };
    configurarUsuario(user, perfil);

    await expect(requireRol("agente")).resolves.toEqual({ user, perfil });

    expect(authMocks.redirect).not.toHaveBeenCalled();
  });
});
