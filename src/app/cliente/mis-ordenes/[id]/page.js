// HU18 · Consultar fecha de atención: detalle de cita de una orden del cliente (solo lectura).
import Link from "next/link";
import { cargarCita } from "./actions";
import Icono from "@/components/Icono";
import { Encabezado, Tarjeta, Aviso, Insignia, Dato, btn } from "@/components/ui";

const TONO = { Pendiente: "ambar", Asignada: "azul", "En atención": "violeta", Cerrada: "verde", Cancelada: "gris" };

function formatearFecha(f) {
  return new Date(`${f}T00:00:00`).toLocaleDateString("es-PE", { day: "2-digit", month: "long", year: "numeric" });
}

export default async function ClienteCita({ params }) {
  const { id } = await params;
  const r = await cargarCita(id);

  return (
    <div className="space-y-6">
      <Encabezado
        etiqueta="Seguimiento"
        titulo="Detalle de la cita"
        descripcion="Consulta la fecha y la franja horaria programadas para la atención."
        volver={{ href: "/cliente/mis-ordenes", texto: "Mis órdenes" }}
      />

      {!r.ok ? (
        <Aviso
          tipo="error"
          acciones={
            r.reintentar && (
              <Link href={`/cliente/mis-ordenes/${id}`} className={btn.chicoSecundario}>
                <Icono nombre="reintentar" className="h-4 w-4" />
                Reintentar
              </Link>
            )
          }
        >
          {r.error}
        </Aviso>
      ) : (
        <Tarjeta>
          <div className="flex flex-wrap items-start justify-between gap-3">
            <p className="font-semibold tabular-nums text-slate-900">{r.orden.codigo}</p>
            <Insignia tono={TONO[r.orden.estado] || "gris"} punto>{r.orden.estado}</Insignia>
          </div>

          {r.orden.fecha_visita ? (
            <dl className="mt-5 grid gap-4 sm:grid-cols-2">
              <Dato
                etiqueta="Fecha de atención"
                valor={<time dateTime={r.orden.fecha_visita}>{formatearFecha(r.orden.fecha_visita)}</time>}
                icono="reloj"
              />
              <Dato etiqueta="Franja horaria" valor={r.orden.franja} />
            </dl>
          ) : (
            <p className="mt-5">
              <Insignia tono="ambar" punto>Pendiente de programación</Insignia>
            </p>
          )}
        </Tarjeta>
      )}
    </div>
  );
}
