import { notFound } from "next/navigation";
import { Aviso, Dato, Encabezado, Tarjeta } from "@/components/ui";
import { mostrarImporte, mostrarPeriodo } from "@/lib/cargos-garantia";
import { consultarMisCargos } from "../ConsultaCargos";

export default async function ConstanciaCargo({ params }) {
  const { id } = await params;
  if (!/^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(id)) notFound();
  const { data: cargo, error } = await consultarMisCargos(id);
  if (!error && !cargo) notFound();

  return (
    <div className="space-y-6">
      <Encabezado titulo="Constancia de cargo" descripcion="Atención fuera de garantía"
        volver={{ href: "/cliente/avisos", texto: "Mis avisos" }} />
      {error ? <Aviso tipo="error">No se pudo cargar la constancia.</Aviso> : (
        <Tarjeta titulo={`Orden ${cargo.codigo_orden}`} icono="documento">
          <dl className="grid gap-5 sm:grid-cols-2">
            <Dato etiqueta="Importe" valor={mostrarImporte(cargo.importe)} />
            <Dato etiqueta={cargo.documento.length === 8 ? "DNI del titular" : "RUC del titular"}
              valor={`${"•".repeat(cargo.documento.length - 4)}${cargo.documento.slice(-4)}`} />
            <Dato etiqueta="Estado" valor={cargo.numero_recibo ? "Aplicado al recibo" : "Pendiente de facturar"} />
            <Dato etiqueta={cargo.numero_recibo ? "Periodo facturado" : "Periodo previsto"} valor={mostrarPeriodo(cargo.periodo_recibo ?? cargo.periodo_previsto)} />
            {cargo.numero_recibo && <Dato etiqueta="Número de recibo" valor={cargo.numero_recibo} />}
            <Dato etiqueta="Motivo" valor={cargo.motivo} />
            <Dato etiqueta="Fecha de registro" valor={new Date(cargo.creado_en).toLocaleDateString("es-PE", { timeZone: "America/Lima" })} />
          </dl>
          <p className="mt-5 text-sm text-slate-600">Referencia de la constancia <span className="break-all font-mono">{cargo.id}</span></p>
        </Tarjeta>
      )}
    </div>
  );
}
