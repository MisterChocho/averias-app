// @vitest-environment node
// Seguridad de acceso: cada rol solo entra a su panel; cierre de sesión; menús por rol.
import { beforeEach, describe, expect, it, vi } from "vitest";
import { falso } from "../ayudas/supabaseFalso.js";

vi.mock("next/navigation", () => ({
  redirect: vi.fn((ruta) => { throw new Error(`NEXT_REDIRECT:${ruta}`); }),
}));
vi.mock("@/lib/supabase/server", async () => {
  const m = await import("../ayudas/supabaseFalso.js");
  return { createClient: async () => m.clienteFalso };
});

import { getUsuarioActual, requireRol, ROLES } from "@/lib/auth";
import { MENUS } from "@/lib/menus";
import { POST as salir } from "@/app/auth/salir/route";

beforeEach(() => falso.reset());

describe("requireRol (quién puede entrar a cada panel)", () => {
  it("sin sesión -> va al login", async () => {
    falso.usuario = null;
    await expect(requireRol("gerente")).rejects.toThrow("NEXT_REDIRECT:/login");
  });
  it("con sesión pero sin perfil -> pantalla «sin perfil»", async () => {
    falso.tabla("perfiles", { data: null, error: null });
    await expect(requireRol("gerente")).rejects.toThrow("NEXT_REDIRECT:/sin-perfil");
  });
  it.each([
    ["agente", "gerente"], ["tecnico", "gerente"], ["cliente", "agente"], ["gerente", "tecnico"],
  ])("un %s que intenta entrar al panel de %s es devuelto al suyo", async (rolReal, rolPedido) => {
    falso.tabla("perfiles", { data: { id: "u", rol: rolReal }, error: null });
    await expect(requireRol(rolPedido)).rejects.toThrow(`NEXT_REDIRECT:/${rolReal}`);
  });
  it("con el rol correcto entra", async () => {
    falso.tabla("perfiles", { data: { id: "u", rol: "gerente", nombre_completo: "Gerente" }, error: null });
    const u = await requireRol("gerente");
    expect(u.perfil.rol).toBe("gerente");
  });
  it("getUsuarioActual sin sesión devuelve null", async () => {
    falso.usuario = null;
    expect(await getUsuarioActual()).toBeNull();
  });
  it("existen los cuatro roles del sistema", () => {
    expect(Object.keys(ROLES).sort()).toEqual(["agente", "cliente", "gerente", "tecnico"]);
  });
});

describe("Cerrar sesión", () => {
  it("cierra la sesión y redirige al login", async () => {
    const r = await salir(new Request("http://localhost/auth/salir", { method: "POST" }));
    expect(falso.llamadasA("signOut")).toHaveLength(1);
    expect(r.status).toBe(303);
    expect(new URL(r.headers.get("location")).pathname).toBe("/login");
  });
});

describe("Menús por rol", () => {
  it("cada rol tiene su menú", () => {
    expect(Object.keys(MENUS).sort()).toEqual(["agente", "cliente", "gerente", "tecnico"]);
  });
  it.each(Object.keys(MENUS))("las rutas del menú %s pertenecen a su panel", (rol) => {
    expect(MENUS[rol].length).toBeGreaterThan(0);
    for (const m of MENUS[rol]) expect(m.href.startsWith(`/${rol}/`)).toBe(true);
  });
  it("no hay rutas repetidas", () => {
    const todas = Object.values(MENUS).flat().map((m) => m.href);
    expect(new Set(todas).size).toBe(todas.length);
  });
  it("REGRESIÓN: ningún módulo aparece como «En preparación»", () => {
    expect(Object.values(MENUS).flat().filter((m) => m.pendiente)).toEqual([]);
  });
  it("cada módulo tiene nombre, descripción e historia de usuario", () => {
    for (const m of Object.values(MENUS).flat()) {
      expect(m.label).toBeTruthy();
      expect(m.descripcion).toBeTruthy();
      expect(m.hu.length).toBeGreaterThan(0);
    }
  });
});
