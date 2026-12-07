// HU22 · Medir efectividad de digitalización (JOJO-196 frontend) — Sneider Araneda
// Criterios: % resueltas sin técnico, % derivadas a campo y gráfico comparativo diario/semanal/mensual.
import Link from "next/link";
import "../gerencia.css";
import { consultarDigitalizacion, detalleDigitalizacion, fechaLima } from "../consultas";
import { fmtFecha, fmtPorcentaje } from "../formato";
import FiltrosGerencia from "../FiltrosGerencia";
import GraficoTendencia from "../GraficoTendencia";
import { Cabecera, PanelFiltros } from "../Editorial";
import { Aviso, Insignia, Tabla, Vacio, btn } from "@/components/ui";
import Icono from "@/components/Icono";

const META = 90;
const PERIODOS = { diario: 29, semanal: 83, mensual: 364 };
const GRANULARIDADES = [
  { valor: "diario", texto: "Diaria" },
  { valor: "semanal", texto: "Semanal" },
  { valor: "mensual", texto: "Mensual" },
];

export default async function GerenteDigitalizacion({ searchParams }) {
  const p = await searchParams;
  const g = p.g in PERIODOS ? p.g : "diario";
  const desde = fechaLima(-PERIODOS[g]);
  const hasta = fechaLima(0);

  const res = await consultarDigitalizacion({ desde, hasta, g });
  const total = res.ok ? res.sin + res.deriv : 0;

  // Detalle de cada grupo (cliente, problema y quién la atendió), solo cuando se pide.
  const detalle = ["sin", "campo"].includes(p.detalle) ? p.detalle : null;
  const det = detalle && res.ok ? await detalleDigitalizacion({ desde, hasta, grupo: detalle }) : null;

  return (
    <div className="ed-pagina">
      <Cabecera
        hu="HU22"
        etiqueta="Monitoreo"
        titulo="Efectividad de la"
        acento="digitalización"
        descripcion="Averías resueltas sin técnico (guía telefónica o autoatención web) frente a las derivadas a técnicos en campo."
      />

      <PanelFiltros titulo="Tendencia">
        <FiltrosGerencia
          accion="/gerente/digitalizacion"
          campos={[{ nombre: "g", etiqueta: "Ver tendencia", tipo: "select", opciones: GRANULARIDADES, valor: g, sinTodos: true }]}
        />
      </PanelFiltros>

      {!res.ok ? (
        <Aviso
          tipo="error"
          titulo="No se pudo cargar la información"
          acciones={
            <Link href="/gerente/digitalizacion" className={btn.chicoSecundario}>
              <Icono nombre="reintentar" className="h-4 w-4" />
              Reintentar
            </Link>
          }
        >
          {res.error}
        </Aviso>
      ) : total === 0 ? (
        <Vacio icono="rayo" titulo="Sin averías cerradas en el periodo">
          Cuando haya averías cerradas se mostrará la comparación.
        </Vacio>
      ) : (
        <>
          <section className="ed-seccion" aria-labelledby="ed-prop-t">
            <h2 id="ed-prop-t" className="ed-subtitulo">Sin técnico <em>frente a</em> campo</h2>
            <div className="ed-dividido" role="img" aria-label={`${fmtPorcentaje(res.pctSin)} sin técnico, ${fmtPorcentaje(res.pctDeriv)} derivadas`}>
              <span style={{ flexGrow: res.sin || 0.001 }} data-tipo="sin" />
              <span style={{ flexGrow: res.deriv || 0.001 }} data-tipo="campo" />
            </div>
            <div className="ed-pares">
              <div data-tipo="sin">
                <p className="ed-gigante">{fmtPorcentaje(res.pctSin)}</p>
                <p className="ed-nota">resueltas sin técnico<br />(guía telefónica o autoatención web)</p>
                <Link href={`/gerente/digitalizacion?g=${g}&detalle=sin#detalle`} className={btn.enlace}>Ver detalle</Link>
              </div>
              <div data-tipo="campo">
                <p className="ed-gigante">{fmtPorcentaje(res.pctDeriv)}</p>
                <p className="ed-nota">derivadas a técnicos<br />en campo</p>
                <Link href={`/gerente/digitalizacion?g=${g}&detalle=campo#detalle`} className={btn.enlace}>Ver detalle</Link>
              </div>
            </div>
          </section>

          {det && (
            <section id="detalle" className="ed-seccion" aria-labelledby="ed-det-t">
              <h2 id="ed-det-t" className="ed-subtitulo">
                Detalle: <em>{detalle === "sin" ? "resueltas sin técnico" : "derivadas a campo"}</em>
              </h2>
              <p className="ed-nota">
                Averías resueltas del mismo periodo del gráfico, con su cliente, el problema y quién las atendió.
              </p>
              {!det.ok ? (
                <Aviso tipo="error">{det.error}</Aviso>
              ) : det.filas.length === 0 ? (
                <Vacio icono="rayo" titulo="Sin averías en este grupo">
                  No hay averías resueltas de este tipo en el periodo.
                </Vacio>
              ) : (
                <Tabla columnas={["Avería", "Cliente", "Problema", "Atendió", "Resuelta"]}>
                  {det.filas.map((f) => (
                    <tr key={f.averia_id}>
                      <td className="px-6 py-4 align-top">
                        <p className="font-medium tabular-nums text-slate-900">{f.codigo}</p>
                        <p className="text-xs text-slate-500">{fmtFecha(f.fecha_registro)}</p>
                        <Insignia tono={f.canal === "web" ? "azul" : "gris"}>{f.canal === "web" ? "Web" : "Call center"}</Insignia>
                      </td>
                      <td className="px-6 py-4 align-top">
                        <p className="font-medium text-slate-900">{f.cliente}</p>
                        <p className="text-xs text-slate-500">{f.documento} · {f.telefono}</p>
                        <p className="text-xs text-slate-500">{[f.direccion, f.zona].filter(Boolean).join(" · ")}</p>
                      </td>
                      <td className="px-6 py-4 align-top">
                        <p className="font-medium text-slate-900">{f.tipo}</p>
                        <p className="max-w-xs text-xs text-slate-500">{f.descripcion}</p>
                      </td>
                      <td className="px-6 py-4 align-top">
                        <p className="text-slate-900">{f.agente ? `Agente: ${f.agente}` : detalle === "sin" ? "Autoatención web" : "Agente: —"}</p>
                        {detalle === "campo" && (
                          <>
                            <p className="text-xs text-slate-500">Técnico: {f.tecnico || "—"}</p>
                            <p className="text-xs tabular-nums text-slate-500">{f.orden_codigo}</p>
                          </>
                        )}
                      </td>
                      <td className="whitespace-nowrap px-6 py-4 align-top text-xs text-slate-500">{fmtFecha(f.fecha_resolucion)}</td>
                    </tr>
                  ))}
                </Tabla>
              )}
            </section>
          )}

          <section className="ed-seccion" aria-labelledby="ed-tend-t">
            <h2 id="ed-tend-t" className="ed-subtitulo">Tendencia <em>{GRANULARIDADES.find((x) => x.valor === g).texto.toLowerCase()}</em></h2>
            <div className="ed-grafico">
              <GraficoTendencia puntos={res.puntos} meta={META} />
            </div>
            <p className="gerencia-leyenda">
              <span><i /> Resueltas sin técnico</span>
              <span><i className="meta" /> Objetivo {META} %</span>
            </p>
          </section>
        </>
      )}
    </div>
  );
}