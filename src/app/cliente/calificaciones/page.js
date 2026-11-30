// HU19 · Calificar el servicio recibido: órdenes cerradas «Por calificar» y «Ya calificadas».
import Link from "next/link";
import { listarCalificaciones } from "./actions";
import ListaCalificaciones from "./ListaCalificaciones";
import Icono from "@/components/Icono";
import { Encabezado, Aviso, btn } from "@/components/ui";

export default async function ClienteCalificaciones() {
  const res = await listarCalificaciones();

  return (
    <div className="space-y-6">
      <Encabezado
        etiqueta="Seguimiento"
        titulo="Calificar el servicio"
        descripcion="Cuéntanos cómo fue la atención de tus órdenes cerradas."
      />
      {!res.ok ? (
        <Aviso
          tipo="error"
          titulo="No se pudo cargar la información"
          acciones={
            <Link href="/cliente/calificaciones" className={btn.chicoSecundario}>
              <Icono nombre="reintentar" className="h-4 w-4" />
              Reintentar
            </Link>
          }
        >
          {res.error}
        </Aviso>
      ) : (
        <ListaCalificaciones pendientes={res.pendientes} calificadas={res.calificadas} />
      )}
    </div>
  );
}
