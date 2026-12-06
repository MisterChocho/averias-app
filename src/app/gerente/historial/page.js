// HU29 · Historial de cambios de una orden (JOJO-238 frontend) — Sneider Araneda
// Quién cambió qué y cuándo (estado, técnico, fecha de visita, cancelación), del más reciente al más antiguo.
import Link from "next/link";
import { cargarHistorialOrden, listarOrdenesRecientes } from "./actions";
import EstadoOrden from "@/app/agente/ordenes/EstadoOrden";
import Icono from "@/components/Icono";
import { textoVisita } from "@/lib/visita";
import { Encabezado, Tarjeta, Aviso, Vacio, Dato, Insignia, btn, campo, Etiqueta } from "@/components/ui";

function fechaHora(valor) {
  return new Date(valor).toLocaleString("es-PE", { dateStyle: "short", timeStyle: "short", timeZone: "America/Lima" });
}


// Un mismo hecho puede guardar varios cambios a la vez (al tomar una orden cambian el estado y el técnico).
// Se agrupan por fecha y usuario para mostrar una sola línea por hecho.
function agruparCambios(cambios) {
  const grupos = [];
  for (const c of cambios) {
    const segundo = String(c.fecha).slice(0, 19);
    const quien = c.usuario?.nombre_completo || "Sistema";
    const ultimo = grupos.at(-1);
    if (ultimo && ultimo.segundo === segundo && ultimo.quien === quien) ultimo.cambios.push(c);
    else grupos.push({ id: c.id, segundo, quien, fecha: c.fecha, usuario: c.usuario, cambios: [c] });
  }
  return grupos.map((g) => {
    const estado = g.cambios.find((c) => c.campo === "Estado");
    const tecnico = g.cambios.find((c) => c.campo === "Técnico");
    let texto = null;
    if (estado && !estado.valor_anterior) texto = `Orden registrada como ${estado.valor_nuevo}`;
    else if (estado?.valor_nuevo === "Asignada" && tecnico?.valor_nuevo) texto = `Asignada a ${tecnico.valor_nuevo}`;
    else if (estado?.valor_nuevo === "Pendiente" && tecnico) texto = `Devuelta a Pendiente (antes con ${tecnico.valor_anterior || "otro técnico"})`;
    const resumidos = texto ? [estado, tecnico].filter(Boolean) : [];
    return {
      ...g,
      texto,
      resto: g.cambios.filter((c) => !resumidos.includes(c)),
      motivo: g.cambios.find((c) => c.motivo)?.motivo,
    };
  });
}

const ROL = { agente: "Agente", gerente: "Gerente", tecnico: "Técnico", cliente: "Cliente" };

