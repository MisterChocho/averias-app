"use client";

import { useActionState, useState } from "react";
import Link from "next/link";
import Icono from "@/components/Icono";
import { Insignia, Tabla, btn, campo } from "@/components/ui";
import { mostrarImporte, mostrarPeriodo } from "@/lib/cargos-garantia";
import { aprobarCargo } from "./actions";
import { anularCargo } from "./anular";
import { mantenerCargo, revertirAprobacion } from "./reclamos";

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

function BotonAnularCargo({ cargo }) {
  const [abierto, setAbierto] = useState(false);
  const [estado, anular, pendiente] = useActionState(anularCargo.bind(null, cargo.id), null);

  if (estado?.anulado) return <Insignia tono="gris" punto>Anulado</Insignia>;
  if (!abierto) {
    return (
      <button type="button" onClick={() => setAbierto(true)} className={btn.enlace}>
        Anular cargo
      </button>
    );
  }
  return (
    <form action={anular} className="w-56 space-y-1.5 whitespace-normal" aria-busy={pendiente}>
      <label htmlFor={`anular-${cargo.id}`} className="text-xs font-medium text-slate-700">Motivo de la anulación</label>
      <textarea id={`anular-${cargo.id}`} name="motivo" rows={2} minLength={10} maxLength={300} required
        defaultValue={cargo.reclamo_cliente ? "Reclamo del cliente aceptado." : cargo.reporte_tecnico ? "Error reportado por el técnico." : ""} className={campo(Boolean(estado?.error))} />
      <div className="flex gap-2">
        <button type="submit" disabled={pendiente} className={btn.peligro}>{pendiente ? "Anulando…" : "Anular"}</button>
        <button type="button" disabled={pendiente} onClick={() => setAbierto(false)} className={btn.chicoSecundario}>Volver</button>
      </div>
      {estado?.error && <p role="alert" className="text-xs text-red-700">{estado.error}</p>}
    </form>
  );
}

function BotonMantenerCargo({ cargo }) {
  const [abierto, setAbierto] = useState(false);
  const [estado, mantener, pendiente] = useActionState(mantenerCargo.bind(null, cargo.id), null);

  if (estado?.mantenido) return <Insignia tono="verde" punto>Cargo mantenido</Insignia>;
  if (!abierto) {
    return (
      <button type="button" onClick={() => setAbierto(true)} className={btn.chico}>
        <Icono nombre="check" className="size-4" />
        Mantener cargo
      </button>
    );
  }
  return (
    <form action={mantener} className="w-56 space-y-1.5 whitespace-normal" aria-busy={pendiente}>
      <label htmlFor={`mantener-${cargo.id}`} className="text-xs font-medium text-slate-700">Respuesta al cliente</label>
      <textarea id={`mantener-${cargo.id}`} name="respuesta" rows={2} minLength={10} maxLength={300} required
        defaultValue="Revisamos la evidencia de la atención y el cargo corresponde." className={campo(Boolean(estado?.error))} />
      <div className="flex gap-2">
        <button type="submit" disabled={pendiente} className={btn.primario}>{pendiente ? "Enviando…" : "Mantener y aprobar"}</button>
        <button type="button" disabled={pendiente} onClick={() => setAbierto(false)} className={btn.chicoSecundario}>Volver</button>
      </div>
      {estado?.error && <p role="alert" className="text-xs text-red-700">{estado.error}</p>}
    </form>
  );
}

function BotonRevertir({ cargo }) {
  const [estado, revertir, pendiente] = useActionState(revertirAprobacion.bind(null, cargo.id), null);

  if (estado?.revertido) return <Insignia tono="gris" punto>Aprobación revertida</Insignia>;
  return (
    <form action={revertir} aria-busy={pendiente}>
      <button type="submit" disabled={pendiente} className={btn.enlace}>{pendiente ? "Revirtiendo…" : "Revertir aprobación"}</button>
      {estado?.error && <p role="alert" className="max-w-44 whitespace-normal text-xs text-red-700">{estado.error}</p>}
    </form>
  );
}

