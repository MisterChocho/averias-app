import { requireRol } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { mostrarImporte, mostrarPeriodo } from "@/lib/cargos-garantia";
import { Aviso, Encabezado, Insignia, Tabla, Tarjeta, Vacio, btn } from "@/components/ui";
import { FormularioConfirmaciones, FormularioTarifa } from "./FormulariosCargos";

export default async function GerenteCargos() {
  await requireRol("gerente");
  const supabase = await createClient();
  const [tarifa, cargos, pendientes] = await Promise.all([
    supabase.from("tarifa_fuera_garantia").select("importe").eq("id", true).maybeSingle(),
    supabase.from("cargos_fuera_garantia")
      .select("id,codigo_orden,documento,motivo,importe,periodo_previsto,numero_recibo,periodo_recibo")
      .order("creado_en", { ascending: false }).order("id", { ascending: false }).limit(50),
    supabase.from("cargos_fuera_garantia").select("id", { head: true, count: "exact" }).is("aplicado_en", null),
  ]);

  return (
    <div className="space-y-6">
      <Encabezado titulo="Cargos por atención" descripcion="Revisa los cargos automáticos y envíalos a facturación."
        acciones={<a href="/gerente/cargos/exportar" className={btn.primario}>Descargar pendientes (CSV)</a>} />

      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.35fr)]">
        <Tarjeta titulo="Tarifa fuera de garantía">
          {tarifa.error || !tarifa.data ? <Aviso tipo="error">No se pudo consultar la tarifa.</Aviso> :
            <FormularioTarifa importe={tarifa.data.importe} />}
        </Tarjeta>
        <Tarjeta titulo="Confirmar recibos" icono="documento" descripcion="Carga el archivo de Facturación para vincular los cargos en un solo paso.">
          <FormularioConfirmaciones hayPendientes={pendientes.count > 0} />
        </Tarjeta>
      </div>

      <Tarjeta titulo="Últimos cargos" descripcion={pendientes.error ? undefined : `${pendientes.count ?? 0} pendientes de facturar · hasta 50 registros recientes`}>
        {cargos.error ? <Aviso tipo="error">No se pudieron consultar los cargos.</Aviso> : cargos.data.length === 0 ? (
          <Vacio icono="documento" titulo="Todavía no hay cargos">Las atenciones fuera de garantía aparecerán aquí cuando se cierren.</Vacio>
        ) : (
          <Tabla columnas={["Orden", "DNI / RUC", "Motivo", "Importe", "Periodo", "Estado"]}>
            {cargos.data.map((cargo) => (
              <tr key={cargo.id}>
                <td className="whitespace-nowrap p-4 font-medium">{cargo.codigo_orden}</td>
                <td className="p-4 tabular-nums">{cargo.documento}</td>
                <td className="min-w-48 p-4">{cargo.motivo}</td>
                <td className="whitespace-nowrap p-4 tabular-nums">{mostrarImporte(cargo.importe)}</td>
                <td className="whitespace-nowrap p-4">{mostrarPeriodo(cargo.periodo_recibo ?? cargo.periodo_previsto)}</td>
                <td className="whitespace-nowrap p-4">
                  <Insignia tono={cargo.numero_recibo ? "verde" : "ambar"} punto>{cargo.numero_recibo ? "Aplicado" : "Pendiente"}</Insignia>
                  {cargo.numero_recibo && <p className="mt-1 text-slate-600">Recibo {cargo.numero_recibo}</p>}
                </td>
              </tr>
            ))}
          </Tabla>
        )}
      </Tarjeta>
    </div>
  );
}
