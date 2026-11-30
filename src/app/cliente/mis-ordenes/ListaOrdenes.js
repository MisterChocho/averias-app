"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { cancelarMiOrden, calificarOrden } from "./actions";
import Icono from "@/components/Icono";
import { PanelAnimado, Tarjeta, Aviso, Insignia, Dato, Etiqueta, ErrorCampo, btn, campo } from "@/components/ui";

const TONO = { Pendiente: "ambar", Asignada: "azul", "En atención": "violeta", Cerrada: "verde", Cancelada: "gris" };
const ETAPAS = ["Pendiente", "Asignada", "En atención", "Cerrada"];

function ProgresoOrden({ estado }) {
  const actual = ETAPAS.indexOf(estado);
  if (actual === -1) return null;

  return (
    <ol className="nexus-etapas" aria-label="Progreso de la orden">
      {ETAPAS.map((etapa, indice) => (
        <li key={etapa} data-alcanzada={indice <= actual} aria-current={indice === actual ? "step" : undefined}>
          {etapa}
        </li>
      ))}
    </ol>
  );
}

function fecha(f) {
  if (!f) return null;
  const d = f.length === 10 ? new Date(`${f}T00:00:00`) : new Date(f);
  return d.toLocaleDateString("es-PE", { day: "2-digit", month: "long", year: "numeric" });
}

