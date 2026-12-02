"use client";

import { useActionState } from "react";
import Icono from "@/components/Icono";
import { Insignia, Tabla, btn } from "@/components/ui";
import { mostrarImporte, mostrarPeriodo } from "@/lib/cargos-garantia";
import { aprobarCargo } from "./actions";

function BotonAprobarCargo({ cargo }) {
  const [estado, aprobar, pendiente] = useActionState(aprobarCargo.bind(null, cargo.id), null);

  if (estado?.aprobado) return <Insignia tono="verde" punto>Aprobado</Insignia>;
  return (
    <form action={aprobar} className="space-y-1" aria-busy={pendiente}>
      <button type="submit" className={btn.chico} disabled={pendiente}
        aria-label={`Aprobar cargo de ${cargo.codigo_orden}`}>
        <Icono nombre="check" className="size-4" />
        {pendiente ? "Aprobando…" : "Aprobar cargo"}
      </button>
      {estado?.error && <p role="alert" className="max-w-44 whitespace-normal text-xs text-red-700">{estado.error}</p>}
    </form>
  );
}

export default function TablaCargos({ cargos }) {
  return (
    <Tabla columnas={["Orden", "DNI / RUC", "Motivo", "Importe", "Periodo", "Facturación"]}>
      {cargos.map((cargo) => (
        <tr key={cargo.id}>
          <th scope="row" className="whitespace-nowrap p-4 text-left font-medium">
            <div className="flex flex-col items-start gap-1.5">
              <span>{cargo.codigo_orden}</span>
              {cargo.aprobado_en || cargo.numero_recibo
                ? <Insignia tono="verde" punto>Aprobado</Insignia>
                : <BotonAprobarCargo cargo={cargo} />}
            </div>
          </th>
          <td className="p-4 tabular-nums">{cargo.documento}</td>
          <td className="min-w-32 p-4">{cargo.motivo}</td>
          <td className="whitespace-nowrap p-4 tabular-nums">{mostrarImporte(cargo.importe)}</td>
          <td className="whitespace-nowrap p-4">{mostrarPeriodo(cargo.periodo_recibo ?? cargo.periodo_previsto)}</td>
          <td className="p-4">
            <Insignia tono={cargo.numero_recibo ? "verde" : cargo.aprobado_en ? "azul" : "gris"} punto>
              {cargo.numero_recibo ? "Recibo vinculado" : cargo.aprobado_en ? "Listo para facturación" : "En revisión"}
            </Insignia>
            {cargo.numero_recibo && <p className="mt-1 break-all text-xs text-slate-600">{cargo.numero_recibo}</p>}
          </td>
        </tr>
      ))}
    </Tabla>
  );
}
