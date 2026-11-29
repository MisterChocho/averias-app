"use client";

import { Tarjeta, Insignia } from "@/components/ui";

const TONO = { Asignada: "azul", "En atención": "violeta", Cerrada: "verde", Cancelada: "gris" };

function fechaHora(valor) {
  return new Date(valor).toLocaleString("es-PE", { dateStyle: "medium", timeStyle: "short", timeZone: "America/Lima" });
}

export default function ListaAvisos({ avisos }) {
  return (
    <div className="space-y-4">
      <ul className="space-y-3">
        {avisos.map((a) => (
          <li key={a.id}>
            <Tarjeta>
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <p className="text-sm font-medium text-slate-900">{a.mensaje}</p>
                  <p className="mt-1 text-xs tabular-nums text-slate-500">
                    Orden {a.orden?.codigo} · {fechaHora(a.fecha)}
                  </p>
                </div>
                <div className="flex items-center gap-2">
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
