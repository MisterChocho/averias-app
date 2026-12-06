// HU20 · Visualizar embudo de atención (JOJO-182 frontend) — Sneider Araneda
// HU28 (propuesta) · Las órdenes que superan el tiempo máximo se marcan como vencidas.
// Rediseño editorial: flujo de etapas y registro en lista.
import Link from "next/link";
import "../gerencia.css";
import { ETAPAS, cargarOpciones, consultarEmbudo, valorEntero, valorFecha } from "../consultas";
import { fmtFecha, fmtHoras } from "../formato";
import FiltrosGerencia from "../FiltrosGerencia";
import { Aviso, Vacio, Insignia, btn } from "@/components/ui";
import Icono from "@/components/Icono";

// Calcula las horas abiertas y si la fila está vencida (fuera del componente para no llamar Date.now() en el render).
function calcularFilas(filas, umbral, ahora = Date.now()) {
  return filas.map((f) => {
    const horas = f.abierta ? (ahora - new Date(f.fecha)) / 36e5 : null;
    return { ...f, horas, vencida: f.origen === "Orden" && f.abierta && horas > umbral };
  });
}

const TONO = { Reportada: "azul", "En diagnóstico": "violeta", Pendiente: "ambar", Asignada: "azul", "En atención": "violeta", "Cerrada/Resuelta": "verde" };

