// HU17 · HU18 · HU19 · Mis órdenes del cliente (JOJO-161, 168, 175 frontend) — Sneider Araneda
import Link from "next/link";
import { listarMisOrdenes } from "./actions";
import ListaOrdenes from "./ListaOrdenes";
import Icono from "@/components/Icono";
import { Encabezado, Tarjeta, Aviso, Vacio, btn } from "@/components/ui";

export default async function ClienteMisOrdenes() {
  const res = await listarMisOrdenes();
  return (
    <div className="space-y-6">
      <Encabezado
        etiqueta="Seguimiento"
        titulo="Mis órdenes"
        descripcion="Consulta el estado y la fecha de atención, cancela una orden o califica el servicio."
      />
      {!res.ok ? (
        <Aviso
          tipo="error"
          titulo="No se pudo cargar la información"
          acciones={
            <Link href="/cliente/mis-ordenes" className={btn.chicoSecundario}>
              <Icono nombre="reintentar" className="h-4 w-4" />
              Reintentar
            </Link>
          }
        >
          {res.error}
        </Aviso>
      ) : res.ordenes.length === 0 ? (
        <Tarjeta>
          <Vacio icono="ordenes" titulo="Aún no tienes órdenes.">
            Cuando reportes una avería que requiera técnico, aparecerá aquí.
          </Vacio>
        </Tarjeta>
      ) : (
        <ListaOrdenes ordenes={res.ordenes} />
      )}
    </div>
  );
}
