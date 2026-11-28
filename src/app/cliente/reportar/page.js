// HU16 · Reportar avería en línea (JOJO-154 frontend) — Sneider Araneda
import Link from "next/link";
import { listarTiposCliente } from "./actions";
import FormularioReporte from "./FormularioReporte";
import Icono from "@/components/Icono";
import { Encabezado, Aviso, btn } from "@/components/ui";

export default async function ClienteReportar() {
  const res = await listarTiposCliente();

  return (
    <div className="space-y-6">
      <Encabezado
        etiqueta="Reportar"
        titulo="Reportar una avería"
        descripcion="Registra tu problema en línea y nuestro equipo continuará con la atención."
      />
      {!res.ok ? (
        <Aviso
          tipo="error"
          titulo="No se pudo cargar la información"
          acciones={
            <Link href="/cliente/reportar" className={btn.chicoSecundario}>
              <Icono nombre="reintentar" className="h-4 w-4" />
              Reintentar
            </Link>
          }
        >
          {res.error}
        </Aviso>
      ) : (
        <FormularioReporte tipos={res.tipos} />
      )}
    </div>
  );
}
