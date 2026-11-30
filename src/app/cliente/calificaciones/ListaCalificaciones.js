"use client";

// HU19 · Listas «Por calificar» (con formulario) y «Ya calificadas» (solo lectura).
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { calificarServicio } from "./actions";
import Icono from "@/components/Icono";
import { Tarjeta, Aviso, Vacio, Etiqueta, ErrorCampo, btn, campo } from "@/components/ui";

function Estrellas({ puntaje }) {
  return [1, 2, 3, 4, 5].map((n) => (
    <Icono key={n} nombre="estrella" className={`h-4 w-4 ${n <= puntaje ? "text-amber-500" : "text-slate-300"}`} />
  ));
}

function FormularioCalificacion({ orden, alExito }) {
  const router = useRouter();
  const [puntaje, setPuntaje] = useState(0);
  const [comentario, setComentario] = useState("");
  const [errores, setErrores] = useState({});
  const [error, setError] = useState(null);
  const [enviando, startTransition] = useTransition();

  function enviar() {
    setError(null);
    setErrores({});
    startTransition(async () => {
      const r = await calificarServicio({ ordenId: orden.id, puntaje, comentario });
      if (!r.ok) {
        if (r.errores) setErrores(r.errores);
        else if (r.error) setError(r.error);
        return;
      }
      alExito(r.mensaje);
      router.refresh();
    });
  }

  return (
    <Tarjeta>
      <p className="font-semibold tabular-nums text-slate-900">{orden.codigo}</p>
      <p className="text-sm text-slate-500">{orden.averia.tipo || "Avería"} · {orden.averia.codigo}</p>

      <div className="mt-4 space-y-3">
        <div className="flex gap-1">
          {[1, 2, 3, 4, 5].map((n) => (
            <button key={n} type="button" onClick={() => setPuntaje(n)} aria-label={`${n} ${n === 1 ? "estrella" : "estrellas"}`} aria-pressed={n === puntaje} className="nexus-estrella">
              <Icono nombre="estrella" className={`h-8 w-8 ${n <= puntaje ? "text-amber-500" : "text-slate-300"}`} />
            </button>
          ))}
        </div>
        <ErrorCampo>{errores.puntaje}</ErrorCampo>
        <div>
          <Etiqueta htmlFor={`c-${orden.id}`} opcional>Comentario</Etiqueta>
          <textarea id={`c-${orden.id}`} rows={3} value={comentario} onChange={(e) => setComentario(e.target.value)} className={campo(Boolean(errores.comentario))} />
          <ErrorCampo>{errores.comentario}</ErrorCampo>
        </div>
        {error && <Aviso tipo="error">{error}</Aviso>}
        <button type="button" onClick={enviar} disabled={enviando} className={btn.primario}>
          {enviando ? "Enviando..." : "Enviar calificación"}
        </button>
      </div>
    </Tarjeta>
  );
}

export default function ListaCalificaciones({ pendientes, calificadas }) {
  const [gracias, setGracias] = useState(null);

  return (
    <div className="space-y-8">
      {gracias && <Aviso tipo="exito">{gracias}</Aviso>}

      <section className="space-y-4" aria-labelledby="titulo-por-calificar">
        <h2 id="titulo-por-calificar" className="text-lg font-semibold text-slate-900">Por calificar</h2>
        {pendientes.length === 0 ? (
          <Tarjeta>
            <Vacio icono="ordenes" titulo="No tienes órdenes por calificar.">
              Cuando una de tus órdenes se cierre, podrás calificarla aquí.
            </Vacio>
          </Tarjeta>
        ) : (
          pendientes.map((o) => <FormularioCalificacion key={o.id} orden={o} alExito={setGracias} />)
        )}
      </section>

      <section className="space-y-4" aria-labelledby="titulo-ya-calificadas">
        <h2 id="titulo-ya-calificadas" className="text-lg font-semibold text-slate-900">Ya calificadas</h2>
        {calificadas.length === 0 ? (
          <Tarjeta>
            <Vacio icono="ordenes" titulo="Aún no has calificado ninguna orden." />
          </Tarjeta>
        ) : (
          calificadas.map((o) => (
            <Tarjeta key={o.id}>
              <p className="font-semibold tabular-nums text-slate-900">{o.codigo}</p>
              <p className="text-sm text-slate-500">{o.averia.tipo || "Avería"} · {o.averia.codigo}</p>
              <p className="mt-3 flex items-center gap-1 text-sm text-slate-600">
                Tu calificación:
                <Estrellas puntaje={o.puntaje} />
                <span className="sr-only">{o.puntaje} de 5</span>
              </p>
              {o.comentario && <p className="mt-2 text-sm text-slate-500">“{o.comentario}”</p>}
            </Tarjeta>
          ))
        )}
      </section>
    </div>
  );
}