function Orden({ o }) {
  const router = useRouter();
  const [modo, setModo] = useState(null); // "cancelar" | "calificar"
  const [motivo, setMotivo] = useState("");
  const [puntaje, setPuntaje] = useState(0);
  const [comentario, setComentario] = useState("");
  const [errores, setErrores] = useState({});
  const [error, setError] = useState(null);
  const [exito, setExito] = useState(null);
  const [enviando, startTransition] = useTransition();

  const cal = Array.isArray(o.calificaciones) ? o.calificaciones[0] : o.calificaciones;
  const averia = Array.isArray(o.averias) ? o.averias[0] : o.averias;
  const tipo = Array.isArray(averia?.tipos_averia) ? averia.tipos_averia[0] : averia?.tipos_averia;
  const puedeCancelar = o.estado === "Pendiente" || o.estado === "Asignada";
  const puedeCalificar = o.estado === "Cerrada" && !cal;

  function terminar(r) {
    if (!r.ok) {
      if (r.errores) setErrores(r.errores);
      else if (r.error) setError(r.error);
      return;
    }
    if (r.mensaje) setExito(r.mensaje);
    setModo(null);
    router.refresh();
  }

  function cancelar() {
    setError(null);
    setExito(null);
    setErrores({});
    startTransition(async () => terminar(await cancelarMiOrden({ ordenId: o.id, motivo })));
  }
  function calificar() {
    setError(null);
    setErrores({});
    startTransition(async () => terminar(await calificarOrden({ ordenId: o.id, puntaje, comentario })));
  }

  return (
    <Tarjeta>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="font-semibold tabular-nums text-slate-900">{o.codigo}</p>
          <p className="text-sm text-slate-500">
            {tipo?.nombre || "Avería"} · {averia?.codigo}
          </p>
        </div>
        <Insignia tono={TONO[o.estado] || "gris"} punto>{o.estado}</Insignia>
      </div>

      <ProgresoOrden estado={o.estado} />

      <dl className="mt-5 grid gap-4 sm:grid-cols-3">
        <Dato
          etiqueta="Fecha de atención"
          valor={o.fecha_visita ? `${fecha(o.fecha_visita)}${o.franja ? ` · ${o.franja}` : ""}` : "Por programar"}
          icono="reloj"
        />
        <Dato etiqueta="Horario preferido" valor={o.horario_preferido || "—"} />
        <Dato etiqueta="Dirección" valor={o.direccion_atencion} icono="ubicacion" />
      </dl>

      {o.estado === "Cancelada" && o.motivo_cancelacion && (
        <p className="mt-4 text-sm text-slate-500">Motivo de cancelación: {o.motivo_cancelacion}</p>
      )}
      <div className="mt-4">
        <Link href={`/cliente/mis-ordenes/${o.id}`} className={btn.enlace}>
          Ver cita
        </Link>
      </div>
      {exito && (
        <div className="mt-4">
          <Aviso tipo="info">{exito}</Aviso>
        </div>
      )}
      {cal && (
        <p className="mt-4 flex items-center gap-1 text-sm text-slate-600">
          Tu calificación:
          {[1, 2, 3, 4, 5].map((n) => (
            <Icono key={n} nombre="estrella" className={`h-4 w-4 ${n <= cal.puntaje ? "text-amber-500" : "text-slate-300"}`} />
          ))}
          {cal.comentario && <span className="ml-2 text-slate-500">“{cal.comentario}”</span>}
        </p>
      )}

      {!modo && (puedeCancelar || puedeCalificar) && (
        <div className="mt-5 flex gap-2">
          {puedeCancelar && (
            <button type="button" onClick={() => setModo("cancelar")} className={btn.peligroSuave}>
              Cancelar orden
            </button>
          )}
          {puedeCalificar && (
            <button type="button" onClick={() => setModo("calificar")} className={btn.chico}>
              <Icono nombre="estrella" className="h-4 w-4" />
              Calificar servicio
            </button>
          )}
        </div>
      )}

      {puedeCancelar && (
        <PanelAnimado abierto={modo === "cancelar"} className="mt-5 space-y-3 rounded-2xl border border-red-200 bg-red-50/50 p-5">
          <p className="text-sm text-red-800">¿Seguro que deseas cancelar la orden {o.codigo}? Esta acción no se puede deshacer.</p>
          <div>
            <Etiqueta htmlFor={`m-${o.id}`} obligatorio>Motivo</Etiqueta>
            <textarea id={`m-${o.id}`} rows={3} value={motivo} onChange={(e) => setMotivo(e.target.value)} className={campo(errores.motivo)} />
            <ErrorCampo>{errores.motivo}</ErrorCampo>
          </div>
          {error && <Aviso tipo="error">{error}</Aviso>}
          <div className="flex gap-2">
            <button type="button" onClick={cancelar} disabled={enviando} className={btn.peligro}>
              {enviando ? "Cancelando..." : "Sí, cancelar"}
            </button>
            <button type="button" onClick={() => setModo(null)} disabled={enviando} className={btn.secundario}>Volver</button>
          </div>
        </PanelAnimado>
      )}

      {puedeCalificar && (
        <PanelAnimado abierto={modo === "calificar"} className="mt-5 space-y-3 rounded-2xl border border-marca-200 bg-marca-50/60 p-5">
          <p className="text-sm text-marca-900">¿Cómo fue la atención?</p>
          <div className="flex gap-1">
            {[1, 2, 3, 4, 5].map((n) => (
              <button key={n} type="button" onClick={() => setPuntaje(n)} aria-label={`${n} ${n === 1 ? "estrella" : "estrellas"}`} aria-pressed={n === puntaje} className="nexus-estrella">
                <Icono nombre="estrella" className={`h-8 w-8 ${n <= puntaje ? "text-amber-500" : "text-slate-300"}`} />
              </button>
            ))}
          </div>
          <ErrorCampo>{errores.puntaje}</ErrorCampo>
          <div>
            <Etiqueta htmlFor={`c-${o.id}`} opcional>Comentario</Etiqueta>
            <textarea id={`c-${o.id}`} rows={3} value={comentario} onChange={(e) => setComentario(e.target.value)} className={campo(false)} />
          </div>
          {error && <Aviso tipo="error">{error}</Aviso>}
          <div className="flex gap-2">
            <button type="button" onClick={calificar} disabled={enviando} className={btn.primario}>
              {enviando ? "Enviando..." : "Enviar calificación"}
            </button>
            <button type="button" onClick={() => setModo(null)} disabled={enviando} className={btn.secundario}>Volver</button>
          </div>
        </PanelAnimado>
      )}
    </Tarjeta>
  );
}

export default function ListaOrdenes({ ordenes }) {
  return (
    <div className="space-y-4">
      {ordenes.map((o) => (
        <Orden key={o.id} o={o} />
      ))}
    </div>
  );
}
