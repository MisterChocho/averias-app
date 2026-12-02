// @vitest-environment node
// HU23 · Descarga del reporte de averías en CSV o Excel (ruta /gerente/reportes/descargar).
import { beforeEach, describe, expect, it, vi } from "vitest";
import ExcelJS from "exceljs";

let usuario, paginas, errorRpc;
vi.mock("@/lib/auth", () => ({ getUsuarioActual: vi.fn(async () => usuario) }));
vi.mock("@/lib/supabase/server", () => ({
  createClient: async () => ({
    rpc: () => ({
      range: async () => (errorRpc ? { data: null, error: errorRpc } : { data: paginas.shift() ?? [], error: null }),
    }),
  }),
}));

import { GET } from "@/app/gerente/reportes/descargar/route";

const pedir = (query) => GET(new Request(`http://localhost/gerente/reportes/descargar?${query}`));
const fila = (extra = {}) => ({ orden_codigo: "OR-1", cliente: "Ana", tipo: "Fibra", zona: "Centro", tecnico: "Luis", horas_total: 24.5, estado: "Cerrada", calificacion: 5, ...extra });

beforeEach(() => {
  usuario = { user: { id: "g" }, perfil: { rol: "gerente" } };
  paginas = [[fila()], []];
  errorRpc = null;
  vi.spyOn(console, "error").mockImplementation(() => {});
});

describe("seguridad", () => {
  it("sin sesión -> 401", async () => {
    usuario = null;
    expect((await pedir("desde=2026-11-01&hasta=2026-11-30&formato=csv")).status).toBe(401);
  });
  it.each(["agente", "tecnico", "cliente"])("rol %s no puede exportar -> 403", async (rol) => {
    usuario = { user: {}, perfil: { rol } };
    expect((await pedir("desde=2026-11-01&hasta=2026-11-30&formato=csv")).status).toBe(403);
  });
});

describe("validaciones", () => {
  it.each([
    ["sin fechas", "formato=csv", "Elige las dos fechas del rango."],
    ["fecha inventada", "desde=2026-02-31&hasta=2026-03-01&formato=csv", "Elige fechas válidas."],
    ["fecha en otro formato", "desde=01/11/2026&hasta=30/11/2026&formato=csv", "Elige fechas válidas."],
    ["rango invertido", "desde=2026-12-01&hasta=2026-11-01&formato=csv", "La fecha inicial no puede ser posterior a la final."],
    ["formato desconocido", "desde=2026-11-01&hasta=2026-11-30&formato=pdf", "Elige Excel o CSV."],
  ])("%s -> 400", async (_c, q, msg) => {
    const r = await pedir(q);
    expect(r.status).toBe(400);
    expect((await r.json()).error).toBe(msg);
  });
  it("rango sin averías -> 404", async () => {
    paginas = [[]];
    const r = await pedir("desde=2026-11-01&hasta=2026-11-30&formato=csv");
    expect(r.status).toBe(404);
    expect((await r.json()).error).toBe("No hay averías en ese rango.");
  });
});

