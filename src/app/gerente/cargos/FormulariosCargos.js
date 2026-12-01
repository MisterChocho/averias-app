"use client";

import { useActionState, useState, useTransition } from "react";
import Icono from "@/components/Icono";
import { Aviso, Etiqueta, Insignia, btn, campo } from "@/components/ui";
import { leerConfirmaciones, MAXIMO_ARCHIVO_RECIBOS } from "@/lib/cargos-garantia";
import { guardarTarifa, confirmarRecibos } from "./actions";

export function FormularioTarifa({ importe }) {
  const [estado, accion, guardando] = useActionState(guardarTarifa, null);

  return (
    <form action={accion} className="space-y-3">
      <div>
        <Etiqueta htmlFor="tarifa-importe">Tarifa por daño atribuible al cliente (S/)</Etiqueta>
        <input id="tarifa-importe" name="importe" inputMode="decimal" required disabled={guardando}
          defaultValue={importe ?? ""} className={campo(Boolean(estado?.error))} />
      </div>
      <div className="flex flex-wrap gap-2">
        <button type="submit" disabled={guardando} className={btn.primario}>Guardar tarifa</button>
        {importe != null && (
          <button type="submit" formNoValidate name="modo" value="desactivar" disabled={guardando} className={btn.secundario}>
            Desactivar tarifa
          </button>
        )}
      </div>
      {estado?.error && <Aviso tipo="error">{estado.error}</Aviso>}
      {estado?.mensaje && <Aviso tipo="info">{estado.mensaje}</Aviso>}
    </form>
  );
}

export function FormularioConfirmaciones({ hayPendientes }) {
  const [lote, setLote] = useState(null);
  const [estado, setEstado] = useState(null);
  const [sobreZona, setSobreZona] = useState(false);
  const [leyendo, setLeyendo] = useState(false);
  const [guardando, iniciarGuardado] = useTransition();
  const ocupado = leyendo || guardando;
  const total = lote?.confirmaciones.length ?? 0;

  async function cargar(archivo) {
    if (!archivo || ocupado) return;
    setSobreZona(false);
    setLote(null);
    setEstado(null);
    if (!/\.(csv|tsv)$/i.test(archivo.name) || archivo.size > MAXIMO_ARCHIVO_RECIBOS) {
      setEstado({ error: "Selecciona un archivo CSV o TSV de hasta 256 KB." });
      return;
    }

    setLeyendo(true);
    try {
      const texto = await archivo.text();
      const resultado = leerConfirmaciones(texto);
      if (resultado.error) setEstado(resultado);
      else setLote({ ...resultado, texto, nombre: archivo.name });
    } catch {
      setEstado({ error: "No se pudo leer el archivo. Vuelve a seleccionarlo." });
    } finally {
      setLeyendo(false);
    }
  }

  function guardar(evento) {
    evento.preventDefault();
    if (ocupado || !lote) return;
    setEstado(null);
    const datos = new FormData();
    datos.set("confirmaciones", lote.texto);
    iniciarGuardado(async () => {
      try {
        const resultado = await confirmarRecibos(null, datos);
        setEstado(resultado);
        if (!resultado.error) setLote(null);
      } catch {
        setEstado({ error: "No se pudo confirmar el lote. Vuelve a intentarlo con el mismo archivo." });
      }
    });
  }

  return (
    <form onSubmit={guardar} aria-busy={ocupado} className="space-y-4">
      <input id="archivo-recibos" type="file" accept=".csv,.tsv" disabled={ocupado}
        className="peer sr-only" aria-describedby="formato-confirmaciones"
        onChange={(evento) => {
          const [archivo] = evento.currentTarget.files;
          evento.currentTarget.value = "";
          void cargar(archivo);
        }} />
      <label htmlFor="archivo-recibos"
        onDragOver={(evento) => { evento.preventDefault(); if (!ocupado) setSobreZona(true); }}
        onDragLeave={() => setSobreZona(false)}
        onDrop={(evento) => { evento.preventDefault(); void cargar(evento.dataTransfer.files[0]); }}
        className={`flex cursor-pointer items-center gap-3 rounded-xl border border-dashed px-4 py-4 motion-safe:transition-colors peer-focus-visible:ring-2 peer-focus-visible:ring-marca-500 peer-disabled:cursor-wait ${sobreZona ? "border-marca-600 bg-marca-100" : "border-marca-300 bg-marca-50/40 hover:bg-marca-50"}`}>
        <span className="nexus-icono pointer-events-none shrink-0"><Icono nombre="documento" className="size-5" /></span>
        <span className="pointer-events-none min-w-0">
          <span className="block text-sm font-semibold text-tinta">{leyendo ? "Leyendo archivo…" : lote ? "Cambiar archivo" : "Seleccionar CSV"}</span>
          <span className="block truncate text-sm text-slate-600">{lote?.nombre ?? "También puedes arrastrarlo aquí"}</span>
        </span>
      </label>
      <p id="formato-confirmaciones" className="text-sm text-slate-600">
        El archivo de Facturación debe incluir la orden o el ID de cargo, el número de recibo y el periodo AAAA-MM.
      </p>

      {lote && (
        <div className="animar-entrada space-y-3 rounded-xl border border-marca-200 bg-white/60 p-4">
          <div className="flex flex-wrap gap-2">
            <Insignia tono="azul">{total} {total === 1 ? "fila para confirmar" : "filas para confirmar"}</Insignia>
            {lote.sinRecibo > 0 && <Insignia>{lote.sinRecibo} {lote.sinRecibo === 1 ? "fila sin recibo" : "filas sin recibo"}</Insignia>}
          </div>
          <ul aria-label="Vista previa del lote" className="divide-y divide-slate-200 text-sm">
            {lote.confirmaciones.slice(0, 3).map((fila) => (
              <li key={fila.fila} className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 py-2">
                <span className="break-all font-medium text-tinta">{fila.orden || fila.cargo_id}</span>
                <span className="break-all text-slate-600">{fila.numero_recibo} · {fila.periodo_recibo}</span>
              </li>
            ))}
          </ul>
          {total > 3 && <p className="text-xs text-slate-600">Se muestran 3 de {total} filas.</p>}
          <button type="submit" disabled={ocupado} className={btn.primario}>
            <Icono nombre="check" className="size-4" />
            {guardando ? "Registrando lote…" : "Confirmar lote"}
          </button>
        </div>
      )}
      {estado?.error && <Aviso tipo="error">{estado.error}</Aviso>}
      {estado?.mensaje && <Aviso tipo="exito">{estado.mensaje}</Aviso>}
      {hayPendientes && <a href="/gerente/cargos/exportar?plantilla=1" className={btn.enlace}>Descargar plantilla de cargos aprobados</a>}
    </form>
  );
}
