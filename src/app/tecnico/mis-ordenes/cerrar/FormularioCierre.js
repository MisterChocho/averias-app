"use client";

// HU14 · Cerrar orden con evidencia (JOJO-97 frontend) — Sneider Araneda
// Las fotos se suben desde el navegador al bucket «evidencias» (privado) y luego se cierra la orden.
import { useEffect, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { mostrarImporte } from "@/lib/cargos-garantia";
import { cerrarOrden } from "./actions";
import EstadoOrden from "@/app/agente/ordenes/EstadoOrden";
import Icono from "@/components/Icono";
import { PanelAnimado, Tarjeta, Aviso, Dato, Etiqueta, btn, campo } from "@/components/ui";

const MAX_FOTOS = 5;
const MAX_MB = 5;
const SUBIDAS_SIMULTANEAS = 3;
const EXTENSIONES = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp" };

// Huella del archivo (SHA-256, 32 caracteres): va en el nombre de la foto para que el gerente
// detecte en «Evidencias» si la misma imagen se subió en otra orden. Si el navegador no puede
// calcularla, la foto se sube igual, sin huella.
async function huellaDe(archivo) {
  try {
    const resumen = await crypto.subtle.digest("SHA-256", await archivo.arrayBuffer());
    return Array.from(new Uint8Array(resumen).slice(0, 16), (b) => b.toString(16).padStart(2, "0")).join("");
  } catch {
    return null;
  }
}

function fecha(valor) {
  return new Date(valor).toLocaleString("es-PE", { dateStyle: "short", timeStyle: "short", timeZone: "America/Lima" });
}

export default function FormularioCierre({ orden, atenciones, tarifa: tarifaGeneral = null, errorTarifa = false, cobros = [] }) {
  const router = useRouter();
  const inputRef = useRef(null);
  const urlsFotos = useRef(new Set());
  const rutasSubidas = useRef(new Map());
  const huellas = useRef(new Map()); // url de la vista previa -> huella del archivo
  const cierreEnCurso = useRef(false);
  const [fotos, setFotos] = useState([]); // [{ archivo, url }]
  const [error, setError] = useState(null);
  const [errorFotos, setErrorFotos] = useState(null);
  const [confirmando, setConfirmando] = useState(false);
  const [avance, setAvance] = useState(null);
  const [guardando, startTransition] = useTransition();
  const [fueraGarantia, setFueraGarantia] = useState(false);
  const [motivoCargo, setMotivoCargo] = useState("");
  // Cobro por problema: se propone el del tipo de avería de la orden; si no hay lista, rige la tarifa general.
  const [cobroId, setCobroId] = useState(() => String((cobros.find((c) => c.tipo_averia_id === orden.tipoId) ?? cobros[0])?.id ?? ""));
  const cobro = cobros.find((c) => String(c.id) === cobroId) ?? null;
  const tarifa = cobros.length ? (cobro ? Number(cobro.importe) : null) : tarifaGeneral;

  // Libera las vistas previas al salir
  useEffect(() => {
    const urls = urlsFotos.current;
    return () => {
      urls.forEach((url) => URL.revokeObjectURL(url));
      urls.clear();
    };
  }, []);

  function elegir(ev) {
    setErrorFotos(null);
    setError(null);
    setConfirmando(false);
    const nuevas = Array.from(ev.target.files || []);
    ev.target.value = "";

    const validas = [];
    for (const a of nuevas) {
      if (!a.type.startsWith("image/")) {
        setErrorFotos(`«${a.name}» no es una imagen.`);
        continue;
      }
      if (!EXTENSIONES[a.type]) {
        setErrorFotos("Adjunta fotografías en formato JPG, PNG o WEBP.");
        continue;
      }
      if (a.size > MAX_MB * 1024 * 1024) {
        setErrorFotos(`«${a.name}» pesa más de ${MAX_MB} MB.`);
        continue;
      }
      if (fotos.length + validas.length >= MAX_FOTOS) {
        setErrorFotos(`Máximo ${MAX_FOTOS} fotografías.`);
        break;
      }
      const url = URL.createObjectURL(a);
      urlsFotos.current.add(url);
      validas.push({ archivo: a, url });
      huellaDe(a).then((huella) => { if (huella) huellas.current.set(url, huella); });
    }
    setFotos((prev) => [...prev, ...validas]);
  }

  function quitar(url) {
    setConfirmando(false);
    URL.revokeObjectURL(url);
    urlsFotos.current.delete(url);
    rutasSubidas.current.delete(url);
    huellas.current.delete(url);
    setFotos((prev) => prev.filter((foto) => foto.url !== url));
  }

  function pedirConfirmacion(ev) {
    ev.preventDefault();
    setError(null);
    if (fotos.length === 0) {
      setErrorFotos("Adjunta al menos una fotografía como evidencia.");
      return;
    }
    if (fueraGarantia && (tarifa === null || motivoCargo.trim().length < 10)) {
      setError("Describe el daño atribuible al cliente con al menos 10 caracteres y verifica la tarifa.");
      return;
    }
    setErrorFotos(null);
    setConfirmando(true);
  }

  async function cerrar() {
    if (cierreEnCurso.current) return;
    cierreEnCurso.current = true;
    setError(null);

    const subidas = rutasSubidas.current;
    const pendientes = fotos.filter((foto) => !subidas.has(foto.url));
    setAvance(fotos.length - pendientes.length);
    try {
      if (pendientes.length > 0) {
        const bucket = createClient().storage.from("evidencias");
        for (let inicio = 0; inicio < pendientes.length; inicio += SUBIDAS_SIMULTANEAS) {
          const lote = pendientes.slice(inicio, inicio + SUBIDAS_SIMULTANEAS);
          const resultados = await Promise.allSettled(lote.map(async ({ archivo, url }) => {
            const huella = huellas.current.get(url);
            const ruta = `${orden.id}/${huella ? `${huella}-` : ""}${crypto.randomUUID()}.${EXTENSIONES[archivo.type]}`;
            const { error: errorSubida } = await bucket.upload(ruta, archivo, { contentType: archivo.type, upsert: false });
            if (errorSubida) throw errorSubida;
            subidas.set(url, ruta);
            setAvance((actual) => actual + 1);
          }));
          const fallo = resultados.find((resultado) => resultado.status === "rejected");
          if (fallo) throw fallo.reason;
        }
      }
    } catch (errorSubida) {
      console.error("[cerrar] subida", errorSubida?.message);
      cierreEnCurso.current = false;
      setAvance(null);
      setConfirmando(false);
      setError("Algunas fotos no se pudieron subir. Al reintentar, se conservarán las que ya se subieron.");
      return;
    }
    setAvance(null);

    startTransition(async () => {
      try {
        const r = await cerrarOrden({
          ordenId: orden.id,
          rutas: fotos.map((foto) => subidas.get(foto.url)),
          ...(fueraGarantia && { cargo: {
            motivo: (cobros.length && cobro ? `${cobro.concepto}: ${motivoCargo.trim()}` : motivoCargo.trim()).slice(0, 500),
            importeEsperado: tarifa,
          } }),
        });
        if (!r.ok) {
          setConfirmando(false);
          setError(r.error);
          return;
        }
        router.push(`/tecnico/mis-ordenes?cerrada=${encodeURIComponent(r.codigo)}`);
      } catch {
        setConfirmando(false);
        setError("No se pudo verificar el cierre. Revisa Mis órdenes antes de volver a intentarlo.");
      } finally {
        cierreEnCurso.current = false;
      }
    });
  }

  const subiendo = avance !== null;
  const ocupado = subiendo || guardando;

  return (
    <form onSubmit={pedirConfirmacion} className="grid gap-6 lg:grid-cols-3">
      <div className="space-y-6 lg:col-span-2">
        <Tarjeta titulo="Evidencia fotográfica" descripcion={`Obligatoria: de 1 a ${MAX_FOTOS} fotos (máx. ${MAX_MB} MB cada una).`} icono="documento">
          <div className="space-y-4">
            <div className="nexus-adjuntos">
              <div className="nexus-adjuntos-cabecera">
                <Etiqueta htmlFor="fotos" obligatorio>Fotografías</Etiqueta>
                <span>{fotos.length} de {MAX_FOTOS}</span>
              </div>
              <input
                ref={inputRef}
                id="fotos"
                type="file"
                accept="image/*"
                multiple
                onChange={elegir}
                disabled={ocupado || fotos.length >= MAX_FOTOS}
                className="mt-1.5 block w-full text-sm text-slate-600 file:mr-4 file:rounded-lg file:border-0 file:bg-marca-50 file:px-4 file:py-2 file:text-sm file:font-medium file:text-marca-700 hover:file:bg-marca-100"
              />
              {errorFotos && (
                <p className="mt-1.5 flex items-center gap-1 text-sm text-red-600">
                  <Icono nombre="alerta" className="h-4 w-4" />
                  {errorFotos}
                </p>
              )}
            </div>

            {fotos.length > 0 && (
              <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                {fotos.map((f, i) => (
                  <li key={f.url} className="nexus-miniatura relative overflow-hidden rounded-xl border border-slate-200">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={f.url} alt={`Evidencia ${i + 1}`} className="h-28 w-full object-cover" />
                    <button
                      type="button"
                      onClick={() => quitar(f.url)}
                      disabled={ocupado}
                      aria-label={`Quitar foto ${i + 1}`}
                      className="absolute right-1.5 top-1.5 flex h-6 w-6 items-center justify-center rounded-full bg-white/90 text-slate-700 shadow hover:bg-white"
                    >
                      <Icono nombre="x" className="h-3.5 w-3.5" />
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </Tarjeta>

        <Tarjeta titulo="Cobertura de la atención" icono="documento">
          <label className="flex items-start gap-3 text-sm font-medium text-slate-700">
            <input
              type="checkbox"
              className="mt-1"
              checked={fueraGarantia}
              disabled={ocupado || confirmando || tarifa === null}
              onChange={(ev) => { setFueraGarantia(ev.target.checked); setError(null); }}
            />
            Daño atribuible al cliente, fuera de garantía
          </label>
          <p className="mt-2 text-sm text-slate-600">
            {tarifa !== null
              ? `${cobros.length ? "Cobro elegido" : "Tarifa vigente"}: ${mostrarImporte(tarifa)}. Al confirmar, se programará el cargo a la cuenta de este cliente.`
              : errorTarifa ? "No se pudo consultar la tarifa de reparación." : "Aún no hay una tarifa configurada. Las atenciones se cierran sin cargo."}
          </p>
          {fueraGarantia && cobros.length > 0 && (
            <div className="mt-4">
              <Etiqueta htmlFor="concepto-cargo" obligatorio>Problema a cobrar</Etiqueta>
              <select id="concepto-cargo" value={cobroId} disabled={ocupado || confirmando}
                onChange={(ev) => setCobroId(ev.target.value)} className={campo(false)}>
                {cobros.map((c) => (
                  <option key={c.id} value={c.id}>{c.concepto} · {mostrarImporte(c.importe)}</option>
                ))}
              </select>
            </div>
          )}
          {fueraGarantia && (
            <div className="mt-4">
              <Etiqueta htmlFor="motivo-cargo" obligatorio>Motivo del cargo</Etiqueta>
              <textarea
                id="motivo-cargo"
                rows={3}
                maxLength={500}
                value={motivoCargo}
                disabled={ocupado || confirmando}
                onChange={(ev) => setMotivoCargo(ev.target.value)}
                className={campo(false)}
              />
              <p className="mt-1 text-sm text-slate-600">Describe el daño visible en la evidencia. El motivo aparecerá en la constancia del cliente.</p>
            </div>
          )}
        </Tarjeta>

        {error && <Aviso tipo="error">{error}</Aviso>}

        {!confirmando && (
          <div className="flex justify-end">
            <button type="submit" disabled={ocupado} className={btn.primario}>
              Cerrar orden
            </button>
          </div>
        )}

        <PanelAnimado abierto={confirmando} className="rounded-2xl border border-marca-200 bg-marca-50/60 p-5">
          <p className="text-sm text-marca-900">
            ¿Cerrar la orden <strong>{orden.codigo}</strong> con {fotos.length}{" "}
            {fotos.length === 1 ? "fotografía" : "fotografías"}? Pasará a «Cerrada» y no podrás modificarla.
          </p>
          {fueraGarantia && (
            <p className="mt-2 text-sm text-marca-900">Se programará un cargo de <strong>{mostrarImporte(tarifa)}</strong> para el próximo periodo de facturación.</p>
          )}
          <div className="mt-4 flex flex-wrap gap-2">
            <button type="button" onClick={cerrar} disabled={ocupado} className={btn.primario}>
              <Icono nombre="check" className="h-4 w-4" />
              <span aria-live="polite">
                {subiendo ? `Subiendo ${avance} de ${fotos.length}…` : guardando ? "Cerrando…" : "Sí, cerrar orden"}
              </span>
            </button>
            <button type="button" onClick={() => setConfirmando(false)} disabled={ocupado} className={btn.secundario}>
              Revisar
            </button>
          </div>
        </PanelAnimado>
      </div>

      <aside className="space-y-6">
        <Tarjeta titulo="Orden" descripcion="Datos de la visita." icono="ordenes">
          <dl className="space-y-4">
            <div className="flex items-center justify-between">
              <Dato etiqueta="Código" valor={orden.codigo} />
              <EstadoOrden estado={orden.estado} />
            </div>
            <Dato etiqueta="Cliente" valor={orden.cliente} icono="usuario" />
            <Dato etiqueta="Dirección" valor={orden.direccion} icono="ubicacion" />
            <Dato etiqueta="Avería" valor={`${orden.averia} · ${orden.tipo}`} />
          </dl>
        </Tarjeta>

        <Tarjeta titulo="Atención registrada" descripcion="Lo que dejaste anotado." icono="libro">
          <ul className="space-y-3">
            {atenciones.map((a, i) => (
              <li key={i} className="text-sm">
                <p className="text-xs text-slate-500">{fecha(a.fecha)}</p>
                <p className="mt-1">
                  <span className="font-medium text-slate-700">Diagnóstico: </span>
                  {a.diagnostico}
                </p>
                <p className="mt-0.5">
                  <span className="font-medium text-slate-700">Solución: </span>
                  {a.solucion}
                </p>
              </li>
            ))}
          </ul>
        </Tarjeta>
      </aside>
    </form>
  );
}
