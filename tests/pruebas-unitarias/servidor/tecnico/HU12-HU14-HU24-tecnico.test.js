// Técnico · Órdenes disponibles (autoasignarse), mis órdenes (HU12), registrar atención (HU13) y cerrar orden con evidencias.
import { beforeEach, describe, expect, it, vi } from "vitest";
import { falso } from "../_ayudas/supabaseFalso.js";

vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
vi.mock("@/lib/auth", () => ({ requireRol: vi.fn(async () => ({ user: { id: "u-1" } })) }));
vi.mock("@/lib/supabase/server", async () => {
  const m = await import("../_ayudas/supabaseFalso.js");
  return { createClient: async () => m.clienteFalso };
});

import { listarOrdenesDisponibles, autoasignarOrden } from "@/app/tecnico/disponibles/actions";
import { listarMisOrdenes, registrarAtencion, cargarOrdenParaCierre, cerrarOrden } from "@/app/tecnico/mis-ordenes/actions";
import * as cierre from "@/app/tecnico/mis-ordenes/cerrar/actions";

beforeEach(() => {
  falso.reset();
  vi.spyOn(console, "error").mockImplementation(() => {});
});

const ID = "bb1d25bf-13da-4cb0-ab1f-3c68f0bef5cd";
const GENERICO = "No se pudo completar la operación. Intenta nuevamente.";
const tecnicoActivo = { data: { id: "t1", nombre_completo: "Luis", estado: "Activo" }, error: null };

describe("Órdenes disponibles (autoasignación)", () => {
  it("lista con los datos del técnico y su cupo", async () => {
    falso.rpc("listar_ordenes_disponibles", { data: { tecnico: { nombre_completo: "Luis", max_ordenes: 5, ordenes_activas: 2, puede_autoasignarse: true }, ordenes: [{ id: "o1", codigo: "OR-1", direccion_atencion: "Calle 1", zona: "Centro" }] }, error: null });
    const r = await listarOrdenesDisponibles();
    expect(r.tecnico).toEqual({ nombre: "Luis", maxOrdenes: 5, ordenesActivas: 2, puedeAutoasignarse: true });
    expect(r.ordenes[0]).toMatchObject({ codigo: "OR-1", direccion: "Calle 1", zona: "Centro" });
  });
  it("sin órdenes disponibles", async () => {
    falso.rpc("listar_ordenes_disponibles", { data: { tecnico: {}, ordenes: null }, error: null });
    expect((await listarOrdenesDisponibles()).ordenes).toEqual([]);
  });
  it("error de negocio no permite reintentar; error técnico sí", async () => {
    falso.rpc("listar_ordenes_disponibles", { data: null, error: { code: "P0001", message: "Tu cuenta está inactiva" } });
    expect(await listarOrdenesDisponibles()).toEqual({ ok: false, error: "Tu cuenta está inactiva", reintentar: false });
    falso.rpc("listar_ordenes_disponibles", { data: null, error: { code: "XX", message: "x" } });
    expect((await listarOrdenesDisponibles()).reintentar).toBe(true);
  });
  it("autoasignar con id inválido", async () => {
    expect((await autoasignarOrden("x")).error).toBe("La orden no existe.");
  });
  it("autoasignar correctamente", async () => {
    falso.rpc("autoasignar_orden", { data: { codigo: "OR-7", ordenes_activas: 3, max_ordenes: 5 }, error: null });
    const r = await autoasignarOrden(ID);
    expect(r).toMatchObject({ ok: true, codigo: "OR-7", ordenesActivas: 3, maximo: 5 });
    expect(r.mensaje).toContain("OR-7");
  });
  it("si otro técnico ya la tomó, pide recargar la lista", async () => {
    falso.rpc("autoasignar_orden", { data: null, error: { code: "P0001", message: "La orden ya no está disponible" } });
    expect(await autoasignarOrden(ID)).toMatchObject({ ok: false, recargar: true });
  });
  it("límite de órdenes alcanzado: mensaje claro, sin recargar", async () => {
    falso.rpc("autoasignar_orden", { data: null, error: { code: "P0001", message: "Alcanzaste el máximo de órdenes" } });
    expect(await autoasignarOrden(ID)).toMatchObject({ error: "Alcanzaste el máximo de órdenes", recargar: false });
  });
});

