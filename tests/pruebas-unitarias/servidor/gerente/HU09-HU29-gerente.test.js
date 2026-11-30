// @vitest-environment node
// Gerente · Técnicos (alta, estado, límite), zonas de técnicos, historial de órdenes, embudo y tiempos (HU20–HU24, HU26–HU29).
import { beforeEach, describe, expect, it, vi } from "vitest";
import { falso } from "../_ayudas/supabaseFalso.js";

vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
vi.mock("@/lib/auth", () => ({ requireRol: vi.fn(async () => ({ user: { id: "u-1" } })) }));
vi.mock("@/lib/supabase/server", async () => {
  const m = await import("../_ayudas/supabaseFalso.js");
  return { createClient: async () => m.clienteFalso };
});

import { actualizarLimiteTecnico, cambiarEstadoTecnico, listarTecnicos, registrarTecnico } from "@/app/gerente/tecnicos/actions";
import { guardarZonas, listarZonasYTecnicos } from "@/app/gerente/zonas/actions";
import { cambiarEstadoZona, listarCatalogoZonas } from "@/app/gerente/zonas/catalogo/actions";
import { cargarHistorialOrden, listarOrdenesRecientes } from "@/app/gerente/historial/actions";
import { cargarEmbudo, cargarFiltrosEmbudo, guardarUmbral } from "@/app/gerente/embudo/actions";
import { cargarFiltrosTiempos, cargarTiempos, guardarMeta } from "@/app/gerente/tiempos/actions";

beforeEach(() => {
  falso.reset();
  vi.spyOn(console, "error").mockImplementation(() => {});
});

const ID = "bb1d25bf-13da-4cb0-ab1f-3c68f0bef5cd";
const GENERICO = "No se pudo completar la operación. Intenta nuevamente.";

describe("Técnicos · listar", () => {
  it("calcula órdenes activas, cupo y límite", async () => {
    falso.tabla("tecnicos", { data: [
      { id: "1", nombre_completo: "Luis", estado: "Activo", max_ordenes: 2, perfil_id: "p", ordenes: [{ estado: "Asignada" }, { estado: "En atención" }, { estado: "Cerrada" }], tecnico_zonas: [{ zona: { nombre: "Centro" } }, { zona: null }] },
      { id: "2", nombre_completo: "Rosa", estado: "Inactivo", max_ordenes: 5, perfil_id: null, ordenes: [], tecnico_zonas: [] },
    ], error: null });
    const r = await listarTecnicos();
    expect(r.tecnicos[0]).toMatchObject({ ordenesActivas: 2, cupo: 0, alLimite: true, zonas: ["Centro"], cuentaVinculada: true });
    expect(r.tecnicos[1]).toMatchObject({ ordenesActivas: 0, cupo: 5, alLimite: false, cuentaVinculada: false });
    expect(r.resumen).toEqual({ total: 2, activos: 1, inactivos: 1 });
  });
  it("error de consulta", async () => {
    falso.tabla("tecnicos", { data: null, error: { code: "X", message: "m" } });
    expect(await listarTecnicos()).toMatchObject({ ok: false, reintentar: true });
  });
});

describe("Técnicos · registrar", () => {
  const valido = { nombre: "Luis Soto", dni: "12345678", telefono: "987654321", correo: "Luis@Orsted.pe" };
  it("todos los campos son obligatorios", async () => {
    const r = await registrarTecnico({});
    expect(Object.keys(r.errores)).toEqual(["nombre", "dni", "telefono", "correo"]);
  });
  it.each([
    ["DNI de 7 dígitos", { dni: "1234567" }, "dni", "El DNI debe tener 8 dígitos."],
    ["DNI con letras", { dni: "1234567a" }, "dni", "El DNI debe tener 8 dígitos."],
    ["teléfono que no empieza con 9", { telefono: "887654321" }, "telefono", "El teléfono de contacto debe tener 9 dígitos y empezar con 9."],
    ["correo sin arroba", { correo: "luis.orsted.pe" }, "correo", "El correo institucional no tiene un formato válido."],
    ["correo sin dominio", { correo: "luis@orsted" }, "correo", "El correo institucional no tiene un formato válido."],
  ])("rechaza %s", async (_c, cambio, campo, msg) => {
    expect((await registrarTecnico({ ...valido, ...cambio })).errores[campo]).toBe(msg);
    expect(falso.llamadas).toHaveLength(0);
  });
  it("registra y normaliza el correo a minúsculas", async () => {
    falso.rpc("registrar_tecnico", { data: { id: "t9" }, error: null });
    expect(await registrarTecnico(valido)).toEqual({ ok: true, tecnico: { id: "t9" } });
    expect(falso.llamadasA("registrar_tecnico")[0].args.p_correo).toBe("luis@orsted.pe");
  });
  it.each([
    ["Ya existe un técnico con ese DNI", "dni"],
    ["Ya existe un técnico con ese correo", "correo"],
    ["Ya existe un técnico con ese teléfono", "telefono"],
  ])("duplicado «%s» se marca en el campo %s", async (mensaje, campo) => {
    falso.rpc("registrar_tecnico", { data: null, error: { code: "P0001", message: mensaje } });
    expect((await registrarTecnico(valido)).errores).toEqual({ [campo]: mensaje });
  });
  it("error técnico se oculta", async () => {
    falso.rpc("registrar_tecnico", { data: null, error: { code: "XX", message: "x" } });
    expect(await registrarTecnico(valido)).toEqual({ ok: false, error: GENERICO });
  });
});

