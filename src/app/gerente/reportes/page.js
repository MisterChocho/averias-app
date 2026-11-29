// HU23 · Exportar reporte de averías (JOJO-203 frontend) — Sneider Araneda
// Criterios: descarga (Excel o CSV) según el rango de fechas elegido.
import Link from "next/link";
import "../gerencia.css";
import { armarFilasReporte, fechaLima, valorFecha } from "../consultas";
import { fmtFecha, fmtHoras } from "../formato";
import FiltrosGerencia from "../FiltrosGerencia";
import { Cabecera } from "../Editorial";
import { Aviso, Vacio, Insignia, btn } from "@/components/ui";
import Icono from "@/components/Icono";

const TONO = { Pendiente: "ambar", Asignada: "azul", "En atención": "violeta", Cerrada: "verde", Cancelada: "gris" };

export default async function GerenteReportes({ searchParams }) {
  const p = await searchParams;
  const desde = valorFecha(p.desde) || fechaLima(-29);
  const hasta = valorFecha(p.hasta) || fechaLima(0);
  const res = await armarFilasReporte({ desde, hasta });
  const consulta = `desde=${desde}&hasta=${hasta}`;

  return (
    <div className="ed-pagina">
      <Cabecera
        hu="HU23"
        etiqueta="Reportes"
        titulo="Reporte de"
        acento="averías"
        descripcion="Elige el rango de fechas y descarga el detalle de las órdenes en Excel o CSV."
      />

      <section className="ed-descarga" aria-label="Rango de fechas y descarga">
        <FiltrosGerencia
          accion="/gerente/reportes"
          campos={[
            { nombre: "desde", etiqueta: "Desde", tipo: "date", valor: desde },
            { nombre: "hasta", etiqueta: "Hasta", tipo: "date", valor: hasta },
          ]}
        />
        {res.ok && res.filas.length > 0 && (
          <div className="ed-descarga-botones">
            <a href={`/gerente/reportes/descargar?${consulta}&formato=excel`} className={btn.chico}>
              <Icono nombre="reporte" className="h-4 w-4" />
              Descargar para Excel
            </a>
            <a href={`/gerente/reportes/descargar?${consulta}&formato=csv`} className={btn.chicoSecundario}>
              Descargar CSV
            </a>
          </div>
        )}
      </section>

      {!res.ok ? (
        <Aviso
          tipo="error"
          titulo="No se pudo preparar el reporte"
          acciones={
            <Link href="/gerente/reportes" className={btn.chicoSecundario}>
              <Icono nombre="reintentar" className="h-4 w-4" />
              Reintentar
            </Link>
          }
        >
          {res.error}
        </Aviso>
      ) : res.filas.length === 0 ? (
        <Vacio icono="reporte" titulo="No hay órdenes en este rango">
          Cambia las fechas para generar el reporte.
        </Vacio>
      ) : (
        <section className="ed-seccion" aria-labelledby="ed-prev-t">
          <h2 id="ed-prev-t" className="ed-subtitulo">Vista previa <span>{res.filas.length}</span></h2>
          <ul className="ed-registro">
            <li className="ed-registro-cab ed-registro-rep" aria-hidden="true">
              <span>Orden</span><span>Cliente</span><span>Avería</span><span>Técnico</span><span>Tiempo total</span><span>Estado</span>
            </li>
            {res.filas.slice(0, 15).map((f) => (
              <li key={f.codigo} className="ed-fila ed-registro-rep">
                <span className="ed-fila-codigo">
                  {f.codigo}
                  <small>{fmtFecha(f.fecha)}</small>
                </span>
                <span className="ed-fila-cliente">
                  {f.cliente || "—"}
                  <small>{f.zona || "Sin zona"}</small>
                </span>
                <span>{f.tipo || "—"}</span>
                <span>{f.tecnico || "—"}</span>
                <span className="ed-fila-tiempo">{fmtHoras(f.total)}</span>
                <span className="ed-fila-estado">
                  <Insignia tono={TONO[f.estado] || "gris"} punto>{f.estado}</Insignia>
                  {f.puntaje !== null && <Insignia tono="ambar">{f.puntaje} / 5</Insignia>}
                </span>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
