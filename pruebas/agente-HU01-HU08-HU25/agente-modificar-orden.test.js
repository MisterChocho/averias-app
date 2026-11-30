// @vitest-environment node
// Agente · Modificar orden (HU25 en pantalla del agente) y guía de diagnóstico.
import { beforeEach, describe, expect, it, vi } from "vitest";
import { falso } from "../ayudas/supabaseFalso.js";

vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
vi.mock("@/lib/auth", () => ({ requireRol: vi.fn(async () => ({ user: { id: "u-1" } })) }));
vi.mock("@/lib/supabase/server", async () => {
  const m = await import("../ayudas/supabaseFalso.js");
  return { createClient: async () => m.clienteFalso };
});

import { afterEach } from "vitest";
import { cargarOrdenParaModificar, modificarOrden } from "@/app/agente/ordenes/modificar/actions";

beforeEach(() => {
  falso.reset();
  vi.spyOn(console, "error").mockImplementation(() => {});
});

beforeEach(() => {
  vi.useFakeTimers();
  vi.setSystemTime(new Date("2026-11-30T15:00:00Z"));
});
afterEach(() => vi.useRealTimers());

const actual = {
  id: "o1", codigo: "OR-000010", estado: "Pendiente", direccion_atencion: "Calle 1",
  telefono_contacto: "999888777", tecnico_id: null, fecha_visita: "2026-12-05", franja: "Mañana",
};

describe("cargarOrdenParaModificar", () => {
  it("sin id", async () => expect((await cargarOrdenParaModificar("")).error).toBe("No se indicó la orden."));
  it("orden inexistente", async () => {
    falso.tabla("ordenes", { data: null, error: null });
    expect((await cargarOrdenParaModificar("o1")).error).toBe("La orden no existe.");
  });
  it.each([["Pendiente", true], ["Asignada", true], ["En atención", false], ["Cerrada", false], ["Cancelada", false]])(
    "estado %s -> modificable: %s", async (estado, esperado) => {
      falso.tabla("ordenes", { data: { ...actual, estado, averia: { codigo: "AV-1" } }, error: null });
      expect((await cargarOrdenParaModificar("o1")).modificable).toBe(esperado);
    });
  it("indica si ya tiene técnico", async () => {
    falso.tabla("ordenes", { data: { ...actual, tecnico_id: "t1" }, error: null });
    expect((await cargarOrdenParaModificar("o1")).orden.conTecnico).toBe(true);
  });
});

describe("modificarOrden", () => {
  beforeEach(() => falso.tabla("ordenes", { data: actual, error: null }));

  it("sin orden", async () => expect((await modificarOrden({ direccion: "x" })).error).toBe("No se indicó la orden."));
  it("dirección obligatoria", async () => {
    expect((await modificarOrden({ ordenId: "o1", direccion: " " })).error).toBe("La dirección de atención es obligatoria.");
  });
  it("orden que no se puede leer", async () => {
    falso.tabla("ordenes", { data: null, error: { code: "X", message: "m" } });
    expect((await modificarOrden({ ordenId: "o1", direccion: "x", telefono: "999888777" })).error).toBe("No se pudo leer la orden.");
  });
  it.each(["En atención", "Cerrada", "Cancelada"])("no deja modificar una orden %s", async (estado) => {
    falso.tabla("ordenes", { data: { ...actual, estado }, error: null });
    const r = await modificarOrden({ ordenId: "o1", direccion: "Nueva 1", telefono: "999888777" });
    expect(r.error).toBe("Esta orden ya no puede modificarse");
    expect(falso.llamadasA("modificar_orden")).toHaveLength(0);
  });
  it("teléfono nuevo inválido", async () => {
    const r = await modificarOrden({ ordenId: "o1", direccion: "Calle 1", telefono: "123" });
    expect(r.error).toBe("El teléfono debe tener 9 dígitos y empezar con 9.");
  });
  it("fecha nueva en el pasado", async () => {
    const r = await modificarOrden({ ordenId: "o1", direccion: "Calle 1", telefono: "999888777", fechaVisita: "2026-11-01", franja: "Tarde" });
    expect(r.error).toBe("La fecha de visita no puede ser anterior a hoy.");
  });
  it("fecha sin franja", async () => {
    const r = await modificarOrden({ ordenId: "o1", direccion: "Calle 1", telefono: "999888777", fechaVisita: "2026-12-10", franja: "" });
    expect(r.error).toBe("Elige la fecha y la franja de la visita.");
  });
  it("sin cambios no llama a la base", async () => {
    const r = await modificarOrden({ ordenId: "o1", direccion: "Calle 1", telefono: "999888777" });
    expect(r).toMatchObject({ ok: true, mensaje: "No hay cambios para guardar." });
    expect(falso.llamadasA("modificar_orden")).toHaveLength(0);
  });
  it("guarda los cambios", async () => {
    falso.rpc("modificar_orden", { data: "OR-000010", error: null });
    const r = await modificarOrden({ ordenId: "o1", direccion: "Calle 99", telefono: "999 888 777", fechaVisita: "2026-12-10", franja: "Tarde" });
    expect(r).toEqual({ ok: true, codigo: "OR-000010", mensaje: "Orden OR-000010 modificada correctamente." });
    expect(falso.llamadasA("modificar_orden")[0].args).toMatchObject({ p_direccion: "Calle 99", p_actualizar_cita: true, p_franja: "Tarde" });
  });
  it("cambiar solo la dirección no toca la cita", async () => {
    falso.rpc("modificar_orden", { data: "OR-000010", error: null });
    await modificarOrden({ ordenId: "o1", direccion: "Otra", telefono: "999888777" });
    expect(falso.llamadasA("modificar_orden")[0].args).toMatchObject({ p_actualizar_cita: false, p_fecha_visita: null });
  });
  it("error con mensaje de negocio y error genérico", async () => {
    falso.rpc("modificar_orden", { data: null, error: { code: "P0001", message: "La orden ya fue cerrada" } });
    expect((await modificarOrden({ ordenId: "o1", direccion: "Otra", telefono: "999888777" })).error).toBe("La orden ya fue cerrada");
    falso.rpc("modificar_orden", { data: null, error: { code: "XX", message: "x" } });
    expect((await modificarOrden({ ordenId: "o1", direccion: "Otra", telefono: "999888777" })).error).toMatch(/conserva sus datos/);
  });
});
