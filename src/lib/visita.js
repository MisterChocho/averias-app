// HU25 · Fecha y franja de visita técnica: valores y utilidades compartidas.
export const FRANJAS = ["Mañana", "Tarde"];

// Fecha de hoy en Lima, con formato AAAA-MM-DD (el que usa <input type="date">)
export function hoyLima() {
  return new Date().toLocaleDateString("en-CA", { timeZone: "America/Lima" });
}

// "2026-12-03" + "Tarde" -> "03/12/2026 · Tarde"
export function textoVisita(fecha, franja) {
  if (!fecha) return null;
  const [a, m, d] = String(fecha).slice(0, 10).split("-");
  return `${d}/${m}/${a}${franja ? ` · ${franja}` : ""}`;
}

// Devuelve un mensaje de error o null. Fecha y franja van juntas (ambas vacías = sin programar).
export function validarVisita(fecha, franja) {
  const f = String(fecha || "").trim();
  const fr = String(franja || "").trim();
  if (!f && !fr) return null;
  if (!f || !fr) return "Indica la fecha y la franja horaria de la visita.";
  if (!/^\d{4}-\d{2}-\d{2}$/.test(f)) return "La fecha de visita no es válida.";
  if (!FRANJAS.includes(fr)) return "Elige una franja horaria de la lista.";
  if (f < hoyLima()) return "La fecha de visita no puede ser anterior a hoy.";
  return null;
}
