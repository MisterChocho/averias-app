"use client";

import { useActionState } from "react";
import { Aviso, Etiqueta, Insignia, btn, campo } from "@/components/ui";
import { mostrarImporte } from "@/lib/cargos-garantia";
import { guardarCobro } from "./cobros";

function FilaCobro({ cobro }) {
  const [estado, accion, guardando] = useActionState(guardarCobro, null);
  return (
    <li className="py-3">
      <form action={accion} className="flex flex-wrap items-end gap-3">
        <input type="hidden" name="id" value={cobro.id} />
        <div className="min-w-0 flex-1">
          <p className="font-medium text-slate-900">{cobro.concepto}</p>
          <div className="mt-1">
            {cobro.activo ? <Insignia tono="verde" punto>Activo</Insignia> : <Insignia tono="gris" punto>Desactivado</Insignia>}
          </div>
        </div>
        <div className="w-28">
          <Etiqueta htmlFor={`cobro-${cobro.id}`}>Importe (S/)</Etiqueta>
          <input id={`cobro-${cobro.id}`} name="importe" inputMode="decimal" defaultValue={cobro.importe}
            disabled={guardando} className={campo(Boolean(estado?.error))} aria-label={`Importe de ${cobro.concepto} (${mostrarImporte(cobro.importe)})`} />
        </div>
        <button type="submit" disabled={guardando} className={btn.chicoSecundario}>Guardar</button>
        {cobro.activo && (
          <button type="submit" name="modo" value="desactivar" formNoValidate disabled={guardando} className={btn.chicoSecundario}>
            Desactivar
          </button>
        )}
      </form>
      {estado?.error && <div className="mt-2"><Aviso tipo="error">{estado.error}</Aviso></div>}
    </li>
  );
}

export default function ListaCobros({ cobros }) {
  const [estado, accion, guardando] = useActionState(guardarCobro, null);
  return (
    <div className="space-y-4">
      {cobros.length === 0 ? (
        <p className="text-sm text-slate-600">Todavía no hay cobros. Agrega el primero para que el técnico lo elija al cerrar una orden.</p>
      ) : (
        <ul className="divide-y divide-slate-100">
          {cobros.map((c) => <FilaCobro key={c.id} cobro={c} />)}
        </ul>
      )}
      <form action={accion} className="flex flex-wrap items-end gap-3 border-t border-slate-100 pt-4">
        <div className="min-w-[12rem] flex-1">
          <Etiqueta htmlFor="cobro-nuevo-concepto">Nuevo cobro</Etiqueta>
          <input id="cobro-nuevo-concepto" name="concepto" required maxLength={80} placeholder="Cambio de router"
            disabled={guardando} className={campo(Boolean(estado?.error))} />
        </div>
        <div className="w-28">
          <Etiqueta htmlFor="cobro-nuevo-importe">Importe (S/)</Etiqueta>
          <input id="cobro-nuevo-importe" name="importe" required inputMode="decimal" disabled={guardando} className={campo(Boolean(estado?.error))} />
        </div>
        <button type="submit" disabled={guardando} className={btn.primario}>Agregar</button>
      </form>
      {estado?.error && <Aviso tipo="error">{estado.error}</Aviso>}
      {estado?.mensaje && <Aviso tipo="info">{estado.mensaje}</Aviso>}
    </div>
  );
}
