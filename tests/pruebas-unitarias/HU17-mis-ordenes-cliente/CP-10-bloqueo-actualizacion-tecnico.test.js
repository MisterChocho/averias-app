import { readFileSync } from "node:fs";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { autoasignarOrden } from "@/app/tecnico/disponibles/actions";
import { ID_CANCELADA } from "./fixtures/ordenes";

const dependencias = vi.hoisted(() => ({
  createClient: vi.fn(),
  requireRol: vi.fn(async () => ({ perfil: { rol: "tecnico" } })),
  revalidatePath: vi.fn(),
  refresh: vi.fn(),
}));
vi.mock("@/lib/supabase/server", () => ({ createClient: dependencias.createClient }));
vi.mock("@/lib/auth", () => ({ requireRol: dependencias.requireRol }));
vi.mock("next/cache", () => ({ revalidatePath: dependencias.revalidatePath }));
vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh: dependencias.refresh }) }));
vi.mock("next/link", () => ({ default: ({ children }) => children }));

describe("HU17 Mis órdenes del cliente", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("CP-10: la función SQL rechaza autoasignar la orden Cancelada", async () => {
    const rpc = vi.fn().mockResolvedValue({
      data: null,
      error: {
        code: "P0001",
        message: "Esta orden ya no está disponible.",
      },
    });
    dependencias.createClient.mockResolvedValue({ rpc });

    const resultado = await autoasignarOrden(ID_CANCELADA);

    expect(rpc).toHaveBeenCalledWith("autoasignar_orden", {
      p_orden_id: ID_CANCELADA,
    });
    expect(resultado).toMatchObject({
      ok: false,
      error: "Esta orden ya no está disponible.",
      recargar: true,
    });
    expect(dependencias.revalidatePath).not.toHaveBeenCalled();
  });

  it("CP-10: la política del técnico no permite actualizar órdenes Canceladas", () => {
    const sql = readFileSync("supabase/10_funciones_autoasignacion.sql", "utf8");
    const inicio = sql.indexOf("create policy ordenes_tecnico_editar");
    const fin = sql.indexOf("with check", inicio);
    const politica = sql.slice(inicio, fin);

    expect(inicio).toBeGreaterThanOrEqual(0);
    expect(fin).toBeGreaterThan(inicio);
    expect(politica).toContain("estado in ('Pendiente', 'Asignada', 'En atención')");
    expect(politica).not.toContain("Cancelada");
  });
});