export default function TablaCargos({ cargos }) {
  return (
    <Tabla columnas={["Orden", "Técnico", "DNI / RUC", "Motivo", "Importe", "Periodo", "Facturación"]}>
      {cargos.map((cargo) => (
        <tr key={cargo.id}>
          <th scope="row" className="whitespace-nowrap p-4 text-left font-medium">
            <div className="flex flex-col items-start gap-1.5">
              <span>{cargo.codigo_orden}</span>
              <Link href={`/gerente/evidencias?orden=${encodeURIComponent(cargo.codigo_orden)}`} className={btn.enlace}>
                <Icono nombre="ojo" className="size-4" />
                Ver evidencia
              </Link>
              {cargo.anulado_en
                ? <Insignia tono="gris" punto>Anulado</Insignia>
                : cargo.aprobado_en || cargo.numero_recibo
                  ? (
                    <>
                      <Insignia tono="verde" punto>Aprobado</Insignia>
                      {!cargo.numero_recibo && <BotonRevertir cargo={cargo} />}
                      {cargo.reclamo_cliente && !cargo.numero_recibo && <BotonAnularCargo cargo={cargo} />}
                    </>
                  )
                  : cargo.reclamo_cliente
                    ? (
                      <>
                        <BotonMantenerCargo cargo={cargo} />
                        <BotonAnularCargo cargo={cargo} />
                      </>
                    )
                    : (
                      <>
                        <BotonAprobarCargo cargo={cargo} />
                        <BotonAnularCargo cargo={cargo} />
                      </>
                    )}
            </div>
          </th>
          <td className="whitespace-nowrap p-4">{cargo.tecnico || "—"}</td>
          <td className="p-4 tabular-nums">{cargo.documento}</td>
          <td className="min-w-32 whitespace-normal p-4">
            {cargo.motivo}
            {!cargo.anulado_en && (cargo.reporte_tecnico || cargo.reclamo_cliente) && (
              <div className="mt-2 space-y-1 rounded-lg bg-amber-50 p-2 text-xs text-amber-800">
                {cargo.reporte_tecnico && <p><strong>Técnico:</strong> {cargo.reporte_tecnico}</p>}
                {cargo.reclamo_cliente && <p><strong>Cliente:</strong> {cargo.reclamo_cliente}</p>}
              </div>
            )}
            {!cargo.anulado_en && cargo.respuesta_reclamo && (
              <p className="mt-2 text-xs text-slate-500">Respuesta al cliente: {cargo.respuesta_reclamo}</p>
            )}
            {cargo.motivo_anulacion && (
              <p className="mt-2 text-xs text-slate-500">Anulado: {cargo.motivo_anulacion}</p>
            )}
          </td>
          <td className="whitespace-nowrap p-4 tabular-nums">{mostrarImporte(cargo.importe)}</td>
          <td className="whitespace-nowrap p-4">{mostrarPeriodo(cargo.periodo_recibo ?? cargo.periodo_previsto)}</td>
          <td className="p-4">
            <Insignia tono={cargo.anulado_en ? "gris" : cargo.numero_recibo ? "verde" : cargo.reclamo_cliente ? "ambar" : cargo.aprobado_en ? "azul" : cargo.reporte_tecnico ? "ambar" : "gris"} punto>
              {cargo.anulado_en ? "No se factura" : cargo.numero_recibo ? "Recibo vinculado" : cargo.reclamo_cliente ? "Reclamado por el cliente" : cargo.aprobado_en ? "Listo para facturación" : cargo.reporte_tecnico ? "Reportado por el técnico" : "En revisión"}
            </Insignia>
            {cargo.numero_recibo && <p className="mt-1 break-all text-xs text-slate-600">{cargo.numero_recibo}</p>}
          </td>
        </tr>
      ))}
    </Tabla>
  );
}
