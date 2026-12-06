"use client";

import { useState, useTransition } from "react";
import { marcarAvisosLeidos } from "./avisos";
import { Aviso, btn } from "@/components/ui";

function fecha(valor) {
  return new Date(valor).toLocaleString("es-PE", { dateStyle: "short", timeStyle: "short", timeZone: "America/Lima" });
}

export default function AvisosTecnico({ avisos }) {
  const [error, setError] = useState(null);
  const [enviando, startTransition] = useTransition();
  if (!avisos?.length) return null;

  function marcar() {
    setError(null);
    startTransition(async () => {
      const r = await marcarAvisosLeidos();
      if (!r.ok) setError(r.error);
    });
  }

  return (
    <Aviso
      tipo="alerta"
      titulo={avisos.length === 1 ? "Tienes 1 aviso nuevo" : `Tienes ${avisos.length} avisos nuevos`}
      acciones={
        <button type="button" onClick={marcar} disabled={enviando} className={btn.chicoSecundario}>
          {enviando ? "Guardando..." : "Entendido"}
        </button>
      }
    >
      <ul className="mt-1 space-y-1">
        {avisos.map((a) => (
          <li key={a.id}>
            {a.mensaje} <span className="text-xs opacity-75">· {fecha(a.fecha)}</span>
          </li>
        ))}
      </ul>
      {error && <p className="mt-2 text-xs text-red-700">{error}</p>}
    </Aviso>
  );
}
