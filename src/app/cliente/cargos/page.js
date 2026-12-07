// Cargos por atención fuera de garantía del cliente: estado, nota de cargo y reclamo.
import Link from "next/link";
import { consultarMisCargos } from "../avisos/cargos/ConsultaCargos";
import { mostrarFechaCargo, mostrarImporte } from "@/lib/cargos-garantia";
import { Encabezado, Tarjeta, Aviso, Insignia, Vacio, btn } from "@/components/ui";

export default async function ClienteCargos() {
  const cargos = await consultarMisCargos();

  return (
    <div className="space-y-6">
      <Encabezado
        etiqueta="Facturación"
        titulo="Mis cargos"
        descripcion="Cargos por atenciones fuera de garantía. Abre la nota de cargo para ver el detalle o reclamar un cargo en revisión."
      />
      {cargos.error ? (
        <Aviso tipo="error">No se pudieron consultar tus cargos. Intenta nuevamente.</Aviso>
      ) : cargos.data.length === 0 ? (
        <Tarjeta>
          <Vacio icono="documento" titulo="No tienes cargos">
            Si una atención queda fuera de garantía, el cargo aparecerá aquí.
          </Vacio>
        </Tarjeta>
      ) : (
        <Tarjeta titulo="Cargos por atención" icono="documento">
          <ul className="divide-y divide-slate-100">
            {cargos.data.map((cargo) => (
              <li key={cargo.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
                <div className="min-w-0">
                  <p className="font-medium text-slate-900">Atención fuera de garantía · {mostrarImporte(cargo.importe)}</p>
                  <p className="mt-1 text-sm text-slate-600">Orden {cargo.codigo_orden} · {mostrarFechaCargo(cargo.creado_en)}</p>
                  <div className="mt-1.5"><Insignia tono={cargo.anulado ? "gris" : cargo.aprobado ? "verde" : "gris"} punto>
                    {cargo.anulado ? "Cargo anulado" : cargo.facturado ? "Cargo facturado" : cargo.aprobado ? "Cargo aprobado" : cargo.reclamado ? "En revisión · reclamo enviado" : "En revisión"}
                  </Insignia></div>
                </div>
                <Link href={`/cliente/avisos/cargos/${cargo.id}`} className={btn.chicoSecundario}
                  aria-label={`Ver nota de cargo de la orden ${cargo.codigo_orden}`}>Ver nota de cargo</Link>
              </li>
            ))}
          </ul>
        </Tarjeta>
      )}
    </div>
  );
}
