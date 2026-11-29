"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { marcarAvisosLeidos } from "./actions";
import { Tarjeta, Insignia, btn } from "@/components/ui";

const TONO = { Asignada: "azul", "En atención": "violeta", Cerrada: "verde", Cancelada: "gris" };

function fechaHora(valor) {
  return new Date(valor).toLocaleString("es-PE", { dateStyle: "medium", timeStyle: "short", timeZone: "America/Lima" });
}

export default function ListaAvisos({ avisos }) {
  const router = useRouter();
  const [enviando, startTransition] = useTransition();
  const sinLeer = avisos.filter((a) => !a.leido).length;

  function marcar() {
    startTransition(async () => {
      await marcarAvisosLeidos();
      router.refresh();
    });
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Insignia tono={sinLeer ? "ambar" : "gris"}>
          {sinLeer ? `${sinLeer} ${sinLeer === 1 ? "aviso nuevo" : "avisos nuevos"}` : "Todo al día"}
        </Insignia>
        {sinLeer > 0 && (
          <button type="button" onClick={marcar} disabled={enviando} className={btn.chicoSecundario}>
            {enviando ? "Marcando..." : "Marcar todos como leídos"}
          </button>
        )}
      </div>

      <ul className="space-y-3">
        {avisos.map((a) => (
          <li key={a.id}>
            <Tarjeta>
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <p className={`text-sm text-slate-900 ${a.leido ? "" : "font-semibold"}`}>{a.mensaje}</p>
                  <p className="mt-1 text-xs tabular-nums text-slate-500">
                    Orden {a.orden?.codigo} · {fechaHora(a.fecha)}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  {!a.leido && <Insignia tono="ambar">Nuevo</Insignia>}
                  <Insignia tono={TONO[a.estado_nuevo] || "gris"} punto>
                    {a.estado_nuevo}
                  </Insignia>
                </div>
              </div>
            </Tarjeta>
          </li>
        ))}
      </ul>
    </div>
  );
}