export default async function GerenteHistorial({ searchParams }) {
  const { orden: codigo } = await searchParams;
  const [recientes, detalle] = await Promise.all([
    listarOrdenesRecientes(),
    typeof codigo === "string" ? cargarHistorialOrden(codigo) : Promise.resolve(null),
  ]);

  return (
    <div className="space-y-6">
      <Encabezado
        etiqueta="Trazabilidad"
        titulo="Historial de órdenes"
        descripcion="Consulta quién cambió qué y cuándo en una orden: estado, técnico, fecha de visita y cancelación."
      />

      <Tarjeta>
        <form method="get" className="flex flex-wrap items-end gap-3">
          <div className="w-full max-w-xs">
            <Etiqueta htmlFor="orden">Código de la orden</Etiqueta>
            <input
              id="orden"
              name="orden"
              defaultValue={codigo || ""}
              placeholder="Ej.: OR-000013"
              className={campo(false)}
              autoComplete="off"
            />
          </div>
          <button type="submit" className={btn.primario}>
            <Icono nombre="buscar" className="h-4 w-4" />
            Ver historial
          </button>
        </form>

        {recientes.ok && recientes.ordenes.length > 0 && (
          <div className="mt-5">
            <p className="mb-2 text-xs font-medium uppercase tracking-wide text-slate-500">Órdenes recientes</p>
            <div className="flex flex-wrap gap-2">
              {recientes.ordenes.map((o) => (
                <Link
                  key={o.id}
                  href={`/gerente/historial?orden=${o.codigo}`}
                  className={codigo?.toUpperCase() === o.codigo ? btn.chico : btn.chicoSecundario}
                  title={o.averia?.cliente?.nombre_completo}
                >
                  {o.codigo}
                </Link>
              ))}
            </div>
          </div>
        )}
      </Tarjeta>

      {detalle && !detalle.ok && (
        <Aviso
          tipo="error"
          acciones={
            detalle.reintentar && (
              <Link href={`/gerente/historial?orden=${encodeURIComponent(codigo)}`} className={btn.chicoSecundario}>
                <Icono nombre="reintentar" className="h-4 w-4" />
                Reintentar
              </Link>
            )
          }
        >
          {detalle.error}
        </Aviso>
      )}

      {detalle?.ok && (
        <>
          <Tarjeta
            titulo={detalle.orden.codigo}
            descripcion={`Avería ${detalle.orden.averia?.codigo} · ${detalle.orden.averia?.tipo?.nombre}`}
            icono="ordenes"
            acciones={<EstadoOrden estado={detalle.orden.estado} />}
          >
            <dl className="grid gap-4 sm:grid-cols-3">
              <Dato etiqueta="Cliente" valor={detalle.orden.averia?.cliente?.nombre_completo} icono="usuario" />
              <Dato etiqueta="Técnico" valor={detalle.orden.tecnico?.nombre_completo || "Sin asignar"} icono="herramienta" />
              <Dato
                etiqueta="Visita programada"
                valor={textoVisita(detalle.orden.fecha_visita, detalle.orden.franja) || "Sin programar"}
                icono="reloj"
              />
            </dl>
            {detalle.orden.estado === "Cerrada" && (
              <div className="mt-4">
                <Link href={`/gerente/evidencias?orden=${encodeURIComponent(detalle.orden.codigo)}`} className={btn.enlace}>
                  <Icono nombre="ojo" className="h-4 w-4" />
                  Ver fotos y atenciones del cierre
                </Link>
              </div>
            )}
          </Tarjeta>

          <Tarjeta
            titulo="Cambios registrados"
            descripcion="Del más reciente al más antiguo. El historial no se puede editar ni eliminar."
            icono="reloj"
            acciones={<Insignia tono="azul">{agruparCambios(detalle.cambios).length}</Insignia>}
          >
            {detalle.cambios.length === 0 ? (
              <Vacio icono="reloj" titulo="Esta orden no tiene cambios registrados." />
            ) : (
              <ol className="relative space-y-5 border-l border-slate-200 pl-6">
                {agruparCambios(detalle.cambios).map((g) => (
                  <li key={g.id} className="relative">
                    <span className="absolute -left-[31px] top-1.5 h-2.5 w-2.5 rounded-full bg-marca-600 ring-4 ring-white" />
                    {g.texto && <p className="text-sm font-medium text-slate-900">{g.texto}</p>}
                    {g.resto.map((c) => (
                      <p key={c.id} className="text-sm font-medium text-slate-900">
                        {c.campo}:{" "}
                        {c.valor_anterior ? (
                          <>
                            <span className="text-slate-500">{c.valor_anterior}</span>
                            <span className="mx-1.5 text-slate-400">→</span>
                          </>
                        ) : (
                          <span className="mr-1 text-slate-500">registrada como</span>
                        )}
                        <span>{c.valor_nuevo}</span>
                      </p>
                    ))}
                    {g.motivo && <p className="mt-0.5 text-sm text-slate-600">Motivo: {g.motivo}</p>}
                    <p className="mt-0.5 text-xs text-slate-500">
                      {fechaHora(g.fecha)} · {g.usuario ? `${g.usuario.nombre_completo || "Usuario"} (${ROL[g.usuario.rol] || g.usuario.rol})` : "Sistema"}
                    </p>
                  </li>
                ))}
              </ol>
            )}
          </Tarjeta>
        </>
      )}
    </div>
  );
}