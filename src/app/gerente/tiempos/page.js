// HU21 · Monitorear tiempo de solución (JOJO-189 frontend) — Sneider Araneda
// Criterios: tiempo promedio total y permanencia por etapa (solo órdenes «Cerrada»); filtros por técnico,
// zona y tipo de avería; indicador de cumplimiento respecto a la meta que define el gerente.
// El cálculo lo hace la función SQL tiempos_atencion (vía cargarTiempos) y la meta se guarda con guardarMeta.
import Link from "next/link";
import "../gerencia.css";
import { cargarFiltrosTiempos, cargarTiempos } from "./actions";
import { valorEntero, valorUuid } from "../consultas";
import FiltrosGerencia from "../FiltrosGerencia";
import FormularioMeta from "./FormularioMeta";
import { Cabecera, PanelFiltros } from "../Editorial";
import { Aviso, Insignia, Vacio, btn } from "@/components/ui";
import Icono from "@/components/Icono";

const horas = (h) => (h === null || h === undefined || Number.isNaN(h) ? "—" : `${h.toFixed(1)} h`);

export default async function GerenteTiempos({ searchParams }) {
  const p = await searchParams;
  const filtros = { tecnico: valorUuid(p.tecnico), zona: valorEntero(p.zona), tipo: valorEntero(p.tipo) };
  const hayFiltros = filtros.tecnico !== null || filtros.zona !== null || filtros.tipo !== null;

  const [opcionesRes, res] = await Promise.all([
    cargarFiltrosTiempos(),
    cargarTiempos({ tecnicoId: filtros.tecnico, zonaId: filtros.zona, tipoId: filtros.tipo }),
  ]);

  const opciones = opcionesRes.ok
    ? {
        tecnicos: opcionesRes.tecnicos.map((x) => ({ valor: x.id, texto: x.nombre })),
        zonas: opcionesRes.zonas.map((x) => ({ valor: String(x.id), texto: x.nombre })),
        tipos: opcionesRes.tipos.map((x) => ({ valor: String(x.id), texto: x.nombre })),
      }
    : { tecnicos: [], zonas: [], tipos: [] };

  const falla = !res.ok ? res : !opcionesRes.ok ? opcionesRes : null;
  const t = res.ok ? res.tiempos : null;

  const consulta = new URLSearchParams();
  if (filtros.tecnico !== null) consulta.set("tecnico", filtros.tecnico);
  if (filtros.zona !== null) consulta.set("zona", filtros.zona);
  if (filtros.tipo !== null) consulta.set("tipo", filtros.tipo);
  const reintento = consulta.size ? `/gerente/tiempos?${consulta}` : "/gerente/tiempos";

  const maxEtapa = t ? Math.max(0.0001, ...t.etapas.map((e) => e.horas ?? 0)) : 0.0001;
  const estado = !t || t.cumple === null ? "Sin meta definida" : t.cumple ? "Cumple" : "No cumple";

  return (
    <div className="ed-pagina">
      <Cabecera
        hu="HU21"
        etiqueta="Monitoreo"
        titulo="Tiempo de"
        acento="solución"
        descripcion="Tiempo promedio de atención y permanencia en cada etapa, frente a la meta definida por el gerente."
      />

      <PanelFiltros abierto={hayFiltros}>
        <FiltrosGerencia
          accion="/gerente/tiempos"
          campos={[
            { nombre: "tecnico", etiqueta: "Técnico", tipo: "select", opciones: opciones.tecnicos, valor: filtros.tecnico ?? "", todos: "Todos los técnicos" },
            { nombre: "zona", etiqueta: "Zona", tipo: "select", opciones: opciones.zonas, valor: filtros.zona ?? "", todos: "Todas las zonas" },
            { nombre: "tipo", etiqueta: "Tipo de avería", tipo: "select", opciones: opciones.tipos, valor: filtros.tipo ?? "", todos: "Todos los tipos" },
          ]}
        />
      </PanelFiltros>

      {falla ? (
        <Aviso
          tipo="error"
          acciones={
            <Link href={reintento} className={btn.chicoSecundario}>
              <Icono nombre="reintentar" className="h-4 w-4" />
              Reintentar
            </Link>
          }
        >
          {falla.error}
        </Aviso>
      ) : t.ordenes === 0 ? (
        <Vacio icono="reloj" titulo={hayFiltros ? "No hay órdenes cerradas con estos filtros." : "Aún no hay órdenes cerradas."}>
          Cuando los técnicos cierren órdenes, aquí verás los tiempos.
        </Vacio>
      ) : (
        <>
          <section className="ed-meta" aria-labelledby="ed-meta-t">
            <div>
              <h2 id="ed-meta-t" className="ed-subtitulo">Tiempo promedio total</h2>
              <p className="ed-gigante">{horas(t.total)}</p>
              <p className="ed-nota">{`Basado en ${t.ordenes} ${t.ordenes === 1 ? "orden cerrada" : "órdenes cerradas"}.`}</p>
            </div>
            <div className="ed-meta-der">
              <Insignia tono={t.cumple === null ? "gris" : t.cumple ? "verde" : "rojo"} punto>
                {estado}
              </Insignia>
              <p className="ed-nota">{t.meta === null ? "Define una meta para evaluar el cumplimiento." : `Meta: máximo ${horas(t.meta)} de tiempo promedio total.`}</p>
            </div>
          </section>

          <section className="ed-seccion" aria-labelledby="ed-perm-t">
            <h2 id="ed-perm-t" className="ed-subtitulo">Permanencia por etapa</h2>
            <ul className="ed-barras" aria-label="Permanencia por etapa">
              {t.etapas.map((etapa, i) => (
                <li key={etapa.nombre} style={{ "--i": i }}>
                  <span>{etapa.nombre}</span>
                  <i aria-hidden="true"><b style={{ width: `${((etapa.horas ?? 0) / maxEtapa) * 100}%` }} /></i>
                  <strong>{horas(etapa.horas)}</strong>
                </li>
              ))}
            </ul>
          </section>
        </>
      )}

      <section className="ed-seccion" aria-labelledby="ed-def-meta-t">
        <h2 id="ed-def-meta-t" className="ed-subtitulo">Meta de tiempo de solución</h2>
        <FormularioMeta key={t?.meta ?? "sin-meta"} metaActual={t?.meta ?? null} />
      </section>
    </div>
  );
}