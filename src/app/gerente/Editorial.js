// Piezas compartidas del diseño editorial de los módulos de gerencia.
import Icono from "@/components/Icono";

export function Cabecera({ hu, etiqueta, titulo, acento, descripcion }) {
  return (
    <header className="ed-cabecera">
      <div>
        <p className="ed-kicker"><span>{hu}</span> {etiqueta}</p>
        <h1 className="ed-titulo">{titulo} <em>{acento}</em></h1>
        <p className="ed-bajada">{descripcion}</p>
      </div>
    </header>
  );
}

export function PanelFiltros({ titulo = "Filtros", abierto = false, children }) {
  return (
    <details className="ed-filtros" open={abierto}>
      <summary>
        <Icono nombre="buscar" className="h-4 w-4" />
        {titulo}
        <Icono nombre="chevron" className="h-4 w-4" />
      </summary>
      <div className="ed-filtros-cuerpo">{children}</div>
    </details>
  );
}
