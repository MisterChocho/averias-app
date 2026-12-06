// Auditoría de evidencias: detecta textos copiados entre atenciones del mismo técnico.

const LARGO_MINIMO = 15; // textos muy cortos («ok», «cambio de cable») no cuentan como copia

export function normalizarTexto(texto = "") {
  return String(texto)
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim();
}

// atenciones: [{ orden_id, tecnico_id, diagnostico, solucion, codigo }]
// Devuelve un Map orden_id -> [{ campo: "diagnóstico" | "solución", ordenes: ["OR-…"] }]
export function textosRepetidos(atenciones = []) {
  const grupos = new Map();
  for (const a of atenciones) {
    for (const [campo, valor] of [["diagnóstico", a.diagnostico], ["solución", a.solucion]]) {
      const texto = normalizarTexto(valor);
      if (texto.length < LARGO_MINIMO) continue;
      const clave = `${a.tecnico_id}|${campo}|${texto}`;
      if (!grupos.has(clave)) grupos.set(clave, new Map());
      grupos.get(clave).set(a.orden_id, a.codigo);
    }
  }

  const alertas = new Map();
  for (const [clave, ordenes] of grupos) {
    if (ordenes.size < 2) continue;
    const campo = clave.split("|")[1];
    for (const [ordenId] of ordenes) {
      const otras = [...ordenes].filter(([id]) => id !== ordenId).map(([, codigo]) => codigo);
      if (!alertas.has(ordenId)) alertas.set(ordenId, []);
      alertas.get(ordenId).push({ campo, ordenes: otras });
    }
  }
  return alertas;
}

// Huella de la foto guardada en su nombre: «<orden>/<huella de 32>-<uuid>.jpg» (fotos subidas desde esta versión).
export function huellaDeRuta(ruta = "") {
  const nombre = String(ruta).split("/").pop() || "";
  const encontrada = /^([0-9a-f]{32})-/.exec(nombre);
  return encontrada ? encontrada[1] : null;
}

// evidencias: [{ ruta, orden_id, codigo }]
// Devuelve un Map orden_id -> ["OR-…"] con las otras órdenes donde aparece la misma foto.
export function fotosRepetidas(evidencias = []) {
  const porHuella = new Map();
  for (const e of evidencias) {
    const huella = huellaDeRuta(e.ruta);
    if (!huella) continue;
    if (!porHuella.has(huella)) porHuella.set(huella, new Map());
    porHuella.get(huella).set(e.orden_id, e.codigo);
  }
  const alertas = new Map();
  for (const ordenes of porHuella.values()) {
    if (ordenes.size < 2) continue;
    for (const [ordenId] of ordenes) {
      const otras = [...ordenes].filter(([id]) => id !== ordenId).map(([, codigo]) => codigo);
      alertas.set(ordenId, [...new Set([...(alertas.get(ordenId) || []), ...otras])]);
    }
  }
  return alertas;
}
