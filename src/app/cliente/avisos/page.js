// HU27 · Avisos de mis órdenes (JOJO-224 frontend) — Sneider Araneda
// Backend: supabase/27_avisos_cliente.sql (avisos_cliente)
// El cliente ve el historial de avisos: N° de orden, nuevo estado y fecha/hora.
import Link from "next/link";
import { listarAvisos } from "./actions";
import ListaAvisos from "./ListaAvisos";
import { consultarMisCargos } from "./cargos/ConsultaCargos";
import { mostrarImporte, mostrarPeriodo } from "@/lib/cargos-garantia";
import Icono from "@/components/Icono";
import { Encabezado, Tarjeta, Aviso, Vacio, Insignia, btn } from "@/components/ui";

export default async function ClienteAvisos() {
  const [res, cargos] = await Promise.all([listarAvisos(), consultarMisCargos()]);

  return (
    <div className="space-y-6">
      <Encabezado
        etiqueta="Seguimiento"
        titulo="Mis avisos"
        descripcion="Consulta los cambios de estado de tus órdenes y los cargos de atención fuera de garantía."
      />
      {cargos.error && <Aviso tipo="error">No se pudieron consultar los avisos de cargos.</Aviso>}
      {cargos.data?.length > 0 && (
        <Tarjeta titulo="Cargos por atención" icono="documento">
          <ul className="divide-y divide-slate-100">
            {cargos.data.map((cargo) => (
              <li key={cargo.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
                <div>
                  <p className="font-medium text-slate-900">Orden {cargo.codigo_orden} · {mostrarImporte(cargo.importe)}</p>
                  <p className="mt-1 text-sm text-slate-600">
                    {cargo.numero_recibo ? `Recibo ${cargo.numero_recibo}` : "Periodo previsto"} · {mostrarPeriodo(cargo.periodo_recibo ?? cargo.periodo_previsto)}
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <Insignia tono={cargo.numero_recibo ? "verde" : "ambar"} punto>{cargo.numero_recibo ? "Aplicado" : "Pendiente de facturar"}</Insignia>
                  <Link href={`/cliente/avisos/cargos/${cargo.id}`} className={btn.chicoSecundario}>Ver constancia</Link>
                </div>
              </li>
            ))}
          </ul>
        </Tarjeta>
      )}
      {!res.ok ? (
        <Aviso
          tipo="error"
          titulo="No se pudo cargar la información"
          acciones={
            <Link href="/cliente/avisos" className={btn.chicoSecundario}>
              <Icono nombre="reintentar" className="h-4 w-4" />
              Reintentar
            </Link>
          }
        >
          {res.error}
        </Aviso>
      ) : res.avisos.length === 0 ? (
        <Tarjeta>
          <Vacio icono="ordenes" titulo="Todavía no tienes avisos">
            Cuando el estado de una de tus órdenes cambie, aparecerá aquí.
          </Vacio>
        </Tarjeta>
      ) : (
        <ListaAvisos avisos={res.avisos} />
      )}
    </div>
  );
}
