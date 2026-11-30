// @vitest-environment node
// Cliente · Reportar avería (HU16), mis órdenes y cancelar (HU17), cita (HU18), calificar (HU19).
import { beforeEach, describe, expect, it, vi } from "vitest";
import { falso } from "../ayudas/supabaseFalso.js";

vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
vi.mock("@/lib/auth", () => ({ requireRol: vi.fn(async () => ({ user: { id: "u-1" } })) }));
vi.mock("@/lib/supabase/server", async () => {
  const m = await import("../ayudas/supabaseFalso.js");
  return { createClient: async () => m.clienteFalso };
});

import { cargarTiposAveria, registrarAveriaCliente } from "@/app/cliente/reportar/actions";
import { calificarOrden, cancelarOrdenCliente, listarMisOrdenes } from "@/app/cliente/mis-ordenes/actions";
import { cargarCita } from "@/app/cliente/mis-ordenes/id/actions";
import { calificarServicio, listarCalificaciones } from "@/app/cliente/calificaciones/actions";

beforeEach(() => {
  falso.reset();
  vi.spyOn(console, "error").mockImplementation(() => {});
});

const ID = "bb1d25bf-13da-4cb0-ab1f-3c68f0bef5cd";

describe("HU16 · reportar avería", () => {
  it("lista tipos", async () => {
    falso.tabla("tipos_averia", { data: [{ id: 1 }], error: null });
    expect(await cargarTiposAveria()).toEqual({ ok: true, tipos: [{ id: 1 }] });
  });
  it("error al cargar tipos", async () => {
    falso.tabla("tipos_averia", { data: null, error: { code: "X", message: "m" } });
    expect(await cargarTiposAveria()).toMatchObject({ ok: false, reintentar: true });
  });
  it.each([
    ["sin tipo", { descripcion: "algo" }, "Elige el tipo de avería."],
    ["tipo negativo", { tipoId: -1, descripcion: "algo" }, "Elige el tipo de avería."],
    ["tipo decimal", { tipoId: 1.5, descripcion: "algo" }, "Elige el tipo de avería."],
    ["sin descripción", { tipoId: 1, descripcion: "  " }, "Describe la avería."],
  ])("rechaza: %s", async (_c, datos, msg) => {
    expect((await registrarAveriaCliente(datos)).error).toBe(msg);
    expect(falso.llamadas).toHaveLength(0);
  });
  it("registra la avería", async () => {
    falso.rpc("registrar_averia_cliente", { data: { id: "a1", codigo: "AV-5", estado: "Reportada" }, error: null });
    const r = await registrarAveriaCliente({ tipoId: "2", descripcion: " Sin internet " });
    expect(r).toMatchObject({ ok: true, codigo: "AV-5", estado: "Reportada" });
    expect(falso.llamadasA("registrar_averia_cliente")[0].args).toEqual({ p_tipo_id: 2, p_descripcion: "Sin internet" });
  });
  it("mensaje de negocio vs genérico", async () => {
    falso.rpc("registrar_averia_cliente", { data: null, error: { code: "P0001", message: "Ya tienes una avería abierta de este tipo" } });
    expect((await registrarAveriaCliente({ tipoId: 1, descripcion: "x" })).error).toBe("Ya tienes una avería abierta de este tipo");
    falso.rpc("registrar_averia_cliente", { data: null, error: { code: "XX", message: "x" } });
    expect((await registrarAveriaCliente({ tipoId: 1, descripcion: "x" })).error).toBe("No se pudo registrar la avería. Intenta nuevamente.");
  });
});

describe("HU17 · mis órdenes", () => {
  it("lista con código y tipo de avería aplanados", async () => {
    falso.tabla("ordenes", { data: [{ id: "o1", codigo: "OR-1", averias: { codigo: "AV-1", tipos_averia: { nombre: "Fibra" } } }], error: null });
    const r = await listarMisOrdenes();
    expect(r.ordenes[0].averia).toEqual({ codigo: "AV-1", tipo: "Fibra" });
  });
  it("acepta relaciones en forma de lista", async () => {
    falso.tabla("ordenes", { data: [{ id: "o1", averias: [{ codigo: "AV-2", tipos_averia: [{ nombre: "Cable" }] }] }], error: null });
    expect((await listarMisOrdenes()).ordenes[0].averia).toEqual({ codigo: "AV-2", tipo: "Cable" });
  });
  it("error de consulta", async () => {
    falso.tabla("ordenes", { data: null, error: { code: "X", message: "m" } });
    expect(await listarMisOrdenes()).toMatchObject({ ok: false, reintentar: true });
  });
});

describe("HU17 · cancelar mi orden", () => {
  it("el motivo es obligatorio", async () => {
    expect((await cancelarOrdenCliente({ ordenId: ID, motivo: " " })).error).toBe("Escribe el motivo de la cancelación.");
  });
  it("orden con identificador inválido", async () => {
    expect((await cancelarOrdenCliente({ ordenId: "123", motivo: "x" })).error).toBe("La orden no existe.");
  });
  it("cancela", async () => {
    falso.rpc("cancelar_orden_cliente", { data: "OR-000020", error: null });
    expect(await cancelarOrdenCliente({ ordenId: ID, motivo: " ya no lo necesito " })).toEqual({ ok: true, codigo: "OR-000020", mensaje: "Se canceló la orden OR-000020." });
    expect(falso.llamadasA("cancelar_orden_cliente")[0].args.p_motivo).toBe("ya no lo necesito");
  });
  it("regla de negocio (por ejemplo, técnico ya en camino)", async () => {
    falso.rpc("cancelar_orden_cliente", { data: null, error: { code: "P0001", message: "La orden ya está en atención" } });
    expect((await cancelarOrdenCliente({ ordenId: ID, motivo: "x" })).error).toBe("La orden ya está en atención");
  });
  it("error genérico", async () => {
    falso.rpc("cancelar_orden_cliente", { data: null, error: { code: "XX", message: "x" } });
    expect((await cancelarOrdenCliente({ ordenId: ID, motivo: "x" })).error).toBe("No se pudo cancelar la orden. Intenta nuevamente.");
  });
});

