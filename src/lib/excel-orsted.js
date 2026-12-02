import { readFile } from "node:fs/promises";
import { join } from "node:path";
import ExcelJS from "exceljs";

export const TIPO_EXCEL = "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet";

const EMPRESA = "Orsted Comunicaciones";
const FUENTE = "Helvetica Neue";
const TINTA = "FF0C263E";
const NOCHE = "FF091F35";
const CIAN = "FF61E0E9";
const PETROLEO = "FF07596B";
const BLANCO = "FFFFFFFF";
const FILA_ALTERNA = "FFF8F6EF";
const LINEA = "FFD5E1E7";
const FILA_ENCABEZADOS = 6;
const EMU_POR_PIXEL = 9525;

function fondo(argb) {
  return { type: "pattern", pattern: "solid", fgColor: { argb } };
}

export async function generarExcelOrsted({ nombreHoja, titulo, descripcion, columnas, filas }) {
  const libro = new ExcelJS.Workbook();
  libro.creator = EMPRESA;
  libro.title = titulo;
  libro.created = new Date();

  const hoja = libro.addWorksheet(nombreHoja, {
    properties: { tabColor: { argb: PETROLEO }, defaultRowHeight: 14 },
    views: [{ state: "frozen", xSplit: 2, ySplit: FILA_ENCABEZADOS, showGridLines: false }],
    pageSetup: {
      orientation: "landscape",
      paperSize: columnas.length > 9 ? 8 : 9,
      fitToPage: true,
      fitToWidth: 1,
      fitToHeight: 0,
      printTitlesRow: `1:${FILA_ENCABEZADOS}`,
      margins: { top: 0.25, right: 0.25, bottom: 0.25, left: 0.25, header: 0.15, footer: 0.15 },
    },
  });

  hoja.columns = [{ width: 2.83 }, ...columnas.map(({ width }) => ({ width }))];
  hoja.getRow(2).height = 36;
  hoja.getRow(4).height = 8;
  hoja.getRow(5).height = 19;

  const tituloCelda = hoja.getCell("B2");
  tituloCelda.value = titulo;
  tituloCelda.font = { name: FUENTE, size: 14, bold: true, color: { argb: TINTA } };
  tituloCelda.alignment = { vertical: "middle", horizontal: "left" };

  const marca = hoja.getCell("B3");
  marca.value = EMPRESA;
  marca.font = { name: FUENTE, size: 10, bold: true, color: { argb: PETROLEO } };
  marca.alignment = { vertical: "middle" };

  const contexto = hoja.getCell("B5");
  contexto.value = descripcion;
  contexto.font = { name: FUENTE, size: 10, italic: true, color: { argb: TINTA } };
  contexto.alignment = { vertical: "middle" };

  const emblema = await readFile(join(process.cwd(), "public", "nexus-emblema.png"));
  const imagenId = libro.addImage({ buffer: emblema, extension: "png" });
  hoja.addImage(imagenId, {
    tl: { nativeCol: 2, nativeRow: 1, nativeColOff: 2 * EMU_POR_PIXEL, nativeRowOff: 3 * EMU_POR_PIXEL },
    br: { nativeCol: 2, nativeRow: 1, nativeColOff: 54 * EMU_POR_PIXEL, nativeRowOff: 45 * EMU_POR_PIXEL },
    editAs: "oneCell",
  });

  hoja.getRow(FILA_ENCABEZADOS).height = 23;
  for (const [indice, columna] of columnas.entries()) {
    const numero = indice + 2;
    hoja.getCell(2, numero).border = { bottom: { style: "thin", color: { argb: CIAN } } };

    const encabezado = hoja.getCell(FILA_ENCABEZADOS, numero);
    encabezado.value = columna.header;
    encabezado.font = { name: FUENTE, size: 10, bold: true, color: { argb: BLANCO } };
    encabezado.fill = fondo(NOCHE);
    encabezado.alignment = { vertical: "middle", horizontal: "center" };
    encabezado.border = { right: { style: "thin", color: { argb: "FF314D62" } } };
  }

  for (const [indice, fila] of filas.entries()) {
    const numeroFila = FILA_ENCABEZADOS + indice + 1;
    const relleno = fondo(indice % 2 ? FILA_ALTERNA : BLANCO);
    let lineas = 1;

    for (const [col, columna] of columnas.entries()) {
      const celda = hoja.getCell(numeroFila, col + 2);
      const valor = fila[col] ?? null;
      const estado = columna.estados?.[valor];
      celda.value = valor;
      celda.font = { name: FUENTE, size: 10, bold: Boolean(columna.destacar || estado), color: { argb: estado?.tinta ?? TINTA } };
      celda.fill = estado ? fondo(estado.fondo) : relleno;
      celda.alignment = { vertical: "middle", horizontal: columna.alinear ?? "left", wrapText: Boolean(columna.ajustar) };
      if (columna.formato) celda.numFmt = columna.formato;
      if (columna.ajustar && typeof valor === "string") {
        const ancho = Math.floor(columna.width * 0.9);
        const estimadas = valor.split(/\r?\n/).reduce((total, linea) => total + Math.max(1, Math.ceil(linea.length / ancho)), 0);
        lineas = Math.max(lineas, estimadas);
      }
    }

    hoja.getRow(numeroFila).height = Math.min(409, 14 + (lineas - 1) * 13);
  }

  const ultimaFila = FILA_ENCABEZADOS + filas.length;
  const ultimaColumna = columnas.length + 1;
  hoja.autoFilter = { from: { row: FILA_ENCABEZADOS, column: 2 }, to: { row: ultimaFila, column: ultimaColumna } };
  for (let numero = 2; numero <= ultimaColumna; numero++) {
    hoja.getCell(ultimaFila, numero).border = { bottom: { style: "thin", color: { argb: LINEA } } };
  }
  hoja.pageSetup.printArea = `B2:${hoja.getCell(ultimaFila, ultimaColumna).address}`;

  return new Uint8Array(await libro.xlsx.writeBuffer());
}
