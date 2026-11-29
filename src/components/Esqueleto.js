// Pantalla de carga con la forma de una página real: aparece al instante al cambiar de módulo,
// mientras el servidor prepara los datos. Se usa desde los loading.js de cada rol.
import "@/app/esqueletos.css";

export default function Esqueleto({ metricas = 3, filas = 5 }) {
  return (
    <div className="space-y-6" role="status" aria-busy="true">
      <span className="sr-only">Cargando…</span>

      <div className="nexus-superficie esq-portadilla" aria-hidden="true">
        <span className="esq esq-etiqueta" />
        <span className="esq esq-titulo" />
        <span className="esq esq-linea" />
      </div>

      {metricas > 0 && (
        <div className="esq-metricas" aria-hidden="true">
          {Array.from({ length: metricas }, (_, i) => (
            <div key={i} className="nexus-superficie esq-metrica" style={{ "--i": i }}>
              <span className="esq esq-icono" />
              <div className="esq-metrica-texto">
                <span className="esq esq-numero" />
                <span className="esq esq-etiqueta" />
              </div>
            </div>
          ))}
        </div>
      )}

      <div className="nexus-superficie esq-tabla" aria-hidden="true">
        {Array.from({ length: filas }, (_, i) => (
          <div key={i} className="esq-fila" style={{ "--i": i }}>
            <span className="esq esq-avatar" />
            <span className="esq esq-linea" />
            <span className="esq esq-celda" />
          </div>
        ))}
      </div>
    </div>
  );
}
