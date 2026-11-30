// @vitest-environment node
// PRUEBA DE REGRESIÓN · Bug: «Tu cuenta de técnico no está activa» aparecía SIEMPRE al
// registrar una atención, aunque el técnico estuviera Activo (se leía mal el resultado de tecnicoActual).
// Esta prueba falla con la versión con el bug y pasa con la corrección; evita que reaparezca.
import { beforeEach, describe, expect, it, vi } from "vitest";

let tecnicoDB, ordenDB;
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
vi.mock("@/lib/auth", () => ({ requireRol: vi.fn(async () => ({ user: { id: "user-1" } })) }));
vi.mock("@/lib/supabase/server", () => ({
  createClient: vi.fn(async () => ({
    from: (tabla) => {
      const cadena = {
        select: () => cadena,
        eq: () => cadena,
        maybeSingle: async () => ({ data: tabla === "tecnicos" ? tecnicoDB : ordenDB, error: null }),
      };
      return cadena;
    },
  })),
}));

import { cargarOrdenParaAtencion } from "@/app/tecnico/mis-ordenes/actions";

const ordenBase = {
  id: "o-1", codigo: "OR-000014", estado: "Asignada", tecnico_id: "t-1",
  direccion_atencion: "Av. Larco 123", telefono_contacto: "999111222", horario_preferido: "Tarde",
  averia: { codigo: "AV-014", descripcion: "Sin internet", tipo: { nombre: "Fibra" }, cliente: { nombre_completo: "Ana Pérez" } },
  atenciones: [],
};

beforeEach(() => {
  tecnicoDB = { id: "t-1", nombre_completo: "Luis Soto", estado: "Activo" };
  ordenDB = { ...ordenBase };
});

describe("cargarOrdenParaAtencion", () => {
  it("REGRESIÓN: un técnico Activo con su orden asignada PUEDE registrar atención", async () => {
    const r = await cargarOrdenParaAtencion("o-1");
    expect(r.ok).toBe(true);
    expect(r.orden).toMatchObject({ codigo: "OR-000014", cliente: "Ana Pérez", tipo: "Fibra" });
  });

  it("un técnico Inactivo no puede registrar atención", async () => {
    tecnicoDB = { ...tecnicoDB, estado: "Inactivo" };
    expect(await cargarOrdenParaAtencion("o-1")).toEqual({ ok: false, error: "Tu cuenta de técnico no está activa." });
  });

  it("un usuario que no es técnico registrado no puede registrar atención", async () => {
    tecnicoDB = null;
    expect((await cargarOrdenParaAtencion("o-1")).error).toBe("Tu cuenta de técnico no está activa.");
  });

  it("no puede atender una orden asignada a otro técnico", async () => {
    ordenDB = { ...ordenBase, tecnico_id: "t-99" };
    expect((await cargarOrdenParaAtencion("o-1")).error).toBe(
      "Solo puedes registrar la atención de órdenes asignadas a ti."
    );
  });

  it("no puede registrar atención en una orden ya cerrada", async () => {
    ordenDB = { ...ordenBase, estado: "Cerrada" };
    expect((await cargarOrdenParaAtencion("o-1")).error).toBe(
      "Esta orden está «Cerrada» y ya no admite registrar atención."
    );
  });

  it("orden inexistente", async () => {
    ordenDB = null;
    expect((await cargarOrdenParaAtencion("o-x")).error).toBe("La orden no existe.");
  });

  it("sin identificador de orden", async () => {
    expect((await cargarOrdenParaAtencion("")).error).toBe("No se indicó la orden.");
  });
});
