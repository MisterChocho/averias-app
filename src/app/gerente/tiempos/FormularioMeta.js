"use client";

// HU21 · Meta de tiempo de solución: el gerente define las horas máximas del tiempo promedio total
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { guardarMeta } from "./actions";
import { Aviso, Etiqueta, btn, campo } from "@/components/ui";

export default function FormularioMeta({ metaActual }) {
  const router = useRouter();
  const [horas, setHoras] = useState(metaActual === null || metaActual === undefined ? "" : String(metaActual));
  const [error, setError] = useState(null);
  const [exito, setExito] = useState(null);
  const [guardando, startTransition] = useTransition();

  function guardar(ev) {
    ev.preventDefault();
    setError(null);
    setExito(null);
    startTransition(async () => {
      const r = await guardarMeta({ horas });
      if (!r.ok) return setError(r.error);
      setExito(r.mensaje);
      router.refresh();
    });
  }

  return (
    <form onSubmit={guardar} noValidate className="space-y-3">
      <div className="gerencia-filtros">
        <div>
          <Etiqueta htmlFor="meta-horas">Meta de tiempo total (horas)</Etiqueta>
          <input
            id="meta-horas"
            type="text"
            inputMode="decimal"
            value={horas}
            onChange={(e) => {
              setHoras(e.target.value);
              setError(null);
              setExito(null);
            }}
            disabled={guardando}
            className={campo(Boolean(error))}
          />
        </div>
        <div className="gerencia-filtros-acciones">
          <button type="submit" disabled={guardando} className={btn.primario}>
            {guardando ? "Guardando..." : "Guardar meta"}
          </button>
        </div>
      </div>
      {error && <Aviso tipo="error">{error}</Aviso>}
      {exito && <Aviso tipo="info">{exito}</Aviso>}
    </form>
  );
}