describe("Técnicos · estado y límite de órdenes", () => {
  it("técnico inválido / estado inválido", async () => {
    expect((await cambiarEstadoTecnico("x", "Activo")).error).toBe("El técnico no existe.");
    expect((await cambiarEstadoTecnico(ID, "Suspendido")).error).toBe("El estado debe ser «Activo» o «Inactivo».");
  });
  it("cambia el estado", async () => {
    falso.rpc("cambiar_estado_tecnico", { data: { id: ID, nombre_completo: "Luis", estado: "Inactivo", cambio: true, ordenes_activas: 1 }, error: null });
    expect(await cambiarEstadoTecnico(ID, "Inactivo")).toMatchObject({ ok: true, cambio: true, ordenesActivas: 1, tecnico: { estado: "Inactivo" } });
  });
  it.each([[0], [11], [2.5], ["abc"], [""], [null]])("límite %s inválido", async (v) => {
    const r = await actualizarLimiteTecnico(ID, v);
    expect(r.error).toBe("El límite debe ser un número entero entre 1 y 10.");
    expect(falso.llamadas).toHaveLength(0);
  });
  it.each([[1], [10], ["5"]])("límite %s válido", async (v) => {
    falso.rpc("actualizar_limite_tecnico", { data: { id: ID, nombre_completo: "L", max_ordenes: Number(v), anterior: 3, cambio: true, ordenes_activas: 2, cupo: 1, supera_limite: false }, error: null });
    expect((await actualizarLimiteTecnico(ID, v)).ok).toBe(true);
  });
  it("avisa si el nuevo límite queda por debajo de sus órdenes activas", async () => {
    falso.rpc("actualizar_limite_tecnico", { data: { id: ID, max_ordenes: 1, ordenes_activas: 3, cupo: 0, supera_limite: true }, error: null });
    expect((await actualizarLimiteTecnico(ID, 1)).superaLimite).toBe(true);
  });
});

