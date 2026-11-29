// Gráfico de barras (SVG) del % de averías resueltas sin técnico por periodo.
// Se dibuja en el servidor: no necesita JavaScript en el navegador.
const ANCHO = 680;
const ALTO = 240;
const M = { izq: 38, der: 12, arr: 14, abajo: 34 };

export default function GraficoTendencia({ puntos, meta = 90 }) {
  const util = ANCHO - M.izq - M.der;
  const alto = ALTO - M.arr - M.abajo;
  const paso = util / Math.max(puntos.length, 1);
  const ancho = Math.max(2, Math.min(28, paso * 0.62));
  const y = (pct) => M.arr + alto - (pct / 100) * alto;
  const cadaN = Math.ceil(puntos.length / 12);

  return (
    <figure className="gerencia-grafico">
      <svg viewBox={`0 0 ${ANCHO} ${ALTO}`} role="img" aria-label="Porcentaje de averías resueltas sin técnico por periodo">
        {[0, 25, 50, 75, 100].map((v) => (
          <g key={v}>
            <line x1={M.izq} x2={ANCHO - M.der} y1={y(v)} y2={y(v)} className="gerencia-rejilla" />
            <text x={M.izq - 6} y={y(v) + 4} textAnchor="end" className="gerencia-eje">
              {v}%
            </text>
          </g>
        ))}

        {puntos.map((p, i) => {
          const x = M.izq + paso * i + (paso - ancho) / 2;
          const sinDatos = p.pct === null;
          const h = sinDatos ? 2 : Math.max(2, (p.pct / 100) * alto);
          return (
            <g key={i}>
              <rect
                x={x}
                y={M.arr + alto - h}
                width={ancho}
                height={h}
                rx={Math.min(4, ancho / 2)}
                className={sinDatos ? "gerencia-barra-vacia" : "gerencia-barra-svg"}
                style={{ "--i": i }}
              >
                <title>{`${p.etiqueta}: ${sinDatos ? "sin averías cerradas" : `${p.pct.toFixed(0)}% sin técnico (${p.sin} sin técnico, ${p.deriv} derivadas)`}`}</title>
              </rect>
              {i % cadaN === 0 && (
                <text x={x + ancho / 2} y={ALTO - 12} textAnchor="middle" className="gerencia-eje">
                  {p.etiqueta}
                </text>
              )}
            </g>
          );
        })}

        <line x1={M.izq} x2={ANCHO - M.der} y1={y(meta)} y2={y(meta)} className="gerencia-linea-meta" />
        <text x={ANCHO - M.der} y={y(meta) - 5} textAnchor="end" className="gerencia-eje gerencia-eje-meta">
          Meta {meta}%
        </text>
      </svg>
    </figure>
  );
}
