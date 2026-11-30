// @vitest-environment node
// Agente · Órdenes de servicio: generar, cancelar y consultar datos previos a la orden.
import { beforeEach, describe, expect, it, vi } from "vitest";
import { falso } from "../ayudas/supabaseFalso.js";

vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
vi.mock("@/lib/auth", () => ({ requireRol: vi.fn(async () => ({ user: { id: "u-1" } })) }));
vi.mock("@/lib/supabase/server", async () => {
  const m = await import("../ayudas/supabaseFalso.js");
  return { createClient: async () => m.clienteFalso };
});

import { afterEach } from "vitest";
import { cancelarOrden, obtenerDatosParaOrden, registrarOrden } from "@/app/agente/ordenes/actions";
import { listarAveriasSinOrden, listarOrdenes } from "@/app/agente/ordenes/datos";

beforeEach(() => {
  falso.reset();
  vi.spyOn(console, "error").mockImplementation(() => {});
});

beforeEach(() => {
  vi.useFakeTimers();
  vi.setSystemTime(new Date("2026-11-30T15:00:00Z"));
});
afterEach(() => vi.useRealTimers());

const valida = { averiaId: "a1", direccion: "Av. Larco 123", telefono: "987 654 321", horario: " Tarde ", fechaVisita: "2026-12-02", franja: "Tarde" };

describe("registrarOrden · validaciones", () => {
  it.each([
    ["sin avería", { averiaId: "" }, "Selecciona una avería."],
    ["sin dirección", { direccion: "  " }, "La dirección de atención es obligatoria."],
    ["teléfono corto", { telefono: "98765" }, "El teléfono debe tener 9 dígitos y empezar con 9."],
    ["teléfono que no empieza con 9", { telefono: "887654321" }, "El teléfono debe tener 9 dígitos y empezar con 9."],
    ["teléfono con letras", { telefono: "9876abc21" }, "El teléfono debe tener 9 dígitos y empezar con 9."],
    ["fecha sin franja", { franja: "" }, "Elige la fecha y la franja de la visita."],
    ["franja sin fecha", { fechaVisita: "" }, "Elige la fecha y la franja de la visita."],
    ["franja inexistente", { franja: "Noche" }, "La franja debe ser Mañana o Tarde."],
    ["fecha pasada", { fechaVisita: "2026-11-29" }, "La fecha de visita no puede ser anterior a hoy."],
  ])("rechaza: %s", async (_c, cambio, mensaje) => {
    const r = await registrarOrden({ ...valida, ...cambio });
    expect(r.ok).toBe(false);
    expect(r.error).toBe(mensaje);
    expect(falso.llamadasA("registrar_orden")).toHaveLength(0);
  });
});

describe("registrarOrden · registro", () => {
  it("registra la orden y limpia espacios del teléfono", async () => {
    falso.rpc("registrar_orden", { data: "OR-000030", error: null });
    const r = await registrarOrden(valida);
    expect(r).toEqual({ ok: true, codigo: "OR-000030", mensaje: "Orden OR-000030 registrada correctamente." });
    expect(falso.llamadasA("registrar_orden")[0].args).toMatchObject({
      p_telefono: "987654321", p_horario: "Tarde", p_fecha_visita: "2026-12-02", p_franja: "Tarde",
    });
  });
  it("se puede registrar sin cita de visita", async () => {
    falso.rpc("registrar_orden", { data: "OR-000031", error: null });
    const r = await registrarOrden({ ...valida, fechaVisita: "", franja: "", horario: "" });
    expect(r.ok).toBe(true);
    expect(falso.llamadasA("registrar_orden")[0].args).toMatchObject({ p_fecha_visita: null, p_franja: null, p_horario: null });
  });
  it.each([
    [{ code: "23505", message: "dup" }, "Esta avería ya tiene una orden activa."],
    [{ code: "42501", message: "rls" }, "No tienes permiso para realizar esta acción."],
    [{ code: "P0001", message: "Zona sin cobertura" }, "Zona sin cobertura"],
    [{ code: "XX", message: "x" }, "No se pudo registrar la orden."],
  ])("error %o", async (error, mensaje) => {
    falso.rpc("registrar_orden", { data: null, error });
    expect((await registrarOrden(valida)).error).toBe(mensaje);
  });
});