describe("Zonas de técnicos (HU26)", () => {
  it("lista zonas, técnicos con sus zonas e historial", async () => {
    falso.tabla("zonas", { data: [{ id: 1, nombre: "Centro", activa: true }], error: null });
    falso.tabla("tecnicos", { data: [{ id: "t1", nombre_completo: "Luis", estado: "Activo", tecnico_zonas: [{ zona_id: 1 }] }], error: null });
    falso.tabla("historial_zonas", { data: [{ id: 1 }], error: null });
    const r = await listarZonasYTecnicos();
    expect(r.tecnicos[0]).toEqual({ id: "t1", nombre: "Luis", estado: "Activo", zonaIds: [1] });
    expect(r.historial).toHaveLength(1);
  });
  it("si falla el historial igual muestra lo demás", async () => {
    falso.tabla("historial_zonas", { data: null, error: { code: "X", message: "m" } });
    expect((await listarZonasYTecnicos()).ok).toBe(true);
  });
  it("si fallan las zonas, error", async () => {
    falso.tabla("zonas", { data: null, error: { code: "X", message: "m" } });
    expect((await listarZonasYTecnicos()).ok).toBe(false);
  });
  it("asignar zonas: sin técnico y sin zonas", async () => {
    expect((await guardarZonas({ zonaIds: [1] })).error).toBe("No se indicó el técnico.");
    expect((await guardarZonas({ tecnicoId: "t1", zonaIds: [] })).error).toBe("Asigna al menos una zona al técnico.");
  });
  it("elimina zonas repetidas y valores no numéricos", async () => {
    falso.rpc("asignar_zonas_tecnico", { data: { nombre_completo: "Luis", cambio: true, ordenes_fuera_de_zona: 0 }, error: null });
    await guardarZonas({ tecnicoId: "t1", zonaIds: [1, "1", 2, "abc"] });
    expect(falso.llamadasA("asignar_zonas_tecnico")[0].args.p_zonas).toEqual([1, 2]);
  });
  it("informa cuántas órdenes quedan fuera de zona", async () => {
    falso.rpc("asignar_zonas_tecnico", { data: { nombre_completo: "Luis", cambio: true, ordenes_fuera_de_zona: 2 }, error: null });
    expect(await guardarZonas({ tecnicoId: "t1", zonaIds: [1] })).toEqual({ ok: true, nombre: "Luis", cambio: true, fuera: 2 });
  });
  it("errores de negocio / genéricos", async () => {
    falso.rpc("asignar_zonas_tecnico", { data: null, error: { code: "P0001", message: "Zona inactiva" } });
    expect((await guardarZonas({ tecnicoId: "t1", zonaIds: [1] })).error).toBe("Zona inactiva");
    falso.rpc("asignar_zonas_tecnico", { data: null, error: { code: "XX", message: "x" } });
    expect((await guardarZonas({ tecnicoId: "t1", zonaIds: [1] })).error).toBe("No se pudieron guardar las zonas. Intenta nuevamente.");
  });
});

describe("Catálogo de zonas · listar y activar/desactivar (HU26)", () => {
  it("lista el catálogo", async () => {
    falso.tabla("zonas", { data: [{ id: 1, nombre: "Centro", activa: true }], error: null });
    expect((await listarCatalogoZonas()).ok).toBe(true);
  });
  it("error al listar", async () => {
    falso.tabla("zonas", { data: null, error: { code: "X", message: "m" } });
    expect(await listarCatalogoZonas()).toMatchObject({ ok: false, reintentar: true });
  });
  it.each([[0], [-1], ["x"]])("zona %s no existe", async (z) => {
    expect((await cambiarEstadoZona({ zonaId: z, activa: true })).error).toBe("La zona no existe.");
  });
  it("el estado debe ser verdadero o falso", async () => {
    expect((await cambiarEstadoZona({ zonaId: 1, activa: "si" })).error).toBe("Indica el estado de la zona.");
  });
  it("activa y desactiva", async () => {
    falso.rpc("cambiar_estado_zona", { data: null, error: null });
    expect((await cambiarEstadoZona({ zonaId: 1, activa: true })).mensaje).toBe("Zona activada correctamente.");
    expect((await cambiarEstadoZona({ zonaId: 1, activa: false })).mensaje).toBe("Zona desactivada correctamente.");
  });
  it("no deja desactivar si la base lo impide", async () => {
    falso.rpc("cambiar_estado_zona", { data: null, error: { code: "P0001", message: "La zona tiene órdenes abiertas" } });
    expect((await cambiarEstadoZona({ zonaId: 1, activa: false })).error).toBe("La zona tiene órdenes abiertas");
  });
});

describe("Historial de una orden (HU24)", () => {
  it("listar recientes", async () => {
    falso.tabla("ordenes", { data: [{ id: 1 }], error: null });
    expect(await listarOrdenesRecientes()).toEqual({ ok: true, ordenes: [{ id: 1 }] });
  });
  it("código vacío", async () => expect((await cargarHistorialOrden("  ")).error).toBe("Escribe el código de la orden."));
  it("normaliza el código a mayúsculas", async () => {
    falso.tabla("ordenes", { data: null, error: null });
    expect((await cargarHistorialOrden(" or-000014 ")).error).toBe("No existe una orden con el código OR-000014.");
  });
  it("devuelve la orden con sus cambios", async () => {
    falso.tabla("ordenes", { data: { id: "o1", codigo: "OR-000014" }, error: null });
    falso.tabla("historial_orden", { data: [{ id: 2, campo: "estado" }], error: null });
    const r = await cargarHistorialOrden("OR-000014");
    expect(r).toMatchObject({ ok: true, orden: { codigo: "OR-000014" }, cambios: [{ id: 2 }] });
  });
  it("HU29 · pide los cambios del más reciente al más antiguo", async () => {
    falso.tabla("ordenes", { data: { id: "o1", codigo: "OR-1" }, error: null });
    falso.tabla("historial_orden", { data: [], error: null });
    await cargarHistorialOrden("OR-1");
    const pasos = falso.llamadasA("historial_orden")[0].pasos;
    expect(pasos).toContainEqual(["order", ["fecha", { ascending: false }]]);
    expect(pasos).toContainEqual(["eq", ["orden_id", "o1"]]);
  });
  it("errores de consulta", async () => {
    falso.tabla("ordenes", { data: null, error: { code: "X", message: "m" } });
    expect((await cargarHistorialOrden("OR-1")).error).toBe("No se pudo buscar la orden. Intenta nuevamente.");
    falso.tabla("ordenes", { data: { id: "o1" }, error: null });
    falso.tabla("historial_orden", { data: null, error: { code: "X", message: "m" } });
    expect((await cargarHistorialOrden("OR-1")).error).toBe("No se pudo cargar el historial de la orden.");
  });
});

