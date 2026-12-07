"use client";

// HU15 · «¿Se resolvió tu problema?» al final de cada guía de autoatención.
import { useState, useTransition } from "react";
import { confirmarGuiaResuelta } from "./actions";
import { Aviso, btn } from "@/components/ui";

export default function ConfirmarGuia({ tipoId }) {
  const [respuesta, setRespuesta] = useState(null);
  const [error, setError] = useState(null);
  const [enviando, startTransition] = useTransition();

  function resuelto() {
    setError(null);
    startTransition(async () => {
      const r = await confirmarGuiaResuelta({ tipoId });
      if (!r.ok) {
        setError(r.error);
        return;
      }
      setRespuesta("si");
    });
  }

  if (respuesta === "si") {
    return (
      <div className="mt-4">
        <Aviso tipo="info">¡Qué bueno! Registramos que la guía resolvió tu problema.</Aviso>
      </div>
    );
  }

  if (respuesta === "no") {
    return (
      <p className="mt-4 text-sm text-slate-600">
        Lamentamos que siga igual. Repórtalo con el botón de abajo y un agente te atenderá.
      </p>
    );
  }

  return (
    <div className="mt-4 border-t border-slate-200/70 pt-4">
      <p className="text-sm font-medium text-slate-800">¿Se resolvió tu problema?</p>
      <div className="mt-3 flex flex-wrap gap-3">
        <button type="button" disabled={enviando} onClick={resuelto} className={btn.chico}>
          Sí, se resolvió
        </button>
        <button type="button" disabled={enviando} onClick={() => setRespuesta("no")} className={btn.chicoSecundario}>
          No, sigue igual
        </button>
      </div>
      {error && (
        <div className="mt-3">
          <Aviso tipo="error">{error}</Aviso>
        </div>
      )}
    </div>
  );
}