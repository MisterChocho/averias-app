"use client";

// Libera las órdenes de un técnico inactivo para que otro técnico de la zona las tome.
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { liberarOrdenesTecnico } from "./actions";
import { PanelAnimado, btn } from "@/components/ui";

export default function BotonLiberar({ tecnicoId, nombre, activas }) {
  const router = useRouter();
  const [confirmando, setConfirmando] = useState(false);
  const [error, setError] = useState(null);
  const [enviando, startTransition] = useTransition();
  const texto = `${activas} ${activas === 1 ? "orden" : "órdenes"}`;

  function aplicar() {
    setError(null);
    startTransition(async () => {
      const r = await liberarOrdenesTecnico(tecnicoId);
      setConfirmando(false);
      if (!r.ok) return setError(r.error);
      router.refresh();
    });
  }

  return (
    <div>
      {!confirmando && (
        <>
          <button type="button" onClick={() => setConfirmando(true)} className={btn.chico}>
            Liberar {texto}
          </button>
          {error && <p className="animar-entrada mt-1 text-xs text-red-600">{error}</p>}
        </>
      )}
      <PanelAnimado abierto={confirmando} className="max-w-xs rounded-xl border border-slate-200 bg-slate-50 p-3 text-left">
        <p className="text-xs text-slate-700">
          ¿Liberar {texto} de <strong>{nombre}</strong>? Volverán a «Pendiente» para que otro técnico de la zona las tome.
          Las atenciones registradas se conservan.
        </p>
        <div className="mt-2 flex gap-2">
          <button type="button" onClick={aplicar} disabled={enviando} className={btn.chico}>
            {enviando ? "Liberando..." : "Confirmar"}
          </button>
          <button type="button" onClick={() => setConfirmando(false)} disabled={enviando} className={btn.chicoSecundario}>
            Cancelar
          </button>
        </div>
      </PanelAnimado>
    </div>
  );
}
