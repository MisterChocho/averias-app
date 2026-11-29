// HU22 · Medir efectividad de digitalización (JOJO-196 frontend) — Sneider Araneda
// Criterios: % resueltas sin técnico, % derivadas a campo y gráfico comparativo diario/semanal/mensual.
import Link from "next/link";
import "../gerencia.css";
import { consultarDigitalizacion, fechaLima } from "../consultas";
import { fmtPorcentaje } from "../formato";
import FiltrosGerencia from "../FiltrosGerencia";
import GraficoTendencia from "../GraficoTendencia";
import { Cabecera, PanelFiltros } from "../Editorial";
import { Aviso, Vacio, btn } from "@/components/ui";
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
              </div>
              <div data-tipo="campo">
                <p className="ed-gigante">{fmtPorcentaje(res.pctDeriv)}</p>
                <p className="ed-nota">derivadas a técnicos<br />en campo</p>
              </div>
            </div>
          </section>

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
