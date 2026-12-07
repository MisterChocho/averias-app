import Link from "next/link";
import { notFound } from "next/navigation";
import MarcaOrsted from "@/components/MarcaOrsted";
import Icono from "@/components/Icono";
import { Aviso, Dato, btn } from "@/components/ui";
import { mostrarFechaCargo, mostrarImporte } from "@/lib/cargos-garantia";
import { consultarMisCargos } from "../ConsultaCargos";
import ImprimirNota from "../ImprimirNota";
import ReclamarCargo from "../ReclamarCargo";
import "../nota-cargo.css";

export default async function NotaCargo({ params }) {
  const { id } = await params;
  if (!/^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(id)) notFound();
  const { data: cargo, error } = await consultarMisCargos(id);
  if (!error && !cargo) notFound();

  return (
    <div className="nota-cargo-vista">
      <div className="nota-cargo-acciones">
        <Link href="/cliente/cargos" className={btn.enlace}>
          <Icono nombre="atras" className="h-4 w-4" /> Mis cargos
        </Link>
        {!error && <ImprimirNota />}
      </div>
      {error ? <Aviso tipo="error" titulo="Nota de cargo">No se pudo cargar la nota de cargo.</Aviso> : (
        <article className="nota-cargo" aria-labelledby="nota-cargo-titulo">
          <header className="nota-cargo-cabecera">
            <MarcaOrsted />
            <dl className="nota-cargo-orden">
              <dt>Orden de servicio</dt>
              <dd>{cargo.codigo_orden}</dd>
            </dl>
          </header>

          <h1 id="nota-cargo-titulo">Nota de cargo</h1>

          <dl className="nota-cargo-datos">
            <Dato etiqueta={cargo.tipo_documento === "RUC" ? "Razón social" : "Titular"} valor={cargo.titular} />
            <Dato etiqueta={cargo.tipo_documento} valor={cargo.documento_enmascarado} />
            <Dato etiqueta="Código de cliente" valor={cargo.codigo_cliente} />
            <Dato etiqueta="Fecha de registro" valor={<time dateTime={cargo.creado_en}>{mostrarFechaCargo(cargo.creado_en)}</time>} />
            <Dato etiqueta="Estado del cargo" valor={cargo.anulado ? "Anulado" : cargo.facturado ? "Facturado" : cargo.aprobado ? "Aprobado" : "En revisión"} />
          </dl>

          <section className="nota-cargo-concepto" aria-labelledby="nota-cargo-concepto">
            <h2 id="nota-cargo-concepto">Concepto</h2>
            <p><strong>Atención fuera de garantía</strong></p>
            <p>{cargo.motivo}</p>
          </section>

          <dl className="nota-cargo-total">
            <dt>Total del cargo</dt>
            <dd>{mostrarImporte(cargo.importe)}</dd>
          </dl>
        </article>
      )}
      {!error && cargo.anulado && (
        <div className="nota-cargo-acciones">
          <Aviso tipo="info">El gerente anuló este cargo{cargo.motivo_anulacion ? `: ${cargo.motivo_anulacion}` : ""}. No se te cobrará.</Aviso>
        </div>
      )}
      {!error && cargo.respuesta_reclamo && (
        <div className="nota-cargo-acciones">
          <Aviso tipo="info" titulo="Respuesta a tu reclamo">{cargo.respuesta_reclamo}</Aviso>
        </div>
      )}
      {!error && "reclamado" in cargo && !cargo.anulado && !cargo.aprobado && !cargo.facturado && (
        <div className="nota-cargo-acciones">
          {cargo.reclamado
            ? <Aviso tipo="info">Enviaste un reclamo por este cargo. El gerente lo revisará antes de aprobarlo.</Aviso>
            : <ReclamarCargo cargoId={cargo.id} />}
        </div>
      )}
    </div>
  );
}