describe("Embudo de atención (HU20)", () => {
  it("filtros", async () => {
    falso.tabla("zonas", { data: [{ id: 1 }], error: null });
    falso.tabla("tipos_averia", { data: [{ id: 2 }], error: null });
    expect(await cargarFiltrosEmbudo()).toEqual({ ok: true, zonas: [{ id: 1 }], tipos: [{ id: 2 }] });
  });
  it.each([
    ["fecha con formato incorrecto", { desde: "30/11/2026" }, "La fecha indicada no es válida."],
    ["fecha imposible", { hasta: "2026-02-31" }, "La fecha indicada no es válida."],
    ["zona inválida", { zonaId: "abc" }, "La zona indicada no es válida."],
    ["tipo inválido", { tipoId: -2 }, "El tipo de avería indicado no es válido."],
    ["rango invertido", { desde: "2026-12-01", hasta: "2026-11-01" }, "La fecha inicial no puede ser posterior a la final."],
  ])("rechaza: %s", async (_c, filtros, msg) => {
    expect((await cargarEmbudo(filtros)).error).toBe(msg);
    expect(falso.llamadas).toHaveLength(0);
  });
  it("cuenta cada etapa, ordena por fecha y marca las vencidas (HU28)", async () => {
    falso.rpc("embudo_atencion_hu28", { data: { umbral: 72, filas: [
      { averia_id: 1, etapa: "Asignada", averia_codigo: "AV-2", fecha_registro: "2026-11-02", vencida: true, horas_abierta: 100 },
      { averia_id: 2, etapa: "Reportada", averia_codigo: "AV-1", fecha_registro: "2026-11-01", vencida: false, horas_abierta: 10 },
      { averia_id: 3, etapa: "Asignada", averia_codigo: "AV-3", fecha_registro: "2026-11-03" },
    ] }, error: null });
    const r = await cargarEmbudo({ desde: "2026-11-01", hasta: "2026-11-30" });
    expect(r.etapas.map((e) => [e.nombre, e.total, e.vencidas])).toEqual([
      ["Reportada", 1, 0], ["En diagnóstico", 0, 0], ["Pendiente", 0, 0], ["Asignada", 2, 1], ["En atención", 0, 0], ["Cerrada/Resuelta", 0, 0],
    ]);
    expect(r.ordenes.map((o) => o.averia)).toEqual(["AV-1", "AV-2", "AV-3"]);
    expect(r).toMatchObject({ umbral: 72, totalVencidas: 1, aviso: null });
  });
  it("sin umbral definido avisa al gerente", async () => {
    falso.rpc("embudo_atencion_hu28", { data: { umbral: null, filas: [] }, error: null });
    const r = await cargarEmbudo();
    expect(r.umbral).toBeNull();
    expect(r.aviso).toBe("Define el umbral para ver las órdenes vencidas.");
  });
  it("el filtro «solo vencidas» debe ser verdadero o falso", async () => {
    expect((await cargarEmbudo({ soloVencidas: "si" })).error).toBe("El filtro de vencidas no es válido.");
  });
  it("envía el filtro «solo vencidas» a la base", async () => {
    falso.rpc("embudo_atencion_hu28", { data: { umbral: 72, filas: [] }, error: null });
    await cargarEmbudo({ soloVencidas: true });
    expect(falso.llamadasA("embudo_atencion_hu28")[0].args.p_solo_vencidas).toBe(true);
  });
  it("sin datos, todas las etapas en cero", async () => {
    falso.rpc("embudo_atencion_hu28", { data: null, error: null });
    expect((await cargarEmbudo()).etapas.every((e) => e.total === 0)).toBe(true);
  });
  it("error técnico permite reintentar", async () => {
    falso.rpc("embudo_atencion_hu28", { data: null, error: { code: "XX", message: "x" } });
    expect(await cargarEmbudo()).toMatchObject({ ok: false, reintentar: true });
  });
});

