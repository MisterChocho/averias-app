import { Tarjeta, Insignia, Dato } from "@/components/ui";

const ETAPAS = ["Pendiente", "Asignada", "En atención", "Cerrada"];

function fecha(f) {
  return new Date(f).toLocaleDateString("es-PE", {
    day: "2-digit",
    month: "long",
    year: "numeric",
    timeZone: "America/Lima",
  });
}

// Averías sin orden: misma tarjeta que una orden, con las etapas aún sin alcanzar.
export default function AveriasPorProgramar({ averias }) {
  return (
    <div className="space-y-4">
      {averias.map((a) => {
        const tipo = Array.isArray(a.tipos_averia) ? a.tipos_averia[0] : a.tipos_averia;
        return (
          <Tarjeta key={a.id}>
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <p className="font-semibold tabular-nums text-slate-900">{a.codigo}</p>
                <p className="text-sm text-slate-500">{tipo?.nombre || "Avería"} · Pendiente de contacto del call center</p>
              </div>
              <Insignia tono="ambar" punto>{a.estado}</Insignia>
            </div>

            <ol className="nexus-etapas" aria-label="Progreso de la atención">
              {ETAPAS.map((etapa) => (
                <li key={etapa} data-alcanzada={false}>{etapa}</li>
              ))}
            </ol>

            <dl className="mt-5 grid gap-4 sm:grid-cols-3">
              <Dato etiqueta="Fecha de atención" valor="Por programar" icono="reloj" />
              <Dato etiqueta="Reportada" valor={fecha(a.fecha_registro)} />
              <Dato etiqueta="Descripción" valor={a.descripcion} />
            </dl>
          </Tarjeta>
        );
      })}
    </div>
  );
}
