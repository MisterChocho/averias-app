"use client";

// HU05 · Registrar valoración del cliente (JOJO-72 frontend) — Sneider Araneda
// Puntaje 1 a 5 o «El cliente no desea valorar». Comentario obligatorio si es 1 o 2.
// Una sola valoración por avería: si ya existe, se muestra en solo lectura.
import { useState, useTransition } from "react";
import Link from "next/link";
import { registrarValoracion } from "./actions";

export default function FormularioValoracion({ averia, existente }) {
  const [puntaje, setPuntaje] = useState(0);
  const [noDesea, setNoDesea] = useState(false);
  const [comentario, setComentario] = useState("");
  const [errores, setErrores] = useState({});
  const [error, setError] = useState(null);
  const [confirmando, setConfirmando] = useState(false);
  const [guardada, setGuardada] = useState(false);
  const [enviando, startTransition] = useTransition();

  const ficha = (
    <div className="rounded-xl border border-slate-200 bg-white p-4 text-sm text-slate-700">
      <p>
        <strong>{averia.codigo}</strong> · {averia.tipo} · Cliente: {averia.cliente}
      </p>
      <p className="mt-1 text-slate-600">{averia.descripcion}</p>
    </div>
  );

  // Ya valorada: solo lectura (no se edita ni se elimina)
  if (existente || guardada) {
    return (
      <div className="space-y-4">
        {ficha}
        <div className="space-y-2 rounded-xl border border-emerald-200 bg-emerald-50 p-5 text-sm text-emerald-800">
          <p>
            {guardada ? "Valoración registrada correctamente." : "Esta avería ya tiene una valoración registrada."}
          </p>
          {existente && (
            <p>
              {existente.no_desea ? "El cliente no desea valorar." : `Puntaje: ${existente.puntaje} de 5.`}
              {existente.comentario ? ` Comentario: ${existente.comentario}` : ""}
            </p>
          )}
          <Link href="/agente/averias" className="inline-block font-medium text-blue-700 hover:underline">
            Volver a averías
          </Link>
        </div>
      </div>
    );
  }

  function validar() {
    const e = {};
    if (!noDesea && !puntaje) e.puntaje = "Elige un puntaje del 1 al 5 o «El cliente no desea valorar».";
    if (!noDesea && puntaje && puntaje <= 2 && !comentario.trim()) {
      e.comentario = "El comentario es obligatorio cuando el puntaje es 1 o 2.";
    }
    return e;
  }

  function pedirConfirmacion(ev) {
    ev.preventDefault();
    setError(null);
    const e = validar();
    setErrores(e);
    if (Object.keys(e).length === 0) setConfirmando(true);
  }

  function guardar() {
    startTransition(async () => {
      const r = await registrarValoracion({ averiaId: averia.id, puntaje, noDesea, comentario });
      if (!r.ok) {
        setConfirmando(false);
        setErrores(r.errores || {});
        setError(r.error);
        return;
      }
      setGuardada(true);
    });
  }

  const claseComentario = `mt-1 w-full rounded-md border px-3 py-2 text-sm focus:outline-none ${
    errores.comentario ? "border-red-500 bg-red-50" : "border-slate-300 focus:border-blue-600"
  }`;

  return (
    <form onSubmit={pedirConfirmacion} className="space-y-5">
      {ficha}

      <fieldset className="space-y-3">
        <legend className="text-sm font-medium text-slate-700">
          Puntaje <span className="text-red-600">*</span>
        </legend>
        <div className="flex flex-wrap gap-2">
          {[1, 2, 3, 4, 5].map((n) => (
            <button
              key={n}
              type="button"
              disabled={noDesea}
              onClick={() => {
                setPuntaje(n);
                setConfirmando(false);
              }}
              aria-pressed={puntaje === n}
              className={`h-10 w-10 rounded-md border text-sm font-medium disabled:opacity-40 ${
                puntaje === n
                  ? "border-blue-600 bg-blue-600 text-white"
                  : "border-slate-300 bg-white text-slate-700 hover:bg-slate-50"
              }`}
            >
              {n}
            </button>
          ))}
        </div>
        <label className="flex items-center gap-2 text-sm text-slate-700">
          <input
            type="checkbox"
            checked={noDesea}
            onChange={(e) => {
              setNoDesea(e.target.checked);
              if (e.target.checked) setPuntaje(0);
              setConfirmando(false);
            }}
          />
          El cliente no desea valorar
        </label>
        {errores.puntaje && <p className="text-sm text-red-600">{errores.puntaje}</p>}
      </fieldset>

      <div>
        <label htmlFor="comentario" className="block text-sm font-medium text-slate-700">
          Comentario{" "}
          {!noDesea && puntaje > 0 && puntaje <= 2 ? (
            <span className="text-red-600">*</span>
          ) : (
            <span className="text-slate-400">(opcional)</span>
          )}
        </label>
        <textarea
          id="comentario"
          rows={3}
          value={comentario}
          onChange={(e) => {
            setComentario(e.target.value);
            setConfirmando(false);
          }}
          className={claseComentario}
        />
        {errores.comentario && <p className="mt-1 text-sm text-red-600">{errores.comentario}</p>}
      </div>

      {error && <p className="rounded-md bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>}

      {confirmando ? (
        <div className="space-y-3 rounded-xl border border-blue-200 bg-blue-50 p-4">
          <p className="text-sm text-blue-900">
            ¿Guardar la valoración? Después no se podrá editar ni eliminar.
          </p>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={guardar}
              disabled={enviando}
              className="rounded-md bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-50"
            >
              {enviando ? "Guardando…" : "Confirmar"}
            </button>
            <button
              type="button"
              onClick={() => setConfirmando(false)}
              disabled={enviando}
              className="rounded-md border border-slate-300 bg-white px-4 py-2 text-sm text-slate-700 hover:bg-slate-50"
            >
              Volver
            </button>
          </div>
        </div>
      ) : (
        <button
          type="submit"
          className="rounded-md bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700"
        >
          Guardar valoración
        </button>
      )}
    </form>
  );
}
