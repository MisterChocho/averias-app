"use client";

import { useActionState, useState } from "react";
import { Aviso, Etiqueta, btn, campo } from "@/components/ui";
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

export function FormularioConfirmaciones() {
  const [estado, accion, guardando] = useActionState(confirmarRecibos, null);
  const [texto, setTexto] = useState("");

  return (
    <form action={accion} className="space-y-3">
      <div>
        <Etiqueta htmlFor="confirmaciones">Confirmaciones de facturación</Etiqueta>
        <textarea id="confirmaciones" name="confirmaciones" required rows={4} maxLength={65_000} disabled={guardando}
          value={texto} onChange={(evento) => setTexto(evento.target.value)}
          placeholder="cargo_id,numero_recibo,periodo_recibo" className={campo(Boolean(estado?.error))}
          aria-describedby="formato-confirmaciones" />
        <p id="formato-confirmaciones" className="mt-1 text-sm text-slate-600">
          Pega una fila por cargo con el ID del CSV, el número de recibo y el periodo en formato AAAA-MM.
        </p>
      </div>
      <button type="submit" disabled={guardando} className={btn.primario}>
        {guardando ? "Registrando…" : "Vincular a recibos"}
      </button>
      {estado?.error && <Aviso tipo="error">{estado.error}</Aviso>}
      {estado?.mensaje && <Aviso tipo="info">{estado.mensaje}</Aviso>}
    </form>
  );
}
