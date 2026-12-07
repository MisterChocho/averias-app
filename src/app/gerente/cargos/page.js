import Link from "next/link";
import Icono from "@/components/Icono";
import { requireRol } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { Aviso, Encabezado, Tarjeta, Vacio, btn } from "@/components/ui";
import { FormularioConfirmaciones, FormularioTarifa } from "./FormulariosCargos";
import ListaCobros from "./ListaCobros";
import TablaCargos from "./TablaCargos";

const FILAS_POR_PAGINA = 50;

export default async function GerenteCargos({ searchParams } = {}) {
  await requireRol("gerente");
  const parametro = (await searchParams)?.pagina;
  const pagina = typeof parametro === "string" && /^\d{1,6}$/.test(parametro) ? Math.max(1, Number(parametro)) : 1;
  const inicio = (pagina - 1) * FILAS_POR_PAGINA;
  const supabase = await createClient();
  const COLUMNAS = "id,codigo_orden,documento,motivo,importe,periodo_previsto,numero_recibo,periodo_recibo,aprobado_en,orden_id";
  // Con los scripts 35, 36 y 39 se suman el reporte del técnico, la anulación, el reclamo y su respuesta.
  // Si ese script aún no se ejecutó, la pantalla funciona igual con las columnas anteriores.
  const EXTRA = [",reporte_tecnico,anulado_en,motivo_anulacion,reclamo_cliente,respuesta_reclamo", ",reporte_tecnico,anulado_en,motivo_anulacion,reclamo_cliente", ",reporte_tecnico,anulado_en,motivo_anulacion"];
  const consultar = (conReportes, extra = EXTRA[0]) => {
    let lista = supabase.from("cargos_fuera_garantia")
      .select(conReportes ? `${COLUMNAS}${extra}` : COLUMNAS, { count: "exact" });
    let porAprobar = supabase.from("cargos_fuera_garantia").select("id", { head: true, count: "exact" })
      .is("aplicado_en", null).is("aprobado_en", null);
    if (conReportes) {
      lista = lista.order("anulado_en", { ascending: true, nullsFirst: true });
      porAprobar = porAprobar.is("anulado_en", null);
    }
    lista = lista.order("aprobado_en", { ascending: false, nullsFirst: true });
    if (conReportes) lista = lista.order("reportado_en", { ascending: false, nullsFirst: false });
    lista = lista.order("aplicado_en", { ascending: false, nullsFirst: true })
      .order("creado_en", { ascending: false }).order("id", { ascending: false })
      .range(inicio, inicio + FILAS_POR_PAGINA - 1);
    return Promise.all([lista, porAprobar]);
  };
  const listosPara = () => supabase.from("cargos_fuera_garantia").select("id", { head: true, count: "exact" })
    .is("aplicado_en", null).not("aprobado_en", "is", null);
  const [tarifa, listosSinAnulados, conReportes] = await Promise.all([
    supabase.from("tarifa_fuera_garantia").select("importe").eq("id", true).maybeSingle(),
    listosPara().is("anulado_en", null),
    consultar(true),
  ]);
  const listos = listosSinAnulados.error ? await listosPara() : listosSinAnulados;
  let [cargos, pendientes] = conReportes;
  if (cargos.error) [cargos, pendientes] = await consultar(true, EXTRA[1]);
  if (cargos.error) [cargos, pendientes] = await consultar(true, EXTRA[2]);
  if (cargos.error) [cargos, pendientes] = await consultar(false);
  // Técnico que marcó el cargo (consulta aparte: si falla, la tabla se muestra igual).
  const ordenIds = (cargos.data || []).map((c) => c.orden_id).filter(Boolean);
  const tecnicos = new Map();
  if (ordenIds.length) {
    const { data } = await supabase.from("ordenes").select("id, tecnico:tecnicos(nombre_completo)").in("id", ordenIds);
    for (const o of data || []) tecnicos.set(o.id, (Array.isArray(o.tecnico) ? o.tecnico[0] : o.tecnico)?.nombre_completo);
  }
  // Lista de cobros por problema (si el script 37 no se ejecutó, la sección no se muestra).
  let cobros = null;
  try {
    const r = await supabase.from("cobros_fuera_garantia").select("id, concepto, importe, activo").order("concepto");
    if (!r.error && Array.isArray(r.data)) cobros = r.data;
  } catch {
    cobros = null;
  }
  const filas = (cargos.data || []).map((c) => ({ ...c, tecnico: tecnicos.get(c.orden_id) || null }));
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
          <TablaCargos cargos={filas} />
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
        {cobros && (
          <div className="lg:col-span-2">
            <Tarjeta titulo="Lista de cobros por problema" descripcion="El técnico elige uno al cerrar una orden fuera de garantía; el cliente ve el importe en su nota de cargo.">
              <ListaCobros cobros={cobros} />
            </Tarjeta>
          </div>
        )}
        <Tarjeta titulo="Tarifa general (otros daños)">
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
