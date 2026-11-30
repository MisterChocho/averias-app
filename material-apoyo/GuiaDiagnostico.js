"use client";

// HU04 · Guía de diagnóstico y solución (JOJO-65 frontend) — Sneider Araneda
// Muestra los pasos numerados, uno por vez, y al final pide el resultado: Resuelta / No resuelta.
import { useEffect, useRef, useState, useTransition } from "react";
import Link from "next/link";
import { iniciarGuia, guardarPaso, finalizarGuia, derivarATecnico } from "./actions";

export default function GuiaDiagnostico({ averia, guia }) {
  const total = guia ? guia.pasos.length : 0;
  // Si la llamada se cortó antes, se retoma desde el último paso registrado
  const pasoInicial = Math.min(Math.max(averia.ultimoPaso || 1, 1), Math.max(total, 1));
  const [indice, setIndice] = useState(pasoInicial);
  const [error, setError] = useState(null);
  const [final, setFinal] = useState(null); // { resultado } o { derivada: true }
  const [enviando, startTransition] = useTransition();
  const iniciada = useRef(false);

  // Al abrir la guía la avería pasa a «En diagnóstico» (solo si hay guía que seguir)
  useEffect(() => {
    if (iniciada.current || !guia || averia.estado !== "Reportada") return;
    iniciada.current = true;
    iniciarGuia(averia.id).then((r) => {
      if (!r.ok) setError(r.error);
    });
  }, [averia.id, averia.estado, guia]);

  function irAlPaso(nuevo) {
    setIndice(nuevo);
    setError(null);
    guardarPaso(averia.id, nuevo);
  }

  function terminar(resultado) {
    setError(null);
    startTransition(async () => {
      const r = await finalizarGuia(averia.id, resultado);
      if (!r.ok) return setError(r.error);
      setFinal({ resultado });
    });
  }

  function derivar() {
    setError(null);
    startTransition(async () => {
      const r = await derivarATecnico(averia.id);
      if (!r.ok) return setError(r.error);
      setFinal({ resultado: "No resuelta", derivada: true });
    });
  }

  const ficha = (
    <div className="rounded-xl border border-slate-200 bg-white p-4 text-sm text-slate-700">
      <p>
        <strong>{averia.codigo}</strong> · {averia.tipo} · Cliente: {averia.cliente}
      </p>
      <p className="mt-1 text-slate-600">{averia.descripcion}</p>
    </div>
  );

  // Resultado final
  if (final) {
    return (
      <div className="space-y-4">
        {ficha}
        {final.resultado === "Resuelta" ? (
          <div className="space-y-3 rounded-xl border border-emerald-200 bg-emerald-50 p-5">
            <p className="text-emerald-800">
              La avería <strong>{averia.codigo}</strong> quedó <strong>Resuelta</strong> por teléfono.
            </p>
            <Link
              href={`/agente/averias/valoracion?averia=${averia.id}`}
              className="inline-block rounded-md bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700"
            >
              Registrar valoración del cliente
            </Link>
          </div>
        ) : (
          <div className="space-y-3 rounded-xl border border-amber-200 bg-amber-50 p-5">
            <p className="text-amber-800">
              La avería <strong>{averia.codigo}</strong> quedó <strong>No resuelta</strong>.
              Se debe generar una orden para un técnico.
            </p>
            <Link
              href={`/agente/ordenes/nueva?averia=${averia.id}`}
              className="inline-block rounded-md bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700"
            >
              Generar orden para técnico
            </Link>
          </div>
        )}
      </div>
    );
  }

  // El tipo de avería no tiene guía
  if (!guia) {
    return (
      <div className="space-y-4">
        {ficha}
        <div className="space-y-3 rounded-xl border border-amber-200 bg-amber-50 p-5">
          <p className="text-amber-800">No hay guía disponible para este tipo de avería</p>
          {error && <p className="text-sm text-red-700">{error}</p>}
          <button
            type="button"
            onClick={derivar}
            disabled={enviando}
            className="rounded-md bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-50"
          >
            {enviando ? "Derivando…" : "Derivar a técnico"}
          </button>
        </div>
      </div>
    );
  }

  const paso = guia.pasos[indice - 1];
  const esUltimo = indice === total;

  return (
    <div className="space-y-4">
      {ficha}
      <div className="rounded-xl border border-slate-200 bg-white p-5">
        <p className="text-sm font-medium text-slate-500">
          {guia.titulo} · Paso {indice} de {total}
        </p>
        <p className="mt-3 text-lg text-slate-900">
          <span className="mr-2 font-semibold text-blue-700">{paso.orden}.</span>
          {paso.instruccion}
        </p>

        {averia.ultimoPaso > 1 && indice === averia.ultimoPaso && (
          <p className="mt-3 text-xs text-slate-500">Retomando desde el último paso registrado.</p>
        )}

        <div className="mt-5 flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => irAlPaso(indice - 1)}
            disabled={indice === 1 || enviando}
            className="rounded-md border border-slate-300 px-4 py-2 text-sm text-slate-700 hover:bg-slate-50 disabled:opacity-40"
          >
            Paso anterior
          </button>
          {!esUltimo && (
            <button
              type="button"
              onClick={() => irAlPaso(indice + 1)}
              disabled={enviando}
              className="rounded-md bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-50"
            >
              Siguiente paso
            </button>
          )}
        </div>
      </div>

      {error && <p className="rounded-md bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>}

      {/* El resultado se puede indicar en cualquier momento (la falla puede resolverse antes) */}
      <div className="rounded-xl border border-slate-200 bg-slate-50 p-5">
        <p className="text-sm font-medium text-slate-700">Resultado de la guía</p>
        <div className="mt-3 flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => terminar("Resuelta")}
            disabled={enviando}
            className="rounded-md bg-emerald-600 px-4 py-2 text-sm font-medium text-white hover:bg-emerald-700 disabled:opacity-50"
          >
            Resuelta
          </button>
          <button
            type="button"
            onClick={() => terminar("No resuelta")}
            disabled={enviando}
            className="rounded-md bg-red-600 px-4 py-2 text-sm font-medium text-white hover:bg-red-700 disabled:opacity-50"
          >
            No resuelta
          </button>
        </div>
      </div>
    </div>
  );
}
