"use client";

import { useActionState, useState } from "react";
import { reportarCargo } from "./actions";
import { Aviso, btn, campo } from "@/components/ui";

export default function ReportarCargo({ cargoId }) {
  const [abierto, setAbierto] = useState(false);
  const [estado, reportar, pendiente] = useActionState(reportarCargo.bind(null, cargoId), null);

  if (estado?.reportado) {
    return <Aviso tipo="exito">Reporte enviado. El gerente lo verá antes de aprobar el cargo.</Aviso>;
  }
  if (!abierto) {
    return (
      <button type="button" onClick={() => setAbierto(true)} className={btn.chicoSecundario}>
        Reportar error en el cargo
      </button>
    );
  }
  return (
    <form action={reportar} className="space-y-2" aria-busy={pendiente}>
      <label htmlFor={`reporte-${cargoId}`} className="text-sm font-medium text-slate-700">¿Qué está mal en este cargo?</label>
      <textarea id={`reporte-${cargoId}`} name="motivo" rows={3} minLength={10} maxLength={300} required
        placeholder="Ej.: El daño no fue del cliente; el router venía de fábrica con la falla."
        className={campo(Boolean(estado?.error))} />
      <div className="flex gap-2">
        <button type="submit" disabled={pendiente} className={btn.chico}>{pendiente ? "Enviando…" : "Enviar reporte"}</button>
        <button type="button" disabled={pendiente} onClick={() => setAbierto(false)} className={btn.chicoSecundario}>Cancelar</button>
      </div>
      {estado?.error && <p role="alert" className="text-sm text-red-700">{estado.error}</p>}
    </form>
  );
}
