// @vitest-environment node
// HU de acceso · Inicio de sesión (tabla de casos de prueba con resultado esperado).
// Doble de prueba: se reemplaza Supabase y la redirección para no depender de la red ni de la base real.
import { beforeEach, describe, expect, it, vi } from "vitest";

const signInWithPassword = vi.fn();
vi.mock("@/lib/supabase/server", () => ({
  createClient: vi.fn(async () => ({ auth: { signInWithPassword } })),
}));
vi.mock("next/navigation", () => ({
  redirect: vi.fn((ruta) => {
    throw new Error(`NEXT_REDIRECT:${ruta}`); // así avisa Next.js que redirigió
  }),
}));

import { iniciarSesion } from "@/app/login/actions";

const form = (correo, clave) => {
  const f = new FormData();
  if (correo !== undefined) f.set("correo", correo);
  if (clave !== undefined) f.set("clave", clave);
  return f;
};

beforeEach(() => {
  signInWithPassword.mockReset();
  vi.spyOn(console, "error").mockImplementation(() => {});
});

describe("Caso 1 · usuario y contraseña correctos", () => {
  it("inicia sesión y redirige a la página de inicio", async () => {
    signInWithPassword.mockResolvedValue({ error: null });
    await expect(iniciarSesion(null, form("gerente@orsted.pe", "Clave123"))).rejects.toThrow("NEXT_REDIRECT:/");
    expect(signInWithPassword).toHaveBeenCalledWith({ email: "gerente@orsted.pe", password: "Clave123" });
  });

  it("quita espacios sobrantes del correo", async () => {
    signInWithPassword.mockResolvedValue({ error: null });
    await expect(iniciarSesion(null, form("  gerente@orsted.pe  ", "Clave123"))).rejects.toThrow("NEXT_REDIRECT");
    expect(signInWithPassword.mock.calls[0][0].email).toBe("gerente@orsted.pe");
  });
});

describe("Caso 2 y 3 · usuario o contraseña incorrectos", () => {
  it.each([
    ["usuario correcto, contraseña incorrecta", "gerente@orsted.pe", "mala"],
    ["usuario inexistente, contraseña correcta", "nadie@orsted.pe", "Clave123"],
  ])("%s -> mensaje genérico (no revela cuál falló)", async (_c, correo, clave) => {
    signInWithPassword.mockResolvedValue({ error: { status: 400, code: "invalid_credentials", message: "x" } });
    const r = await iniciarSesion(null, form(correo, clave));
    expect(r).toEqual({ error: "Correo o contraseña incorrectos." });
  });
});

describe("Caso 4 · campos vacíos", () => {
  it.each([
    ["ambos vacíos", "", ""],
    ["sin contraseña", "gerente@orsted.pe", ""],
    ["sin correo", "", "Clave123"],
    ["solo espacios en el correo", "   ", "Clave123"],
    ["campos ausentes", undefined, undefined],
  ])("%s -> pide completar y NO consulta a la base", async (_c, correo, clave) => {
    const r = await iniciarSesion(null, form(correo, clave));
    expect(r).toEqual({ error: "Ingresa tu correo y contraseña." });
    expect(signInWithPassword).not.toHaveBeenCalled();
  });
});

describe("Otros errores", () => {
  it("cuenta sin confirmar", async () => {
    signInWithPassword.mockResolvedValue({ error: { code: "email_not_confirmed", message: "x" } });
    const r = await iniciarSesion(null, form("a@b.pe", "x"));
    expect(r.error).toBe("La cuenta no está confirmada. Confírmala en Supabase.");
  });

  it("error inesperado del servicio muestra el motivo", async () => {
    signInWithPassword.mockResolvedValue({ error: { status: 500, code: "unexpected", message: "Servicio caído" } });
    const r = await iniciarSesion(null, form("a@b.pe", "x"));
    expect(r.error).toBe("No se pudo iniciar sesión: Servicio caído");
  });
});
