// Auditoría de evidencias: el gerente revisa las fotos y lo que registró cada técnico al cerrar sus órdenes.
import Link from "next/link";
import { cargarAuditoria, cargarResumenTecnicos, listarTecnicosAuditoria } from "./actions";
import Icono from "@/components/Icono";
import { mostrarImporte } from "@/lib/cargos-garantia";
import { Encabezado, Tarjeta, Tabla, Aviso, Vacio, Insignia, Metrica, btn, campo, Etiqueta } from "@/components/ui";

function fechaHora(valor) {
  if (!valor) return "—";
  return new Date(valor).toLocaleString("es-PE", { dateStyle: "short", timeStyle: "short", timeZone: "America/Lima" });
}

export default async function GerenteEvidencias({ searchParams }) {
  const { tecnico, orden } = await searchParams;
  const [lista, auditoria, resumen] = await Promise.all([
    listarTecnicosAuditoria(),
    cargarAuditoria({ tecnico, orden }),
    orden ? Promise.resolve(null) : cargarResumenTecnicos(),
  ]);
  const ordenes = auditoria.ok ? auditoria.ordenes : [];
  const conAlerta = ordenes.filter((o) => o.alertas.length > 0 || o.fotosRepetidas.length > 0).length;
  const conCargo = ordenes.filter((o) => o.cargo && !o.cargo.anulado_en).length;
  const filtrado = Boolean(tecnico || orden);

  return (
    <div className="space-y-6">
      <Encabezado
        etiqueta="Control"
        titulo="Auditoría de evidencias"
        descripcion="Revisa las fotos y lo que registró cada técnico al cerrar sus órdenes. Se marcan los textos y las fotos que se repiten en órdenes distintas."
      />

      <Tarjeta>
        <form method="get" className="flex flex-wrap items-end gap-3">
          <div className="w-full max-w-xs">
            <Etiqueta htmlFor="tecnico">Técnico</Etiqueta>
            <select id="tecnico" name="tecnico" defaultValue={tecnico || ""} className={campo(false)}>
              <option value="">Todos los técnicos</option>
              {lista.tecnicos.map((t) => (
                <option key={t.id} value={t.id}>{t.nombre_completo}</option>
              ))}
            </select>
          </div>
          <div className="w-full max-w-[12rem]">
            <Etiqueta htmlFor="orden">Código de orden</Etiqueta>
            <input id="orden" name="orden" defaultValue={orden || ""} placeholder="OR-000013" autoComplete="off" className={campo(false)} />
          </div>
          <button type="submit" className={btn.primario}>
            <Icono nombre="buscar" className="h-4 w-4" />
            Filtrar
          </button>
          {filtrado && <Link href="/gerente/evidencias" className={btn.enlace}>Ver todas</Link>}
        </form>
      </Tarjeta>

      {resumen?.ok && resumen.tecnicos.length > 0 && (
        <Tarjeta titulo="Desempeño por técnico" icono="tecnicos" descripcion="Órdenes cerradas, calificación de los clientes, cargos y alertas de la auditoría.">
          <Tabla columnas={["Técnico", "Cerradas", "Calificación", "Cargos", "Texto repetido", "Foto repetida", { texto: "", derecha: true }]}>
            {resumen.tecnicos.map((t) => (
              <tr key={t.id}>
                <th scope="row" className="whitespace-nowrap px-6 py-4 text-left font-medium text-slate-900">{t.nombre}</th>
                <td className="px-6 py-4 tabular-nums">{t.cerradas}</td>
                <td className="whitespace-nowrap px-6 py-4 tabular-nums">
                  {t.promedio === null ? "Sin calificar" : `${t.promedio.toFixed(1)} / 5 (${t.calificaciones})`}
                </td>
                <td className="px-6 py-4 tabular-nums">{t.cargos}</td>
                <td className="px-6 py-4">
                  {t.textoRepetido > 0 ? <Insignia tono="ambar" punto>{t.textoRepetido}</Insignia> : <span className="text-slate-400">0</span>}
                </td>
                <td className="px-6 py-4">
                  {t.fotoRepetida > 0 ? <Insignia tono="rojo" punto>{t.fotoRepetida}</Insignia> : <span className="text-slate-400">0</span>}
                </td>
                <td className="px-6 py-4 text-right">
                  <Link href={`/gerente/evidencias?tecnico=${t.id}`} className={btn.enlace}>Ver órdenes</Link>
                </td>
              </tr>
            ))}
          </Tabla>
        </Tarjeta>
      )}

      {!auditoria.ok ? (
        <Aviso
          tipo="error"
          acciones={auditoria.reintentar && (
            <Link href="/gerente/evidencias" className={btn.chicoSecundario}>
              <Icono nombre="reintentar" className="h-4 w-4" />
              Reintentar
            </Link>
          )}
        >
          {auditoria.error}
        </Aviso>
      ) : ordenes.length === 0 ? (
        <Tarjeta sinRelleno>
          <Vacio icono="documento" titulo={filtrado ? "No hay órdenes cerradas con ese filtro" : "Todavía no hay órdenes cerradas"}>
            Las órdenes aparecen aquí cuando el técnico las cierra con sus fotos.
          </Vacio>
        </Tarjeta>
      ) : (
        <>
          <div className="grid gap-4 sm:grid-cols-3">
            <Metrica etiqueta="Órdenes cerradas revisadas" valor={ordenes.length} icono="check" />
            <Metrica etiqueta="Con texto o foto repetida" valor={conAlerta} tono={conAlerta ? "ambar" : "gris"} icono="alerta" />
            <Metrica etiqueta="Con cargo al cliente" valor={conCargo} icono="documento" />
          </div>

          <div className="space-y-4">
            {ordenes.map((o) => (
              <Tarjeta
                key={o.id}
                titulo={o.codigo}
                descripcion={`${o.tecnico?.nombre_completo || "Sin técnico"} · cerrada ${fechaHora(o.fecha_cierre)}`}
                icono="herramienta"
                acciones={
                  <div className="flex flex-wrap gap-2">
                    {o.fotosRepetidas.length > 0 && <Insignia tono="rojo" punto>Foto repetida</Insignia>}
                    {o.alertas.length > 0 && <Insignia tono="ambar" punto>Texto repetido</Insignia>}
                    {o.cargo && (o.cargo.anulado_en
                      ? <Insignia tono="gris" punto>Cargo anulado</Insignia>
                      : <Insignia tono="azul" punto>Cargo {mostrarImporte(o.cargo.importe)}</Insignia>)}
                  </div>
                }
              >
                <p className="text-sm text-slate-500">
                  {o.averia?.tipo?.nombre || "Avería"} · {o.averia?.codigo} · Cliente: {o.averia?.cliente?.nombre_completo || "—"}
                </p>

                {o.fotosRepetidas.length > 0 && (
                  <div className="mt-4">
                    <Aviso tipo="error" titulo="Foto repetida">
                      La misma fotografía se subió también en{" "}
                      {o.fotosRepetidas.map((c, j) => (
                        <span key={c}>
                          {j > 0 && ", "}
                          <Link href={`/gerente/evidencias?orden=${encodeURIComponent(c)}`} className="font-semibold underline">{c}</Link>
                        </span>
                      ))}
                      .
                    </Aviso>
                  </div>
                )}

                {o.alertas.length > 0 && (
                  <div className="mt-4">
                    <Aviso tipo="alerta" titulo="Texto repetido">
                      {o.alertas.map((a, i) => (
                        <span key={i} className="block">
                          El {a.campo} es igual al de{" "}
                          {a.ordenes.map((c, j) => (
                            <span key={c}>
                              {j > 0 && ", "}
                              <Link href={`/gerente/evidencias?orden=${encodeURIComponent(c)}`} className="font-semibold underline">{c}</Link>
                            </span>
                          ))}
                          .
                        </span>
                      ))}
                    </Aviso>
                  </div>
                )}

                <div className="mt-4">
                  <p className="mb-2 text-xs font-medium uppercase tracking-wide text-slate-500">
                    Fotografías ({o.fotos.length})
                  </p>
                  {o.fotos.length === 0 ? (
                    <p className="text-sm text-slate-500">Esta orden no tiene fotografías registradas.</p>
                  ) : (
                    <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
                      {o.fotos.map((f) =>
                        f.url ? (
                          <a key={f.ruta} href={f.url} target="_blank" rel="noreferrer" className="block overflow-hidden rounded-xl border border-slate-200">
                            {/* eslint-disable-next-line @next/next/no-img-element -- enlace firmado y temporal del bucket privado */}
                            <img src={f.url} alt={`Evidencia de ${o.codigo}`} className="aspect-square w-full object-cover" loading="lazy" />
                          </a>
                        ) : (
                          <div key={f.ruta} className="flex aspect-square items-center justify-center rounded-xl border border-dashed border-slate-300 p-2 text-center text-xs text-slate-500">
                            No se pudo cargar la foto
                          </div>
                        )
                      )}
                    </div>
                  )}
                </div>

                <div className="mt-4 space-y-3">
                  {o.atenciones.map((a, i) => (
                    <div key={i} className="rounded-xl border border-slate-200 p-3 text-sm">
                      <p className="text-xs text-slate-500">Atención {i + 1} · {fechaHora(a.fecha)}</p>
                      <p className="mt-1"><span className="font-medium">Diagnóstico:</span> {a.diagnostico}</p>
                      <p className="mt-1"><span className="font-medium">Solución:</span> {a.solucion}</p>
                    </div>
                  ))}
                  {o.cargo && (
                    <p className="text-sm text-slate-700">
                      <span className="font-medium">Motivo del cargo:</span> {o.cargo.motivo}
                    </p>
                  )}
                </div>
              </Tarjeta>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
