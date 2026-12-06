"use client";

import { useState, useTransition } from "react";
import { devolverOrden } from "./devolver";
import { btn } from "@/components/ui";

export default function DevolverOrden({ ordenId, codigo }) {
  const [confirmando, setConfirmando] = useState(false);
  const [error, setError] = useState(null);
  const [enviando, startTransition] = useTransition();

  function devolver() {
    setError(null);
    startTransition(async () => {
      const r = await devolverOrden(ordenId);
      if (!r.ok) {
        setConfirmando(false);
        setError(r.error);
      }
    });
  }

  if (!confirmando) {
    return (
      <span className="mr-auto">
        <button type="button" onClick={() => setConfirmando(true)} className={btn.enlace}>Devolver orden</button>
        {error && <span className="ml-2 text-xs text-red-600">{error}</span>}
      </span>
    );
  }
  return (
    <span className="mr-auto flex flex-wrap items-center gap-2 text-sm text-slate-700">
      ¿Devolver {codigo}? Volverá a disponibles para otro técnico.
      <button type="button" onClick={devolver} disabled={enviando} className={btn.chicoSecundario}>
        {enviando ? "Devolviendo..." : "Sí, devolver"}
      </button>
      <button type="button" onClick={() => setConfirmando(false)} disabled={enviando} className={btn.enlace}>No</button>
    </span>
  );
}
