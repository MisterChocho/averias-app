// HU27 · Avisos de mis órdenes (JOJO-224 frontend) — Sneider Araneda
// Backend: supabase/27_avisos_cliente.sql (avisos_cliente)
// El cliente ve el historial de avisos: N° de orden, nuevo estado y fecha/hora.
import Link from "next/link";
import { listarAvisos } from "./actions";
import ListaAvisos from "./ListaAvisos";
import Icono from "@/components/Icono";
import { Encabezado, Tarjeta, Aviso, Vacio, btn } from "@/components/ui";

export default async function ClienteAvisos() {
  const res = await listarAvisos();

  return (
    <div className="space-y-6">
      <Encabezado
        etiqueta="Seguimiento"
        titulo="Mis avisos"
        descripcion="Consulta los cambios de estado de tus órdenes. Los cargos por atención están en «Cargos»."
      />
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
      ) : res.avisos.length > 0 ? (
        <ListaAvisos avisos={res.avisos} />
      ) : (
        <Tarjeta>
          <Vacio icono="ordenes" titulo="Todavía no tienes avisos">
            Cuando el estado de una de tus órdenes cambie, aparecerá aquí.
          </Vacio>
        </Tarjeta>
      )}
    </div>
  );
}