describe("calificarOrden (versión desde mis órdenes)", () => {
  it.each([0, 6, "x", undefined])("puntaje %s inválido", async (p) => {
    expect((await calificarOrden({ ordenId: ID, puntaje: p })).errores.puntaje).toBe("Elige de 1 a 5 estrellas");
  });
  it("califica", async () => {
    falso.tabla("calificaciones", { data: null, error: null });
    expect(await calificarOrden({ ordenId: ID, puntaje: 5, comentario: " Excelente " })).toEqual({ ok: true });
  });
  it("ya calificada", async () => {
    falso.tabla("calificaciones", { data: null, error: { code: "23505", message: "dup" } });
    expect((await calificarOrden({ ordenId: ID, puntaje: 4 })).error).toBe("Ya calificaste esta orden.");
  });
});

describe("HU18 · cita de la visita", () => {
  it("id inválido", async () => expect((await cargarCita("x")).error).toBe("La orden no existe."));
  it("orden inexistente", async () => {
    falso.tabla("ordenes", { data: null, error: null });
    expect((await cargarCita(ID)).error).toBe("La orden no existe.");
  });
  it("devuelve la cita", async () => {
    falso.tabla("ordenes", { data: { id: ID, codigo: "OR-1", estado: "Asignada", fecha_visita: "2026-12-03", franja: "Tarde" }, error: null });
    expect((await cargarCita(ID)).orden).toEqual({ id: ID, codigo: "OR-1", estado: "Asignada", fecha_visita: "2026-12-03", franja: "Tarde" });
  });
  it("orden sin cita programada", async () => {
    falso.tabla("ordenes", { data: { id: ID, codigo: "OR-1", estado: "Pendiente" }, error: null });
    expect((await cargarCita(ID)).orden).toMatchObject({ fecha_visita: null, franja: null });
  });
  it("error de consulta permite reintentar", async () => {
    falso.tabla("ordenes", { data: null, error: { code: "X", message: "m" } });
    expect(await cargarCita(ID)).toMatchObject({ ok: false, reintentar: true });
  });
});

describe("HU19 · calificaciones", () => {
  it("separa pendientes de calificadas", async () => {
    falso.tabla("ordenes", { data: [
      { id: "o1", codigo: "OR-1", estado: "Cerrada", averias: { codigo: "AV-1", tipos_averia: { nombre: "Fibra" } }, calificaciones: [] },
      { id: "o2", codigo: "OR-2", estado: "Cerrada", averias: { codigo: "AV-2", tipos_averia: { nombre: "Cable" } }, calificaciones: [{ puntaje: 5, comentario: "Genial", fecha: "f" }] },
    ], error: null });
    const r = await listarCalificaciones();
    expect(r.pendientes.map((o) => o.codigo)).toEqual(["OR-1"]);
    expect(r.calificadas[0]).toMatchObject({ codigo: "OR-2", puntaje: 5, comentario: "Genial" });
  });
  it("error de consulta", async () => {
    falso.tabla("ordenes", { data: null, error: { code: "X", message: "m" } });
    expect(await listarCalificaciones()).toMatchObject({ ok: false, reintentar: true });
  });
  it("orden inválida", async () => {
    expect((await calificarServicio({ ordenId: "x", puntaje: 5 })).error).toBe("La orden no existe.");
  });
  it.each([[0], [6], [3.5], ["abc"], [null]])("puntaje %s inválido", async (p) => {
    expect((await calificarServicio({ ordenId: ID, puntaje: p })).error).toBe("Elige un puntaje del 1 al 5.");
  });
  it("comentario de más de 500 caracteres", async () => {
    expect((await calificarServicio({ ordenId: ID, puntaje: 5, comentario: "a".repeat(501) })).error).toBe("El comentario no puede pasar de 500 caracteres.");
  });
  it("comentario que no es texto", async () => {
    expect((await calificarServicio({ ordenId: ID, puntaje: 5, comentario: 123 })).error).toBe("El comentario no es válido.");
  });
  it("califica con y sin comentario", async () => {
    falso.rpc("calificar_servicio", { data: null, error: null });
    expect(await calificarServicio({ ordenId: ID, puntaje: "5" })).toEqual({ ok: true, mensaje: "Gracias por calificar." });
    expect(falso.llamadasA("calificar_servicio")[0].args).toMatchObject({ p_puntaje: 5, p_comentario: null });
  });
  it("errores: negocio, duplicado y genérico", async () => {
    falso.rpc("calificar_servicio", { data: null, error: { code: "P0001", message: "La orden aún no está cerrada" } });
    expect((await calificarServicio({ ordenId: ID, puntaje: 5 })).error).toBe("La orden aún no está cerrada");
    falso.rpc("calificar_servicio", { data: null, error: { code: "23505", message: "dup" } });
    expect((await calificarServicio({ ordenId: ID, puntaje: 5 })).error).toBe("Ya calificaste este servicio.");
    falso.rpc("calificar_servicio", { data: null, error: { code: "XX", message: "x" } });
    expect((await calificarServicio({ ordenId: ID, puntaje: 5 })).error).toBe("No se pudo guardar tu calificación. Intenta nuevamente.");
  });
});
