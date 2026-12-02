import Link from "next/link";
import Icono from "@/components/Icono";
import { requireRol } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { Aviso, Encabezado, Tarjeta, Vacio, btn } from "@/components/ui";
import { FormularioConfirmaciones, FormularioTarifa } from "./FormulariosCargos";
import TablaCargos from "./TablaCargos";

const FILAS_POR_PAGINA = 50;

export default async function GerenteCargos({ searchParams } = {}) {
  await requireRol("gerente");
  const parametro = (await searchParams)?.pagina;
  const pagina = typeof parametro === "string" && /^\d{1,6}$/.test(parametro) ? Math.max(1, Number(parametro)) : 1;
  const inicio = (pagina - 1) * FILAS_POR_PAGINA;
  const supabase = await createClient();
  const [tarifa, cargos, pendientes, listos] = await Promise.all([
    supabase.from("tarifa_fuera_garantia").select("importe").eq("id", true).maybeSingle(),
    supabase.from("cargos_fuera_garantia")
      .select("id,codigo_orden,documento,motivo,importe,periodo_previsto,numero_recibo,periodo_recibo,aprobado_en", { count: "exact" })
      .order("aprobado_en", { ascending: false, nullsFirst: true })
      .order("aplicado_en", { ascending: false, nullsFirst: true })
      .order("creado_en", { ascending: false }).order("id", { ascending: false })
      .range(inicio, inicio + FILAS_POR_PAGINA - 1),
    supabase.from("cargos_fuera_garantia").select("id", { head: true, count: "exact" })
      .is("aplicado_en", null).is("aprobado_en", null),
    supabase.from("cargos_fuera_garantia").select("id", { head: true, count: "exact" })
      .is("aplicado_en", null).not("aprobado_en", "is", null),
  ]);
  const totalPaginas = Math.max(1, Math.ceil((cargos.count ?? 0) / FILAS_POR_PAGINA));
  const cantidadPendiente = pendientes.count ?? 0;
  const cantidadLista = listos.count ?? 0;

  return (
    <div className="space-y-6">
      <Encabezado titulo="Cargos por atención" descripcion="Aprueba los cargos desde su orden para incluirlos en el lote de Facturación."
        acciones={cantidadLista > 0 && (
          <div className="flex flex-wrap gap-2">
            <a href="/gerente/cargos/exportar?formato=xlsx" className={btn.primario}>
              <Icono nombre="reporte" className="size-4" /> Descargar Excel
            </a>
            <a href="/gerente/cargos/exportar" className={btn.secundario}>CSV para Facturación</a>
          </div>
        )} />

      <Tarjeta titulo="Cargos registrados" icono="documento"
        descripcion={pendientes.error || listos.error ? undefined : `${cantidadPendiente} por aprobar · ${cantidadLista} para facturación`}>
        {cargos.data?.length > 0 ? (
          <TablaCargos cargos={cargos.data} />
        ) : cargos.error ? (
          <Aviso tipo="error">No se pudieron consultar los cargos de esta página.</Aviso>
        ) : (
          <Vacio icono="documento" titulo={pagina === 1 ? "Todavía no hay cargos" : "Esta página está vacía"}>
            {pagina === 1 && "Las atenciones fuera de garantía aparecerán aquí cuando se cierren."}
          </Vacio>
        )}
        {(totalPaginas > 1 || pagina > 1) && (
          <nav aria-label="Páginas de cargos" className="mt-4 flex flex-wrap items-center justify-between gap-2 text-sm text-slate-600">
            <span>Página {pagina}{pagina <= totalPaginas && ` de ${totalPaginas}`}</span>
            <div className="flex gap-2">
              {pagina > 1 && <Link href={pagina > totalPaginas ? "/gerente/cargos" : `/gerente/cargos?pagina=${pagina - 1}`} className={btn.chicoSecundario}>{pagina > totalPaginas ? "Primera página" : "Anterior"}</Link>}
              {pagina < totalPaginas && <Link href={`/gerente/cargos?pagina=${pagina + 1}`} className={btn.chicoSecundario}>Siguiente</Link>}
            </div>
          </nav>
        )}
      </Tarjeta>

      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.35fr)]">
        <Tarjeta titulo="Tarifa fuera de garantía">
          {tarifa.error || !tarifa.data ? <Aviso tipo="error">No se pudo consultar la tarifa.</Aviso> :
            <FormularioTarifa importe={tarifa.data.importe} />}
        </Tarjeta>
        <Tarjeta titulo="Conciliación de Facturación" descripcion="Importa las confirmaciones cuando Facturación devuelva el archivo con los recibos.">
          <details className="space-y-4">
            <summary className="cursor-pointer text-sm font-semibold text-marca-800">Cargar confirmaciones de Facturación</summary>
            <FormularioConfirmaciones hayPendientes={cantidadLista > 0} />
          </details>
        </Tarjeta>
      </div>
    </div>
  );
}