describe("descarga", () => {
  it("CSV con encabezados en español y nombre de archivo con el rango", async () => {
    const r = await pedir("desde=2026-11-01&hasta=2026-11-30&formato=csv");
    expect(r.status).toBe(200);
    expect(r.headers.get("content-type")).toContain("text/csv");
    expect(r.headers.get("content-disposition")).toContain("reporte-averias-2026-11-01_2026-11-30.csv");
    const bytes = new Uint8Array(await r.clone().arrayBuffer());
    expect([...bytes.slice(0, 3)]).toEqual([0xef, 0xbb, 0xbf]); // BOM para que Excel lea las tildes
    const texto = await r.text();
    expect(texto.startsWith('"Código de orden","Cliente"')).toBe(true);
    expect(texto).toContain("\"OR-1\",\"Ana\",\"Fibra\",\"Centro\",\"Luis\"");
    expect(texto).toContain(",24.5,");
  });
  it("HU23 · el archivo incluye todas las columnas pedidas (orden, cliente, tipo, zona, técnico, tiempos por etapa, estado y calificación)", async () => {
    const texto = await (await pedir("desde=2026-11-01&hasta=2026-11-30&formato=csv")).text();
    const encabezado = texto.split("\r\n")[0];
    for (const col of ["Código de orden", "Cliente", "Tipo de avería", "Zona", "Técnico", "Horas en Pendiente", "Horas en Asignada", "Horas en Atención", "Horas totales", "Estado", "Calificación"]) {
      expect(encabezado).toContain(`"${col}"`);
    }
  });
  it("protege el CSV contra fórmulas maliciosas de Excel", async () => {
    paginas = [[fila({ cliente: "=HYPERLINK(\"http://malo\")" })], []];
    const texto = await (await pedir("desde=2026-11-01&hasta=2026-11-30&formato=csv")).text();
    expect(texto).toContain("\"'=HYPERLINK(");
  });
  it("las comillas en el contenido se escapan", async () => {
    paginas = [[fila({ cliente: "Juan \"El Rápido\"" })], []];
    expect(await (await pedir("desde=2026-11-01&hasta=2026-11-30&formato=csv")).text()).toContain("\"Juan \"\"El Rápido\"\"\"");
  });
  it("junta todas las páginas de resultados", async () => {
    paginas = [[fila({ orden_codigo: "OR-1" })], [fila({ orden_codigo: "OR-2" })], []];
    const texto = await (await pedir("desde=2026-11-01&hasta=2026-11-30&formato=csv")).text();
    expect(texto).toContain("OR-1");
    expect(texto).toContain("OR-2");
  });
  it.each(["XLSX", "excel"])("exporta el reporte con la marca y los valores de origen (%s)", async (formato) => {
    paginas = [[fila({ cliente: "=1+1", horas_pendiente: 0 }), fila({ orden_codigo: "OR-2", horas_total: null })], []];
    const r = await pedir(`desde=2026-11-01&hasta=2026-11-30&formato=${formato}`);
    expect(r.status).toBe(200);
    expect(r.headers.get("content-type")).toContain("spreadsheetml");
    expect(r.headers.get("content-disposition")).toContain(".xlsx");
    const libro = new ExcelJS.Workbook();
    await libro.xlsx.load(await r.arrayBuffer());
    const hoja = libro.getWorksheet("Averías");
    expect(libro.creator).toBe("Orsted Comunicaciones");
    expect(hoja.getCell("B2").value).toBe("Reporte de averías");
    expect(hoja.getCell("B5").value).toBe("Del 01/11/2026 al 30/11/2026");
    expect(hoja.getImages()).toHaveLength(1);
    expect(hoja.views[0]).toMatchObject({ state: "frozen", xSplit: 2, ySplit: 6, showGridLines: false });
    expect(hoja.autoFilter).toBe("B6:M8");
    expect(hoja.getCell("B6").fill.fgColor.argb).toBe("FF091F35");
    expect(hoja.getCell("C7").value).toBe("=1+1");
    expect(hoja.getCell("H7").value).toBe(0);
    expect(hoja.getCell("K7").value).toBe(24.5);
    expect(hoja.getCell("K8").value).toBeNull();
    expect(hoja.getCell("M7").value).toBe(5);
  });
  it("no se guarda en caché", async () => {
    expect((await pedir("desde=2026-11-01&hasta=2026-11-30&formato=csv")).headers.get("cache-control")).toContain("no-store");
  });
});

describe("errores del servidor", () => {
  it("error de la base -> 500 con opción de reintentar", async () => {
    errorRpc = { code: "XX", message: "x" };
    const r = await pedir("desde=2026-11-01&hasta=2026-11-30&formato=csv");
    expect(r.status).toBe(500);
    expect(await r.json()).toMatchObject({ error: "No se pudo generar el reporte. Intenta nuevamente.", reintentar: true });
  });
  it("regla de negocio de la base -> 400 con su mensaje", async () => {
    errorRpc = { code: "P0001", message: "Solo el gerente puede exportar" };
    const r = await pedir("desde=2026-11-01&hasta=2026-11-30&formato=csv");
    expect(r.status).toBe(400);
    expect((await r.json()).error).toBe("Solo el gerente puede exportar");
  });
});