describe("HU12 · mis órdenes", () => {
  it("lista las órdenes del técnico activo", async () => {
    falso.tabla("tecnicos", tecnicoActivo);
    falso.tabla("ordenes", { data: [{ id: "o1", codigo: "OR-1" }], error: null });
    const r = await listarMisOrdenes();
    expect(r).toMatchObject({ ok: true, tecnico: "Luis", ordenes: [{ id: "o1", codigo: "OR-1" }] });
  });
  it("solo pide órdenes Asignada o En atención del propio técnico", async () => {
    falso.tabla("tecnicos", tecnicoActivo);
    falso.tabla("ordenes", { data: [], error: null });
    await listarMisOrdenes();
    const pasos = falso.llamadasA("ordenes")[0].pasos;
    expect(pasos).toContainEqual(["eq", ["tecnico_id", "t1"]]);
    expect(pasos).toContainEqual(["in", ["estado", ["Asignada", "En atención"]]]);
  });
  it("usuario que no es técnico", async () => {
    falso.tabla("tecnicos", { data: null, error: null });
    expect((await listarMisOrdenes()).error).toMatch(/no está registrado como técnico/);
  });
  it("técnico inactivo", async () => {
    falso.tabla("tecnicos", { data: { id: "t1", estado: "Inactivo" }, error: null });
    expect((await listarMisOrdenes()).error).toMatch(/inactiva/);
  });
  it("error de consulta", async () => {
    falso.tabla("tecnicos", tecnicoActivo);
    falso.tabla("ordenes", { data: null, error: { code: "X", message: "m" } });
    expect((await listarMisOrdenes()).error).toBe("No se pudieron cargar tus órdenes. Intenta nuevamente.");
  });
});

describe("HU13 · registrar atención", () => {
  it("diagnóstico y solución son obligatorios", async () => {
    const r = await registrarAtencion({ ordenId: ID, diagnostico: " ", solucion: "" });
    expect(r.errores).toEqual({ diagnostico: "El diagnóstico es obligatorio.", solucion: "La solución aplicada es obligatoria." });
    expect(falso.llamadas).toHaveLength(0);
  });
  it("orden inválida o ausente", async () => {
    expect((await registrarAtencion({ diagnostico: "a", solucion: "b" })).error).toBe("No se indicó la orden.");
    expect((await registrarAtencion({ ordenId: "x", diagnostico: "a", solucion: "b" })).error).toBe("La orden no existe.");
  });
  it("registra la atención", async () => {
    falso.rpc("registrar_atencion", { data: { codigo: "OR-1", estado: "En atención" }, error: null });
    const r = await registrarAtencion({ ordenId: ID, diagnostico: " Cable roto ", solucion: " Cambio de cable " });
    expect(r).toMatchObject({ ok: true, codigo: "OR-1", estado: "En atención" });
    expect(falso.llamadasA("registrar_atencion")[0].args).toMatchObject({ p_diagnostico: "Cable roto", p_solucion: "Cambio de cable" });
  });
  it("errores: negocio y genérico", async () => {
    falso.rpc("registrar_atencion", { data: null, error: { code: "P0001", message: "La orden no está asignada a ti" } });
    expect((await registrarAtencion({ ordenId: ID, diagnostico: "a", solucion: "b" })).error).toBe("La orden no está asignada a ti");
    falso.rpc("registrar_atencion", { data: null, error: { code: "XX", message: "x" } });
    expect((await registrarAtencion({ ordenId: ID, diagnostico: "a", solucion: "b" })).error).toBe(GENERICO);
  });
});

describe("HU14 · cerrar orden con fotografías (pantalla de cierre)", () => {
  const orden = (extra = {}) => ({ data: { id: ID, codigo: "OR-1", estado: "En atención", tecnico_id: "t1", atenciones: [{ diagnostico: "d", solucion: "s", fecha: "2026-11-01" }], ...extra }, error: null });
  const foto = (nombre = "a.jpg", tipo = "image/jpeg", bytes = 10) => new File([new Uint8Array(bytes)], nombre, { type: tipo });
  const formulario = (archivos, id = ID) => { const f = new FormData(); f.set("ordenId", id); archivos.forEach((a) => f.append("evidencias", a)); return f; };

  it("carga la orden lista para cierre", async () => {
    falso.tabla("tecnicos", tecnicoActivo);
    falso.tabla("ordenes", orden());
    expect((await cargarOrdenParaCierre(ID)).ok).toBe(true);
  });
  it.each([
    ["orden de otro técnico", orden({ tecnico_id: "t9" }), "Solo puedes cerrar órdenes asignadas a ti."],
    ["orden ya cerrada", orden({ estado: "Cerrada" }), "Esta orden ya está «Cerrada» y no se puede cerrar."],
    ["orden cancelada", orden({ estado: "Cancelada" }), "Esta orden ya está «Cancelada» y no se puede cerrar."],
    ["sin atención registrada", orden({ atenciones: [] }), "Debes registrar la atención antes de cerrar la orden."],
    ["orden solo Asignada", orden({ estado: "Asignada" }), "Debes registrar la atención antes de cerrar la orden."],
  ])("no permite cerrar: %s", async (_c, dato, msg) => {
    falso.tabla("tecnicos", tecnicoActivo);
    falso.tabla("ordenes", dato);
    expect((await cargarOrdenParaCierre(ID)).error).toBe(msg);
  });

  it("exige al menos una fotografía", async () => {
    expect((await cerrarOrden(formulario([]))).error).toBe("Adjunta al menos una fotografía como evidencia.");
  });
  it("solo acepta JPG, PNG o WEBP", async () => {
    expect((await cerrarOrden(formulario([foto("a.pdf", "application/pdf")]))).error).toBe("Solo se permiten fotografías en formato JPG, PNG o WEBP.");
  });
  it("máximo 5 MB por foto", async () => {
    expect((await cerrarOrden(formulario([foto("a.jpg", "image/jpeg", 5 * 1024 * 1024 + 1)]))).error).toBe("Cada fotografía debe pesar como máximo 5 MB.");
  });
  it("orden inválida", async () => {
    expect((await cerrarOrden(formulario([foto()], "x"))).error).toBe("La orden no existe.");
  });
  it("cierra la orden y sube las fotos a la carpeta de la orden", async () => {
    falso.rpc("cerrar_orden", { data: { codigo: "OR-1", estado: "Cerrada", fecha_cierre: "2026-11-30" }, error: null });
    const r = await cerrarOrden(formulario([foto(), foto("b.png", "image/png")]));
    expect(r).toMatchObject({ ok: true, codigo: "OR-1", estado: "Cerrada" });
    expect(falso.subidas).toHaveLength(2);
    expect(falso.subidas.every((s) => s.ruta.startsWith(`${ID}/`))).toBe(true);
  });
  it("si falla la subida, no cierra la orden", async () => {
    falso.subida = { error: { message: "storage caído" } };
    const r = await cerrarOrden(formulario([foto()]));
    expect(r.error).toBe("No se pudieron subir las fotografías. Intenta nuevamente.");
    expect(falso.llamadasA("cerrar_orden")).toHaveLength(0);
  });
  it("si la base rechaza el cierre, se borran las fotos subidas", async () => {
    falso.rpc("cerrar_orden", { data: null, error: { code: "P0001", message: "Falta registrar la atención" } });
    const r = await cerrarOrden(formulario([foto()]));
    expect(r.error).toBe("Falta registrar la atención");
    expect(falso.llamadasA("remove")).toHaveLength(1);
  });
});

