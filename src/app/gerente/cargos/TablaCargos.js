"use client";

import { useActionState, useEffect, useRef, useState, useTransition } from "react";
import Icono from "@/components/Icono";
import { Aviso, Etiqueta, Insignia, Tabla, btn, campo } from "@/components/ui";
import { mostrarImporte, mostrarPeriodo } from "@/lib/cargos-garantia";
import { aprobarCargo, registrarRecibo } from "./actions";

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
  const dialogo = useRef(null);
  const numeroRecibo = useRef(null);
  const [seleccionado, setSeleccionado] = useState(null);
  const [mensaje, setMensaje] = useState(null);
  const [error, setError] = useState(null);
  const [guardando, iniciarGuardado] = useTransition();

  useEffect(() => {
    if (!seleccionado || dialogo.current.open) return;
    dialogo.current.showModal();
    numeroRecibo.current.focus();
  }, [seleccionado]);

  function abrir(cargo) {
    setSeleccionado(cargo);
    setMensaje(null);
    setError(null);
  }

  function cerrar() {
    dialogo.current.close();
    setSeleccionado(null);
  }

  function guardar(evento) {
    evento.preventDefault();
    if (guardando) return;
    const datos = new FormData(evento.currentTarget);
    setError(null);
    iniciarGuardado(async () => {
      try {
        const resultado = await registrarRecibo(seleccionado.id, datos);
        if (resultado.error) {
          setError(resultado.error);
          return;
        }
        cerrar();
        setMensaje(`${seleccionado.codigo_orden} · ${resultado.mensaje}`);
      } catch {
        setError("No se pudo guardar el recibo. Intenta nuevamente.");
      }
    });
  }

  return (
    <div className="space-y-4">
      {mensaje && <Aviso tipo="exito">{mensaje}</Aviso>}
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
              {cargo.aprobado_en && !cargo.numero_recibo && (
                <button type="button" className={`${btn.enlace} mt-1.5 whitespace-nowrap`} aria-haspopup="dialog"
                  aria-label={`Registrar recibo de ${cargo.codigo_orden}`} onClick={() => abrir(cargo)}>
                  Registrar recibo
                </button>
              )}
            </td>
          </tr>
        ))}
      </Tabla>

      <dialog ref={dialogo} className="orsted-ventana orsted-confirmacion" aria-labelledby="titulo-registrar-recibo"
        onCancel={(evento) => {
          evento.preventDefault();
          if (!guardando) cerrar();
        }}>
        {seleccionado && (
          <form onSubmit={guardar} aria-busy={guardando}>
            <div className="space-y-5 p-5 sm:p-6">
              <div className="flex items-start gap-3">
                <span className="nexus-icono shrink-0"><Icono nombre="documento" className="size-5" /></span>
                <div>
                  <h2 id="titulo-registrar-recibo" className="text-xl font-semibold">Registrar recibo</h2>
                  <p className="mt-1 text-sm text-slate-600">{seleccionado.codigo_orden} · {mostrarImporte(seleccionado.importe)}</p>
                </div>
              </div>
              <div>
                <Etiqueta htmlFor="numero-recibo-directo" obligatorio>Número de recibo</Etiqueta>
                <input ref={numeroRecibo} id="numero-recibo-directo" name="numero_recibo" required maxLength={60}
                  disabled={guardando} placeholder="Ej. F001-234" className={campo(false)} />
              </div>
              <div>
                <Etiqueta htmlFor="periodo-recibo-directo" obligatorio>Periodo del recibo</Etiqueta>
                <input id="periodo-recibo-directo" name="periodo_recibo" type="month" required
                  defaultValue={seleccionado.periodo_previsto.slice(0, 7)} min={seleccionado.periodo_previsto.slice(0, 7)}
                  placeholder="AAAA-MM" disabled={guardando} className={campo(false)} aria-describedby="ayuda-periodo-recibo" />
                <p id="ayuda-periodo-recibo" className="mt-1 text-sm text-slate-600">Ajusta el periodo si el recibo corresponde a otro mes.</p>
              </div>
              {error && <Aviso tipo="error">{error}</Aviso>}
            </div>
            <div className="flex flex-wrap justify-end gap-2 border-t border-slate-100 bg-slate-50 px-5 py-4 sm:px-6">
              <button type="button" onClick={cerrar} disabled={guardando} className={btn.secundario}>Volver</button>
              <button type="submit" disabled={guardando} className={btn.primario}>{guardando ? "Guardando…" : "Vincular recibo"}</button>
            </div>
          </form>
        )}
      </dialog>
    </div>
  );
}
