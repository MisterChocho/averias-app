// Historial del técnico: órdenes cerradas, cargo fuera de garantía (con reporte de error) y calificación del cliente.
import { cargarHistorialTecnico } from "./actions";
import ReportarCargo from "./ReportarCargo";
import Icono from "@/components/Icono";
import { mostrarImporte } from "@/lib/cargos-garantia";
import { Encabezado, Tarjeta, Aviso, Vacio, Insignia, Dato } from "@/components/ui";

function fechaHora(valor) {
  if (!valor) return "—";
  return new Date(valor).toLocaleString("es-PE", { dateStyle: "short", timeStyle: "short", timeZone: "America/Lima" });
}

function EstadoCargo({ cargo }) {
  if (cargo.anulado_en) return <Insignia tono="gris" punto>Anulado</Insignia>;
  if (cargo.aplicado_en) return <Insignia tono="verde" punto>Facturado</Insignia>;
  if (cargo.aprobado_en) return <Insignia tono="azul" punto>Aprobado</Insignia>;
  if (cargo.reporte_tecnico) return <Insignia tono="ambar" punto>Error reportado</Insignia>;
  return <Insignia tono="gris" punto>En revisión</Insignia>;
}

export default async function TecnicoHistorial() {
  const res = await cargarHistorialTecnico();

  return (
    <div className="space-y-6">
      <Encabezado
        etiqueta="Mi trabajo"
        titulo="Historial"
        descripcion="Órdenes que cerraste, el cargo fuera de garantía si lo marcaste y la calificación del cliente."
        acciones={res.ok && <Insignia tono="azul">{res.ordenes.length} {res.ordenes.length === 1 ? "orden" : "órdenes"}</Insignia>}
      />

      {!res.ok ? (
        <Aviso tipo="error">{res.error}</Aviso>
      ) : res.ordenes.length === 0 ? (
        <Tarjeta sinRelleno>
          <Vacio icono="libro" titulo="Todavía no cerraste órdenes">
            Cuando cierres una orden con sus fotos, aparecerá aquí.
          </Vacio>
        </Tarjeta>
      ) : (
        <div className="grid gap-4 xl:grid-cols-2">
          {!res.cargosDisponibles && (
            <div className="xl:col-span-2">
              <Aviso tipo="info">Por ahora no se pueden mostrar los cargos fuera de garantía.</Aviso>
            </div>
          )}
          {res.ordenes.map((o) => (
            <Tarjeta
              key={o.id}
              titulo={o.codigo}
              descripcion={`Avería ${o.averia?.codigo || "—"} · ${o.averia?.tipo?.nombre || "—"}`}
              icono="herramienta"
              acciones={<Insignia tono="verde" punto>Cerrada</Insignia>}
            >
              <dl className="grid gap-4 sm:grid-cols-2">
                <Dato etiqueta="Cliente" valor={o.averia?.cliente?.nombre_completo} icono="usuario" />
                <Dato etiqueta="Cerrada" valor={fechaHora(o.fechaCierre)} icono="reloj" />
                <Dato etiqueta="Evidencia" valor={`${o.atenciones} ${o.atenciones === 1 ? "atención" : "atenciones"} · ${o.fotos} ${o.fotos === 1 ? "foto" : "fotos"}`} />
                <Dato
                  etiqueta="Calificación del cliente"
                  valor={o.calificacion ? `${o.calificacion.puntaje} de 5${o.calificacion.comentario ? ` · “${o.calificacion.comentario}”` : ""}` : "Sin calificar"}
                  icono="estrella"
                />
              </dl>

              {o.cargo && (
                <div className="mt-5 space-y-3 rounded-xl border border-slate-200 p-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="flex items-center gap-2 text-sm font-semibold text-slate-900">
                      <Icono nombre="documento" className="h-4 w-4" />
                      Cargo fuera de garantía · {mostrarImporte(o.cargo.importe)}
                    </p>
                    <EstadoCargo cargo={o.cargo} />
                  </div>
                  <p className="text-sm text-slate-600">Motivo: {o.cargo.motivo}</p>
                  {o.cargo.reporte_tecnico && (
                    <p className="text-sm text-amber-800">Tu reporte: {o.cargo.reporte_tecnico}</p>
                  )}
                  {o.cargo.motivo_anulacion && (
                    <p className="text-sm text-slate-600">El gerente lo anuló: {o.cargo.motivo_anulacion}</p>
                  )}
                  {!o.cargo.anulado_en && !o.cargo.aprobado_en && !o.cargo.aplicado_en && (
                    <ReportarCargo cargoId={o.cargo.id} />
                  )}
                </div>
              )}
            </Tarjeta>
          ))}
        </div>
      )}
    </div>
  );
}