describe("Cierre con rutas ya subidas (módulo cerrar/actions)", () => {
  const ordenCierre = (extra = {}) => ({ data: { id: ID, codigo: "OR-1", estado: "En atención", tecnico_id: "t1", atenciones: [{ fecha: "2026-11-01" }], ...extra }, error: null });
  it("sin rutas", async () => {
    expect((await cierre.cerrarOrden({ ordenId: ID, rutas: [] })).error).toBe("Adjunta al menos una fotografía como evidencia.");
  });
  it("rutas de otra orden o con ..", async () => {
    expect((await cierre.cerrarOrden({ ordenId: ID, rutas: ["otra/a.jpg"] })).error).toBe("Las fotografías no corresponden a esta orden.");
    expect((await cierre.cerrarOrden({ ordenId: ID, rutas: [`${ID}/../x.jpg`] })).error).toBe("Las fotografías no corresponden a esta orden.");
  });
  it("técnico inactivo", async () => {
    falso.rpc("cerrar_orden_con_cobertura", { data: null, error: { code: "P0001", message: "Tu cuenta de técnico no está activa." } });
    expect((await cierre.cerrarOrden({ ordenId: ID, rutas: [`${ID}/a.jpg`] })).error).toBe("Tu cuenta de técnico no está activa.");
  });
  it("cierra la orden", async () => {
    falso.rpc("cerrar_orden_con_cobertura", { data: { codigo: "OR-1" }, error: null });
    expect(await cierre.cerrarOrden({ ordenId: ID, rutas: [`${ID}/a.jpg`] })).toEqual({ ok: true, codigo: "OR-1" });
    expect(falso.llamadasA("cerrar_orden_con_cobertura")[0].args).toMatchObject({ p_motivo: null, p_importe_esperado: null });
  });

  it("envía el motivo y la tarifa esperada sin aceptar un documento del navegador", async () => {
    falso.rpc("cerrar_orden_con_cobertura", { data: { codigo: "OR-1" }, error: null });
    const cargo = { motivo: "Cable cortado por el cliente", importeEsperado: "45,50", documento: "98765432" };
    expect((await cierre.cerrarOrden({ ordenId: ID, rutas: [`${ID}/a.jpg`], cargo })).ok).toBe(true);
    expect(falso.llamadasA("cerrar_orden_con_cobertura")[0].args).toEqual({
      p_orden_id: ID, p_rutas: [`${ID}/a.jpg`], p_motivo: cargo.motivo, p_importe_esperado: "45.50",
    });
  });
  it("si no se pudo actualizar la orden, avisa", async () => {
    falso.rpc("cerrar_orden_con_cobertura", { data: null, error: null });
    expect((await cierre.cerrarOrden({ ordenId: ID, rutas: [`${ID}/a.jpg`] })).error).toBe("No se pudo cerrar la orden. Intenta nuevamente.");
  });
  it("no deja cerrar una orden que ya está cerrada", async () => {
    falso.tabla("tecnicos", { data: { id: "t1", estado: "Activo" }, error: null });
    falso.tabla("ordenes", ordenCierre({ estado: "Cerrada" }));
    expect((await cierre.cargarOrdenParaCierre(ID)).error).toBe("Esta orden ya está cerrada.");
  });
});