export default async function GerenteEmbudo({ searchParams }) {
  const p = await searchParams;
  const filtros = {
    desde: valorFecha(p.desde),
    hasta: valorFecha(p.hasta),
    zona: valorEntero(p.zona),
    tipo: valorEntero(p.tipo),
  };
  const umbral = valorEntero(p.umbral) || 48;
  const etapa = ETAPAS.includes(p.etapa) ? p.etapa : null;
  const soloVencidas = p.vencidas === "1";

  // Una fecha inicial posterior a la final no se aplica: se avisa y el embudo no cambia.
  const rangoInvalido = Boolean(filtros.desde && filtros.hasta && filtros.desde > filtros.hasta);
  const aplicados = rangoInvalido ? { ...filtros, desde: null, hasta: null } : filtros;
  const hayFiltrosDatos = Boolean(aplicados.desde || aplicados.hasta || aplicados.zona || aplicados.tipo);
  const hayFiltros = Boolean(filtros.desde || filtros.hasta || filtros.zona || filtros.tipo || p.umbral);

  const [opciones, res] = await Promise.all([cargarOpciones(), consultarEmbudo(aplicados)]);

  const base = { ...aplicados, umbral: p.umbral };
  function enlace(cambios) {
    const q = new URLSearchParams();
    for (const [k, v] of Object.entries({ ...base, ...cambios })) if (v !== null && v !== undefined && v !== "") q.set(k, v);
    const s = q.toString();
    return `/gerente/embudo${s ? `?${s}` : ""}#detalle`;
  }

  const filas = res.ok ? calcularFilas(res.filas, umbral) : [];

  const reintento = enlace({ etapa }).split("#")[0];
  const conteo = Object.fromEntries(ETAPAS.map((e) => [e, 0]));
  for (const f of filas) conteo[f.etapa]++;
  const maximo = Math.max(1, ...Object.values(conteo));
  const detalle = etapa ? filas.filter((f) => f.etapa === etapa && (!soloVencidas || f.vencida)) : [];

  return (
    <div className="ed-pagina">
      <header className="ed-cabecera">
        <div>
          <p className="ed-kicker"><span>HU20</span> Monitoreo</p>
          <h1 className="ed-titulo">Embudo de <em>atención</em></h1>
          <p className="ed-bajada">
            Averías y órdenes en cada etapa del proceso. Elige una etapa para ver sus órdenes.
          </p>
        </div>
      </header>

      <details className="ed-filtros" open={hayFiltros}>
        <summary>
          <Icono nombre="buscar" className="h-4 w-4" />
          Filtros{hayFiltros ? " activos" : ""}
          <Icono nombre="chevron" className="h-4 w-4" />
        </summary>
        <div className="ed-filtros-cuerpo">
          <FiltrosGerencia
            accion="/gerente/embudo"
            campos={[
              { nombre: "desde", etiqueta: "Desde", tipo: "date", valor: filtros.desde },
              { nombre: "hasta", etiqueta: "Hasta", tipo: "date", valor: filtros.hasta },
              { nombre: "zona", etiqueta: "Zona", tipo: "select", opciones: opciones.zonas, valor: filtros.zona ?? "", todos: "Todas las zonas" },
              { nombre: "tipo", etiqueta: "Tipo de avería", tipo: "select", opciones: opciones.tipos, valor: filtros.tipo ?? "", todos: "Todos los tipos" },
              { nombre: "umbral", etiqueta: "Tiempo máximo (horas)", tipo: "number", min: 1, valor: umbral },
            ]}
          />
        </div>
      </details>

      {rangoInvalido && (
        <Aviso tipo="error">La fecha inicial no puede ser posterior a la final.</Aviso>
      )}

      {!res.ok ? (
        <Aviso
          tipo="error"
          titulo="No se pudo cargar el embudo"
          acciones={
            <Link href={reintento} className={btn.chicoSecundario}>
              <Icono nombre="reintentar" className="h-4 w-4" />
              Reintentar
            </Link>
          }
        >
          {res.error}
        </Aviso>
      ) : (
        <>
          <section aria-labelledby="ed-flujo-t" className="ed-seccion">
            <h2 id="ed-flujo-t" className="ed-subtitulo">Etapas del proceso</h2>
            <ol className="ed-flujo">
              {ETAPAS.map((nombre, i) => {
                const h = conteo[nombre] / maximo;
                const siguiente = ETAPAS[i + 1];
                const hn = siguiente ? conteo[siguiente] / maximo : h;
                return (
                  <li key={nombre} style={{ "--h": h, "--hn": hn, "--i": i }}>
                    <Link
                      href={enlace({ etapa: nombre, vencidas: null })}
                      scroll={false}
                      className="ed-paso"
                      data-tono={TONO[nombre]}
                      aria-current={etapa === nombre}
                    >
                      <span className="ed-paso-num">{conteo[nombre]}</span>
                      <span className="ed-paso-area" aria-hidden="true" />
                      <span className="ed-paso-nombre">{nombre}</span>
                    </Link>
                  </li>
                );
              })}
            </ol>
          </section>

          <section id="detalle" className="ed-seccion scroll-mt-24" aria-live="polite">
            {filas.length === 0 && hayFiltrosDatos && (
              <Aviso tipo="info">No hay averías con estos filtros.</Aviso>
            )}
            {etapa ? (
              <>
                <div className="ed-detalle-cab">
                  <h2 className="ed-subtitulo">Etapa <em>{etapa}</em> <span>{detalle.length}</span></h2>
                  <Link
                    href={enlace({ etapa, vencidas: soloVencidas ? null : "1" })}
                    scroll={false}
                    className={soloVencidas ? btn.chico : btn.chicoSecundario}
                  >
                    <Icono nombre="alerta" className="h-4 w-4" />
                    {soloVencidas ? "Ver todas" : "Solo vencidas"}
                  </Link>
                </div>
                {detalle.length === 0 ? (
                  <Vacio
                    icono="ordenes"
                    titulo={soloVencidas ? "No hay órdenes vencidas en esta etapa." : "No hay averías en esta etapa."}
                  />
                ) : (
                  <ul className="ed-registro">
                    <li className="ed-registro-cab ed-registro-embudo" aria-hidden="true">
                      <span>Avería</span><span>Orden</span><span>Cliente</span><span>Tipo</span><span>Zona</span><span>Técnico</span><span>Fecha</span><span>Abierta</span><span>Estado</span>
                    </li>
                    {detalle.slice(0, 200).map((f) => (
                      <li key={f.id} className="ed-fila ed-registro-embudo" data-vencida={f.vencida}>
                        <span className="ed-fila-codigo">{f.averia}</span>
                        <span className="ed-fila-codigo">
                          {f.orden ? (
                            <Link href={`/gerente/historial?orden=${encodeURIComponent(f.orden)}`} className="underline" title="Ver historial de cambios">
                              {f.orden}
                            </Link>
                          ) : "Sin orden"}
                        </span>
                        <span className="ed-fila-cliente">{f.cliente || "—"}</span>
                        <span>{f.tipo || "—"}</span>
                        <span>{f.zona || "Sin zona"}</span>
                        <span>{f.tecnico || "Sin asignar"}</span>
                        <span>{fmtFecha(f.fecha)}</span>
                        <span className="ed-fila-tiempo">
                          {f.horas === null ? "—" : fmtHoras(f.horas)}
                        </span>
                        <span className="ed-fila-estado">
                          <Insignia tono={TONO[f.etapa]} punto>{f.estado}</Insignia>
                          {f.vencida && <Insignia tono="rojo">Vencida</Insignia>}
                        </span>
                      </li>
                    ))}
                  </ul>
                )}
              </>
            ) : (
              <Aviso tipo="info">Elige una etapa para ver la lista de órdenes asociadas.</Aviso>
            )}
          </section>
        </>
      )}
    </div>
  );
}