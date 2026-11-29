// HU21 · Monitorear tiempo de solución (JOJO-189 frontend) — Sneider Araneda
// Criterios: tiempo promedio total y permanencia por etapa; filtros por técnico, zona y tipo;
// indicador de cumplimiento respecto a la meta (reducir 30%).
import Link from "next/link";
import "../gerencia.css";
import { cargarOpciones, consultarTiempos, valorEntero, valorUuid } from "../consultas";
import { fmtHoras, fmtPorcentaje } from "../formato";
import FiltrosGerencia from "../FiltrosGerencia";
import { Cabecera, PanelFiltros } from "../Editorial";
import { Aviso, Vacio, btn } from "@/components/ui";
import Icono from "@/components/Icono";

const META_REDUCCION = 30;

export default async function GerenteTiempos({ searchParams }) {
  const p = await searchParams;
  const filtros = { zona: valorEntero(p.zona), tipo: valorEntero(p.tipo), tecnico: valorUuid(p.tecnico) };
  const base = valorEntero(p.base) || 72;
  const metaHoras = base * (1 - META_REDUCCION / 100);
  const hayFiltros = Boolean(filtros.zona || filtros.tipo || filtros.tecnico || p.base);

  const [opciones, res] = await Promise.all([cargarOpciones(), consultarTiempos(filtros)]);

  const reduccion = res.ok && res.total !== null ? ((base - res.total) / base) * 100 : null;
  const cumple = reduccion !== null && reduccion >= META_REDUCCION;
  const etapas = res.ok ? Object.entries(res.etapas) : [];
  const maxEtapa = Math.max(0.0001, ...etapas.map(([, v]) => v ?? 0));

  return (
    <div className="ed-pagina">
      <Cabecera
        hu="HU21"
        etiqueta="Monitoreo"
        titulo="Tiempo de"
        acento="solución"
        descripcion="Tiempo promedio de atención y permanencia en cada etapa, frente a la meta de reducirlo en 30 %."
      />

      <PanelFiltros abierto={hayFiltros}>
        <FiltrosGerencia
          accion="/gerente/tiempos"
          campos={[
            { nombre: "tecnico", etiqueta: "Técnico", tipo: "select", opciones: opciones.tecnicos, valor: filtros.tecnico ?? "", todos: "Todos los técnicos" },
            { nombre: "zona", etiqueta: "Zona", tipo: "select", opciones: opciones.zonas, valor: filtros.zona ?? "", todos: "Todas las zonas" },
            { nombre: "tipo", etiqueta: "Tipo de avería", tipo: "select", opciones: opciones.tipos, valor: filtros.tipo ?? "", todos: "Todos los tipos" },
            { nombre: "base", etiqueta: "Tiempo base de la meta (horas)", tipo: "number", min: 1, valor: base },
          ]}
        />
      </PanelFiltros>

      {!res.ok ? (
        <Aviso
          tipo="error"
          titulo="No se pudieron cargar los tiempos"
          acciones={
            <Link href="/gerente/tiempos" className={btn.chicoSecundario}>
              <Icono nombre="reintentar" className="h-4 w-4" />
              Reintentar
            </Link>
          }
        >
          {res.error}
        </Aviso>
      ) : res.cantidad === 0 ? (
        <Vacio icono="reloj" titulo="Aún no hay órdenes cerradas">
          Cuando los técnicos cierren órdenes, aquí verás los tiempos.
        </Vacio>
      ) : (
        <>
          <section className="ed-meta" aria-labelledby="ed-meta-t">
            <div>
              <h2 id="ed-meta-t" className="ed-subtitulo">Tiempo promedio total</h2>
              <p className="ed-gigante">{fmtHoras(res.total)}</p>
              <p className="ed-nota">de atención por orden cerrada</p>
            </div>
            <div className="ed-meta-der">
              <p className="ed-estado" data-cumple={cumple}>{cumple ? "Meta cumplida" : reduccion !== null && reduccion > 0 ? "Meta en camino" : "Meta no alcanzada"}</p>
              <div className="ed-progreso" aria-hidden="true">
                <span style={{ width: `${Math.min(100, Math.max(0, ((reduccion ?? 0) / META_REDUCCION) * 100))}%` }} />
              </div>
              <p className="ed-nota">
                Meta: reducir {META_REDUCCION} % el tiempo base de {fmtHoras(base)} → máximo {fmtHoras(metaHoras)}.
                Reducción lograda: <strong>{fmtPorcentaje(reduccion)}</strong>.
              </p>
            </div>
          </section>

          <section className="ed-seccion" aria-labelledby="ed-perm-t">
            <h2 id="ed-perm-t" className="ed-subtitulo">Permanencia por etapa</h2>
            <ul className="ed-barras">
              {etapas.map(([nombre, valor], i) => (
                <li key={nombre} style={{ "--i": i }}>
                  <span>{nombre}</span>
                  <i aria-hidden="true"><b style={{ width: `${((valor ?? 0) / maxEtapa) * 100}%` }} /></i>
                  <strong>{fmtHoras(valor)}</strong>
                </li>
              ))}
            </ul>
          </section>
        </>
      )}
    </div>
  );
}