describe("cancelarOrden", () => {
  it("sin orden", async () => {
    expect((await cancelarOrden({ motivo: "x" })).error).toBe("No se indicó la orden.");
  });
  it("el motivo es obligatorio", async () => {
    const r = await cancelarOrden({ ordenId: "o1", motivo: "   " });
    expect(r.error).toBe("El motivo de la cancelación es obligatorio.");
    expect(falso.llamadasA("cancelar_orden")).toHaveLength(0);
  });
  it("cancela con motivo", async () => {
    falso.rpc("cancelar_orden", { data: "OR-000018", error: null });
    const r = await cancelarOrden({ ordenId: "o1", motivo: " Cliente desistió " });
    expect(r).toEqual({ ok: true, codigo: "OR-000018", mensaje: "Orden OR-000018 cancelada correctamente." });
    expect(falso.llamadasA("cancelar_orden")[0].args).toEqual({ p_orden_id: "o1", p_motivo: "Cliente desistió" });
  });
  it("si falla, la orden conserva su estado", async () => {
    falso.rpc("cancelar_orden", { data: null, error: { code: "XX", message: "x" } });
    expect((await cancelarOrden({ ordenId: "o1", motivo: "m" })).error).toMatch(/conserva su estado anterior/);
  });
  it("muestra la regla de negocio (orden ya cerrada)", async () => {
    falso.rpc("cancelar_orden", { data: null, error: { code: "P0001", message: "No se puede cancelar una orden cerrada" } });
    expect((await cancelarOrden({ ordenId: "o1", motivo: "m" })).error).toBe("No se puede cancelar una orden cerrada");
  });
});

describe("obtenerDatosParaOrden", () => {
  const averia = (estado, ordenes = []) => ({
    id: "a1", codigo: "AV-1", descripcion: "Sin internet", estado, tipo: { nombre: "Fibra" },
    cliente: { id: "c1", nombre_completo: "Ana", direccion: "Calle 1", telefono: "999888777" }, ordenes,
  });
  it("sin avería indicada", async () => {
    expect((await obtenerDatosParaOrden("")).error).toBe("No se indicó la avería.");
  });
  it("avería inexistente", async () => {
    falso.tabla("averias", { data: null, error: null });
    expect((await obtenerDatosParaOrden("a1")).error).toBe("La avería no existe.");
  });
  it("avería «No resuelta» sin orden activa: se puede generar y se precargan los datos del cliente", async () => {
    falso.tabla("averias", { data: averia("No resuelta", [{ codigo: "OR-1", estado: "Cancelada" }]), error: null });
    const r = await obtenerDatosParaOrden("a1");
    expect(r.puedeGenerar).toBe(true);
    expect(r.motivoBloqueo).toBeNull();
    expect(r.valoresIniciales).toMatchObject({ direccion: "Calle 1", telefono: "999888777" });
  });
  it("avería con orden activa: bloqueada", async () => {
    falso.tabla("averias", { data: averia("No resuelta", [{ codigo: "OR-9", estado: "Asignada" }]), error: null });
    const r = await obtenerDatosParaOrden("a1");
    expect(r.puedeGenerar).toBe(false);
    expect(r.motivoBloqueo).toBe("Esta avería ya tiene una orden activa (OR-9).");
  });
  it("avería que no está «No resuelta»: bloqueada", async () => {
    falso.tabla("averias", { data: averia("Reportada"), error: null });
    const r = await obtenerDatosParaOrden("a1");
    expect(r.puedeGenerar).toBe(false);
    expect(r.motivoBloqueo).toContain("Solo se generan órdenes desde averías");
  });
});

describe("listados de órdenes", () => {
  it("listarOrdenes", async () => {
    falso.tabla("ordenes", { data: [{ id: 1 }], error: null });
    expect(await listarOrdenes()).toEqual({ ok: true, ordenes: [{ id: 1 }] });
  });
  it("listarOrdenes con error", async () => {
    falso.tabla("ordenes", { data: null, error: { code: "X", message: "m" } });
    expect(await listarOrdenes()).toEqual({ ok: false, error: "No se pudo cargar la lista de órdenes.", ordenes: [] });
  });
  it("averías sin orden: excluye las que ya tienen orden activa", async () => {
    falso.tabla("averias", {
      data: [
        { id: 1, ordenes: [] },
        { id: 2, ordenes: [{ estado: "Asignada" }] },
        { id: 3, ordenes: [{ estado: "Cancelada" }] },
      ],
      error: null,
    });
    const r = await listarAveriasSinOrden();
    expect(r.averias.map((a) => a.id)).toEqual([1, 3]);
  });
  it("averías sin orden con error", async () => {
    falso.tabla("averias", { data: null, error: { code: "X", message: "m" } });
    expect((await listarAveriasSinOrden()).ok).toBe(false);
  });
});
