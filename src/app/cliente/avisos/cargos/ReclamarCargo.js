"use client";

import { useActionState, useState } from "react";
import { reclamarCargo } from "./reclamar";
import { Aviso, btn, campo } from "@/components/ui";

export default function ReclamarCargo({ cargoId }) {
  const [abierto, setAbierto] = useState(false);
  const [estado, reclamar, pendiente] = useActionState(reclamarCargo.bind(null, cargoId), null);

  if (estado?.reclamado) return <Aviso tipo="exito">Reclamo enviado. El gerente lo revisará antes de aprobarlo.</Aviso>;
  if (!abierto) {
    return (
      <button type="button" onClick={() => setAbierto(true)} className={btn.chicoSecundario}>
        No estoy de acuerdo con este cargo
      </button>
    );
  }
  return (
    <form action={reclamar} className="space-y-2" aria-busy={pendiente}>
      <label htmlFor={`reclamo-${cargoId}`} className="text-sm font-medium text-slate-700">¿Por qué no estás de acuerdo?</label>
      <textarea id={`reclamo-${cargoId}`} name="motivo" rows={3} minLength={10} maxLength={300} required className={campo(Boolean(estado?.error))} />
      <div className="flex gap-2">
        <button type="submit" disabled={pendiente} className={btn.chico}>{pendiente ? "Enviando…" : "Enviar reclamo"}</button>
        <button type="button" disabled={pendiente} onClick={() => setAbierto(false)} className={btn.chicoSecundario}>Cancelar</button>
      </div>
      {estado?.error && <p role="alert" className="text-sm text-red-700">{estado.error}</p>}
    </form>
  );
}