describe("Umbral de vencimiento del embudo (HU28)", () => {
  it.each([[0], [-3], ["abc"], [""], [null], [2.5]])("umbral %s inválido", async (h) => {
    const r = await guardarUmbral({ horas: h });
    expect(r.error).toBe("El umbral debe ser un número de horas mayor que cero.");
    expect(falso.llamadas).toHaveLength(0);
  });
  it("guarda el umbral", async () => {
    falso.rpc("guardar_umbral_hu28", { data: null, error: null });
    const r = await guardarUmbral({ horas: "72" });
    expect(r).toMatchObject({ ok: true, umbral: 72 });
    expect(falso.llamadasA("guardar_umbral_hu28")[0].args).toEqual({ p_horas: 72 });
  });
  it("error de negocio se muestra; el técnico se oculta y permite reintentar", async () => {
    falso.rpc("guardar_umbral_hu28", { data: null, error: { code: "P0001", message: "Solo el gerente" } });
    expect(await guardarUmbral({ horas: 10 })).toMatchObject({ error: "Solo el gerente", reintentar: false });
    falso.rpc("guardar_umbral_hu28", { data: null, error: { code: "XX", message: "x" } });
    expect(await guardarUmbral({ horas: 10 })).toMatchObject({ error: "No se pudo guardar el umbral. Intenta nuevamente.", reintentar: true });
  });
});

describe("Tiempos de atención (HU21/HU22)", () => {
  it("filtros", async () => {
    falso.tabla("tecnicos", { data: [{ id: ID, nombre_completo: "Luis" }], error: null });
    const r = await cargarFiltrosTiempos();
    expect(r.tecnicos).toEqual([{ id: ID, nombre: "Luis" }]);
  });
  it.each([
    [{ tecnicoId: "x" }, "El técnico indicado no es válido."],
    [{ zonaId: "-1" }, "La zona indicada no es válida."],
    [{ tipoId: "a" }, "El tipo de avería indicado no es válido."],
  ])("filtro inválido %o", async (f, msg) => expect((await cargarTiempos(f)).error).toBe(msg));
  it("marca si cumple la meta", async () => {
    falso.rpc("tiempos_atencion", { data: [{ ordenes: 4, horas_total: 40, meta: 48, horas_antes_orden: 10, horas_pendiente: 5, horas_asignada: 15, horas_atencion: 10 }], error: null });
    const r = await cargarTiempos({ tecnicoId: ID });
    expect(r.tiempos).toMatchObject({ ordenes: 4, total: 40, meta: 48, cumple: true });
    expect(r.tiempos.etapas).toHaveLength(4);
  });
  it("no cumple cuando supera la meta", async () => {
    falso.rpc("tiempos_atencion", { data: [{ ordenes: 1, horas_total: 60, meta: 48 }], error: null });
    expect((await cargarTiempos()).tiempos.cumple).toBe(false);
  });
  it("sin órdenes cerradas no se puede evaluar la meta", async () => {
    falso.rpc("tiempos_atencion", { data: [{ ordenes: 0, horas_total: null, meta: 48 }], error: null });
    expect((await cargarTiempos()).tiempos.cumple).toBeNull();
  });
  it.each([[0], [-5], ["abc"], [""], [null]])("meta %s inválida", async (h) => {
    expect((await guardarMeta({ horas: h })).error).toBe("La meta debe ser mayor que cero.");
  });
  it("guarda la meta aceptando coma decimal", async () => {
    falso.rpc("guardar_parametro", { data: null, error: null });
    const r = await guardarMeta({ horas: "48,5" });
    expect(r.ok).toBe(true);
    expect(falso.llamadasA("guardar_parametro")[0].args).toEqual({ p_clave: "meta_horas_solucion", p_valor: 48.5 });
  });
  it("error al guardar la meta", async () => {
    falso.rpc("guardar_parametro", { data: null, error: { code: "XX", message: "x" } });
    expect((await guardarMeta({ horas: 10 })).error).toBe("No se pudo guardar la meta. Intenta nuevamente.");
  });
});
