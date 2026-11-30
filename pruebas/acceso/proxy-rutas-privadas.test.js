// @vitest-environment node
// Protección de rutas: sin sesión solo se puede ver /login; con sesión, /login lleva al inicio.
import { beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";

let usuario;
vi.mock("@supabase/ssr", () => ({
  createServerClient: () => ({ auth: { getUser: async () => ({ data: { user: usuario } }) } }),
}));

import { updateSession } from "@/lib/supabase/proxy";

const ir = (ruta) => updateSession(new NextRequest(`http://localhost${ruta}`));
const destino = (r) => new URL(r.headers.get("location")).pathname;

beforeEach(() => { usuario = null; });

describe("sin sesión", () => {
  it.each(["/", "/gerente/tecnicos", "/agente/ordenes", "/tecnico/mis-ordenes", "/cliente/avisos", "/gerente/reportes/descargar"])(
    "%s -> redirige al login", async (ruta) => {
      const r = await ir(ruta);
      expect(r.status).toBe(307);
      expect(destino(r)).toBe("/login");
    });
  it("/login se puede ver", async () => {
    expect((await ir("/login")).headers.get("location")).toBeNull();
  });
});

describe("con sesión", () => {
  beforeEach(() => { usuario = { id: "u1" }; });
  it("/login redirige al inicio (que decide el panel según el rol)", async () => {
    expect(destino(await ir("/login"))).toBe("/");
  });
  it("las demás rutas pasan", async () => {
    expect((await ir("/gerente/tecnicos")).headers.get("location")).toBeNull();
  });
});
